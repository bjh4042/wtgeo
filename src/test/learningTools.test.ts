import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getStamps } from "@/lib/stamps";
import { ACTIVITIES, buildReport, getActivity, isStepDone } from "@/data/activities";
import { CHANGE_SETS, HERITAGE_ANSWER, splitGlossary, TIMELINE } from "@/data/learning";
import { heritages, pastPresents } from "./contentIds";
import { getQuizTopic } from "@/data/quizManager";
import { buildDistanceQuestions, buildScaleQuestions, getDirection } from "@/lib/mapPractice";
import { addStampRead, buildLessonUrl, getStampReads, getLastVisit, getWorksheets, hasStudentRecords, parseLessonLink, resetStudentRecords, saveLastVisit, saveWorksheet } from "@/lib/studentStore";
import { createQrMatrix } from "@/lib/qr";
import { findRelatedPlace } from "@/lib/quizRelated";

describe("활동 자료", () => {
  it("활동 번호가 겹치지 않는다", () => {
    expect(new Set(ACTIVITIES.map((a) => a.id)).size).toBe(ACTIVITIES.length);
  });
  it("유산 나누기·연표가 가리키는 자료가 실제로 있다", () => {
    Object.keys(HERITAGE_ANSWER).forEach((id) => expect(heritages).toContain(id));
    const links = [...TIMELINE.map((t) => t.contentId), ...CHANGE_SETS.flatMap((c) => c.steps.map((s) => s.contentId))].filter(Boolean);
    links.forEach((id) => expect([...heritages, ...pastPresents]).toContain(id));
  });
  it("활동지를 인쇄용 글로 바꾼다", () => {
    const budget = getActivity("budget")!;
    const answers = { want: { places: [{ id: "a", name: "바람의 언덕", note: "풍차" }] }, plan: { rows: [{ name: "점심", price: 8000 }, { name: "버스", price: 2000 }], budget: 12000 } };
    const report = buildReport(budget, answers);
    expect(report[0].lines).toEqual(["1. 바람의 언덕 - 풍차"]);
    expect(report[1].lines).toEqual(["점심: 8,000원", "버스: 2,000원", "모두 10,000원 (예산 12,000원)"]);
    expect(report[2].lines).toEqual([]);
    expect(isStepDone(budget.steps![0], answers.want)).toBe(false);
  });
});

describe("낱말 풀이", () => {
  const terms = (s: string) => splitGlossary(s).filter((p) => p.meaning).map((p) => p.text);
  it("어려운 낱말만 처음 한 번 표시하고 글은 그대로 둔다", () => {
    const text = "거제 가라산봉수대는 봉수대예요. 임진왜란 때 쓰였어요.";
    expect(terms(text)).toEqual(["봉수대", "임진왜란"]);
    expect(splitGlossary(text).map((p) => p.text).join("")).toBe(text);
  });
  it("다른 낱말의 일부는 표시하지 않는다", () => {
    expect(terms("역사적인 보물섬")).toEqual([]);
    expect(terms("사적 제509호")).toEqual(["사적"]);
  });
});

describe("지도 읽기", () => {
  const school = { name: "학교", lat: 34.88, lng: 128.62 };
  it("방위를 바르게 판단하고 비스듬하면 문제로 내지 않는다", () => {
    expect(getDirection(school, { lat: 35.0, lng: 128.62 })).toBe("북쪽");
    expect(getDirection(school, { lat: 34.88, lng: 128.8 })).toBe("동쪽");
    expect(getDirection(school, { lat: 34.7, lng: 128.62 })).toBe("남쪽");
    expect(getDirection(school, { lat: 34.88, lng: 128.4 })).toBe("서쪽");
    expect(getDirection(school, { lat: 34.98, lng: 128.742 })).toBeNull();
  });
  it("보기에 정답이 있고 보기가 겹치지 않는다", () => {
    const far = Array.from({ length: 30 }, (_, i) => ({ name: `곳${i}`, lat: 34.88 + (i + 2) * 0.01, lng: 128.62 }));
    [...buildScaleQuestions(25), ...buildDistanceQuestions(school, far, 30)].forEach((q) => {
      expect(q.options).toContain(q.answer);
      expect(new Set(q.options).size).toBe(q.options.length);
      expect(q.options.length).toBeGreaterThanOrEqual(3);
    });
  });
});

describe("학생 기록과 수업 링크", () => {
  beforeEach(() => {
    const data = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => { data.set(k, v); },
      removeItem: (k: string) => { data.delete(k); },
    });
  });
  afterEach(() => vi.unstubAllGlobals());
  it("새로 시작하면 활동지와 코스는 지우고 학교는 남긴다", () => {
    saveLastVisit({ school: "계룡초등학교", grade: 3 });
    saveWorksheet("feeling", { friend: { text: "좋아요" } });
    localStorage.setItem("geoje-favorites", '[{"id":"a"}]');
    expect(hasStudentRecords()).toBe(true);
    for (const g of [3, 4] as const) {
      expect([1, 2, 2, 3].map((n) => addStampRead(g, g === 4 ? "jinju" : "story", `x${n}`))).toEqual([true, true, false, true]);
      expect(getStamps(g).filter((s) => s.done).map((s) => s.id)).toEqual([g === 4 ? "jinju" : "story"]);
    }
    resetStudentRecords();
    expect([getStampReads(3), getStampReads(4)]).toEqual([{}, {}]);
    expect(hasStudentRecords()).toBe(false);
    expect(getWorksheets()).toEqual({});
    expect(getLastVisit()).toEqual({ school: "계룡초등학교", grade: 3 });
  });
  it("수업 링크를 만들고 다시 읽는다", () => {
    const link = { school: "계룡초등학교", grade: 4 as const, activity: "heritage-mission" };
    const url = buildLessonUrl("https://example.com", link);
    expect(parseLessonLink(new URL(url).search)).toEqual(link);
    expect(parseLessonLink("?school=계룡초등학교&grade=7")).toBeNull();
    expect(createQrMatrix(url).length).toBeGreaterThan(20);
  });
});

describe("퀴즈 주제", () => {
  it("낱말로 주제를 나눈다", () => {
    expect(getQuizTopic({ question: "이순신 장군이 처음 이긴 해전은?", explanation: "옥포해전이에요." })).toBe("history");
    expect(getQuizTopic({ question: "거제의 조선소는 어떤 산업인가요?", explanation: "배를 만들어요." })).toBe("life");
    expect(getQuizTopic({ question: "가나다", explanation: "라마바" })).toBeNull();
  });
  it("관련 장소는 정답에서 먼저 찾고 틀린 보기는 쓰지 않는다", () => {
    const q = { question: "어디일까요?", options: ["반곡서원", "옥포조선소"], answer: 1, explanation: "" };
    expect(findRelatedPlace(q, 3)?.name).toContain("옥포조선소");
    expect(findRelatedPlace({ ...q, options: ["반곡서원", "모름"] }, 3)).toBeNull();
  });
});
