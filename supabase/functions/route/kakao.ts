// 카카오모빌리티 길찾기 요청과 응답을 다루는 함수. 키나 네트워크를 쓰지 않아 따로 검사할 수 있다.
// 문서: https://developers.kakaomobility.com/guide/navi-api/directions.html

export type RouteOption = "recommend" | "fast" | "short" | "free";
export interface Point { lat: number; lng: number }
export interface RouteSection { distance: number; duration: number; path: [number, number][] }
export interface RoadRoute { distance: number; duration: number; toll: number; ferry: boolean; sections: RouteSection[] }

export const OPTIONS: Record<RouteOption, { priority: string; avoid?: string }> = {
  recommend: { priority: "RECOMMEND" },
  fast: { priority: "TIME" },
  short: { priority: "DISTANCE" },
  free: { priority: "RECOMMEND", avoid: "toll" },
};

/** 출발지 1곳 + 장소 10곳 */
export const MAX_POINTS = 11;
/** 이 수까지는 경유지 5개 이하라 하루 제공량이 더 많은 '자동차 길찾기'를 쓴다. */
const MAX_SIMPLE_POINTS = 7;

/** 우리나라 안의 좌표만 받는다. 올바르지 않으면 null. */
export function parsePoints(input: unknown): Point[] | null {
  if (!Array.isArray(input) || input.length < 2 || input.length > MAX_POINTS) return null;
  const out: Point[] = [];
  for (const p of input) {
    const { lat, lng } = (p ?? {}) as { lat?: unknown; lng?: unknown };
    if (typeof lat !== "number" || typeof lng !== "number") return null;
    if (!(lat >= 33 && lat <= 39 && lng >= 124 && lng <= 132)) return null;
    out.push({ lat, lng });
  }
  return out;
}

export function parseOptions(input: unknown): RouteOption[] | null {
  if (!Array.isArray(input) || input.length === 0) return null;
  const set = new Set(input);
  for (const o of set) if (typeof o !== "string" || !Object.keys(OPTIONS).includes(o)) return null;
  return [...set] as RouteOption[];
}

const HOST = "https://apis-navi.kakaomobility.com";

export function buildRequest(points: Point[], option: RouteOption): { url: string; method: "GET" | "POST"; body?: string } {
  const { priority, avoid } = OPTIONS[option];
  const origin = points[0];
  const destination = points[points.length - 1];
  const waypoints = points.slice(1, -1);
  if (points.length <= MAX_SIMPLE_POINTS) {
    const q = new URLSearchParams({ origin: `${origin.lng},${origin.lat}`, destination: `${destination.lng},${destination.lat}`, priority });
    if (waypoints.length) q.set("waypoints", waypoints.map((p) => `${p.lng},${p.lat}`).join("|"));
    if (avoid) q.set("avoid", avoid);
    return { url: `${HOST}/v1/directions?${q}`, method: "GET" };
  }
  const xy = (p: Point) => ({ x: p.lng, y: p.lat });
  return {
    url: `${HOST}/v1/waypoints/directions`,
    method: "POST",
    body: JSON.stringify({ origin: xy(origin), destination: xy(destination), waypoints: waypoints.map(xy), priority, ...(avoid ? { avoid: [avoid] } : {}) }),
  };
}

/** 안내 타입: 61 페리 항로 진입, 62 페리 항로 진출 */
const FERRY_GUIDES = [61, 62];

const round = (n: number) => Math.round(n * 1e5) / 1e5;

/** 화면에 필요한 값만 남긴다. 길을 찾지 못했으면 null. */
// deno-lint-ignore no-explicit-any
export function parseRoute(json: any): RoadRoute | null {
  const route = json?.routes?.[0];
  if (!route || route.result_code !== 0 || !Array.isArray(route.sections)) return null;
  return {
    distance: route.summary.distance,
    duration: route.summary.duration,
    toll: route.summary.fare?.toll ?? 0,
    // deno-lint-ignore no-explicit-any
    ferry: route.sections.some((s: any) => (s.guides ?? []).some((g: any) => FERRY_GUIDES.includes(g.type))),
    // deno-lint-ignore no-explicit-any
    sections: route.sections.map((s: any) => {
      const path: [number, number][] = [];
      for (const road of s.roads ?? []) {
        const v: number[] = road.vertexes ?? [];
        for (let i = 0; i + 1 < v.length; i += 2) {
          const lat = round(v[i + 1]), lng = round(v[i]);
          const last = path[path.length - 1];
          if (!last || last[0] !== lat || last[1] !== lng) path.push([lat, lng]);
        }
      }
      return { distance: s.distance, duration: s.duration, path };
    }),
  };
}
