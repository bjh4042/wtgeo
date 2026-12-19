import { describe, it, expect } from "vitest";
import { findGeojePopulation, findGyeongnamPopulation } from "@/data/populationQA";
import { findSchoolInfo } from "@/data/schoolQA";
import { buildKnowledgeContext } from "@/lib/chatbotService";

describe("챗봇 직접 답변", () => {
  it("인구: 시 전체와 동·면을 구분한다", () => {
    expect(findGeojePopulation("거제시 인구 알려줘")?.region).toBe("거제시");
    expect(findGeojePopulation("거제면 인구")?.region).toBe("거제면");
    expect(findGeojePopulation("고현동 인구")?.region).toBe("고현동");
    expect(findGeojePopulation("옥포1동 인구")?.region).toBe("옥포1동");
    // 번호 없이 물으면 두 동을 함께 알려준다
    expect(findGeojePopulation("옥포동 인구")?.region).toBe("옥포1동·옥포2동");
  });

  it("인구: 순위·비교 질문은 한 지역의 값으로 바로 답하지 않는다", () => {
    expect(findGeojePopulation("거제시에서 인구가 가장 많은 동네는 어디야?")).toBeNull();
    expect(findGyeongnamPopulation("경상남도에서 인구가 가장 많은 도시는?")).toBeNull();
    expect(findGyeongnamPopulation("창원 인구")?.region).toBe("창원시");
  });

  it("학교: 줄임말은 알아듣고, 학교와 무관한 질문은 학교 답변으로 바꾸지 않는다", () => {
    expect(findSchoolInfo("계룡초 주소 알려줘")?.school_name).toBe("계룡초등학교");
    expect(findSchoolInfo("연초초 어디야")?.school_name).toBe("연초초등학교");
    expect(findSchoolInfo("거제초 전화번호")?.school_name).toBe("거제초등학교");
    expect(findSchoolInfo("거제 초기 역사 알려줘")).toBeUndefined();
  });

  it("지식 데이터: 4학년에는 4학년 장소가 들어가고, 서버 상한(20만 자)을 넘지 않는다", () => {
    const g3 = buildKnowledgeContext(3);
    const g4 = buildKnowledgeContext(4);
    expect(g4).toContain("## 장소 목록 (경상남도·거제시)");
    expect(g3.length).toBeLessThanOrEqual(200000);
    expect(g4.length).toBeLessThanOrEqual(200000);
  });
});
