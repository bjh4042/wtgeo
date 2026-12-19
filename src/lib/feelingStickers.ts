import { getMergedContent } from '@/data/dataManager';
import { getWorksheets } from '@/lib/studentStore';

/** 내 마음 지도의 스티커를 실제 지도에 보여 주기 위한 목록 */
export function getFeelingStickers(): { id: string; name: string; emoji: string; lat: number; lng: number }[] {
  const answers = getWorksheets().feeling?.answers;
  if (!answers) return [];
  const merged = getMergedContent();
  const make = (key: string, emoji: string) => (answers[key]?.places ?? []).flatMap((p) => {
    const now = merged.find((c) => c.id === p.id);
    const lat = now?.lat ?? p.lat, lng = now?.lng ?? p.lng;
    return lat != null && lng != null ? [{ id: `${key}-${p.id}`, name: p.name, emoji, lat, lng }] : [];
  });
  return [...make('like', '💛'), ...make('change', '🛠️')];
}
