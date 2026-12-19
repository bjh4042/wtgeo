/**
 * 앱에 넣어 둔 사진(public/photos/<번호>.jpg)과 출처.
 * 자유롭게 쓸 수 있다고 밝힌 사진만 넣는다: 국가유산청은 공공누리 제1유형, 위키미디어 공용은 CC BY·CC BY-SA·CC0.
 * 공공누리 제4유형(상업적 이용·변경 금지) 사진은 넣지 않는다. 사진은 모두 크기를 줄였다.
 */
export interface PhotoCreditInfo {
  by: string;
  license: string;
  page: string;
  /** 찍은 때나 찍은 대상 */
  note?: string;
}

const KHS = { by: '국가유산청', license: '공공누리 제1유형' };
const khsPage = (key: string) => `https://www.heritage.go.kr/heri/cul/culSelectDetail.do?VdkVgwKey=${key}&pageNo=1_1_1_1`;

/** 번호 뒤에 -old 가 붙으면 옛날 사진 */
export const PHOTOS: Record<string, PhotoCreditInfo> = {
  // 국가유산청
  h1: { ...KHS, page: khsPage('23,0000110000000,38') },
  h7: { ...KHS, page: khsPage('23,0001470000000,38') },
  h8: { ...KHS, page: khsPage('21,0002060000000,38') },
  h9: { ...KHS, page: khsPage('23,0001290000000,38') },
  h12: { ...KHS, page: khsPage('23,0000090000000,38') },
  h13: { ...KHS, page: khsPage('23,0000100000000,38') },
  h14: { ...KHS, page: khsPage('31,0000330000000,38') },
  h15: { ...KHS, page: khsPage('79,0003560000000,38') },
  h16: { ...KHS, page: khsPage('23,0001090000000,38') },
  h18: { ...KHS, page: khsPage('21,0001890000000,38') },
  h19: { ...KHS, page: khsPage('16,0002330000000,38') },
  h20: { ...KHS, page: khsPage('79,0002770000000,38') },
  h23: { ...KHS, page: khsPage('23,0001040000000,38') },
  h25: { ...KHS, page: khsPage('23,0002430000000,38') },
  h27: { ...KHS, page: khsPage('23,0001100000000,38') },
  h28: { ...KHS, page: khsPage('23,0002050000000,38') },
  h30: { ...KHS, page: khsPage('31,0002730000000,38') },
  h32: { ...KHS, page: khsPage('31,0003250000000,38') },
  h33: { ...KHS, page: khsPage('21,0004550000000,38') },
  h34: { ...KHS, page: khsPage('21,0000480000000,38') },
  h35: { ...KHS, page: khsPage('23,0001110000000,38') },
  h37: { ...KHS, page: khsPage('23,0002070000000,38') },
  h38: { ...KHS, page: khsPage('23,0002080000000,38') },
  h39: { ...KHS, page: khsPage('23,0002090000000,38') },
  h40: { ...KHS, page: khsPage('31,0002040000000,38') },
  h41: { ...KHS, page: khsPage('23,0001130000000,38') },
  h43: { ...KHS, page: khsPage('23,0001120000000,38') },
  h44: { ...KHS, page: khsPage('16,0002270000000,38') },
  h45: { ...KHS, page: khsPage('21,0004540000000,38') },
  h53: { ...KHS, page: khsPage('23,0002980000000,38') },
  h54: { ...KHS, page: khsPage('23,0002030000000,38') },
  h2: { ...KHS, page: khsPage('13,0004840000000,38'), note: '2015년' },
  h11: { ...KHS, page: khsPage('13,0004840000000,38'), note: '관아 문' },
  h17: { ...KHS, page: khsPage('23,0002030000000,38') },
  // 위키미디어 공용
  t2: { by: 'Steve46814', license: 'CC BY-SA 3.0', page: 'https://commons.wikimedia.org/wiki/File:Korea-Geoje-Oedo_4073-06.JPG' },
  t4: { by: 'Dittwjfsdgkvkdjg', license: 'CC BY-SA 4.0', page: 'https://commons.wikimedia.org/wiki/File:GJ-HDBeach.jpg' },
  t10: { by: 'Choi2451', license: 'CC0', page: 'https://commons.wikimedia.org/wiki/File:View_of_German_Village_in_Namhae,_South_Korea.jpg' },
  t11: { by: 'Mobius6', license: 'CC BY-SA 4.0', page: 'https://commons.wikimedia.org/wiki/File:Dongpirang_Village_20190511_08.jpg' },
  t12: { by: 'Asfreeas', license: 'CC BY-SA 3.0', page: 'https://commons.wikimedia.org/wiki/File:Tongyeong_Cable_Car.jpg' },
  t13: { by: 'Pediagaller', license: 'CC BY-SA 3.0', page: 'https://commons.wikimedia.org/wiki/File:Boriam.jpg' },
  t14: { by: 'eimoberg', license: 'CC BY 2.0', page: 'https://commons.wikimedia.org/wiki/File:Korea-Mountain-Jirisan-15.jpg' },
  c1: { by: 'Kang Byeong Kee', license: 'CC BY-SA 3.0', page: 'https://commons.wikimedia.org/wiki/File:Geoje-POW_Camp_Entrance_Gate.jpg', note: '공원의 전차' },
  c6: { by: 'Asfreeas', license: 'CC BY-SA 3.0', page: 'https://commons.wikimedia.org/wiki/File:Korea-Tongyeong-Hansan_Island-Jeseungdang-01.jpg' },
  c12: { by: '최옥석', license: 'CC BY-SA 4.0', page: 'https://commons.wikimedia.org/wiki/File:영남루.jpg' },
  e6: { by: 'Y7h', license: 'CC BY-SA 3.0', page: 'https://commons.wikimedia.org/wiki/File:지심도.jpg' },
  'p4-culture-haeinsa': { by: 'Lcarrion88', license: 'CC BY-SA 3.0', page: 'https://commons.wikimedia.org/wiki/File:Haeinsa_Courtyard.jpg' },
  'p4-culture-jinjucastle': { by: 'Kang Byeong Kee', license: 'CC BY 3.0', page: 'https://commons.wikimedia.org/wiki/File:Jinju_Castle-Gongbook-gate.jpg' },
  'p4-culture-surowangreung': { by: 'Kwj2772', license: 'CC BY-SA 3.0', page: 'https://commons.wikimedia.org/wiki/File:Suro_Tomb.JPG' },
  'p4-culture-gimhaemuseum': { by: 'hyolee2', license: 'CC BY-SA 3.0', page: 'https://commons.wikimedia.org/wiki/File:Gimhae_national_museum.JPG' },
  'p4-culture-jinjumuseum': { by: 'Kang Byeong Kee', license: 'CC BY 3.0', page: 'https://commons.wikimedia.org/wiki/File:The_Jinju_National_Museum2.jpg' },
  'p4-gov-gyeongnam': { by: 'hyolee2', license: 'CC BY-SA 3.0', page: 'https://commons.wikimedia.org/wiki/File:Gyeongsangnam_Province_office.JPG' },
  h6: { by: 'Korea.net / 해외문화홍보원 (Jeon Han)', license: 'CC BY-SA 2.0', page: 'https://commons.wikimedia.org/wiki/File:KOCIS_Korea_Haegeumgang_05_(10011598385).jpg' },
  h21: { by: 'Kang Byeong Kee', license: 'CC BY 3.0', page: 'https://commons.wikimedia.org/wiki/File:Korea-Geoje-Gohyeon_Castle-02.jpg' },
  h49: { by: 'Dittwjfsdgkvkdjg', license: 'CC BY-SA 3.0', page: 'https://commons.wikimedia.org/wiki/File:GS-Ksp733.jpg' },
  h50: { by: 'Choi2451', license: 'CC BY-SA 4.0', page: 'https://commons.wikimedia.org/wiki/File:Hill_of_Wind_in_Geoje-si,_S.Korea_overlooking_South_Sea..jpg' },
  pp1: { by: 'Asfreeas', license: 'CC BY-SA 3.0', page: 'https://commons.wikimedia.org/wiki/File:Geoje-POW_Camp_Memorial_Tower.jpg' },
  'pp1-old': { by: '한국저작권위원회', license: 'CC BY 4.0', page: 'https://commons.wikimedia.org/wiki/File:1951년_거제도_포로수용소_3.jpg', note: '1951년' },
  pp2: { by: 'KJRSeattle', license: 'CC BY-SA 4.0', page: 'https://commons.wikimedia.org/wiki/File:Bicentenario_and_La_Muralla_IV_under_construction_at_DSME.jpg', note: '2010년' },
  pp4: { by: 'Asfreeas', license: 'CC BY-SA 3.0', page: 'https://commons.wikimedia.org/wiki/File:Gohyun_Harbor_-_Minam_Cruise1,_Geoje_City.jpg', note: '고현항, 2010년' },
  'pp5-old': { by: '한국저작권위원회, 부경근대사료연구소', license: 'CC BY-SA 4.0', page: 'https://commons.wikimedia.org/wiki/File:1950년대_장승포항.jpg', note: '1950년대' },
  nat5: { by: 'Kjoonlee', license: 'CC BY 4.0', page: 'https://commons.wikimedia.org/wiki/File:Fallen_common_camellia_flower.jpg', note: '땅에 떨어진 동백꽃' },
};

const photoUrl = (key: string) => `${import.meta.env.BASE_URL}photos/${key}.jpg`;
const creditByUrl = new Map(Object.entries(PHOTOS).map(([key, credit]) => [photoUrl(key), credit]));

export function getPhotoCredit(url?: string): PhotoCreditInfo | undefined {
  return url ? creditByUrl.get(url) : undefined;
}

/** 기본 자료에 사진 주소를 붙인다. 관리자가 넣은 사진은 나중에 덮어쓰므로 그대로 우선한다. */
export function withPhoto<T extends { id: string; imageUrl?: string; oldImageUrl?: string }>(item: T): T {
  const old = `${item.id}-old`;
  if (!PHOTOS[item.id] && !PHOTOS[old]) return item;
  return {
    ...item,
    ...(PHOTOS[item.id] && { imageUrl: item.imageUrl ?? photoUrl(item.id) }),
    ...(PHOTOS[old] && { oldImageUrl: item.oldImageUrl ?? photoUrl(old) }),
  };
}
