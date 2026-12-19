// 새로운 콘텐츠 카테고리 시스템
export type ContentCategory = 'place' | 'story' | 'placename' | 'heritage' | 'person' | 'pastpresent' | 'nature';

import { gyeongnamContent } from './contentGyeongnam';

export interface MapContent {
  id: string;
  /** 4학년 자료가 있는 시·군 */
  cityId?: string;
  name: string;
  /** 이름 아래에 적는 짧은 말 (인물: 산 때와 하는 일) */
  subtitle?: string;
  contentType: ContentCategory;
  description: string;
  lat: number;
  lng: number;
  icon: string;
  imageUrl?: string;
  oldImageUrl?: string;
  oldImageCaption?: string;
  source?: string;
  grade?: 3 | 4 | 'all';
  referenceUrl?: string;
  youtubeUrl?: string;
}

export const contentCategoryLabels: Record<ContentCategory, string> = {
  place: '장소',
  story: '옛이야기',
  placename: '지명',
  heritage: '국가유산',
  person: '인물',
  pastpresent: '옛날과 오늘날',
  nature: '자연',
};

export const contentCategoryIcons: Record<ContentCategory, string> = {
  place: '📍',
  story: '📖',
  placename: '🗺️',
  heritage: '🏛️',
  person: '🧑',
  pastpresent: '📷',
  nature: '🌿',
};

export const contentCategoryColors: Record<ContentCategory, string> = {
  place: '#C93F10',
  story: '#8B4513',
  placename: '#1976D2',
  heritage: '#B35C00',
  person: '#7B1FA2',
  pastpresent: '#546E7A',
  nature: '#2E7D32',
};

// ===== 옛이야기 (16개 - 거제시 어린이 홈페이지 기준) =====
export const stories: MapContent[] = [
  {
    id: 'story1', name: '서불과차', contentType: 'story',
    description: '옛날 중국 진시황의 신하 서불이 늙지 않는 약초를 찾아 해금강에 왔대요. 서불은 바위에 “서불이 지나가다”라는 글을 새겼다고 해요. 그 바위는 큰 태풍 때 사라졌어요.',
    lat: 34.7350, lng: 128.6950, icon: '📜',
    source: '거제문화원, 거제시 어린이 홈페이지 / 경남 거제시 남부면 갈곶리 산1 (해금강로 일대)',
    grade: 'all',
    referenceUrl: 'https://www.geoje.go.kr/kids/index.geoje?menuCd=DOM_000010804001000000',
  },
  {
    id: 'story2', name: '늙은 여우를 물리친 노인', contentType: 'story',
    description: '늙은 여우가 사람으로 변해 마을 사람들을 괴롭혔대요. 슬기로운 노인이 꾀를 내어 여우를 물리쳤다는 이야기예요.',
    lat: 34.779971, lng: 128.605103, icon: '🦊',
    source: '거제시 어린이 홈페이지 / 경남 거제시 동부면 율포리 일대 (율포로)',
    grade: 'all',
    referenceUrl: 'https://www.geoje.go.kr/kids/index.geoje?menuCd=DOM_000010804002000000',
  },
  {
    id: 'story3', name: '망부석의 슬픈 이야기', contentType: 'story',
    description: '바다에 나간 남편을 기다리던 아내가 돌이 되었다는 슬픈 이야기예요. 이런 돌을 “망부석”이라고 해요.',
    lat: 34.736697, lng: 128.682001, icon: '🪨',
    source: '거제문화원 / 경남 거제시 남부면 갈곶리 일대 (해금강로)',
    grade: 'all',
    referenceUrl: 'https://www.geoje.go.kr/kids/index.geoje?menuCd=DOM_000010804003000000',
  },
  {
    id: 'story4', name: '까마귀 섬, 소병대도', contentType: 'story',
    description: '까마귀가 많이 모여 살았다는 작은 섬 이야기예요. 까마귀들이 마을에 좋은 일과 나쁜 일을 미리 알려 주었다고 해요.',
    lat: 34.696427, lng: 128.606355, icon: '🏝️',
    source: '거제시 어린이 홈페이지 / 경남 거제시 남부면 다포리 산42~51 (해상 무인도)',
    grade: 'all',
    referenceUrl: 'https://www.geoje.go.kr/kids/index.geoje?menuCd=DOM_000010804004000000',
  },
  {
    id: 'story5', name: '산방산과 삼신굴', contentType: 'story',
    description: '둔덕면 산방산에 있는 동굴 이야기예요. 세 신선이 살았다고 전해요. 고려의 의종 임금이 거제에 쫓겨 왔을 때 머물렀다는 이야기도 있어요.',
    lat: 34.8580, lng: 128.5020, icon: '⛰️',
    source: '거제문화원 / 경남 거제시 둔덕면 산방리 산173 (산방산길 197 일대)',
    grade: 'all',
    referenceUrl: 'https://www.geoje.go.kr/kids/index.geoje?menuCd=DOM_000010804005000000',
  },
  {
    id: 'story6', name: '벼락바위', contentType: 'story',
    description: '큰 바위가 벼락을 맞아 갈라졌다는 이야기예요. 하늘이 나쁜 사람을 벌주려고 벼락을 내렸다고 해요.',
    lat: 34.872478, lng: 128.541625, icon: '⚡',
    source: '거제시 어린이 홈페이지 / 경남 거제시 둔덕면 상둔리 옥동마을 산지 (옥동길 일대)',
    grade: 'all',
    referenceUrl: 'https://www.geoje.go.kr/kids/index.geoje?menuCd=DOM_000010804006000000',
  },
  {
    id: 'story7', name: '형제도', contentType: 'story',
    description: '나란히 서 있는 두 섬 이야기예요. 서로 그리워하던 형과 아우가 섬이 되었다고 해요.',
    lat: 34.927969, lng: 128.451904, icon: '🏝️',
    source: '거제문화원 / 경남 거제시 사등면 청곡리 청포마을 앞 해상 (청포길 일대)',
    grade: 'all',
    referenceUrl: 'https://www.geoje.go.kr/kids/index.geoje?menuCd=DOM_000010804007000000',
  },
  {
    id: 'story8', name: '울음이재', contentType: 'story',
    description: '너무 슬퍼서 울며 넘었다는 고개예요. 먼 곳으로 벌을 받아 온(유배) 사람들이 고향을 그리워하며 울었다고 해요.',
    lat: 34.862236, lng: 128.665365, icon: '😢',
    source: '거제시 어린이 홈페이지 / 경남 거제시 아주동 산123-1 ~ 문동동 산43-1 경계 고개',
    grade: 'all',
    referenceUrl: 'https://www.geoje.go.kr/kids/index.geoje?menuCd=DOM_000010804008000000',
  },
  {
    id: 'story9', name: '비파반석', contentType: 'story',
    description: '비파라는 악기를 닮은 큰 바위 이야기예요. 하늘에서 내려온 선녀가 이 바위에서 비파를 연주했다고 해요.',
    lat: 34.851989, lng: 128.693258, icon: '🎵',
    source: '거제시 어린이 홈페이지 / 경남 거제시 아주동 산1 (옥녀봉 일대 바위)',
    grade: 'all',
    referenceUrl: 'https://www.geoje.go.kr/kids/index.geoje?menuCd=DOM_000010804009000000',
  },
  {
    id: 'story10', name: '조라 지역 지명 전설', contentType: 'story',
    description: '구조라 마을의 이름 이야기예요. 낚시하는 바위 아홉 개가 나란히 있어서 “구조라”라고 불렀다고 해요.',
    lat: 34.8070, lng: 128.6929, icon: '🎣',
    source: '거제문화원 / 경남 거제시 일운면 구조라리 일대 (구조라로)',
    grade: 'all',
    referenceUrl: 'https://www.geoje.go.kr/kids/index.geoje?menuCd=DOM_000010804010000000',
  },
  {
    id: 'story11', name: '뱀쥐섬', contentType: 'story',
    description: '뱀과 쥐가 서로 싸우다 섬이 되었다는 이야기예요. 섬 모양이 뱀과 쥐를 닮았다고 해요.',
    lat: 34.890840, lng: 128.705370, icon: '🐍',
    source: '거제시 어린이 홈페이지 / 경남 거제시 옥포동 옥포만 해상 (옥포대첩로 일대)',
    grade: 'all',
    referenceUrl: 'https://www.geoje.go.kr/kids/index.geoje?menuCd=DOM_000010804011000000',
  },
  {
    id: 'story12', name: '아주천 전설', contentType: 'story',
    description: '아주동을 흐르는 냇물 이야기예요. 옛날에 이 냇물에서 용이 하늘로 올라갔다고 해요. 사람들은 이곳에서 농사가 잘되기를 빌었어요.',
    lat: 34.868604, lng: 128.683845, icon: '🐲',
    source: '거제시 어린이 홈페이지 / 경남 거제시 아주동 아주천 일대 (아주로)',
    grade: 'all',
    referenceUrl: 'https://www.geoje.go.kr/kids/index.geoje?menuCd=DOM_000010804012000000',
  },
  {
    id: 'story13', name: '밀바다들과 돌틈', contentType: 'story',
    description: '밀물과 썰물이 드나드는 바다와 들판, 바위틈에 얽힌 이야기예요. 옛사람들은 자연의 힘을 신기하게 여겼어요.',
    lat: 34.930806, lng: 128.651747, icon: '🌊',
    source: '거제시 어린이 홈페이지 / 경남 거제시 연초면 다공리 및 송정리 일대 (다공길/송정길)',
    grade: 'all',
    referenceUrl: 'https://www.geoje.go.kr/kids/index.geoje?menuCd=DOM_000010804013000000',
  },
  {
    id: 'story14', name: '전하도', contentType: 'story',
    description: '임금이 머물렀다고 해서 “전하도”라고 불렀다는 섬이에요. “전하”는 임금을 높여 부르는 말이에요. 고려 의종이 잠시 머물렀다고 전해요.',
    lat: 34.882901, lng: 128.476540, icon: '👑',
    source: '거제시 어린이 홈페이지 / 경남 거제시 사등면 덕호리 견내량 일대 (견내량로)',
    grade: 'all',
    referenceUrl: 'https://www.geoje.go.kr/kids/index.geoje?menuCd=DOM_000010804014000000',
  },
  {
    id: 'story15', name: '돼지가 된 학', contentType: 'story',
    description: '학동마을에 내려온 아름다운 학이 돼지로 변했다는 이야기예요. 마을 사람들이 욕심을 부렸기 때문이래요. 욕심내지 말라는 뜻이 담겨 있어요.',
    lat: 35.018609, lng: 128.739241, icon: '🐷',
    source: '거제시 어린이 홈페이지 / 경남 거제시 장목면 유호리 산1 (거가대로 저도 일대)',
    grade: 'all',
    referenceUrl: 'https://www.geoje.go.kr/kids/index.geoje?menuCd=DOM_000010804015000000',
  },
  {
    id: 'story16', name: '용의 치 전설', contentType: 'story',
    description: '용이 이빨을 드러내며 하늘로 올라갔다는 이야기예요. 바닷가의 뾰족한 바위들이 용의 이빨을 닮았다고 해요.',
    lat: 34.977363, lng: 128.645415, icon: '🐉',
    source: '거제시 어린이 홈페이지 / 경남 거제시 하청면 실전리 칠천연륙교 서측 해상 바위(매미섬)',
    grade: 'all',
    referenceUrl: 'https://www.geoje.go.kr/kids/index.geoje?menuCd=DOM_000010804016000000',
  },
  ...gyeongnamContent('story'),
];
// ===== 지명 유래 =====
export const placenames: MapContent[] = [
  {
    id: 'pn1', name: '거제(巨濟)', contentType: 'placename',
    description: '“크게 건넌다”는 뜻이에요. 큰 바다를 건너야 갈 수 있는 섬이라서 붙은 이름이라고 해요. 옛날에는 “기성” 또는 “상군”이라고도 불렀어요.',
    lat: 34.8805, lng: 128.6211, icon: '📌',
    grade: 'all',
    referenceUrl: 'https://www.geoje.go.kr/kids/index.geoje?menuCd=DOM_000010804001000000',
  },
  {
    id: 'pn2', name: '고현(古縣)', contentType: 'placename',
    description: '“옛 고을”이라는 뜻이에요. 조선 시대에 고을을 다스리던 관청이 이곳에 있었어요.',
    lat: 34.8854, lng: 128.6240, icon: '📌',
    grade: 'all',
    referenceUrl: 'https://www.geoje.go.kr',
  },
  {
    id: 'pn3', name: '옥포(玉浦)', contentType: 'placename',
    description: '“옥처럼 아름다운 포구”라는 뜻이에요. 바닷물이 옥처럼 맑고 푸르렀다고 해요. 이순신 장군이 처음 이긴 곳이기도 해요.',
    lat: 34.9021, lng: 128.7144, icon: '📌',
    grade: 'all',
    referenceUrl: 'https://www.geoje.go.kr',
  },
  {
    id: 'pn4', name: '장승포(長承浦)', contentType: 'placename',
    description: '“긴 포구”라는 뜻이에요. 포구는 배가 드나드는 곳이에요. 장승이 서 있어서 붙은 이름이라는 이야기도 있어요.',
    lat: 34.8678, lng: 128.7296, icon: '📌',
    grade: 'all',
    referenceUrl: 'https://www.geoje.go.kr',
  },
  {
    id: 'pn5', name: '둔덕(屯德)', contentType: 'placename',
    description: '“덕이 모이는 곳”이라는 뜻이에요. 고려의 의종 임금이 이곳에 쫓겨 와 지낸 이야기와 이어져 있다고 전해요.',
    lat: 34.8688, lng: 128.4985, icon: '📌',
    grade: 'all',
    referenceUrl: 'https://www.geoje.go.kr',
  },
  {
    id: 'pn6', name: '사등(沙等)', contentType: 'placename',
    description: '“모래가 고르게 펼쳐진 곳”이라는 뜻이에요. 넓은 모래밭이 있어서 붙은 이름이라고 해요.',
    lat: 34.9200, lng: 128.5800, icon: '📌',
    grade: 'all',
    referenceUrl: 'https://www.geoje.go.kr',
  },
  {
    id: 'pn7', name: '하청(河清)', contentType: 'placename',
    description: '“맑은 물”이라는 뜻이에요. 이곳을 흐르는 냇물이 맑아서 붙은 이름이라고 해요.',
    lat: 34.9570, lng: 128.6550, icon: '📌',
    grade: 'all',
    referenceUrl: 'https://www.geoje.go.kr',
  },
  {
    id: 'pn8', name: '연초(延草)', contentType: 'placename',
    description: '“풀이 넓게 자란 곳”이라는 뜻이에요. 넓은 풀밭이 있어서 붙은 이름이라고 해요.',
    lat: 34.9120, lng: 128.6520, icon: '📌',
    grade: 'all',
    referenceUrl: 'https://www.geoje.go.kr',
  },
  {
    id: 'pn9', name: '일운(一運)', contentType: 'placename',
    description: '“하나의 운”이라는 뜻이에요. 좋은 운이 모이는 곳이라는 이야기가 전해요.',
    lat: 34.8290, lng: 128.7060, icon: '📌',
    grade: 'all',
    referenceUrl: 'https://www.geoje.go.kr',
  },
  {
    id: 'pn10', name: '남부(南部)', contentType: 'placename',
    description: '거제도의 남쪽에 있다는 뜻이에요. 바람의 언덕과 해금강이 이곳에 있어요.',
    lat: 34.7416, lng: 128.6625, icon: '📌',
    grade: 'all',
    referenceUrl: 'https://www.geoje.go.kr',
  },
  ...gyeongnamContent('placename'),
];

// ===== 국가유산 =====
export const heritages: MapContent[] = [
  {
    id: 'h1', name: '거제 둔덕기성', contentType: 'heritage',
    description: '아주 옛날 신라 때 처음 쌓은 산성이에요. 고려의 의종 임금이 쫓겨 와 3년 동안 지낸 곳으로 전해요. 그래서 “폐왕성”이라고도 불렀어요.',
    lat: 34.8688, lng: 128.4985, icon: '🏯',
    source: '문화재청 국가문화유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr',
  },
  {
    id: 'h2', name: '거제 기성관', contentType: 'heritage',
    description: '조선 시대에 거제를 찾아온 관리와 손님이 묵던 큰 건물이에요. 1665년에 처음 지었어요. 기둥과 지붕에 여러 색으로 무늬를 그렸어요.',
    lat: 34.8520, lng: 128.5910, icon: '🏛️',
    source: '문화재청 국가문화유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr',
  },
  {
    id: 'h3', name: '거제 옥포대첩비', contentType: 'heritage',
    description: '이순신 장군이 옥포 앞바다에서 처음 이긴 일을 기념하는 비석이에요.',
    lat: 34.9021, lng: 128.7144, icon: '🪨',
    source: '문화재청 국가문화유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr',
  },
  {
    id: 'h4', name: '거제 반곡서원', contentType: 'heritage',
    description: '조선 시대에 학생들이 공부하던 학교예요. 훌륭한 학자를 기리며 제사도 지냈어요.',
    lat: 34.8550, lng: 128.5850, icon: '📚',
    source: '문화재청 국가문화유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr',
  },
  {
    id: 'h5', name: '거제 둔덕면 석조여래좌상', contentType: 'heritage',
    description: '둔덕면에 있는 돌부처예요. 돌을 깎아 앉아 있는 부처님 모습을 만들었어요.',
    lat: 34.8650, lng: 128.5000, icon: '🙏',
    source: '문화재청 국가문화유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr',
  },
  {
    id: 'h6', name: '해금강', contentType: 'heritage',
    description: '바다 위에 솟은 바위섬이에요. 금강산의 해금강처럼 아름다워서 붙은 이름이에요. 십자동굴과 사자바위를 볼 수 있어요.',
    lat: 34.7378, lng: 128.6732, icon: '🏞️',
    source: '문화재청 국가문화유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr',
  },
  {
    id: 'h7', name: '거제 가라산봉수대', contentType: 'heritage',
    description: '거제에서 가장 높은 가라산(585m) 꼭대기에 있는 봉수대예요. 적이 오면 낮에는 연기로, 밤에는 불빛으로 알렸어요.',
    lat: 34.753259, lng: 128.629475, icon: '🔥',
    source: '문화재청 국가문화유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr',
  },
  {
    id: 'h9', name: '거제 옥녀봉봉수대', contentType: 'heritage',
    description: '옥녀봉 꼭대기에 있는 봉수대예요. 바다로 몰래 들어오는 적을 살폈어요. 불과 연기로 강망산 봉수대에 소식을 보냈어요.',
    lat: 34.857844, lng: 128.716539, icon: '🔥',
    source: '문화재청 국가문화유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr',
  },
  {
    id: 'h10', name: '거제 강망산봉수대', contentType: 'heritage',
    description: '강망산 꼭대기에 있는 봉수대예요. 옥녀봉 봉수대에서 온 신호를 받아 다시 멀리 보냈어요.',
    lat: 34.913828, lng: 128.713023, icon: '🔥',
    source: '문화재청 국가문화유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr',
  },
  {
    id: 'h8', name: '거제향교', contentType: 'heritage',
    description: '조선 시대에 나라에서 세운 학교예요. 1432년 고현에 처음 세웠고, 1664년에 거제면으로 옮겼어요. 학생들이 글과 예절을 배웠어요.',
    lat: 34.8526, lng: 128.5898, icon: '🎓',
    source: '문화재청 국가문화유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr',
  },
  // ===== 국가유산포털 데이터 (53개 중 중복 제외 44개 추가) =====
  {
    id: 'h11', name: '거제현 관아', contentType: 'heritage',
    description: '조선 시대에 거제를 다스리던 곳이에요. 지금의 시청과 비슷해요. 손님이 묵던 기성관과 관리들이 일하던 질청이 남아 있어요.',
    lat: 34.850833, lng: 128.591111, icon: '🏯',
    source: '국가유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectRegionList.do?s_ctcd=38&ccbaKdcd=&ccbaAsno=&ccbaCtcd=&ccbaCpno=&ccbaLcto=26&culPageNo=2&header=region&pageNo=1_3_1_1&returnUrl=%2Fheri%2Fcul%2FculSelectRegionList.do&searchCondition=&searchCondition2=&region=2&s_kdcdArr=00&province=38&city=26',
  },
  {
    id: 'h12', name: '거제 사등성', contentType: 'heritage',
    description: '평평한 들판에 돌로 쌓은 성이에요. 조선 시대에 거제를 다스리던 관청이 있었어요. 적을 막으려고 성 둘레에 도랑을 팠어요.',
    lat: 34.903055, lng: 128.551389, icon: '🏯',
    source: '국가유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectRegionList.do?s_ctcd=38&ccbaKdcd=&ccbaAsno=&ccbaCtcd=&ccbaCpno=&ccbaLcto=26&culPageNo=2&header=region&pageNo=1_3_1_1&returnUrl=%2Fheri%2Fcul%2FculSelectRegionList.do&searchCondition=&searchCondition2=&region=2&s_kdcdArr=00&province=38&city=26',
  },
  {
    id: 'h13', name: '거제 옥산성', contentType: 'heritage',
    description: '수정봉 꼭대기에 있는 산성이에요. 조선 시대에 백성들이 힘을 모아 돌을 쌓았어요. 물을 모아 두던 연못 자리도 있어요.',
    lat: 34.854444, lng: 128.596667, icon: '🏯',
    source: '국가유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectRegionList.do?s_ctcd=38&ccbaKdcd=&ccbaAsno=&ccbaCtcd=&ccbaCpno=&ccbaLcto=26&culPageNo=2&header=region&pageNo=1_3_1_1&returnUrl=%2Fheri%2Fcul%2FculSelectRegionList.do&searchCondition=&searchCondition2=&region=2&s_kdcdArr=00&province=38&city=26',
  },
  {
    id: 'h14', name: '거제 아주동 삼층석탑', contentType: 'heritage',
    description: '돌을 3층으로 쌓은 탑이에요. 1935년에 밭을 갈던 사람이 찾아 다시 세웠어요. 모서리마다 기둥 모양을 새겼어요.',
    lat: 34.881389, lng: 128.694444, icon: '🗼',
    source: '국가유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectRegionList.do?s_ctcd=38&ccbaKdcd=&ccbaAsno=&ccbaCtcd=&ccbaCpno=&ccbaLcto=26&culPageNo=2&header=region&pageNo=1_3_1_1&returnUrl=%2Fheri%2Fcul%2FculSelectRegionList.do&searchCondition=&searchCondition2=&region=2&s_kdcdArr=00&province=38&city=26',
  },
  {
    id: 'h15', name: '거제초등학교 본관', contentType: 'heritage',
    description: '1956년에 지은 학교 건물이에요. 마을 사람들이 돌을 나르고 벽돌을 만들며 함께 지었어요. 네모나게 다듬은 돌로 벽을 쌓았어요.',
    lat: 34.851944, lng: 128.591944, icon: '🏫',
    source: '국가유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectRegionList.do?s_ctcd=38&ccbaKdcd=&ccbaAsno=&ccbaCtcd=&ccbaCpno=&ccbaLcto=26&culPageNo=2&header=region&pageNo=1_3_1_1&returnUrl=%2Fheri%2Fcul%2FculSelectRegionList.do&searchCondition=&searchCondition2=&region=2&s_kdcdArr=00&province=38&city=26',
  },
  {
    id: 'h16', name: '거제 오량성', contentType: 'heritage',
    description: '1500년에 돌로 쌓은 성이에요. 거제로 들어오는 길목을 지켰어요. 지금은 성 안에 마을이 있어요.',
    lat: 34.902222, lng: 128.513333, icon: '🏯',
    source: '국가유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectRegionList.do?s_ctcd=38&ccbaKdcd=&ccbaAsno=&ccbaCtcd=&ccbaCpno=&ccbaLcto=26&culPageNo=2&header=region&pageNo=1_3_1_1&returnUrl=%2Fheri%2Fcul%2FculSelectRegionList.do&searchCondition=&searchCondition2=&region=2&s_kdcdArr=00&province=38&city=26',
  },
  {
    id: 'h17', name: '거제 지세포성', contentType: 'heritage',
    description: '조선 시대에 일본 해적을 막으려고 쌓은 성이에요. 지금은 꽃을 많이 심어 꽃구경도 할 수 있어요. 성에서 지세포 바다가 보여요.',
    lat: 34.832222, lng: 128.718889, icon: '🏯',
    source: '국가유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectRegionList.do?s_ctcd=38&ccbaKdcd=&ccbaAsno=&ccbaCtcd=&ccbaCpno=&ccbaLcto=26&culPageNo=2&header=region&pageNo=1_3_1_1&returnUrl=%2Fheri%2Fcul%2FculSelectRegionList.do&searchCondition=&searchCondition2=&region=2&s_kdcdArr=00&province=38&city=26',
  },
  {
    id: 'h18', name: '거제 장목진 객사', contentType: 'heritage',
    description: '조선 시대에 장목 바다를 지키던 장수들이 모이던 건물이에요. 이순신 장군도 이곳에서 작전을 의논했다고 전해요.',
    lat: 34.989722, lng: 128.673889, icon: '🏛️',
    source: '국가유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectRegionList.do?s_ctcd=38&ccbaKdcd=&ccbaAsno=&ccbaCtcd=&ccbaCpno=&ccbaLcto=26&culPageNo=2&header=region&pageNo=1_3_1_1&returnUrl=%2Fheri%2Fcul%2FculSelectRegionList.do&searchCondition=&searchCondition2=&region=2&s_kdcdArr=00&province=38&city=26',
  },
  {
    id: 'h19', name: '학동 동백나무 숲', contentType: 'heritage',
    description: '이른 봄에 빨간 꽃이 피는 동백나무 숲이에요. 깃털 색이 고운 여름 새 팔색조가 찾아와 알을 낳아요. 조용히 지켜 주세요.',
    lat: 34.786389, lng: 128.632222, icon: '🌺',
    source: '국가유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectRegionList.do?s_ctcd=38&ccbaKdcd=&ccbaAsno=&ccbaCtcd=&ccbaCpno=&ccbaLcto=26&culPageNo=2&header=region&pageNo=1_3_1_1&returnUrl=%2Fheri%2Fcul%2FculSelectRegionList.do&searchCondition=&searchCondition2=&region=2&s_kdcdArr=00&province=38&city=26',
  },
  {
    id: 'h20', name: '거제 학동 진석중 가옥', contentType: 'heritage',
    description: '1947년에 지은 큰 한옥이에요. 안채, 별채, 창고가 마당을 둘러싸고 있어요. 그때 바닷가 부잣집의 모습을 알 수 있어요.',
    lat: 34.787778, lng: 128.636944, icon: '🏠',
    source: '국가유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectRegionList.do?s_ctcd=38&ccbaKdcd=&ccbaAsno=&ccbaCtcd=&ccbaCpno=&ccbaLcto=26&culPageNo=2&header=region&pageNo=1_3_1_1&returnUrl=%2Fheri%2Fcul%2FculSelectRegionList.do&searchCondition=&searchCondition2=&region=2&s_kdcdArr=00&province=38&city=26',
  },
  {
    id: 'h21', name: '거제 고현성', contentType: 'heritage',
    description: '조선 시대에 마을 사람들을 지키려고 돌로 쌓은 성이에요. 거제를 다스리던 관청이 성 안에 있었어요. 지금은 거제시청 옆에 일부가 남아 있어요.',
    lat: 34.882500, lng: 128.621389, icon: '🏯',
    source: '국가유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectRegionList.do?s_ctcd=38&ccbaKdcd=&ccbaAsno=&ccbaCtcd=&ccbaCpno=&ccbaLcto=26&culPageNo=2&header=region&pageNo=1_3_1_1&returnUrl=%2Fheri%2Fcul%2FculSelectRegionList.do&searchCondition=&searchCondition2=&region=2&s_kdcdArr=00&province=38&city=26',
  },
  {
    id: 'h22', name: '거제 다대산성', contentType: 'heritage',
    description: '남쪽 바다가 보이는 산에 돌로 쌓은 성이에요. 신라 사람들이 성을 쌓던 방법으로 만들었어요.',
    lat: 34.746667, lng: 128.638056, icon: '🏯',
    source: '국가유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectRegionList.do?s_ctcd=38&ccbaKdcd=&ccbaAsno=&ccbaCtcd=&ccbaCpno=&ccbaLcto=26&culPageNo=2&header=region&pageNo=1_3_1_1&returnUrl=%2Fheri%2Fcul%2FculSelectRegionList.do&searchCondition=&searchCondition2=&region=2&s_kdcdArr=00&province=38&city=26',
  },
  {
    id: 'h23', name: '거제 옥포성', contentType: 'heritage',
    description: '옥포 바다를 지키던 수군이 머물던 성이에요. 조선 시대에 일본 해적을 막으려고 돌로 쌓았어요.',
    lat: 34.896111, lng: 128.694722, icon: '🏯',
    source: '국가유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectRegionList.do?s_ctcd=38&ccbaKdcd=&ccbaAsno=&ccbaCtcd=&ccbaCpno=&ccbaLcto=26&culPageNo=2&header=region&pageNo=1_3_1_1&returnUrl=%2Fheri%2Fcul%2FculSelectRegionList.do&searchCondition=&searchCondition2=&region=2&s_kdcdArr=00&province=38&city=26',
  },
  {
    id: 'h24', name: '거제 지세포리 창고', contentType: 'heritage',
    description: '백성들이 세금으로 낸 곡식을 모아 두던 창고예요. 곡식은 이곳에서 배에 실어 옮겼어요.',
    lat: 34.829444, lng: 128.711944, icon: '📜',
    source: '국가유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectRegionList.do?s_ctcd=38&ccbaKdcd=&ccbaAsno=&ccbaCtcd=&ccbaCpno=&ccbaLcto=26&culPageNo=2&header=region&pageNo=1_3_1_1&returnUrl=%2Fheri%2Fcul%2FculSelectRegionList.do&searchCondition=&searchCondition2=&region=2&s_kdcdArr=00&province=38&city=26',
  },
  {
    id: 'h25', name: '거제 와현 봉수대', contentType: 'heritage',
    description: '와현마을 가까운 산 위에 있는 봉수대예요. 불과 연기로 바다의 소식을 알렸어요. 둘레에 쌓은 돌담이 잘 남아 있어요.',
    lat: 34.811667, lng: 128.713333, icon: '🔥',
    source: '국가유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectRegionList.do?s_ctcd=38&ccbaKdcd=&ccbaAsno=&ccbaCtcd=&ccbaCpno=&ccbaLcto=26&culPageNo=2&header=region&pageNo=1_3_1_1&returnUrl=%2Fheri%2Fcul%2FculSelectRegionList.do&searchCondition=&searchCondition2=&region=2&s_kdcdArr=00&province=38&city=26',
  },
  {
    id: 'h26', name: '거제 지세포 봉수대', contentType: 'heritage',
    description: '지세포 바다가 보이는 산꼭대기에 있는 봉수대예요. 위험한 일이 생기면 불과 연기로 알렸어요.',
    lat: 34.825278, lng: 128.718889, icon: '🔥',
    source: '국가유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectRegionList.do?s_ctcd=38&ccbaKdcd=&ccbaAsno=&ccbaCtcd=&ccbaCpno=&ccbaLcto=26&culPageNo=2&header=region&pageNo=1_3_1_1&returnUrl=%2Fheri%2Fcul%2FculSelectRegionList.do&searchCondition=&searchCondition2=&region=2&s_kdcdArr=00&province=38&city=26',
  },
  {
    id: 'h27', name: '거제 가배량진성', contentType: 'heritage',
    description: '1490년에 바다를 지키려고 쌓은 성이에요. 한산도와 거제 사이의 길목에 있어서 아주 중요했어요. 수군을 이끄는 본부로도 쓰였어요.',
    lat: 34.793333, lng: 128.566667, icon: '🏯',
    source: '국가유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectRegionList.do?s_ctcd=38&ccbaKdcd=&ccbaAsno=&ccbaCtcd=&ccbaCpno=&ccbaLcto=26&culPageNo=2&header=region&pageNo=1_3_1_1&returnUrl=%2Fheri%2Fcul%2FculSelectRegionList.do&searchCondition=&searchCondition2=&region=2&s_kdcdArr=00&province=38&city=26',
  },
  {
    id: 'h28', name: '거제 구영등성', contentType: 'heritage',
    description: '거제도의 북쪽 끝에서 바다를 지키던 성이에요. 1490년에 쌓았어요. 지금은 성벽의 아랫부분이 남아 있어요.',
    lat: 35.011667, lng: 128.653333, icon: '🏯',
    source: '국가유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectRegionList.do?s_ctcd=38&ccbaKdcd=&ccbaAsno=&ccbaCtcd=&ccbaCpno=&ccbaLcto=26&culPageNo=2&header=region&pageNo=1_3_1_1&returnUrl=%2Fheri%2Fcul%2FculSelectRegionList.do&searchCondition=&searchCondition2=&region=2&s_kdcdArr=00&province=38&city=26',
  },
  {
    id: 'h29', name: '거제 구소등성', contentType: 'heritage',
    description: '거제면에 남아 있는 옛 성터예요. 가까이에 있던 관청과 마을을 지켰어요.',
    lat: 34.862222, lng: 128.583333, icon: '🏯',
    source: '국가유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectRegionList.do?s_ctcd=38&ccbaKdcd=&ccbaAsno=&ccbaCtcd=&ccbaCpno=&ccbaLcto=26&culPageNo=2&header=region&pageNo=1_3_1_1&returnUrl=%2Fheri%2Fcul%2FculSelectRegionList.do&searchCondition=&searchCondition2=&region=2&s_kdcdArr=00&province=38&city=26',
  },
  {
    id: 'h30', name: '거제 장문포 왜성', contentType: 'heritage',
    description: '임진왜란 때 일본군이 쌓은 성이에요. “왜성”은 일본군이 쌓은 성이라는 뜻이에요. 아픈 역사를 잊지 않으려고 보호하고 있어요.',
    lat: 34.996111, lng: 128.666667, icon: '🏯',
    source: '국가유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectRegionList.do?s_ctcd=38&ccbaKdcd=&ccbaAsno=&ccbaCtcd=&ccbaCpno=&ccbaLcto=26&culPageNo=2&header=region&pageNo=1_3_1_1&returnUrl=%2Fheri%2Fcul%2FculSelectRegionList.do&searchCondition=&searchCondition2=&region=2&s_kdcdArr=00&province=38&city=26',
  },
  {
    id: 'h31', name: '거제 영등진 객사', contentType: 'heritage',
    description: '나랏일을 하러 온 관리들이 묵던 건물이에요. 조선 시대에 나무로 지었어요.',
    lat: 34.866667, lng: 128.508333, icon: '🏛️',
    source: '국가유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectRegionList.do?s_ctcd=38&ccbaKdcd=&ccbaAsno=&ccbaCtcd=&ccbaCpno=&ccbaLcto=26&culPageNo=2&header=region&pageNo=1_3_1_1&returnUrl=%2Fheri%2Fcul%2FculSelectRegionList.do&searchCondition=&searchCondition2=&region=2&s_kdcdArr=00&province=38&city=26',
  },
  {
    id: 'h32', name: '세진암 목조여래삼존불', contentType: 'heritage',
    description: '세진암이라는 절에 있는 부처님 세 분의 조각이에요. 1703년에 향나무를 깎아 만들었어요. 머리, 몸, 팔을 따로 만들어 맞추었어요.',
    lat: 34.855278, lng: 128.596667, icon: '🙏',
    source: '국가유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectRegionList.do?s_ctcd=38&ccbaKdcd=&ccbaAsno=&ccbaCtcd=&ccbaCpno=&ccbaLcto=26&culPageNo=2&header=region&pageNo=1_3_1_1&returnUrl=%2Fheri%2Fcul%2FculSelectRegionList.do&searchCondition=&searchCondition2=&region=2&s_kdcdArr=00&province=38&city=26',
  },
  {
    id: 'h33', name: '외포리 석조약사여래좌상', contentType: 'heritage',
    description: '돌에 새긴 부처님이에요. 약사여래는 아픈 사람을 낫게 해 준다고 믿던 부처님이에요. 사람들은 건강하게 해 달라고 빌었어요.',
    lat: 34.831111, lng: 128.711111, icon: '🙏',
    source: '국가유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectRegionList.do?s_ctcd=38&ccbaKdcd=&ccbaAsno=&ccbaCtcd=&ccbaCpno=&ccbaLcto=26&culPageNo=2&header=region&pageNo=1_3_1_1&returnUrl=%2Fheri%2Fcul%2FculSelectRegionList.do&searchCondition=&searchCondition2=&region=2&s_kdcdArr=00&province=38&city=26',
  },
  {
    id: 'h34', name: '오량리 석조여래좌상', contentType: 'heritage',
    description: '1950년쯤 오량리 산에서 찾은 큰 돌부처예요. 고려 시대에 만든 것으로 짐작해요. 연꽃무늬 받침 위에 앉아 있어요.',
    lat: 34.902222, lng: 128.513333, icon: '🙏',
    source: '국가유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectRegionList.do?s_ctcd=38&ccbaKdcd=&ccbaAsno=&ccbaCtcd=&ccbaCpno=&ccbaLcto=26&culPageNo=2&header=region&pageNo=1_3_1_1&returnUrl=%2Fheri%2Fcul%2FculSelectRegionList.do&searchCondition=&searchCondition2=&region=2&s_kdcdArr=00&province=38&city=26',
  },
  {
    id: 'h35', name: '거제 외간리 동백나무', contentType: 'heritage',
    description: '동백나무 두 그루가 마주 보고 서 있어요. 마을 사람들은 “부부나무”라고 불러요. 나이는 200살쯤이에요.',
    lat: 34.865556, lng: 128.578889, icon: '🌳',
    source: '국가유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectRegionList.do?s_ctcd=38&ccbaKdcd=&ccbaAsno=&ccbaCtcd=&ccbaCpno=&ccbaLcto=26&culPageNo=2&header=region&pageNo=1_3_1_1&returnUrl=%2Fheri%2Fcul%2FculSelectRegionList.do&searchCondition=&searchCondition2=&region=2&s_kdcdArr=00&province=38&city=26',
  },
  {
    id: 'h36', name: '거제 아주동 고분군', contentType: 'heritage',
    description: '아주 오래된 무덤이 모여 있는 곳이에요. 청동기 시대의 고인돌과 신라 시대의 무덤이 함께 있어요. 옛날 그릇과 돌 도구도 나왔어요.',
    lat: 34.881111, lng: 128.685556, icon: '⚱️',
    source: '국가유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectRegionList.do?s_ctcd=38&ccbaKdcd=&ccbaAsno=&ccbaCtcd=&ccbaCpno=&ccbaLcto=26&culPageNo=2&header=region&pageNo=1_3_1_1&returnUrl=%2Fheri%2Fcul%2FculSelectRegionList.do&searchCondition=&searchCondition2=&region=2&s_kdcdArr=00&province=38&city=26',
  },
  {
    id: 'h37', name: '거제 지세포리 지석묘', contentType: 'heritage',
    description: '청동기 시대의 무덤인 고인돌이에요. 바닷가 들판에 두 개가 있어요. 큰 돌은 길이가 3m나 돼요.',
    lat: 34.828889, lng: 128.712222, icon: '🪨',
    source: '국가유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectRegionList.do?s_ctcd=38&ccbaKdcd=&ccbaAsno=&ccbaCtcd=&ccbaCpno=&ccbaLcto=26&culPageNo=2&header=region&pageNo=1_3_1_1&returnUrl=%2Fheri%2Fcul%2FculSelectRegionList.do&searchCondition=&searchCondition2=&region=2&s_kdcdArr=00&province=38&city=26',
  },
  {
    id: 'h38', name: '거제 학산리 지석묘', contentType: 'heritage',
    description: '학산마을 밭에 있는 고인돌이에요. 모두 네 개가 있어요. 청동기 시대에 힘 있는 사람의 무덤이었을 거예요.',
    lat: 34.846667, lng: 128.483333, icon: '🪨',
    source: '국가유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectRegionList.do?s_ctcd=38&ccbaKdcd=&ccbaAsno=&ccbaCtcd=&ccbaCpno=&ccbaLcto=26&culPageNo=2&header=region&pageNo=1_3_1_1&returnUrl=%2Fheri%2Fcul%2FculSelectRegionList.do&searchCondition=&searchCondition2=&region=2&s_kdcdArr=00&province=38&city=26',
  },
  {
    id: 'h39', name: '거제 하청 북사지', contentType: 'heritage',
    description: '고려 시대에 “북사”라는 절이 있던 자리예요. 지금은 건물은 없고 기둥을 받치던 돌과 계단이 남아 있어요.',
    lat: 34.945556, lng: 128.638889, icon: '🏛️',
    source: '국가유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectRegionList.do?s_ctcd=38&ccbaKdcd=&ccbaAsno=&ccbaCtcd=&ccbaCpno=&ccbaLcto=26&culPageNo=2&header=region&pageNo=1_3_1_1&returnUrl=%2Fheri%2Fcul%2FculSelectRegionList.do&searchCondition=&searchCondition2=&region=2&s_kdcdArr=00&province=38&city=26',
  },
  {
    id: 'h40', name: '거제 외도 공룡발자국', contentType: 'heritage',
    description: '외도 바닷가 바위에 남은 공룡 발자국이에요. 아주 먼 옛날 이곳에 공룡이 많이 살았다는 것을 알려 줘요.',
    lat: 34.812222, lng: 128.745556, icon: '🦕',
    source: '국가유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectRegionList.do?s_ctcd=38&ccbaKdcd=&ccbaAsno=&ccbaCtcd=&ccbaCpno=&ccbaLcto=26&culPageNo=2&header=region&pageNo=1_3_1_1&returnUrl=%2Fheri%2Fcul%2FculSelectRegionList.do&searchCondition=&searchCondition2=&region=2&s_kdcdArr=00&province=38&city=26',
  },
  {
    id: 'h41', name: '명진리 느티나무', contentType: 'heritage',
    description: '600살쯤 된 커다란 느티나무예요. 가지가 넓게 퍼져 초록색 우산 같아요. 마을 사람들은 이 나무가 마을을 지켜 준다고 믿었어요.',
    lat: 34.842222, lng: 128.601111, icon: '🌳',
    source: '국가유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectRegionList.do?s_ctcd=38&ccbaKdcd=&ccbaAsno=&ccbaCtcd=&ccbaCpno=&ccbaLcto=26&culPageNo=2&header=region&pageNo=1_3_1_1&returnUrl=%2Fheri%2Fcul%2FculSelectRegionList.do&searchCondition=&searchCondition2=&region=2&s_kdcdArr=00&province=38&city=26',
  },
  {
    id: 'h42', name: '윤돌섬 상록수림', contentType: 'heritage',
    description: '구조라 앞바다의 작은 섬 윤돌섬에 있는 숲이에요. 동백나무처럼 일 년 내내 잎이 푸른 나무가 가득해요. 사람은 살지 않아요.',
    lat: 34.808889, lng: 128.701111, icon: '🌿',
    source: '국가유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectRegionList.do?s_ctcd=38&ccbaKdcd=&ccbaAsno=&ccbaCtcd=&ccbaCpno=&ccbaLcto=26&culPageNo=2&header=region&pageNo=1_3_1_1&returnUrl=%2Fheri%2Fcul%2FculSelectRegionList.do&searchCondition=&searchCondition2=&region=2&s_kdcdArr=00&province=38&city=26',
  },
  {
    id: 'h43', name: '한내리 모감주나무군', contentType: 'heritage',
    description: '여름에 노란 꽃이 피는 모감주나무 숲이에요. 까맣고 단단한 열매로 스님들이 염주를 만들었어요. 바닷가에서 큰 파도도 막아 줘요.',
    lat: 34.931111, lng: 128.625556, icon: '🌳',
    source: '국가유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectRegionList.do?s_ctcd=38&ccbaKdcd=&ccbaAsno=&ccbaCtcd=&ccbaCpno=&ccbaLcto=26&culPageNo=2&header=region&pageNo=1_3_1_1&returnUrl=%2Fheri%2Fcul%2FculSelectRegionList.do&searchCondition=&searchCondition2=&region=2&s_kdcdArr=00&province=38&city=26',
  },
  {
    id: 'h44', name: '거제 연안 아비 도래지', contentType: 'heritage',
    description: '겨울에 “아비”라는 새가 찾아오는 바다예요. 추운 북쪽에서 날아와 겨울을 지내고 돌아가요. 조용히 지켜봐 주세요.',
    lat: 34.811111, lng: 128.711111, icon: '🐦',
    source: '국가유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectRegionList.do?s_ctcd=38&ccbaKdcd=&ccbaAsno=&ccbaCtcd=&ccbaCpno=&ccbaLcto=26&culPageNo=2&header=region&pageNo=1_3_1_1&returnUrl=%2Fheri%2Fcul%2FculSelectRegionList.do&searchCondition=&searchCondition2=&region=2&s_kdcdArr=00&province=38&city=26',
  },
  {
    id: 'h45', name: '거제 장흥사 탱화', contentType: 'heritage',
    description: '1822년에 그린 불교 그림이에요. 가운데에 지장보살이 있고 둘레에 여러 사람이 서 있어요. 빨강, 초록, 파랑을 많이 썼어요.',
    lat: 34.965556, lng: 128.682222, icon: '🎨',
    source: '국가유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectRegionList.do?s_ctcd=38&ccbaKdcd=&ccbaAsno=&ccbaCtcd=&ccbaCpno=&ccbaLcto=26&culPageNo=2&header=region&pageNo=1_3_1_1&returnUrl=%2Fheri%2Fcul%2FculSelectRegionList.do&searchCondition=&searchCondition2=&region=2&s_kdcdArr=00&province=38&city=26',
  },
  {
    id: 'h46', name: '법집별행록절요병입사기', contentType: 'heritage',
    description: '옛날 스님들이 공부하던 책이에요. 1588년에 나무판에 글자를 새겨 찍었어요. 책을 읽은 사람들이 적어 둔 글도 남아 있어요.',
    lat: 34.868889, lng: 128.628889, icon: '📚',
    source: '국가유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectRegionList.do?s_ctcd=38&ccbaKdcd=&ccbaAsno=&ccbaCtcd=&ccbaCpno=&ccbaLcto=26&culPageNo=2&header=region&pageNo=1_3_1_1&returnUrl=%2Fheri%2Fcul%2FculSelectRegionList.do&searchCondition=&searchCondition2=&region=2&s_kdcdArr=00&province=38&city=26',
  },
  {
    id: 'h47', name: '지장보살본원경', contentType: 'heritage',
    description: '부모님의 은혜를 생각하고 착하게 살라는 가르침이 담긴 불교 책이에요. 나무판에 글자를 새겨 찍었어요.',
    lat: 34.868889, lng: 128.628889, icon: '📚',
    source: '국가유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectRegionList.do?s_ctcd=38&ccbaKdcd=&ccbaAsno=&ccbaCtcd=&ccbaCpno=&ccbaLcto=26&culPageNo=2&header=region&pageNo=1_3_1_1&returnUrl=%2Fheri%2Fcul%2FculSelectRegionList.do&searchCondition=&searchCondition2=&region=2&s_kdcdArr=00&province=38&city=26',
  },
  {
    id: 'h48', name: '하동 법성선원', contentType: 'heritage',
    description: '하동에 있는 조용한 절이에요. 스님들이 마음을 닦으며 공부하는 곳이에요.',
    lat: 34.795556, lng: 128.602222, icon: '🏛️',
    source: '국가유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectRegionList.do?s_ctcd=38&ccbaKdcd=&ccbaAsno=&ccbaCtcd=&ccbaCpno=&ccbaLcto=26&culPageNo=2&header=region&pageNo=1_3_1_1&returnUrl=%2Fheri%2Fcul%2FculSelectRegionList.do&searchCondition=&searchCondition2=&region=2&s_kdcdArr=00&province=38&city=26',
  },
  {
    id: 'h49', name: '거제 신선대', contentType: 'heritage',
    description: '바닷가에 있는 넓고 큰 바위예요. 신선이 내려와 놀았다는 이야기가 전해요. 바위가 계단처럼 층층이 쌓여 있어요.',
    lat: 34.725556, lng: 128.658889, icon: '🏞️',
    source: '국가유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectRegionList.do?s_ctcd=38&ccbaKdcd=&ccbaAsno=&ccbaCtcd=&ccbaCpno=&ccbaLcto=26&culPageNo=2&header=region&pageNo=1_3_1_1&returnUrl=%2Fheri%2Fcul%2FculSelectRegionList.do&searchCondition=&searchCondition2=&region=2&s_kdcdArr=00&province=38&city=26',
  },
  {
    id: 'h50', name: '거제 바람의 언덕', contentType: 'heritage',
    description: '바닷바람이 시원하게 부는 풀밭 언덕이에요. 큰 풍차가 있어요. 언덕에서 파란 바다가 넓게 보여요.',
    lat: 34.728889, lng: 128.661111, icon: '🏞️',
    source: '국가유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectRegionList.do?s_ctcd=38&ccbaKdcd=&ccbaAsno=&ccbaCtcd=&ccbaCpno=&ccbaLcto=26&culPageNo=2&header=region&pageNo=1_3_1_1&returnUrl=%2Fheri%2Fcul%2FculSelectRegionList.do&searchCondition=&searchCondition2=&region=2&s_kdcdArr=00&province=38&city=26',
  },
  {
    id: 'h51', name: '거제 장승포등대', contentType: 'heritage',
    description: '장승포항에 드나드는 배에 길을 알려 주는 하얀 등대예요. 밤이 되면 불빛을 비춰요.',
    lat: 34.871111, lng: 128.735556, icon: '🗼',
    source: '국가유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectRegionList.do?s_ctcd=38&ccbaKdcd=&ccbaAsno=&ccbaCtcd=&ccbaCpno=&ccbaLcto=26&culPageNo=2&header=region&pageNo=1_3_1_1&returnUrl=%2Fheri%2Fcul%2FculSelectRegionList.do&searchCondition=&searchCondition2=&region=2&s_kdcdArr=00&province=38&city=26',
  },
  {
    id: 'h52', name: '청곡리 고분군', contentType: 'heritage',
    description: '청곡리 산자락에 있는 옛 무덤들이에요. 무덤에서 나온 물건으로 옛사람들의 생활을 알 수 있어요.',
    lat: 34.916667, lng: 128.533333, icon: '⚱️',
    source: '국가유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectRegionList.do?s_ctcd=38&ccbaKdcd=&ccbaAsno=&ccbaCtcd=&ccbaCpno=&ccbaLcto=26&culPageNo=2&header=region&pageNo=1_3_1_1&returnUrl=%2Fheri%2Fcul%2FculSelectRegionList.do&searchCondition=&searchCondition2=&region=2&s_kdcdArr=00&province=38&city=26',
  },
  {
    id: 'h53', name: '방하리 고분군', contentType: 'heritage',
    description: '1,400년도 더 된 옛 무덤이 모여 있는 곳이에요. 거제에서 힘이 셌던 사람들의 무덤이에요. 지금도 땅을 파며 연구하고 있어요.',
    lat: 34.858889, lng: 128.491111, icon: '⚱️',
    source: '국가유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectRegionList.do?s_ctcd=38&ccbaKdcd=&ccbaAsno=&ccbaCtcd=&ccbaCpno=&ccbaLcto=26&culPageNo=2&header=region&pageNo=1_3_1_1&returnUrl=%2Fheri%2Fcul%2FculSelectRegionList.do&searchCondition=&searchCondition2=&region=2&s_kdcdArr=00&province=38&city=26',
  },
  {
    id: 'h54', name: '거제 지세포진성', contentType: 'heritage',
    description: '지세포 바다를 지키던 수군의 성이에요. 조선 시대에 약 2만 5천 명이 힘을 모아 쌓았어요. 동쪽 성벽이 잘 남아 있어요.',
    lat: 34.832222, lng: 128.718889, icon: '🏯',
    source: '국가유산포털',
    grade: 'all',
    referenceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectRegionList.do?s_ctcd=38&ccbaKdcd=&ccbaAsno=&ccbaCtcd=&ccbaCpno=&ccbaLcto=26&culPageNo=2&header=region&pageNo=1_3_1_1&returnUrl=%2Fheri%2Fcul%2FculSelectRegionList.do&searchCondition=&searchCondition2=&region=2&s_kdcdArr=00&province=38&city=26',
  },
  ...gyeongnamContent('heritage'),
];

// ===== 옛날과 오늘날 =====
export const pastPresent: MapContent[] = [
  {
    id: 'pp1', name: '거제포로수용소', contentType: 'pastpresent',
    description: '한국전쟁(1950~1953) 때 잡힌 군인(포로)들이 지내던 곳이에요. 가장 많을 때는 약 17만 명이 있었어요. 지금은 건물 일부만 남고 공원이 되었어요.',
    lat: 34.8764, lng: 128.6254, icon: '📷',
    oldImageCaption: '1951년 거제도 포로수용소',
    grade: 'all',
    referenceUrl: 'https://www.pow.or.kr',
  },
  {
    id: 'pp2', name: '옥포조선소', contentType: 'pastpresent',
    description: '옥포는 원래 작은 바닷가 마을이었어요. 1973년부터 조선소를 짓기 시작해 1981년에 완성했어요. 지금은 큰 배를 만드는 도시가 되었어요.',
    lat: 34.9100, lng: 128.7200, icon: '📷',
    oldImageCaption: '1970년대 옥포 어촌 마을',
    grade: 'all',
    referenceUrl: 'https://tour.geoje.go.kr',
  },
  {
    id: 'pp3', name: '거제대교', contentType: 'pastpresent',
    description: '거제와 통영을 이은 첫 번째 다리예요. 1971년에 놓였어요. 그전에는 배를 타야만 건널 수 있었어요. 1999년에는 바로 옆에 신거제대교도 놓였어요.',
    lat: 34.8400, lng: 128.4800, icon: '📷',
    oldImageCaption: '1971년 거제대교 개통식',
    grade: 'all',
    referenceUrl: 'https://tour.geoje.go.kr',
  },
  {
    id: 'pp4', name: '고현 시가지', contentType: 'pastpresent',
    description: '거제시청이 있는 거제의 중심지예요. 옛날에는 작은 마을이었어요. 조선소가 생긴 뒤 사람이 많이 모여 큰 시내가 되었어요.',
    lat: 34.8854, lng: 128.6240, icon: '📷',
    oldImageCaption: '1980년대 고현 시가지',
    grade: 'all',
    referenceUrl: 'https://www.geoje.go.kr',
  },
  {
    id: 'pp5', name: '장승포항', contentType: 'pastpresent',
    description: '옛날에 부산에서 배를 타고 오면 내리던 항구예요. 지금은 외도로 가는 배가 떠나요.',
    lat: 34.8678, lng: 128.7296, icon: '📷',
    oldImageCaption: '1950년대 장승포항',
    grade: 'all',
    referenceUrl: 'https://tour.geoje.go.kr',
  },
  ...gyeongnamContent('pastpresent'),
];

// ===== 자연 =====
export const natureContent: MapContent[] = [
  {
    id: 'nat1', name: '계룡산(566m)', contentType: 'nature',
    description: '거제도 가운데에 있는 높이 566m의 산이에요. 산 모양이 닭의 볏과 용을 닮아 “계룡산”이라고 불러요.',
    lat: 34.8710, lng: 128.6076, icon: '⛰️',
    grade: 'all',
    referenceUrl: 'https://tour.geoje.go.kr',
  },
  {
    id: 'nat2', name: '노자산(565m)', contentType: 'nature',
    description: '거제도 남쪽에 있는 높이 565m의 산이에요. 꼭대기에서 남쪽 바다와 섬들이 보여요.',
    lat: 34.7845, lng: 128.6162, icon: '⛰️',
    grade: 'all',
    referenceUrl: 'https://tour.geoje.go.kr',
  },
  {
    id: 'nat3', name: '대금산(437m)', contentType: 'nature',
    description: '거제도 북쪽에 있는 높이 437m의 산이에요. 산에서 금이 많이 났다고 해서 “대금산”이라고 불러요.',
    lat: 34.7600, lng: 128.6200, icon: '⛰️',
    grade: 'all',
    referenceUrl: 'https://tour.geoje.go.kr',
  },
  {
    id: 'nat4', name: '거제 해안 습지', contentType: 'nature',
    description: '바닷물과 땅이 만나는 축축한 땅이에요. 조개와 게가 살고, 먹이를 찾아 새들이 날아와요.',
    lat: 34.9200, lng: 128.6000, icon: '🦀',
    grade: 'all',
    referenceUrl: 'https://tour.geoje.go.kr',
  },
  {
    id: 'nat5', name: '동백나무 군락지', contentType: 'nature',
    description: '겨울부터 봄까지 빨간 동백꽃이 피는 숲이에요. 동백나무는 따뜻한 남쪽 바닷가를 좋아해요. 지심도가 유명해요.',
    lat: 34.8050, lng: 128.7300, icon: '🌺',
    grade: 'all',
    referenceUrl: 'https://tour.geoje.go.kr',
  },
  {
    id: 'nat6', name: '칠천도 갯벌', contentType: 'nature',
    description: '바닷물이 빠지면 나타나는 넓은 진흙 땅이에요. 갯벌에는 조개와 게 같은 생물이 많이 살아요.',
    lat: 34.9885, lng: 128.6358, icon: '🐚',
    grade: 'all',
    referenceUrl: 'https://tour.geoje.go.kr',
  },
  {
    id: 'nat7', name: '공곶이 수선화 군락', contentType: 'nature',
    description: '봄에 노란 수선화가 가득 피는 곳이에요. 동백꽃도 함께 볼 수 있어요.',
    lat: 34.7680, lng: 128.7050, icon: '🌼',
    grade: 'all',
    referenceUrl: 'https://tour.geoje.go.kr',
  },
  {
    id: 'nat8', name: '구조라 해양생태', contentType: 'nature',
    description: '구조라 앞바다는 물이 맑고 여러 바다 생물이 살아요. 물속 생물을 살펴볼 수 있어요.',
    lat: 34.8070, lng: 128.6929, icon: '🐠',
    grade: 'all',
    referenceUrl: 'https://tour.geoje.go.kr',
  },
  ...gyeongnamContent('nature'),
];

// ===== 인물 (4학년: 18개 시·군, 3학년: 거제) =====
export const people: MapContent[] = gyeongnamContent('person');

// 출처 목록
export const sources = [
  { name: '거제시 공식 홈페이지', url: 'https://www.geoje.go.kr' },
  { name: '거제시 어린이 홈페이지', url: 'https://www.geoje.go.kr/kids' },
  { name: '문화재청 국가문화유산포털', url: 'https://www.heritage.go.kr' },
  { name: '거제문화원', url: 'https://www.geojemunhwa.or.kr' },
  { name: '경상남도 공식 홈페이지', url: 'https://www.gyeongnam.go.kr' },
  { name: '한국관광공사', url: 'https://korean.visitkorea.or.kr' },
  { name: '한국민족문화대백과사전', url: 'https://encykorea.aks.ac.kr' },
  { name: '한국향토문화전자대전', url: 'https://www.grandculture.net' },
  { name: '거제시 관광포털', url: 'https://tour.geoje.go.kr' },
];

// 전체 콘텐츠 가져오기
export function getContentByCategory(contentType: ContentCategory, grade?: 3 | 4): MapContent[] {
  let items: MapContent[] = [];
  switch (contentType) {
    case 'story': items = stories; break;
    case 'placename': items = placenames; break;
    case 'heritage': items = heritages; break;
    case 'person': items = people; break;
    case 'pastpresent': items = pastPresent; break;
    case 'nature': items = natureContent; break;
    default: return [];
  }
  if (grade) {
    return items.filter(i => i.grade === grade || i.grade === 'all');
  }
  return items;
}
