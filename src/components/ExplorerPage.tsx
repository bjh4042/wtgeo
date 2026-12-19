import { useState, useCallback, useEffect, lazy, Suspense } from 'react';
import { School } from '@/data/schools';
import { Place, PlaceCategory, PublicSubCategory } from '@/data/places';
import { MapContent, ContentCategory } from '@/data/content';
import AppHeader from '@/components/AppHeader';
import ConsonantFilter from '@/components/ConsonantFilter';
import SchoolSelector from '@/components/SchoolSelector';
import GradeSelector from '@/components/GradeSelector';
import KakaoMap from '@/components/KakaoMap';

import PlaceCard from '@/components/PlaceCard';
import ContentCard from '@/components/ContentCard';
import CategoryTabs from '@/components/CategoryTabs';
// 관리자 패널은 학생 화면에서 쓰지 않으므로 초기 번들에서 분리한다(xlsx·지도 편집기 포함).
const AdminPanel = lazy(() => import('@/components/AdminPanel'));
import NoticePopup from '@/components/NoticePopup';
import QuizPopup from '@/components/QuizPopup';
import SourcesPopup from '@/components/SourcesPopup';
import PlaceRequestModal from '@/components/PlaceRequestModal';
const GyeongnamExplorer = lazy(() => import('@/components/GyeongnamExplorer'));
import RouteExplorer from '@/components/RouteExplorer';
import PlaceNameOrigins from '@/components/PlaceNameOrigins';
import FavoriteCourse from '@/components/FavoriteCourse';
import PlaceSearchBar from '@/components/PlaceSearchBar';
import ChatBot from '@/components/ChatBot';
import { useFavorites } from '@/hooks/useFavorites';
import { incrementVisitorCount, getMergedSchoolByName, SCHOOLS_UPDATED_EVENT, PLACES_UPDATED_EVENT, CONTENT_UPDATED_EVENT, getMergedPlaces, getMergedContent, loadAllDataFromCloud, getVisitorCount, getTodayVisitorCount } from '@/data/dataManager';
import { recordVisit } from '@/data/visitorStats';
import { Home, Map, Route, MapPin, Star, MapPinPlus } from 'lucide-react';

type Step = 'consonant' | 'school' | 'grade' | 'explore';

const ExplorerPage = () => {
  const [step, setStep] = useState<Step>('consonant');
  const [selectedConsonant, setSelectedConsonant] = useState<string>('');
  const [selectedSchool, setSelectedSchool] = useState<School | null>(null);
  const [selectedGrade, setSelectedGrade] = useState<3 | 4 | null>(null);
  const [selectedPlace, setSelectedPlace] = useState<Place | null>(null);
  const [selectedContent, setSelectedContent] = useState<MapContent | null>(null);
  const [activeCategories, setActiveCategories] = useState<ContentCategory[]>([]);
  const [activePlaceCategories, setActivePlaceCategories] = useState<PlaceCategory[]>([]);
  const [activePublicSubCategories, setActivePublicSubCategories] = useState<PublicSubCategory[] | null>([]);
  
  const [zoomIn, setZoomIn] = useState(false);
  const [isZooming, setIsZooming] = useState(false);
  
  const [showQuiz, setShowQuiz] = useState(false);
  const [showSources, setShowSources] = useState(false);
  const [showPlaceRequest, setShowPlaceRequest] = useState(false);
  const [showGyeongnam, setShowGyeongnam] = useState(false);
  const [showRouteExplorer, setShowRouteExplorer] = useState(false);
  const [showPlaceNameOrigins, setShowPlaceNameOrigins] = useState(false);
  const [showFavorites, setShowFavorites] = useState(false);
  const [showAdmin, setShowAdmin] = useState(false);
  const [grade4VisibleIds, setGrade4VisibleIds] = useState<Set<string> | null>(null);
  const [focusLocation, setFocusLocation] = useState<{ lat: number; lng: number; key: string } | null>(null);

  const { favorites, isFavorite, toggleFavorite, removeFavorite, clearAll, reorder, courseName, setCourseName } = useFavorites();

  // 클라우드 데이터와 방문자 수는 모듈 캐시에 들어가므로, 불러온 뒤 화면을 다시 그리도록 알린다.
  const [, setDataVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;
    loadAllDataFromCloud()
      .then(() => {
        if (!cancelled) setDataVersion(v => v + 1);
        return incrementVisitorCount();
      })
      .then(() => { if (!cancelled) setDataVersion(v => v + 1); })
      .catch(e => console.error('Failed to load initial data', e));
    recordVisit();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!selectedSchool) return;
    const syncSelectedSchool = () => {
      const updatedSchool = getMergedSchoolByName(selectedSchool.name);
      if (!updatedSchool) return;
      // 내용이 같으면 그대로 둔다. (새 객체로 바꾸면 지도가 처음부터 다시 그려진다)
      const keys = new Set([...Object.keys(selectedSchool), ...Object.keys(updatedSchool)]) as Set<keyof School>;
      const changed = [...keys].some(k => selectedSchool[k] !== updatedSchool[k]);
      if (changed) setSelectedSchool(updatedSchool);
    };
    window.addEventListener(SCHOOLS_UPDATED_EVENT, syncSelectedSchool);
    return () => window.removeEventListener(SCHOOLS_UPDATED_EVENT, syncSelectedSchool);
  }, [selectedSchool]);

  // Keep selectedPlace in sync with edits (coordinates, description, etc.)
  useEffect(() => {
    const syncPlace = () => {
      setSelectedPlace(prev => {
        if (!prev) return prev;
        const updated = getMergedPlaces().find(p => p.id === prev.id);
        return updated ? { ...prev, ...updated } : prev;
      });
    };
    window.addEventListener(PLACES_UPDATED_EVENT, syncPlace);
    return () => window.removeEventListener(PLACES_UPDATED_EVENT, syncPlace);
  }, []);

  // Keep selectedContent in sync with edits
  useEffect(() => {
    const syncContent = () => {
      setSelectedContent(prev => {
        if (!prev) return prev;
        const updated = getMergedContent().find(c => c.id === prev.id);
        return updated ? { ...prev, ...updated } : prev;
      });
    };
    window.addEventListener(CONTENT_UPDATED_EVENT, syncContent);
    return () => window.removeEventListener(CONTENT_UPDATED_EVENT, syncContent);
  }, []);

  const handleConsonantSelect = (c: string) => { setSelectedConsonant(c); setStep('school'); };
  const handleSchoolSelect = (school: School) => { setSelectedSchool(school); setStep('grade'); };
  const handleGradeSelect = (grade: 3 | 4) => {
    setSelectedGrade(grade);
    setZoomIn(true);
    setIsZooming(true);
    setStep('explore');
  };

  const handleZoomComplete = useCallback(() => {
    setZoomIn(false);
    setIsZooming(false);
  }, []);

  const handlePlaceSelect = useCallback((place: Place) => {
    setSelectedPlace(place);
    setSelectedContent(null);
    // Ensure the marker becomes visible on the map (aligns search/list/map state).
    setActiveCategories(prev => (prev.includes('place') ? prev : [...prev, 'place']));
    setActivePlaceCategories(prev => (prev.includes(place.category) ? prev : [...prev, place.category]));
    if (place.category === 'public' && place.subCategory) {
      setActivePublicSubCategories(prev => {
        if (prev === null) return prev; // null = show-all, no change needed
        return prev.includes(place.subCategory!) ? prev : [...prev, place.subCategory!];
      });
    }
    // For grade 4, reveal the place on map when selected from filter
    setGrade4VisibleIds(prev => {
      if (prev === null || prev.has(place.id)) return prev;
      const next = new Set(prev ?? []);
      next.add(place.id);
      return next;
    });
  }, []);

  const handleContentSelect = useCallback((content: MapContent) => {
    setSelectedContent(content);
    setSelectedPlace(null);
    setActiveCategories(prev => (prev.includes(content.contentType) ? prev : [...prev, content.contentType]));
  }, []);

  const handleCategoryToggle = (cat: ContentCategory) => {
    setActiveCategories(prev => {
      if (prev.includes(cat)) {
        return prev.filter(c => c !== cat);
      }
      return [...prev, cat];
    });
  };

  const handlePlaceCategoryToggle = (cat: PlaceCategory) => {
    setActivePlaceCategories(prev => {
      if (prev.includes(cat)) {
        return prev.filter(c => c !== cat);
      }
      return [...prev, cat];
    });
  };

  const handlePublicSubCategoryToggle = (sub: PublicSubCategory) => {
    setActivePublicSubCategories(prev => {
      const current = prev ?? [];
      if (current.includes(sub)) {
        return current.filter(s => s !== sub);
      }
      return [...current, sub];
    });
  };

  const handleReset = () => {
    setStep('consonant');
    setSelectedConsonant('');
    setSelectedSchool(null);
    setSelectedGrade(null);
    setSelectedPlace(null);
    setSelectedContent(null);
    setActiveCategories([]);
    setActivePlaceCategories([]);
    setActivePublicSubCategories([]);
    setZoomIn(false);
    setIsZooming(false);
    setGrade4VisibleIds(null);
  };

  return (
    <div className="flex flex-col h-[100dvh] overflow-hidden">
      {/* Header: hidden during zoom */}
      {(!isZooming || step !== 'explore') && (
        <AppHeader
          schoolName={step === 'explore' ? selectedSchool?.name : undefined}
          onQuizOpen={step === 'explore' ? () => setShowQuiz(true) : undefined}
          onSourcesOpen={step === 'explore' ? () => setShowSources(true) : undefined}
          onAdminOpen={() => setShowAdmin(true)}
        />
      )}

      <NoticePopup />
      {showQuiz && <QuizPopup onClose={() => setShowQuiz(false)} grade={selectedGrade} />}
      {showSources && <SourcesPopup onClose={() => setShowSources(false)} />}
      {showPlaceRequest && <PlaceRequestModal onClose={() => setShowPlaceRequest(false)} />}
      {showGyeongnam && <Suspense fallback={<div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center"><div className="text-white">로딩 중...</div></div>}><GyeongnamExplorer onClose={() => setShowGyeongnam(false)} /></Suspense>}
      {showRouteExplorer && selectedSchool && selectedGrade && (
        <RouteExplorer grade={selectedGrade} school={selectedSchool} onClose={() => setShowRouteExplorer(false)} onPlaceSelect={(p) => { handlePlaceSelect(p); setShowRouteExplorer(false); }} />
      )}
      {showPlaceNameOrigins && <PlaceNameOrigins onClose={() => setShowPlaceNameOrigins(false)} />}
      {showFavorites && (
        <FavoriteCourse
          onClose={() => setShowFavorites(false)}
          onPlaceSelect={(p) => { handlePlaceSelect(p); setShowFavorites(false); }}
          onContentSelect={(c) => { handleContentSelect(c); setShowFavorites(false); }}
          favorites={favorites}
          removeFavorite={removeFavorite}
          clearAll={clearAll}
          reorder={reorder}
          courseName={courseName}
          setCourseName={setCourseName}
        />
      )}

      {step !== 'explore' ? (
        <main className="flex-1 flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-auto">
          <div className="w-full max-w-2xl">
            {step === 'consonant' && <ConsonantFilter onSelect={handleConsonantSelect} />}
            {step === 'school' && (
              <SchoolSelector consonant={selectedConsonant} onSelect={handleSchoolSelect} onBack={() => setStep('consonant')} />
            )}
            {step === 'grade' && selectedSchool && (
              <GradeSelector school={selectedSchool} onSelect={handleGradeSelect} onBack={() => setStep('school')} />
            )}
          </div>
        </main>
      ) : (
        <main className="flex-1 flex flex-col overflow-hidden relative">
          {/* Category tabs + action buttons: hidden during zoom */}
          {!isZooming && (
            <div className="bg-card border-b z-20 shadow-sm">
              <div className="flex items-center">
                <div className="flex-1 overflow-x-auto">
                  <CategoryTabs activeCategories={activeCategories} onCategoryToggle={handleCategoryToggle} activePlaceCategories={activePlaceCategories} onPlaceCategoryToggle={handlePlaceCategoryToggle} activePublicSubCategories={activePublicSubCategories} onPublicSubCategoryToggle={handlePublicSubCategoryToggle} />
                </div>
                {/* Action buttons */}
                <div className="flex-shrink-0 flex items-center gap-0.5 sm:gap-1 pr-1 md:pr-2">
                  {/* Search bar */}
                  {selectedGrade && (
                    <PlaceSearchBar
                      grade={selectedGrade}
                      onPlaceSelect={handlePlaceSelect}
                      onContentSelect={handleContentSelect}
                      onSchoolSelect={(s) => setFocusLocation({ lat: s.lat, lng: s.lng, key: `${s.name}-${Date.now()}` })}
                    />
                  )}
                  {/* Favorites button */}
                  <button
                    onClick={() => setShowFavorites(true)}
                    aria-label="내 코스"
                    className="relative flex items-center gap-1 px-2 sm:px-2.5 md:px-3 py-1.5 min-h-[36px] rounded-full text-xs font-bold cursor-pointer bg-accent/20 text-accent-foreground hover:bg-accent/40 transition-colors"
                  >
                    <Star size={12} className="md:w-3.5 md:h-3.5 fill-accent text-accent" />
                    <span className="hidden sm:inline">내 코스</span>
                    {favorites.length > 0 && (
                      <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-destructive text-destructive-foreground text-[9px] flex items-center justify-center font-bold">
                        {favorites.length}
                      </span>
                    )}
                  </button>
                  <button
                    onClick={() => setShowRouteExplorer(true)}
                    aria-label="경로 탐험"
                    className="flex items-center gap-1 px-2 sm:px-2.5 md:px-3 py-1.5 min-h-[36px] rounded-full text-xs font-bold cursor-pointer bg-accent text-accent-foreground hover:bg-accent/80 transition-colors"
                  >
                    <Route size={12} className="md:w-3.5 md:h-3.5" />
                    <span className="hidden sm:inline">경로탐험</span>
                    <span className="sm:hidden">경로</span>
                  </button>
                  {selectedGrade === 3 && (
                    <button
                      onClick={() => setShowPlaceNameOrigins(true)}
                      aria-label="지명 유래"
                      className="flex items-center gap-1 px-2 sm:px-2.5 md:px-3 py-1.5 min-h-[36px] rounded-full text-xs font-bold cursor-pointer bg-[hsl(142,50%,42%)] text-[hsl(0,0%,100%)] hover:opacity-90 transition-colors"
                    >
                      <MapPin size={12} className="md:w-3.5 md:h-3.5" />
                      <span className="hidden sm:inline">지명유래</span>
                      <span className="sm:hidden">지명</span>
                    </button>
                  )}
                  <button
                    onClick={() => setShowPlaceRequest(true)}
                    aria-label="장소 추가 신청"
                    title="지도에 없는 장소를 알려주세요"
                    className="flex items-center gap-1 px-2 sm:px-2.5 md:px-3 py-1.5 min-h-[36px] rounded-full text-xs font-medium cursor-pointer bg-muted text-muted-foreground hover:bg-muted/70 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <MapPinPlus size={12} className="md:w-3.5 md:h-3.5" />
                    <span className="hidden md:inline">장소 신청</span>
                  </button>
                  {selectedGrade === 4 && (
                    <button
                      onClick={() => setShowGyeongnam(true)}
                      aria-label="경상남도 시·군 탐색"
                      className="flex items-center gap-1 px-2 sm:px-2.5 md:px-3 py-1.5 min-h-[36px] rounded-full text-xs font-bold cursor-pointer bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
                    >
                      <Map size={12} className="md:w-3.5 md:h-3.5" />
                      <span className="hidden sm:inline">경남 시·군</span>
                      <span className="sm:hidden">경남</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="flex-1 flex overflow-hidden relative">
            {/* Desktop Sidebar: minimal — only home + grade badge */}
            {!isZooming && (
              <aside className="hidden md:flex w-44 lg:w-52 border-r bg-card flex-col overflow-hidden z-10 shadow-lg">
                <div className="p-3 lg:p-4 border-b flex items-center justify-between">
                  <button className="back-btn" onClick={handleReset}>
                    <Home size={16} /> 처음으로
                  </button>
                  <span className="text-xs font-semibold px-2 py-1 rounded-full whitespace-nowrap"
                    style={{ backgroundColor: selectedGrade === 3 ? 'hsl(var(--grade-3))' : 'hsl(var(--grade-4))', color: 'white' }}
                  >
                    {selectedGrade}학년 · {selectedGrade === 3 ? '거제시' : '경상남도'}
                  </span>
                </div>
                <div className="flex-1 overflow-auto p-3 lg:p-4 text-xs text-muted-foreground leading-relaxed">
                  상단 검색창에서 장소나 콘텐츠를 빠르게 찾아보세요.
                </div>
              </aside>
            )}

            {/* Mobile bottom bar: home + grade badge only */}
            {!isZooming && (
              <div className="md:hidden absolute bottom-0 left-0 right-0 z-30 flex flex-col">
                <div className="bg-card border-t px-2 sm:px-3 py-1.5 flex items-center justify-between gap-1 sm:gap-2 safe-bottom">
                  <button className="back-btn text-xs" onClick={handleReset}>
                    <Home size={14} /> <span className="hidden min-[400px]:inline">처음으로</span><span className="min-[400px]:hidden">홈</span>
                  </button>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full whitespace-nowrap"
                    style={{ backgroundColor: selectedGrade === 3 ? 'hsl(var(--grade-3))' : 'hsl(var(--grade-4))', color: 'white' }}
                  >
                    {selectedGrade}학년 · {selectedGrade === 3 ? '거제시' : '경상남도'}
                  </span>
                </div>
              </div>
            )}

            {/* Map */}
            <div className="flex-1 relative">
              {selectedSchool && selectedGrade && (
                <KakaoMap
                  school={selectedSchool}
                  grade={selectedGrade}
                  selectedPlace={selectedPlace}
                  onPlaceSelect={handlePlaceSelect}
                  selectedContent={selectedContent}
                  onContentSelect={handleContentSelect}
                  activeCategories={activeCategories}
                  activePlaceCategories={activePlaceCategories}
                  activePublicSubCategories={activePublicSubCategories}
                  zoomIn={zoomIn}
                  onZoomComplete={handleZoomComplete}
                  isZooming={isZooming}
                  visiblePlaceIds={selectedGrade === 4 ? grade4VisibleIds : null}
                  focusLocation={focusLocation}
                />
              )}

              {!isZooming && selectedPlace && selectedSchool && (
                <div className="absolute bottom-14 md:bottom-4 left-1 right-1 sm:left-2 sm:right-2 md:left-4 md:right-auto md:max-w-sm z-20">
                  <PlaceCard
                    place={selectedPlace}
                    school={selectedSchool}
                    onClose={() => setSelectedPlace(null)}
                    isFavorite={isFavorite(selectedPlace.id)}
                    onToggleFavorite={toggleFavorite}
                  />
                </div>
              )}

              {!isZooming && selectedContent && (
                <div className="absolute bottom-14 md:bottom-4 left-1 right-1 sm:left-2 sm:right-2 md:left-4 md:right-auto md:max-w-sm z-20">
                  <ContentCard
                    key={selectedContent.id}
                    content={selectedContent}
                    onClose={() => setSelectedContent(null)}
                    isFavorite={isFavorite(selectedContent.id)}
                    onToggleFavorite={toggleFavorite}
                  />
                </div>
              )}
            </div>
          </div>
        </main>
      )}

      {showAdmin && (
        <Suspense fallback={<div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center"><div className="text-white text-sm">관리자 화면을 불러오는 중...</div></div>}>
          <AdminPanel isOpen onClose={() => setShowAdmin(false)} />
        </Suspense>
      )}

      {step === 'explore' && selectedGrade && !isZooming && (
        <ChatBot grade={selectedGrade} />
      )}

      {/* Footer */}
      {step !== 'explore' && (
        <footer className="text-center py-2 md:py-3 text-[10px] md:text-xs text-muted-foreground space-y-0.5">
          <div className="flex items-center justify-center gap-2 flex-wrap">
            <span>© 2025 수박쌤. 원작: 인디스쿨 니카쌤</span>
            <span className="text-muted-foreground/30">|</span>
            <span>오늘 방문자 {getTodayVisitorCount().toLocaleString()}명</span>
            <span className="text-muted-foreground/30">|</span>
            <span>누적 방문자 {getVisitorCount().toLocaleString()}명</span>
          </div>
        </footer>
      )}
    </div>
  );
};

export default ExplorerPage;
