// 지도 읽기 연습 문제를 실제 좌표로 만든다.
import { getDistance } from '@/data/places';

export type Direction = '동쪽' | '서쪽' | '남쪽' | '북쪽';
interface Spot { name: string; lat: number; lng: number }

export function shuffle<T>(items: readonly T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** 네 방위 가운데 하나로 분명히 말할 수 있을 때만 방위를 돌려준다. (비스듬하면 null) */
export function getDirection(from: { lat: number; lng: number }, to: { lat: number; lng: number }): Direction | null {
  const dy = to.lat - from.lat;
  const dx = (to.lng - from.lng) * Math.cos((from.lat * Math.PI) / 180);
  const angle = (Math.atan2(dx, dy) * 180) / Math.PI; // 북쪽 0도, 시계 방향
  const near = (target: number) => Math.abs(((angle - target + 540) % 360) - 180) <= 25;
  if (near(0)) return '북쪽';
  if (near(90)) return '동쪽';
  if (near(180)) return '남쪽';
  if (near(-90)) return '서쪽';
  return null;
}

const unique = (spots: Spot[]) => spots.filter((s, i) => spots.findIndex((o) => o.name === s.name) === i);

export function buildDirectionQuestions(school: Spot, spots: Spot[], count: number) {
  return shuffle(unique(spots)).flatMap((s) => {
    if (getDistance(school.lat, school.lng, s.lat, s.lng) < 1) return [];
    const answer = getDirection(school, s);
    return answer ? [{ name: s.name, answer }] : [];
  }).slice(0, count);
}

const meters = (m: number) => (m >= 1000 ? `${(m / 1000).toLocaleString('ko-KR')}km` : `${m}m`);

export function buildScaleQuestions(count: number) {
  const pool = [100, 200, 250, 500, 1000].flatMap((perCm) => [2, 3, 4, 5, 6].map((cm) => ({ perCm, cm })));
  return shuffle(pool).slice(0, count).map(({ perCm, cm }) => ({
    perCm, cm, answer: meters(perCm * cm),
    options: shuffle([perCm * cm, perCm * (cm - 1), perCm * (cm + 1), perCm * (cm + 2)].map(meters)),
  }));
}

export function buildDistanceQuestions(school: Spot, spots: Spot[], count: number) {
  return shuffle(unique(spots)).flatMap((s) => {
    const km = Math.round(getDistance(school.lat, school.lng, s.lat, s.lng));
    if (km < 2 || km > 60) return [];
    const numbers = [km, km * 2, km * 4, Math.round(km / 2) === km ? km * 8 : Math.max(1, Math.round(km / 2))];
    return [{ name: s.name, answer: `${km}km`, options: shuffle([...new Set(numbers)].map((n) => `${n}km`)) }];
  }).slice(0, count);
}
