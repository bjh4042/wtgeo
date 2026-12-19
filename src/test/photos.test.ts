import { existsSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { getPhotoCredit, PHOTOS, withPhoto } from '@/data/photos';
import { getMergedContent, getMergedPlaces } from '@/data/dataManager';

describe('앱에 넣어 둔 사진', () => {
  it('목록과 사진 파일이 서로 빠짐없이 맞는다', () => {
    const files = readdirSync('public/photos').map((f) => f.replace('.jpg', '')).sort();
    expect(files).toEqual(Object.keys(PHOTOS).sort());
  });

  it('모든 사진이 실제 장소에 이어지고 출처가 나온다', () => {
    const items = [...getMergedPlaces(), ...getMergedContent()];
    for (const key of Object.keys(PHOTOS)) {
      const item = items.find((i) => i.id === key.replace('-old', '')) as { imageUrl?: string; oldImageUrl?: string } | undefined;
      const url = key.endsWith('-old') ? item?.oldImageUrl : item?.imageUrl;
      expect(url, key).toContain(`photos/${key}.jpg`);
      expect(getPhotoCredit(url)?.by, key).toBeTruthy();
      expect(existsSync(`public/photos/${key}.jpg`)).toBe(true);
    }
  });

  it('이미 있는 사진은 바꾸지 않고, 관리자가 넣은 사진에는 출처를 붙이지 않는다', () => {
    expect(withPhoto({ id: 'h1', imageUrl: 'https://example.com/a.jpg' }).imageUrl).toBe('https://example.com/a.jpg');
    expect(getPhotoCredit('https://example.com/a.jpg')).toBeUndefined();
  });

  it('상업적 이용이나 변경이 금지된 사진은 없다', () => {
    for (const p of Object.values(PHOTOS)) expect(p.license).toMatch(/^(CC0|CC BY(-SA)? \d\.\d|공공누리 제1유형)$/);
  });
});
