import { supabase } from '@/integrations/supabase/client';
import { adminApi } from '@/lib/adminApi';
import { QuizQuestion } from './quiz';

export interface QuizRow {
  id: string;
  grade: '3' | '4';
  question: string;
  type: 'ox' | 'choice';
  options: string[];
  answer: number;
  explanation: string;
  sort_order: number;
}

export const QUIZ_UPDATED_EVENT = 'quiz-updated';

let cache: QuizRow[] = [];
let loaded = false;

export async function loadQuizQuestions(force = false): Promise<QuizRow[]> {
  if (loaded && !force) return cache;
  const { data, error } = await supabase
    .from('quiz_questions')
    .select('*')
    .order('grade', { ascending: true })
    .order('sort_order', { ascending: true });
  if (error) {
    console.error('Failed to load quiz questions', error);
    return cache;
  }
  cache = (data || []).map(r => ({
    id: r.id,
    grade: r.grade as '3' | '4',
    question: r.question,
    type: r.type as 'ox' | 'choice',
    options: Array.isArray(r.options) ? r.options as string[] : [],
    answer: r.answer,
    explanation: r.explanation,
    sort_order: r.sort_order,
  }));
  loaded = true;
  return cache;
}

export function getCachedQuestions(): QuizRow[] {
  return cache;
}

export function getQuestionsByGrade(grade: '3' | '4'): QuizQuestion[] {
  return cache
    .filter(r => r.grade === grade)
    .map((r, i) => ({
      id: i + 1,
      question: r.question,
      type: r.type,
      options: r.options,
      answer: r.answer,
      explanation: r.explanation,
    }));
}

export type QuizTopic = 'all' | 'history' | 'nature' | 'life';
export const QUIZ_TOPICS: { id: QuizTopic; label: string }[] = [
  { id: 'all', label: '🎲 모두' },
  { id: 'history', label: '🏛️ 역사와 유산' },
  { id: 'nature', label: '🌳 자연과 지리' },
  { id: 'life', label: '🏭 생활과 산업' },
];

const TOPIC_WORDS: Record<Exclude<QuizTopic, 'all'>, RegExp> = {
  history: /임진왜란|이순신|해전|장군|전쟁|수용소|유산|유적|사적|보물|국보|서원|향교|관아|성곽|산성|왜성|봉수|고분|고인돌|사찰|해인사|통도사|장경|조선 시대|고려|신라|가야|유래|역사|옛날|전설/g,
  nature: /섬|산(?=[은이을에 ?.,])|강(?=[은이을에 ?.,])|바다|해수욕장|해변|해금강|계곡|숲|늪|나무|동백|지리산|낙동강|위치|면적|방위|북쪽|남쪽|동쪽|서쪽|이웃|접해/g,
  life: /조선소|산업|특산|공장|항공|우주|시장|축제|인구|다리|대교|시청|도청|경찰|소방|우체국|교통|농사|수산|굴|유자|딸기|단감|마스코트/g,
};

/** 문제에 주제 칸이 없으므로 문제와 해설의 낱말로 주제를 정한다. 알 수 없으면 null. */
export function getQuizTopic(q: Pick<QuizQuestion, 'question' | 'explanation'>): Exclude<QuizTopic, 'all'> | null {
  const score = (t: Exclude<QuizTopic, 'all'>) =>
    (q.question.match(TOPIC_WORDS[t])?.length ?? 0) * 2 + (q.explanation.match(TOPIC_WORDS[t])?.length ?? 0);
  const ranked = (['history', 'nature', 'life'] as const).map((t) => ({ t, s: score(t) })).sort((a, b) => b.s - a.s);
  return ranked[0].s > 0 ? ranked[0].t : null;
}

export async function countQuestionsByTopic(grade: '3' | '4'): Promise<Record<QuizTopic, number>> {
  await loadQuizQuestions();
  const result: Record<QuizTopic, number> = { all: 0, history: 0, nature: 0, life: 0 };
  getQuestionsByGrade(grade).forEach((q) => {
    result.all++;
    const t = getQuizTopic(q);
    if (t) result[t]++;
  });
  return result;
}

export async function fetchRandomQuestionsByGrade(grade: '3' | '4', count: number = 10, topic: QuizTopic = 'all'): Promise<QuizQuestion[]> {
  await loadQuizQuestions();
  const all = getQuestionsByGrade(grade).filter((q) => topic === 'all' || getQuizTopic(q) === topic);
  // Fisher–Yates: 모든 순서가 같은 확률로 나오도록 섞는다.
  const shuffled = [...all];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.slice(0, count);
}

export async function createQuizQuestion(payload: Omit<QuizRow, 'id'>): Promise<QuizRow | null> {
  try {
    const res: any = await adminApi.insert('quiz_questions', {
      grade: payload.grade,
      question: payload.question,
      type: payload.type,
      options: payload.options,
      answer: payload.answer,
      explanation: payload.explanation,
      sort_order: payload.sort_order,
    });
    await loadQuizQuestions(true);
    window.dispatchEvent(new Event(QUIZ_UPDATED_EVENT));
    return (res?.data?.[0] ?? null) as QuizRow | null;
  } catch (error) {
    console.error('createQuizQuestion failed', error);
    return null;
  }
}

export async function updateQuizQuestion(id: string, patch: Partial<Omit<QuizRow, 'id'>>): Promise<boolean> {
  try {
    await adminApi.update('quiz_questions', patch, { match: { id } });
    await loadQuizQuestions(true);
    window.dispatchEvent(new Event(QUIZ_UPDATED_EVENT));
    return true;
  } catch (error) {
    console.error('updateQuizQuestion failed', error);
    return false;
  }
}

export async function deleteQuizQuestion(id: string): Promise<boolean> {
  try {
    await adminApi.delete('quiz_questions', { match: { id } });
    await loadQuizQuestions(true);
    window.dispatchEvent(new Event(QUIZ_UPDATED_EVENT));
    return true;
  } catch (error) {
    console.error('deleteQuizQuestion failed', error);
    return false;
  }
}

export async function bulkInsertQuizQuestions(rows: Omit<QuizRow, 'id'>[]): Promise<number> {
  if (rows.length === 0) return 0;
  // 실패하면 예외를 그대로 전달한다. (0개 성공으로 보이지 않도록)
  const res: any = await adminApi.insert('quiz_questions', rows);
  await loadQuizQuestions(true);
  window.dispatchEvent(new Event(QUIZ_UPDATED_EVENT));
  return res?.data?.length || rows.length;
}

export async function deleteAllByGrade(grade: '3' | '4'): Promise<boolean> {
  try {
    await adminApi.delete('quiz_questions', { match: { grade } });
    await loadQuizQuestions(true);
    window.dispatchEvent(new Event(QUIZ_UPDATED_EVENT));
    return true;
  } catch {
    return false;
  }
}
