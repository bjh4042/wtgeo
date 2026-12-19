/** 버전 내역. 기능을 바꾸면 맨 위에 새 항목을 더한다. */
export interface Release { version: string; date: string; changes: string[] }

export const CHANGELOG: Release[] = [
  {
    version: '2.3',
    date: '2026-12-20',
    changes: [
      '경로 탐험에서 추천 길, 빠른 길, 짧은 길, 무료 길을 골라 거리와 시간을 비교할 수 있어요.',
      '장소 정보창에도 찻길 거리와 걸리는 시간이 나와요.',
      '개인정보 처리방침에 보관 기간과 책임자, 맡기는 회사를 적었어요.',
    ],
  },
  {
    version: '2.2',
    date: '2026-12-19',
    changes: [
      '4학년 옛이야기, 지명, 국가유산, 옛날과 오늘날, 자연, 장소에 경상남도 18개 시·군 자료를 넣었어요.',
      '4학년에 시·군별 역사 인물을 넣었어요.',
      '3학년도 거제의 역사 인물을 볼 수 있어요.',
      '자료를 읽으면 도장이 모여요. 4학년은 시·군 도장 여권, 3학년은 거제 도장판이에요.',
      '4학년은 지도와 목록에서 시·군을 골라 볼 수 있어요.',
      '시·군 로고와 마스코트를 새로 바꿨어요.',
      '로고, 챗봇, 오류 제보가 열리지 않던 문제를 고쳤어요.',
    ],
  },
  {
    version: '2.1',
    date: '2026-12-19',
    changes: [
      '개인정보 처리방침을 만들고 첫 화면과 안내 사항에 넣었어요.',
      '이 기기에 남은 기록을 한 번에 지울 수 있어요.',
      '챗봇, 오류 제보, 장소 신청에서 휴대전화 번호와 이메일을 보내지 않게 막았어요.',
      '관리자 비밀번호를 브라우저에 저장하지 않고, 여러 번 틀리면 잠시 막아요.',
      '허용한 곳과만 연결하도록 보안 설정을 넣었어요.',
    ],
  },
];

/** 관리자 화면에서 정한 버전과 코드의 버전 가운데 더 높은 것을 보여 준다. */
export function newerVersion(a: string, b: string): string {
  const pa = String(a).split('.').map(Number);
  const pb = String(b).split('.').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] || 0) - (pb[i] || 0);
    if (d) return d > 0 ? a : b;
  }
  return a;
}
