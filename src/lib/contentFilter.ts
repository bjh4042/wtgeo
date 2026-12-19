/**
 * 공통 콘텐츠 필터 (학생 입력 보호용)
 * - 챗봇 입력, 장소 추가 신청 등 모든 학생 입력에서 재사용합니다.
 * - 금칙어 원문은 절대 사용자에게 다시 보여주지 않습니다.
 * - 정상적인 지명/학교명/문화재명을 막지 않도록 보수적으로 판정합니다.
 *
 * IMPORTANT: supabase/functions/_shared/contentFilter.ts 의 사본과 항상 함께 수정하세요.
 * (src/test/contentFilterSync.test.ts 가 두 구현의 불일치를 감지합니다.)
 */
import { forbiddenWords } from "@/data/forbiddenWords";

/** 오탐이 잦아 '단어 단위'로만 검사할 표현 (정상 지명·일반 단어에 자주 포함됨) */
const AMBIGUOUS = new Set([
  "쌍", "상놈", "찐", "찐따", "아파", "담배", "담배빵", "만남", "조건", "조건만남",
  "구라", "호구", "혐오", "극혐", "개극혐", "애미", "애비", "유방", "팬티", "빤스",
  "자살", "살해", "죽인다", "테러", "폭탄", "칼부림", "낙태", "성추행", "성폭행",
  "강간", "정공", "아싸", "에바", "덕후", "셔틀", "빵셔틀", "대가리", "주둥이",
  "뒷담", "뒷담화", "걸레", "똥개", "안습", "꼰대", "모텔", "로리", "한남", "페미",
  "유충", "후장", "야스", "찌찌", "보지", "자지", "꼬추", "잠지", "씹", "조까",
  "자위", "정따", "전따", "은따", "강따", "고따", "뒷따", "찐", "쪼다", "등신",
  "아파트", "만남의광장", "죽어라", "가슴 만지기", "엉덩이 만지기", "바지 벗어",
  "소리하네", "야한거", "야한글", "여대생", "오빠랑", "삥뜯기", "귓방망이", "아구창",
]);

/** 짧지만 명백한 욕설 (부분 일치 허용) */
const STRONG_SHORT = [
  "씨발", "시발", "씨빨", "개새끼", "새끼야", "새꺄", "병신", "븅신", "빙신", "지랄", "염병", "존나",
  "좆나", "좆까", "썅", "섹스", "야동", "앰창", "엠창", "느금", "짱깨", "쪽바리",
  "깜둥이", "뒈져", "개소리", "지랄하네",
];

/**
 * 혼자 쓰이면 욕이 아닌 낱말 (예: "새끼 고양이", "동물의 새끼").
 * 욕으로 쓰인 형태("개새끼", "새끼야" 등)는 따로 차단한다.
 */
const NEUTRAL = new Set(["새끼"]);

/** 정상 표현이지만 금칙어를 부분 문자열로 포함하는 경우 → 검사 전에 제거 */
const SAFE_PHRASES = [
  "시발점", "시발역", "시발택시", "아파트", "만남의광장", "만남의장소", "쌍계사",
  "쌍둥이", "쌍정", "쌍용", "쌍촌", "조건부", "호구조사", "유방암", "정공법",
  "담배잎", "상놈이름",
  // "○○시" 뒤에 "발…"로 시작하는 낱말을 붙여 쓴 경우 (도시발전, 거제시발표 등)
  "시발전", "시발표", "시발달", "시발생", "시발견", "시발행", "시발굴",
  "전염병", "감염병", "병신년", "번개소리",
];

/** 초성 욕설 (자모만 연속으로 등장할 때만 판정) */
const JAMO_PATTERNS = ["ㅅㅂ", "ㅆㅂ", "ㅄ", "ㅂㅅ", "ㅈㄹ", "ㄲㅈ", "ㄷㅊ", "ㅁㅊ"];

/** 영문/로마자 우회 */
const LATIN_PATTERNS = [
  "tlqkf", "Tlqkf", "wlfkf", "qudtls", "rotorl", "shibal", "sibal", "ssibal",
  "fuck", "fuk", "fxxk", "shit", "bitch", "asshole", "dick", "porn", "sex",
];

const LETTERS_ONLY = /[^ㄱ-ㆎ가-힣a-zA-Z0-9]/g;
const JAMO_ONLY = /[^ㄱ-ㆎ]/g;

/** 검사 전용 정규화 — 저장/표시에는 절대 사용하지 않습니다. */
export function normalizeForModeration(text: string): string {
  let s = (text || "").toLowerCase();
  s = s.replace(LETTERS_ONLY, ""); // 공백·특수문자 우회 차단
  s = s.replace(/(.)\1{2,}/g, "$1$1"); // 반복문자 정리
  for (const safe of SAFE_PHRASES) {
    const key = safe.toLowerCase().replace(LETTERS_ONLY, "");
    if (key) s = s.split(key).join("");
  }
  return s;
}

/**
 * 검사할 조각 목록을 만든다.
 * - 띄어쓰기로 나뉜 낱말을 하나씩 검사한다. 낱말 안의 특수문자·숫자는 지운다("개@새끼", "병1신").
 *   (문장 전체의 공백을 지우고 검사하면 "거제시 발전", "창원시 발표"가 욕설로 잘못 판정된다)
 * - 한 글자씩 띄어 쓴 우회("씨 발", "시 발 놈아")는 이어 붙여서 한 번 더 검사한다.
 */
function moderationChunks(text: string): string[] {
  const words = (text || "").split(/\s+/).filter(Boolean);
  const chunks = words.map((w) => normalizeForModeration(w)).filter(Boolean);

  const plain = words.map((w) => w.toLowerCase().replace(LETTERS_ONLY, ""));
  let i = 0;
  while (i < plain.length) {
    if (plain[i].length !== 1) { i++; continue; }
    let j = i;
    while (j < plain.length && plain[j].length === 1) j++;
    if (j - i >= 2) {
      // 한 글자 낱말이 2개 이상 이어진 구간 + 바로 뒤 낱말
      const joined = plain.slice(i, Math.min(j + 1, plain.length)).join("");
      const norm = normalizeForModeration(joined);
      if (norm) chunks.push(norm);
    }
    i = j;
  }
  return chunks;
}

/** 단어 경계 기반 토큰 목록 (짧고 모호한 표현용) */
function tokenize(text: string): string[] {
  return (text || "")
    .toLowerCase()
    .split(/[^ㄱ-ㆎ가-힣a-zA-Z0-9]+/)
    .filter(Boolean);
}

const strongWords: string[] = (() => {
  const set = new Set<string>(STRONG_SHORT.map((w) => w.replace(LETTERS_ONLY, "")));
  for (const raw of forbiddenWords) {
    const w = raw.toLowerCase().replace(LETTERS_ONLY, "");
    if (!w) continue;
    if (AMBIGUOUS.has(raw) || AMBIGUOUS.has(w)) continue;
    if (NEUTRAL.has(raw) || NEUTRAL.has(w)) continue;
    if (w.length >= 3) set.add(w);
  }
  return [...set].filter((w) => w.length >= 2);
})();

const tokenWords: string[] = (() => {
  const set = new Set<string>();
  for (const raw of forbiddenWords) {
    const w = raw.toLowerCase().replace(LETTERS_ONLY, "");
    if (!w || strongWords.includes(w)) continue;
    if (NEUTRAL.has(raw) || NEUTRAL.has(w)) continue;
    set.add(w);
  }
  return [...set];
})();

/** 금칙어 포함 여부 */
export function containsBlockedWord(text: string): boolean {
  if (!text) return false;
  for (const chunk of moderationChunks(text)) {
    for (const candidate of [chunk, chunk.replace(/[0-9]/g, "")]) {
      if (!candidate) continue;
      for (const w of strongWords) if (candidate.includes(w)) return true;
      for (const w of LATIN_PATTERNS) if (candidate.includes(w.toLowerCase())) return true;
    }
  }

  // 초성 욕설: 자모만 연속으로 나열된 구간에서만 판정
  const jamoRuns = (text.match(/[ㄱ-ㆎ][ㄱ-ㆎ\s]*/g) ?? []).map((r) => r.replace(JAMO_ONLY, ""));
  for (const run of jamoRuns) {
    for (const p of JAMO_PATTERNS) if (run.includes(p)) return true;
  }

  // 짧고 모호한 표현: 단어 단위 완전 일치일 때만 차단
  const tokens = tokenize(text);
  for (const t of tokens) if (tokenWords.includes(t)) return true;

  return false;
}

export interface StudentTextRule {
  label: string;
  min?: number;
  max?: number;
  required?: boolean;
}

export interface ValidationResult {
  ok: boolean;
  value: string;
  message?: string;
}

/** 실행형 문자열(HTML/스크립트) 방어 */
const DANGEROUS = [/<\s*script/i, /javascript\s*:/i, /data\s*:\s*text\/html/i, /on\w+\s*=/i, /<\s*iframe/i];

export function containsExecutableString(text: string): boolean {
  return DANGEROUS.some((re) => re.test(text || ""));
}

/** 휴대전화 번호 · 이메일 · 주민등록번호 모양. 학교·장소의 일반 전화(055-…)는 막지 않는다. */
const PERSONAL = [
  /(?<!\d)01[016789][-.\s]?\d{3,4}[-.\s]?\d{4}(?!\d)/,
  /[\w.+-]+@[\w-]+\.[\w.]+/,
  /(?<!\d)\d{6}[-\s]?[1-8]\d{6}(?!\d)/,
];

/** 사람을 알아볼 수 있는 번호나 주소가 들어 있는지 본다. 이름은 가려낼 수 없어 화면 안내로 알린다. */
export function containsPersonalInfo(text: string): boolean {
  return PERSONAL.some((re) => re.test(text || ""));
}

export const PERSONAL_INFO_MESSAGE =
  "휴대전화 번호나 이메일은 적지 말아 주세요. 지우고 다시 보내 주세요.";

export const BLOCKED_WORD_MESSAGE_FORM =
  "사용하기 어려운 표현이 포함되어 있어요. 다른 표현으로 바꿔 주세요.";
export const BLOCKED_WORD_MESSAGE_CHAT =
  "그 표현 대신 다른 말로 질문해 주세요. 🙂";

/** 학생 입력 공통 검증: trim → 필수/길이 → 실행형 문자열 → 금칙어 */
export function validateStudentText(text: string, rule: StudentTextRule): ValidationResult {
  const value = (text ?? "").trim();
  if (!value) {
    if (rule.required) return { ok: false, value, message: `${rule.label}을(를) 입력해 주세요.` };
    return { ok: true, value };
  }
  if (rule.min && value.length < rule.min) {
    return { ok: false, value, message: `${rule.label}은(는) ${rule.min}자 이상 입력해 주세요.` };
  }
  if (rule.max && value.length > rule.max) {
    return { ok: false, value, message: `${rule.label}은(는) ${rule.max}자 이하로 입력해 주세요.` };
  }
  if (containsExecutableString(value)) {
    return { ok: false, value, message: BLOCKED_WORD_MESSAGE_FORM };
  }
  if (containsBlockedWord(value)) {
    return { ok: false, value, message: BLOCKED_WORD_MESSAGE_FORM };
  }
  if (containsPersonalInfo(value)) {
    return { ok: false, value, message: PERSONAL_INFO_MESSAGE };
  }
  return { ok: true, value };
}
