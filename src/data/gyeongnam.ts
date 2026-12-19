// 경상남도 18개 시군 데이터
// Lazy-loaded to reduce initial bundle size (~1.3MB)
let detailedBoundariesCache: Record<string, [number, number][][]> | null = null;
let boundariesLoading: Promise<void> | null = null;

export async function loadDetailedBoundaries(): Promise<void> {
  if (detailedBoundariesCache) return;
  if (boundariesLoading) return boundariesLoading;
  boundariesLoading = import('./gyeongnamBoundaries').then(mod => {
    detailedBoundariesCache = mod.detailedBoundaries;
  });
  return boundariesLoading;
}

import { supabase } from '@/integrations/supabase/client';
import { adminApi } from '@/lib/adminApi';
import { getAppImageUrl } from "@/lib/imageUrl";
import { CITY_STATS, PROVINCE_STATS, STATS_UPDATED_AT } from './gyeongnamStats';
import { CITY_SYMBOLS, SYMBOLS_UPDATED_AT } from './citySymbols';

export interface GyeongnamCity {
  id: string;
  name: string;
  nameHanja: string;
  population: number;
  area: number;
  mascot: string;
  mascotEmoji: string;
  mascotImageUrl?: string;
  logoUrl?: string;
  officialSite: string;
  nameOrigin: string;
  lat: number;
  lng: number;
  highlights: string[];
  boundary?: [number, number][] | [number, number][][];
  details?: {
    nature?: string;
    industry?: string;
    culture?: string;
  };
}

// In-memory cache for cloud edits
let cloudEditsCache: Record<string, Partial<GyeongnamCity>> = {};
let cloudEditsLoaded = false;

export const GYEONGNAM_UPDATED_EVENT = 'geoje-gyeongnam-updated';

// Load edits from Supabase
export async function loadGyeongnamEditsFromCloud(): Promise<void> {
  try {
    const { data, error } = await supabase
      .from('gyeongnam_edits')
      .select('*');
    if (error) throw error;
    if (data) {
      const edits: Record<string, Partial<GyeongnamCity>> = {};
      data.forEach((row: any) => {
        const edit: Partial<GyeongnamCity> = {};
        // 로고·마스코트도 갱신하기 전에 저장된 값은 옛 자료이므로 쓰지 않는다.
        const symbolsAreCurrent = !!row.updated_at && Date.parse(row.updated_at) >= Date.parse(SYMBOLS_UPDATED_AT);
        if (symbolsAreCurrent && row.logo_url) edit.logoUrl = getAppImageUrl(row.logo_url);
        if (symbolsAreCurrent && row.mascot_image_url) edit.mascotImageUrl = getAppImageUrl(row.mascot_image_url);
        if (row.name) edit.name = row.name;
        if (row.name_hanja) edit.nameHanja = row.name_hanja;
        // 통계를 갱신하기 전에 저장된 인구·면적은 옛 수치이므로 쓰지 않는다. (이후에 저장한 값은 그대로 적용)
        const statsAreCurrent = !!row.updated_at && Date.parse(row.updated_at) >= Date.parse(STATS_UPDATED_AT);
        if (statsAreCurrent && row.population != null) edit.population = row.population;
        if (statsAreCurrent && row.area != null) edit.area = Number(row.area);
        if (symbolsAreCurrent && row.mascot) edit.mascot = row.mascot;
        if (row.mascot_emoji) edit.mascotEmoji = row.mascot_emoji;
        if (row.official_site) edit.officialSite = row.official_site;
        if (row.name_origin) edit.nameOrigin = row.name_origin;
        if (row.lat != null) edit.lat = Number(row.lat);
        if (row.lng != null) edit.lng = Number(row.lng);
        if (row.highlights) edit.highlights = row.highlights;
        edits[row.city_id] = edit;
      });
      cloudEditsCache = edits;
      cloudEditsLoaded = true;
    }
  } catch (e) {
    console.error('Failed to load gyeongnam edits from cloud:', e);
    // Fallback to localStorage
    try {
      const saved = localStorage.getItem('geoje-gyeongnam-edits');
      if (saved) {
        const parsed = JSON.parse(saved) as Record<string, Partial<GyeongnamCity>>;
        // 기기에 남은 값은 저장 시각을 알 수 없으므로 인구·면적과 로고·마스코트는 최신 자료를 쓴다.
        cloudEditsCache = Object.fromEntries(
          Object.entries(parsed).map(([id, { population: _p, area: _a, logoUrl: _l, mascot: _m, mascotImageUrl: _i, ...rest }]) => [id, rest]),
        );
      }
    } catch {}
    cloudEditsLoaded = true;
  }
}

// Save edit to Supabase (upsert)
export async function saveGyeongnamEdit(id: string, edit: Partial<GyeongnamCity>): Promise<void> {
  // Update local cache immediately
  cloudEditsCache[id] = { ...cloudEditsCache[id], ...edit };

  // Also save to localStorage as fallback
  localStorage.setItem('geoje-gyeongnam-edits', JSON.stringify(cloudEditsCache));

  try {
    const row: any = {
      city_id: id,
      logo_url: edit.logoUrl ?? cloudEditsCache[id]?.logoUrl ?? null,
      mascot_image_url: edit.mascotImageUrl ?? cloudEditsCache[id]?.mascotImageUrl ?? null,
      name: edit.name ?? cloudEditsCache[id]?.name ?? null,
      name_hanja: edit.nameHanja ?? cloudEditsCache[id]?.nameHanja ?? null,
      population: edit.population ?? cloudEditsCache[id]?.population ?? null,
      area: edit.area ?? cloudEditsCache[id]?.area ?? null,
      mascot: edit.mascot ?? cloudEditsCache[id]?.mascot ?? null,
      mascot_emoji: edit.mascotEmoji ?? cloudEditsCache[id]?.mascotEmoji ?? null,
      official_site: edit.officialSite ?? cloudEditsCache[id]?.officialSite ?? null,
      name_origin: edit.nameOrigin ?? cloudEditsCache[id]?.nameOrigin ?? null,
      lat: edit.lat ?? cloudEditsCache[id]?.lat ?? null,
      lng: edit.lng ?? cloudEditsCache[id]?.lng ?? null,
      highlights: edit.highlights ?? cloudEditsCache[id]?.highlights ?? null,
      updated_at: new Date().toISOString(),
    };

    await adminApi.upsert('gyeongnam_edits', row, 'city_id');
  } catch (e) {
    console.error('Failed to save gyeongnam edit to cloud:', e);
    throw e;
  }

  window.dispatchEvent(new Event(GYEONGNAM_UPDATED_EVENT));
}

const defaultGyeongnamCities: GyeongnamCity[] = [
  {
    id: 'gyeongnam', name: '경상남도', nameHanja: '慶尙南道',
    population: 3205787, area: 10540.29,
    mascot: '벼리', mascotEmoji: '🌟',
    officialSite: 'https://www.gyeongnam.go.kr',
    nameOrigin: '경상남도는 경상도의 남쪽 지역을 뜻해요. 경상도라는 이름은 경주(慶州)와 상주(尙州)의 첫 글자를 합친 것이랍니다. 신라의 수도 경주와 상주가 이 지역의 중심이었기 때문이에요. 경상남도는 남해 바다와 지리산, 낙동강이 어우러진 아름다운 곳으로, 가야 문명의 발상지이자 임진왜란 때 이순신 장군과 의병들이 활약한 역사가 깊은 땅이에요. 도청소재지는 창원시에 있답니다.',
    lat: 35.2354, lng: 128.6922,
    highlights: ['도청소재지: 창원시', '18개 시·군', '가야문명 발상지', '한려해상국립공원', '지리산국립공원'],
    boundary: [],
  },
  {
    id: 'changwon', name: '창원특례시', nameHanja: '昌原特例市',
    population: 1005300, area: 748.06,
    mascot: '피우미', mascotEmoji: '🌸',
    officialSite: 'https://www.changwon.go.kr',
    nameOrigin: '창원특례시는 \'번성하는 벌판\'이라는 뜻을 가진 이름처럼 경상남도청이 위치한 행정의 중심지예요. 마산, 창원, 진해 세 도시가 하나로 합쳐져 아주 큰 도시가 되었고, 기계 산업이 발달한 계획도시로 유명하며 매년 봄이면 진해 구역에서 아름다운 벚꽃이 가득 피는 군항제가 열려 많은 사람이 찾아온답니다.',
    lat: 35.2279, lng: 128.6811,
    highlights: ['진해 군항제(벚꽃)', '용지호수 공원', '창원 복합문화센터', '마산 어시장', '창원 가로수길'],
    boundary: [
      [35.32,128.48],[35.34,128.55],[35.35,128.62],[35.34,128.70],[35.33,128.76],
      [35.28,128.82],[35.22,128.85],[35.17,128.83],[35.12,128.78],[35.10,128.72],
      [35.09,128.65],[35.10,128.58],[35.13,128.52],[35.18,128.48],[35.24,128.46],
    ],
  },
  {
    id: 'jinju', name: '진주시', nameHanja: '晉州市',
    population: 341200, area: 712.95,
    mascot: '하모, 아요', mascotEmoji: '🏮',
    officialSite: 'https://www.jinju.go.kr',
    nameOrigin: '\'보배로운 마을\'이라는 의미를 담은 진주시는 서부 경남의 교육과 문화가 시작된 중심지예요. 임진왜란 당시 큰 승리를 거둔 진주대첩의 현장인 진주성이 잘 보존되어 있으며, 매년 가을이면 밤바다와 남강을 아름답게 수놓는 유등축제가 열려 환상적인 풍경을 자랑합니다.',
    lat: 35.1796, lng: 128.1076,
    highlights: ['진주성(사적)', '남강유등축제', '국립진주박물관', '진양호 전망대', '경상남도 수목원'],
    boundary: [
      [35.30,127.96],[35.32,128.04],[35.31,128.12],[35.30,128.20],
      [35.24,128.26],[35.18,128.28],[35.12,128.24],[35.08,128.18],
      [35.06,128.10],[35.08,128.02],[35.12,127.96],[35.20,127.93],
    ],
  },
  {
    id: 'tongyeong', name: '통영시', nameHanja: '統營市',
    population: 120400, area: 239.85,
    mascot: '동백이', mascotEmoji: '⛵',
    officialSite: 'https://www.tongyeong.go.kr',
    nameOrigin: '조선 시대 해군 본부였던 \'통제영\'이 설치되었던 곳이라 통영이라는 이름이 붙었는데, 바다와 섬이 무척 아름다워 \'동양의 나폴리\'라고도 불려요. 이순신 장군의 한산대첩이 일어난 역사적인 장소이며, 맛있는 굴과 충무김밥, 그리고 예쁜 그림이 가득한 동피랑 벽화마을이 아주 유명합니다.',
    lat: 34.8544, lng: 128.4330,
    highlights: ['통영 세병관(국보)', '동피랑 벽화마을', '이순신공원', '통영 케이블카', '소매물도'],
    boundary: [
      [34.93,128.32],[34.93,128.40],[34.92,128.48],[34.88,128.52],
      [34.83,128.50],[34.78,128.46],[34.76,128.40],[34.78,128.34],
      [34.82,128.30],[34.88,128.30],
    ],
  },
  {
    id: 'sacheon', name: '사천시', nameHanja: '泗川市',
    population: 109000, area: 398.68,
    mascot: '또록이, 또아', mascotEmoji: '✈️',
    officialSite: 'https://www.sacheon.go.kr',
    nameOrigin: '물이 깊고 맑은 곳이라는 뜻을 가진 사천시는 삼천포와 사천이 하나로 합쳐진 도시로, 우리 나라의 비행기를 만드는 항공 우주 산업이 아주 발달한 곳이에요. 바다 위를 시원하게 가로지르는 사천 바다케이블카와 비행기의 역사를 배우는 항공우주박물관이 있어 볼거리가 풍부합니다.',
    lat: 35.0037, lng: 128.0641,
    highlights: ['사천 바다케이블카', '항공우주박물관', '다솔사(국가민속문화유산)', '사천 무지개 해안도로', '선진리성'],
    boundary: [
      [35.10,127.96],[35.10,128.04],[35.08,128.12],[35.04,128.16],
      [34.98,128.14],[34.93,128.10],[34.90,128.04],[34.92,127.97],
      [34.98,127.94],[35.04,127.94],
    ],
  },
  {
    id: 'gimhae', name: '김해시', nameHanja: '金海市',
    population: 531900, area: 463.45,
    mascot: '토더기', mascotEmoji: '👑',
    officialSite: 'https://www.gimhae.go.kr',
    nameOrigin: '\'철이 많이 나는 바닷가 고을\'이라는 뜻의 김해시는 아주 먼 옛날 가야 시대 중 금관가야의 수도였던 곳이에요. 그래서 수로왕릉 같은 가야의 유적지가 도시 곳곳에 아주 많으며, 국립김해박물관과 노무현 전 대통령의 생가가 있는 봉하마을이 이곳에 위치하고 있습니다.',
    lat: 35.2285, lng: 128.8894,
    highlights: ['수로왕릉(사적)', '대성동 고분군(유네스코)', '김해 가야테마파크', '국립김해박물관', '봉황동 유적'],
    boundary: [
      [35.32,128.80],[35.32,128.88],[35.30,128.96],[35.26,129.00],
      [35.20,129.02],[35.14,128.98],[35.12,128.92],[35.14,128.84],
      [35.18,128.80],[35.24,128.78],
    ],
  },
  {
    id: 'miryang', name: '밀양시', nameHanja: '密陽市',
    population: 100900, area: 799.03,
    mascot: '굿바비', mascotEmoji: '🎭',
    officialSite: 'https://www.miryang.go.kr',
    nameOrigin: '\'햇볕이 잘 드는 곳\'이라는 따뜻한 이름을 가진 밀양시는 영남루라는 아름다운 누각과 기름진 땅을 가진 평화로운 고장이에요. 우리나라 3대 민요 중 하나인 \'밀양아리랑\'의 고향이기도 하며, 한여름에도 차가운 얼음이 어는 신비한 얼음골이 있어 관광객들이 많이 찾는답니다.',
    lat: 35.5037, lng: 128.7467,
    highlights: ['밀양 영남루(국보)', '표충사(지방유형문화유산)', '밀양 얼음골(명승)', '만어사', '위양지'],
    boundary: [
      [35.62,128.62],[35.63,128.72],[35.62,128.82],[35.58,128.90],
      [35.52,128.92],[35.44,128.88],[35.40,128.80],[35.38,128.70],
      [35.40,128.62],[35.46,128.58],[35.54,128.58],
    ],
  },
  {
    id: 'geoje', name: '거제시', nameHanja: '巨濟市',
    population: 233400, area: 403.86,
    mascot: '몽꾸', mascotEmoji: '🌊',
    officialSite: 'https://www.geoje.go.kr',
    nameOrigin: '\'크게 구제한다\'는 뜻의 거제시는 우리나라에서 두 번째로 큰 섬으로, 6.25 전쟁 때 많은 피란민을 따뜻하게 받아준 역사를 간직하고 있어요. 세계적인 조선소가 두 곳이나 있어 커다란 배를 아주 잘 만들며, 거가대교로 부산과 연결되어 있고 바람의 언덕처럼 풍경이 예쁜 곳이 정말 많습니다.',
    lat: 34.8805, lng: 128.6211,
    highlights: ['거제 포로수용소 유적공원(기록유산)', '바람의 언덕', '외도 보타니아', '매미성', '흑진주 몽돌해변'],
    boundary: [
      [34.99,128.54],[35.00,128.62],[34.99,128.70],[34.96,128.76],
      [34.90,128.78],[34.84,128.76],[34.78,128.72],[34.74,128.66],
      [34.74,128.58],[34.78,128.52],[34.84,128.50],[34.92,128.50],
    ],
  },
  {
    id: 'yangsan', name: '양산시', nameHanja: '梁山市',
    population: 355800, area: 485.64,
    mascot: '양이와 산이', mascotEmoji: '🐟',
    officialSite: 'https://www.yangsan.go.kr',
    nameOrigin: '산의 모양이 집의 들보와 비슷하다고 해서 이름 붙여진 양산시는 부산, 울산과 가까워 신도시가 생기며 아주 빠르게 성장하고 있는 도시예요. 유네스코 세계문화유산으로 지정된 유서 깊은 절인 통도사가 있어 전 세계에서 많은 사람이 방문하는 곳이기도 합니다.',
    lat: 35.3350, lng: 129.0373,
    highlights: ['양산 통도사(유네스코)', '내원사 계곡', '양산타워', '임경대', '법기수원지'],
    boundary: [
      [35.46,128.96],[35.46,129.04],[35.44,129.12],[35.38,129.16],
      [35.32,129.14],[35.26,129.10],[35.24,129.02],[35.26,128.96],
      [35.30,128.92],[35.38,128.92],
    ],
  },
  {
    id: 'uiryeong', name: '의령군', nameHanja: '宜寧郡',
    population: 25500, area: 482.91,
    mascot: '홍의장군', mascotEmoji: '⚔️',
    officialSite: 'https://www.uiryeong.go.kr',
    nameOrigin: '\'옳은 일을 하는 고장\'이라는 뜻의 의령군은 임진왜란 때 곽재우 장군이 처음으로 의병을 일으켜 나라를 지킨 용감한 선비의 고장이에요. 경상남도의 한가운데 자리 잡고 있으며, 전통적인 소싸움 대회가 열려 박진감 넘치는 구경거리를 제공합니다.',
    lat: 35.3222, lng: 128.2617,
    highlights: ['의병박물관', '충익사', '정암 솥바위', '일붕사', '한우산 도깨비숲'],
    boundary: [
      [35.42,128.16],[35.42,128.24],[35.40,128.32],[35.36,128.38],
      [35.30,128.38],[35.24,128.34],[35.22,128.26],[35.22,128.18],
      [35.26,128.14],[35.34,128.14],
    ],
  },
  {
    id: 'haman', name: '함안군', nameHanja: '咸安郡',
    population: 60400, area: 416.71,
    mascot: '함토리', mascotEmoji: '🏺',
    officialSite: 'https://www.haman.go.kr',
    nameOrigin: '아라가야라는 나라의 중심지였던 함안군은 \'모두가 편안하다\'는 평화로운 이름을 가진 곳이에요. 말이산 고분군처럼 옛 가야의 흔적이 많이 남아 있어 역사를 공부하기 좋으며, 아주 달고 맛있는 수박이 많이 생산되는 곳으로도 유명합니다.',
    lat: 35.2721, lng: 128.4065,
    highlights: ['말이산 고분군(유네스코)', '무진정', '함안 연꽃테마파크', '입곡군립공원', '고려동 유적지'],
    boundary: [
      [35.36,128.32],[35.36,128.40],[35.34,128.48],[35.30,128.52],
      [35.24,128.50],[35.20,128.44],[35.18,128.36],[35.20,128.30],
      [35.26,128.28],[35.32,128.30],
    ],
  },
  {
    id: 'changnyeong', name: '창녕군', nameHanja: '昌寧郡',
    population: 57500, area: 532.81,
    mascot: '화왕동자, 우포따오기', mascotEmoji: '🐦',
    officialSite: 'https://www.cng.go.kr',
    nameOrigin: '\'번성하고 편안하다\'는 뜻을 가진 창녕군은 옛날에는 비사벌이라고 불렸던 역사가 깊은 곳이에요. 우리나라에서 가장 크고 오래된 자연 늪인 우포늪이 있어 아주 귀한 새들과 식물들이 살고 있으며, 태고의 신비로운 자연을 직접 관찰할 수 있는 소중한 곳입니다.',
    lat: 35.5417, lng: 128.4914,
    highlights: ['창녕 우포늪(천연기념물)', '화왕산 억새군락', '창녕 교동과 송현동 고분군(유네스코)', '관룡사', '부곡온천'],
    boundary: [
      [35.64,128.38],[35.64,128.48],[35.62,128.56],[35.58,128.62],
      [35.52,128.62],[35.46,128.58],[35.44,128.50],[35.44,128.42],
      [35.48,128.36],[35.54,128.34],[35.60,128.36],
    ],
  },
  {
    id: 'gosung', name: '고성군', nameHanja: '固城郡',
    population: 48900, area: 517.89,
    mascot: '고니, 시니, 오니, 지니', mascotEmoji: '🦕',
    officialSite: 'https://www.goseong.go.kr',
    nameOrigin: '소가야의 수도였으며 높은 성이 있다는 뜻의 고성군은 전 세계에서 공룡 발자국 화석이 아주 많이 발견되는 \'공룡의 고장\'으로 유명해요. 어린이들이 좋아하는 공룡 박물관과 공룡 세계 엑스포가 열려 공룡 시대로 여행을 떠난 것 같은 기분을 느낄 수 있습니다.',
    lat: 34.9727, lng: 128.3220,
    highlights: ['고성 상족암군립공원(천연기념물)', '송학동 고분군(유네스코)', '당항포 관광지', '고성 Dinosaur 박물관', '문수암'],
    boundary: [
      [35.08,128.22],[35.08,128.30],[35.06,128.38],[35.02,128.44],
      [34.96,128.44],[34.90,128.40],[34.88,128.32],[34.88,128.24],
      [34.92,128.20],[34.98,128.18],[35.04,128.20],
    ],
  },
  {
    id: 'namhae', name: '남해군', nameHanja: '南海郡',
    population: 40800, area: 357.51,
    mascot: '해랑이', mascotEmoji: '🏝️',
    officialSite: 'https://www.namhae.go.kr',
    nameOrigin: '남쪽 바다에 있는 큰 섬이라는 뜻의 남해군은 다리로 육지와 연결되어 있으며, 경치가 너무 아름다워 \'보물섬\'이라는 별명을 가지고 있어요. 산비탈에 계단 모양으로 만든 논이 펼쳐진 다랭이마을이 아주 유명하며 평화로운 바다 풍경이 일품입니다.',
    lat: 34.8375, lng: 127.8925,
    highlights: ['남해 가천 다랭이마을(명승)', '보리암', '독일마을', '남해 충렬사(사적)', '상주 은모래비치'],
    boundary: [
      [34.92,127.82],[34.92,127.90],[34.90,127.98],[34.86,128.02],
      [34.80,128.00],[34.76,127.94],[34.74,127.86],[34.76,127.80],
      [34.82,127.78],[34.88,127.80],
    ],
  },
  {
    id: 'hadong', name: '하동군', nameHanja: '河東郡',
    population: 41500, area: 675.24,
    mascot: '다사돌', mascotEmoji: '🍵',
    officialSite: 'https://www.hadong.go.kr',
    nameOrigin: '섬진강 아래쪽에 위치했다는 뜻의 하동군은 경상도와 전라도를 잇는 정겨운 길목 역할을 해요. 지리산 자락에서 자란 맑은 녹차와 섬진강에서 잡은 재첩이 아주 유명하며, 노래 가사로도 잘 알려진 화개장터에서 옛 시장의 활기를 느낄 수 있습니다.',
    lat: 35.0673, lng: 127.7513,
    highlights: ['하동 쌍계사(지방유형문화유산)', '화개장터', '평사리 최참판댁', '삼성궁', '하동 야생차박물관'],
    boundary: [
      [35.20,127.62],[35.20,127.72],[35.18,127.80],[35.14,127.86],
      [35.08,127.88],[35.02,127.84],[34.96,127.78],[34.96,127.68],
      [35.00,127.62],[35.08,127.58],[35.14,127.58],
    ],
  },
  {
    id: 'sancheong', name: '산청군', nameHanja: '山清郡',
    population: 33800, area: 794.73,
    mascot: '산너머친구들', mascotEmoji: '⛰️',
    officialSite: 'https://www.sancheong.go.kr',
    nameOrigin: '산이 높고 물이 맑다는 뜻을 가진 산청군은 지리산의 정기를 받아 몸에 좋은 약초가 아주 많이 나는 건강한 고장이에요. 그래서 한방 의료와 관련된 축제가 열리고 동의보감촌 같은 시설이 잘 갖춰져 있어 건강을 챙기러 오는 사람들이 많습니다.',
    lat: 35.4157, lng: 127.8733,
    highlights: ['지리산 천왕봉', '동의보감촌', '산청 남사예담마을', '대원사 계곡', '정취암'],
    boundary: [
      [35.54,127.76],[35.54,127.86],[35.52,127.94],[35.48,128.00],
      [35.42,128.00],[35.36,127.96],[35.32,127.88],[35.32,127.80],
      [35.36,127.74],[35.44,127.72],[35.50,127.74],
    ],
  },
  {
    id: 'hamyang', name: '함양군', nameHanja: '咸陽郡',
    population: 37000, area: 725.56,
    mascot: '우리두리', mascotEmoji: '🌿',
    officialSite: 'https://www.hamyang.go.kr',
    nameOrigin: '모든 곳에 따뜻한 햇볕이 잘 든다는 뜻의 함양군은 옛날 선비들이 공부하던 서원과 정자가 많아 전통문화가 잘 보존된 곳이에요. 신라 시대 최치원 선생이 홍수를 막기 위해 직접 나무를 심어 만든 상림숲은 사계절 내내 아름다운 산책길을 선물해 줍니다.',
    lat: 35.5200, lng: 127.7254,
    highlights: ['함양 상림(천연기념물)', '남계서원(유네스코)', '서암정사', '지리산 조망공원(오도재)', '함양 대봉산 휴랜드'],
    boundary: [
      [35.64,127.60],[35.64,127.70],[35.62,127.78],[35.58,127.84],
      [35.52,127.84],[35.46,127.80],[35.44,127.72],[35.44,127.64],
      [35.48,127.58],[35.54,127.56],[35.60,127.58],
    ],
  },
  {
    id: 'geochang', name: '거창군', nameHanja: '居昌郡',
    population: 59800, area: 804.14,
    mascot: '거복이, 사각이', mascotEmoji: '🍎',
    officialSite: 'https://www.geochang.go.kr',
    nameOrigin: '\'크고 넓은 밝은 벌판\'이라는 시원한 이름을 가진 거창군은 공부하기 좋은 교육의 도시로도 아주 잘 알려져 있어요. 여름에 물놀이하기 좋은 수승대 계곡이 있으며, 아삭아삭하고 당도가 높은 거창 사과가 전국적으로 유명한 특산물입니다.',
    lat: 35.6867, lng: 127.9094,
    highlights: ['거창 수승대(명승)', '우두산 Y자형 출렁다리', '거창 창포원', '가조 온천', '금원산 자연휴양림'],
    boundary: [
      [35.80,127.80],[35.80,127.90],[35.78,127.98],[35.74,128.04],
      [35.68,128.04],[35.62,128.00],[35.58,127.92],[35.58,127.84],
      [35.62,127.78],[35.70,127.76],[35.76,127.78],
    ],
  },
  {
    id: 'hapcheon', name: '합천군', nameHanja: '陜川郡',
    population: 41000, area: 983.47,
    mascot: '별쿵', mascotEmoji: '📿',
    officialSite: 'https://www.hapcheon.go.kr',
    nameOrigin: '여러 갈래의 물줄기가 하나로 합쳐진다는 뜻의 합천군은 팔만대장경을 모시고 있는 유서 깊은 해인사가 있는 곳이에요. 봄에는 붉은 철쭉이, 가을에는 은빛 억새가 온 산을 뒤덮는 아름다운 황매산이 있어 사계절 내내 등산객들에게 사랑받는 고장입니다.',
    lat: 35.5659, lng: 128.1659,
    highlights: ['합천 해인사(유네스코)', '황매산 철쭉군락지', '합천 영상테마파크', '정양늪 생태공원', '오도산 자연휴양림'],
    boundary: [
      [35.70,128.02],[35.70,128.12],[35.68,128.22],[35.64,128.30],
      [35.58,128.32],[35.52,128.28],[35.46,128.20],[35.46,128.10],
      [35.50,128.04],[35.56,128.00],[35.64,128.00],
    ],
  },
];

// 시군별 상세 정보 (자연환경/특산물·산업/문화유산·축제)
const CITY_DETAILS: Record<string, GyeongnamCity['details']> = {
  gyeongnam: {
    nature: '서쪽에는 지리산, 북쪽에는 가야산과 덕유산 같은 높은 산이 있고, 동쪽에는 낙동강이 흐릅니다. 남쪽은 남해와 맞닿아 있어 크고 작은 섬이 많습니다.',
    industry: '창원의 기계, 거제의 조선(배 만들기), 사천의 항공우주 산업이 발달했습니다. 바닷가에서는 굴과 멸치를, 들과 산에서는 단감, 딸기, 사과, 마늘 등을 많이 생산합니다.',
    culture: '합천 해인사 장경판전, 양산 통도사, 함양 남계서원이 유네스코 세계유산입니다. 김해, 함안, 창녕, 고성, 합천의 가야고분군도 세계유산입니다.',
  },
  changwon: {
    nature: '남쪽으로는 파도가 잔잔한 마산만과 진해만이 있고, 도시 주변을 불모산과 무학산 같은 높은 산들이 병풍처럼 둘러싸고 있어 아늑한 지형입니다.',
    industry: '전국에서 가장 많이 생산되는 달콤하고 아삭한 단감이 유명합니다. 로봇, 기계, 자동차 부품을 만드는 아주 큰 공장들이 모여 있는 공업 도시입니다.',
    culture: '매년 3월 말에서 4월 초, 벚꽃이 가득 핀 거리를 걸으며 해군 문화를 체험하는 \'진해군항제\'가 열립니다. 가을인 10월~11월에는 화려한 국화를 볼 수 있는 \'마산국화축제\'도 열립니다.',
  },
  jinju: {
    nature: '도시 한가운데로 맑고 푸른 남강이 흐르고 있으며, 강 주변으로 농사짓기 좋은 평평한 땅이 펼쳐져 있습니다.',
    industry: '부드럽고 색깔이 고운 천인 \'실크(비단)\'를 만드는 산업이 예전부터 아주 크게 발달했습니다. 신선한 딸기와 고추도 많이 재배합니다.',
    culture: '임진왜란 때 진주성에서 싸운 역사를 기억하기 위해, 매년 10월 가을밤 강물 위에 수많은 예쁜 등을 띄우는 \'진주 남강유등축제\'가 열립니다.',
  },
  tongyeong: {
    nature: '육지와 바다가 만나는 해안선이 복잡하게 구불구불하며, 맑은 바다 위에 크고 작은 아름다운 섬들이 500개 넘게 떠 있습니다.',
    industry: '깨끗한 바다에서 밧줄을 매달아 키우는 굴과 멍게가 전국에서 제일 유명합니다. 조개껍데기로 예쁘게 장식하는 \'나전칠기\' 공예도 발달했습니다.',
    culture: '이순신 장군이 바다에서 크게 승리한 한산도 대첩을 기념하기 위해, 매년 8월 여름에 배들이 바다로 나가는 \'통영한산대첩축제\'가 열립니다.',
  },
  sacheon: {
    nature: '맑은 바다와 부드러운 갯벌이 넓게 펼쳐져 있고, 뒤쪽으로는 와룡산이라는 웅장한 산이 도시를 지켜주는 모양입니다.',
    industry: '우리나라의 우주선과 비행기를 연구하고 만드는 \'항공우주 산업\'의 중심지입니다. 바다에서는 쥐치, 멸치 같은 맛있는 생선이 많이 잡힙니다.',
    culture: '매년 10월 가을, 하늘 위에서 멋진 비행기 묘기를 직접 볼 수 있고 비행기도 타볼 수 있는 \'사천에어쇼\'가 열립니다.',
  },
  gimhae: {
    nature: '낙동강이 바다와 만나기 전에 만들어 놓은 \'김해평야\'라는 아주 넓고 기름진 들판이 있어 옛날부터 사람들이 살기 좋았습니다.',
    industry: '넓은 들판에서 자라는 질 좋은 쌀과 진영 지역의 단감이 유명합니다. 옛날부터 흙으로 도자기를 굽는 기술이 뛰어나고, 지금은 다양한 물건을 만드는 공장도 많습니다.',
    culture: '수로왕릉 등 옛날 \'가야\' 시대의 역사와 문화를 배우고 체험하기 위해, 매년 4월에서 5월 사이에 \'가야문화축제\'가 열립니다.',
  },
  miryang: {
    nature: '영남알프스라고 불리는 아주 높고 험한 산들이 병풍처럼 둘러싸고 있으며, 산에서 내려온 맑은 물이 밀양강을 이룹니다.',
    industry: '여름에도 바위틈에서 차가운 얼음이 어는 신기한 \'얼음골\'에서 자란 꿀사과가 유명합니다. 아주 작은 물질을 다루는 첨단 기술인 \'나노 산업\'도 키우고 있습니다.',
    culture: '우리나라 대표 민요인 밀양아리랑을 부르고, 임진왜란 때 나라를 구한 사명대사를 기리는 \'밀양아리랑대축제\'가 매년 5월에 열립니다.',
  },
  geoje: {
    nature: '우리나라에서 제주도 다음으로 두 번째로 큰 섬이며, 몽돌(동글동글한 돌)이 깔린 해수욕장과 바다 위 바위 절벽인 해금강이 아름답습니다.',
    industry: '세계에서 가장 크고 튼튼한 배들을 만드는 거대한 \'조선소(배 만드는 공장)\'들이 있습니다. 바닷바람을 맞고 자란 향긋한 유자와 알로에가 특산물입니다.',
    culture: '가을인 10월에서 11월 사이, 농업개발원에서 직접 키운 수백만 송이의 가을꽃과 식물을 구경할 수 있는 \'거제섬꽃축제\'가 열립니다.',
  },
  yangsan: {
    nature: '천성산, 영축산 등 경치가 아름답고 험한 높은 산들이 도시를 감싸고 있고, 옆으로는 큰 낙동강이 유유히 흐릅니다.',
    industry: '낙동강 옆 원동 지역에서 봄을 가장 먼저 알리며 피어나는 매실과 튼튼한 돼지고기가 유명합니다. 부산과 가까워 생활용품을 만드는 공장도 많습니다.',
    culture: '매년 3월에는 매화꽃을 보는 \'원동매화축제\'가 열리고, 10월에는 신라 시대의 오래된 역사와 전통을 자랑하는 \'양산삽량문화축전\'이 크게 열립니다.',
  },
  uiryeong: {
    nature: '자굴산이라는 웅장한 산이 중심에 있고, 맑은 남강과 큰 낙동강이 서로 만나는 곳이라 땅이 비옥하고 물이 풍부합니다.',
    industry: '쫄깃한 떡을 향긋한 망개나무 잎으로 감싸서 만든 \'망개떡\'과, 껍질이 얇고 달콤한 수박, 옥수수가 아주 유명합니다.',
    culture: '임진왜란 때 붉은 옷을 입고 나라를 지킨 곽재우 장군과 의병들의 용기를 기억하기 위해, 매년 4월 \'의령 홍의장군축제\'가 열립니다.',
  },
  haman: {
    nature: '남강과 낙동강 주변으로 물이 넘치면서 만들어진 넓고 평평한 땅이 많아, 비닐하우스를 짓고 농사하기에 아주 좋은 조건입니다.',
    industry: '추운 겨울에도 따뜻한 비닐하우스에서 달고 맛있게 자라는 \'함안 겨울 수박\'이 전국에서 제일 유명합니다. 달콤한 파수 곶감도 많이 납니다.',
    culture: '매년 5월 부처님 오신 날 즈음, 무진정이라는 연못 위로 참나무 숯가루가 불꽃처럼 아름답게 떨어지는 \'함안 낙화놀이\'가 열립니다. 4월에는 옛 아라가야 문화를 기리는 \'아라문화제\'도 열립니다.',
  },
  changnyeong: {
    nature: '우리나라에서 가장 크고 오래된 자연 늪(생물들이 사는 습지)인 \'우포늪\'이 있어, 희귀한 새와 식물들이 많이 살고 있습니다.',
    industry: '건강에 좋은 양파와 마늘을 아주 많이 기르는 곳으로 유명하며, 매콤하고 아삭한 고추도 많이 재배합니다.',
    culture: '매년 4월, 낙동강 주변 넓은 들판이 노란 유채꽃으로 가득 차는 아름다운 \'창녕 낙동강유채축제\'가 열립니다.',
  },
  gosung: {
    nature: '파도가 잔잔한 호수 같은 바다(당항포)와 맞닿아 있으며, 바닷가 바위 곳곳에 옛날 공룡들이 걸어 다녔던 발자국 화석이 아주 많이 남아 있습니다.',
    industry: '깨끗한 바다에서 기르는 굴과 조개인 가리비가 아주 맛있습니다. 자연을 보호하며 농약을 치지 않고 농사짓는 \'생명환경농업\'을 실천합니다.',
    culture: '3~4년마다 9월에서 10월 사이, 신기한 공룡의 역사에 대해 배우고 재미있게 체험할 수 있는 \'경남고성공룡세계엑스포\'가 아주 크게 열립니다.',
  },
  namhae: {
    nature: '섬 전체가 산과 바다로 이루어져 경치가 매우 아름다우며, 지금은 남해대교 같은 멋진 다리들로 육지와 연결되어 있습니다.',
    industry: '따뜻한 바닷바람을 맞고 튼튼하게 자라 영양분이 가득한 \'남해 마늘\'과 시금치, 그리고 바다에서 잡은 은빛 멸치가 아주 유명합니다.',
    culture: '매년 10월, 옛날 독일로 일하러 갔던 분들이 모여 사는 예쁜 독일 마을에서 소시지와 함께 즐기는 \'남해 독일마을 맥주축제\'가 열립니다.',
  },
  hadong: {
    nature: '우리나라에서 가장 웅장하고 높은 지리산 자락과, 모래가 맑고 깨끗한 섬진강이 서로 만나는 곳이라 자연이 살아 숨 쉽니다.',
    industry: '지리산 비탈밭에서 농약 없이 기르는 \'야생 녹차\'와, 섬진강 맑은 물속에서만 잡히는 작은 조개인 \'재첩\'이 으뜸입니다.',
    culture: '매년 3월 말에서 4월 초, 화개장터 주변 십 리(약 4km) 길에 하얀 벚꽃이 눈처럼 피어나는 \'화개장터 벚꽃축제\'가 열리고, 5월에는 야생차 축제가 열립니다.',
  },
  sancheong: {
    nature: '지리산의 가장 높은 봉우리인 천왕봉이 있으며, 깊은 산골짜기와 맑은 물이 흐르는 래프팅 명소인 경호강이 있습니다.',
    industry: '맑은 공기와 물을 먹고 자라 건강에 아주 좋은 \'한방 약초\'와 쫄깃하고 달콤한 고종시 곶감, 지리산 흑돼지가 아주 유명합니다.',
    culture: '전통 한의학과 건강한 약초에 대해 배우고 동의보감촌을 체험하는 \'산청한방약초축제\'가 매년 9월에서 10월 가을에 열립니다.',
  },
  hamyang: {
    nature: '지리산과 덕유산이라는 두 개의 거대한 산맥 사이에 자리 잡고 있어, 끝없이 이어지는 산봉우리와 맑고 울창한 숲 계곡이 많습니다.',
    industry: '깊은 산속 맑은 기운을 먹고 자라는 귀한 \'산삼\'과, 산속의 큰 일교차 덕분에 아주 아삭하고 단맛이 강한 사과, 달콤한 양파가 유명합니다.',
    culture: '매년 9월, 산삼을 직접 캐보고 건강에 좋은 산삼 요리를 맛보며 자연을 즐기는 \'함양산삼축제\'가 상림공원 주변에서 열립니다.',
  },
  geochang: {
    nature: '높은 산맥들에 둥글게 둘러싸인 분지 지형이며, 여름이면 시원하고 맑은 물이 흐르는 수승대와 같은 훌륭한 계곡들이 아주 많습니다.',
    industry: '낮과 밤의 온도 차이가 아주 커서 과일이 자라기 좋아, 전국에서 손꼽히는 달콤하고 맛있는 \'거창 사과\'와 포도, 딸기를 많이 재배합니다.',
    culture: '매년 7월 말에서 8월 여름, 시원한 계곡물이 흐르는 야외 자연 무대에서 연극을 감상하는 특별한 축제인 \'거창국제연극제\'가 열립니다.',
  },
  hapcheon: {
    nature: '웅장한 바위가 멋진 가야산과 봄이면 꽃으로 덮이는 황매산이 있으며, 커다란 호수인 합천호가 있어 풍경이 아름답습니다.',
    industry: '깨끗한 환경에서 좋은 흙을 먹고 자란 소고기인 \'합천황토한우\'와 튼튼한 돼지고기가 유명하며, 양파 농사도 많이 짓습니다.',
    culture: '매년 4월 말에서 5월 초, 황매산 꼭대기 넓은 평원에 분홍빛 철쭉꽃이 끝없이 피어나는 장관을 볼 수 있는 \'황매산 철쭉제\'가 열립니다.',
  },
};

// Merge with cloud edits and detailed boundaries
export function getGyeongnamCities(): GyeongnamCity[] {
  return defaultGyeongnamCities.map(city => {
    const edit = cloudEditsCache[city.id];
    const boundary = detailedBoundariesCache?.[city.id] || city.boundary;
    const baseDetails = CITY_DETAILS[city.id];
    const stats = city.id === 'gyeongnam' ? PROVINCE_STATS : CITY_STATS[city.id];
    const base = { ...city, ...CITY_SYMBOLS[city.id], ...(stats && { population: stats.population, area: stats.area }) };
    const merged = edit ? { ...base, ...edit } as GyeongnamCity : { ...base };
    if (!edit?.boundary && boundary) {
      merged.boundary = boundary;
    }
    if (baseDetails && !merged.details) {
      merged.details = baseDetails;
    }
    return merged;
  });
}

export function isGyeongnamEditsLoaded(): boolean {
  return cloudEditsLoaded;
}

// Keep backward compatible export
export const gyeongnamCities = defaultGyeongnamCities;

export function getGyeongnamCity(id: string): GyeongnamCity | undefined {
  return getGyeongnamCities().find(c => c.id === id);
}
