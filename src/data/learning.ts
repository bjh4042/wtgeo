// 낱말 풀이, 국가유산 나누기, 연표, 교통·통신 변화 자료

/** 설명 글에 나오는 어려운 낱말의 쉬운 뜻 */
export const GLOSSARY: Record<string, string> = {
  임진왜란: '1592년에 일본이 조선에 쳐들어와 일어난 전쟁이에요.',
  한국전쟁: '1950년 6월 25일에 시작된 전쟁으로, 6·25 전쟁이라고도 해요.',
  일제강점기: '1910년부터 1945년까지 일본이 우리나라를 강제로 다스리던 때예요.',
  청동기: '구리에 주석을 섞은 청동으로 도구를 만들어 쓰던 아주 먼 옛날이에요.',
  통일신라: '신라가 삼국을 통일한 뒤의 시대예요.',
  포로수용소: '전쟁에서 붙잡힌 군인들을 모아 두던 곳이에요.',
  봉수대: '낮에는 연기, 밤에는 불빛으로 급한 소식을 알리던 곳이에요.',
  왜성: '임진왜란 때 일본군이 우리나라에 쌓은 성이에요.',
  산성: '적을 막으려고 산에 쌓은 성이에요.',
  성곽: '적을 막으려고 흙이나 돌로 높이 쌓은 담이에요.',
  객사: '옛날에 나랏일로 온 관리가 묵던 집이에요.',
  관아: '옛날에 고을의 나랏일을 보던 곳으로, 지금의 시청과 비슷해요.',
  동헌: '고을의 사또가 일을 보던 건물이에요.',
  향교: '조선 시대에 나라에서 지방에 세운 학교예요.',
  서원: '조선 시대에 선비들이 공부하고 훌륭한 분을 기리던 곳이에요.',
  유배: '죄를 지은 사람을 먼 곳으로 보내 살게 하던 벌이에요.',
  지석묘: '고인돌의 다른 이름으로, 청동기 시대의 무덤이에요.',
  고인돌: '큰 돌을 받쳐 만든 청동기 시대의 무덤이에요.',
  고분군: '옛 무덤이 여러 개 모여 있는 곳이에요.',
  삼층석탑: '돌을 세 층으로 쌓아 만든 탑이에요.',
  탱화: '천이나 종이에 그려 절에 걸어 두는 불교 그림이에요.',
  불상: '부처님의 모습을 나무, 돌, 쇠 등으로 만든 것이에요.',
  명승: '경치가 뛰어나 나라에서 지정해 보호하는 곳이에요.',
  사적: '역사적으로 중요해 나라에서 지정해 보호하는 곳이에요.',
  유형문화재: '건물, 책, 그림처럼 모양이 있는 문화유산이에요.',
  보물: '역사나 예술의 가치가 커서 나라에서 지정한 문화유산이에요.',
  상록수림: '일 년 내내 잎이 푸른 나무가 모인 숲이에요.',
  도래지: '철새가 날아와 머무는 곳이에요.',
  해식동굴: '파도가 바위를 깎아 만든 동굴이에요.',
  기암절벽: '모양이 신기하고 아주 가파른 바위 벼랑이에요.',
  몽돌: '파도에 닳아 모가 없이 둥근 돌이에요.',
  조선소: '배를 만들거나 고치는 곳이에요.',
  특산물: '어떤 지역에서 특별히 많이 나거나 이름난 물건이에요.',
  간척: '바다나 호수를 막고 물을 빼서 땅으로 만드는 일이에요.',
  해협: '두 육지 사이에 있는 좁고 긴 바다예요.',
  도시화: '사람이 모여들고 건물과 시설이 늘어 도시로 바뀌는 일이에요.',
  유적지: '옛사람들이 남긴 건물이나 흔적이 있는 곳이에요.',
  전설: '어떤 곳이나 물건에 얽혀 옛날부터 전해 오는 이야기예요.',
};

export interface TextPart { text: string; meaning?: string }

const TERMS = Object.keys(GLOSSARY).sort((a, b) => b.length - a.length);

/** 글을 낱말 풀이가 있는 부분과 없는 부분으로 나눈다. 같은 낱말은 처음 한 번만 표시한다. */
export function splitGlossary(text: string): TextPart[] {
  const seen = new Set<string>();
  const parts: TextPart[] = [];
  let plain = '';
  for (let i = 0; i < text.length;) {
    const term = TERMS.find((t) => text.startsWith(t, i));
    // 두 글자 낱말은 다른 낱말의 일부일 수 있다. (역사적 → 사적, 보물섬 → 보물)
    const inside = !!term && term.length <= 2 && (/[가-힣]/.test(text[i - 1] ?? '') || /^(섬|찾기)/.test(text.slice(i + term.length)));
    if (!term || seen.has(term) || inside) { plain += text[i]; i++; continue; }
    if (plain) { parts.push({ text: plain }); plain = ''; }
    seen.add(term);
    parts.push({ text: term, meaning: GLOSSARY[term] });
    i += term.length;
  }
  if (plain) parts.push({ text: plain });
  return parts;
}

export type HeritageKind = 'defense' | 'building' | 'buddhist' | 'tomb' | 'nature';

export const HERITAGE_KINDS: { id: HeritageKind; label: string; hint: string }[] = [
  { id: 'defense', label: '🏯 지키던 곳', hint: '성, 봉수대처럼 적을 막거나 소식을 알리던 곳' },
  { id: 'building', label: '🏠 옛 건물', hint: '관아, 학교, 집처럼 사람이 쓰던 건물' },
  { id: 'buddhist', label: '🛕 불교 유산', hint: '탑, 불상, 불교 그림과 책' },
  { id: 'tomb', label: '🪨 옛 무덤', hint: '고인돌과 고분군' },
  { id: 'nature', label: '🌳 자연유산', hint: '나무, 숲, 바위, 공룡 발자국' },
];

/** 국가유산 자료 id → 종류 (이름과 설명으로 종류가 분명한 것만 문제로 쓴다) */
export const HERITAGE_ANSWER: Record<string, HeritageKind> = {
  h1: 'defense', h7: 'defense', h9: 'defense', h10: 'defense', h12: 'defense', h13: 'defense', h16: 'defense', h17: 'defense', h21: 'defense', h22: 'defense', h23: 'defense', h25: 'defense', h26: 'defense', h27: 'defense',
  h2: 'building', h4: 'building', h8: 'building', h11: 'building', h15: 'building', h18: 'building', h20: 'building',
  h14: 'buddhist', h32: 'buddhist', h33: 'buddhist', h34: 'buddhist', h45: 'buddhist', h46: 'buddhist',
  h36: 'tomb', h37: 'tomb', h38: 'tomb', h52: 'tomb', h53: 'tomb',
  h6: 'nature', h19: 'nature', h35: 'nature', h40: 'nature', h41: 'nature', h42: 'nature', h43: 'nature', h44: 'nature',
  // 4학년: 경상남도 시·군
  'gn-hamyang-h1': 'building', 'gn-hamyang-h2': 'building', 'gn-geochang-h3': 'building', 'gn-tongyeong-h1': 'building', 'gn-tongyeong-h3': 'building', 'gn-gosung-h3': 'building', 'gn-miryang-h3': 'building',
  'gn-hapcheon-h1': 'buddhist', 'gn-uiryeong-h3': 'buddhist', 'gn-gimhae-h3': 'buddhist',
  'gn-sancheong-h2': 'tomb', 'gn-geochang-h1': 'tomb', 'gn-hapcheon-h2': 'tomb', 'gn-yangsan-h1': 'tomb', 'gn-haman-h1': 'tomb', 'gn-gosung-h1': 'tomb', 'gn-gimhae-h1': 'tomb',
  'gn-hamyang-h3': 'nature', 'gn-geochang-h2': 'nature', 'gn-hapcheon-h3': 'nature', 'gn-yangsan-h2': 'nature', 'gn-haman-h3': 'nature', 'gn-uiryeong-h1': 'nature', 'gn-uiryeong-h2': 'nature', 'gn-gosung-h2': 'nature', 'gn-gimhae-h2': 'nature', 'gn-miryang-h1': 'nature',
  'gn-jinju-h4': 'defense', 'gn-changwon-h6': 'defense', 'gn-sacheon-h4': 'defense', 'gn-sacheon-h6': 'defense', 'gn-gimhae-h5': 'defense', 'gn-hamyang-h5': 'defense',
  'gn-miryang-h4': 'building', 'gn-haman-h6': 'building', 'gn-hapcheon-h6': 'building', 'gn-gimhae-h6': 'building', 'gn-uiryeong-h6': 'building', 'gn-geochang-h4': 'building',
  'gn-jinju-h6': 'buddhist', 'gn-miryang-h5': 'buddhist', 'gn-gosung-h5': 'buddhist', 'gn-geochang-h6': 'buddhist', 'gn-hapcheon-h5': 'buddhist',
  'gn-changwon-h4': 'tomb', 'gn-gimhae-h4': 'tomb', 'gn-miryang-h6': 'tomb', 'gn-haman-h5': 'tomb', 'gn-changnyeong-h4': 'tomb', 'gn-changnyeong-h5': 'tomb', 'gn-gosung-h4': 'tomb',
  'gn-jinju-h5': 'nature', 'gn-tongyeong-h6': 'nature', 'gn-uiryeong-h4': 'nature', 'gn-haman-h4': 'nature', 'gn-hamyang-h4': 'nature', 'gn-hamyang-h6': 'nature',
  'gn-namhae-h6': 'defense', 'gn-hadong-h4': 'defense', 'gn-namhae-h5': 'nature', 'gn-hadong-h5': 'nature', 'gn-sancheong-h4': 'buddhist', 'gn-sancheong-h5': 'tomb', 'gn-sancheong-h6': 'building',
  'gn-changwon-h1': 'building', 'gn-changwon-h3': 'nature', 'gn-jinju-h1': 'nature', 'gn-jinju-h2': 'buddhist', 'gn-jinju-h3': 'buddhist', 'gn-sacheon-h2': 'nature', 'gn-namhae-h3': 'building', 'gn-hadong-h2': 'defense', 'gn-hadong-h3': 'nature',
};

export interface TimelineItem { year: string; title: string; text: string; contentId?: string }

// 출처: 한국민족문화대백과사전(거제대교, 거제시, 장승포), KDI 경제정보센터(신거제대교), 경남신문(조선소), 국가기록원(옥포조선소)
export const TIMELINE: TimelineItem[] = [
  { year: '1592년', title: '옥포해전', text: '임진왜란 때 이순신 장군이 이끄는 조선 수군이 옥포 앞바다에서 처음으로 이겼어요.' },
  { year: '1950년대', title: '포로수용소', text: '한국전쟁 때 거제도에 큰 포로수용소가 세워졌어요.', contentId: 'pp1' },
  { year: '1971년', title: '거제대교 개통', text: '거제와 통영이 다리로 이어져 배를 타지 않고도 오갈 수 있게 되었어요.', contentId: 'pp3' },
  { year: '1973년', title: '옥포조선소 공사 시작', text: '옥포에 큰 조선소를 짓기 시작해 1981년에 완성했어요.', contentId: 'pp2' },
  { year: '1974년', title: '장평동 조선소', text: '장평동에도 조선소가 들어서며 거제가 배를 만드는 도시로 바뀌었어요.' },
  { year: '1995년', title: '거제시 출범', text: '장승포시와 거제군이 합쳐져 지금의 거제시가 되었어요.' },
  { year: '1999년', title: '신거제대교 개통', text: '오가는 차가 많아져 거제와 통영 사이에 다리를 하나 더 놓았어요.', contentId: 'pp3' },
  { year: '2010년', title: '거가대교 개통', text: '거제와 부산이 다리와 바닷속 터널로 이어졌어요.' },
];

export interface ChangeSet { title: string; emoji: string; steps: { when: string; emoji: string; text: string; contentId?: string }[]; question: string }

export const CHANGE_SETS: ChangeSet[] = [
  {
    title: '교통의 변화', emoji: '🚗',
    steps: [
      { when: '옛날', emoji: '⛵', text: '육지에 가려면 배를 타야 했어요.', contentId: 'pp5' },
      { when: '1971년부터', emoji: '🌉', text: '거제대교가 생겨 차를 타고 통영으로 건너갔어요.', contentId: 'pp3' },
      { when: '오늘날', emoji: '🚙', text: '거가대교로 부산까지 차를 타고 바로 갈 수 있어요.' },
    ],
    question: '다리가 생기기 전과 뒤에 사람들의 하루는 어떻게 달라졌을까요?',
  },
  {
    title: '통신의 변화', emoji: '📱',
    steps: [
      { when: '옛날', emoji: '🔥', text: '봉수대에서 연기와 불빛으로 급한 소식을 알렸어요.', contentId: 'h7' },
      { when: '그다음', emoji: '☎️', text: '편지를 보내거나 집 전화로 이야기했어요.' },
      { when: '오늘날', emoji: '📱', text: '휴대 전화로 어디서나 바로 소식을 주고받아요.' },
    ],
    question: '봉수대와 휴대 전화는 무엇이 같고 무엇이 다를까요?',
  },
];
