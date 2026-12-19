import { supabase } from "@/integrations/supabase/client";
import { getMergedPlacesByGrade, getMergedContent } from "@/data/dataManager";
import { getGyeongnamCities } from "@/data/gyeongnam";
import { cityName, cityOf } from "@/lib/cityFilter";
import { categoryLabels, publicSubCategoryLabels } from "@/data/places";
import { contentCategoryLabels } from "@/data/content";
import { chatbotQA } from "@/data/chatbotQA";
import { chatbotQA4 } from "@/data/chatbotQA4";
import { chatbotQAFun } from "@/data/chatbotQAFun";
import { verifiedSchoolQA, getSchoolFacts } from "@/data/schoolQA";
import { geojePopulation, gyeongnamPopulation } from "@/data/populationQA";
import { CITY_STATS, CITY_STATS_DATE, UNIT_STATS_DATE } from "@/data/gyeongnamStats";

// Build a compact knowledge base string from local merged data.
// Keep it small: name + category + address + description (trimmed).
function buildGrade3Context(placeGrade: 3 | 4 = 3): string {
  // 4학년 챗봇은 4학년 장소(경남 시·군 장소 포함)도 알아야 한다.
  const places = placeGrade === 4
    ? [...getMergedPlacesByGrade(4), ...getMergedPlacesByGrade(3).filter(p => p.grade === 3)]
    : getMergedPlacesByGrade(3);
  const contents = getMergedContent().filter(
    (c) => c.grade === 3 || c.grade === "all" || c.grade === undefined || (placeGrade === 4 && c.grade === 4),
  );

  const placeLines = places.map((p) => {
    const cat = categoryLabels[p.category] ?? p.category;
    const sub = p.subCategory ? ` / ${publicSubCategoryLabels[p.subCategory]}` : "";
    const desc = (p.description ?? "").replace(/\s+/g, " ").slice(0, 200);
    return `- [${cat}${sub}] ${p.name} | 주소: ${p.address ?? "-"} | 설명: ${desc}`;
  });

  const contentLines = contents.map((c) => {
    const cat = contentCategoryLabels[c.contentType] ?? c.contentType;
    const desc = (c.description ?? "").replace(/\s+/g, " ").slice(0, 220);
    return `- [${cat}] ${placeGrade === 4 ? `${cityName(cityOf(c))} ` : ""}${c.name}${c.subtitle ? ` (${c.subtitle})` : ""} | 설명: ${desc}`;
  });

  const qaLines = [...chatbotQA, ...chatbotQAFun].map(
    (q) => `- [${q.category}] Q: ${q.question} → A: ${q.answer.replace(/\s+/g, " ")}`,
  );

  // 주소·전화·홈페이지는 지도 데이터(schools.ts, 거제교육지원청 2026-03-01 정본)만 사용한다.
  // 개교(설립)일·학급수는 교육부 NEIS 공식값만 사용하고, 학생수는 공식 근거가 없으므로 제공하지 않는다.
  const schoolLines = verifiedSchoolQA.map((s) => {
    const facts = getSchoolFacts(s);
    const addr = facts.address ? ` | 주소: ${facts.address}` : "";
    const site = facts.website ? ` | 홈페이지: ${facts.website}` : "";
    const tel = facts.teacherPhone ? ` | 교무실: ${facts.teacherPhone}` : "";
    const classes = s.num_classes
      ? ` | 학급수: ${s.num_classes}${s.num_classes_as_of ? ` (${s.num_classes_as_of})` : ""}`
      : "";
    const src = s.source ? ` | 출처: ${s.source}` : "";
    return `- [학교/${s.category}] ${s.school_name} | 설립: ${s.established_year}${classes}${addr}${tel}${site}${src} | 설명: ${s.answer.replace(/\s+/g, " ")}`;
  });


  const popLines = geojePopulation.map(
    (p) => `- [인구/거제시] ${p.region}: ${p.population} — ${p.description}`,
  );

  return [
    placeGrade === 4 ? "## 장소 목록 (경상남도·거제시)" : "## 거제시 장소 목록",
    ...placeLines,
    "",
    `## ${placeGrade === 4 ? "경상남도 시·군" : "거제시"} 콘텐츠(옛이야기·지명·국가유산·인물·자연 등)`,
    ...contentLines,
    "",
    "## 거제시 Q&A 지식베이스 (읍·면·동별 상세 문답)",
    ...qaLines,
    "",
    "## 거제시 초등학교 정보 (개교연도·학급수·학생수·주소·연락처)",
    ...schoolLines,
    "",
    "## 거제시 행정구역별 인구 (2026년 5월 말 기준)",
    ...popLines,
  ].join("\n");
}

function buildGrade4Context(): string {
  const cities = getGyeongnamCities();
  const g3 = buildGrade3Context(4);

  const cityLines = cities.map((c) => {
    const highlights = (c.highlights ?? []).slice(0, 6).join(", ");
    const details = c.details
      ? [
          c.details.nature ? `자연: ${c.details.nature}` : "",
          c.details.industry ? `산업: ${c.details.industry}` : "",
          c.details.culture ? `문화: ${c.details.culture}` : "",
        ]
          .filter(Boolean)
          .join(" | ")
      : "";
    return `- ${c.name}(${c.nameHanja}) | 인구 ${c.population.toLocaleString()}명, 면적 ${c.area}㎢ | 마스코트: ${c.mascot} | 지명유래: ${(c.nameOrigin ?? "").slice(0, 200)} | 대표: ${highlights} | ${details}`.trim();
  });

  const g4qaLines = chatbotQA4.map(
    (q) => `- [${q.category}] Q: ${q.question} → A: ${q.answer.replace(/\s+/g, " ")}`,
  );

  const unitLines = cities
    .filter((c) => CITY_STATS[c.id])
    .map((c) => `- ${c.name}: ${CITY_STATS[c.id].units
      .map((u) => `${u.gu ? `${u.gu} ` : ""}${u.name} ${u.population.toLocaleString("ko-KR")}명`)
      .join(", ")}`);

  const gnPopLines = gyeongnamPopulation.map(
    (p) =>
      `- [인구/경상남도] ${p.region}(${p.type}): ${p.population} · ${p.base_date} · 시·군청 주소: ${p.office_address} — ${p.description}`,
  );

  return [
    "## 경상남도 18개 시·군",
    ...cityLines,
    "",
    `## 경상남도 시·군별 인구 및 시청/군청 주소 (${CITY_STATS_DATE} 기준)`,
    ...gnPopLines,
    "",
    `## 경상남도 시·군별 읍·면·동과 인구 (${UNIT_STATS_DATE} 기준, 전체 21읍 175면 109동)`,
    ...unitLines,
    "",
    "## 거제시 4학년 심화 Q&A (공공기관·주민참여·역사·자연·산업 등)",
    ...g4qaLines,
    "",
    g3,
  ].join("\n");
}

export function buildKnowledgeContext(grade: 3 | 4): string {
  const ctx = grade === 3 ? buildGrade3Context() : buildGrade4Context();
  // Safety cap to keep prompt reasonable
  // 서버(chatbot 함수)가 200,000자를 넘는 지식 데이터를 거절하므로, 생략 표시까지 포함해 그 안에 맞춘다.
  const MAX = 200000;
  const TAIL = "\n...(생략)";
  return ctx.length > MAX ? ctx.slice(0, MAX - TAIL.length) + TAIL : ctx;
}

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

export async function askChatbot(
  grade: 3 | 4,
  messages: ChatTurn[],
): Promise<{ text: string; followups: string[] }> {
  const context = buildKnowledgeContext(grade);
  const { data, error } = await supabase.functions.invoke("chatbot", {
    body: { grade, messages, context },
  });
  if (error) throw new Error(error.message || "챗봇 응답 실패");
  if (data && (data as any).error) throw new Error((data as any).error);
  return {
    text: (data as any)?.text ?? "",
    followups: Array.isArray((data as any)?.followups) ? (data as any).followups : [],
  };
}

export const SUGGESTED_QUESTIONS: Record<3 | 4, string[]> = {
  3: [
    "거제도에서 가볼 만한 관광지를 알려줘",
    "거제의 옛이야기 하나 소개해줘",
    "학동몽돌해변은 어떤 곳이야?",
    "거제의 전통시장을 알려줘",
  ],
  4: [
    "경상남도에는 어떤 시·군이 있어?",
    "창원특례시의 특징을 알려줘",
    "통영시의 대표 관광지는 뭐야?",
    "진주시 지명의 유래를 알려줘",
  ],
};
