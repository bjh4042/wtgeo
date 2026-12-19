/**
 * 지도 라벨처럼 HTML 문자열로 조립해야 하는 곳에 데이터 값을 넣을 때 사용한다.
 * 장소·학교 이름은 관리자 입력, 엑셀, 장소 신청에서 올 수 있으므로 태그로 해석되지 않게 바꾼다.
 */
export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
