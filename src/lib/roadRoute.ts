// 찻길 거리와 시간. 카카오모빌리티 → OSRM 순서로 쓰고, 둘 다 안 되면 화면이 직선거리로 어림한다.
import { supabase } from '@/integrations/supabase/client';

export type RouteOption = 'recommend' | 'fast' | 'short' | 'free';
export interface RoutePoint { lat: number; lng: number }
export interface RouteSection { distance: number; duration: number; path: [number, number][] }
/** distance 는 미터, duration 은 초, toll 은 원. ferry 는 배를 타는 구간이 있는지. */
export interface RoadRoute { distance: number; duration: number; toll: number; ferry: boolean; sections: RouteSection[] }
export interface RouteResult {
  /** kakao 는 지금 교통 상황까지, osrm 은 길 모양만 생각한다. */
  source: 'kakao' | 'osrm';
  /** 값이 null 이면 찻길로 이어지지 않는 곳이다. */
  routes: Partial<Record<RouteOption, RoadRoute | null>>;
}

export const ROUTE_OPTIONS: { id: RouteOption; label: string; help: string }[] = [
  { id: 'recommend', label: '추천 길', help: '시간, 거리, 교통 상황을 함께 생각한 길이에요.' },
  { id: 'fast', label: '빠른 길', help: '가장 빨리 도착하는 길이에요.' },
  { id: 'short', label: '짧은 길', help: '거리가 가장 짧은 길이에요. 좁은 길로 갈 수도 있어요.' },
  { id: 'free', label: '무료 길', help: '통행료를 내지 않는 길이에요.' },
];

/** 출발 학교를 뺀 장소 수. 서버의 MAX_POINTS 와 맞춘다. */
export const MAX_ROUTE_PLACES = 10;

const CACHE_MS = 5 * 60_000;
const cache = new Map<string, { at: number; result: Promise<RouteResult | null> }>();
/** 서버 길 찾기가 안 되면 잠시 다시 부르지 않는다. */
let kakaoDownUntil = 0;

async function fromKakao(points: RoutePoint[], options: RouteOption[]): Promise<RouteResult | null> {
  if (Date.now() < kakaoDownUntil) return null;
  try {
    const { data, error } = await supabase.functions.invoke('route', {
      body: { points: points.map(({ lat, lng }) => ({ lat, lng })), options },
    });
    if (error || !data?.routes) throw error ?? new Error('no routes');
    return { source: 'kakao', routes: data.routes };
  } catch {
    kakaoDownUntil = Date.now() + 60_000;
    return null;
  }
}

async function fromOsrm(points: RoutePoint[]): Promise<RouteResult | null> {
  try {
    let ferry = false;
    const sections = await Promise.all(points.slice(1).map(async (b, i): Promise<RouteSection> => {
      const a = points[i];
      const res = await fetch(`https://router.project-osrm.org/route/v1/driving/${a.lng},${a.lat};${b.lng},${b.lat}?overview=full&geometries=geojson&steps=true`);
      if (!res.ok) throw new Error('OSRM failed');
      const route = (await res.json())?.routes?.[0];
      if (!route) throw new Error('OSRM no route');
      if (route.legs?.some((l: { steps?: { mode?: string }[] }) => l.steps?.some((s) => s.mode === 'ferry'))) ferry = true;
      return {
        distance: route.distance,
        duration: route.duration,
        path: (route.geometry?.coordinates ?? []).map(([lng, lat]: [number, number]): [number, number] => [lat, lng]),
      };
    }));
    const sum = (k: 'distance' | 'duration') => sections.reduce((s, x) => s + x[k], 0);
    return { source: 'osrm', routes: { recommend: { distance: sum('distance'), duration: sum('duration'), toll: 0, ferry, sections } } };
  } catch {
    return null;
  }
}

/** 길을 찾는다. osrm 을 false 로 두면 카카오가 안 될 때 바로 null 을 돌려준다. */
export function findRoutes(points: RoutePoint[], options: RouteOption[], { osrm = true } = {}): Promise<RouteResult | null> {
  const key = JSON.stringify([points.map((p) => [p.lat, p.lng]), options, osrm]);
  const old = cache.get(key);
  if (old && Date.now() - old.at < CACHE_MS) return old.result;
  const result = fromKakao(points, options).then((r) => r ?? (osrm ? fromOsrm(points) : null));
  if (cache.size > 100) cache.clear();
  cache.set(key, { at: Date.now(), result });
  // 실패하거나 어림값이면 다음에 다시 찾아본다.
  result.then((r) => { if (r?.source !== 'kakao') cache.delete(key); });
  return result;
}

export function formatDistance(meters: number): string {
  return meters < 1000 ? `${Math.round(meters)}m` : `${(meters / 1000).toFixed(1)}km`;
}

export function formatDuration(seconds: number): string {
  const minutes = Math.max(1, Math.round(seconds / 60));
  if (minutes < 60) return `${minutes}분`;
  const rest = minutes % 60;
  return `${Math.floor(minutes / 60)}시간${rest ? ` ${rest}분` : ''}`;
}
