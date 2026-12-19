/**
 * 배포본 index.html 에 넣는 콘텐츠 보안 정책(CSP).
 * 새 외부 서비스를 붙이면 여기에도 주소를 더해야 한다. 빠뜨리면 브라우저가 그 연결을 막는다.
 *
 * frame-ancestors(다른 사이트가 이 앱을 액자처럼 넣는 것 막기)는 <meta> 로는 동작하지 않는다.
 * 호스팅의 응답 헤더로만 설정할 수 있다.
 */
// 카카오 지도는 페이지와 같은 방식(http 또는 https)으로 자기 파일을 부른다.
// 앞에 https:// 를 붙이지 않으면 https 배포본에서는 https 만, http://localhost 미리보기에서는 http 도 허용된다.
const KAKAO = '*.kakao.com *.daumcdn.net *.kakaocdn.net';

/** 앱이 쓰는 DB 주소. Lovable 은 배포할 때 .env 와 다른 주소(*.lovable.cloud)를 넣으므로 둘 다 허용한다. */
const BACKEND_HOSTS = ['*.supabase.co', '*.lovable.cloud'];

/** backendUrl: 빌드에 실제로 들어간 VITE_SUPABASE_URL. 목록에 없는 주소로 바뀌어도 막히지 않게 함께 허용한다. */
export const buildCsp = (backendUrl?: string) => {
  const hosts = new Set(BACKEND_HOSTS);
  if (backendUrl) hosts.add(new URL(backendUrl).host);
  const backend = [...hosts].flatMap((h) => [`https://${h}`, `wss://${h}`]).join(' ');
  return [
    "default-src 'self'",
    `script-src 'self' ${KAKAO}`,
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self' data:",
    // 관리자가 여러 기관의 사진 주소를 넣을 수 있어 https 사진은 모두 허용한다.
    `img-src 'self' data: blob: https: ${KAKAO}`,
    // docs.google.com·googleusercontent.com 은 관리자 구글 시트 불러오기, project-osrm.org 는 길 그리기.
    `connect-src 'self' ${backend} https://router.project-osrm.org https://docs.google.com https://*.googleusercontent.com ${KAKAO}`,
    "worker-src 'self' blob:",
    "frame-src 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');
};
