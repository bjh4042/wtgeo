// 학생 기록과 화면 설정. 모두 이 기기(localStorage)에만 저장하고 서버로 보내지 않는다.

export type TextSize = 'normal' | 'large' | 'board';

export interface LastVisit { school: string; grade: 3 | 4 }

export interface PickedPlace { id: string; name: string; lat?: number; lng?: number; note: string }
export interface BudgetRow { name: string; price: number }
export interface StepAnswer {
  places?: PickedPlace[];
  choices?: string[];
  text?: string;
  rows?: BudgetRow[];
  budget?: number;
}
export interface WorksheetRecord { answers: Record<string, StepAnswer>; updatedAt: number }

const TEXT_SIZE_KEY = 'wtgeo-text-size';
const LAST_VISIT_KEY = 'wtgeo-last-visit';
const WORKSHEET_KEY = 'wtgeo-worksheets';
const STAMP_KEYS = { 3: 'wtgeo-stamps-3', 4: 'wtgeo-stamps-4' } as const;
const GUIDE_KEY = 'wtgeo-guide-seen';
const FAVORITE_KEYS = ['geoje-favorites', 'geoje-course-name'];

export const RECORDS_RESET_EVENT = 'wtgeo-records-reset';

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch { return fallback; }
}

/** 저장 공간이 없거나 막혀 있어도 화면은 계속 쓸 수 있어야 한다. 저장했으면 true. */
function write(key: string, value: unknown): boolean {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
}

const ROOT_FONT: Record<TextSize, string> = { normal: '100%', large: '118%', board: '140%' };

export function getTextSize(): TextSize {
  const v = read<string>(TEXT_SIZE_KEY, 'normal');
  return v === 'large' || v === 'board' ? v : 'normal';
}

/** 글자뿐 아니라 버튼·여백도 함께 커지도록 rem 기준 크기를 바꾼다. */
export function applyTextSize(size: TextSize): void {
  document.documentElement.style.fontSize = ROOT_FONT[size];
  document.documentElement.dataset.textSize = size;
  write(TEXT_SIZE_KEY, size);
}

export function getLastVisit(): LastVisit | null {
  const v = read<LastVisit | null>(LAST_VISIT_KEY, null);
  return v && typeof v.school === 'string' && (v.grade === 3 || v.grade === 4) ? v : null;
}
export const saveLastVisit = (visit: LastVisit) => write(LAST_VISIT_KEY, visit);

export const isGuideSeen = () => read<boolean>(GUIDE_KEY, false) === true;
export const markGuideSeen = () => write(GUIDE_KEY, true);

export function getWorksheets(): Record<string, WorksheetRecord> {
  const v = read<Record<string, WorksheetRecord>>(WORKSHEET_KEY, {});
  return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
}
export function saveWorksheet(activityId: string, answers: Record<string, StepAnswer>): boolean {
  return write(WORKSHEET_KEY, { ...getWorksheets(), [activityId]: { answers, updatedAt: Date.now() } });
}
export function deleteWorksheet(activityId: string): void {
  const all = getWorksheets();
  delete all[activityId];
  write(WORKSHEET_KEY, all);
}

/** 도장마다 읽은 자료 id (도장을 받을 만큼만 기억한다) */
export function getStampReads(grade: 3 | 4): Record<string, string[]> {
  const v = read<Record<string, string[]>>(STAMP_KEYS[grade], {});
  if (!v || typeof v !== 'object' || Array.isArray(v)) return {};
  return Object.fromEntries(Object.entries(v).filter(([, ids]) => Array.isArray(ids)));
}
/** 자료를 읽었다고 적는다. 새로 적었으면 true. */
export function addStampRead(grade: 3 | 4, stampId: string, itemId: string): boolean {
  const all = getStampReads(grade);
  const ids = all[stampId] ?? [];
  if (ids.length >= 5 || ids.includes(itemId)) return false;
  return write(STAMP_KEYS[grade], { ...all, [stampId]: [...ids, itemId] });
}

export function hasStudentRecords(): boolean {
  return Object.keys(getStampReads(3)).length > 0 || Object.keys(getStampReads(4)).length > 0 || read<unknown[]>(FAVORITE_KEYS[0], []).length > 0 || Object.keys(getWorksheets()).length > 0;
}

/** 새로 시작하기: 앞 학생의 코스와 활동지, 도장을 지운다. 학교·학년과 글자 크기는 남긴다. */
export function resetStudentRecords(): void {
  try { [...FAVORITE_KEYS, WORKSHEET_KEY, STAMP_KEYS[3], STAMP_KEYS[4]].forEach((k) => localStorage.removeItem(k)); } catch { /* 무시 */ }
  window.dispatchEvent(new Event(RECORDS_RESET_EVENT));
}

/** 이 앱이 이 기기에 남긴 것을 모두 지운다. 화면에 남은 값까지 없애려면 이어서 새로 고쳐야 한다. */
export function clearDeviceData(): void {
  try {
    Object.keys(localStorage).filter((k) => /^(geoje|wtgeo)-/.test(k)).forEach((k) => localStorage.removeItem(k));
  } catch { /* 저장소를 쓸 수 없는 환경 */ }
}

export interface LessonLink { school: string; grade: 3 | 4; activity?: string }

export function buildLessonUrl(origin: string, link: LessonLink): string {
  const params = new URLSearchParams({ school: link.school, grade: String(link.grade) });
  if (link.activity) params.set('activity', link.activity);
  return `${origin}/?${params.toString()}`;
}

export function parseLessonLink(search: string): LessonLink | null {
  const params = new URLSearchParams(search);
  const school = params.get('school')?.trim();
  const grade = params.get('grade');
  if (!school || (grade !== '3' && grade !== '4')) return null;
  return { school, grade: grade === '3' ? 3 : 4, activity: params.get('activity') || undefined };
}
