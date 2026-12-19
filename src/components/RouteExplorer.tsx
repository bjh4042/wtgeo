import { useState, useMemo, useEffect, useRef } from 'react';
import { escapeHtml } from '@/lib/safeHtml';
import { Place, PlaceCategory, categoryIcons, categoryColors, categoryLabels, getDistance, getEstimatedTime } from '@/data/places';
import { School } from '@/data/schools';
import { getMergedPlacesByGrade } from '@/data/dataManager';
import { X, Plus, Trash2, Route, ChevronUp, ChevronDown, Map as MapIcon } from 'lucide-react';
import { useModalBehavior } from '@/hooks/useModalBehavior';
import EmptyState from '@/components/EmptyState';

interface RouteExplorerProps {
  grade: 3 | 4;
  school: School;
  onClose: () => void;
  onPlaceSelect: (place: Place) => void;
}

const allCategories: PlaceCategory[] = ['tourism', 'nature', 'culture', 'public', 'experience', 'market'];

const RouteExplorer = ({ grade, school, onClose, onPlaceSelect }: RouteExplorerProps) => {
  const [routePlaces, setRoutePlaces] = useState<Place[]>([]);
  const [showPicker, setShowPicker] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<PlaceCategory | 'all'>('all');
  const [showInAppMap, setShowInAppMap] = useState(false);
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);

  useModalBehavior(onClose);


  // Distinct colors per route segment
  const segmentColors = ['#FF6B35', '#3B82F6', '#22C55E', '#A855F7', '#EAB308', '#EC4899', '#06B6D4', '#F97316', '#8B5CF6', '#10B981'];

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

  // In-app map only — Kakao external links removed per user request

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
    mapInstanceRef.current = map;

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
    requestAnimationFrame(() => fitToBounds(bounds));
    const initialTimers: number[] = [];
    [120, 320, 600].forEach((delay) => {
      const t = window.setTimeout(() => {
        if (cancelled) return;
        map.relayout();
        fitToBounds(bounds);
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

    // Fetch road route per segment from OSRM (public, no key) and draw distinct-colored polylines
    const fetchSegment = async (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => {
      try {
        const url = `https://router.project-osrm.org/route/v1/driving/${a.lng},${a.lat};${b.lng},${b.lat}?overview=full&geometries=geojson`;
        const res = await fetch(url);
        if (!res.ok) throw new Error('OSRM failed');
        const json = await res.json();
        const coords: [number, number][] = json?.routes?.[0]?.geometry?.coordinates || [];
        // OSRM returns [lng, lat]; convert to Kakao LatLng
        return coords.map(([lng, lat]) => new window.kakao.maps.LatLng(lat, lng));
      } catch (e) {
        console.warn('[RouteExplorer] OSRM failed, falling back to straight line', e);
        return [new window.kakao.maps.LatLng(a.lat, a.lng), new window.kakao.maps.LatLng(b.lat, b.lng)];
      }
    };

    let polylines: any[] = [];
    let segmentPaths: any[][] = [];
    let fullBounds: any = new window.kakao.maps.LatLngBounds();
    points.forEach(p => fullBounds.extend(new window.kakao.maps.LatLng(p.lat, p.lng)));

    // Safely (re)attach polylines to the map — useful after zoom/pan/relayout.
    // Strong reference management: clear array AFTER detaching from map to avoid duplicates.
    const redrawPolylines = () => {
      if (polylines.length > 0) {
        for (const pl of polylines) {
          try { pl.setMap(null); } catch (e) { /* noop */ }
        }
        polylines.length = 0;
      }
      segmentPaths.forEach((path, i) => {
        if (!path || path.length === 0) return;
        const color = segmentColors[i % segmentColors.length];
        const polyline = new window.kakao.maps.Polyline({
          path,
          strokeWeight: 5,
          strokeColor: color,
          strokeOpacity: 0.85,
          strokeStyle: 'solid',
        });
        polyline.setMap(map);
        polylines.push(polyline);
      });
    };

    (async () => {
      for (let i = 0; i < points.length - 1; i++) {
        const a = points[i];
        const b = points[i + 1];
        const path = await fetchSegment(a, b);
        if (cancelled) return;
        segmentPaths[i] = path;
        path.forEach((latlng: any) => fullBounds.extend(latlng));
      }

      if (cancelled) return;
      // Draw all polylines once, after segments are computed (prevents duplicates from incremental draws)
      redrawPolylines();
      // Refit so the entire route is visible regardless of zoom
      fitToBounds(fullBounds);
    })();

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
      polylines.length = 0;
      mapInstanceRef.current = null;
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
          {/* Route summary */}
          {routePlaces.length >= 1 && totalDistance > 0 && (
            <div className="mb-3 p-3 rounded-xl bg-primary/10 border border-primary/20">
              <div className="flex items-center justify-between text-sm">
                <span className="font-bold text-foreground">총 {routePlaces.length}개 장소</span>
                <span className="text-primary font-bold">
                  {totalDistance < 1 ? `${Math.round(totalDistance * 1000)}m` : `${totalDistance.toFixed(1)}km`} · 🚗 {getEstimatedTime(totalDistance)}
                </span>
              </div>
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
            const dist = getDistance(prevLat, prevLng, place.lat, place.lng);
            const color = categoryColors[place.category];

            return (
              <div key={place.id}>
                <div className="ml-3.5 border-l-2 border-dashed border-muted-foreground/30 h-4 flex items-center pl-4">
                  <span className="text-xs text-muted-foreground">{dist < 1 ? `${Math.round(dist * 1000)}m` : `${dist.toFixed(1)}km`}</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 text-white" style={{ backgroundColor: color }}>
                    {index + 1}
                  </div>
                  <button onClick={() => onPlaceSelect(place)} className="flex-1 text-left min-w-0 cursor-pointer hover:underline">
                    <span className="text-sm font-bold text-foreground truncate block">{categoryIcons[place.category]} {place.name}</span>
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
          {!showPicker ? (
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
                  className="px-2 py-1 rounded-full text-[10px] font-bold cursor-pointer transition-colors"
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
                    className="px-2 py-1 rounded-full text-[10px] font-bold cursor-pointer transition-colors"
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

              <div className="text-[10px] text-muted-foreground mb-1">총 {filteredPlaces.length}개 장소</div>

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
              <p className="text-[10px] text-muted-foreground mt-1.5 text-center">🟢 출발 학교 · 🔢 경로 순서 · 구간별 색상 선이 실제 도로 경로입니다</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default RouteExplorer;
