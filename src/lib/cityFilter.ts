import { gyeongnamCities } from '@/data/gyeongnam';

/** 18개 시·군 (경상남도 전체는 뺀다) */
export const CITY_OPTIONS = gyeongnamCities.filter((c) => c.id !== 'gyeongnam').map(({ id, name, lat, lng }) => ({ id, name, lat, lng }));

interface Located { cityId?: string; address?: string; grade?: 3 | 4 | 'all'; lat: number; lng: number }

/** 어느 시·군에 있는 자료인지 알려 준다. */
export function cityOf(item: Located): string {
  if (item.cityId) return item.cityId;
  const address = item.address;
  const byAddress = address && CITY_OPTIONS.find((c) => address.includes(c.name) || address.includes(c.name.replace('특례시', '시')));
  if (byAddress) return byAddress.id;
  // 3학년과 함께 쓰는 자료는 모두 거제 자료이다.
  if (item.grade !== 4) return 'geoje';
  // 관리자가 더한 4학년 자료는 가장 가까운 시·군청으로 어림한다.
  const dist = (c: { lat: number; lng: number }) => (c.lat - item.lat) ** 2 + ((c.lng - item.lng) * 0.82) ** 2;
  return CITY_OPTIONS.reduce((best, c) => (dist(c) < dist(best) ? c : best)).id;
}

export function cityName(id: string): string {
  return CITY_OPTIONS.find((c) => c.id === id)?.name ?? '';
}

/** 지도 단계에 맞춰, 시·군 묶음 표시(가로 46, 세로 44)가 서로 겹치지 않게 자리를 조금씩 밀어 준다. */
export function spreadCities(ids: string[], level: number): typeof CITY_OPTIONS {
  const metersPerPixel = 2 ** (level - 3);
  const perLat = 111000 / metersPerPixel;
  const perLng = 91000 / metersPerPixel;
  const spots = CITY_OPTIONS.filter((c) => ids.includes(c.id)).map((city) => ({ city, x: city.lng * perLng, y: city.lat * perLat }));
  for (let round = 0; round < 300; round++) {
    let moved = false;
    for (let i = 0; i < spots.length; i++) for (let j = i + 1; j < spots.length; j++) {
      const a = spots[i], b = spots[j];
      const overlapX = 46 - Math.abs(a.x - b.x), overlapY = 44 - Math.abs(a.y - b.y);
      if (overlapX <= 0.5 || overlapY <= 0.5) continue;
      moved = true;
      const axis = overlapX < overlapY ? 'x' : 'y';
      const push = (axis === 'x' ? overlapX : overlapY) / 2;
      const sign = a[axis] <= b[axis] ? -1 : 1;
      a[axis] += sign * push;
      b[axis] -= sign * push;
    }
    if (!moved) break;
  }
  return spots.map(({ city, x, y }) => ({ ...city, lng: x / perLng, lat: y / perLat }));
}
