// Excel 파일 업로드/다운로드 동기화 모듈
import * as XLSX from 'xlsx';
import { Place, PlaceCategory, PublicSubCategory } from './places';
import { MapContent, ContentCategory, contentCategoryLabels } from './content';
import { GyeongnamCity } from './gyeongnam';

// ─── 장소 매핑 ───
const categoryMap: Record<string, PlaceCategory> = {
  '관광': 'tourism', '자연': 'nature', '문화': 'culture',
  '공공': 'public', '체험': 'experience', '시장': 'market',
};
const reverseCategoryMap: Record<string, string> = {};
Object.entries(categoryMap).forEach(([k, v]) => { reverseCategoryMap[v] = k; });

const subCategoryMap: Record<string, PublicSubCategory> = {
  '시청': 'government', '행정': 'government', '군청': 'government', '구청': 'government',
  '병원': 'hospital', '소방': 'fire', '소방서': 'fire',
  '경찰': 'police', '경찰서': 'police', '우체국': 'post',
  '보건소': 'health', '보건': 'health', '교육': 'education', '박물관': 'education',
  '읍면동': 'government',
};
const reverseSubCategoryMap: Record<string, string> = {};
Object.entries(subCategoryMap).forEach(([k, v]) => { if (!reverseSubCategoryMap[v]) reverseSubCategoryMap[v] = k; });

// ─── 콘텐츠 매핑 ───
const contentCategoryMap: Record<string, ContentCategory> = {
  '장소': 'place', '옛이야기': 'story', '이야기': 'story',
  '지명': 'placename', '지명유래': 'placename',
  '국가유산': 'heritage', '유산': 'heritage',
  '인물': 'person',
  '옛날과 오늘날': 'pastpresent', '옛날오늘날': 'pastpresent',
  '자연': 'nature',
};
const reverseContentCategoryMap: Record<string, string> = {};
Object.entries(contentCategoryLabels).forEach(([k, v]) => { reverseContentCategoryMap[k] = v; });

const gradeMap: Record<string, 3 | 4 | 'all'> = {
  '3': 3, '4': 4, 'all': 'all', '전체': 'all', '공통': 'all',
};

/** "3학년", "4 학년", "전체" 등을 학년 값으로 바꾼다. 알 수 없으면 'all'. */
function parseGrade(value: string | undefined): 3 | 4 | 'all' {
  const v = (value || '').replace(/\s/g, '').replace(/학년$/, '').toLowerCase();
  return gradeMap[v] || 'all';
}

/** 라벨("관광"), 긴 라벨("관광 명소"), 내부 값("tourism") 모두 허용한다. */
function lookupLabel<T extends string>(value: string | undefined, labelMap: Record<string, T>): T | undefined {
  const v = (value || '').trim();
  if (!v) return undefined;
  if (labelMap[v]) return labelMap[v];
  const values = Object.values(labelMap);
  const asId = values.find(id => id === v.toLowerCase());
  if (asId) return asId;
  const compact = v.replace(/\s/g, '');
  // 가장 긴 라벨부터 비교해 "지명유래"가 "지명"보다 먼저 맞도록 한다.
  const labels = Object.keys(labelMap).sort((a, b) => b.length - a.length);
  const hit = labels.find(label => compact.includes(label.replace(/\s/g, '')));
  return hit ? labelMap[hit] : undefined;
}

/** "1,005,300" 같은 천 단위 구분 기호를 허용하는 숫자 파싱 */
function parseNumber(value: string | undefined): number {
  return parseFloat(String(value ?? '').replace(/,/g, '').trim());
}

function isValidCoord(lat: number, lng: number): boolean {
  return Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
}

// ─── 공통 헤더 매핑 ───
// 1) 완전히 같은 별칭을 먼저 맞추고, 2) 남은 열은 "가장 긴" 포함 별칭으로 맞춘다.
//    ("세부분류"가 "분류"로, "이름유래"가 "이름"으로 잘못 인식되는 것을 막는다.)
// 한 항목(key)에는 한 열만 연결한다.
function mapHeaders(headers: string[], aliases: Record<string, string>): Record<number, string> {
  const map: Record<number, string> = {};
  const usedKeys = new Set<string>();
  const normalizedHeaders = headers.map(h => String(h ?? '').trim().toLowerCase().replace(/\s/g, ''));
  const aliasEntries = Object.entries(aliases).map(([alias, key]) => [alias.toLowerCase().replace(/\s/g, ''), key] as const);

  normalizedHeaders.forEach((normalized, i) => {
    const exact = aliasEntries.find(([alias]) => alias === normalized);
    if (exact && !usedKeys.has(exact[1])) {
      map[i] = exact[1];
      usedKeys.add(exact[1]);
    }
  });

  const byLength = [...aliasEntries].sort((a, b) => b[0].length - a[0].length);
  normalizedHeaders.forEach((normalized, i) => {
    if (map[i] || !normalized) return;
    const partial = byLength.find(([alias, key]) => !usedKeys.has(key) && normalized.includes(alias));
    if (partial) {
      map[i] = partial[1];
      usedKeys.add(partial[1]);
    }
  });
  return map;
}

/** 엑셀 파싱 결과 — skipped 는 필수 값이 없거나 좌표가 잘못되어 제외한 행 수 */
export interface ParsedExcel<T> {
  items: T[];
  skipped: number;
}

/** 값이 채워져 있고 기존과 다른 항목만 골라낸다. (빈 칸은 "변경 없음"으로 본다) */
function pickChanges<T extends object>(next: T, prev: T, fields: readonly (keyof T)[]): Partial<T> {
  const out: Partial<T> = {};
  for (const f of fields) {
    const v = next[f];
    if (v === undefined || v === null || (v as unknown) === '') continue;
    const a = typeof v === 'string' ? v.trim() : v;
    const p = prev[f];
    const b = typeof p === 'string' ? p.trim() : p;
    if (a !== b) out[f] = v;
  }
  return out;
}

/** 이름이 같은 기존 항목 가운데 달라진 값이 가장 적은 것을 고른다. (다른 시·군에 같은 이름이 있을 수 있다) */
function findByName<T extends { name: string }>(next: T, sameName: T[] | undefined, fields: readonly (keyof T)[]): { existing: T; changes: Partial<T> } | undefined {
  let best: { existing: T; changes: Partial<T> } | undefined;
  for (const existing of sameName ?? []) {
    const changes = pickChanges(next, existing, fields);
    if (!best || Object.keys(changes).length < Object.keys(best.changes).length) best = { existing, changes };
  }
  return best;
}

function groupByName<T extends { name: string }>(items: T[]): Map<string, T[]> {
  const map = new Map<string, T[]>();
  items.forEach((i) => map.set(i.name, [...(map.get(i.name) ?? []), i]));
  return map;
}

function readRows(buffer: ArrayBuffer): any[][] {
  const wb = XLSX.read(buffer, { type: 'array' });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  return XLSX.utils.sheet_to_json(sheet, { header: 1 });
}

// ═══════════════════════════════════════════
// 장소 (Places)
// ═══════════════════════════════════════════

const placeHeaderAliases: Record<string, string> = {
  '시군': 'city', '지역': 'city',
  '카테고리': 'category', '분류': 'category', '주제': 'category',
  '세부분류': 'subCategory', '세부카테고리': 'subCategory', '소분류': 'subCategory',
  '장소': 'name', '장소명': 'name', '이름': 'name',
  '설명': 'description', '소개': 'description',
  '주소': 'address', '도로명주소': 'address', '도로명': 'address',
  '위도': 'lat', '경도': 'lng', '학년': 'grade',
  '홈페이지': 'referenceUrl', '웹사이트': 'referenceUrl',
  '이미지': 'imageUrl', '이미지url': 'imageUrl', '사진': 'imageUrl',
  '유튜브': 'youtubeUrl', 'youtube': 'youtubeUrl', '영상': 'youtubeUrl',
};

export interface ExcelUploadResult {
  added: number;
  updated: number;
  total: number;
}

/**
 * Excel → Place[] 파싱 (이름 기반 중복 체크용 ID 생성)
 */
export function parseExcelToPlaces(buffer: ArrayBuffer): ParsedExcel<Place> {
  const rows = readRows(buffer);
  if (rows.length < 2) return { items: [], skipped: 0 };
  const headerMap = mapHeaders(rows[0].map(String), placeHeaderAliases);
  const places: Place[] = [];
  let skipped = 0;

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.length === 0) continue;
    const data: Record<string, string> = {};
    Object.entries(headerMap).forEach(([idx, key]) => {
      data[key] = row[Number(idx)] != null ? String(row[Number(idx)]).trim() : '';
    });
    if (Object.values(data).every(v => !v)) continue; // 완전히 빈 행

    const name = data.name;
    const lat = parseNumber(data.lat);
    const lng = parseNumber(data.lng);
    if (!name || !isValidCoord(lat, lng)) { skipped++; continue; }

    const category = lookupLabel(data.category, categoryMap) || 'tourism';
    const subCategory = lookupLabel(data.subCategory, subCategoryMap);
    const grade = parseGrade(data.grade);
    const city = data.city || '';
    const id = `excel-${city}-${name}`.replace(/\s/g, '-').toLowerCase();

    places.push({
      id, name, category,
      subCategory: category === 'public' ? subCategory : undefined,
      description: data.description || '',
      address: data.address || '',
      lat, lng, grade,
      referenceUrl: data.referenceUrl || undefined,
      imageUrl: data.imageUrl || undefined,
      youtubeUrl: data.youtubeUrl || undefined,
    });
  }
  return { items: places, skipped };
}

const PLACE_EXCEL_FIELDS = ['name', 'category', 'subCategory', 'description', 'address', 'lat', 'lng', 'grade', 'referenceUrl', 'imageUrl', 'youtubeUrl'] as const;

export interface ExcelChange<T> {
  /** 저장할 전체 값 (기존 항목이면 기존 값 위에 엑셀 값을 덮어쓴 결과) */
  item: T;
  /** 기존 항목에서 실제로 달라진 값만. 새 항목이면 undefined */
  changes?: Partial<T>;
}

/**
 * 중복 체크: 이름이 같은 기존 장소는 달라진 값만 수정, 새 장소만 추가.
 * 내용이 같은 행은 저장 대상에서 빼서(unchanged) 불필요한 저장을 하지 않는다.
 */
export function deduplicatePlaces(newPlaces: Place[], existingPlaces: Place[]): { toSave: ExcelChange<Place>[]; added: number; updated: number; unchanged: number } {
  const existingByName = groupByName(existingPlaces.map((p) => ({ ...p, grade: p.grade ?? 'all' })));

  let added = 0, updated = 0, unchanged = 0;
  const toSave: ExcelChange<Place>[] = [];

  for (const np of newPlaces) {
    const match = findByName(np, existingByName.get(np.name), PLACE_EXCEL_FIELDS);
    if (match) {
      const { existing, changes } = match;
      if (Object.keys(changes).length === 0) { unchanged++; continue; }
      // 기존 ID와 엑셀에 없는 값(유래 등)은 유지
      toSave.push({ item: { ...existing, ...changes, id: existing.id }, changes });
      updated++;
    } else {
      toSave.push({ item: np });
      added++;
    }
  }
  return { toSave, added, updated, unchanged };
}

/** Place[] → Excel 다운로드 */
export function exportPlacesToExcel(places: Place[], filename = '거제탐험대_장소데이터.xlsx') {
  const headers = ['시군', '카테고리', '세부분류', '장소명', '설명', '도로명주소', '위도', '경도', '학년', '홈페이지', '이미지URL', '유튜브'];
  const data = places.map(p => {
    const city = p.address?.match(/경상남도\s+(\S+)/)?.[1] || '';
    return [city, reverseCategoryMap[p.category] || p.category, p.subCategory ? (reverseSubCategoryMap[p.subCategory] || p.subCategory) : '', p.name, p.description, p.address, p.lat, p.lng, p.grade === 'all' ? '전체' : String(p.grade || '전체'), p.referenceUrl || '', p.imageUrl || '', p.youtubeUrl || ''];
  });
  const ws = XLSX.utils.aoa_to_sheet([headers, ...data]);
  ws['!cols'] = [{ wch: 10 }, { wch: 8 }, { wch: 10 }, { wch: 20 }, { wch: 30 }, { wch: 35 }, { wch: 12 }, { wch: 12 }, { wch: 6 }, { wch: 25 }, { wch: 25 }, { wch: 25 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, '장소데이터');
  XLSX.writeFile(wb, filename);
}

// ═══════════════════════════════════════════
// 콘텐츠 (Content)
// ═══════════════════════════════════════════

const contentHeaderAliases: Record<string, string> = {
  '카테고리': 'contentType', '분류': 'contentType', '유형': 'contentType',
  '이름': 'name', '콘텐츠명': 'name', '제목': 'name',
  '설명': 'description', '소개': 'description', '내용': 'description',
  '위도': 'lat', '경도': 'lng', '학년': 'grade',
  '아이콘': 'icon', '이모지': 'icon',
  '이미지': 'imageUrl', '이미지url': 'imageUrl', '사진': 'imageUrl',
  '출처': 'source', '자료출처': 'source',
  '홈페이지': 'referenceUrl', '웹사이트': 'referenceUrl', '참고링크': 'referenceUrl',
  '유튜브': 'youtubeUrl', 'youtube': 'youtubeUrl', '영상': 'youtubeUrl',
};

/** Excel → MapContent[] 파싱 */
export function parseExcelToContent(buffer: ArrayBuffer): ParsedExcel<MapContent> {
  const rows = readRows(buffer);
  if (rows.length < 2) return { items: [], skipped: 0 };
  const headerMap = mapHeaders(rows[0].map(String), contentHeaderAliases);
  const contents: MapContent[] = [];
  let skipped = 0;

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.length === 0) continue;
    const data: Record<string, string> = {};
    Object.entries(headerMap).forEach(([idx, key]) => {
      data[key] = row[Number(idx)] != null ? String(row[Number(idx)]).trim() : '';
    });
    if (Object.values(data).every(v => !v)) continue; // 완전히 빈 행

    const name = data.name;
    const lat = parseNumber(data.lat);
    const lng = parseNumber(data.lng);
    if (!name || !isValidCoord(lat, lng)) { skipped++; continue; }

    const contentType = lookupLabel(data.contentType, contentCategoryMap) || 'story';
    const grade = parseGrade(data.grade);
    const id = `excel-content-${name}`.replace(/\s/g, '-').toLowerCase();

    contents.push({
      id, name, contentType,
      description: data.description || '',
      lat, lng, grade,
      icon: data.icon || '📍',
      imageUrl: data.imageUrl || undefined,
      source: data.source || undefined,
      referenceUrl: data.referenceUrl || undefined,
      youtubeUrl: data.youtubeUrl || undefined,
    });
  }
  return { items: contents, skipped };
}

const CONTENT_EXCEL_FIELDS = ['name', 'contentType', 'description', 'lat', 'lng', 'grade', 'icon', 'imageUrl', 'source', 'referenceUrl', 'youtubeUrl'] as const;

/** 콘텐츠 중복 체크 — 이름이 같으면 달라진 값만 수정 */
export function deduplicateContent(newContent: MapContent[], existingContent: MapContent[]): { toSave: ExcelChange<MapContent>[]; added: number; updated: number; unchanged: number } {
  const existingByName = groupByName(existingContent.map((c) => ({ ...c, grade: c.grade ?? 'all', icon: c.icon || '📍' })));

  let added = 0, updated = 0, unchanged = 0;
  const toSave: ExcelChange<MapContent>[] = [];

  for (const nc of newContent) {
    const match = findByName(nc, existingByName.get(nc.name), CONTENT_EXCEL_FIELDS);
    if (match) {
      const { existing, changes } = match;
      if (Object.keys(changes).length === 0) { unchanged++; continue; }
      toSave.push({ item: { ...existing, ...changes, id: existing.id }, changes });
      updated++;
    } else {
      toSave.push({ item: nc });
      added++;
    }
  }
  return { toSave, added, updated, unchanged };
}

/** MapContent[] → Excel 다운로드 */
export function exportContentToExcel(contents: MapContent[], filename = '거제탐험대_콘텐츠데이터.xlsx') {
  const headers = ['카테고리', '이름', '설명', '위도', '경도', '학년', '아이콘', '출처', '홈페이지', '이미지URL', '유튜브'];
  const data = contents.map(c => [
    reverseContentCategoryMap[c.contentType] || c.contentType,
    c.name, c.description, c.lat, c.lng,
    c.grade === 'all' ? '전체' : String(c.grade || '전체'),
    c.icon || '📍', c.source || '', c.referenceUrl || '', c.imageUrl || '', c.youtubeUrl || '',
  ]);
  const ws = XLSX.utils.aoa_to_sheet([headers, ...data]);
  ws['!cols'] = [{ wch: 12 }, { wch: 20 }, { wch: 35 }, { wch: 12 }, { wch: 12 }, { wch: 6 }, { wch: 6 }, { wch: 20 }, { wch: 25 }, { wch: 25 }, { wch: 25 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, '콘텐츠데이터');
  XLSX.writeFile(wb, filename);
}

// ═══════════════════════════════════════════
// 경남 시군 (Gyeongnam Cities)
// ═══════════════════════════════════════════

const gyeongnamHeaderAliases: Record<string, string> = {
  '시군명': 'name', '이름': 'name', '시군': 'name',
  '한자': 'nameHanja', '한자명': 'nameHanja',
  '인구': 'population', '면적': 'area',
  '마스코트': 'mascot', '마스코트이모지': 'mascotEmoji', '이모지': 'mascotEmoji',
  '마스코트이미지': 'mascotImageUrl',
  '로고': 'logoUrl', '로고url': 'logoUrl',
  '공식사이트': 'officialSite', '홈페이지': 'officialSite',
  '이름유래': 'nameOrigin', '유래': 'nameOrigin',
  '위도': 'lat', '경도': 'lng',
  '주요특징': 'highlights', '특징': 'highlights',
};

/** Excel → GyeongnamCity partial[] 파싱 */
export function parseExcelToGyeongnam(buffer: ArrayBuffer): Partial<GyeongnamCity>[] {
  const rows = readRows(buffer);
  if (rows.length < 2) return [];
  const headerMap = mapHeaders(rows[0].map(String), gyeongnamHeaderAliases);
  const cities: Partial<GyeongnamCity>[] = [];

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.length === 0) continue;
    const data: Record<string, string> = {};
    Object.entries(headerMap).forEach(([idx, key]) => {
      data[key] = row[Number(idx)] != null ? String(row[Number(idx)]).trim() : '';
    });

    const name = data.name;
    if (!name) continue;

    const city: Partial<GyeongnamCity> & { name: string } = { name };
    if (data.nameHanja) city.nameHanja = data.nameHanja;
    if (data.population) {
      const population = Math.round(parseNumber(data.population));
      if (Number.isFinite(population) && population > 0) city.population = population;
    }
    if (data.area) {
      const area = parseNumber(data.area);
      if (Number.isFinite(area) && area > 0) city.area = area;
    }
    if (data.mascot) city.mascot = data.mascot;
    if (data.mascotEmoji) city.mascotEmoji = data.mascotEmoji;
    if (data.mascotImageUrl) city.mascotImageUrl = data.mascotImageUrl;
    if (data.logoUrl) city.logoUrl = data.logoUrl;
    if (data.officialSite) city.officialSite = data.officialSite;
    if (data.nameOrigin) city.nameOrigin = data.nameOrigin;
    if (data.lat && data.lng) {
      const lat = parseNumber(data.lat);
      const lng = parseNumber(data.lng);
      if (isValidCoord(lat, lng)) { city.lat = lat; city.lng = lng; }
    }
    if (data.highlights) city.highlights = data.highlights.split(',').map(s => s.trim()).filter(Boolean);

    cities.push(city);
  }
  return cities;
}

/** GyeongnamCity[] → Excel 다운로드 */
export function exportGyeongnamToExcel(cities: GyeongnamCity[], filename = '거제탐험대_경남시군데이터.xlsx') {
  const headers = ['시군명', '한자', '인구', '면적', '마스코트', '이모지', '공식사이트', '이름유래', '위도', '경도', '주요특징', '로고URL', '마스코트이미지'];
  const data = cities.map(c => [
    c.name, c.nameHanja, c.population, c.area, c.mascot, c.mascotEmoji,
    c.officialSite, c.nameOrigin, c.lat, c.lng,
    c.highlights.join(', '), c.logoUrl || '', c.mascotImageUrl || '',
  ]);
  const ws = XLSX.utils.aoa_to_sheet([headers, ...data]);
  ws['!cols'] = [{ wch: 10 }, { wch: 10 }, { wch: 10 }, { wch: 8 }, { wch: 10 }, { wch: 6 }, { wch: 25 }, { wch: 40 }, { wch: 10 }, { wch: 10 }, { wch: 30 }, { wch: 25 }, { wch: 25 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, '경남시군');
  XLSX.writeFile(wb, filename);
}
