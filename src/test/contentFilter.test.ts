import { describe, it, expect } from "vitest";
import { containsBlockedWord } from "@/lib/contentFilter";
import { places } from "@/data/places";
import { schools } from "@/data/schools";
import { stories, placenames, heritages, pastPresent, natureContent } from "@/data/content";

describe("contentFilter", () => {
  it("정상 지명/학교명/문화재명을 차단하지 않는다", () => {
    const names = [
      ...places.map((p) => p.name),
      ...schools.map((s) => s.name),
      ...[...stories, ...placenames, ...heritages, ...pastPresent, ...natureContent].map((c) => c.name),
      "계룡초 주소 알려줘",
      "거제 식물원은 어디야?",
      "거제시 인구 알려줘",
      "거제 이름은 왜 거제야?",
      "쌍계사 가는 길",
      "아파트 근처 공원",
      "만남의 광장",
      "호구조사가 뭐야?",
      "시발점이 무슨 뜻이야?",
      "담배는 몸에 나빠요",
      "유방암 예방",
      "조건부 승인",
      "통영 앞바다",
    ];
    const blocked = names.filter((n) => containsBlockedWord(n));
    expect(blocked).toEqual([]);
    expect(names.length).toBeGreaterThan(30);
  });

  it("욕설과 우회 표현을 차단한다", () => {
    const bad = ["시발놈아", "씨 발", "ㅅㅂ", "ㅄ", "병1신", "개@새끼", "tlqkf", "존나 싫어", "fuck you", "야동 보여줘"];
    const passed = bad.filter((b) => !containsBlockedWord(b));
    expect(passed).toEqual([]);
  });

  it("띄어 쓴 정상 문장을 욕설로 잘못 판정하지 않는다", () => {
    const ok = [
      "거제시 발전 과정을 알려줘",
      "창원시 발표 자료",
      "도시발전이 뭐야?",
      "전염병 예방 방법",
      "새끼 고양이가 귀여워",
      "번개 소리가 무서워",
      "거제시 발달한 산업은?",
    ];
    expect(ok.filter((s) => containsBlockedWord(s))).toEqual([]);
  });

  it("띄어 쓰거나 붙여 쓴 욕설은 계속 차단한다", () => {
    const bad = ["시 발 놈아", "씨 발 진짜", "이 개새끼야", "야 이 새끼야", "병.신", "f u c k"];
    expect(bad.filter((b) => !containsBlockedWord(b))).toEqual([]);
  });
});
