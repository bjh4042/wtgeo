// Centralized data manager that merges cloud DB edits with defaults
import { places as defaultPlaces, Place, PlaceCategory } from './places';
import { stories, placenames, heritages, people, pastPresent, natureContent, MapContent, ContentCategory } from './content';
import { schools as defaultSchools, School, getInitialConsonant } from './schools';
import { supabase } from '@/integrations/supabase/client';
import { adminApi } from '@/lib/adminApi';
import { getAppImageUrl } from "@/lib/imageUrl";
import { withPhoto } from './photos';


export const SCHOOLS_UPDATED_EVENT = 'geoje-schools-updated';
export const PLACES_UPDATED_EVENT = 'geoje-places-updated';
export const CONTENT_UPDATED_EVENT = 'geoje-content-updated';

const basePlaces: Place[] = defaultPlaces.map(withPhoto);
const allDefaultContent: MapContent[] = [...stories, ...placenames, ...heritages, ...people, ...pastPresent, ...natureContent].map(withPhoto);
const defaultPlaceIds = new Set(defaultPlaces.map(p => p.id));
const defaultContentIds = new Set(allDefaultContent.map(c => c.id));

/** 앱에 기본으로 들어 있는 장소인지 (관리자가 추가한 장소가 아닌지) */
export function isDefaultPlaceId(id: string): boolean { return defaultPlaceIds.has(id); }
/** 앱에 기본으로 들어 있는 콘텐츠인지 */
export function isDefaultContentId(id: string): boolean { return defaultContentIds.has(id); }

/**
 * 기본 설명을 쉬운 말로 다시 쓴 때. 그보다 먼저 DB에 저장된 설명은 예전 기본 글을 베낀 것이라 쓰지 않는다.
 * 관리자가 이 뒤에 고친 설명은 그대로 쓴다. (2026-12-19 에 견주어 보니 우체국 3곳의 낱말과 거제대교 설명만 달랐고, 새 글에 반영했다)
 */
const DESCRIPTIONS_UPDATED_AT = Date.parse('2026-12-19T06:00:00Z');
function isOldText(row: { updated_at?: string | null }, isDefault: boolean): boolean {
  return isDefault && !(Date.parse(row.updated_at ?? '') >= DESCRIPTIONS_UPDATED_AT);
}

// ─── In-memory caches ───
let placeEditsCache: Record<string, Partial<Place>> = {};
let customPlacesCache: Place[] = [];
let contentEditsCache: Record<string, Partial<MapContent>> = {};
let customContentCache: MapContent[] = [];
let schoolEditsCache: Record<number, Partial<School>> = {};
/** 관리자가 고쳐 둔 학교 전화번호. 공개 권한으로는 읽을 수 없어 관리자로 들어온 뒤에만 채운다. */
let schoolPhonesCache: Record<number, string> | null = null;
let deletedPlaceIdsCache: string[] = [];
let siteSettingsCache: Record<string, any> = {};

let dataLoaded = false;

// ─── 공통 도우미 ───
type Grade = 3 | 4 | 'all';

function toGrade(value: unknown, fallback: Grade): Grade {
  if (value === 'all') return 'all';
  const n = Number(value);
  return n === 3 || n === 4 ? n : fallback;
}

/** localStorage 는 용량 초과·사생활 보호 모드에서 예외를 던질 수 있으므로 항상 감싼다. */
function persistLocal(key: string, value: unknown): void {
  try { localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value)); } catch { /* 저장 실패는 무시 (클라우드가 정본) */ }
}
function removeLocal(key: string): void {
  try { localStorage.removeItem(key); } catch { /* 무시 */ }
}
function readLocal<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch { return null; }
}

/** DB 값 → 수정 값. null 은 "수정 없음", 빈 문자열은 "비움으로 수정"을 뜻한다. */
function readImage(value: unknown): string | undefined {
  if (value == null) return undefined;
  return value ? getAppImageUrl(String(value)) ?? '' : '';
}

/**
 * 비울 수 있는 항목을 저장용 행에 넣는다.
 * 수정 값에 해당 항목이 들어 있으면(값이 비어 있어도) 그대로 보낸다 → 관리자가 지운 값이 DB에도 반영된다.
 */
function setClearable(row: Record<string, unknown>, column: string, source: object, key: string): void {
  if (key in source) row[column] = (source as Record<string, unknown>)[key] || '';
}

/** undefined·빈 문자열을 뺀 값만 남긴다. */
function definedOnly<T extends object>(obj: T): Partial<T> {
  const out: Partial<T> = {};
  (Object.keys(obj) as (keyof T)[]).forEach(k => {
    const v = obj[k];
    if (v !== undefined && v !== null && (v as unknown) !== '') out[k] = v;
  });
  return out;
}

function toStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((id: unknown): id is string => typeof id === 'string') : [];
}

/**
 * 공지 값 정리. 예전 버전은 문자열을 JSON 으로 한 번 더 감싸 저장했기 때문에
 * 따옴표로 감싸진 값이 오면 풀어서 돌려준다.
 */
function normalizeNotice(value: unknown): string | null {
  if (value == null) return null;
  let s = typeof value === 'string' ? value : JSON.stringify(value);
  for (let i = 0; i < 5 && s.length >= 2 && s.startsWith('"') && s.endsWith('"'); i++) {
    try {
      const parsed = JSON.parse(s);
      if (typeof parsed !== 'string') break;
      s = parsed;
    } catch { break; }
  }
  s = s.trim();
  return s || null;
}

/** 한국 시간 기준 날짜(YYYY-MM-DD). 방문자 통계는 DB에서 Asia/Seoul 기준으로 집계된다. */
export function getKstDateString(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date);
  const get = (type: string) => parts.find(p => p.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

function notifyAllUpdated(): void {
  window.dispatchEvent(new Event(PLACES_UPDATED_EVENT));
  window.dispatchEvent(new Event(CONTENT_UPDATED_EVENT));
  window.dispatchEvent(new Event(SCHOOLS_UPDATED_EVENT));
}

// ─── Load all data from cloud ───
export async function loadAllDataFromCloud(): Promise<void> {
  try {
    const [peRes, cpRes, ceRes, ccRes, seRes, ssRes] = await Promise.all([
      supabase.from('place_edits').select('*'),
      supabase.from('custom_places').select('*'),
      supabase.from('content_edits').select('*'),
      supabase.from('custom_content').select('*'),
      // 일반 사용자에게는 학교 전화번호를 제외한 공개 항목만 요청한다.
      supabase.from('school_edits').select('school_index, name, address, lat, lng, district, website, created_at, updated_at'),
      supabase.from('site_settings').select('*'),
    ]);

    // supabase-js 는 실패해도 예외를 던지지 않고 error 를 돌려준다.
    // 실패한 표만 이 기기에 남아 있는 값(관리자 기기)으로 대신한다.
    const failed = (name: string, res: { error: unknown }) => {
      if (!res.error) return false;
      console.error(`Failed to load ${name} from cloud:`, res.error);
      return true;
    };

    // Place edits
    if (failed('place_edits', peRes)) {
      placeEditsCache = readLocal('geoje-place-edits') ?? placeEditsCache;
    } else if (peRes.data) {
      const edits: Record<string, Partial<Place>> = {};
      peRes.data.forEach((row: any) => {
        const edit: any = {};
        const oldText = isOldText(row, defaultPlaceIds.has(row.place_id));
        if (row.name) edit.name = row.name;
        if (row.description && !oldText) edit.description = row.description;
        if (row.address) edit.address = row.address;
        if (row.lat != null) edit.lat = Number(row.lat);
        if (row.lng != null) edit.lng = Number(row.lng);
        if (row.category) edit.category = row.category;
        if (row.image_url != null) edit.imageUrl = readImage(row.image_url);
        if (row.origin != null && !(oldText && row.origin)) edit.origin = row.origin;
        if (row.reference_url != null) edit.referenceUrl = row.reference_url;
        if (row.youtube_url != null) edit.youtubeUrl = row.youtube_url;
        if (row.sub_category) edit.subCategory = row.sub_category;
        if (row.grade) edit.grade = toGrade(row.grade, 'all');
        edits[row.place_id] = edit;
      });
      placeEditsCache = edits;
    }

    // Custom places
    if (failed('custom_places', cpRes)) {
      customPlacesCache = readLocal('geoje-custom-places') ?? customPlacesCache;
    } else if (cpRes.data) {
      customPlacesCache = cpRes.data
        .filter((row: any) => row.lat != null && row.lng != null && Number.isFinite(Number(row.lat)) && Number.isFinite(Number(row.lng)))
        .map((row: any) => ({
          id: row.place_id,
          name: row.name,
          description: row.description || '',
          address: row.address || '',
          lat: Number(row.lat),
          lng: Number(row.lng),
          category: row.category as PlaceCategory,
          imageUrl: getAppImageUrl(row.image_url),
          origin: row.origin || undefined,
          referenceUrl: row.reference_url || undefined,
          youtubeUrl: row.youtube_url || undefined,
          subCategory: row.sub_category || undefined,
          grade: toGrade(row.grade, 3),
        })) as Place[];
    }

    // Content edits
    if (failed('content_edits', ceRes)) {
      contentEditsCache = readLocal('geoje-content-edits') ?? contentEditsCache;
    } else if (ceRes.data) {
      const edits: Record<string, Partial<MapContent>> = {};
      ceRes.data.forEach((row: any) => {
        const edit: any = {};
        if (row.name) edit.name = row.name;
        if (row.description && !isOldText(row, defaultContentIds.has(row.content_id))) edit.description = row.description;
        if (row.lat != null) edit.lat = Number(row.lat);
        if (row.lng != null) edit.lng = Number(row.lng);
        if (row.content_type) edit.contentType = row.content_type;
        if (row.icon) edit.icon = row.icon;
        if (row.image_url != null) edit.imageUrl = readImage(row.image_url);
        if (row.old_image_url != null) edit.oldImageUrl = readImage(row.old_image_url);
        if (row.old_image_caption != null && !isOldText(row, defaultContentIds.has(row.content_id))) edit.oldImageCaption = row.old_image_caption;
        if (row.source != null) edit.source = row.source;
        if (row.reference_url != null) edit.referenceUrl = row.reference_url;
        if (row.youtube_url != null) edit.youtubeUrl = row.youtube_url;
        if (row.grade) edit.grade = toGrade(row.grade, 'all');
        edits[row.content_id] = edit;
      });
      contentEditsCache = edits;
    }

    // Custom content
    if (failed('custom_content', ccRes)) {
      customContentCache = readLocal('geoje-custom-content') ?? customContentCache;
    } else if (ccRes.data) {
      customContentCache = ccRes.data
        .filter((row: any) => row.lat != null && row.lng != null && Number.isFinite(Number(row.lat)) && Number.isFinite(Number(row.lng)))
        .map((row: any) => ({
          id: row.content_id,
          name: row.name,
          description: row.description || '',
          lat: Number(row.lat),
          lng: Number(row.lng),
          contentType: row.content_type as ContentCategory,
          icon: row.icon || '📍',
          imageUrl: getAppImageUrl(row.image_url),
          oldImageUrl: getAppImageUrl(row.old_image_url),
          oldImageCaption: row.old_image_caption || undefined,
          source: row.source || undefined,
          referenceUrl: row.reference_url || undefined,
          youtubeUrl: row.youtube_url || undefined,
          grade: toGrade(row.grade, 3),
        })) as MapContent[];
    }

    // School edits
    if (failed('school_edits', seRes)) {
      schoolEditsCache = readLocal('geoje-school-edits') ?? schoolEditsCache;
    } else if (seRes.data) {
      const edits: Record<number, Partial<School>> = {};
      seRes.data.forEach((row: any) => {
        const edit: any = {};
        if (row.name) edit.name = row.name;
        if (row.address) edit.address = row.address;
        if (row.lat != null) edit.lat = Number(row.lat);
        if (row.lng != null) edit.lng = Number(row.lng);
        const phone = schoolPhonesCache?.[row.school_index];
        if (phone != null) edit.phone = phone;
        if (row.district) edit.district = row.district;
        if (row.website != null) edit.website = row.website;
        edits[row.school_index] = edit;
      });
      schoolEditsCache = edits;
    }

    // Site settings
    if (failed('site_settings', ssRes)) {
      deletedPlaceIdsCache = readLocal('geoje-deleted-places') ?? deletedPlaceIdsCache;
    } else if (ssRes.data) {
      const next: Record<string, any> = {};
      ssRes.data.forEach((row: any) => { next[row.key] = row.value; });
      if ('notice' in next) next['notice'] = normalizeNotice(next['notice']);
      siteSettingsCache = next;
      deletedPlaceIdsCache = toStringArray(next['deleted_place_ids']);
    }

    dataLoaded = true;
  } catch (e) {
    console.error('Failed to load data from cloud, falling back to localStorage:', e);
    loadFromLocalStorage();
    dataLoaded = true;
  }
  // 처음 불러온 값이 검색·학교 목록·방문자 수 등에 바로 반영되도록 알린다.
  notifyAllUpdated();
}

function loadFromLocalStorage() {
  placeEditsCache = readLocal('geoje-place-edits') ?? placeEditsCache;
  customPlacesCache = readLocal('geoje-custom-places') ?? customPlacesCache;
  contentEditsCache = readLocal('geoje-content-edits') ?? contentEditsCache;
  customContentCache = readLocal('geoje-custom-content') ?? customContentCache;
  schoolEditsCache = readLocal('geoje-school-edits') ?? schoolEditsCache;
  deletedPlaceIdsCache = toStringArray(readLocal('geoje-deleted-places'));
}

export function isDataLoaded(): boolean { return dataLoaded; }

// ─── Place operations ───
export function getMergedPlaces(): Place[] {
  // 예전 엑셀 업로드로 기본 장소와 같은 id 의 추가 장소가 생긴 경우, 두 번 나오지 않게 기본 장소에 합친다.
  const customById = new Map(customPlacesCache.map(p => [p.id, p] as const));
  const merged = basePlaces
    .filter(p => !deletedPlaceIdsCache.includes(p.id))
    .map(p => {
      const duplicate = customById.get(p.id);
      const edit = placeEditsCache[p.id];
      if (!duplicate && !edit) return p;
      return { ...p, ...(duplicate ? definedOnly(duplicate) : {}), ...edit } as Place;
    });
  return [...merged, ...customPlacesCache.filter(p => !defaultPlaceIds.has(p.id))];
}

export function getMergedPlacesByGrade(grade: 3 | 4): Place[] {
  return getMergedPlaces().filter(p => p.grade === grade || p.grade === 'all');
}

export async function savePlaceEdit(placeId: string, edit: Partial<Place>): Promise<void> {
  // 저장하면 수정 시각이 바뀌므로, DB에 남은 예전 설명이 다시 나오지 않도록 지금 글을 함께 보낸다.
  const base = basePlaces.find(p => p.id === placeId);
  const merged: Partial<Place> = { ...(base && { description: base.description, origin: base.origin }), ...placeEditsCache[placeId], ...edit };
  const row: any = { place_id: placeId, updated_at: new Date().toISOString() };
  if (merged.name) row.name = merged.name;
  if (merged.description) row.description = merged.description;
  if (merged.address) row.address = merged.address;
  if (merged.lat != null) row.lat = merged.lat;
  if (merged.lng != null) row.lng = merged.lng;
  if (merged.category) row.category = merged.category;
  setClearable(row, 'image_url', merged, 'imageUrl');
  setClearable(row, 'origin', merged, 'origin');
  setClearable(row, 'reference_url', merged, 'referenceUrl');
  setClearable(row, 'youtube_url', merged, 'youtubeUrl');
  if (merged.subCategory) row.sub_category = merged.subCategory;
  if (merged.grade != null) row.grade = String(merged.grade);

  // 클라우드 저장이 성공한 뒤에만 화면 데이터에 반영한다. (실패하면 그대로 예외 전달)
  try {
    await adminApi.upsert('place_edits', row, 'place_id');
  } catch (e) {
    console.error('Failed to save place edit:', e);
    throw e;
  }
  placeEditsCache = { ...placeEditsCache, [placeId]: merged };
  persistLocal('geoje-place-edits', placeEditsCache);
  window.dispatchEvent(new Event(PLACES_UPDATED_EVENT));
}

export async function saveCustomPlace(input: Place): Promise<void> {
  // 편집 화면에 없는 값(학년·세부분류 등)은 기존 값을 유지한다.
  const existing = customPlacesCache.find(p => p.id === input.id);
  const place: Place = existing ? { ...existing, ...input } : input;
  try {
    await adminApi.upsert('custom_places', {
      place_id: place.id,
      name: place.name,
      description: place.description,
      address: place.address || '',
      lat: place.lat,
      lng: place.lng,
      category: place.category,
      image_url: place.imageUrl || null,
      origin: place.origin || null,
      reference_url: place.referenceUrl || null,
      youtube_url: place.youtubeUrl || null,
      sub_category: place.subCategory || null,
      grade: String(place.grade || 'all'),
    }, 'place_id');
  } catch (e) {
    console.error('Failed to save custom place:', e);
    throw e;
  }
  customPlacesCache = existing
    ? customPlacesCache.map(p => (p.id === place.id ? place : p))
    : [...customPlacesCache, place];
  persistLocal('geoje-custom-places', customPlacesCache);
  window.dispatchEvent(new Event(PLACES_UPDATED_EVENT));
}

export async function deletePlace(placeId: string): Promise<void> {
  if (!isDefaultPlaceId(placeId)) {
    try {
      await adminApi.delete('custom_places', { match: { place_id: placeId } });
    } catch (e) {
      console.error('Failed to delete custom place:', e);
      throw e;
    }
    customPlacesCache = customPlacesCache.filter(p => p.id !== placeId);
    persistLocal('geoje-custom-places', customPlacesCache);
    window.dispatchEvent(new Event(PLACES_UPDATED_EVENT));
    return;
  }

  const nextDeleted = Array.from(new Set([...deletedPlaceIdsCache, placeId]));
  try {
    await Promise.all([
      adminApi.delete('place_edits', { match: { place_id: placeId } }),
      // 같은 id 로 남아 있는 추가 장소 사본(예전 엑셀 업로드)도 함께 지운다.
      adminApi.delete('custom_places', { match: { place_id: placeId } }),
      adminApi.upsert('site_settings', {
        key: 'deleted_place_ids',
        value: nextDeleted,
        updated_at: new Date().toISOString(),
      }, 'key'),
    ]);
  } catch (e) {
    console.error('Failed to delete place:', e);
    throw e;
  }

  deletedPlaceIdsCache = nextDeleted;
  siteSettingsCache['deleted_place_ids'] = nextDeleted;
  const { [placeId]: _removed, ...restEdits } = placeEditsCache;
  placeEditsCache = restEdits;
  customPlacesCache = customPlacesCache.filter(p => p.id !== placeId);
  persistLocal('geoje-place-edits', placeEditsCache);
  persistLocal('geoje-custom-places', customPlacesCache);
  persistLocal('geoje-deleted-places', deletedPlaceIdsCache);
  window.dispatchEvent(new Event(PLACES_UPDATED_EVENT));
}

// ─── Content operations ───
function getDeletedContentIds(): string[] {
  return toStringArray(siteSettingsCache['deleted_content_ids']);
}

export function getMergedContent(): MapContent[] {
  const deletedContentIds = getDeletedContentIds();
  const customById = new Map(customContentCache.map(c => [c.id, c] as const));
  const merged = allDefaultContent
    .filter(c => !deletedContentIds.includes(c.id))
    .map(c => {
      const duplicate = customById.get(c.id);
      const edit = contentEditsCache[c.id];
      if (!duplicate && !edit) return c;
      return { ...c, ...(duplicate ? definedOnly(duplicate) : {}), ...edit } as MapContent;
    });
  return [...merged, ...customContentCache.filter(c => !defaultContentIds.has(c.id))];
}

export function getMergedContentByCategory(contentType: ContentCategory, grade?: 3 | 4): MapContent[] {
  const all = getMergedContent();
  const filtered = all.filter(c => c.contentType === contentType);
  if (grade) return filtered.filter(i => i.grade === grade || i.grade === 'all');
  return filtered;
}

export async function saveContentEdit(contentId: string, edit: Partial<MapContent>): Promise<void> {
  const base = allDefaultContent.find(c => c.id === contentId);
  const merged: Partial<MapContent> = { ...(base && { description: base.description, oldImageCaption: base.oldImageCaption }), ...contentEditsCache[contentId], ...edit };
  const row: any = { content_id: contentId, updated_at: new Date().toISOString() };
  if (merged.name) row.name = merged.name;
  if (merged.description) row.description = merged.description;
  if (merged.lat != null) row.lat = merged.lat;
  if (merged.lng != null) row.lng = merged.lng;
  if (merged.contentType) row.content_type = merged.contentType;
  if (merged.icon) row.icon = merged.icon;
  setClearable(row, 'image_url', merged, 'imageUrl');
  setClearable(row, 'old_image_url', merged, 'oldImageUrl');
  setClearable(row, 'old_image_caption', merged, 'oldImageCaption');
  setClearable(row, 'source', merged, 'source');
  setClearable(row, 'reference_url', merged, 'referenceUrl');
  setClearable(row, 'youtube_url', merged, 'youtubeUrl');
  if (merged.grade != null) row.grade = String(merged.grade);

  try {
    await adminApi.upsert('content_edits', row, 'content_id');
  } catch (e) {
    console.error('Failed to save content edit:', e);
    throw e;
  }
  contentEditsCache = { ...contentEditsCache, [contentId]: merged };
  persistLocal('geoje-content-edits', contentEditsCache);
  window.dispatchEvent(new Event(CONTENT_UPDATED_EVENT));
}

export async function saveCustomContent(input: MapContent): Promise<void> {
  const existing = customContentCache.find(c => c.id === input.id);
  const content: MapContent = existing ? { ...existing, ...input } : input;
  try {
    const row: any = {
      content_id: content.id,
      name: content.name,
      description: content.description,
      lat: content.lat,
      lng: content.lng,
      content_type: content.contentType,
      icon: content.icon || '📍',
      image_url: content.imageUrl || null,
      old_image_url: content.oldImageUrl || null,
      old_image_caption: content.oldImageCaption || null,
      source: content.source || null,
      reference_url: content.referenceUrl || null,
      youtube_url: content.youtubeUrl || null,
      grade: String(content.grade || 'all'),
    };
    await adminApi.upsert('custom_content', row, 'content_id');
  } catch (e) {
    console.error('Failed to save custom content:', e);
    throw e;
  }
  customContentCache = existing
    ? customContentCache.map(c => (c.id === content.id ? content : c))
    : [...customContentCache, content];
  persistLocal('geoje-custom-content', customContentCache);
  window.dispatchEvent(new Event(CONTENT_UPDATED_EVENT));
}

export async function deleteContent(contentId: string): Promise<void> {
  if (!isDefaultContentId(contentId)) {
    // Custom content - just remove it
    try {
      await adminApi.delete('custom_content', { match: { content_id: contentId } });
    } catch (e) {
      console.error('Failed to delete custom content:', e);
      throw e;
    }
    customContentCache = customContentCache.filter(c => c.id !== contentId);
    persistLocal('geoje-custom-content', customContentCache);
    window.dispatchEvent(new Event(CONTENT_UPDATED_EVENT));
    return;
  }

  // Default content - use tombstone
  const nextDeleted = Array.from(new Set([...getDeletedContentIds(), contentId]));
  try {
    await Promise.all([
      adminApi.delete('content_edits', { match: { content_id: contentId } }),
      adminApi.delete('custom_content', { match: { content_id: contentId } }),
      adminApi.upsert('site_settings', {
        key: 'deleted_content_ids',
        value: nextDeleted,
        updated_at: new Date().toISOString(),
      }, 'key'),
    ]);
  } catch (e) {
    console.error('Failed to delete content:', e);
    throw e;
  }

  siteSettingsCache['deleted_content_ids'] = nextDeleted;
  const { [contentId]: _removed, ...restEdits } = contentEditsCache;
  contentEditsCache = restEdits;
  customContentCache = customContentCache.filter(c => c.id !== contentId);
  persistLocal('geoje-content-edits', contentEditsCache);
  persistLocal('geoje-custom-content', customContentCache);
  window.dispatchEvent(new Event(CONTENT_UPDATED_EVENT));
}

export async function deleteCustomContent(contentId: string): Promise<void> {
  return deleteContent(contentId);
}

// ─── School operations ───
export function getMergedSchools(): School[] {
  return defaultSchools.map((school, index) => {
    const edit = schoolEditsCache[index];
    return edit ? { ...school, ...edit } as School : school;
  });
}

export function getMergedSchoolByName(name: string): School | null {
  const mergedSchools = getMergedSchools();
  const exactMatch = mergedSchools.find(s => s.name === name);
  if (exactMatch) return exactMatch;
  const defaultIndex = defaultSchools.findIndex(s => s.name === name);
  return defaultIndex >= 0 ? mergedSchools[defaultIndex] : null;
}

/** 관리자로 들어온 뒤 고쳐 둔 전화번호를 불러온다. */
export async function loadSchoolPhones(): Promise<void> {
  const res = await adminApi.select('school_edits', { columns: 'school_index, phone' }) as { data?: { school_index: number; phone: string | null }[] };
  if (!res?.data) throw new Error('학교 전화번호를 불러오지 못했습니다.');
  const phones: Record<number, string> = {};
  for (const row of res.data) if (row.phone != null) phones[row.school_index] = row.phone;
  schoolPhonesCache = phones;
  const next = { ...schoolEditsCache };
  for (const [i, phone] of Object.entries(phones)) next[Number(i)] = { ...next[Number(i)], phone };
  schoolEditsCache = next;
  window.dispatchEvent(new Event(SCHOOLS_UPDATED_EVENT));
}

export async function saveSchoolEdit(index: number, edit: Partial<School>): Promise<void> {
  const merged: Partial<School> = { ...schoolEditsCache[index], ...edit };
  // 고쳐 둔 번호를 불러오지 못했으면 화면의 번호는 기본값이다. 직접 바꾼 때가 아니면 저장하지 않아 DB 값을 지킨다.
  const keepPhone = !schoolPhonesCache && (edit.phone ?? '') === (getMergedSchools()[index]?.phone ?? '');
  const row: any = { school_index: index, updated_at: new Date().toISOString() };
  if (merged.name) row.name = merged.name;
  if (merged.address) row.address = merged.address;
  if (merged.lat != null) row.lat = merged.lat;
  if (merged.lng != null) row.lng = merged.lng;
  if (!keepPhone) setClearable(row, 'phone', merged, 'phone');
  if (merged.district) row.district = merged.district;
  setClearable(row, 'website', merged, 'website');

  try {
    await adminApi.upsert('school_edits', row, 'school_index');
  } catch (e) {
    console.error('Failed to save school edit:', e);
    throw e;
  }
  if (schoolPhonesCache && 'phone' in merged) schoolPhonesCache = { ...schoolPhonesCache, [index]: merged.phone ?? '' };
  schoolEditsCache = { ...schoolEditsCache, [index]: merged };
  persistLocal('geoje-school-edits', schoolEditsCache);
  window.dispatchEvent(new Event(SCHOOLS_UPDATED_EVENT));
}

// ─── Site settings ───
export function getNotice(): string | null {
  return normalizeNotice(siteSettingsCache['notice']);
}

export async function getNoticeFromCloud(): Promise<string | null> {
  try {
    const { data, error } = await supabase.from('site_settings').select('value').eq('key', 'notice').maybeSingle();
    if (error) throw error;
    const notice = normalizeNotice(data?.value);
    if (notice) siteSettingsCache['notice'] = notice;
    else delete siteSettingsCache['notice'];
    return notice;
  } catch (e) { console.error('Failed to fetch notice:', e); }
  return null;
}

export async function saveNotice(notice: string | null): Promise<void> {
  try {
    if (notice) {
      // jsonb 열에 문자열 그대로 저장한다. (JSON.stringify 로 한 번 더 감싸지 않는다)
      await adminApi.upsert('site_settings', { key: 'notice', value: notice, updated_at: new Date().toISOString() }, 'key');
    } else {
      await adminApi.delete('site_settings', { match: { key: 'notice' } });
    }
  } catch (e) { console.error('Failed to save notice:', e); throw e; }

  if (notice) {
    siteSettingsCache['notice'] = notice;
    persistLocal('geoje-explorer-notice', notice);
  } else {
    delete siteSettingsCache['notice'];
    removeLocal('geoje-explorer-notice');
  }
}

export function getSiteInfo(): { serviceName: string; version: string; devTool: string; mapApi: string; dataSource: string; siteNotice: string; devName: string; devTitle1: string; devTitle2: string; devTitle3: string; devEmail: string } {
  const DEFAULT = {
    serviceName: '거제탐험대', version: '1.0', devTool: 'Lovable', mapApi: 'Kakao MAP',
    dataSource: '공식 웹페이지',
    siteNotice: '알림: 본 웹서비스는 타이핑 및 조사 학습이 제한적인 학생들을 위하여 학생들의 개인정보를 수집하지 않고, 우리 지역 거제를 쉽고 재미있게 탐험하기 위해 제작되었습니다. 데이터 수집 및 제작 시점에 따라 실제 장소의 내용이 다소 상이할 수 있으므로 사실 정보는 검색 엔진을 적극 활용하시길 바랍니다.',
    devName: '', devTitle1: '경남 초등학교 교사', devTitle2: '참쌤스쿨 크루', devTitle3: '교사 크리에이터 협회 회원', devEmail: 'bjh4042@naver.com',
  };
  // DB에 저장된 예전 안내문에서 성취기준을 말하는 부분은 보여 주지 않는다.
  const clean = (info: typeof DEFAULT) => ({ ...info, siteNotice: String(info.siteNotice ?? '').replace('성취기준과 별도로 ', '') });
  const cloud = siteSettingsCache['site_info'];
  if (cloud) {
    try {
      const parsed = typeof cloud === 'string' ? JSON.parse(cloud) : cloud;
      if (parsed && typeof parsed === 'object') return clean({ ...DEFAULT, ...parsed });
    } catch { /* 형식이 잘못된 값은 무시하고 기본값 사용 */ }
  }
  const saved = readLocal<Record<string, string>>('geoje-site-info');
  if (saved && typeof saved === 'object') return clean({ ...DEFAULT, ...saved });
  return DEFAULT;
}

export async function saveSiteInfo(info: any): Promise<void> {
  try {
    await adminApi.upsert('site_settings', { key: 'site_info', value: info, updated_at: new Date().toISOString() }, 'key');
  } catch (e) { console.error('Failed to save site info:', e); throw e; }
  siteSettingsCache['site_info'] = info;
  persistLocal('geoje-site-info', info);
}

export function getVisitorCount(): number {
  const cloud = siteSettingsCache['visitor_count'];
  if (cloud) return typeof cloud === 'number' ? cloud : parseInt(String(cloud), 10) || 0;
  return 0;
}

export function getTodayVisitorCount(): number {
  // DB 함수는 한국 시간 기준 날짜로 집계한다. ('visitor_today' 가 정본, 예전 키는 호환용)
  const today = getKstDateString();
  const candidates = [
    siteSettingsCache['visitor_today'],
    siteSettingsCache['today_visitor_count'],
  ];
  for (const cloud of candidates) {
    if (cloud && typeof cloud === 'object') {
      const { date, count } = cloud as { date: string; count: number };
      if (date === today) return count || 0;
    }
  }
  // Fallback: derive from daily stats
  const daily = (siteSettingsCache['visitor_daily'] || siteSettingsCache['daily_visitor_stats']) as Record<string, number> | undefined;
  return daily?.[today] || 0;
}

export function getCloudHourlyStats(): { hour: string; count: number }[] {
  // Prefer new key written by DB function
  const cloud = (siteSettingsCache['visitor_hourly'] || siteSettingsCache['hourly_visitor_stats']) as Record<string, number> | undefined;
  const today = getKstDateString();
  const result: { hour: string; count: number }[] = [];
  for (let h = 0; h < 24; h++) {
    const key = `${today}-${String(h).padStart(2, '0')}`;
    result.push({ hour: `${h}시`, count: cloud?.[key] || 0 });
  }
  return result;
}

export function getCloudDailyStats(options?: { startDate?: string; endDate?: string; lastNDays?: number }): { date: string; fullDate: string; count: number }[] {
  // Prefer new key written by DB function
  const cloud = (siteSettingsCache['visitor_daily'] || siteSettingsCache['daily_visitor_stats']) as Record<string, number> | undefined;
  if (!cloud) return [];

  let entries = Object.entries(cloud).sort(([a], [b]) => a.localeCompare(b));

  if (options?.startDate || options?.endDate) {
    const start = options.startDate;
    const end = options.endDate;
    entries = entries.filter(([d]) => (!start || d >= start) && (!end || d <= end));
  } else {
    const n = options?.lastNDays ?? 14;
    entries = entries.slice(-n);
  }

  return entries.map(([date, count]) => ({ date: date.slice(5), fullDate: date, count }));
}

export async function incrementVisitorCount(): Promise<number> {
  const sessionKey = 'geoje-explorer-visited';
  try {
    if (sessionStorage.getItem(sessionKey)) return getVisitorCount();
  } catch { /* sessionStorage 를 쓸 수 없으면 그대로 진행 */ }

  try {
    // Atomic increment via edge function (service-role) — visitors can't call the RPC directly anymore.
    const { error } = await supabase.functions.invoke('track-visit', { body: {} });
    if (error) throw error;
    // 집계에 성공한 뒤에만 표시해, 실패한 방문은 다음에 다시 시도한다.
    try { sessionStorage.setItem(sessionKey, 'true'); } catch { /* 무시 */ }

    // Refresh caches from DB after atomic update
    const { data } = await supabase.from('site_settings')
      .select('key, value')
      .in('key', ['visitor_count', 'visitor_today', 'visitor_hourly', 'visitor_daily']);

    if (data) {
      data.forEach((row: any) => { siteSettingsCache[row.key] = row.value; });
    }
  } catch (e) { console.error('Failed to increment visitor:', e); }

  return getVisitorCount();
}

// ─── Consonant helpers ───
export function getMergedAvailableConsonants(): string[] {
  const consonantSet = new Set<string>();
  getMergedSchools().forEach(school => {
    const initial = getInitialConsonant(school.name[0]);
    consonantSet.add(initial);
  });
  return ['ㄱ','ㄴ','ㄷ','ㄹ','ㅁ','ㅂ','ㅅ','ㅇ','ㅈ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'].filter(c => consonantSet.has(c));
}

export function filterMergedSchoolsByConsonant(consonant: string): School[] {
  return getMergedSchools().filter(school => getInitialConsonant(school.name[0]) === consonant);
}
