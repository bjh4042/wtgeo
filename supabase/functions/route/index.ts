// 길 찾기 — 카카오모빌리티 길찾기 API 를 대신 부른다.
// REST API 키(KAKAO_REST_API_KEY)는 서버에만 두고 화면으로 보내지 않는다. 좌표 말고 다른 정보는 받지 않는다.
import { buildRequest, parseOptions, parsePoints, parseRoute, type RoadRoute, type RouteOption } from "./kakao.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

// ── 요청 제한 ─────────────────────────────────────────────
// 한 학교 학생은 같은 주소로 들어오므로 한 반이 함께 써도 넉넉하게 둔다.
// 함수 인스턴스 메모리에만 두는 간단한 제한이라 인스턴스가 여러 개면 그만큼 느슨해진다.
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 120;
const hits = new Map<string, number[]>();

function isRateLimited(req: Request): boolean {
  const key = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length < MAX_PER_WINDOW) recent.push(now);
  else return true;
  hits.set(key, recent);
  if (hits.size > 5000) for (const [k, v] of hits) if (v.every((t) => now - t >= WINDOW_MS)) hits.delete(k);
  return false;
}

// 여러 학생이 같은 길을 찾을 때 하루 제공량을 아낀다. 교통 상황이 바뀌므로 오래 두지 않는다.
const CACHE_MS = 5 * 60_000;
const cache = new Map<string, { at: number; route: RoadRoute | null }>();

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "잘못된 요청입니다." }, 405);

  const apiKey = Deno.env.get("KAKAO_REST_API_KEY");
  if (!apiKey) return json({ error: "길 찾기 키가 없습니다." }, 503);
  if (isRateLimited(req)) return json({ error: "잠시 후 다시 시도해 주세요." }, 429);

  const body = await req.json().catch(() => null) as { points?: unknown; options?: unknown } | null;
  const points = parsePoints(body?.points);
  const options = parseOptions(body?.options);
  if (!points || !options) return json({ error: "잘못된 요청입니다." }, 400);

  const find = async (option: RouteOption): Promise<RoadRoute | null> => {
    const key = `${option}:${points.map((p) => `${p.lat.toFixed(5)},${p.lng.toFixed(5)}`).join("|")}`;
    const old = cache.get(key);
    if (old && Date.now() - old.at < CACHE_MS) return old.route;
    const { url, method, body } = buildRequest(points, option);
    const res = await fetch(url, {
      method, body,
      headers: { Authorization: `KakaoAK ${apiKey}`, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      await res.body?.cancel();
      throw new Error(`kakao ${res.status}`);
    }
    const route = parseRoute(await res.json());
    if (cache.size > 300) cache.clear();
    cache.set(key, { at: Date.now(), route });
    return route;
  };

  try {
    const found = await Promise.all(options.map(async (o) => [o, await find(o)] as const));
    return json({ routes: Object.fromEntries(found) });
  } catch (e) {
    // 응답 내용이나 키는 기록하지 않는다.
    console.error("route failed:", (e as Error).message);
    return json({ error: "길을 찾지 못했어요." }, 502);
  }
});
