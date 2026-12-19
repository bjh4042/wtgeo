import { describe, it, expect, vi } from "vitest";

const rows = vi.hoisted(() => ({ value: [] as Record<string, unknown>[] }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: () => ({ select: async () => ({ data: rows.value, error: null }) }) },
}));

import { CITY_STATS, PROVINCE_STATS } from "@/data/gyeongnamStats";
import { getGyeongnamCity, loadGyeongnamEditsFromCloud } from "@/data/gyeongnam";
import { findGyeongnamPopulation, findGyeongnamUnits, gyeongnamPopulation } from "@/data/populationQA";

const units = Object.values(CITY_STATS).flatMap((c) => c.units);

describe("경상남도 통계", () => {
  it("18개 시·군, 21읍 175면 109동이고 합계가 공식 값과 같다", () => {
    expect(Object.keys(CITY_STATS)).toHaveLength(18);
    const count = (k: string) => units.filter((u) => u.kind === k).length;
    expect([count("읍"), count("면"), count("동")]).toEqual([21, 175, 109]);
    expect(units.reduce((a, u) => a + u.population, 0)).toBe(3207383);
    expect(Object.values(CITY_STATS).reduce((a, c) => a + c.population, 0)).toBe(PROVINCE_STATS.population);
  });

  it("갱신 전에 저장된 인구는 무시하고, 갱신 후에 저장한 값은 적용한다", async () => {
    rows.value = [
      { city_id: "geoje", population: 237000, area: 401.6, mascot: "몽꾸", logo_url: "https://example.com/old.png", updated_at: "2026-04-28T14:10:40+00:00" },
      { city_id: "jinju", population: 333000, mascot: "새 마스코트", updated_at: "2027-01-10T00:00:00+00:00" },
    ];
    await loadGyeongnamEditsFromCloud();
    expect(getGyeongnamCity("geoje")?.population).toBe(228375);
    expect(getGyeongnamCity("geoje")?.mascot).toBe("몽꾸");
    expect(getGyeongnamCity("geoje")?.logoUrl).toBe("/cities/geoje-logo.png");
    expect(getGyeongnamCity("jinju")?.population).toBe(333000);
    expect(getGyeongnamCity("jinju")?.mascot).toBe("새 마스코트");
  });
});

describe("경상남도 인구 질문", () => {
  const names = (q: string) => findGyeongnamUnits(q).map((h) => `${h.city} ${h.unit.name}`);

  it("시·군 인구는 최신 통계로 답한다", () => {
    expect(gyeongnamPopulation).toHaveLength(18);
    expect(findGyeongnamPopulation("함안군 인구")?.population).toBe("56,351명");
  });

  it("읍·면·동을 찾고, 같은 이름은 모두 알려준다", () => {
    expect(names("물금읍 인구 알려줘")).toEqual(["양산시 물금읍"]);
    expect(names("양산시물금읍 인구")).toEqual(["양산시 물금읍"]);
    expect(names("거제면 인구")).toEqual(["거제시 거제면"]);
    expect(names("진주시 중앙동 인구")).toEqual(["진주시 중앙동"]);
    expect(names("중앙동 인구").sort()).toEqual(["양산시 중앙동", "진주시 중앙동", "창원시 중앙동", "통영시 중앙동"]);
  });

  it("읍·면·동이 아닌 질문은 건드리지 않는다", () => {
    expect(names("창원시 인구")).toEqual([]);
    expect(names("하동 인구")).toEqual([]);
    expect(names("인구 이동이 뭐야?")).toEqual([]);
  });
});
