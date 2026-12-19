import { useEffect, useRef, useState, useCallback, ReactNode } from 'react';
import { escapeHtml } from '@/lib/safeHtml';
import { Place, PlaceCategory, PublicSubCategory, categoryColors, categoryIcons, publicSubCategoryColors } from '@/data/places';
import { MapContent, ContentCategory, contentCategoryColors, contentCategoryIcons } from '@/data/content';
import { getMergedPlacesByGrade, getMergedContentByCategory, getMergedSchools } from '@/data/dataManager';
import { School } from '@/data/schools';
import { MapPin, Plus, Minus, School as SchoolIcon } from 'lucide-react';
import Compass from '@/components/Compass';
import CitySelect from '@/components/CitySelect';
import { cityOf, spreadCities } from '@/lib/cityFilter';

declare global {
  interface Window {
    kakao: any;
  }
}

interface KakaoMapProps {
  school: School;
  grade: 3 | 4;
  selectedPlace: Place | null;
  onPlaceSelect: (place: Place) => void;
  selectedContent: MapContent | null;
  onContentSelect: (content: MapContent) => void;
  activeCategories: ContentCategory[];
  activePlaceCategories?: PlaceCategory[];
  activePublicSubCategories?: PublicSubCategory[] | null;
  zoomIn?: boolean;
  onZoomComplete?: () => void;
  isZooming?: boolean;
  visiblePlaceIds?: Set<string> | null;
  focusLocation?: { lat: number; lng: number; key: string } | null;
  /** 4학년: 고른 시·군 (null 이면 경남 전체) */
  cityFilter?: string | null;
  onCityFilterChange?: (id: string | null) => void;
  /** 내 마음 지도에서 고른 곳 */
  stickers?: { id: string; name: string; emoji: string; lat: number; lng: number }[];
  /** 지도를 불러오지 못했을 때 대신 보여 줄 내용 */
  fallback?: ReactNode;
}

type MapKind = 'road' | 'satellite' | 'terrain';
const MAP_KINDS: { id: MapKind; label: string }[] = [{ id: 'road', label: '일반' }, { id: 'satellite', label: '위성' }, { id: 'terrain', label: '지형' }];

const KAKAO_API_KEY = (import.meta.env.VITE_KAKAO_API_KEY as string) || 'e59d21f6d3e29ccff958317c0b44fcbb';

/** 이 단계부터는 글자가 겹치므로 시·군별 개수로 묶어서 보여 준다. (4학년, 경남 전체) */
const GROUP_LEVEL = 9;

const ZOOM_STAGES = [
  { level: 12, delay: 1800 },
  { level: 8, delay: 1800 },
  { level: 4, delay: 1800 },
  { level: 2, delay: 800 },
];

// SDK 스크립트는 앱 전체에서 한 번만 로드한다(재진입 시 중복 <script> 삽입 방지).
// 느린 교실 Wi-Fi에서 응답이 오지 않는 경우를 대비해 타임아웃을 둔다.
const SDK_TIMEOUT_MS = 12000;
let kakaoSdkPromise: Promise<void> | null = null;

function loadKakaoSdk(): Promise<void> {
  if (window.kakao?.maps) return Promise.resolve();
  if (kakaoSdkPromise) return kakaoSdkPromise;

  kakaoSdkPromise = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${KAKAO_API_KEY}&autoload=false`;
    script.async = true;

    const timeoutId = window.setTimeout(() => {
      kakaoSdkPromise = null;
      reject(new Error('KAKAO_SDK_TIMEOUT'));
    }, SDK_TIMEOUT_MS);

    script.onload = () => {
      window.clearTimeout(timeoutId);
      window.kakao.maps.load(() => resolve());
    };
    script.onerror = () => {
      window.clearTimeout(timeoutId);
      kakaoSdkPromise = null;
      reject(new Error('KAKAO_SDK_LOAD_FAILED'));
    };

    document.head.appendChild(script);
  });

  return kakaoSdkPromise;
}


function getZoomMessage(stageIndex: number, district: string): string {
  switch (stageIndex) {
    case 0: return '대한민국';
    case 1: return '📍 경상남도 거제시';
    case 2: return `🏫 우리 학교는 ${district}에 있어요!`;
    default: return '';
  }
}

const KakaoMap = ({ school, grade, selectedPlace, onPlaceSelect, selectedContent, onContentSelect, activeCategories, activePlaceCategories, activePublicSubCategories, zoomIn, onZoomComplete, isZooming, visiblePlaceIds, focusLocation, cityFilter = null, onCityFilterChange, stickers, fallback }: KakaoMapProps) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<any>(null);
  const overlaysRef = useRef<any[]>([]);
  const [markerCount, setMarkerCount] = useState(0);
  // 축척 글자는 상태로 관리한다. (DOM 에 직접 쓰면 표시 영역이 다시 만들어질 때 '축척: ...' 으로 되돌아간다)
  const [scaleText, setScaleText] = useState('축척: ...');
  /** 시·군으로 묶어야 할 만큼 멀 때의 지도 단계 (가까우면 0) */
  const [farLevel, setFarLevel] = useState(0);
  const zoomTimeoutsRef = useRef<number[]>([]);
  const zoomRunIdRef = useRef(0);
  const [isLoaded, setIsLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [zoomMessage, setZoomMessage] = useState<string | null>(null);
  const [mapKind, setMapKind] = useState<MapKind>('road');
  const [showStickers, setShowStickers] = useState(true);

  const clearZoomTimeouts = useCallback(() => {
    zoomTimeoutsRef.current.forEach((timeoutId) => window.clearTimeout(timeoutId));
    zoomTimeoutsRef.current = [];
  }, []);

  const scheduleZoomTimeout = useCallback((callback: () => void, delay: number) => {
    const timeoutId = window.setTimeout(() => {
      zoomTimeoutsRef.current = zoomTimeoutsRef.current.filter((id) => id !== timeoutId);
      callback();
    }, delay);

    zoomTimeoutsRef.current.push(timeoutId);
    return timeoutId;
  }, []);

  useEffect(() => {
    if (window.kakao?.maps) { setIsLoaded(true); return; }
    if (!KAKAO_API_KEY) { setError('API_KEY_MISSING'); return; }
    let cancelled = false;
    loadKakaoSdk()
      .then(() => { if (!cancelled) setIsLoaded(true); })
      .catch(() => { if (!cancelled) setError('Kakao Maps SDK 로딩 실패'); });
    return () => { cancelled = true; };
  }, []);

  // 지도 SDK를 못 불러온 경우에도 확대 연출을 끝내서
  // 헤더·검색·카테고리 UI가 계속 숨겨진 상태로 남지 않게 한다.
  useEffect(() => {
    if (error) onZoomComplete?.();
  }, [error, onZoomComplete]);


  const updateScale = useCallback(() => {
    if (!mapInstance.current) return;
    const level = mapInstance.current.getLevel();
    setFarLevel(level >= GROUP_LEVEL ? level : 0);
    const scaleMap: Record<number, string> = {
      1: '20m', 2: '30m', 3: '50m', 4: '100m', 5: '250m',
      6: '500m', 7: '1km', 8: '2km', 9: '4km', 10: '8km',
      11: '16km', 12: '32km', 13: '64km', 14: '128km',
    };
    setScaleText(`축척: ${scaleMap[level] || `레벨 ${level}`}`);
  }, []);

  const handleZoomIn = useCallback(() => {
    if (!mapInstance.current) return;
    const level = mapInstance.current.getLevel();
    if (level > 1) mapInstance.current.setLevel(level - 1, { animate: true });
  }, []);

  const handleZoomOut = useCallback(() => {
    if (!mapInstance.current) return;
    const level = mapInstance.current.getLevel();
    if (level < 14) mapInstance.current.setLevel(level + 1, { animate: true });
  }, []);

  const handleGoToSchool = useCallback(() => {
    if (!mapInstance.current) return;
    const center = new window.kakao.maps.LatLng(school.lat, school.lng);
    mapInstance.current.panTo(center);
  }, [school]);

  useEffect(() => {
    if (!isLoaded || !mapRef.current) return;

    clearZoomTimeouts();
    const runId = zoomRunIdRef.current + 1;
    zoomRunIdRef.current = runId;

    const center = new window.kakao.maps.LatLng(school.lat, school.lng);
    const startLevel = zoomIn ? ZOOM_STAGES[0].level : 3;

    mapInstance.current = new window.kakao.maps.Map(mapRef.current, { center, level: startLevel });
    const currentMap = mapInstance.current;

    const schoolMarker = new window.kakao.maps.Marker({ position: center, map: currentMap });
    const schoolInfo = new window.kakao.maps.InfoWindow({
      content: `<div style="padding:0.5rem 0.75rem;font-size:1rem;font-weight:bold;white-space:nowrap;">🏫 ${escapeHtml(school.name)}</div>`,
    });
    schoolInfo.open(currentMap, schoolMarker);

    const isStaleRun = () => zoomRunIdRef.current !== runId || mapInstance.current !== currentMap;

    const finishZoomSequence = () => {
      if (isStaleRun()) return;
      setZoomMessage(null);
      const pos = new window.kakao.maps.LatLng(school.lat, school.lng);
      currentMap.setCenter(pos);
      onZoomComplete?.();
    };

    const waitForMapIdle = (callback: () => void) => {
      if (isStaleRun()) return;

      let settled = false;
      let fallbackId: number | null = null;

      const handleIdle = () => finalize();

      const finalize = () => {
        if (settled) return;
        settled = true;

        window.kakao.maps.event.removeListener(currentMap, 'idle', handleIdle);

        if (fallbackId !== null) {
          window.clearTimeout(fallbackId);
          zoomTimeoutsRef.current = zoomTimeoutsRef.current.filter((id) => id !== fallbackId);
        }

        if (isStaleRun()) return;
        callback();
      };

      fallbackId = scheduleZoomTimeout(finalize, 1500);
      window.kakao.maps.event.addListener(currentMap, 'idle', handleIdle);
    };

    const smoothZoom = (targetLevel: number, onDone: () => void) => {
      if (isStaleRun()) return;

      const currentLevel = currentMap.getLevel();
      if (currentLevel === targetLevel) {
        onDone();
        return;
      }

      const delta = currentLevel > targetLevel ? -1 : 1;
      currentMap.setLevel(currentLevel + delta, { animate: true });
      waitForMapIdle(() => smoothZoom(targetLevel, onDone));
    };

    window.kakao.maps.event.addListener(currentMap, 'zoom_changed', updateScale);
    updateScale();

    if (zoomIn) {
      let stageIdx = 0;

      const runStage = () => {
        if (isStaleRun()) return;

        if (stageIdx >= ZOOM_STAGES.length) {
          finishZoomSequence();
          return;
        }

        const stage = ZOOM_STAGES[stageIdx];
        const pos = new window.kakao.maps.LatLng(school.lat, school.lng);
        const msg = getZoomMessage(stageIdx, school.district);

        setZoomMessage(msg || null);
        currentMap.setCenter(pos);

        smoothZoom(stage.level, () => {
          if (isStaleRun()) return;
          stageIdx += 1;
          scheduleZoomTimeout(runStage, stage.delay);
        });
      };

      scheduleZoomTimeout(runStage, 800);
    } else {
      setZoomMessage(null);
      scheduleZoomTimeout(() => {
        if (isStaleRun()) return;
        const pos = new window.kakao.maps.LatLng(school.lat, school.lng);
        currentMap.setCenter(pos);
      }, 100);
    }

    return () => {
      zoomRunIdRef.current += 1;
      clearZoomTimeouts();
      window.kakao.maps.event.removeListener(currentMap, 'zoom_changed', updateScale);
      overlaysRef.current.forEach(o => o.setMap(null));
      overlaysRef.current = [];
    };
    // 학교 객체가 새 참조로 갱신되어도(관리자 편집 동기화 등)
    // 실제 위치·이름이 같으면 지도 인스턴스를 다시 만들지 않는다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoaded, school.name, school.lat, school.lng, school.district, grade]);

  // Add markers for active categories - using merged data
  // Skip rendering markers while zoom animation is in progress
  useEffect(() => {
    if (!isLoaded || !mapInstance.current || isZooming) return;

    overlaysRef.current.forEach(o => o.setMap(null));
    overlaysRef.current = [];

    const grouped = grade === 4 && !cityFilter && farLevel > 0;
    const counts: Record<string, number> = {};
    /** 지도에 이름표를 달지 정한다. 묶어서 보여 줄 때는 개수만 센다. */
    const shouldDraw = (item: Place | MapContent, isSelected: boolean) => {
      if (grade !== 4 || isSelected) return true;
      const city = cityOf(item);
      if (cityFilter) return city === cityFilter;
      if (grouped) counts[city] = (counts[city] ?? 0) + 1;
      return !grouped;
    };

    if (activeCategories.includes('place')) {
      const allPlaces = getMergedPlacesByGrade(grade);
      let places = activePlaceCategories
        ? allPlaces.filter(p => activePlaceCategories.includes(p.category))
        : allPlaces;
      // Filter public places by subcategory: null = show all public, [] = show none, otherwise = show only selected subs
      if (activePublicSubCategories !== undefined && activePublicSubCategories !== null) {
        const subs = activePublicSubCategories;
        places = places.filter(p => {
          if (p.category === 'public') {
            return p.subCategory ? subs.includes(p.subCategory) : false;
          }
          return true;
        });
      }
      // For grade 4, only show places that are in the visible set
      if (visiblePlaceIds) {
        places = places.filter(p => visiblePlaceIds.has(p.id));
      }
      places.forEach((place) => {
        const position = new window.kakao.maps.LatLng(place.lat, place.lng);
        const color = (place.category === 'public' && place.subCategory) ? publicSubCategoryColors[place.subCategory] : categoryColors[place.category];
        const icon = categoryIcons[place.category];
        const isSelected = selectedPlace?.id === place.id;
        if (!shouldDraw(place, isSelected)) return;

        const el = document.createElement('div');
        el.innerHTML = `<div style="
          background:${color};color:white;
          padding:${isSelected ? '0.5rem 0.9rem' : '0.4rem 0.75rem'};
          border-radius:20px;font-size:${isSelected ? '1rem' : '0.875rem'};font-weight:600;
          white-space:nowrap;cursor:pointer;
          box-shadow:${isSelected ? `0 4px 16px ${color}80` : '0 2px 8px rgba(0,0,0,0.2)'};
          transform:${isSelected ? 'scale(1.15)' : 'scale(1)'};
          transition:all 0.3s cubic-bezier(0.34,1.56,0.64,1);
          border:${isSelected ? '2px solid white' : 'none'};
          z-index:${isSelected ? '100' : '1'};
        ">${icon} ${escapeHtml(place.name)}</div>`;

        const overlay = new window.kakao.maps.CustomOverlay({
          position, content: el, yAnchor: 1.3,
          zIndex: isSelected ? 100 : 1, map: mapInstance.current,
        });
        el.addEventListener('click', () => onPlaceSelect(place));
        overlaysRef.current.push(overlay);
      });

      // When education subcategory is active (or all subs), also render elementary schools as markers (grade 3 only)
      const showSchools =
        grade === 3 &&
        activePlaceCategories?.includes('public') &&
        (!activePublicSubCategories || activePublicSubCategories.includes('education'));
      if (showSchools) {
        const eduColor = publicSubCategoryColors.education;
        const allSchools = getMergedSchools();
        allSchools.forEach((s) => {
          if (s.lat == null || s.lng == null) return;
          if (s.name === school.name) return; // skip currently-selected school (already marked)
          const position = new window.kakao.maps.LatLng(s.lat, s.lng);
          const el = document.createElement('div');
          el.innerHTML = `<div style="
            background:${eduColor};color:white;
            padding:0.4rem 0.75rem;border-radius:20px;font-size:0.875rem;font-weight:600;
            white-space:nowrap;cursor:pointer;
            box-shadow:0 2px 8px rgba(0,0,0,0.2);
            transition:all 0.3s cubic-bezier(0.34,1.56,0.64,1);
          ">🏫 ${escapeHtml(s.name)}</div>`;
          const overlay = new window.kakao.maps.CustomOverlay({
            position, content: el, yAnchor: 1.3, zIndex: 1, map: mapInstance.current,
          });
          el.addEventListener('click', () => {
            mapInstance.current.panTo(position);
          });
          overlaysRef.current.push(overlay);
        });
      }
    }

    const contentCategories = activeCategories.filter(c => c !== 'place');
    contentCategories.forEach((cat) => {
      const items = getMergedContentByCategory(cat, grade);
      const color = contentCategoryColors[cat];
      const catIcon = contentCategoryIcons[cat];

      items.forEach((item) => {
        const position = new window.kakao.maps.LatLng(item.lat, item.lng);
        const isSelected = selectedContent?.id === item.id;
        if (!shouldDraw(item, isSelected)) return;

        const el = document.createElement('div');
        el.innerHTML = `<div style="
          background:${color};color:white;
          padding:${isSelected ? '0.5rem 0.9rem' : '0.4rem 0.75rem'};
          border-radius:20px;font-size:${isSelected ? '1rem' : '0.875rem'};font-weight:600;
          white-space:nowrap;cursor:pointer;
          box-shadow:${isSelected ? `0 4px 16px ${color}80` : '0 2px 8px rgba(0,0,0,0.2)'};
          transform:${isSelected ? 'scale(1.15)' : 'scale(1)'};
          transition:all 0.3s cubic-bezier(0.34,1.56,0.64,1);
          border:${isSelected ? '2px solid white' : 'none'};
          z-index:${isSelected ? '100' : '1'};
        ">${escapeHtml(item.icon || catIcon)} ${escapeHtml(item.name)}</div>`;

        const overlay = new window.kakao.maps.CustomOverlay({
          position, content: el, yAnchor: 1.3,
          zIndex: isSelected ? 100 : 1, map: mapInstance.current,
        });
        el.addEventListener('click', () => onContentSelect(item));
        overlaysRef.current.push(overlay);
      });
    });
    spreadCities(Object.keys(counts), farLevel).forEach((city) => {
      const count = counts[city.id];
      const el = document.createElement('button');
      el.type = 'button';
      el.setAttribute('aria-label', `${city.name} ${count}곳 보기`);
      el.style.cssText = 'display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:42px;height:40px;padding:0 5px;border-radius:12px;border:2px solid white;background:hsl(var(--primary));color:hsl(var(--primary-foreground));font-weight:700;line-height:1.15;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,0.3);';
      el.innerHTML = `<span style="font-size:13px">${escapeHtml(city.name.replace(/(특례시|시|군)$/, ''))}</span><span style="font-size:15px">${count}</span>`;
      el.addEventListener('click', () => onCityFilterChange?.(city.id));
      overlaysRef.current.push(new window.kakao.maps.CustomOverlay({
        position: new window.kakao.maps.LatLng(city.lat, city.lng), content: el, yAnchor: 0.5, zIndex: 2, clickable: true, map: mapInstance.current,
      }));
    });
    setMarkerCount(overlaysRef.current.length);
  }, [isLoaded, grade, activeCategories, activePlaceCategories, activePublicSubCategories, selectedPlace, selectedContent, onPlaceSelect, onContentSelect, visiblePlaceIds, isZooming, cityFilter, onCityFilterChange, farLevel]);

  /** 표시한 곳이 모두 보이도록 지도를 넓힌다. */
  const fitMarkers = useCallback(() => {
    if (!mapInstance.current || overlaysRef.current.length === 0) return;
    const bounds = new window.kakao.maps.LatLngBounds();
    overlaysRef.current.forEach((o) => bounds.extend(o.getPosition()));
    // 휴대폰에서는 왼쪽 위 단추와 아래 메뉴에 가리지 않으면서 되도록 크게 보이게 한다.
    if ((mapRef.current?.clientWidth ?? 0) < 600) mapInstance.current.setBounds(bounds, 170, 24, 90, 24);
    else mapInstance.current.setBounds(bounds, 70, 70, 70, 70);
    // 한 곳뿐이면 너무 가까이 들어가므로 조금 물러난다.
    if (mapInstance.current.getLevel() < 4) mapInstance.current.setLevel(4);
  }, []);

  // 분류를 켰는데 지금 화면에 하나도 없으면, 아무 일도 없는 것처럼 보이지 않게 지도를 넓힌다.
  useEffect(() => {
    if (!isLoaded || !mapInstance.current || isZooming || selectedPlace || selectedContent || overlaysRef.current.length === 0) return;
    const view = mapInstance.current.getBounds();
    // 4학년은 경남 곳곳에 자료가 있으므로, 학교 둘레 것만 보이지 않게 늘 모두 보이도록 맞춘다.
    if (grade === 4 || !overlaysRef.current.some((o) => view.contain(o.getPosition()))) fitMarkers();
    // 장소를 고르거나 닫을 때는 지도를 움직이지 않는다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoaded, isZooming, activeCategories, activePlaceCategories, activePublicSubCategories, cityFilter, fitMarkers]);

  /** 고른 곳으로 옮긴다. 시·군으로 묶여 있을 만큼 멀면 가까이 들어간다. */
  const showSpot = useCallback((lat: number, lng: number) => {
    const position = new window.kakao.maps.LatLng(lat, lng);
    if (grade === 4 && mapInstance.current.getLevel() >= GROUP_LEVEL) {
      mapInstance.current.setLevel(7);
      mapInstance.current.setCenter(position);
    } else mapInstance.current.panTo(position);
  }, [grade]);

  useEffect(() => {
    if (!isLoaded || !mapInstance.current || !selectedPlace) return;
    showSpot(selectedPlace.lat, selectedPlace.lng);
  }, [isLoaded, selectedPlace, showSpot]);

  useEffect(() => {
    if (!isLoaded || !mapInstance.current || !selectedContent) return;
    showSpot(selectedContent.lat, selectedContent.lng);
  }, [isLoaded, selectedContent, showSpot]);

  useEffect(() => {
    if (!isLoaded || !mapInstance.current || !focusLocation) return;
    const position = new window.kakao.maps.LatLng(focusLocation.lat, focusLocation.lng);
    mapInstance.current.panTo(position);
  }, [isLoaded, focusLocation]);

  // 일반·위성·지형 지도 바꾸기
  useEffect(() => {
    if (!isLoaded || !mapInstance.current) return;
    const map = mapInstance.current;
    const types = window.kakao.maps.MapTypeId;
    map.setMapTypeId(mapKind === 'satellite' ? types.HYBRID : types.ROADMAP);
    if (mapKind !== 'terrain') return;
    map.addOverlayMapTypeId(types.TERRAIN);
    return () => map.removeOverlayMapTypeId(types.TERRAIN);
  }, [isLoaded, mapKind, school.name, school.lat, school.lng, school.district, grade]);

  useEffect(() => {
    if (!isLoaded || !mapInstance.current || isZooming || !showStickers || !stickers?.length) return;
    const overlays = stickers.map((s) => new window.kakao.maps.CustomOverlay({
      position: new window.kakao.maps.LatLng(s.lat, s.lng),
      content: `<div title="${escapeHtml(s.name)}" style="font-size:1.75rem;line-height:1;pointer-events:none;filter:drop-shadow(0 1px 2px rgba(0,0,0,.5))">${s.emoji}</div>`,
      yAnchor: 0, zIndex: 50, map: mapInstance.current,
    }));
    return () => overlays.forEach((o) => o.setMap(null));
  }, [isLoaded, isZooming, showStickers, stickers, school.name, school.lat, school.lng, school.district, grade]);

  if (error === 'API_KEY_MISSING') {
    return (
      <div className="map-container w-full h-full flex flex-col items-center justify-center gap-4 p-8">
        <MapPin size={48} className="text-muted-foreground" />
        <p className="text-sm text-muted-foreground">Kakao Maps API 키가 필요합니다</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full h-full overflow-auto bg-background pb-24 md:pb-4">
      <div className="flex flex-col items-center gap-2 border-b bg-card p-4 text-center">
        <p className="text-sm font-semibold text-foreground">지도를 불러오지 못했어요</p>
        <p className="text-xs text-muted-foreground leading-relaxed">
          인터넷 연결이 느리거나 잠시 끊겼을 수 있어요.<br />아래 목록과 활동은 그대로 쓸 수 있어요.
        </p>
        <button
          onClick={() => { setError(null); setIsLoaded(false); loadKakaoSdk().then(() => setIsLoaded(true)).catch(() => setError('Kakao Maps SDK 로딩 실패')); }}
          className="btn-main"
        >
          다시 시도
        </button>
      </div>
      <div className="mx-auto max-w-2xl">{fallback}</div>
      </div>
    );
  }


  return (
    <div className="w-full h-full relative">
      <div ref={mapRef} className="w-full h-full" />

      {zoomMessage && (
        <div className="absolute inset-0 flex items-center justify-center z-30 pointer-events-none">
          <div className="bg-card/95 backdrop-blur-md text-foreground text-lg md:text-2xl font-black px-6 md:px-8 py-4 md:py-5 rounded-2xl shadow-2xl animate-scale-in border-2 border-primary/20">
            {zoomMessage}
          </div>
        </div>
      )}

      {/* Go to school button - hidden during zoom */}
      {!isZooming && (
        <button
          onClick={handleGoToSchool}
          className="absolute top-2 right-2 z-20 flex items-center gap-1 px-3 min-h-[2.75rem] rounded-lg bg-card/95 backdrop-blur-sm border shadow-md text-xs md:text-xs font-bold text-foreground hover:bg-card transition-colors cursor-pointer"
          title="학교로 이동"
        >
          <SchoolIcon size={12} className="text-primary" />
          <span className="hidden sm:inline">학교로 이동</span>
          <span className="sm:hidden">학교</span>
        </button>
      )}

      {/* Compass (4학년 전용) - hidden during zoom */}
      {!isZooming && grade === 4 && <Compass />}
      {!isZooming && (
        <div className="absolute right-2 top-1/2 -translate-y-1/2 flex flex-col gap-1 z-20">
          <button
            onClick={handleZoomIn}
            className="w-11 h-11 rounded-lg bg-card/95 backdrop-blur-sm border shadow-md flex items-center justify-center hover:bg-card transition-colors cursor-pointer"
            title="확대"
            aria-label="지도 확대"
          >
            <Plus size={16} className="text-foreground" />
          </button>
          <button
            onClick={handleZoomOut}
            className="w-11 h-11 rounded-lg bg-card/95 backdrop-blur-sm border shadow-md flex items-center justify-center hover:bg-card transition-colors cursor-pointer"
            title="축소"
            aria-label="지도 축소"
          >
            <Minus size={16} className="text-foreground" />
          </button>
        </div>
      )}

      {!isZooming && (
        <div className="absolute left-2 top-2 z-20 flex flex-col items-start gap-1">
          <div className="flex overflow-hidden rounded-lg border bg-card/95 shadow-md" role="group" aria-label="지도 종류">
            {MAP_KINDS.map((k) => (
              <button key={k.id} type="button" aria-pressed={mapKind === k.id} onClick={() => setMapKind(k.id)}
                className={`min-h-[2.75rem] px-3 text-sm font-bold cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary ${mapKind === k.id ? 'bg-primary text-primary-foreground' : 'text-foreground hover:bg-muted'}`}>{k.label}</button>
            ))}
          </div>
          {grade === 4 && onCityFilterChange && <CitySelect value={cityFilter} onChange={onCityFilterChange} />}
          {markerCount > 0 && (
            <button type="button" onClick={fitMarkers} className="min-h-[2.75rem] rounded-lg border bg-card/95 px-3 text-sm font-bold text-foreground shadow-md cursor-pointer">
              🔍 모두 보기
            </button>
          )}
          {!!stickers?.length && (
            <button type="button" aria-pressed={showStickers} onClick={() => setShowStickers((v) => !v)} className="min-h-[2.75rem] rounded-lg border bg-card/95 px-3 text-sm font-bold text-foreground shadow-md cursor-pointer">
              💛 내 마음 {showStickers ? '숨기기' : '보기'}
            </button>
          )}
        </div>
      )}

      {/* Scale indicator - left bottom, above mobile bottom bar */}
      {!isZooming && (
        <div
          className="absolute bottom-20 md:bottom-4 left-1/2 -translate-x-1/2 bg-card/95 backdrop-blur-sm text-foreground text-xs md:text-xs font-medium px-2 md:px-3 py-1 md:py-1.5 rounded-lg border shadow-sm z-10"
        >
          {scaleText}
        </div>
      )}
    </div>
  );
};

export default KakaoMap;
