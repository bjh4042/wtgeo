import { AdminUnit, CITY_STATS, CITY_STATS_DATE } from "./gyeongnamStats";
// 인구 관련 직답용 데이터 (거제시 18개 행정구역 + 경상남도 18개 시·군)
export interface GeojePopulationItem { id:number; region:string; population:string; description:string }
export const geojePopulation: GeojePopulationItem[] = [
  { id:1, region:"고현동", population:"약 35,600명", description:"2026년 5월 말 기준으로 거제시에서 가장 많은 이웃이 사는 행정·교통의 중심지야." },
  { id:2, region:"상문동", population:"약 34,500명", description:"2026년 5월 말 기준으로 고현동 다음으로 인구가 많으며, 젊은 부부와 초등학생이 많이 살아." },
  { id:3, region:"아주동", population:"약 26,800명", description:"2026년 5월 말 기준으로 한화오션 조선소 근처라, 초등학생 친구들이 아주 왁자지껄 모여 사는 동네야." },
  { id:4, region:"옥포2동", population:"약 24,100명", description:"2026년 5월 말 기준으로 덕포 해수욕장과 대단지 아파트가 어우러진 활기찬 동네란다." },
  { id:5, region:"장평동", population:"약 20,800명", description:"2026년 5월 말 기준으로 삼성중공업 조선소와 대형 백화점이 있는 살기 좋은 동네야." },
  { id:6, region:"수양동", population:"약 22,100명", description:"2026년 5월 말 기준으로 수월동과 양정동이 합쳐진 곳인데, 공부를 열심히 하는 학원가가 많아." },
  { id:7, region:"일운면", population:"약 7,300명", description:"2026년 5월 말 기준으로 지세포항, 구조라, 지심도 등 예쁜 바다 관광지가 가득한 곳이지." },
  { id:8, region:"옥포1동", population:"약 6,800명", description:"2026년 5월 말 기준으로 옥포항 유람선 터미널과 역사 깊은 전통시장이 있는 중심 상가 동네야." },
  { id:9, region:"장목면", population:"약 6,200명", description:"2026년 5월 말 기준으로 부산으로 가는 거가대교와 매미성, 대금산이 있는 멋진 동네야." },
  { id:10, region:"연초면", population:"약 8,500명", description:"2026년 5월 말 기준으로 연초천 생태하천과 맑은 연초 댐이 고장의 물을 책임져 주는 곳이란다." },
  { id:11, region:"하청면", population:"약 4,800명", description:"2026년 5월 말 기준으로 칠천도 섬을 포함하고 있으며, 굵고 멋진 대나무 숲 테마파크가 유명해." },
  { id:12, region:"거제면", population:"약 10,200명", description:"2026년 5월 말 기준으로 옛날 조선시대 수도 역할을 했던 곳으로 기성관 관아와 식물원 정글돔이 있어." },
  { id:13, region:"사등면", population:"약 13,100명", description:"2026년 5월 말 기준으로 성포항 노을이 아름답고, 가조도 섬과 공룡 발자국 화석이 숨겨진 동네야." },
  { id:14, region:"둔덕면", population:"약 2,900명", description:"2026년 5월 말 기준으로 청마 유치환 생가와 고려시대 둔덕기성, 그리고 가을 코스모스가 이쁜 농촌이야." },
  { id:15, region:"동부면", population:"약 2,750명", description:"2026년 5월 말 기준으로 동부저수지 오리배와 학동 흑진주 몽돌해변 파도 소리가 예술인 동네야." },
  { id:16, region:"장승포동", population:"약 5,400명", description:"2026년 5월 말 기준으로 문화예술회관과 기적의 도서관, 맛있는 장승포차 거리가 항구를 채우고 있어." },
  { id:17, region:"능포동", population:"약 8,100명", description:"2026년 5월 말 기준으로 양지암 조각공원 튤립 축제와 어린이들의 최애 분수대 수변공원이 유명해." },
  { id:18, region:"남부면", population:"약 1,400명", description:"2026년 5월 말 기준으로 바람의 언덕, 신선대, 해금강이 있으며 거제에서 인구가 가장 적지만 자연이 제일 이뻐." },
];
export interface GyeongnamPopulationItem { id:number; region:string; type:string; population:string; base_date:string; office_address:string; description:string }
const gyeongnamPopulationBase: Omit<GyeongnamPopulationItem, "population" | "base_date">[] = [
  { id:1, region:"창원시", type:"시", office_address:"경상남도 창원시 성산구 중앙대로 151 (용호동)", description:"경상남도청이 있는 가장 큰 도시이자 우리 경남의 행정 중심지야." },
  { id:2, region:"김해시", type:"시", office_address:"경상남도 김해시 김해대로 2401 (부원동)", description:"금관가야의 옛 수도이자, 경남에서 창원 다음으로 많은 이웃이 모여 사는 문화와 산업의 도시란다." },
  { id:3, region:"진주시", type:"시", office_address:"경상남도 진주시 동진로 155 (상대동)", description:"진주성과 논개 이야기로 유명하며, 경남의 서쪽 지역을 든든하게 받쳐주는 교육과 역사의 중심지야." },
  { id:4, region:"양산시", type:"시", office_address:"경상남도 양산시 중앙로 39 (다방동)", description:"부산, 울산과 이웃하고 있어서 최근에 새로운 아파트와 공장이 아주 많이 생긴 활기찬 도시지." },
  { id:5, region:"거제시", type:"시", office_address:"경상남도 거제시 계룡로 125 (고현동)", description:"바로 우리가 살고 있는 자랑스러운 고장! 세계적인 조선소와 아름다운 해수욕장들이 가득한 멋진 섬 도시야." },
  { id:6, region:"통영시", type:"시", office_address:"경상남도 통영시 해미당1길 33 (무전동)", description:"거제시와 신거제대교로 바로 연결된 이웃 도시로, 맛있는 꿀빵과 이순신 장군의 한산도대첩 바다가 유명해." },
  { id:7, region:"사천시", type:"시", office_address:"경상남도 사천시 시청로 77 (용현면)", description:"하늘을 날아다니는 멋진 비행기와 우주선을 연구하고 만드는 대한민국 항공 우주 산업의 중심지란다." },
  { id:8, region:"밀양시", type:"시", office_address:"경상남도 밀양시 밀양대로 2044 (교동)", description:"맑은 영남알프스 산자락 아래 비옥한 논밭이 넓게 펼쳐져 얼음골 사과와 전통 아리랑이 유명한 곳이야." },
  { id:9, region:"함안군", type:"군", office_address:"경상남도 함안군 가야읍 말산로 1 (말산리)", description:"옛 아라가야의 중심지였던 곳이야. 아라가야의 불꽃무늬 토기 문화재가 가득해." },
  { id:10, region:"창녕군", type:"군", office_address:"경상남도 창녕군 창녕읍 군청길 1 (교리)", description:"우리나라에서 가장 크고 오래된 자연 늪인 '우포늪'이 있어서 신기한 철새와 자연을 공부하기 딱 좋아." },
  { id:11, region:"거창군", type:"군", office_address:"경상남도 거창군 거창읍 중앙로 103 (상림리)", description:"경남의 북쪽 높은 산자락에 둘러싸여 맑은 계곡물이 흐르고 아삭아삭한 사과 농사를 많이 짓는 고장이야." },
  { id:12, region:"고성군", type:"군", office_address:"경상남도 고성군 고성읍 성내로 130 (성내리)", description:"거제도 아래쪽에 위치하며, 옛날 중생대 백악기 시절 진짜 공룡들이 쿵쾅쿵쾅 밟고 간 발자국 화석이 세계적으로 유명해." },
  { id:13, region:"하동군", type:"군", office_address:"경상남도 하동군 하동읍 군청로 23 (읍내리)", description:"전라남도와 경상남도를 이어주는 화개장터가 있고, 섬진강 맑은 물줄기를 따라 향긋한 녹차가 자란단다." },
  { id:14, region:"합천군", type:"군", office_address:"경상남도 합천군 합천읍 동서로 119 (합천리)", description:"유네스코 세계문화유산인 고려만대장경판을 소중히 보관하고 있는 가야산 '해인사'가 위치한 유서 깊은 고장이야." },
  { id:15, region:"남해군", type:"군", office_address:"경상남도 남해군 남해읍 망운로9번길 12 (서변리)", description:"거제도처럼 아름다운 섬으로 이루어진 군 지역으로, 다랭이논과 아름다운 독일마을이 넓게 펼쳐져 있어." },
  { id:16, region:"함양군", type:"군", office_address:"경상남도 함양군 함양읍 고운로 35 (교산리)", description:"신라시대 최치원 선생님이 홍수를 막으려고 인공으로 심어 가꾼 웅장한 숲 '상림공원'이 아주 시원한 동네야." },
  { id:17, region:"산청군", type:"군", office_address:"경상남도 산청군 산청읍 친환경로 2701 (옥산리)", description:"지리산 자락의 맑은 정기를 받고 자란 몸에 좋은 약초와 한의학 박물관인 동의보감촌이 유명하단다." },
  { id:18, region:"의령군", type:"군", office_address:"경상남도 의령군 의령읍 충익로 63 (중동리)", description:"임진왜란 때 붉은 옷을 입고 왜적을 물리친 곽재우 의병장 장군의 기상과 고소한 망개떡이 대표적인 경남에서 인구가 가장 적은 군이야." },
];

const CITY_ID_BY_NAME: Record<string, string> = {
  창원시: "changwon", 김해시: "gimhae", 진주시: "jinju", 양산시: "yangsan", 거제시: "geoje", 통영시: "tongyeong",
  사천시: "sacheon", 밀양시: "miryang", 함안군: "haman", 창녕군: "changnyeong", 거창군: "geochang", 고성군: "gosung",
  하동군: "hadong", 합천군: "hapcheon", 남해군: "namhae", 함양군: "hamyang", 산청군: "sancheong", 의령군: "uiryeong",
};

/** 인구 수치는 gyeongnamStats.ts 한 곳에서만 관리한다. */
export const gyeongnamPopulation: GyeongnamPopulationItem[] = gyeongnamPopulationBase.map((p) => ({
  ...p,
  population: `${CITY_STATS[CITY_ID_BY_NAME[p.region]].population.toLocaleString("ko-KR")}명`,
  base_date: `${CITY_STATS_DATE} 기준`,
}));

export interface GyeongnamUnitHit { city: string; unit: AdminUnit }

/**
 * "물금읍 인구", "진주시 중앙동 인구"처럼 읍·면·동을 물으면 찾아 준다.
 * 이름이 같은 곳이 여러 시·군에 있으면 모두 돌려준다.
 */
export function findGyeongnamUnits(userInput: string): GyeongnamUnitHit[] {
  if (!hasPopulationIntent(userInput) || isPopulationRankingQuestion(userInput)) return [];
  const flat = normalize(userInput);
  const cities = Object.keys(CITY_ID_BY_NAME).filter((c) => flat.includes(c) || flat.includes(c.slice(0, -1)));
  const tokens = userInput.split(/\s+/).flatMap((t) => [
    t,
    // "양산시물금읍"처럼 붙여 쓴 경우 시·군 이름을 떼고 비교
    ...Object.keys(CITY_ID_BY_NAME).filter((c) => t.startsWith(c)).map((c) => t.slice(c.length)),
  ]);
  const hits: GyeongnamUnitHit[] = [];
  for (const [city, id] of Object.entries(CITY_ID_BY_NAME)) {
    for (const unit of CITY_STATS[id].units) {
      if (!tokens.some((t) => t.startsWith(unit.name))) continue;
      // "이동", "석동"처럼 짧은 이름은 다른 낱말과 겹치므로 시·군 이름이 함께 있을 때만 인정
      if (unit.name.length <= 2 && !cities.includes(city)) continue;
      hits.push({ city, unit });
    }
  }
  const named = hits.filter((h) => cities.includes(h.city));
  return named.length > 0 ? named : hits;
}
const POP_KEYWORDS = [
  "인구", "몇명", "몇 명", "사람수", "사람 수",
  "얼마나살", "얼마나 살", "얼마나거주", "얼마나 거주",
  "인구수", "주민수", "주민 수", "인구는", "인구가",
  "몇이나", "몇 이나",
];

function normalize(s: string): string {
  // 공백/특수문자/숫자 제거 → 우회 매칭 방지 및 오탈자 허용
  return s.replace(/\s+/g, "").toLowerCase();
}

function normalizeStrict(s: string): string {
  // 문자만 남김(한글/영문). 지역명 대조에 사용.
  return s.replace(/[^ㄱ-ㅎㅏ-ㅣ가-힣a-zA-Z]/g, "").toLowerCase();
}

export function hasPopulationIntent(userInput: string): boolean {
  const q = normalize(userInput);
  const qs = normalizeStrict(userInput);
  return POP_KEYWORDS.some((k) => q.includes(normalize(k)) || qs.includes(normalizeStrict(k)));
}

// 접미사를 떼면 다른 뜻과 겹치는 읍·면·동 이름 (시 이름, 방향 표현)
const AMBIGUOUS_SHORT_NAMES = ["거제", "남부", "동부", "북부", "서부", "중앙"];

// 지역명 별칭 — 원본, 접미사 제거형, 흔한 변형 모두 생성
function regionAliases(region: string): string[] {
  const aliases = new Set<string>();
  aliases.add(region);

  // 큰 접미사 먼저 제거
  let s = region
    .replace(/특별자치시$/, "")
    .replace(/광역시$/, "")
    .replace(/특례시$/, "");
  aliases.add(s);

  // 일반 행정 접미사 제거 (동/면/읍/시/군/구/리)
  // 단, 줄인 이름이 시 이름이나 방향 표현과 같아지는 경우는 별칭으로 쓰지 않는다.
  // (거제면 → "거제", 남부면 → "남부" 로 줄이면 "거제시 인구", "경남 남부 인구"에 잘못 답한다)
  const isTownship = /(동|면|읍|리)$/.test(s);
  const noSuffix = s.replace(/(동|면|읍|시|군|구|리)$/, "");
  const ambiguous = isTownship && AMBIGUOUS_SHORT_NAMES.includes(noSuffix.replace(/\d+$/, ""));
  if (!ambiguous) {
    aliases.add(noSuffix);
    // 숫자가 붙은 동네(옥포1동, 옥포2동) → "옥포"까지도 별칭 추가
    aliases.add(noSuffix.replace(/\d+$/, ""));
  }

  // 흔한 별칭
  if (region === "창원시") ["창원", "창원특례시"].forEach((a) => aliases.add(a));
  if (region === "거제시") ["거제", "거제도"].forEach((a) => aliases.add(a));

  // 2자 이상만 유효(1자 별칭은 오매칭 위험)
  return Array.from(aliases).filter((a) => a && a.length >= 2);
}

function findByRegion<T extends { region: string }>(list: T[], userInput: string): T | null {
  const q = normalize(userInput);
  const qs = normalizeStrict(userInput);
  // 점수가 가장 높은 별칭을 가진 항목 선택(옥포1동/옥포2동 처럼 숫자만 다른 지역 오매칭 방지)
  let best: T | null = null;
  let bestScore = 0;
  for (const item of list) {
    for (const alias of regionAliases(item.region)) {
      const na = normalize(alias);
      const nsa = normalizeStrict(alias);
      // 숫자를 보존한 매칭(na)을 우선하고, 숫자를 제거한 매칭(nsa)은 낮은 점수
      const score = na && q.includes(na) ? alias.length * 10 : nsa && qs.includes(nsa) ? alias.length : 0;
      if (score > bestScore) {
        best = item;
        bestScore = score;
      }
    }
  }
  return best;

}


/** "가장 많은 동네는?" 같은 비교·순위 질문 — 한 지역의 인구로 바로 답하면 안 된다. */
export function isPopulationRankingQuestion(userInput: string): boolean {
  return /(가장|제일|순위|많은|적은|큰|작은|1위|일위|비교)/.test(normalize(userInput));
}

export function findGeojePopulation(userInput: string): { region: string; population: string; description: string } | null {
  if (!hasPopulationIntent(userInput) || isPopulationRankingQuestion(userInput)) return null;
  const local = findByRegion(geojePopulation, userInput);
  if (local) {
    // "옥포동"처럼 번호 없이 물으면 옥포1동·옥포2동을 함께 알려준다.
    const base = local.region.replace(/\d+동$/, "");
    if (base !== local.region && !/\d/.test(userInput)) {
      const siblings = geojePopulation.filter((p) => p.region.replace(/\d+동$/, "") === base && /\d+동$/.test(p.region));
      if (siblings.length > 1) {
        const names = siblings.map((s) => s.region).sort();
        return {
          region: names.join("·"),
          population: siblings
            .slice()
            .sort((a, b) => a.region.localeCompare(b.region))
            .map((s) => `${s.region} ${s.population}`)
            .join(", "),
          description: `${base}동은 ${names.join("과 ")}으로 나뉘어 있어. 더 궁금한 동네 이름을 번호까지 붙여서 물어봐 줘!`,
        };
      }
    }
    return local;
  }
  // 동·면 이름이 없고 "거제시/거제/거제도"만 있으면 거제시 전체 인구로 답한다.
  if (/거제(시|도)?/.test(normalize(userInput))) {
    const city = gyeongnamPopulation.find((p) => p.region === "거제시");
    if (city) {
      return { region: city.region, population: city.population, description: `${city.base_date}이야. ${city.description}` };
    }
  }
  return null;
}

export function findGyeongnamPopulation(userInput: string) {
  if (!hasPopulationIntent(userInput) || isPopulationRankingQuestion(userInput)) return null;
  return findByRegion(gyeongnamPopulation, userInput);
}

// 인구 의도는 있는데 지역이 특정되지 않았을 때 안내용 후보 목록
export function getGeojeRegionNames(): string[] {
  return geojePopulation.map((p) => p.region);
}
export function getGyeongnamRegionNames(): string[] {
  return gyeongnamPopulation.map((p) => p.region);
}

