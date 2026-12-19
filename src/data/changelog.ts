/** 버전 내역. 기능을 바꾸면 맨 위에 새 항목을 더한다. */
export interface Release { version: string; date: string; changes: string[] }

export const CHANGELOG: Release[] = [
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
