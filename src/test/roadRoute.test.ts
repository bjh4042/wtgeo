import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildRequest, MAX_POINTS, parseOptions, parsePoints, parseRoute } from "../../supabase/functions/route/kakao";

const invoke = vi.hoisted(() => vi.fn());
const from = vi.hoisted(() => vi.fn());
vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke }, from } }));

const A = { lat: 34.88, lng: 128.62 };
const B = { lat: 34.9, lng: 128.7 };
const points = (n: number) => Array.from({ length: n }, (_, i) => ({ lat: 34.8 + i / 100, lng: 128.6 }));

describe("카카오 길 찾기 요청과 응답", () => {
  it("좌표 수와 범위, 길 종류를 확인한다", () => {
    expect(parsePoints([A, B])).toEqual([A, B]);
    for (const bad of [null, [A], points(MAX_POINTS + 1), [A, { lat: 0, lng: 0 }], [A, { lat: "34", lng: 128 }], [A, null], [A, { lat: NaN, lng: 128 }]]) expect(parsePoints(bad)).toBeNull();
    expect(parseOptions(["fast", "fast"])).toEqual(["fast"]);
    for (const bad of [null, [], ["big-road"], ["toString"]]) expect(parseOptions(bad)).toBeNull();
  });
  it("경도, 위도 순서로 보내고 경유지가 많으면 다중 경유지 길 찾기를 쓴다", () => {
    const simple = buildRequest([A, { lat: 34.85, lng: 128.65 }, B], "free");
    const q = new URL(simple.url).searchParams;
    expect([q.get("origin"), q.get("waypoints"), q.get("destination"), q.get("priority"), q.get("avoid")]).toEqual(["128.62,34.88", "128.65,34.85", "128.7,34.9", "RECOMMEND", "toll"]);
    const many = buildRequest(points(8), "short");
    expect(many.method).toBe("POST");
    expect(JSON.parse(many.body!)).toMatchObject({ priority: "DISTANCE", origin: { x: 128.6, y: 34.8 } });
    expect(JSON.parse(many.body!).waypoints).toHaveLength(6);
  });
  it("필요한 값만 남기고, 길이 없으면 null 이다", () => {
    const json = { routes: [{ result_code: 0, summary: { distance: 1200, duration: 300, fare: { taxi: 5000, toll: 10000 } }, sections: [{ distance: 1200, duration: 300, roads: [{ vertexes: [128.6, 34.8, 128.61, 34.81] }, { vertexes: [128.61, 34.81, 128.62, 34.82] }] }] }] };
    expect(parseRoute(json)).toEqual({ distance: 1200, duration: 300, toll: 10000, ferry: false, sections: [{ distance: 1200, duration: 300, path: [[34.8, 128.6], [34.81, 128.61], [34.82, 128.62]] }] });
    const boat = structuredClone(json) as any;
    boat.routes[0].sections[0].guides = [{ type: 61 }];
    expect(parseRoute(boat)?.ferry).toBe(true);
    expect(parseRoute({ routes: [{ result_code: 103 }] })).toBeNull();
    expect(parseRoute({})).toBeNull();
  });
});

describe("화면 쪽 길 찾기", () => {
  beforeEach(() => { vi.resetModules(); invoke.mockReset(); vi.unstubAllGlobals(); });

  it("좌표만 서버로 보내고 같은 길은 다시 부르지 않는다", async () => {
    const { findRoutes } = await import("@/lib/roadRoute");
    invoke.mockResolvedValue({ data: { routes: { recommend: null } }, error: null });
    const withName = { ...A, name: "학교" };
    expect((await findRoutes([withName, B], ["recommend"]))?.source).toBe("kakao");
    await findRoutes([withName, B], ["recommend"]);
    expect(invoke).toHaveBeenCalledTimes(1);
    expect(invoke.mock.calls[0][1].body).toEqual({ points: [A, B], options: ["recommend"] });
  });
  it("카카오가 안 되면 OSRM 으로, 그것도 안 되면 null 을 준다", async () => {
    const { findRoutes } = await import("@/lib/roadRoute");
    invoke.mockResolvedValue({ data: null, error: new Error("503") });
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, json: async () => ({ routes: [{ distance: 13914, duration: 1603.6, legs: [{ steps: [{ mode: "driving" }, { mode: "ferry" }] }], geometry: { coordinates: [[128.62, 34.88], [128.7, 34.9]] } }] }) })));
    const r = await findRoutes([A, B, A], ["recommend", "fast"]);
    expect(r?.source).toBe("osrm");
    expect(r?.routes.recommend).toMatchObject({ distance: 27828, ferry: true });
    expect(r?.routes.recommend?.sections[0].path[0]).toEqual([34.88, 128.62]);
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("offline"); }));
    expect(await findRoutes([B, A], ["recommend"])).toBeNull();
    expect(await findRoutes([B, A], ["recommend"], { osrm: false })).toBeNull();
  });
  it("거리와 시간을 읽기 쉽게 쓴다", async () => {
    const { formatDistance, formatDuration } = await import("@/lib/roadRoute");
    expect([formatDistance(850), formatDistance(13914), formatDuration(20), formatDuration(1603), formatDuration(3600), formatDuration(3900)]).toEqual(["850m", "13.9km", "1분", "27분", "1시간", "1시간 5분"]);
  });
});

describe("학교 전화번호", () => {
  beforeEach(() => { vi.resetModules(); invoke.mockReset(); });
  const sent = () => invoke.mock.calls.map((c) => c[1].body).filter((b) => b.action === "upsert").at(-1)!.row;

  it("고쳐 둔 번호를 불러오지 못했으면 덮어쓰지 않는다", async () => {
    invoke.mockResolvedValue({ data: { data: [] }, error: null });
    (await import("@/lib/adminApi")).setAdminPassword("test");
    const { getMergedSchools, saveSchoolEdit } = await import("@/data/dataManager");
    const school = getMergedSchools()[0];
    await saveSchoolEdit(0, { ...school, name: "새 이름" });
    expect(sent()).not.toHaveProperty("phone");
    expect(sent().name).toBe("새 이름");
    await saveSchoolEdit(0, { ...school, phone: "055-000-0000" });
    expect(sent().phone).toBe("055-000-0000");
  });
  it("관리자로 들어오면 고쳐 둔 번호를 보여 주고 그대로 저장한다", async () => {
    invoke.mockResolvedValue({ data: { data: [{ school_index: 0, phone: "055-111-1111" }] }, error: null });
    (await import("@/lib/adminApi")).setAdminPassword("test");
    const { getMergedSchools, loadSchoolPhones, saveSchoolEdit } = await import("@/data/dataManager");
    await loadSchoolPhones();
    const school = getMergedSchools()[0];
    expect(school.phone).toBe("055-111-1111");
    await saveSchoolEdit(0, school);
    expect(sent().phone).toBe("055-111-1111");
  });
});
