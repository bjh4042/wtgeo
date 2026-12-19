import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { getMergedContentByCategory, getMergedPlacesByGrade } from "@/data/dataManager";
import { gyeongnamPlaces } from "@/data/contentGyeongnam";
import { CITY_SYMBOLS } from "@/data/citySymbols";
import { gyeongnamCities } from "@/data/gyeongnam";
import { CITY_OPTIONS, cityOf } from "@/lib/cityFilter";
import { HERITAGE_ANSWER } from "@/data/learning";
import { buildKnowledgeContext } from "@/lib/chatbotService";
import { GEOJE_TOPICS, getStamps, stampIdOf } from "@/lib/stamps";
import type { ContentCategory } from "@/data/content";

const KINDS: ContentCategory[] = ["story", "placename", "heritage", "person", "pastpresent", "nature"];

describe("4학년 경상남도 자료", () => {
  it("18개 시·군 모두 분류마다 자료가 있다", () => {
    for (const kind of KINDS) {
      const cities = new Set(getMergedContentByCategory(kind, 4).map(cityOf));
      expect(CITY_OPTIONS.filter((c) => !cities.has(c.id)).map((c) => c.name), kind).toEqual([]);
    }
    const visit = new Set(getMergedPlacesByGrade(4).filter((p) => p.category !== "public").map(cityOf));
    expect(CITY_OPTIONS.filter((c) => !visit.has(c.id)).map((c) => c.name)).toEqual([]);
  });

  it("3학년에는 거제 자료만 나온다", () => {
    for (const kind of KINDS) expect(getMergedContentByCategory(kind, 3).filter((c) => cityOf(c) !== "geoje")).toEqual([]);
    expect(getMergedPlacesByGrade(3).filter((p) => p.cityId)).toEqual([]);
  });

  it("3학년 자료는 모두 도장 주제에 들어간다", () => {
    const items = [...KINDS.flatMap((k) => getMergedContentByCategory(k, 3)), ...getMergedPlacesByGrade(3)];
    expect(items.filter((i) => !stampIdOf(i, 3)).map((i) => i.name)).toEqual([]);
    expect(getStamps(3)).toHaveLength(GEOJE_TOPICS.length);
    for (const t of GEOJE_TOPICS) expect(existsSync(`public/stamps/${t.id}.webp`), t.id).toBe(true);
  });

  it("출처와 위치가 있고 id 가 겹치지 않는다", () => {
    const items = KINDS.flatMap((k) => getMergedContentByCategory(k, 4));
    expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
    for (const i of [...items.filter((x) => x.cityId), ...gyeongnamPlaces]) {
      expect(i.referenceUrl, i.id).toMatch(/^https:\/\//);
      expect(i.description.length, i.id).toBeGreaterThan(30);
      expect(i.description.length, i.id).toBeLessThan(200);
      const city = CITY_OPTIONS.find((c) => c.id === i.cityId)!;
      // 시·군청에서 45km 넘게 떨어져 있으면 위치가 잘못된 것이다.
      expect(Math.hypot((i.lat - city.lat) * 111, (i.lng - city.lng) * 91), i.id).toBeLessThan(45);
    }
  });

  it("새 국가유산도 나누기 문제에 나온다", () => {
    const ids = getMergedContentByCategory("heritage", 4).filter((h) => h.cityId).map((h) => h.id);
    expect(ids.filter((id) => HERITAGE_ANSWER[id]).length).toBeGreaterThan(20);
  });

  it("챗봇이 받는 자료가 길이 제한에 걸려 잘리지 않는다", () => {
    expect(buildKnowledgeContext(4)).not.toContain("...(생략)");
  });
});

describe("시·군 로고와 마스코트", () => {
  it("모든 시·군에 그림 파일이 있다", () => {
    for (const c of gyeongnamCities) {
      const s = CITY_SYMBOLS[c.id];
      expect(s?.mascot, c.id).toBeTruthy();
      expect(existsSync(`public${s.logoUrl}`), s.logoUrl).toBe(true);
      expect(existsSync(`public${s.mascotImageUrl}`), s.mascotImageUrl).toBe(true);
    }
  });
});