// 도장 모으기: 4학년은 시·군마다, 3학년은 거제 자료의 주제마다 도장이 하나씩 있다.
import { ContentCategory, MapContent } from '@/data/content';
import { getMergedContentByCategory, getMergedPlacesByGrade } from '@/data/dataManager';
import { getGyeongnamCities } from '@/data/gyeongnam';
import { Place, PlaceCategory, PublicSubCategory } from '@/data/places';
import { cityOf } from '@/lib/cityFilter';
import { getStampReads } from '@/lib/studentStore';

/** 도장 하나를 받으려면 읽어야 하는 자료 수 */
const GOAL = 3;

export interface Stamp { id: string; name: string; emoji: string; imageUrl?: string; goal: number; count: number; done: boolean }

interface Topic { id: string; name: string; emoji: string; contents?: ContentCategory[]; places?: PlaceCategory[]; publics?: PublicSubCategory[] }

/** 3학년 도장 12개. 지도에 켤 분류도 여기에서 정한다. */
export const GEOJE_TOPICS: Topic[] = [
  { id: 'story', name: '옛이야기', emoji: '📖', contents: ['story'] },
  { id: 'placename', name: '지명', emoji: '🗺️', contents: ['placename'] },
  { id: 'heritage', name: '국가유산', emoji: '🏯', contents: ['heritage'] },
  { id: 'person', name: '역사 인물', emoji: '🧑', contents: ['person'] },
  { id: 'pastpresent', name: '옛날과 오늘날', emoji: '📷', contents: ['pastpresent'] },
  { id: 'nature', name: '자연', emoji: '🌺', contents: ['nature'], places: ['nature'] },
  { id: 'tourism', name: '이름난 곳', emoji: '🎡', places: ['tourism'] },
  { id: 'culture', name: '문화와 체험', emoji: '🎨', places: ['culture', 'experience'] },
  { id: 'market', name: '시장', emoji: '🧺', places: ['market'] },
  { id: 'safety', name: '안전을 지키는 곳', emoji: '🚒', publics: ['police', 'fire'] },
  { id: 'health', name: '건강을 돕는 곳', emoji: '🏥', publics: ['health', 'hospital'] },
  { id: 'office', name: '생활을 돕는 곳', emoji: '🏤', publics: ['government', 'post', 'education'] },
];

const isContent = (item: Place | MapContent): item is MapContent => 'contentType' in item;

function topicOf(item: Place | MapContent): Topic | undefined {
  return GEOJE_TOPICS.find((t) => (isContent(item)
    ? t.contents?.includes(item.contentType)
    : item.category === 'public'
      ? !!item.subCategory && t.publics?.includes(item.subCategory)
      : t.places?.includes(item.category)));
}

/** 이 자료를 읽으면 어느 도장에 들어가는지 */
export function stampIdOf(item: Place | MapContent, grade: 3 | 4): string | undefined {
  return grade === 4 ? cityOf(item) : topicOf(item)?.id;
}

export function getStamps(grade: 3 | 4): Stamp[] {
  const reads = getStampReads(grade);
  const make = (s: Pick<Stamp, 'id' | 'name' | 'emoji' | 'imageUrl'>, goal: number): Stamp => {
    const count = Math.min(reads[s.id]?.length ?? 0, goal);
    return { ...s, goal, count, done: goal > 0 && count >= goal };
  };
  if (grade === 4) {
    return getGyeongnamCities().filter((c) => c.id !== 'gyeongnam')
      .map((c) => make({ id: c.id, name: c.name, emoji: c.mascotEmoji, imageUrl: c.mascotImageUrl }, GOAL));
  }
  const places = getMergedPlacesByGrade(3);
  return GEOJE_TOPICS.map((t) => {
    const items = [...(t.contents ?? []).flatMap((c) => getMergedContentByCategory(c, 3)), ...places.filter((p) => topicOf(p) === t)];
    return make({ id: t.id, name: t.name, emoji: t.emoji, imageUrl: `/stamps/${t.id}.webp` }, Math.min(GOAL, items.length));
  }).filter((s) => s.goal > 0);
}
