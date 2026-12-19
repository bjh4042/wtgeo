// 활동 목록과 활동지 구성. 새 활동지는 아래 목록에 항목을 더하면 화면·인쇄·수업 링크에 함께 나타난다.
import { StepAnswer } from '@/lib/studentStore';

export interface ChoiceOption { id: string; label: string }

export type ActivityStep =
  | { id: string; kind: 'place'; title: string; help?: string; from: ('place' | 'heritage' | 'pastpresent' | 'nature' | 'public' | 'market' | 'city')[]; min: number; max: number; notePrompt: string }
  | { id: string; kind: 'choice'; title: string; help?: string; options: ChoiceOption[]; max: number }
  | { id: string; kind: 'text'; title: string; help?: string; placeholder?: string }
  | { id: string; kind: 'budget'; title: string; help?: string };

export type ActivityGroup = '탐험 미션' | '놀이와 연습' | '자료 살펴보기';

export interface Activity {
  id: string;
  title: string;
  emoji: string;
  summary: string;
  group: ActivityGroup;
  grades: (3 | 4)[];
  /** 관련 성취기준 번호 */
  standards: string[];
  /** 있으면 활동지, 없으면 전용 화면 */
  steps?: ActivityStep[];
  poster?: boolean;
}

const both: (3 | 4)[] = [3, 4];

const FEELINGS: ChoiceOption[] = [
  { id: 'happy', label: '😊 즐거워요' },
  { id: 'calm', label: '😌 편안해요' },
  { id: 'proud', label: '😎 자랑스러워요' },
  { id: 'wonder', label: '🤩 신기해요' },
  { id: 'sad', label: '😢 아쉬워요' },
  { id: 'scary', label: '😨 조심스러워요' },
];

export const ACTIVITIES: Activity[] = [
  {
    id: 'feeling', title: '내 마음 지도', emoji: '💛', group: '탐험 미션', grades: both, standards: ['4사01-01', '4사01-02'],
    summary: '좋아하는 곳과 더 좋아졌으면 하는 곳에 내 느낌을 남겨요.',
    steps: [
      { id: 'like', kind: 'place', title: '내가 좋아하는 곳을 골라요', from: ['place', 'heritage', 'nature'], min: 1, max: 3, notePrompt: '그곳에서 무엇을 했나요? 왜 좋은가요?' },
      { id: 'likeFeeling', kind: 'choice', title: '그곳을 떠올리면 어떤 느낌이 드나요?', options: FEELINGS, max: 2 },
      { id: 'change', kind: 'place', title: '더 좋아졌으면 하는 곳을 골라요', from: ['place', 'heritage', 'nature'], min: 1, max: 2, notePrompt: '무엇이 어떻게 바뀌면 좋을까요?' },
      { id: 'changeFeeling', kind: 'choice', title: '지금 그곳은 어떤 느낌인가요?', options: FEELINGS, max: 2 },
      { id: 'friend', kind: 'text', title: '친구와 비교해요', help: '친구가 고른 곳은 어디인가요? 내 생각과 비슷한 점, 다른 점을 써요.', placeholder: '친구는 … 을 골랐어요. 나와 다른 점은 …' },
    ],
  },
  {
    id: 'heritage-mission', title: '국가유산 조사하기', emoji: '🏛️', group: '탐험 미션', grades: both, standards: ['4사06-01'],
    summary: '국가유산 3곳을 찾아 특징과 공통점을 정리해요.',
    steps: [
      { id: 'pick', kind: 'place', title: '조사할 국가유산 3곳을 골라요', from: ['heritage'], min: 3, max: 3, notePrompt: '언제, 무엇을 위해 만들었나요? 어떻게 생겼나요?' },
      { id: 'common', kind: 'text', title: '세 유산의 공통점을 써요', placeholder: '세 유산은 모두 …' },
      { id: 'different', kind: 'text', title: '서로 다른 점을 써요', placeholder: '… 은 … 이지만, … 은 …' },
      { id: 'protect', kind: 'text', title: '우리가 지킬 수 있는 방법을 써요', placeholder: '낙서하지 않기, 널리 알리기 …' },
    ],
  },
  {
    id: 'field-trip', title: '답사 계획서', emoji: '🧭', group: '탐험 미션', grades: both, standards: ['4사06-02'],
    summary: '가 볼 곳, 조사할 것, 준비물을 정해 답사 계획을 세워요.',
    steps: [
      { id: 'goal', kind: 'text', title: '무엇을 알아보러 가나요?', placeholder: '답사의 목적을 써요.' },
      { id: 'route', kind: 'place', title: '갈 곳을 순서대로 골라요', from: ['heritage', 'place', 'nature'], min: 1, max: 5, notePrompt: '그곳에서 무엇을 보고, 무엇을 물어볼까요?' },
      { id: 'how', kind: 'choice', title: '어떤 방법으로 조사할까요?', options: [
        { id: 'look', label: '👀 자세히 관찰하기' }, { id: 'photo', label: '📷 사진 찍기' }, { id: 'ask', label: '🎤 해설사에게 여쭤보기' }, { id: 'draw', label: '✏️ 그림 그리기' }, { id: 'record', label: '📝 안내판 읽고 적기' },
      ], max: 5 },
      { id: 'prepare', kind: 'text', title: '준비물과 맡은 일', placeholder: '준비물: 필기도구, 물 …\n맡은 일: 사진 - , 기록 - ' },
      { id: 'safe', kind: 'text', title: '지킬 약속', placeholder: '유산을 만지지 않아요. 어른과 함께 다녀요.' },
    ],
  },
  {
    id: 'change-mission', title: '달라진 우리 고장', emoji: '⏳', group: '탐험 미션', grades: both, standards: ['4사02-03', '4사04-02'],
    summary: '옛날과 오늘날을 견주어 무엇이 왜 달라졌는지 써요.',
    steps: [
      { id: 'pick', kind: 'place', title: '달라진 곳을 골라요', from: ['pastpresent', 'heritage'], min: 1, max: 2, notePrompt: '옛날에는 어떤 모습이었나요? 지금은 어떤가요?' },
      { id: 'why', kind: 'text', title: '왜 달라졌을까요?', placeholder: '다리가 놓여서, 조선소가 생겨서 …' },
      { id: 'life', kind: 'text', title: '사람들의 생활은 어떻게 달라졌을까요?', placeholder: '옛날에는 … 했지만, 지금은 …' },
      { id: 'interview', kind: 'text', title: '어른께 여쭤볼 질문을 만들어요', placeholder: '어릴 때 이곳은 어떤 모습이었나요?' },
    ],
  },
  {
    id: 'agency', title: '공공기관 알아보기', emoji: '🏢', group: '탐험 미션', grades: both, standards: ['4사08-02'],
    summary: '공공기관이 우리를 위해 하는 일을 조사해요.',
    steps: [
      { id: 'pick', kind: 'place', title: '조사할 공공기관을 골라요', from: ['public'], min: 2, max: 3, notePrompt: '주민을 위해 어떤 일을 하나요?' },
      { id: 'without', kind: 'text', title: '이 기관이 없다면 어떤 일이 생길까요?', placeholder: '만약 … 가 없다면 …' },
      { id: 'ask', kind: 'text', title: '더 알고 싶은 점', placeholder: '견학을 가면 물어보고 싶은 것을 써요.' },
    ],
  },
  {
    id: 'problem', title: '우리 지역 문제 해결', emoji: '🙋', group: '탐험 미션', grades: both, standards: ['4사09-01', '4사08-02', '4사01-02'],
    summary: '문제 찾기, 원인, 해결 방법, 알릴 곳을 차례로 정해요.',
    steps: [
      { id: 'kind', kind: 'choice', title: '어떤 문제를 다룰까요?', options: [
        { id: 'trash', label: '🗑️ 쓰레기' }, { id: 'parking', label: '🚗 주차' }, { id: 'road', label: '🚸 등하굣길 안전' }, { id: 'noise', label: '🔊 소음' }, { id: 'facility', label: '🛝 놀이터와 시설' }, { id: 'nature', label: '🌊 바다와 자연 보호' }, { id: 'etc', label: '✏️ 다른 문제' },
      ], max: 1 },
      { id: 'where', kind: 'text', title: '어디에서 어떤 일이 있나요?', help: '내가 보거나 들은 것을 써요. 친구나 이웃의 이름은 쓰지 않아요.', placeholder: '학교 앞 길에서 …' },
      { id: 'cause', kind: 'text', title: '왜 이런 문제가 생겼을까요?', placeholder: '첫째, … / 둘째, …' },
      { id: 'ideas', kind: 'text', title: '해결 방법을 두 가지 넘게 써요', placeholder: '1) …\n2) …' },
      { id: 'choose', kind: 'text', title: '가장 좋은 방법과 고른 까닭', help: '쉽게 할 수 있는지, 많은 사람에게 도움이 되는지 생각해요.' },
      { id: 'agency', kind: 'place', title: '도움을 부탁할 공공기관을 찾아요', from: ['public'], min: 1, max: 2, notePrompt: '무엇을 부탁할까요?' },
    ],
  },
  {
    id: 'promo', title: '우리 지역 홍보 카드', emoji: '📣', group: '탐험 미션', grades: both, standards: ['4사09-02'],
    summary: '우리 지역의 자랑거리를 골라 홍보 카드를 만들어요.', poster: true,
    steps: [
      { id: 'title', kind: 'text', title: '홍보 문구를 지어요', help: '짧고 기억하기 쉽게 써요.', placeholder: '푸른 바다와 만나는 거제!' },
      { id: 'pick', kind: 'place', title: '자랑하고 싶은 곳을 골라요', from: ['place', 'heritage', 'nature', 'market'], min: 1, max: 3, notePrompt: '무엇이 자랑스러운가요?' },
      { id: 'color', kind: 'choice', title: '카드 색을 골라요', options: [
        { id: 'sea', label: '🌊 바다색' }, { id: 'forest', label: '🌲 숲색' }, { id: 'sunset', label: '🌅 노을색' }, { id: 'camellia', label: '🌺 동백색' },
      ], max: 1 },
      { id: 'invite', kind: 'text', title: '초대하는 말', placeholder: '가족과 함께 놀러 오세요!' },
    ],
  },
  {
    id: 'budget', title: '예산으로 체험 코스 짜기', emoji: '💰', group: '탐험 미션', grades: both, standards: ['4사07-01'],
    summary: '정해진 돈으로 어디에 갈지 현명하게 골라요.',
    steps: [
      { id: 'want', kind: 'place', title: '가고 싶은 곳을 골라요', from: ['place', 'market', 'nature'], min: 2, max: 5, notePrompt: '왜 가고 싶나요?' },
      { id: 'plan', kind: 'budget', title: '드는 돈을 계산해요', help: '입장료나 음식값은 누리집이나 안내 전화로 직접 확인해서 써요.' },
      { id: 'choose', kind: 'text', title: '무엇을 고르고 무엇을 포기했나요?', placeholder: '… 을 골랐어요. 왜냐하면 …' },
    ],
  },
  {
    id: 'trade', title: '주고받는 우리 지역', emoji: '🔁', group: '탐험 미션', grades: [4], standards: ['4사07-02', '4사10-02'],
    summary: '다른 시·군과 무엇을 주고받는지 조사해요.',
    steps: [
      { id: 'cities', kind: 'place', title: '교류를 알아볼 시·군을 골라요', help: '누르면 그 시·군의 산업과 특산물이 보여요.', from: ['city'], min: 2, max: 3, notePrompt: '우리 지역에 무엇을 보내 줄까요?' },
      { id: 'send', kind: 'text', title: '우리 지역은 무엇을 보낼 수 있나요?', placeholder: '거제에서 많이 나는 것, 잘 만드는 것' },
      { id: 'proof', kind: 'text', title: '집이나 가게에서 확인해요', help: '물건 포장지에서 만든 곳이나 나는 곳을 찾아 써요.', placeholder: '딸기 - 산청군, …' },
      { id: 'why', kind: 'text', title: '왜 서로 주고받을까요?', placeholder: '지역마다 …' },
    ],
  },
  { id: 'map-reading', title: '지도 읽기 연습', emoji: '🗺️', group: '놀이와 연습', grades: both, standards: ['4사05-01', '4사05-02'], summary: '방위, 기호, 축척 문제를 풀어요.' },
  { id: 'heritage-sort', title: '국가유산 나누기', emoji: '🧩', group: '놀이와 연습', grades: both, standards: ['4사06-01'], summary: '국가유산을 알맞은 종류로 나눠요.' },
  { id: 'quiz', title: '탐험 퀴즈', emoji: '🎯', group: '놀이와 연습', grades: both, standards: [], summary: '주제를 골라 퀴즈를 풀어요.' },
  { id: 'past-present', title: '옛날과 오늘날', emoji: '📷', group: '자료 살펴보기', grades: both, standards: ['4사02-03', '4사04-02', '4사04-03'], summary: '연표, 교통과 통신의 변화, 사진을 비교해요.' },
  { id: 'route', title: '경로 탐험', emoji: '🛣️', group: '자료 살펴보기', grades: both, standards: ['4사05-02', '4사06-02'], summary: '주제별 길을 따라 둘러봐요.' },
  { id: 'origins', title: '지명 유래', emoji: '📍', group: '자료 살펴보기', grades: [3], standards: ['4사02-03'], summary: '마을 이름에 담긴 이야기를 읽어요.' },
  { id: 'gyeongnam', title: '경남 시·군', emoji: '🏙️', group: '자료 살펴보기', grades: [4], standards: ['4사05-02', '4사10-01', '4사10-02'], summary: '18개 시·군과 읍·면·동을 알아봐요.' },
  { id: 'city-compare', title: '두 시·군 비교', emoji: '⚖️', group: '자료 살펴보기', grades: [4], standards: ['4사10-01', '4사10-02'], summary: '두 곳을 나란히 놓고 견주어 봐요.' },
];

export const getActivity = (id?: string | null) => ACTIVITIES.find((a) => a.id === id) ?? null;

/** 교사용 화면에 쓰는 성취기준 주제 (고시 문장을 옮긴 것이 아니라 내용을 짧게 줄인 말) */
export const STANDARD_TOPICS: Record<string, string> = {
  '4사01-01': '장소에 대한 경험과 느낌',
  '4사01-02': '살기 좋은 곳 만들기',
  '4사02-03': '과거의 모습과 변화',
  '4사04-02': '교통의 변화와 생활',
  '4사04-03': '통신의 변화와 생활',
  '4사05-01': '지도의 기본 요소',
  '4사05-02': '지리 정보 탐색',
  '4사06-01': '지역의 문화유산',
  '4사06-02': '문화유산 답사와 보존',
  '4사07-01': '경제활동과 합리적 선택',
  '4사07-02': '지역 사이의 교류',
  '4사08-02': '주민 자치와 참여',
  '4사09-01': '지역 문제 해결',
  '4사09-02': '지역 알리기',
  '4사10-01': '자연환경과 인문환경',
  '4사10-02': '도시의 인구·교통·산업',
};

export function isStepDone(step: ActivityStep, answer?: StepAnswer): boolean {
  if (!answer) return false;
  switch (step.kind) {
    case 'place': return (answer.places?.length ?? 0) >= step.min;
    case 'choice': return (answer.choices?.length ?? 0) > 0;
    case 'text': return !!answer.text?.trim();
    case 'budget': return (answer.rows ?? []).some((r) => r.name.trim() && r.price > 0);
  }
}

export interface ReportSection { heading: string; lines: string[] }

const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;

/** 인쇄와 이미지 저장이 같은 내용을 쓰도록 활동지를 글 목록으로 바꾼다. */
export function buildReport(activity: Activity, answers: Record<string, StepAnswer>): ReportSection[] {
  return (activity.steps ?? []).map((step, i) => {
    const a = answers[step.id] ?? {};
    let lines: string[] = [];
    if (step.kind === 'place') lines = (a.places ?? []).map((p, n) => `${n + 1}. ${p.name}${p.note.trim() ? ` - ${p.note.trim()}` : ''}`);
    else if (step.kind === 'choice') lines = step.options.filter((o) => a.choices?.includes(o.id)).map((o) => o.label);
    else if (step.kind === 'text') lines = (a.text ?? '').split('\n').filter((l) => l.trim());
    else {
      const rows = (a.rows ?? []).filter((r) => r.name.trim());
      if (rows.length > 0) {
        const total = rows.reduce((s, r) => s + r.price, 0);
        lines = [...rows.map((r) => `${r.name}: ${won(r.price)}`), `모두 ${won(total)}${a.budget ? ` (예산 ${won(a.budget)})` : ''}`];
      }
    }
    return { heading: `${i + 1}. ${step.title}`, lines };
  });
}
