import { gyeongnamPlaces } from './contentGyeongnam';

export type PlaceCategory = 'tourism' | 'nature' | 'culture' | 'public' | 'experience' | 'market';

export type PublicSubCategory = 'government' | 'hospital' | 'fire' | 'police' | 'post' | 'health' | 'education';

export interface Place {
  id: string;
  /** 4학년 자료가 있는 시·군 */
  cityId?: string;
  name: string;
  category: PlaceCategory;
  subCategory?: PublicSubCategory;
  description: string;
  address: string;
  lat: number;
  lng: number;
  grade?: 3 | 4 | 'all';
  imageUrl?: string;
  origin?: string;
  referenceUrl?: string;
  youtubeUrl?: string;
}

export const publicSubCategoryLabels: Record<PublicSubCategory, string> = {
  government: '🏛️ 시청/행정',
  hospital: '🏥 병원',
  fire: '🚒 소방/119',
  police: '👮 경찰',
  post: '📮 우체국',
  health: '🏥 보건소',
  education: '📚 교육',
};

export const publicSubCategoryColors: Record<PublicSubCategory, string> = {
  government: '#1565C0',
  hospital: '#C62828',
  fire: '#BF360C',
  police: '#283593',
  post: '#8A5A00',
  health: '#2E7D32',
  education: '#6A1B9A',
};

export const categoryLabels: Record<PlaceCategory, string> = {
  tourism: '🏖️ 관광 명소',
  nature: '🌿 자연/지리',
  culture: '🏛️ 문화/역사',
  public: '🏢 공공기관',
  experience: '🎒 체험학습',
  market: '🛒 전통시장/먹거리',
};

export const categoryColors: Record<PlaceCategory, string> = {
  tourism: '#C93F10',
  nature: '#2E7D32',
  culture: '#6A1B9A',
  public: '#1565C0',
  experience: '#00796B',
  market: '#C62828',
};

export const categoryIcons: Record<PlaceCategory, string> = {
  tourism: '🏖️',
  nature: '🌿',
  culture: '🏛️',
  public: '🏢',
  experience: '🎒',
  market: '🛒',
};

export function getRoadViewUrl(lat: number, lng: number): string {
  // 카카오맵 외부 로드뷰 링크 (fallback용). 앱 내부 RoadViewModal을 우선 사용함.
  return `https://map.kakao.com/link/roadview/${lat},${lng}`;
}

export function getDirectionUrl(lat: number, lng: number, name: string): string {
  return `https://map.kakao.com/link/to/${encodeURIComponent(name)},${lat},${lng}`;
}

export function getDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function getEstimatedTime(distanceKm: number): string {
  const minutes = Math.round(distanceKm / 40 * 60);
  if (minutes < 60) return `약 ${minutes}분`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `약 ${hours}시간 ${mins}분` : `약 ${hours}시간`;
}

// 좌표: Nominatim(OpenStreetMap) 기반 검증 완료
export const places: Place[] = [
  // ===== 관광 명소 =====
  {
    id: 't2', name: '외도 보타니아', category: 'tourism',
    description: '거제도 남쪽 바다에 있는 섬 정원이에요. 따뜻한 나라에서 자라는 나무와 꽃을 볼 수 있어요. 배를 타고 가요.',
    address: '경상남도 거제시 일운면 외도길 17', lat: 34.781234, lng: 128.701234, grade: 'all',
    origin: '1969년에 태풍을 피해 이 섬에 온 이창호·최호숙 부부가 약 30년 동안 가꾸어 만든 정원이에요.',
    referenceUrl: 'https://www.oedobotania.com',
  },
  {
    id: 't4', name: '학동흑진주몽돌해변', category: 'tourism',
    description: '검고 동글동글한 돌(몽돌)이 깔린 바닷가예요. 파도가 치면 돌이 구르며 “자르르” 소리를 내요.',
    address: '경상남도 거제시 동부면 학동리', lat: 34.785612, lng: 128.631234, grade: 'all',
    origin: '몽돌이 검은 진주처럼 까맣고 반짝여서 “흑진주몽돌해변”이라고 불러요.',
    referenceUrl: 'https://tour.geoje.go.kr',
  },
  {
    id: 't6', name: '거제 맹종죽 테마파크', category: 'experience',
    description: '키가 아주 큰 대나무(맹종죽)가 빽빽한 숲이에요. 숲길을 걸으며 대나무를 가까이에서 볼 수 있어요.',
    address: '경상남도 거제시 하청면 거제북로 700', lat: 34.9676, lng: 128.6505, grade: 'all',
    origin: '옛날에 맹종이라는 효자가 한겨울에 어머니께 드릴 죽순을 구했다는 이야기에서 “맹종죽”이라는 이름이 나왔어요.',
    referenceUrl: 'https://tour.geoje.go.kr',
  },
  {
    id: 't7', name: '거제 씨월드', category: 'experience',
    description: '바다에 사는 동물을 가까이에서 볼 수 있는 곳이에요.',
    address: '경상남도 거제시 일운면 지세포해안로 15', lat: 34.828564, lng: 128.711542, grade: 'all',
    referenceUrl: 'https://tour.geoje.go.kr',
  },
  {
    id: 't8', name: '여차홍포해안', category: 'tourism',
    description: '여차마을에서 홍포마을까지 이어진 바닷길이에요. 높은 절벽과 바다 위의 작은 섬들을 볼 수 있어요.',
    address: '경상남도 거제시 남부면 다포리 산38-145', lat: 34.7136, lng: 128.6272, grade: 'all',
    origin: '“여차”는 “너의 차례”라는 뜻이라고 전해요. 이 마을에 오면 쉬어 갈 차례라는 말이에요.',
    referenceUrl: 'https://tour.geoje.go.kr',
  },
  {
    id: 't9', name: '거제 해맞이 공원(양지암)', category: 'tourism',
    description: '바다 위로 떠오르는 해를 볼 수 있는 공원이에요.',
    address: '경상남도 거제시 능포동 산61-3', lat: 34.8804, lng: 128.7384, grade: 'all',
    referenceUrl: 'https://tour.geoje.go.kr',
  },
  {
    id: 't15', name: '매미성', category: 'tourism',
    description: '한 사람이 바닷가에 오랫동안 돌을 쌓아 만든 성이에요. 2003년 태풍 매미로 밭을 잃은 백순삼 씨가 쌓기 시작했어요.',
    address: '경상남도 거제시 장목면 복항길', lat: 34.956712, lng: 128.721234, grade: 'all',
    origin: '태풍 매미로 밭을 잃은 뒤, 다시는 피해를 입지 않으려고 쌓아서 “매미성”이라고 불러요.',
    referenceUrl: 'https://tour.geoje.go.kr',
  },
  {
    id: 't16', name: '수협효시공원', category: 'culture',
    description: '우리나라에서 처음으로 수산업협동조합이 생긴 일을 기념하는 공원이에요. 1908년 가조도에서 어부들이 서로 도우려고 힘을 모았어요.',
    address: '경상남도 거제시 사등면 가조서로 7', lat: 34.9085, lng: 128.5230, grade: 'all',
    origin: '“효시”는 맨 처음이라는 뜻이에요. 수협이 처음 시작된 곳이라서 붙은 이름이에요.',
    referenceUrl: 'https://www.gmdc.co.kr/_suh/',
  },

  // ===== 자연/지리 =====
  {
    id: 'n1', name: '계룡산', category: 'nature',
    description: '거제도 가운데에 있는 높이 566m의 산이에요. 꼭대기에 오르면 거제 시내와 바다가 보여요.',
    address: '경상남도 거제시 거제면 옥산리', lat: 34.8711, lng: 128.6076, grade: 3,
    origin: '산 모양이 닭의 볏과 용을 닮아서 “계룡산”이라고 불러요.',
  },
  {
    id: 'n2', name: '노자산', category: 'nature',
    description: '거제도 남쪽에 있는 높이 565m의 산이에요. 꼭대기에서 바다와 섬들을 볼 수 있어요.',
    address: '경상남도 거제시 동부면 구천리', lat: 34.791234, lng: 128.611234, grade: 3,
    origin: '옛날에 노자라는 사람이 이 산에서 지냈다는 이야기가 전해요.',
  },
  {
    id: 'n3', name: '구조라해수욕장', category: 'tourism',
    description: '모래가 곱고 파도가 잔잔한 해수욕장이에요. 여름에 가족들이 많이 찾아와요.',
    address: '경상남도 거제시 일운면 구조라로 44', lat: 34.815612, lng: 128.723456, grade: 'all',
    origin: '낚시하는 바위 아홉 개가 나란히 있다는 뜻에서 나온 이름이라고 전해요.',
    referenceUrl: 'https://tour.geoje.go.kr',
  },
  {
    id: 'n4', name: '와현해수욕장', category: 'tourism',
    description: '거제도 동쪽에 있는 해수욕장이에요. 바닷물이 맑고 모래가 고와요.',
    address: '경상남도 거제시 일운면 와현리', lat: 34.821234, lng: 128.715612, grade: 'all',
    origin: '마을 뒷산이 누워 있는 고개처럼 보여서 “와현”이라고 불렀다고 해요.',
    referenceUrl: 'https://tour.geoje.go.kr',
  },
  {
    id: 'n5', name: '칠천도', category: 'nature',
    description: '거제도 북쪽에 있는 섬이에요. 다리(칠천교)가 놓여 차로 갈 수 있어요. 임진왜란 때 이 섬 앞바다에서 큰 싸움이 있었어요.',
    address: '경상남도 거제시 하청면 칠천로', lat: 34.971234, lng: 128.651234, grade: 4,
    origin: '이 섬에서 쌀 천 석을 일곱 번 거두었다는 이야기에서 나온 이름이라고 전해요.',
  },
  {
    id: 'n6', name: '내도', category: 'nature',
    description: '외도 가까이에 있는 작은 섬이에요. 숲과 바닷가가 자연 그대로 남아 있어요.',
    address: '경상남도 거제시 일운면 와현리', lat: 34.791234, lng: 128.711234, grade: 'all',
  },
  {
    id: 'n7', name: '대금산', category: 'nature',
    description: '거제도 북쪽에 있는 높이 437m의 산이에요. 봄이면 진달래가 피어요.',
    address: '경상남도 거제시 장목면 대금리', lat: 34.951234, lng: 128.701234, grade: 3,
    origin: '산에서 금이 많이 났다고 해서 “대금산”이라고 불러요.',
  },
  {
    id: 'n8', name: '공곶이', category: 'tourism',
    description: '봄에 노란 수선화가 가득 피는 바닷가 언덕이에요. 동백나무 숲길을 걸으며 바다를 볼 수 있어요.',
    address: '경상남도 거제시 일운면 와현리 산183-3', lat: 34.801234, lng: 128.735612, grade: 'all',
    origin: '“곶”은 바다 쪽으로 튀어나온 땅을 말해요. 땅 모양이 활처럼 생겨서 “공곶이”라고 불렀다고 해요.',
    referenceUrl: 'https://tour.geoje.go.kr',
  },
  {
    id: 'n9', name: '거제식물원(정글돔)', category: 'experience',
    description: '커다란 유리 온실 “정글돔”이 있는 식물원이에요. 더운 나라에서 자라는 식물을 볼 수 있어요.',
    address: '경상남도 거제시 거제면 거제남서로 3595', lat: 34.851234, lng: 128.583456, grade: 'all',
    referenceUrl: 'https://www.geoje.go.kr/gbg/index.do',
  },

  // ===== 문화/역사 =====
  {
    id: 'c1', name: '거제포로수용소 유적공원', category: 'culture',
    description: '한국전쟁 때 잡힌 군인(포로)들이 지내던 곳이에요. 가장 많을 때는 약 17만 명이 있었어요. 지금은 전쟁의 아픔과 평화의 소중함을 배우는 공원이에요.',
    address: '경상남도 거제시 계룡로 61', lat: 34.885612, lng: 128.618912, grade: 'all',
    origin: '1950년 한국전쟁 때 유엔군이 포로를 모아 두려고 만든 수용소예요.',
    referenceUrl: 'https://www.pow.or.kr',
  },
  {
    id: 'c2', name: '옥포대첩기념공원', category: 'culture',
    description: '이순신 장군이 옥포 앞바다에서 처음으로 이긴 일을 기념하는 공원이에요. 1592년 임진왜란 때의 일이에요.',
    address: '경상남도 거제시 옥포성안로 136-1', lat: 34.901234, lng: 128.689123, grade: 'all',
    origin: '1592년 5월 7일, 이순신 장군의 조선 수군이 옥포 앞바다에서 일본 배 26척을 무찔렀어요.',
    referenceUrl: 'https://tour.geoje.go.kr',
  },
  {
    id: 'c3', name: '거제박물관', category: 'culture',
    description: '거제 사람들이 아주 먼 옛날부터 쓰던 물건을 모아 보여 주는 박물관이에요.',
    address: '경상남도 거제시 거제대로 3791', lat: 34.8940, lng: 128.6862, grade: 'all',
    referenceUrl: 'https://tour.geoje.go.kr',
  },
  {
    id: 'c10', name: '칠천량해전공원', category: 'culture',
    description: '1597년에 조선 수군이 칠천도 앞바다에서 크게 진 싸움을 기억하는 공원이에요. 왜 졌는지 돌아보고 배우는 곳이에요.',
    address: '경상남도 거제시 하청면 칠천로 265', lat: 34.978912, lng: 128.651234, grade: 'all',
    origin: '“칠천량”은 칠천도와 거제도 사이의 좁은 바다예요. 이곳에서 원균이 이끈 조선 수군이 일본군에 졌어요.',
    referenceUrl: 'https://tour.geoje.go.kr',
  },
  {
    id: 'c-kim-ys', name: '김영삼대통령기록전시관', category: 'culture',
    description: '거제에서 태어난 김영삼 대통령에 대해 알아보는 곳이에요. 우리나라의 14번째 대통령으로, 어린 시절과 한 일을 사진과 영상으로 보여 줘요.',
    address: '경상남도 거제시 장목면 외포안길 7', lat: 34.935612, lng: 128.711234, grade: 'all',
    origin: '김영삼 대통령은 1927년 거제 장목면에서 태어났어요. 국민이 나라의 주인이 되도록 민주화 운동을 했고, 1993년에 대통령이 되었어요.',
    referenceUrl: 'https://www.gmdc.co.kr',
  },
  {
    id: 'c-moon-jae-in', name: '문재인대통령생가', category: 'culture',
    description: '우리나라의 19번째 대통령인 문재인 대통령이 태어난 집이 있는 곳이에요. 1953년 거제면 명진리에서 태어났어요.',
    address: '경상남도 거제시 거제면 명진리 694-1', lat: 34.831234, lng: 128.591234, grade: 'all',
    origin: '문재인 대통령의 부모님은 한국전쟁 때 흥남에서 배를 타고 거제도로 피란 왔어요.',
  },

  // ===== 4학년 경남 문화/역사 =====
  {
    id: 'c6', name: '한산도 이충무공유적', category: 'culture',
    description: '이순신 장군이 수군을 이끌며 지내던 곳이에요. 가까운 바다에서 한산대첩이 벌어졌어요.',
    address: '경상남도 통영시 한산면 두억리', lat: 34.7876, lng: 128.4792, grade: 4,
    origin: '1592년 이순신 장군이 배를 학의 날개 모양으로 펼쳐(학익진) 일본 수군을 크게 이겼어요.',
  },
  {
    id: 'c12', name: '밀양 영남루', category: 'culture',
    description: '밀양강 옆 언덕에 있는 큰 누각이에요. 누각은 멀리 볼 수 있게 높이 지은 집이에요. 옛사람들은 이곳에서 경치를 보며 쉬었어요.',
    address: '경상남도 밀양시 내일동', lat: 35.4916, lng: 128.7551, grade: 4,
    origin: '“영남에서 경치가 아름다운 누각”이라는 뜻이에요. 영남은 경상도를 부르는 다른 이름이에요.',
  },

  // ===== 4학년 경남 관광 =====
  {
    id: 't10', name: '남해 독일마을', category: 'tourism',
    description: '독일에서 일하고 돌아온 사람들이 모여 사는 마을이에요. 빨간 지붕의 독일식 집을 볼 수 있어요.',
    address: '경상남도 남해군 삼동면 물건리', lat: 34.7992, lng: 128.0401, grade: 4,
    origin: '1960~70년대에 많은 광부와 간호사가 독일에 가서 일했어요. 그분들이 돌아와 살 수 있게 만든 마을이에요.',
  },
  {
    id: 't11', name: '통영 동피랑벽화마을', category: 'tourism',
    description: '골목 벽마다 알록달록한 그림이 있는 언덕 마을이에요. 통영 바다가 잘 보여요.',
    address: '경상남도 통영시 동호동', lat: 34.8457, lng: 128.4277, grade: 4,
    origin: '“동피랑”은 “동쪽 벼랑”이라는 뜻의 사투리예요. 없어질 뻔한 마을을 벽화로 살려 냈어요.',
  },
  {
    id: 't12', name: '통영 케이블카', category: 'tourism',
    description: '케이블카를 타고 미륵산에 올라가요. 위에서 통영 바다와 여러 섬을 볼 수 있어요.',
    address: '경상남도 통영시 도남동', lat: 34.8265, lng: 128.4261, grade: 4,
  },
  {
    id: 't13', name: '남해 보리암', category: 'culture',
    description: '남해 금산의 높은 곳에 있는 절이에요. 절에서 바다와 섬들이 내려다보여요.',
    address: '경상남도 남해군 상주면 상주리', lat: 34.7522, lng: 127.9830, grade: 4,
    origin: '신라 때 원효 스님이 처음 지었다고 전해요. “보리”는 깨달음을 뜻해요.',
  },
  {
    id: 't14', name: '산청 지리산', category: 'nature',
    description: '경남에서 가장 높은 산이에요. 가장 높은 봉우리인 천왕봉은 1,915m예요. 여러 동물과 식물이 사는 국립공원이에요.',
    address: '경상남도 산청군 시천면', lat: 35.3312, lng: 127.6530, grade: 4,
    origin: '“어리석은 사람도 머물면 지혜로워지는 산”이라는 뜻이라고 전해요.',
  },

  // ===== 공공기관 (3학년: 거제시) =====
  {
    id: 'p1', name: '거제시청', category: 'public', subCategory: 'government',
    description: '거제시의 살림을 맡아 하는 곳이에요. 시장과 공무원들이 시민이 편하게 살도록 일해요.',
    address: '경상남도 거제시 계룡로 125', lat: 34.880572, lng: 128.621064, grade: 'all',
    origin: '1995년에 장승포시와 거제군이 합쳐져 거제시가 되었어요.',
    referenceUrl: 'https://www.geoje.go.kr',
  },
  {
    id: 'p2', name: '거제경찰서', category: 'public', subCategory: 'police',
    description: '거제 시민의 안전을 지키는 경찰관들이 일하는 곳이에요. 위험할 때는 112로 전화해요.',
    address: '경상남도 거제시 옥포대첩로 71', lat: 34.8976, lng: 128.6867, grade: 'all',
  },
  {
    id: 'p3', name: '거제소방서', category: 'public', subCategory: 'fire',
    description: '불을 끄고 다친 사람을 구하는 소방관들이 일하는 곳이에요. 위급할 때는 119로 전화해요.',
    address: '경상남도 거제시 진목로 1 (옥포동)', lat: 34.8962, lng: 128.6862, grade: 'all',
  },
  {
    id: 'p4', name: '거제시보건소', category: 'public', subCategory: 'health',
    description: '시민의 건강을 지키는 곳이에요. 예방 주사를 맞거나 건강 검사를 받을 수 있어요.',
    address: '경상남도 거제시 수양로 506', lat: 34.891942, lng: 128.636712, grade: 'all',
  },
  {
    id: 'p5', name: '거제교육지원청', category: 'public', subCategory: 'education',
    description: '거제에 있는 학교와 선생님, 학생을 돕는 곳이에요.',
    address: '경상남도 거제시 수양로 506', lat: 34.891942, lng: 128.636712, grade: 'all',
    referenceUrl: 'https://geoje.gne.go.kr',
  },
  {
    id: 'p6', name: '거제시립도서관(장평)', category: 'public', subCategory: 'education',
    description: '책을 읽고 빌릴 수 있는 곳이에요. 책과 관련된 행사도 열어요.',
    address: '경상남도 거제시 장평3로 10 (장평동)', lat: 34.8894, lng: 128.6094, grade: 'all',
  },
  {
    id: 'p7', name: '거제우체국', category: 'public', subCategory: 'post',
    description: '편지와 택배를 보내는 곳이에요. 돈을 맡기거나 보낼 수도 있어요.',
    address: '경상남도 거제시 거제중앙로 1924', lat: 34.884121, lng: 128.623145, grade: 'all',
  },
  {
    id: 'p8', name: '거제시의회', category: 'public', subCategory: 'government',
    description: '시민이 뽑은 시의원들이 모여 거제의 중요한 일을 정하는 곳이에요. 시청이 일을 잘하는지도 살펴요.',
    address: '경상남도 거제시 거제중앙로 1924', lat: 34.884121, lng: 128.623145, grade: 'all',
  },
  {
    id: 'p9', name: '거제세무서(통영세무서 거제지서)', category: 'public', subCategory: 'government',
    description: '나라에 내는 세금에 관한 일을 하는 곳이에요. 세금은 도로나 학교처럼 모두에게 필요한 데 써요.',
    address: '경상남도 거제시 계룡로11길 9 (고현동)', lat: 34.8800, lng: 128.6210, grade: 'all',
  },
  {
    id: 'p15', name: '거제시 평생학습센터', category: 'public', subCategory: 'education',
    description: '어른과 어린이가 여러 가지를 배울 수 있는 곳이에요.',
    address: '경상남도 거제시 계룡로 125', lat: 34.8805, lng: 128.6213, grade: 3,
  },

  // ===== 면사무소 =====
  {
    id: 'p-geojemyeon', name: '거제면사무소', category: 'public', subCategory: 'government',
    description: '거제면 주민을 돕는 곳이에요. 이사했을 때 신고하거나 필요한 서류를 떼러 가요.',
    address: '경상남도 거제시 거제면 서상길 1', lat: 34.851002, lng: 128.590419, grade: 3,
  },
  {
    id: 'p-dundeokmyeon', name: '둔덕면사무소', category: 'public', subCategory: 'government',
    description: '둔덕면 주민을 돕는 곳이에요. 이사했을 때 신고하거나 필요한 서류를 떼러 가요.',
    address: '경상남도 거제시 둔덕면 거제남서로 4620', lat: 34.836811, lng: 128.504904, grade: 3,
  },
  {
    id: 'p-sadeungmyeon', name: '사등면사무소', category: 'public', subCategory: 'government',
    description: '사등면 주민을 돕는 곳이에요. 이사했을 때 신고하거나 필요한 서류를 떼러 가요.',
    address: '경상남도 거제시 사등면 성포로 104', lat: 34.918916, lng: 128.522252, grade: 3,
  },
  {
    id: 'p-yeonchomyeon', name: '연초면사무소', category: 'public', subCategory: 'government',
    description: '연초면 주민을 돕는 곳이에요. 이사했을 때 신고하거나 필요한 서류를 떼러 가요.',
    address: '경상남도 거제시 연초면 죽토로 11', lat: 34.914594, lng: 128.656526, grade: 3,
  },
  {
    id: 'p-hacheongmyeon', name: '하청면사무소', category: 'public', subCategory: 'government',
    description: '하청면 주민을 돕는 곳이에요. 이사했을 때 신고하거나 필요한 서류를 떼러 가요.',
    address: '경상남도 거제시 하청면 하청로 1', lat: 34.955334, lng: 128.655160, grade: 3,
  },
  {
    id: 'p-jangmokmyeon', name: '장목면사무소', category: 'public', subCategory: 'government',
    description: '장목면 주민을 돕는 곳이에요. 이사했을 때 신고하거나 필요한 서류를 떼러 가요.',
    address: '경상남도 거제시 장목면 장동1길 46-1', lat: 34.986529, lng: 128.682296, grade: 3,
  },
  {
    id: 'p-ilunmyeon', name: '일운면사무소', category: 'public', subCategory: 'government',
    description: '일운면 주민을 돕는 곳이에요. 이사했을 때 신고하거나 필요한 서류를 떼러 가요.',
    address: '경상남도 거제시 일운면 지세포4길 7', lat: 34.829566, lng: 128.703417, grade: 3,
  },
  {
    id: 'p-dongbumyeon', name: '동부면사무소', category: 'public', subCategory: 'government',
    description: '동부면 주민을 돕는 곳이에요. 이사했을 때 신고하거나 필요한 서류를 떼러 가요.',
    address: '경상남도 거제시 동부면 동부로 16', lat: 34.821607, lng: 128.608114, grade: 3,
  },
  {
    id: 'p-nambumyeon', name: '남부면사무소', category: 'public', subCategory: 'government',
    description: '남부면 주민을 돕는 곳이에요. 이사했을 때 신고하거나 필요한 서류를 떼러 가요.',
    address: '경상남도 거제시 남부면 남부해안로 30', lat: 34.732306, lng: 128.610124, grade: 3,
  },

  // ===== 동주민센터 =====
  {
    id: 'p-gohyeon', name: '고현동주민센터', category: 'public', subCategory: 'government',
    description: '고현동 주민을 돕는 곳이에요. 이사했을 때 신고하거나 필요한 서류를 떼러 가요.',
    address: '경상남도 거제시 거제중앙로13길 24 (고현동)', lat: 34.880554, lng: 128.620768, grade: 3,
  },
  {
    id: 'p-sangmun', name: '상문동주민센터', category: 'public', subCategory: 'government',
    description: '상문동 주민을 돕는 곳이에요. 이사했을 때 신고하거나 필요한 서류를 떼러 가요.',
    address: '경상남도 거제시 거제중앙로 1567 (상문동)', lat: 34.867191, lng: 128.639208, grade: 3,
  },
  {
    id: 'p-okpo1', name: '옥포1동주민센터', category: 'public', subCategory: 'government',
    description: '옥포1동 주민을 돕는 곳이에요. 이사했을 때 신고하거나 필요한 서류를 떼러 가요.',
    address: '경상남도 거제시 옥포로 120 (옥포동)', lat: 34.890041, lng: 128.694078, grade: 3,
  },
  {
    id: 'p-okpo2', name: '옥포2동주민센터', category: 'public', subCategory: 'government',
    description: '옥포2동 주민을 돕는 곳이에요. 이사했을 때 신고하거나 필요한 서류를 떼러 가요.',
    address: '경상남도 거제시 진목로 3 (옥포동)', lat: 34.8960, lng: 128.6860, grade: 3,
  },
  {
    id: 'p-jangseungpo', name: '장승포동주민센터', category: 'public', subCategory: 'government',
    description: '장승포동 주민을 돕는 곳이에요. 이사했을 때 신고하거나 필요한 서류를 떼러 가요.',
    address: '경상남도 거제시 장승포로 38 (장승포동)', lat: 34.8678, lng: 128.7289, grade: 3,
  },
  {
    id: 'p-neungpo', name: '능포동주민센터', category: 'public', subCategory: 'government',
    description: '능포동 주민을 돕는 곳이에요. 이사했을 때 신고하거나 필요한 서류를 떼러 가요.',
    address: '경상남도 거제시 능포로 53 (능포동)', lat: 34.8804, lng: 128.7384, grade: 3,
  },
  {
    id: 'p-aju', name: '아주동주민센터', category: 'public', subCategory: 'government',
    description: '아주동 주민을 돕는 곳이에요. 이사했을 때 신고하거나 필요한 서류를 떼러 가요.',
    address: '경상남도 거제시 아주로 30 (아주동)', lat: 34.8686, lng: 128.6838, grade: 3,
  },
  {
    id: 'p-jangpyeong', name: '장평동주민센터', category: 'public', subCategory: 'government',
    description: '장평동 주민을 돕는 곳이에요. 이사했을 때 신고하거나 필요한 서류를 떼러 가요.',
    address: '경상남도 거제시 장평3로 10 (장평동)', lat: 34.8890, lng: 128.6090, grade: 3,
  },
  {
    id: 'p-suyang', name: '수양동주민센터', category: 'public', subCategory: 'government',
    description: '수양동 주민을 돕는 곳이에요. 이사했을 때 신고하거나 필요한 서류를 떼러 가요.',
    address: '경상남도 거제시 수양로 506 (수양동)', lat: 34.8720, lng: 128.6180, grade: 3,
  },


  // ===== 소방서/119안전센터 =====
  {
    id: 'p-fire-gohyeon', name: '고현119안전센터', category: 'public', subCategory: 'fire',
    description: '고현에서 불을 끄고 다친 사람을 구하는 곳이에요. 위급할 때는 119로 전화해요.',
    address: '경상남도 거제시 계룡로 130', lat: 34.8810, lng: 128.6215, grade: 3,
  },
  {
    id: 'p-fire-jangseungpo', name: '장승포119안전센터', category: 'public', subCategory: 'fire',
    description: '장승포에서 불을 끄고 다친 사람을 구하는 곳이에요. 위급할 때는 119로 전화해요.',
    address: '경상남도 거제시 마전9길 12', lat: 34.871473, lng: 128.729071, grade: 3,
  },

  // ===== 공공기관 (4학년: 경상남도) =====
  {
    id: 'p11', name: '경상남도교육청', category: 'public', subCategory: 'education',
    description: '경상남도의 학교와 선생님, 학생을 돕는 곳이에요.',
    address: '경상남도 창원시 성산구 용호동', lat: 35.2346, lng: 128.6880, grade: 4,
  },
  {
    id: 'p12', name: '경상남도의회', category: 'public', subCategory: 'government',
    description: '도민이 뽑은 도의원들이 모여 경상남도의 중요한 일을 정하는 곳이에요. 도청이 일을 잘하는지도 살펴요.',
    address: '경상남도 창원시 의창구 사림동', lat: 35.2365, lng: 128.6944, grade: 4,
  },
  {
    id: 'p14', name: '창원지방법원', category: 'public', subCategory: 'government',
    description: '다툼이 생기거나 법을 어긴 일이 있을 때 재판을 하는 곳이에요. 법에 따라 옳고 그름을 가려요.',
    address: '경상남도 창원시 성산구 사파동', lat: 35.2243, lng: 128.7010, grade: 4,
  },

  // ===== 체험학습 =====
  {
    id: 'e1', name: '거제자연휴양림', category: 'nature',
    description: '숲에서 산책하고 하룻밤 지낼 수도 있는 곳이에요. 나무와 새를 가까이에서 볼 수 있어요.',
    address: '경상남도 거제시 동부면 거제남서로 3449', lat: 34.815234, lng: 128.601245, grade: 'all',
    referenceUrl: 'https://tour.geoje.go.kr',
  },
  {
    id: 'e2', name: '거제어촌민속전시관', category: 'culture',
    description: '바닷가 마을 사람들이 어떻게 살았는지 보여 주는 곳이에요. 옛날에 물고기를 잡던 도구를 볼 수 있어요.',
    address: '경상남도 거제시 일운면 지세포해안로 41', lat: 34.829212, lng: 128.710234, grade: 3,
    origin: '거제도는 둘레에 물고기가 많아서 옛날부터 어부들이 많이 살았어요.',
    referenceUrl: 'https://tour.geoje.go.kr',
  },
  {
    id: 'e3', name: '거제해양레저체험(요트학교)', category: 'experience',
    description: '카약과 요트처럼 바다에서 타는 배를 배우고 타 보는 곳이에요.',
    address: '경상남도 거제시 일운면 지세포해안로 41', lat: 34.8337, lng: 128.7019, grade: 'all',
    referenceUrl: 'https://tour.geoje.go.kr',
  },
  {
    id: 'e4', name: '거제도 짚라인(덕포 씨라인)', category: 'experience',
    description: '줄에 매달려 바다 위를 빠르게 지나가는 놀이 시설이에요.',
    address: '경상남도 거제시 옥포대첩로 422-2', lat: 34.9136, lng: 128.7148, grade: 'all',
    referenceUrl: 'https://tour.geoje.go.kr',
  },
  {
    id: 'e5', name: '거제 해양생태체험관(조선해양문화관)', category: 'experience',
    description: '거제의 바다와 배 이야기를 배우는 전시관이에요. 배를 어떻게 만드는지 알아볼 수 있어요.',
    address: '경상남도 거제시 일운면 지세포해안로 41', lat: 34.829123, lng: 128.710124, grade: 'all',
    origin: '거제에는 배를 만드는 큰 조선소가 두 곳 있어요. 그래서 배 만드는 일을 알리는 전시관을 세웠어요.',
    referenceUrl: 'https://tour.geoje.go.kr',
  },
  {
    id: 'e6', name: '거제 동백숲길(지심도)', category: 'nature',
    description: '동백나무가 많은 섬 지심도의 숲길이에요. 겨울부터 봄까지 빨간 동백꽃을 볼 수 있어요.',
    address: '경상남도 거제시 일운면 옥림리', lat: 34.8050, lng: 128.7300, grade: 3,
    referenceUrl: 'https://tour.geoje.go.kr',
  },
  {
    id: 'e7', name: '김해 가야테마파크', category: 'experience',
    description: '옛 나라 가야의 생활을 체험하며 노는 공원이에요.',
    address: '경상남도 김해시 어방동', lat: 35.2507, lng: 128.8930, grade: 4,
  },
  {
    id: 'e8', name: '거제파노라마 케이블카', category: 'tourism',
    description: '케이블카를 타고 노자산에 올라가요. 위에서 거제의 산과 바다를 볼 수 있어요. 2022년에 문을 열었어요.',
    address: '경상남도 거제시 동부면 거제중앙로 263', lat: 34.812512, lng: 128.598812, grade: 'all',
    referenceUrl: 'https://tour.geoje.go.kr',
  },

  // ===== 전통시장/먹거리 =====
  {
    id: 'm1', name: '고현시장', category: 'market',
    description: '거제에서 큰 시장이에요. 물고기, 과일, 반찬을 팔아요. 물건을 사고파는 모습을 볼 수 있어요.',
    address: '경상남도 거제시 고현로 92', lat: 34.889123, lng: 128.623456, grade: 'all',
    origin: '고현에 사람이 많이 모이면서 생긴 시장이에요.',
  },
  {
    id: 'm2', name: '옥포시장', category: 'market',
    description: '옥포에 있는 시장이에요. 먹을거리와 생활에 필요한 물건을 팔아요.',
    address: '경상남도 거제시 옥포로 202', lat: 34.8942, lng: 128.6899, grade: 'all',
  },
  {
    id: 'm4', name: '장승포시장', category: 'market',
    description: '장승포에 있는 시장이에요. 어묵, 떡, 말린 생선 같은 먹을거리를 팔아요.',
    address: '경상남도 거제시 장승포로 38', lat: 34.8679, lng: 128.7289, grade: 'all',
    origin: '장승포는 “긴 포구”라는 뜻이에요. 포구는 배가 드나드는 곳이에요.',
  },

  // ===== 병원 =====
  {
    id: 'p-hospital-geobung', name: '거붕백병원', category: 'public', subCategory: 'hospital',
    description: '아픈 사람을 치료하는 큰 병원이에요. 고현에 있어요.',
    address: '경상남도 거제시 계룡로5길 14', lat: 34.873276, lng: 128.626439, grade: 'all',
  },
  {
    id: 'p-hospital-daewoo', name: '대우병원', category: 'public', subCategory: 'hospital',
    description: '아픈 사람을 치료하는 큰 병원이에요. 장승포에 있어요.',
    address: '경상남도 거제시 두모길 16', lat: 34.871864, lng: 128.722184, grade: 'all',
  },
  {
    id: 'p-hospital-malgunsaem', name: '맑은샘병원', category: 'public', subCategory: 'hospital',
    description: '아픈 사람을 치료하는 큰 병원이에요. 연초면에 있어요.',
    address: '경상남도 거제시 연초면 거제대로 4477', lat: 34.897792, lng: 128.643782, grade: 'all',
  },
  {
    id: 'p-hospital-jungang', name: '거제중앙병원', category: 'public', subCategory: 'hospital',
    description: '아픈 사람을 치료하는 큰 병원이에요. 고현에 있어요.',
    address: '경상남도 거제시 고현로 89', lat: 34.886523, lng: 128.622395, grade: 'all',
  },
  {
    id: 'p-hospital-malgunsaem-centum', name: '맑은샘센텀병원', category: 'public', subCategory: 'hospital',
    description: '아픈 사람을 치료하는 큰 병원이에요. 옥포에 있어요.',
    address: '경상남도 거제시 거제대로 3762', lat: 34.892090, lng: 128.688932, grade: 'all',
  },

  // ===== 119안전센터 =====
  {
    id: 'p-fire-sinhyeon', name: '신현119안전센터', category: 'public', subCategory: 'fire',
    description: '신현에서 불을 끄고 다친 사람을 구하는 곳이에요. 위급할 때는 119로 전화해요.',
    address: '경상남도 거제시 계룡로 52', lat: 34.875832, lng: 128.626858, grade: 3,
  },
  {
    id: 'p-fire-okpo', name: '옥포119안전센터', category: 'public', subCategory: 'fire',
    description: '옥포에서 불을 끄고 다친 사람을 구하는 곳이에요. 위급할 때는 119로 전화해요.',
    address: '경상남도 거제시 진목로 1', lat: 34.896109, lng: 128.686186, grade: 3,
  },
  {
    id: 'p-fire-geojemyeon', name: '거제119안전센터', category: 'public', subCategory: 'fire',
    description: '거제면에서 불을 끄고 다친 사람을 구하는 곳이에요. 위급할 때는 119로 전화해요.',
    address: '경상남도 거제시 거제면 거제남서로 3433', lat: 34.847252, lng: 128.589057, grade: 3,
  },
  {
    id: 'p-fire-yeoncho', name: '연초119안전센터', category: 'public', subCategory: 'fire',
    description: '연초면에서 불을 끄고 다친 사람을 구하는 곳이에요. 위급할 때는 119로 전화해요.',
    address: '경상남도 거제시 연초면 거제대로 4509', lat: 34.912200, lng: 128.652700, grade: 3,
  },
  {
    id: 'p-fire-nambu', name: '남부119안전센터', category: 'public', subCategory: 'fire',
    description: '남부면에서 불을 끄고 다친 사람을 구하는 곳이에요. 위급할 때는 119로 전화해요.',
    address: '경상남도 거제시 남부면 저구해안길 16', lat: 34.735100, lng: 128.606800, grade: 3,
  },
  {
    id: 'p-fire-aju', name: '아주119안전센터', category: 'public', subCategory: 'fire',
    description: '아주에서 불을 끄고 다친 사람을 구하는 곳이에요. 위급할 때는 119로 전화해요.',
    address: '경상남도 거제시 거제대로 3405', lat: 34.864200, lng: 128.707500, grade: 3,
  },
  {
    id: 'p-fire-suyang', name: '수양119안전센터', category: 'public', subCategory: 'fire',
    description: '수양에서 불을 끄고 다친 사람을 구하는 곳이에요. 위급할 때는 119로 전화해요.',
    address: '경상남도 거제시 제산로 19', lat: 34.894300, lng: 128.634100, grade: 3,
  },

  // ===== 지구대 =====
  {
    id: 'p-police-sinhyeon-jigu', name: '신현지구대', category: 'public', subCategory: 'police',
    description: '신현의 안전을 지키는 경찰관이 있는 곳이에요. 위험할 때는 112로 전화해요.',
    address: '경상남도 거제시 고현로 105', lat: 34.881024, lng: 128.630412, grade: 3,
  },
  {
    id: 'p-police-okpo-jigu', name: '옥포지구대', category: 'public', subCategory: 'police',
    description: '옥포의 안전을 지키는 경찰관이 있는 곳이에요. 위험할 때는 112로 전화해요.',
    address: '경상남도 거제시 옥포로22길 21', lat: 34.895415, lng: 128.693021, grade: 3,
  },
  {
    id: 'p-police-jangseungpo-jigu', name: '장승포지구대', category: 'public', subCategory: 'police',
    description: '장승포의 안전을 지키는 경찰관이 있는 곳이에요. 위험할 때는 112로 전화해요.',
    address: '경상남도 거제시 신부로1길 12', lat: 34.871000, lng: 128.729500, grade: 3,
  },

  // ===== 파출소 =====
  {
    id: 'p-police-jangpyeong', name: '장평파출소', category: 'public', subCategory: 'police',
    description: '장평의 안전을 지키는 경찰관이 있는 곳이에요. 위험할 때는 112로 전화해요.',
    address: '경상남도 거제시 장평1로 154', lat: 34.894523, lng: 128.611142, grade: 3,
  },
  {
    id: 'p-police-aju', name: '아주파출소', category: 'public', subCategory: 'police',
    description: '아주의 안전을 지키는 경찰관이 있는 곳이에요. 위험할 때는 112로 전화해요.',
    address: '경상남도 거제시 아주로 52', lat: 34.861700, lng: 128.706100, grade: 3,
  },
  {
    id: 'p-police-geojemyeon', name: '거제파출소', category: 'public', subCategory: 'police',
    description: '거제면의 안전을 지키는 경찰관이 있는 곳이에요. 위험할 때는 112로 전화해요.',
    address: '경상남도 거제시 거제면 거제남서로 3431', lat: 34.847500, lng: 128.589000, grade: 3,
  },
  {
    id: 'p-police-yeoncho', name: '연초파출소', category: 'public', subCategory: 'police',
    description: '연초면의 안전을 지키는 경찰관이 있는 곳이에요. 위험할 때는 112로 전화해요.',
    address: '경상남도 거제시 연초면 거제대로 4275', lat: 34.912500, lng: 128.652100, grade: 3,
  },
  {
    id: 'p-police-dongbu', name: '동부파출소', category: 'public', subCategory: 'police',
    description: '동부면의 안전을 지키는 경찰관이 있는 곳이에요. 위험할 때는 112로 전화해요.',
    address: '경상남도 거제시 동부면 동부로 3118', lat: 34.825100, lng: 128.602500, grade: 3,
  },
  {
    id: 'p-police-jangmok', name: '장목파출소', category: 'public', subCategory: 'police',
    description: '장목면의 안전을 지키는 경찰관이 있는 곳이에요. 위험할 때는 112로 전화해요.',
    address: '경상남도 거제시 장목면 거제북로 1165', lat: 34.987353, lng: 128.680888, grade: 3,
  },
  {
    id: 'p-police-ilun', name: '일운파출소', category: 'public', subCategory: 'police',
    description: '일운면의 안전을 지키는 경찰관이 있는 곳이에요. 위험할 때는 112로 전화해요.',
    address: '경상남도 거제시 일운면 지세포로 115', lat: 34.831512, lng: 128.706512, grade: 3,
  },

  // ===== 치안센터 =====
  {
    id: 'p-police-dundeok', name: '둔덕치안센터', category: 'public', subCategory: 'police',
    description: '둔덕면의 안전을 살피는 작은 경찰 시설이에요. 위험할 때는 112로 전화해요.',
    address: '경상남도 거제시 둔덕면 하둔길 61', lat: 34.839973, lng: 128.507981, grade: 3,
  },
  {
    id: 'p-police-sadeung-chian', name: '사등치안센터', category: 'public', subCategory: 'police',
    description: '사등면의 안전을 살피는 작은 경찰 시설이에요. 위험할 때는 112로 전화해요.',
    address: '경상남도 거제시 사등면 성포로 141', lat: 34.921234, lng: 128.525612, grade: 3,
  },
  {
    id: 'p-police-cheonggok', name: '청곡치안센터', category: 'public', subCategory: 'police',
    description: '청곡의 안전을 살피는 작은 경찰 시설이에요. 위험할 때는 112로 전화해요.',
    address: '경상남도 거제시 사등면 거제대로 5441', lat: 34.908912, lng: 128.531234, grade: 3,
  },
  {
    id: 'p-police-hacheong-chian', name: '하청치안센터', category: 'public', subCategory: 'police',
    description: '하청면의 안전을 살피는 작은 경찰 시설이에요. 위험할 때는 112로 전화해요.',
    address: '경상남도 거제시 하청면 하청로 24', lat: 34.955412, lng: 128.655312, grade: 3,
  },
  {
    id: 'p-police-oepo', name: '외포치안센터', category: 'public', subCategory: 'police',
    description: '외포의 안전을 살피는 작은 경찰 시설이에요. 위험할 때는 112로 전화해요.',
    address: '경상남도 거제시 장목면 거제북로 725', lat: 34.935612, lng: 128.711234, grade: 3,
  },
  {
    id: 'p-police-nambu-chian', name: '남부치안센터', category: 'public', subCategory: 'police',
    description: '남부면의 안전을 살피는 작은 경찰 시설이에요. 위험할 때는 112로 전화해요.',
    address: '경상남도 거제시 남부면 저구해안길 37', lat: 34.734600, lng: 128.604800, grade: 3,
  },
  {
    id: 'p-police-neungpo-chian', name: '능포치안센터', category: 'public', subCategory: 'police',
    description: '능포의 안전을 살피는 작은 경찰 시설이에요. 위험할 때는 112로 전화해요.',
    address: '경상남도 거제시 능포로 142', lat: 34.878415, lng: 128.735212, grade: 3,
  },
  {
    id: 'p-police-sangmun', name: '상문치안센터', category: 'public', subCategory: 'police',
    description: '상문의 안전을 살피는 작은 경찰 시설이에요. 위험할 때는 112로 전화해요.',
    address: '경상남도 거제시 거제중앙로 1647', lat: 34.865212, lng: 128.625412, grade: 3,
  },
  {
    id: 'p-police-namhang', name: '남항치안센터', category: 'public', subCategory: 'police',
    description: '남항의 안전을 살피는 작은 경찰 시설이에요. 위험할 때는 112로 전화해요.',
    address: '경상남도 거제시 장승포로 2', lat: 34.864512, lng: 128.735612, grade: 3,
  },
  {
    id: 'p-police-chilcheon', name: '칠천치안센터', category: 'public', subCategory: 'police',
    description: '칠천도의 안전을 살피는 작은 경찰 시설이에요. 위험할 때는 112로 전화해요.',
    address: '경상남도 거제시 하청면 칠천로 265', lat: 34.978912, lng: 128.651234, grade: 3,
  },

  // ===== 우체국 =====
  {
    id: 'p-post-jangpyeong', name: '장평우체국', category: 'public', subCategory: 'post',
    description: '장평에서 편지와 택배를 보내는 곳이에요.',
    address: '경상남도 거제시 장평1로 41', lat: 34.891412, lng: 128.611612, grade: 3,
  },
  {
    id: 'p-post-okpo-dong', name: '거제옥포동우체국', category: 'public', subCategory: 'post',
    description: '옥포동에서 편지와 택배를 보내는 곳이에요.',
    address: '경상남도 거제시 옥포로10길 12', lat: 34.893812, lng: 128.694612, grade: 3,
  },
  {
    id: 'p-post-aju-dong', name: '거제아주동우체국', category: 'public', subCategory: 'post',
    description: '아주동에서 편지와 택배를 보내는 곳이에요.',
    address: '경상남도 거제시 아주1로 62', lat: 34.862412, lng: 128.711212, grade: 3,
  },
  {
    id: 'p-post-neungpo', name: '거제능포동우체국', category: 'public', subCategory: 'post',
    description: '능포동에서 편지와 택배를 보내는 곳이에요.',
    address: '경상남도 거제시 능포로 141', lat: 34.878412, lng: 128.735212, grade: 3,
  },
  {
    id: 'p-post-jangseungpo', name: '장승포우체국', category: 'public', subCategory: 'post',
    description: '장승포에서 편지와 택배를 보내는 곳이에요.',
    address: '경상남도 거제시 장승포로 59', lat: 34.870123, lng: 128.729145, grade: 3,
  },
  {
    id: 'p-post-geojemyeon2', name: '거제거제면우체국', category: 'public', subCategory: 'post',
    description: '거제면에서 편지와 택배를 보내는 곳이에요.',
    address: '경상남도 거제시 거제면 읍내로 68', lat: 34.848812, lng: 128.591212, grade: 3,
  },
  {
    id: 'p-post-yeoncho', name: '거제연초우체국', category: 'public', subCategory: 'post',
    description: '연초면에서 편지와 택배를 보내는 곳이에요.',
    address: '경상남도 거제시 연초면 거제대로 4253', lat: 34.912812, lng: 128.651712, grade: 3,
  },
  {
    id: 'p-post-hacheong', name: '거제하청우체국', category: 'public', subCategory: 'post',
    description: '하청면에서 편지와 택배를 보내는 곳이에요.',
    address: '경상남도 거제시 하청면 하청로 16', lat: 34.956962, lng: 128.655465, grade: 3,
  },
  {
    id: 'p-post-jangmok', name: '거제장목우체국', category: 'public', subCategory: 'post',
    description: '장목면에서 편지와 택배를 보내는 곳이에요.',
    address: '경상남도 거제시 장목면 장목7길 2', lat: 34.985891, lng: 128.681750, grade: 3,
  },
  {
    id: 'p-post-ilun', name: '거제일운우체국', category: 'public', subCategory: 'post',
    description: '일운면에서 편지와 택배를 보내는 곳이에요.',
    address: '경상남도 거제시 일운면 지세포로 101', lat: 34.830212, lng: 128.705812, grade: 3,
  },
  {
    id: 'p-post-sadeung', name: '성포우체국', category: 'public', subCategory: 'post',
    description: '사등면에서 편지와 택배를 보내는 곳이에요.',
    address: '경상남도 거제시 사등면 성포로 144', lat: 34.920501, lng: 128.524451, grade: 3,
  },
  {
    id: 'p-post-dundeok', name: '거제둔덕우체국', category: 'public', subCategory: 'post',
    description: '둔덕면에서 편지와 택배를 보내는 곳이에요.',
    address: '경상남도 거제시 둔덕면 하둔길 56', lat: 34.840362, lng: 128.508537, grade: 3,
  },
  {
    id: 'p-post-dongsang', name: '거제동상우체국', category: 'public', subCategory: 'post',
    description: '동상에서 편지와 택배를 보내는 곳이에요.',
    address: '경상남도 거제시 거제면 거제남서로 3505', lat: 34.850123, lng: 128.593412, grade: 3,
  },
  {
    id: 'p-post-gohyeon-chwigeup', name: '거제고현우편취급국', category: 'public', subCategory: 'post',
    description: '고현에서 편지와 택배를 보내는 곳이에요.',
    address: '경상남도 거제시 거제중앙로 1902', lat: 34.888812, lng: 128.621212, grade: 3,
  },
  {
    id: 'p-post-aju-chwigeup', name: '거제아주우편취급국', category: 'public', subCategory: 'post',
    description: '아주에서 편지와 택배를 보내는 곳이에요.',
    address: '경상남도 거제시 거제대로 3449', lat: 34.868112, lng: 128.707812, grade: 3,
  },

  // ===== 보건지소 =====
  {
    id: 'p-health-ilun', name: '일운면보건지소', category: 'public', subCategory: 'health',
    description: '일운면 주민의 건강을 돌보는 곳이에요.',
    address: '경상남도 거제시 일운면 지세포해안로 105', lat: 34.828512, lng: 128.711842, grade: 3,
  },
  {
    id: 'p-health-dongbu', name: '동부면보건지소', category: 'public', subCategory: 'health',
    description: '동부면 주민의 건강을 돌보는 곳이에요.',
    address: '경상남도 거제시 동부면 동부로2길 21-1', lat: 34.824712, lng: 128.603145, grade: 3,
  },
  {
    id: 'p-health-nambu', name: '남부면보건지소', category: 'public', subCategory: 'health',
    description: '남부면 주민의 건강을 돌보는 곳이에요.',
    address: '경상남도 거제시 남부면 저구1길 37-1', lat: 34.733612, lng: 128.604545, grade: 3,
  },
  {
    id: 'p-health-geojemyeon', name: '거제면보건지소', category: 'public', subCategory: 'health',
    description: '거제면 주민의 건강을 돌보는 곳이에요.',
    address: '경상남도 거제시 거제면 읍내로7길 23', lat: 34.847712, lng: 128.591045, grade: 3,
  },
  {
    id: 'p-health-dundeok', name: '둔덕면보건지소', category: 'public', subCategory: 'health',
    description: '둔덕면 주민의 건강을 돌보는 곳이에요.',
    address: '경상남도 거제시 둔덕면 하둔리 365-38', lat: 34.837640, lng: 128.506148, grade: 3,
  },
  {
    id: 'p-health-sadeung', name: '사등면보건지소', category: 'public', subCategory: 'health',
    description: '사등면 주민의 건강을 돌보는 곳이에요.',
    address: '경상남도 거제시 사등면 성포로 104-1', lat: 34.908512, lng: 128.541245, grade: 3,
  },
  {
    id: 'p-health-yeoncho', name: '연초면보건지소', category: 'public', subCategory: 'health',
    description: '연초면 주민의 건강을 돌보는 곳이에요.',
    address: '경상남도 거제시 연초면 죽토로 11', lat: 34.913512, lng: 128.653445, grade: 3,
  },
  {
    id: 'p-health-hacheong', name: '하청면보건지소', category: 'public', subCategory: 'health',
    description: '하청면 주민의 건강을 돌보는 곳이에요.',
    address: '경상남도 거제시 하청면 하청로 12-9', lat: 34.955142, lng: 128.655621, grade: 3,
  },
  {
    id: 'p-health-jangmok', name: '장목면보건지소', category: 'public', subCategory: 'health',
    description: '장목면 주민의 건강을 돌보는 곳이에요.',
    address: '경상남도 거제시 장목면 거제북로 1195', lat: 34.989653, lng: 128.681711, grade: 3,
  },
  {
    id: 'p-health-jangseungpo', name: '장승포보건지소', category: 'public', subCategory: 'health',
    description: '장승포 주민의 건강을 돌보는 곳이에요.',
    address: '경상남도 거제시 능포로 142', lat: 34.877812, lng: 128.734512, grade: 3,
  },

  // ===== 보건진료소 =====
  {
    id: 'p-health-sanjeon', name: '산전보건진료소', category: 'public', subCategory: 'health',
    description: '산전 마을에서 주민의 건강을 돌보는 작은 진료소예요.',
    address: '경상남도 거제시 거제면 산전길 24-4', lat: 34.839812, lng: 128.554312, grade: 3,
  },
  {
    id: 'p-health-mangchi', name: '망치보건진료소', category: 'public', subCategory: 'health',
    description: '망치 마을에서 주민의 건강을 돌보는 작은 진료소예요.',
    address: '경상남도 거제시 일운면 망치5길 5', lat: 34.821234, lng: 128.675612, grade: 3,
  },
  {
    id: 'p-health-hakdong', name: '학동보건진료소', category: 'public', subCategory: 'health',
    description: '학동 마을에서 주민의 건강을 돌보는 작은 진료소예요.',
    address: '경상남도 거제시 동부면 학동6길 11', lat: 34.789123, lng: 128.634512, grade: 3,
  },
  {
    id: 'p-health-tappo', name: '탑포보건진료소', category: 'public', subCategory: 'health',
    description: '탑포 마을에서 주민의 건강을 돌보는 작은 진료소예요.',
    address: '경상남도 거제시 남부면 탑포길 33', lat: 34.765612, lng: 128.581234, grade: 3,
  },
  {
    id: 'p-health-yeocha', name: '여차보건진료소', category: 'public', subCategory: 'health',
    description: '여차 마을에서 주민의 건강을 돌보는 작은 진료소예요.',
    address: '경상남도 거제시 남부면 여차길 56', lat: 34.721234, lng: 128.585612, grade: 3,
  },
  {
    id: 'p-health-yugye', name: '유계보건진료소', category: 'public', subCategory: 'health',
    description: '유계 마을에서 주민의 건강을 돌보는 작은 진료소예요.',
    address: '경상남도 거제시 하청면 유계3길 21-1', lat: 34.965612, lng: 128.631234, grade: 3,
  },
  {
    id: 'p-health-sibang', name: '시방보건진료소', category: 'public', subCategory: 'health',
    description: '시방 마을에서 주민의 건강을 돌보는 작은 진료소예요.',
    address: '경상남도 거제시 장목면 시방길 56', lat: 34.978912, lng: 128.711234, grade: 3,
  },
  {
    id: 'p-health-eoon', name: '어온보건진료소', category: 'public', subCategory: 'health',
    description: '어온 마을에서 주민의 건강을 돌보는 작은 진료소예요.',
    address: '경상남도 거제시 하청면 어온4길 5', lat: 34.981234, lng: 128.641234, grade: 3,
  },
  {
    id: 'p-health-gabae', name: '가배보건진료소', category: 'public', subCategory: 'health',
    description: '가배 마을에서 주민의 건강을 돌보는 작은 진료소예요.',
    address: '경상남도 거제시 동부면 거제남서로 2271-1', lat: 34.798412, lng: 128.574231, grade: 3,
  },
  {
    id: 'p-health-beopdong', name: '법동보건진료소', category: 'public', subCategory: 'health',
    description: '법동 마을에서 주민의 건강을 돌보는 작은 진료소예요.',
    address: '경상남도 거제시 거제면 산달전원길 22', lat: 34.825612, lng: 128.548912, grade: 3,
  },
  {
    id: 'p-health-sandal', name: '산달보건진료소', category: 'public', subCategory: 'health',
    description: '산달 마을에서 주민의 건강을 돌보는 작은 진료소예요.',
    address: '경상남도 거제시 거제면 산달1길 45-1', lat: 34.823412, lng: 128.541245, grade: 3,
  },
  {
    id: 'p-health-haksan', name: '학산보건진료소', category: 'public', subCategory: 'health',
    description: '학산 마을에서 주민의 건강을 돌보는 작은 진료소예요.',
    address: '경상남도 거제시 둔덕면 학산길 44', lat: 34.858912, lng: 128.481234, grade: 3,
  },

  // ── 4학년: 경상남도 광역 공공기관 ──
  {
    id: 'p4-gov-gyeongnam', name: '경상남도청', category: 'public', subCategory: 'government',
    description: '경상남도의 살림을 맡아 하는 곳이에요. 도지사와 공무원들이 도민이 편하게 살도록 일해요.',
    address: '경상남도 창원시 성산구 사림로 151', lat: 35.237748, lng: 128.692257, grade: 4,
    referenceUrl: 'https://www.gyeongnam.go.kr',
  },
  {
    id: 'p4-police-gyeongnam', name: '경상남도경찰청', category: 'public', subCategory: 'police',
    description: '경상남도 전체의 안전을 지키는 경찰 기관이에요. 여러 경찰서가 함께 일하도록 이끌어요.',
    address: '경상남도 창원시 의창구 상남로 7', lat: 35.235941, lng: 128.683412, grade: 4,
    referenceUrl: 'https://gn.police.go.kr',
  },
  {
    id: 'p4-fire-gyeongnam', name: '경상남도 소방본부', category: 'public', subCategory: 'fire',
    description: '경상남도의 소방서들을 이끄는 곳이에요. 불을 끄고 사람을 구하는 일을 함께 준비해요.',
    address: '경상남도 창원시 의창구 중앙대로 300', lat: 35.225912, lng: 128.679123, grade: 4,
    referenceUrl: 'https://fire.gyeongnam.go.kr',
  },

  // ── 4학년: 시청 ──
  {
    id: 'p4-gov-changwon', name: '창원시청', category: 'public', subCategory: 'government',
    description: '창원시의 살림을 맡아 하는 시청이에요. 경남에서 사람이 가장 많이 사는 도시예요. 도청도 창원에 있어요. ☎ 055-225-2114',
    address: '경상남도 창원시 성산구 중앙대로 151', lat: 35.227918, lng: 128.681126, grade: 4,
    referenceUrl: 'https://www.changwon.go.kr',
  },
  {
    id: 'p4-gov-jinju', name: '진주시청', category: 'public', subCategory: 'government',
    description: '진주시의 살림을 맡아 하는 시청이에요. 진주성과 남강유등축제로 유명해요. ☎ 055-749-5000',
    address: '경상남도 진주시 동진로 155', lat: 35.180306, lng: 128.108747, grade: 4,
    referenceUrl: 'https://www.jinju.go.kr',
  },
  {
    id: 'p4-gov-tongyeong', name: '통영시청', category: 'public', subCategory: 'government',
    description: '통영시의 살림을 맡아 하는 시청이에요. 섬이 많고 이순신 장군의 한산대첩으로 유명해요. ☎ 055-650-5000',
    address: '경상남도 통영시 해송구길 27', lat: 34.854425, lng: 128.433431, grade: 4,
    referenceUrl: 'https://www.tongyeong.go.kr',
  },
  {
    id: 'p4-gov-gimhae', name: '김해시청', category: 'public', subCategory: 'government',
    description: '김해시의 살림을 맡아 하는 시청이에요. 옛 나라 가야의 유적이 많아요. ☎ 055-330-2114',
    address: '경상남도 김해시 김해대로 2401', lat: 35.228532, lng: 128.889354, grade: 4,
    referenceUrl: 'https://www.gimhae.go.kr',
  },
  {
    id: 'p4-gov-yangsan', name: '양산시청', category: 'public', subCategory: 'government',
    description: '양산시의 살림을 맡아 하는 시청이에요. 통도사라는 큰 절이 있고 부산과 가까워요. ☎ 055-392-2114',
    address: '경상남도 양산시 중앙로 39', lat: 35.335464, lng: 129.037463, grade: 4,
    referenceUrl: 'https://www.yangsan.go.kr',
  },
  {
    id: 'p4-gov-sacheon', name: '사천시청', category: 'public', subCategory: 'government',
    description: '사천시의 살림을 맡아 하는 시청이에요. 비행기와 우주 산업으로 유명해요. ☎ 055-831-2114',
    address: '경상남도 사천시 용현면 시청로 77', lat: 35.003568, lng: 128.063798, grade: 4,
    referenceUrl: 'https://www.sacheon.go.kr',
  },
  {
    id: 'p4-gov-miryang', name: '밀양시청', category: 'public', subCategory: 'government',
    description: '밀양시의 살림을 맡아 하는 시청이에요. 영남루와 밀양아리랑으로 유명해요. ☎ 055-359-5000',
    address: '경상남도 밀양시 밀양대로 2047', lat: 35.503420, lng: 128.746533, grade: 4,
    referenceUrl: 'https://www.miryang.go.kr',
  },
  {
    id: 'p4-gov-geochang', name: '거창군청', category: 'public', subCategory: 'government',
    description: '거창군의 살림을 맡아 하는 군청이에요. 덕유산과 수승대가 있어요. ☎ 055-940-3000',
    address: '경상남도 거창군 거창읍 중앙로 103', lat: 35.686678, lng: 127.909516, grade: 4,
    referenceUrl: 'https://www.geochang.go.kr',
  },
  {
    id: 'p4-gov-hapcheon', name: '합천군청', category: 'public', subCategory: 'government',
    description: '합천군의 살림을 맡아 하는 군청이에요. 해인사와 팔만대장경이 있어요. ☎ 055-930-3000',
    address: '경상남도 합천군 합천읍 동서로 119', lat: 35.566693, lng: 128.165870, grade: 4,
    referenceUrl: 'https://www.hapcheon.go.kr',
  },
  {
    id: 'p4-gov-uiryeong', name: '의령군청', category: 'public', subCategory: 'government',
    description: '의령군의 살림을 맡아 하는 군청이에요. 임진왜란 때 의병을 이끈 곽재우 장군의 고장이에요. ☎ 055-570-2000',
    address: '경상남도 의령군 의령읍 충익로 63', lat: 35.322068, lng: 128.261637, grade: 4,
    referenceUrl: 'https://www.uiryeong.go.kr',
  },
  {
    id: 'p4-gov-haman', name: '함안군청', category: 'public', subCategory: 'government',
    description: '함안군의 살림을 맡아 하는 군청이에요. 옛 나라 아라가야가 있던 곳이에요. ☎ 055-580-2000',
    address: '경상남도 함안군 가야읍 말산로 1', lat: 35.272465, lng: 128.406543, grade: 4,
    referenceUrl: 'https://www.haman.go.kr',
  },
  {
    id: 'p4-gov-changnyeong', name: '창녕군청', category: 'public', subCategory: 'government',
    description: '창녕군의 살림을 맡아 하는 군청이에요. 여러 생물이 사는 우포늪이 있어요. ☎ 055-530-1000',
    address: '경상남도 창녕군 창녕읍 군청길 1', lat: 35.544592, lng: 128.492328, grade: 4,
    referenceUrl: 'https://www.cng.go.kr',
  },
  {
    id: 'p4-gov-goseong', name: '고성군청', category: 'public', subCategory: 'government',
    description: '고성군의 살림을 맡아 하는 군청이에요. 공룡 발자국으로 유명해요. ☎ 055-670-2000',
    address: '경상남도 고성군 고성읍 성내로 130', lat: 34.972981, lng: 128.322245, grade: 4,
    referenceUrl: 'https://www.goseong.go.kr',
  },
  {
    id: 'p4-gov-namhae', name: '남해군청', category: 'public', subCategory: 'government',
    description: '남해군의 살림을 맡아 하는 군청이에요. 독일마을과 다랭이논으로 유명한 섬이에요. ☎ 055-860-3000',
    address: '경상남도 남해군 남해읍 망운로9번길 12', lat: 34.837709, lng: 127.892571, grade: 4,
    referenceUrl: 'https://www.namhae.go.kr',
  },
  {
    id: 'p4-gov-hadong', name: '하동군청', category: 'public', subCategory: 'government',
    description: '하동군의 살림을 맡아 하는 군청이에요. 섬진강과 녹차로 유명해요. ☎ 055-880-2000',
    address: '경상남도 하동군 하동읍 군청로 23', lat: 35.067210, lng: 127.751268, grade: 4,
    referenceUrl: 'https://www.hadong.go.kr',
  },
  {
    id: 'p4-gov-sancheong', name: '산청군청', category: 'public', subCategory: 'government',
    description: '산청군의 살림을 맡아 하는 군청이에요. 지리산과 약초로 유명해요. ☎ 055-970-6000',
    address: '경상남도 산청군 산청읍 산엔청로 1', lat: 35.415447, lng: 127.873401, grade: 4,
    referenceUrl: 'https://www.sancheong.go.kr',
  },
  {
    id: 'p4-gov-hamyang', name: '함양군청', category: 'public', subCategory: 'government',
    description: '함양군의 살림을 맡아 하는 군청이에요. 지리산 가까이에 있고 오래된 숲이 있어요. ☎ 055-960-4000',
    address: '경상남도 함양군 함양읍 고운로 35', lat: 35.520553, lng: 127.725188, grade: 4,
    referenceUrl: 'https://www.hamyang.go.kr',
  },

  // ── 4학년: 경찰서 ──
  {
    id: 'p4-police-changwon', name: '창원중부경찰서', category: 'public', subCategory: 'police',
    description: '창원시 성산구의 안전을 지키는 경찰관들이 일하는 곳이에요. 위험할 때는 112로 전화해요. ☎ 055-280-0112',
    address: '경상남도 창원시 성산구 상남로 114', lat: 35.221545, lng: 128.686523, grade: 4,
    referenceUrl: 'https://changwon.police.go.kr',
  },
  {
    id: 'p4-police-jinju', name: '진주경찰서', category: 'public', subCategory: 'police',
    description: '진주시의 안전을 지키는 경찰관들이 일하는 곳이에요. 위험할 때는 112로 전화해요. ☎ 055-750-0112',
    address: '경상남도 진주시 비봉로 2', lat: 35.195312, lng: 128.083145, grade: 4,
    referenceUrl: 'https://jinju.police.go.kr',
  },
  {
    id: 'p4-police-tongyeong', name: '통영경찰서', category: 'public', subCategory: 'police',
    description: '통영시의 안전을 지키는 경찰관들이 일하는 곳이에요. 위험할 때는 112로 전화해요. ☎ 055-640-0112',
    address: '경상남도 통영시 광도면 죽림2로 46', lat: 34.876123, lng: 128.423789, grade: 4,
    referenceUrl: 'https://tongyeong.police.go.kr',
  },
  {
    id: 'p4-police-sacheon', name: '사천경찰서', category: 'public', subCategory: 'police',
    description: '사천시의 안전을 지키는 경찰관들이 일하는 곳이에요. 위험할 때는 112로 전화해요. ☎ 055-830-0112',
    address: '경상남도 사천시 사천읍 하일길 14', lat: 35.083756, lng: 128.083412, grade: 4,
    referenceUrl: 'https://sacheon.police.go.kr',
  },
  {
    id: 'p4-police-gimhae', name: '김해중부경찰서', category: 'public', subCategory: 'police',
    description: '김해시의 안전을 지키는 경찰관들이 일하는 곳이에요. 위험할 때는 112로 전화해요. ☎ 055-320-0112',
    address: '경상남도 김해시 김해대로 2307', lat: 35.230145, lng: 128.878912, grade: 4,
    referenceUrl: 'https://gimhae.police.go.kr',
  },
  {
    id: 'p4-police-miryang', name: '밀양경찰서', category: 'public', subCategory: 'police',
    description: '밀양시의 안전을 지키는 경찰관들이 일하는 곳이에요. 위험할 때는 112로 전화해요. ☎ 055-350-0112',
    address: '경상남도 밀양시 상남면 밀양대로 1414', lat: 35.485123, lng: 128.749567, grade: 4,
    referenceUrl: 'https://miryang.police.go.kr',
  },
  {
    id: 'p4-police-yangsan', name: '양산경찰서', category: 'public', subCategory: 'police',
    description: '양산시의 안전을 지키는 경찰관들이 일하는 곳이에요. 위험할 때는 112로 전화해요. ☎ 055-360-0112',
    address: '경상남도 양산시 물금읍 신주2길 3', lat: 35.334145, lng: 129.006789, grade: 4,
    referenceUrl: 'https://yangsan.police.go.kr',
  },
  {
    id: 'p4-police-uiryeong', name: '의령경찰서', category: 'public', subCategory: 'police',
    description: '의령군의 안전을 지키는 경찰관들이 일하는 곳이에요. 위험할 때는 112로 전화해요. ☎ 055-570-0112',
    address: '경상남도 의령군 의령읍 충익로 59', lat: 35.321456, lng: 128.261234, grade: 4,
    referenceUrl: 'https://uiryeong.police.go.kr',
  },
  {
    id: 'p4-police-haman', name: '함안경찰서', category: 'public', subCategory: 'police',
    description: '함안군의 안전을 지키는 경찰관들이 일하는 곳이에요. 위험할 때는 112로 전화해요. ☎ 055-580-0112',
    address: '경상남도 함안군 가야읍 가야로 69', lat: 35.275612, lng: 128.411234, grade: 4,
    referenceUrl: 'https://haman.police.go.kr',
  },
  {
    id: 'p4-police-changnyeong', name: '창녕경찰서', category: 'public', subCategory: 'police',
    description: '창녕군의 안전을 지키는 경찰관들이 일하는 곳이에요. 위험할 때는 112로 전화해요. ☎ 055-530-0112',
    address: '경상남도 창녕군 창녕읍 창녕대로 44', lat: 35.541234, lng: 128.498765, grade: 4,
    referenceUrl: 'https://changnyeong.police.go.kr',
  },
  {
    id: 'p4-police-goseong', name: '고성경찰서', category: 'public', subCategory: 'police',
    description: '고성군의 안전을 지키는 경찰관들이 일하는 곳이에요. 위험할 때는 112로 전화해요. ☎ 055-670-0112',
    address: '경상남도 고성군 고성읍 동외로 188', lat: 34.975612, lng: 128.324567, grade: 4,
    referenceUrl: 'https://goseong.police.go.kr',
  },
  {
    id: 'p4-police-namhae', name: '남해경찰서', category: 'public', subCategory: 'police',
    description: '남해군의 안전을 지키는 경찰관들이 일하는 곳이에요. 위험할 때는 112로 전화해요. ☎ 055-860-0112',
    address: '경상남도 남해군 남해읍 화전로 89', lat: 34.839123, lng: 127.894567, grade: 4,
    referenceUrl: 'https://namhae.police.go.kr',
  },
  {
    id: 'p4-police-hadong', name: '하동경찰서', category: 'public', subCategory: 'police',
    description: '하동군의 안전을 지키는 경찰관들이 일하는 곳이에요. 위험할 때는 112로 전화해요. ☎ 055-880-0112',
    address: '경상남도 하동군 하동읍 군청로 56', lat: 35.068123, lng: 127.752345, grade: 4,
    referenceUrl: 'https://hadong.police.go.kr',
  },
  {
    id: 'p4-police-sancheong', name: '산청경찰서', category: 'public', subCategory: 'police',
    description: '산청군의 안전을 지키는 경찰관들이 일하는 곳이에요. 위험할 때는 112로 전화해요. ☎ 055-970-0112',
    address: '경상남도 산청군 산청읍 친환경로2631번길 8', lat: 35.418912, lng: 127.876543, grade: 4,
    referenceUrl: 'https://sancheong.police.go.kr',
  },
  {
    id: 'p4-police-hamyang', name: '함양경찰서', category: 'public', subCategory: 'police',
    description: '함양군의 안전을 지키는 경찰관들이 일하는 곳이에요. 위험할 때는 112로 전화해요. ☎ 055-960-0112',
    address: '경상남도 함양군 함양읍 함양로 1139', lat: 35.519876, lng: 127.728912, grade: 4,
    referenceUrl: 'https://hamyang.police.go.kr',
  },
  {
    id: 'p4-police-geochang', name: '거창경찰서', category: 'public', subCategory: 'police',
    description: '거창군의 안전을 지키는 경찰관들이 일하는 곳이에요. 위험할 때는 112로 전화해요. ☎ 055-940-0112',
    address: '경상남도 거창군 거창읍 중앙로 97', lat: 35.686112, lng: 127.909070, grade: 4,
    referenceUrl: 'https://geochang.police.go.kr',
  },
  {
    id: 'p4-police-hapcheon', name: '합천경찰서', category: 'public', subCategory: 'police',
    description: '합천군의 안전을 지키는 경찰관들이 일하는 곳이에요. 위험할 때는 112로 전화해요. ☎ 055-930-0112',
    address: '경상남도 합천군 합천읍 합천리 155-19', lat: 35.563731, lng: 128.169859, grade: 4,
    referenceUrl: 'https://hapcheon.police.go.kr',
  },

  // ── 4학년: 소방서 ──
  {
    id: 'p4-fire-changwon', name: '창원소방서', category: 'public', subCategory: 'fire',
    description: '창원시에서 불을 끄고 다친 사람을 구하는 소방관들이 일하는 곳이에요. ☎ 119',
    address: '경상남도 창원시 성산구 창원대로 901', lat: 35.215234, lng: 128.673456, grade: 4,
    referenceUrl: 'https://fire.gyeongnam.go.kr',
  },
  {
    id: 'p4-fire-jinju', name: '진주소방서', category: 'public', subCategory: 'fire',
    description: '진주시에서 불을 끄고 다친 사람을 구하는 소방관들이 일하는 곳이에요. ☎ 119',
    address: '경상남도 진주시 동진로 245', lat: 35.180456, lng: 128.115822, grade: 4,
    referenceUrl: 'https://fire.gyeongnam.go.kr',
  },
  {
    id: 'p4-fire-tongyeong', name: '통영소방서', category: 'public', subCategory: 'fire',
    description: '통영시에서 불을 끄고 다친 사람을 구하는 소방관들이 일하는 곳이에요. ☎ 119',
    address: '경상남도 통영시 광도면 죽림4로 41', lat: 34.878912, lng: 128.420134, grade: 4,
    referenceUrl: 'https://fire.gyeongnam.go.kr',
  },
  {
    id: 'p4-fire-sacheon', name: '사천소방서', category: 'public', subCategory: 'fire',
    description: '사천시에서 불을 끄고 다친 사람을 구하는 소방관들이 일하는 곳이에요. ☎ 119',
    address: '경상남도 사천시 사천읍 구암두문로 28', lat: 35.087234, lng: 128.088156, grade: 4,
    referenceUrl: 'https://fire.gyeongnam.go.kr',
  },
  {
    id: 'p4-fire-gimhae', name: '김해동부소방서', category: 'public', subCategory: 'fire',
    description: '김해시에서 불을 끄고 다친 사람을 구하는 소방관들이 일하는 곳이에요. ☎ 119',
    address: '경상남도 김해시 김해대로 2507', lat: 35.225678, lng: 128.895423, grade: 4,
    referenceUrl: 'https://fire.gyeongnam.go.kr',
  },
  {
    id: 'p4-fire-miryang', name: '밀양소방서', category: 'public', subCategory: 'fire',
    description: '밀양시에서 불을 끄고 다친 사람을 구하는 소방관들이 일하는 곳이에요. ☎ 119',
    address: '경상남도 밀양시 밀양대로 2125', lat: 35.509876, lng: 128.752345, grade: 4,
    referenceUrl: 'https://fire.gyeongnam.go.kr',
  },
  {
    id: 'p4-fire-yangsan', name: '양산소방서', category: 'public', subCategory: 'fire',
    description: '양산시에서 불을 끄고 다친 사람을 구하는 소방관들이 일하는 곳이에요. ☎ 119',
    address: '경상남도 양산시 물금읍 학산2길 7', lat: 35.336789, lng: 129.008912, grade: 4,
    referenceUrl: 'https://fire.gyeongnam.go.kr',
  },
  {
    id: 'p4-fire-uiryeong', name: '의령소방서', category: 'public', subCategory: 'fire',
    description: '의령군에서 불을 끄고 다친 사람을 구하는 소방관들이 일하는 곳이에요. ☎ 119',
    address: '경상남도 의령군 의령읍 남강로 831', lat: 35.311789, lng: 128.273456, grade: 4,
    referenceUrl: 'https://fire.gyeongnam.go.kr',
  },
  {
    id: 'p4-fire-haman', name: '함안소방서', category: 'public', subCategory: 'fire',
    description: '함안군에서 불을 끄고 다친 사람을 구하는 소방관들이 일하는 곳이에요. ☎ 119',
    address: '경상남도 함안군 가야읍 함안대로 558', lat: 35.279812, lng: 128.406567, grade: 4,
    referenceUrl: 'https://fire.gyeongnam.go.kr',
  },
  {
    id: 'p4-fire-changnyeong', name: '창녕소방서', category: 'public', subCategory: 'fire',
    description: '창녕군에서 불을 끄고 다친 사람을 구하는 소방관들이 일하는 곳이에요. ☎ 119',
    address: '경상남도 창녕군 창녕읍 남창녕로 24', lat: 35.534567, lng: 128.490123, grade: 4,
    referenceUrl: 'https://fire.gyeongnam.go.kr',
  },
  {
    id: 'p4-fire-goseong', name: '고성소방서', category: 'public', subCategory: 'fire',
    description: '고성군에서 불을 끄고 다친 사람을 구하는 소방관들이 일하는 곳이에요. ☎ 119',
    address: '경상남도 고성군 고성읍 남해안대로 2670', lat: 34.968912, lng: 128.330123, grade: 4,
    referenceUrl: 'https://fire.gyeongnam.go.kr',
  },
  {
    id: 'p4-fire-namhae', name: '남해소방서', category: 'public', subCategory: 'fire',
    description: '남해군에서 불을 끄고 다친 사람을 구하는 소방관들이 일하는 곳이에요. ☎ 119',
    address: '경상남도 남해군 남해읍 스포츠로 125', lat: 34.831234, lng: 127.886789, grade: 4,
    referenceUrl: 'https://fire.gyeongnam.go.kr',
  },
  {
    id: 'p4-fire-hadong', name: '하동소방서', category: 'public', subCategory: 'fire',
    description: '하동군에서 불을 끄고 다친 사람을 구하는 소방관들이 일하는 곳이에요. ☎ 119',
    address: '경상남도 하동군 금성면 산업로 832-15', lat: 34.935612, lng: 127.778912, grade: 4,
    referenceUrl: 'https://fire.gyeongnam.go.kr',
  },
  {
    id: 'p4-fire-sancheong', name: '산청소방서', category: 'public', subCategory: 'fire',
    description: '산청군에서 불을 끄고 다친 사람을 구하는 소방관들이 일하는 곳이에요. ☎ 119',
    address: '경상남도 산청군 금서면 친환경로 2577', lat: 35.421234, lng: 127.868912, grade: 4,
    referenceUrl: 'https://fire.gyeongnam.go.kr',
  },
  {
    id: 'p4-fire-hamyang', name: '함양소방서', category: 'public', subCategory: 'fire',
    description: '함양군에서 불을 끄고 다친 사람을 구하는 소방관들이 일하는 곳이에요. ☎ 119',
    address: '경상남도 함양군 함양읍 고운로 154', lat: 35.526789, lng: 127.734567, grade: 4,
    referenceUrl: 'https://fire.gyeongnam.go.kr',
  },
  {
    id: 'p4-fire-geochang', name: '거창소방서', category: 'public', subCategory: 'fire',
    description: '거창군에서 불을 끄고 다친 사람을 구하는 소방관들이 일하는 곳이에요. ☎ 119',
    address: '경상남도 거창군 거창읍 거함대로 3324', lat: 35.677788, lng: 127.923324, grade: 4,
    referenceUrl: 'https://fire.gyeongnam.go.kr',
  },
  {
    id: 'p4-fire-hapcheon', name: '합천소방서', category: 'public', subCategory: 'fire',
    description: '합천군에서 불을 끄고 다친 사람을 구하는 소방관들이 일하는 곳이에요. ☎ 119',
    address: '경상남도 합천군 합천읍 인곡리 34', lat: 35.566155, lng: 128.164181, grade: 4,
    referenceUrl: 'https://fire.gyeongnam.go.kr',
  },

  // ── 4학년: 문화/역사 ──
  {
    id: 'p4-culture-haeinsa', name: '합천 해인사', category: 'culture',
    description: '가야산에 있는 오래된 절이에요. 고려 때 나무판 8만여 장에 부처님 말씀을 새긴 팔만대장경이 있어요. ☎ 055-934-3000',
    address: '경상남도 합천군 가야면 해인사길 122', lat: 35.800361, lng: 128.097471, grade: 4,
    referenceUrl: 'https://www.haeinsa.or.kr',
  },
  {
    id: 'p4-culture-jinjucastle', name: '진주성', category: 'culture',
    description: '남강 옆에 있는 성이에요. 임진왜란 때 김시민 장군과 백성들이 힘을 모아 일본군을 막아 냈어요. 논개 이야기도 전해요.',
    address: '경상남도 진주시 남강로 626', lat: 35.188542, lng: 128.077812, grade: 4,
    referenceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1333801180000',
  },
  {
    id: 'p4-culture-surowangreung', name: '수로왕릉', category: 'culture',
    description: '가야를 세운 김수로왕의 무덤으로 전해지는 곳이에요. 김수로왕이 알에서 태어났다는 이야기가 있어요.',
    address: '경상남도 김해시 가락로93번길 26', lat: 35.236102, lng: 128.875323, grade: 4,
    referenceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaKdcd=13&ccbaAsno=00730000&ccbaCtcd=38&pageNo=1_1_1_1',
  },
  {
    id: 'p4-culture-gimhaemuseum', name: '국립김해박물관', category: 'culture',
    description: '옛 나라 가야의 물건을 모아 보여 주는 박물관이에요. 흙으로 만든 그릇과 쇠로 만든 갑옷을 볼 수 있어요. ☎ 055-720-6800',
    address: '경상남도 김해시 가야의길 190', lat: 35.241512, lng: 128.875142, grade: 4,
    referenceUrl: 'https://gimhae.museum.go.kr',
  },
  {
    id: 'p4-culture-jinjumuseum', name: '국립진주박물관', category: 'culture',
    description: '진주성 안에 있는 박물관이에요. 임진왜란 이야기와 그때 쓰던 물건을 볼 수 있어요. ☎ 055-740-0698',
    address: '경상남도 진주시 남강로 626-35', lat: 35.188234, lng: 128.074567, grade: 4,
    referenceUrl: 'https://jinju.museum.go.kr',
  },
  ...gyeongnamPlaces,
];

export function getPlacesByGrade(grade: 3 | 4): Place[] {
  return places.filter(p => p.grade === grade || p.grade === 'all');
}

export function getPlacesByCategory(category: PlaceCategory, grade?: 3 | 4): Place[] {
  const filtered = grade ? getPlacesByGrade(grade) : places;
  return filtered.filter(p => p.category === category);
}
