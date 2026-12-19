// 시·군 로고와 마스코트 (2026-12-19 확인)
// 저작권은 각 시·군에 있다. 다른 곳에 쓰거나 모양을 바꾸려면 해당 시·군에 물어봐야 한다.
// 로고: 관리자가 올려 둔 공식 상징마크의 빈 여백만 잘라 낸 것이다.
// 마스코트 출처
//  gyeongnam 벼리: https://www.heraldk.com/article/2026010818252203641
//  changwon 피우미: https://www.changwon.go.kr/cwportal/10671/10708/10920.web
//  jinju 하모: https://www.jinju.go.kr/00135/01109/06747.web
//  tongyeong 통멸이: https://www.tongyeong.go.kr/00001/00054/00057.web
//  sacheon 또록이, 또아: https://www.sacheon.go.kr/intro/01096/05026.web
//  gimhae 해동이, 토더기: https://m.seoul.co.kr/news/society/2026/07/09/20260709500133
//  miryang: https://www.miryang.go.kr/web/index.do?mnNo=40301000000
//  geoje 몽꾸 (2024-09-26 지정): https://www.geoje.go.kr/index.geoje?menuCd=DOM_000008905001015003
//  yangsan 양이와 산이: https://www.yangsan.go.kr/portal/contents.do?mid=0502010000
//  uiryeong 홍의장군: https://www.uiryeong.go.kr/index.uiryeong?menuCd=DOM_000000205001001009 (그림은 군청 원본과 견주어 보지 못했다)
//  haman 함토리 (2026-02 공개): https://www.idomin.com/news/articleView.html?idxno=956719
//  changnyeong 우포따오기: https://www.cng.go.kr/country/intro/00001624.web
//  gosung 고룡이: https://www.goseong.go.kr/index.goseong?menuCd=DOM_000000106002007000 (그림은 관리자가 올려 둔 것)
//  namhae 해랑이: https://www.namhae.go.kr/portal/Index.do?c=WW0502040000
//  hadong 금동이, 강태, 해랑이 (2026-12-09 공개): https://www.viva100.com/article/20261209500432
//  sancheong 산 너머 친구들: https://www.sancheong.go.kr/tour/contents.do?key=6418
//  hamyang 우리두리: https://www.hygn.go.kr/00432/00844/00846.web
//  geochang 사각이, 거복이: https://www.kukinews.com/article/view/kuk202502050046
//  hapcheon 별쿵: https://m.go.seoul.co.kr/news/2024/08/30/20240830500178

/** 이보다 먼저 저장된 관리자 수정의 로고·마스코트는 예전 것이므로 쓰지 않는다. 이 뒤에 고친 것은 그대로 쓴다. */
export const SYMBOLS_UPDATED_AT = '2026-12-19T00:00:00+09:00';

const MASCOTS: Record<string, string> = {
  gyeongnam: '벼리',
  changwon: '피우미',
  jinju: '하모',
  tongyeong: '통멸이',
  sacheon: '또록이, 또아',
  gimhae: '해동이, 토더기',
  miryang: '밀양아리랑',
  geoje: '몽꾸',
  yangsan: '양이와 산이',
  uiryeong: '홍의장군',
  haman: '함토리',
  changnyeong: '우포따오기',
  gosung: '고룡이',
  namhae: '해랑이',
  hadong: '금동이, 강태, 해랑이',
  sancheong: '산 너머 친구들',
  hamyang: '우리두리',
  geochang: '사각이, 거복이',
  hapcheon: '별쿵',
};

export const CITY_SYMBOLS: Record<string, { logoUrl: string; mascot: string; mascotImageUrl: string }> = Object.fromEntries(
  Object.entries(MASCOTS).map(([id, mascot]) => [id, { logoUrl: `/cities/${id}-logo.png`, mascot, mascotImageUrl: `/cities/${id}-mascot.png` }]),
);
