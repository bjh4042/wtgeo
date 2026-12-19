import { useState, useMemo, useEffect, useRef } from 'react';
import { escapeHtml } from '@/lib/safeHtml';
import { Place, PlaceCategory, categoryIcons, categoryColors, categoryLabels, getDistance } from '@/data/places';
import { School } from '@/data/schools';
import { getMergedPlacesByGrade } from '@/data/dataManager';
import { X, Plus, Trash2, Route, ChevronUp, ChevronDown, Map as MapIcon } from 'lucide-react';
import { useModalBehavior } from '@/hooks/useModalBehavior';
import EmptyState from '@/components/EmptyState';
import { findRoutes, formatDistance, formatDuration, MAX_ROUTE_PLACES, ROUTE_OPTIONS, RouteOption, RouteResult } from '@/lib/roadRoute';

interface RouteExplorerProps {
  grade: 3 | 4;
  school: School;
  onClose: () => void;
  onPlaceSelect: (place: Place) => void;
}

const allCategories: PlaceCategory[] = ['tourism', 'nature', 'culture', 'public', 'experience', 'market'];

// 구간마다 다른 색
const segmentColors = ['#FF6B35', '#3B82F6', '#22C55E', '#A855F7', '#EAB308', '#EC4899', '#06B6D4', '#F97316', '#8B5CF6', '#10B981'];

/** 찻길 끝에서 장소까지 이만큼(미터) 넘게 떨어져 있으면 따로 알려 준다. */
const FAR_FROM_ROAD = 300;

const RouteExplorer = ({ grade, school, onClose, onPlaceSelect }: RouteExplorerProps) => {
  const [routePlaces, setRoutePlaces] = useState<Place[]>([]);
  const [showPicker, setShowPicker] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<PlaceCategory | 'all'>('all');
  const [showInAppMap, setShowInAppMap] = useState(false);
  const mapRef = useRef<HTMLDivElement>(null);
  /** 지도가 열려 있을 때 길을 다시 그리는 함수 */
  const drawRef = useRef<(() => void) | null>(null);
  const [result, setResult] = useState<RouteResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [option, setOption] = useState<RouteOption>('recommend');

  useModalBehavior(onClose);


  const allPlaces = useMemo(() => getMergedPlacesByGrade(grade), [grade]);

  const filteredPlaces = useMemo(() => {
    const ids = new Set(routePlaces.map(p => p.id));
    return allPlaces.filter(p => {
      if (ids.has(p.id)) return false;
      if (selectedCategory !== 'all' && p.category !== selectedCategory) return false;
      if (searchTerm && !p.name.includes(searchTerm) && !p.address.includes(searchTerm)) return false;
      return true;
    });
  }, [allPlaces, routePlaces, searchTerm, selectedCategory]);

  const addPlace = (place: Place) => {
    setRoutePlaces(prev => [...prev, place]);
    setShowPicker(false);
    setSearchTerm('');
  };

  const removePlace = (index: number) => {
    setRoutePlaces(prev => prev.filter((_, i) => i !== index));
    // 마지막 장소를 지우면 지도도 함께 닫는다. (이전 경로가 그대로 남지 않도록)
    if (routePlaces.length <= 1) setShowInAppMap(false);
  };

  const movePlace = (index: number, direction: -1 | 1) => {
    const newIndex = index + direction;
    if (newIndex < 0 || newIndex >= routePlaces.length) return;
    const updated = [...routePlaces];
    [updated[index], updated[newIndex]] = [updated[newIndex], updated[index]];
    setRoutePlaces(updated);
  };

  const totalDistance = useMemo(() => {
    if (routePlaces.length < 1) return 0;
    let total = getDistance(school.lat, school.lng, routePlaces[0].lat, routePlaces[0].lng);
    for (let i = 1; i < routePlaces.length; i++) {
      total += getDistance(routePlaces[i - 1].lat, routePlaces[i - 1].lng, routePlaces[i].lat, routePlaces[i].lng);
    }
    return total;
  }, [routePlaces, school]);

  const points = useMemo(() => [school, ...routePlaces].map(({ lat, lng }) => ({ lat, lng })), [school, routePlaces]);

  // 장소나 순서가 바뀌면 길을 다시 찾는다. 잇달아 바꾸는 동안에는 기다린다.
  useEffect(() => {
    setResult(null);
    if (points.length < 2) { setLoading(false); return; }
    let cancelled = false;
    setLoading(true);
    const timer = window.setTimeout(async () => {
      const found = await findRoutes(points, ['recommend', 'fast', 'short', 'free']);
      if (cancelled) return;
      setResult(found);
      setLoading(false);
    }, 400);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [points]);

  // 통행료가 없으면 무료 길은 추천 길과 같으므로 보여 주지 않는다.
  const choices = ROUTE_OPTIONS.filter(({ id }) => result?.routes[id]
    && (id !== 'free' || (['recommend', 'fast', 'short'] as const).some((o) => (result.routes[o]?.toll ?? 0) > 0)));
  const selected = choices.find((c) => c.id === option) ?? choices[0];
  const route = selected ? result?.routes[selected.id] ?? null : null;
  const noRoad = !!result && choices.length === 0;

  const routeRef = useRef(route);
  useEffect(() => {
    routeRef.current = route;
    drawRef.current?.();
  }, [route]);

  // In-app map: render markers + road-based polylines per segment with distinct colors
  useEffect(() => {
    if (!showInAppMap || !mapRef.current || !window.kakao?.maps) return;
    if (routePlaces.length === 0) return;

    let cancelled = false;

    const points = [
      { lat: school.lat, lng: school.lng, name: school.name, isSchool: true },
      ...routePlaces.map(p => ({ lat: p.lat, lng: p.lng, name: p.name, color: categoryColors[p.category], isSchool: false })),
    ];

    const bounds = new window.kakao.maps.LatLngBounds();
    points.forEach(p => bounds.extend(new window.kakao.maps.LatLng(p.lat, p.lng)));

    const map = new window.kakao.maps.Map(mapRef.current, {
      center: new window.kakao.maps.LatLng(school.lat, school.lng),
      level: 5,
    });

    // Container size may not be finalized on first render (flex-1 inside modal). Force relayout then fit bounds.
    const fitToBounds = (b: any) => {
      map.relayout();
      map.setBounds(b, 40, 40, 40, 40);
      const lvl = map.getLevel();
      if (lvl < 3) map.setLevel(3);
      if (lvl > 10) map.setLevel(10);
    };
    // Initial fit (markers only) — wait a frame so the container has its real size.
    // Run multiple delayed relayouts to absorb modal open animation and reduce initial flicker.
    requestAnimationFrame(() => { if (!cancelled) fitToBounds(fullBounds); });
    const initialTimers: number[] = [];
    [120, 320, 600].forEach((delay) => {
      const t = window.setTimeout(() => {
        if (cancelled) return;
        map.relayout();
        fitToBounds(fullBounds);
      }, delay);
      initialTimers.push(t);
    });

    // Markers with custom labels
    points.forEach((p, idx) => {
      const isSchool = p.isSchool;
      const label = isSchool ? '🏫' : String(idx);
      const bg = isSchool ? '#22c55e' : ((p as any).color || '#FF6B35');
      const el = document.createElement('div');
      el.innerHTML = `
        <div style="display:flex;flex-direction:column;align-items:center;">
          <div style="background:${bg};color:white;width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:bold;border:2px solid white;box-shadow:0 2px 4px rgba(0,0,0,0.3);">${label}</div>
          <div style="background:white;border:1px solid ${bg};color:#333;padding:1px 6px;border-radius:8px;font-size:10px;font-weight:bold;margin-top:2px;white-space:nowrap;box-shadow:0 1px 2px rgba(0,0,0,0.2);">${escapeHtml(p.name)}</div>
        </div>
      `;
      new window.kakao.maps.CustomOverlay({
        position: new window.kakao.maps.LatLng(p.lat, p.lng),
        content: el,
        yAnchor: 0.5,
        map,
      });
    });

    let polylines: any[] = [];
    let fullBounds: any = bounds;
    const toLatLng = (p: { lat: number; lng: number }) => new window.kakao.maps.LatLng(p.lat, p.lng);

    // 고른 길을 그린다. 찻길을 모르면 점선으로 곧게 잇는다.
    const redrawPolylines = () => {
      for (const pl of polylines) pl.setMap(null);
      polylines = points.slice(1).map((b, i) => {
        const path = routeRef.current?.sections[i]?.path ?? [];
        return new window.kakao.maps.Polyline({
          map,
          path: path.length > 1 ? path.map(([lat, lng]) => toLatLng({ lat, lng })) : [toLatLng(points[i]), toLatLng(b)],
          strokeWeight: 5,
          strokeColor: segmentColors[i % segmentColors.length],
          strokeOpacity: path.length > 1 ? 0.85 : 0.5,
          strokeStyle: path.length > 1 ? 'solid' : 'shortdash',
        });
      });
    };
    drawRef.current = () => {
      fullBounds = new window.kakao.maps.LatLngBounds();
      points.forEach((p) => fullBounds.extend(toLatLng(p)));
      routeRef.current?.sections.forEach((s) => s.path.forEach(([lat, lng]) => fullBounds.extend(toLatLng({ lat, lng }))));
      redrawPolylines();
      fitToBounds(fullBounds);
    };
    drawRef.current();

    // Debounced redraw to avoid excessive re-rendering during zoom/pan
    let redrawTimer: number | null = null;
    const scheduleRedraw = () => {
      if (redrawTimer !== null) window.clearTimeout(redrawTimer);
      redrawTimer = window.setTimeout(() => {
        redrawTimer = null;
        if (cancelled) return;
        redrawPolylines();
      }, 150);
    };

    const onZoom = () => scheduleRedraw();
    const onCenter = () => scheduleRedraw();
    window.kakao.maps.event.addListener(map, 'zoom_changed', onZoom);
    window.kakao.maps.event.addListener(map, 'center_changed', onCenter);

    // ResizeObserver: relayout + refit whenever the map container resizes (modal open animation, viewport change)
    let resizeTimer: number | null = null;
    const onResize = () => {
      if (resizeTimer !== null) window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        resizeTimer = null;
        if (cancelled) return;
        map.relayout();
        fitToBounds(fullBounds);
        redrawPolylines();
      }, 100);
    };
    const ro = new ResizeObserver(() => onResize());
    if (mapRef.current) ro.observe(mapRef.current);
    window.addEventListener('resize', onResize);

    return () => {
      cancelled = true;
      initialTimers.forEach((t) => window.clearTimeout(t));
      if (redrawTimer !== null) window.clearTimeout(redrawTimer);
      if (resizeTimer !== null) window.clearTimeout(resizeTimer);
      window.removeEventListener('resize', onResize);
      ro.disconnect();
      window.kakao.maps.event.removeListener(map, 'zoom_changed', onZoom);
      window.kakao.maps.event.removeListener(map, 'center_changed', onCenter);
      for (const pl of polylines) {
        try { pl.setMap(null); } catch (e) { /* noop */ }
      }
      polylines = [];
      drawRef.current = null;
    };
  }, [showInAppMap, routePlaces, school]);

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-end md:items-center justify-center" onClick={onClose}>
      <div className={`bg-card rounded-t-2xl md:rounded-2xl shadow-2xl w-full ${showInAppMap ? 'max-w-6xl' : 'max-w-md'} max-h-[calc(100dvh-0.75rem)] overflow-hidden transition-all flex flex-col`} onClick={e => e.stopPropagation()}>
        <div className="p-4 border-b flex items-center justify-between bg-primary/10">
          <h2 className="text-base font-bold text-foreground flex items-center gap-2">
            <Route size={18} className="text-primary" /> 경로 탐험 모드
          </h2>
          <button onClick={onClose} aria-label="경로 탐험 창 닫기" className="text-muted-foreground hover:text-foreground cursor-pointer"><X size={20} /></button>
        </div>


        <div className={`flex flex-col md:flex-row max-h-[82vh]`}>
          {/* Left: route list */}
          <div className={`p-4 overflow-auto ${showInAppMap ? 'md:w-[360px] md:border-r max-h-[38vh] md:max-h-[82vh]' : 'w-full max-h-[70vh]'}`}>
          {/* 길 고르기와 거리·시간 */}
          {routePlaces.length >= 1 && (
            <div className="mb-3 rounded-xl border border-primary/20 bg-primary/10 p-3" aria-live="polite">
              <p className="mb-2 text-sm font-bold text-foreground">학교에서 {routePlaces.length}곳을 차례로 가는 길</p>
              {loading ? (
                <p className="text-sm text-muted-foreground">길을 찾고 있어요...</p>
              ) : route ? (
                <>
                  <div className="grid grid-cols-2 gap-2" role="group" aria-label="길 고르기">
                    {choices.map(({ id, label }) => {
                      const r = result!.routes[id]!;
                      const on = selected?.id === id;
                      return (
                        <button key={id} type="button" aria-pressed={on} onClick={() => setOption(id)}
                          className={`rounded-xl border-2 p-2 text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${choices.length === 1 ? 'col-span-2' : ''} ${on ? 'border-primary bg-card' : 'border-transparent bg-card/60 hover:border-primary/40'}`}>
                          <span className={`block text-sm font-bold ${on ? 'text-primary' : 'text-muted-foreground'}`}>{label}</span>
                          <span className="block text-lg font-bold leading-tight text-foreground">{result!.source === 'osrm' && '약 '}{formatDuration(r.duration)}</span>
                          <span className="block text-sm text-muted-foreground">{formatDistance(r.distance)}{r.toll > 0 && ` · 통행료 ${r.toll.toLocaleString('ko-KR')}원`}</span>
                        </button>
                      );
                    })}
                  </div>
                  {route.ferry && <p className="mt-2 text-sm font-bold text-foreground">⛴️ 배를 타는 구간이 있어요. 배 시간에 따라 걸리는 시간이 크게 달라져요.</p>}
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                    {result!.source === 'kakao'
                      ? `${selected!.help} 🚗 자동차로 가는 시간이고, 지금 교통 상황에 따라 달라져요. (카카오모빌리티)`
                      : '🚗 찻길을 따라 잰 거리예요. 교통 상황은 넣지 않아서 실제로는 더 걸릴 수 있어요. (OSRM)'}
                  </p>
                </>
              ) : (
                <>
                  {noRoad && <p className="mb-1 text-sm font-bold text-foreground">찻길로 이어지지 않는 곳이 있어요. 배를 타거나 걸어야 할 수 있어요.</p>}
                  <p className="text-sm text-foreground">곧은 줄로 재면 {formatDistance(totalDistance * 1000)}예요.</p>
                  {!noRoad && <p className="mt-1 text-xs text-muted-foreground">지금은 길을 찾지 못했어요. 실제 길은 이보다 멀어요.</p>}
                </>
              )}
            </div>
          )}

          {/* Start: School */}
          <div className="flex items-center gap-2 mb-2">
            <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-xs font-bold flex-shrink-0">🏫</div>
            <span className="text-sm font-bold text-foreground">{school.name} (출발)</span>
          </div>

          {/* Route places */}
          {routePlaces.map((place, index) => {
            const prevLat = index === 0 ? school.lat : routePlaces[index - 1].lat;
            const prevLng = index === 0 ? school.lng : routePlaces[index - 1].lng;
            const section = route?.sections[index];
            const straight = getDistance(prevLat, prevLng, place.lat, place.lng) * 1000;
            const color = categoryColors[place.category];
            const roadEnd = section?.path.at(-1);
            const fromRoad = roadEnd ? getDistance(roadEnd[0], roadEnd[1], place.lat, place.lng) * 1000 : 0;

            return (
              <div key={place.id}>
                <div className="ml-3.5 border-l-2 border-dashed border-muted-foreground/30 h-4 flex items-center pl-4">
                  <span className="text-xs text-muted-foreground">{section ? `${formatDistance(section.distance)} · 🚗 ${formatDuration(section.duration)}` : loading ? '...' : `곧은 줄로 ${formatDistance(straight)}`}</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 text-white" style={{ backgroundColor: color }}>
                    {index + 1}
                  </div>
                  <button onClick={() => onPlaceSelect(place)} className="flex-1 text-left min-w-0 cursor-pointer hover:underline">
                    <span className="text-sm font-bold text-foreground truncate block">{categoryIcons[place.category]} {place.name}</span>
                    {fromRoad > FAR_FROM_ROAD && <span className="block text-xs text-muted-foreground">찻길에서 {formatDistance(fromRoad)}쯤 떨어져 있어요. 걷거나 배를 타요.</span>}
                  </button>
                  <div className="flex items-center gap-0.5 flex-shrink-0">
                    <button onClick={() => movePlace(index, -1)} disabled={index === 0} aria-label={`${place.name} 위로 이동`} className="p-1 rounded text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer"><ChevronUp size={14} /></button>
                    <button onClick={() => movePlace(index, 1)} disabled={index === routePlaces.length - 1} aria-label={`${place.name} 아래로 이동`} className="p-1 rounded text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer"><ChevronDown size={14} /></button>
                    <button onClick={() => removePlace(index)} aria-label={`${place.name} 경로에서 빼기`} className="p-1 rounded text-destructive/70 hover:text-destructive cursor-pointer"><Trash2 size={14} /></button>
                  </div>
                </div>
              </div>
            );
          })}

          {/* Add button / Picker */}
          {routePlaces.length >= MAX_ROUTE_PLACES ? (
            <p className="mt-3 text-center text-sm text-muted-foreground">한 번에 {MAX_ROUTE_PLACES}곳까지 고를 수 있어요.</p>
          ) : !showPicker ? (
            <button onClick={() => setShowPicker(true)}
              className="mt-3 w-full flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border-2 border-dashed border-primary/30 text-primary text-sm font-medium cursor-pointer hover:bg-primary/5 transition-colors">
              <Plus size={16} /> 장소 추가
            </button>
          ) : (
            <div className="mt-3 border rounded-xl p-3 bg-muted/30">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-foreground">장소 선택</span>
                <button onClick={() => { setShowPicker(false); setSearchTerm(''); }} aria-label="장소 선택 닫기" className="text-muted-foreground cursor-pointer"><X size={16} /></button>
              </div>

              {/* Category filter chips */}
              <div className="flex gap-1 flex-wrap mb-2">
                <button
                  onClick={() => setSelectedCategory('all')}
                  className="px-2 py-1 rounded-full text-xs font-bold cursor-pointer transition-colors"
                  style={{
                    backgroundColor: selectedCategory === 'all' ? 'hsl(var(--primary))' : 'hsl(var(--muted))',
                    color: selectedCategory === 'all' ? 'hsl(var(--primary-foreground))' : 'hsl(var(--muted-foreground))',
                  }}
                >
                  전체
                </button>
                {allCategories.map(cat => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className="px-2 py-1 rounded-full text-xs font-bold cursor-pointer transition-colors"
                    style={{
                      backgroundColor: selectedCategory === cat ? categoryColors[cat] : categoryColors[cat] + '20',
                      color: selectedCategory === cat ? 'white' : categoryColors[cat],
                    }}
                  >
                    {categoryIcons[cat]} {categoryLabels[cat].split(' ').pop()}
                  </button>
                ))}
              </div>

              <input value={searchTerm} onChange={e => setSearchTerm(e.target.value)} placeholder="장소 검색..."
                className="w-full px-3 py-2 rounded-lg border bg-background text-foreground text-sm mb-2 focus:outline-none focus:ring-2 focus:ring-primary" />

              <div className="text-xs text-muted-foreground mb-1">총 {filteredPlaces.length}개 장소</div>

              <div className="max-h-40 overflow-auto space-y-1">
                {filteredPlaces.length === 0 ? (
                  <EmptyState
                    icon="🔍"
                    title="찾은 장소가 없어요."
                    description="다른 이름이나 장소 종류로 다시 찾아보세요."
                  />
                ) : (
                  filteredPlaces.slice(0, 30).map(p => (
                    <button key={p.id} onClick={() => addPlace(p)}
                      className="w-full flex items-center gap-2 p-2 rounded-lg hover:bg-muted cursor-pointer text-left">
                      <span className="text-base">{categoryIcons[p.category]}</span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{p.name}</p>
                        <p className="text-xs text-muted-foreground truncate">{p.address}</p>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Actions */}
          {routePlaces.length >= 1 && (
            <div className="mt-4 space-y-2">
              <button onClick={() => setShowInAppMap(v => !v)}
                className="w-full flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-bold cursor-pointer hover:opacity-90 transition-opacity">
                <MapIcon size={14} /> {showInAppMap ? '지도 숨기기' : '앱에서 경로 보기'}
              </button>
              <button onClick={() => { setRoutePlaces([]); setShowInAppMap(false); }}
                className="w-full px-3 py-2 rounded-xl bg-muted text-muted-foreground text-xs font-medium cursor-pointer hover:bg-muted/80 transition-colors">
                처음부터
              </button>
            </div>
          )}
          </div>

          {/* Right: in-app map */}
          {showInAppMap && (
            <div className="flex-1 p-3 md:p-4 bg-muted/20">
              <div ref={mapRef} className="w-full h-[55vh] md:h-[78vh] rounded-xl border overflow-hidden" />
              <p className="text-xs text-muted-foreground mt-1.5 text-center">🟢 출발 학교 · 🔢 경로 순서 · 색깔 선은 찻길, 점선은 곧은 줄이에요</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default RouteExplorer;
