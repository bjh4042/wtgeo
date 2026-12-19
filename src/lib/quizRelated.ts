import { getMergedContent, getMergedPlaces } from '@/data/dataManager';
import { MapContent } from '@/data/content';
import { Place } from '@/data/places';
import { QuizQuestion } from '@/data/quiz';

export interface RelatedPlace { name: string; place?: Place; content?: MapContent }

const plain = (s: string) => s.replace(/\s/g, '');

/**
 * 퀴즈 문제와 관련된 장소를 찾는다.
 * 정답에 나온 곳을 먼저 찾고, 없으면 문제와 해설에서 찾는다. 틀린 보기에 나온 곳은 보여 주지 않는다.
 */
export function findRelatedPlace(q: Pick<QuizQuestion, 'question' | 'options' | 'answer' | 'explanation'>, grade: 3 | 4): RelatedPlace | null {
  const fits = (g?: 3 | 4 | 'all') => !g || g === 'all' || g === grade;
  const wrong = q.options.filter((_, i) => i !== q.answer).map(plain);
  const all: RelatedPlace[] = [
    ...getMergedPlaces().filter((p) => fits(p.grade)).map((place) => ({ name: place.name, place })),
    ...getMergedContent().filter((c) => fits(c.grade)).map((content) => ({ name: content.name, content })),
  ];
  const search = (text: string) => all
    .filter(({ name }) => [plain(name), plain(name.replace(/^거제\s+/, ''))].some((key) =>
      key.length >= 3 && text.includes(key) && !wrong.some((w) => w.includes(key))))
    .sort((a, b) => b.name.length - a.name.length)[0] ?? null;
  return search(plain(q.options[q.answer] ?? '')) ?? search(plain(q.question + ' ' + q.explanation));
}
