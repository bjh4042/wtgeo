import { useState, useRef, useEffect, useMemo } from 'react';
import { Search, X } from 'lucide-react';
import { Place, categoryLabels, categoryColors } from '@/data/places';
import { MapContent, contentCategoryLabels, contentCategoryIcons, contentCategoryColors } from '@/data/content';
import { cityName, cityOf } from '@/lib/cityFilter';
import { School } from '@/data/schools';
import { getMergedPlacesByGrade, getMergedContent, getMergedSchools, PLACES_UPDATED_EVENT, CONTENT_UPDATED_EVENT, SCHOOLS_UPDATED_EVENT } from '@/data/dataManager';

interface PlaceSearchBarProps {
  grade: 3 | 4;
  onPlaceSelect: (place: Place) => void;
  onContentSelect: (content: MapContent) => void;
  onSchoolSelect?: (school: School) => void;
}

type SearchResult =
  | { kind: 'place'; item: Place }
  | { kind: 'content'; item: MapContent }
  | { kind: 'school'; item: School };

const MAX_RESULTS = 10;

const PlaceSearchBar = ({ grade, onPlaceSelect, onContentSelect, onSchoolSelect }: PlaceSearchBarProps) => {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const [version, setVersion] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Refresh when data updates
  useEffect(() => {
    const bump = () => setVersion(v => v + 1);
    window.addEventListener(PLACES_UPDATED_EVENT, bump);
    window.addEventListener(CONTENT_UPDATED_EVENT, bump);
    return () => {
      window.removeEventListener(PLACES_UPDATED_EVENT, bump);
      window.removeEventListener(CONTENT_UPDATED_EVENT, bump);
    };
  }, []);

  const dataset = useMemo<SearchResult[]>(() => {
    const places = getMergedPlacesByGrade(grade).map(item => ({ kind: 'place' as const, item }));
    const contents = getMergedContent()
      .filter(c => c.grade === grade || c.grade === 'all')
      .map(item => ({ kind: 'content' as const, item }));
    const schools = getMergedSchools().map(item => ({ kind: 'school' as const, item }));
    return [...places, ...contents, ...schools];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grade, version]);

  const results = useMemo<SearchResult[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const scored: { r: SearchResult; score: number }[] = [];
    for (const r of dataset) {
      const name = r.item.name.toLowerCase();
      const desc = r.kind === 'school' ? '' : ((r.item as Place | MapContent).description || '').toLowerCase();
      const addr = (r.kind === 'place' || r.kind === 'school') ? (r.item.address || '').toLowerCase() : '';
      // 4학년은 '통영'처럼 시·군 이름으로도 찾을 수 있다.
      const city = grade === 4 && r.kind === 'content' ? cityName(cityOf(r.item)) : '';
      let score = 0;
      if (name.startsWith(q)) score = 100;
      else if (name.includes(q)) score = 80;
      else if (addr.includes(q) || city.includes(q)) score = 50;
      else if (desc.includes(q)) score = 20;
      if (score > 0) scored.push({ r, score });
    }
    scored.sort((a, b) => b.score - a.score || a.r.item.name.localeCompare(b.r.item.name));
    return scored.slice(0, MAX_RESULTS).map(s => s.r);
  }, [query, dataset, grade]);

  // Click outside to close
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) {
        inputRef.current?.blur();
        setOpen(false);
        if (!query) setExpanded(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [query]);

  useEffect(() => { setHighlight(0); }, [query]);

  const pick = (r: SearchResult) => {
    if (r.kind === 'place') onPlaceSelect(r.item);
    else if (r.kind === 'content') onContentSelect(r.item);
    else if (r.kind === 'school') onSchoolSelect?.(r.item);
    // Blur (helps close mobile keyboard so the place card is visible)
    // Keep query & expanded state so the student can return to their results.
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setOpen(false);
  };

  const handleExpand = () => {
    setExpanded(true);
    setOpen(true);
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') { setOpen(false); return; }
    // 한글 조합 중의 Enter 는 글자 확정용이므로 선택으로 처리하지 않는다.
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    if (!open || results.length === 0) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setHighlight(h => Math.min(h + 1, results.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setHighlight(h => Math.max(h - 1, 0)); }
    else if (e.key === 'Enter') { e.preventDefault(); pick(results[highlight]); }
  };

  // On mobile (sm:hidden breakpoint), show icon-only button until expanded
  return (
    <div ref={containerRef} className={`relative ${expanded ? 'w-48' : 'w-11'} sm:w-56 md:w-64 transition-all duration-200`}>
      {/* Mobile collapsed: icon button only */}
      {!expanded && (
        <button
          type="button"
          onClick={handleExpand}
          className="sm:hidden w-11 h-11 flex items-center justify-center rounded-full border bg-background hover:bg-accent/20 transition-colors"
          aria-label="장소 검색 열기"
        >
          <Search size={18} className="text-foreground" />
        </button>
      )}
      {/* Input (always visible on sm+, conditionally on mobile) */}
      <div className={`${expanded ? 'block' : 'hidden'} sm:block relative`}>
        <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none sm:w-3 sm:h-3 md:w-3.5 md:h-3.5" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={e => { setQuery(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder="장소 검색..."
          aria-label="장소 검색"
          className="w-full min-h-[2.75rem] pl-8 pr-10 rounded-full border-2 bg-background text-foreground text-base focus:outline-none focus:ring-2 focus:ring-primary"
        />
        {(query || expanded) && (
          <button
            type="button"
            onClick={() => { inputRef.current?.blur(); setQuery(''); setOpen(false); setExpanded(false); }}
            className="absolute right-0 top-1/2 flex h-11 w-10 -translate-y-1/2 items-center justify-center text-muted-foreground hover:text-foreground"
            aria-label="검색어 지우기"
          >
            <X size={18} />
          </button>
        )}
      </div>

      {open && query.trim() && (
        <div className="absolute right-0 mt-1 w-80 max-w-[90vw] max-h-96 overflow-auto rounded-lg border bg-popover text-popover-foreground shadow-xl z-50">
          {results.length === 0 ? (
            <div role="status" className="px-3 py-5 text-xs text-muted-foreground text-center leading-relaxed">
              찾은 장소가 없어요.<br />다른 이름이나 장소 종류로 다시 찾아보세요.
            </div>
          ) : (
            <ul className="py-1" aria-label="검색 결과">
              {results.map((r, idx) => {
                let color: string;
                let label: string;
                let sub: string;
                let key: string;
                if (r.kind === 'place') {
                  color = categoryColors[r.item.category];
                  label = categoryLabels[r.item.category];
                  sub = r.item.address || '';
                  key = `place-${r.item.id}`;
                } else if (r.kind === 'content') {
                  color = contentCategoryColors[r.item.contentType];
                  label = `${contentCategoryIcons[r.item.contentType]} ${contentCategoryLabels[r.item.contentType]}`;
                  sub = `${grade === 4 ? `${cityName(cityOf(r.item))} · ` : ''}${r.item.description?.slice(0, 40) || ''}`;
                  key = `content-${r.item.id}`;
                } else {
                  color = '#6A1B9A';
                  label = '🏫 초등학교';
                  sub = r.item.address || '';
                  key = `school-${r.item.name}`;
                }
                return (
                  <li key={key}>
                    <button
                      type="button"
                      onMouseEnter={() => setHighlight(idx)}
                      onClick={() => pick(r)}
                      className={`w-full text-left px-3 py-2 flex items-start gap-2 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary ${idx === highlight ? 'bg-accent/30' : 'hover:bg-accent/20'}`}
                    >
                      <span className="mt-1 inline-block w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: color }} />
                      <span className="flex-1 min-w-0">
                        <span className="block text-xs font-semibold text-foreground truncate">{r.item.name}</span>
                        <span className="block text-xs text-muted-foreground truncate">{label}{sub ? ` · ${sub}` : ''}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};

export default PlaceSearchBar;
