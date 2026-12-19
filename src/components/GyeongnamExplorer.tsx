import { useState, useEffect, useRef } from 'react';
import { escapeHtml } from '@/lib/safeHtml';
import { safeUrl } from '@/lib/adminValidation';
import { cityOf } from '@/lib/cityFilter';
import { getMergedContentByCategory } from '@/data/dataManager';
import { CityComparison, CityFacts, CityUnits } from './GyeongnamStatsSection';
import { getGyeongnamCities, loadGyeongnamEditsFromCloud, loadDetailedBoundaries, isGyeongnamEditsLoaded, GyeongnamCity, GYEONGNAM_UPDATED_EVENT } from '@/data/gyeongnam';
import { X, MapPin, Users, Ruler, Star, ExternalLink, ArrowLeft, ZoomIn, Trees, Factory, PartyPopper } from 'lucide-react';

interface GyeongnamExplorerProps {
  onClose: () => void;
}

const KAKAO_API_KEY = 'e59d21f6d3e29ccff958317c0b44fcbb';

const GyeongnamExplorer = ({ onClose }: GyeongnamExplorerProps) => {
  const [selectedCityId, setSelectedCityId] = useState<string | null>(null);
  const [cities, setCities] = useState<GyeongnamCity[]>(getGyeongnamCities());
  // id 로만 기억하고 내용은 항상 최신 목록에서 찾는다. (불러오기 전에 눌러도 나중에 받은 자료가 반영되도록)
  const selectedCity = cities.find(c => c.id === selectedCityId) ?? null;
  const setSelectedCity = (city: GyeongnamCity | null) => setSelectedCityId(city?.id ?? null);
  const [loaded, setLoaded] = useState(isGyeongnamEditsLoaded());
  const [zoomImage, setZoomImage] = useState<{ url: string; alt: string } | null>(null);
  const people = selectedCity ? getMergedContentByCategory('person', 4).filter((p) => cityOf(p) === selectedCity.id) : [];
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);

  useEffect(() => {
    // Load boundaries lazily + cloud edits
    Promise.all([
      loadDetailedBoundaries(),
      loaded ? Promise.resolve() : loadGyeongnamEditsFromCloud(),
    ]).then(() => {
      setCities(getGyeongnamCities());
      setLoaded(true);
    });
    const handleUpdate = () => setCities(getGyeongnamCities());
    window.addEventListener(GYEONGNAM_UPDATED_EVENT, handleUpdate);
    return () => window.removeEventListener(GYEONGNAM_UPDATED_EVENT, handleUpdate);
  }, [loaded]);

  // Initialize map when selecting a city
  useEffect(() => {
    if (!selectedCity || !mapRef.current) return;
    if (!window.kakao?.maps) return;

    const currentCity = cities.find(city => city.id === selectedCity.id) ?? selectedCity;
    const center = new window.kakao.maps.LatLng(currentCity.lat, currentCity.lng);
    const isMobileMap = window.innerWidth < 768;
    // 경남 전체는 도 단위 줌, 개별 시·군은 축척 8km(레벨 8) 기본
    const zoomLevel = currentCity.id === 'gyeongnam'
      ? (isMobileMap ? 12 : 11)
      : 9;
    const map = new window.kakao.maps.Map(mapRef.current, { center, level: zoomLevel });
    mapInstanceRef.current = map;

    // Draw boundary polygons
    // For 경상남도 (province), draw all city boundaries
    const isProvince = currentCity.id === 'gyeongnam';
    const citiesToDraw = isProvince
      ? cities.filter(c => c.id !== 'gyeongnam' && c.boundary && c.boundary.length > 0)
      : (currentCity.boundary && currentCity.boundary.length > 0 ? [currentCity] : []);

    const colors = ['#FF6B35', '#4A90D9', '#50C878', '#E74C3C', '#9B59B6', '#F39C12', '#1ABC9C', '#E91E63',
      '#00BCD4', '#FF5722', '#795548', '#607D8B', '#8BC34A', '#FF9800', '#3F51B5', '#009688', '#CDDC39', '#673AB7'];

    citiesToDraw.forEach((city, cityIdx) => {
      const isMulti = Array.isArray(city.boundary![0]?.[0]);
      const rings: [number, number][][] = isMulti
        ? (city.boundary as [number, number][][])
        : [city.boundary as [number, number][]];

      const color = isProvince ? colors[cityIdx % colors.length] : '#FF6B35';

      rings.forEach(ring => {
        if (ring.length < 3) return;
        const path = ring.map(
          ([lat, lng]) => new window.kakao.maps.LatLng(lat, lng)
        );
        const polygon = new window.kakao.maps.Polygon({
          path,
          strokeWeight: isProvince ? 2 : 3,
          strokeColor: color,
          strokeOpacity: 0.8,
          fillColor: color,
          fillOpacity: isProvince ? 0.2 : 0.15,
        });
        polygon.setMap(map);
      });

      // Add city name label for province view
      if (isProvince) {
        const labelContent = document.createElement('div');
        labelContent.innerHTML = `<div style="background:${color};color:white;padding:2px 6px;border-radius:10px;font-size:10px;font-weight:bold;white-space:nowrap;text-shadow:0 1px 2px rgba(0,0,0,0.3);">${escapeHtml(city.mascotEmoji)} ${escapeHtml(city.name)}</div>`;
        const labelOverlay = new window.kakao.maps.CustomOverlay({
          position: new window.kakao.maps.LatLng(city.lat, city.lng),
          content: labelContent,
          yAnchor: 0.5,
          map,
        });
      }
    });

    // City center marker
    const marker = new window.kakao.maps.Marker({ position: center, map });
    const info = new window.kakao.maps.InfoWindow({
      content: `<div style="padding:6px 10px;font-size:12px;font-weight:bold;white-space:nowrap;">${escapeHtml(currentCity.mascotEmoji)} ${escapeHtml(currentCity.name)}</div>`,
    });
    info.open(map, marker);

    return () => { mapInstanceRef.current = null; };
  }, [selectedCity, cities]);

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-end md:items-center justify-center" onClick={onClose}>
      <div
        className="bg-card rounded-t-2xl md:rounded-2xl shadow-2xl w-full md:max-w-2xl max-h-[90dvh] md:max-h-[85dvh] overflow-hidden animate-slide-up md:animate-scale-in flex flex-col"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-3 md:p-4 border-b flex items-center justify-between bg-primary/10 sticky top-0 z-10">
          {selectedCity ? (
            <button onClick={() => setSelectedCity(null)} aria-label="시·군 목록으로 돌아가기" className="flex items-center gap-1 text-sm font-bold text-primary cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded">
              <ArrowLeft size={16} /> 시·군 목록
            </button>
          ) : (
            <h2 className="text-base md:text-lg font-bold text-foreground truncate pr-2">🗺️ 경상남도 시·군 탐색</h2>
          )}
          <button onClick={onClose} aria-label="닫기" className="text-muted-foreground hover:text-foreground cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"><X size={20} /></button>
        </div>

        {!selectedCity ? (
          /* City Grid */
          <div className="p-3 md:p-4 overflow-auto flex-1">
            <p className="text-xs md:text-sm text-muted-foreground mb-3">경상남도와 18개 시·군을 선택하여 지명 유래, 마스코트, 인구, 읍·면·동을 알아보세요!</p>
            <div className="grid grid-cols-3 gap-1.5 md:gap-2">
              {cities.map(city => (
                <button
                  key={city.id}
                  onClick={() => setSelectedCity(city)}
                  aria-label={`${city.name} 상세 보기`}
                  className="flex flex-col items-center gap-1 md:gap-1.5 p-2 md:p-3 rounded-xl border hover:border-primary hover:bg-primary/5 transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:border-primary"
                >
                  {city.logoUrl ? (
                    <div className="relative">
                      <img
                        src={city.logoUrl}
                        alt=""
                        className="w-20 h-20 md:w-28 md:h-28 object-contain"
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        onError={(e) => {
                          const img = e.currentTarget;
                          const parent = img.parentElement;
                          if (parent) {
                            parent.innerHTML = `<span class="text-6xl md:text-7xl" aria-hidden="true">${escapeHtml(city.mascotEmoji)}</span>`;
                          }
                        }}
                      />
                    </div>
                  ) : (
                    <span className="text-6xl md:text-7xl" aria-hidden="true">{city.mascotEmoji}</span>
                  )}
                  <span className="text-xs md:text-sm font-bold text-foreground">{city.name}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          /* City Detail */
          <div key={selectedCity.id} className="overflow-auto flex-1">
            <div className="p-3 md:p-4 space-y-3">
              {/* City Header */}
              <div className="flex items-center gap-3">
                {selectedCity.logoUrl ? (
                  <button
                    type="button"
                    onClick={() => setZoomImage({ url: selectedCity.logoUrl!, alt: `${selectedCity.name} 로고` })}
                    className="relative group cursor-pointer rounded-lg overflow-hidden focus:outline-none focus:ring-2 focus:ring-primary"
                    aria-label={`${selectedCity.name} 로고 크게 보기`}
                  >
                    <img
                      src={selectedCity.logoUrl}
                      alt={`${selectedCity.name} 로고`}
                      className="w-16 h-16 md:w-20 md:h-20 object-contain"
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      onError={(e) => {
                        const img = e.currentTarget;
                        const parent = img.parentElement;
                        if (parent) parent.innerHTML = `<span class="text-4xl md:text-5xl">${escapeHtml(selectedCity.mascotEmoji)}</span>`;
                      }}
                    />
                    <span className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                      <ZoomIn className="text-white" size={20} />
                    </span>
                  </button>
                ) : (
                  <span className="text-4xl md:text-5xl">{selectedCity.mascotEmoji}</span>
                )}
                <div className="flex-1">
                  <h3 className="text-lg md:text-xl font-bold text-foreground">{selectedCity.name}</h3>
                  <p className="text-xs md:text-sm text-muted-foreground">{selectedCity.nameHanja}</p>
                </div>
                {safeUrl(selectedCity.officialSite) && (
                  <a href={safeUrl(selectedCity.officialSite)} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-1 px-2 py-1 text-xs rounded-lg bg-primary/10 text-primary hover:bg-primary/20 transition-colors">
                    <ExternalLink size={12} /> 공식 사이트
                  </a>
                )}
              </div>

              {/* Stats */}
              <div className="grid grid-cols-2 gap-2 items-stretch">
                <div className="bg-muted/50 rounded-xl row-span-2 p-2.5 text-center flex flex-col items-center justify-center">
                  {selectedCity.mascotImageUrl ? (
                    <button
                      type="button"
                      onClick={() => setZoomImage({ url: selectedCity.mascotImageUrl!, alt: selectedCity.mascot })}
                      className="relative group w-full cursor-pointer rounded-lg overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      aria-label={`${selectedCity.mascot} 크게 보기`}
                    >
                      <img
                        src={selectedCity.mascotImageUrl}
                        alt={selectedCity.mascot}
                        className="w-full h-40 md:h-52 object-contain"
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        onError={(e) => {
                          const img = e.currentTarget;
                          const parent = img.parentElement;
                          if (parent) parent.innerHTML = `<span class="text-8xl">${escapeHtml(selectedCity.mascotEmoji)}</span>`;
                        }}
                      />
                      <span className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                        <ZoomIn className="text-white" size={20} />
                      </span>
                    </button>
                  ) : (
                    <span className="text-8xl">{selectedCity.mascotEmoji}</span>
                  )}
                  <p className="text-sm text-muted-foreground mt-1">마스코트</p>
                  <p className="text-base font-bold text-foreground">{selectedCity.mascot}</p>
                </div>
                <div className="bg-muted/50 rounded-xl p-2.5 text-center flex flex-col items-center justify-center">
                  <Users size={14} className="text-primary mx-auto mb-0.5" />
                  <p className="text-sm text-muted-foreground">인구</p>
                  <p className="text-base font-bold text-foreground">{selectedCity.population.toLocaleString()}명</p>
                </div>
                <div className="bg-muted/50 rounded-xl p-2.5 text-center flex flex-col items-center justify-center">
                  <Ruler size={14} className="text-primary mx-auto mb-0.5" />
                  <p className="text-sm text-muted-foreground">면적</p>
                  <p className="text-base font-bold text-foreground">{selectedCity.area.toLocaleString()} km²</p>
                </div>
              </div>

              <CityFacts city={selectedCity} cities={cities} />

              {/* Name Origin */}
              <div className="bg-primary/5 border border-primary/20 rounded-xl p-3">
                <div className="flex items-center gap-1.5 mb-1.5">
                  <MapPin size={14} className="text-primary" />
                  <p className="text-xs md:text-sm font-bold text-foreground">지명 유래</p>
                </div>
                <p className="text-xs md:text-sm text-foreground leading-relaxed">{selectedCity.nameOrigin}</p>
              </div>

              {/* 역사 인물 */}
              {people.length > 0 && (
                <div className="rounded-xl border p-3">
                  <p className="mb-2 text-base font-bold text-foreground">🧑 {selectedCity.name}의 역사 인물</p>
                  <ul className="space-y-2">
                    {people.map((p) => (
                      <li key={p.id}>
                        <p className="text-base font-bold text-foreground"><span aria-hidden="true">{p.icon}</span> {p.name} <span className="text-sm font-medium text-muted-foreground">{p.subtitle}</span></p>
                        <p className="text-sm leading-relaxed text-foreground">{p.description}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Highlights */}
              <div>
                <div className="flex items-center gap-1.5 mb-1.5">
                  <Star size={14} className="text-primary" />
                  <p className="text-xs md:text-sm font-bold text-foreground">대표 명소·특징</p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {selectedCity.highlights.map((h, i) => (
                    <span key={i} className="px-2.5 py-1 bg-muted rounded-full text-xs font-medium text-foreground">{h}</span>
                  ))}
                </div>
              </div>

              {/* 자세한 정보 (자연환경/특산물·산업/문화유산·축제) */}
              {selectedCity.details && (selectedCity.details.nature || selectedCity.details.industry || selectedCity.details.culture) && (
                <div className="space-y-2">
                  {selectedCity.details.nature && (
                    <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 rounded-xl p-3">
                      <div className="flex items-center gap-1.5 mb-1">
                        <Trees size={14} className="text-emerald-600 dark:text-emerald-400" />
                        <p className="text-xs md:text-sm font-bold text-foreground">자연환경</p>
                      </div>
                      <p className="text-xs md:text-sm text-foreground leading-relaxed">{selectedCity.details.nature}</p>
                    </div>
                  )}
                  {selectedCity.details.industry && (
                    <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-xl p-3">
                      <div className="flex items-center gap-1.5 mb-1">
                        <Factory size={14} className="text-amber-600 dark:text-amber-400" />
                        <p className="text-xs md:text-sm font-bold text-foreground">특산물 및 산업</p>
                      </div>
                      <p className="text-xs md:text-sm text-foreground leading-relaxed">{selectedCity.details.industry}</p>
                    </div>
                  )}
                  {selectedCity.details.culture && (
                    <div className="bg-pink-50 dark:bg-pink-950/30 border border-pink-200 dark:border-pink-900 rounded-xl p-3">
                      <div className="flex items-center gap-1.5 mb-1">
                        <PartyPopper size={14} className="text-pink-600 dark:text-pink-400" />
                        <p className="text-xs md:text-sm font-bold text-foreground">문화유산 및 축제</p>
                      </div>
                      <p className="text-xs md:text-sm text-foreground leading-relaxed">{selectedCity.details.culture}</p>
                    </div>
                  )}
                </div>
              )}

              {selectedCity.id === 'gyeongnam'
                ? <CityComparison cities={cities} onSelect={setSelectedCity} />
                : <CityUnits key={selectedCity.id} city={selectedCity} />}

              <div ref={mapRef} className="w-full h-64 md:h-80 lg:h-96 rounded-xl border overflow-hidden" />
            </div>
          </div>
        )}
      </div>

      {/* Image Zoom Popup */}
      {zoomImage && (
        <div
          className="fixed inset-0 bg-black/80 z-[60] flex items-center justify-center p-4 animate-in fade-in-0 duration-200"
          onClick={(e) => { e.stopPropagation(); setZoomImage(null); }}
        >
          <button
            onClick={(e) => { e.stopPropagation(); setZoomImage(null); }}
            className="absolute top-4 right-4 text-white/90 hover:text-white bg-black/40 hover:bg-black/60 rounded-full p-2 transition-colors"
            aria-label="닫기"
          >
            <X size={24} />
          </button>
          <img
            src={zoomImage.url}
            alt={zoomImage.alt}
            className="max-w-[90vw] max-h-[85vh] object-contain rounded-lg shadow-2xl animate-in zoom-in-95 duration-200"
            referrerPolicy="no-referrer"
            onClick={(e) => e.stopPropagation()}
          />
          <p className="absolute bottom-6 left-0 right-0 text-center text-white text-sm font-medium drop-shadow-lg">{zoomImage.alt}</p>
        </div>
      )}
    </div>
  );
};

export default GyeongnamExplorer;
