import { useState } from 'react';
import { Place, categoryIcons, categoryLabels, PlaceCategory, PublicSubCategory } from '@/data/places';
import { ContentCategory, contentCategoryIcons, contentCategoryLabels, MapContent } from '@/data/content';
import { cityName, cityOf } from '@/lib/cityFilter';
import CitySelect from './CitySelect';
import { getMergedContentByCategory, getMergedPlacesByGrade } from '@/data/dataManager';

interface Props {
  grade: 3 | 4;
  activeCategories: ContentCategory[];
  activePlaceCategories: PlaceCategory[];
  activePublicSubCategories: PublicSubCategory[] | null;
  selectedId?: string;
  /** 켜 둔 분류가 없을 때 모든 장소를 보여 줄지 (지도가 안 뜰 때 사용) */
  showAllWhenEmpty?: boolean;
  /** 4학년: 고른 시·군 (null 이면 경남 전체) */
  cityFilter?: string | null;
  onCityFilterChange?: (id: string | null) => void;
  onPlaceSelect: (p: Place) => void;
  onContentSelect: (c: MapContent) => void;
}

type Row = { id: string; name: string; desc: string; group: string; icon: string; image?: string; open: () => void };

/** 지도에 켜 둔 분류의 장소를 글과 사진 목록으로 보여 준다. */
const PlaceList = ({ grade, activeCategories, activePlaceCategories, activePublicSubCategories, selectedId, showAllWhenEmpty, cityFilter, onCityFilterChange, onPlaceSelect, onContentSelect }: Props) => {
  const [query, setQuery] = useState('');
  const nothingOn = activeCategories.filter((c) => c !== 'place').length === 0 && (!activeCategories.includes('place') || activePlaceCategories.length === 0);
  const all = nothingOn && showAllWhenEmpty;

  const rows: Row[] = [];
  const inCity = (item: Place | MapContent) => grade !== 4 || !cityFilter || cityOf(item) === cityFilter;
  /** 4학년은 경남 곳곳의 자료이므로 묶음 이름에 시·군을 함께 적는다. */
  const heading = (group: string, item: Place | MapContent) => (grade === 4 ? `${group} · ${cityName(cityOf(item))}` : group);
  if (all || activeCategories.includes('place')) {
    getMergedPlacesByGrade(grade).forEach((p) => {
      if (!all) {
        if (!activePlaceCategories.includes(p.category)) return;
        if (p.category === 'public' && activePublicSubCategories && !(p.subCategory && activePublicSubCategories.includes(p.subCategory))) return;
      }
      if (!inCity(p)) return;
      rows.push({ id: p.id, name: p.name, desc: p.description, group: heading(categoryLabels[p.category], p), icon: categoryIcons[p.category], image: p.imageUrl, open: () => onPlaceSelect(p) });
    });
  }
  const kinds: ContentCategory[] = all ? ['heritage', 'person', 'story', 'placename', 'pastpresent', 'nature'] : activeCategories.filter((c) => c !== 'place');
  kinds.forEach((k) => getMergedContentByCategory(k, grade).filter(inCity).forEach((c) =>
    rows.push({ id: c.id, name: c.name, desc: c.subtitle ? `${c.subtitle} · ${c.description}` : c.description, group: heading(`${contentCategoryIcons[k]} ${contentCategoryLabels[k]}`, c), icon: c.icon || contentCategoryIcons[k], image: c.imageUrl, open: () => onContentSelect(c) })));

  const q = query.trim();
  const shown = q ? rows.filter((r) => r.name.includes(q) || r.desc.includes(q) || (grade === 4 && r.group.includes(q))) : rows;
  const groups = [...new Set(shown.map((r) => r.group))];

  if (nothingOn && !all) {
    return <p className="p-4 text-base leading-relaxed text-foreground">위에서 <b>장소</b>나 <b>옛이야기</b> 같은 분류를 누르면 지도와 여기에 함께 나와요.</p>;
  }
  return (
    <div className="p-3">
      {grade === 4 && onCityFilterChange && <CitySelect value={cityFilter ?? null} onChange={onCityFilterChange} className="mb-2 w-full" />}
      <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="목록에서 찾기" aria-label="목록에서 찾기" className="mb-2 w-full min-h-[2.75rem] rounded-xl border-2 bg-background px-3 text-base text-foreground focus:outline-none focus:border-primary" />
      <p className="mb-2 text-sm text-muted-foreground" role="status">{shown.length}개</p>
      {groups.map((g) => (
        <section key={g} className="mb-3">
          <h3 className="mb-1 text-sm font-bold text-foreground">{g}</h3>
          <ul className="space-y-1">
            {shown.filter((r) => r.group === g).map((r) => (
              <li key={r.id}>
                <button type="button" onClick={r.open} aria-current={r.id === selectedId || undefined}
                  className={`flex w-full min-h-[2.75rem] items-center gap-2 rounded-lg border px-2 py-1.5 text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${r.id === selectedId ? 'border-primary bg-primary/10' : 'bg-background hover:border-primary'}`}>
                  {r.image
                    ? <img src={r.image} alt="" loading="lazy" className="h-10 w-10 flex-shrink-0 rounded-md object-cover" />
                    : <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center text-xl" aria-hidden="true">{r.icon}</span>}
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-bold text-foreground">{r.name}</span>
                    <span className="line-clamp-1 text-xs text-muted-foreground">{r.desc}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {shown.length === 0 && <p className="py-4 text-center text-base text-foreground">찾은 곳이 없어요.</p>}
    </div>
  );
};

export default PlaceList;
