import { useState, useCallback, useEffect, useMemo, useRef, lazy, Suspense } from 'react';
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
import PlaceList from '@/components/PlaceList';
import ModalShell from '@/components/ModalShell';
import PrivacyPolicy from '@/components/PrivacyPolicy';
import ActivityHub from '@/components/ActivityHub';
import MyRecords from '@/components/MyRecords';
import WelcomeGuide from '@/components/WelcomeGuide';
import { getFeelingStickers } from '@/lib/feelingStickers';
const WorksheetActivity = lazy(() => import('@/components/WorksheetActivity'));
const MapReading = lazy(() => import('@/components/MapReading'));
const HeritageSort = lazy(() => import('@/components/HeritageSort'));
const PastPresent = lazy(() => import('@/components/PastPresent'));
const CityCompare = lazy(() => import('@/components/CityCompare'));
const StampBook = lazy(() => import('@/components/StampBook'));
const TeacherPanel = lazy(() => import('@/components/TeacherPanel'));
import { Activity, getActivity } from '@/data/activities';
import { addStampRead, applyTextSize, getLastVisit, getTextSize, hasStudentRecords, isGuideSeen, markGuideSeen, parseLessonLink, resetStudentRecords, saveLastVisit } from '@/lib/studentStore';
import { incrementVisitorCount, getMergedSchoolByName, SCHOOLS_UPDATED_EVENT, PLACES_UPDATED_EVENT, CONTENT_UPDATED_EVENT, getMergedPlaces, getMergedContent, loadAllDataFromCloud, getVisitorCount, getTodayVisitorCount } from '@/data/dataManager';
import { GEOJE_TOPICS, getStamps, stampIdOf } from '@/lib/stamps';
import { toast } from 'sonner';
import { recordVisit } from '@/data/visitorStats';
import { Backpack, Home, List, Map, NotebookPen } from 'lucide-react';

type Step = 'consonant' | 'school' | 'grade' | 'explore';
type Panel = 'hub' | 'records' | 'teacher' | 'guide' | 'list' | null;

/** 수업 링크로 들어왔으면 학교·학년·활동을 미리 정한다. 잘못된 링크는 무시하고 첫 화면을 보여 준다. */
function readLessonLink() {
  const link = parseLessonLink(window.location.search);
  const school = link && getMergedSchoolByName(link.school);
  if (!link || !school) return null;
  const activity = getActivity(link.activity);
  return { school, grade: link.grade, activity: activity?.grades.includes(link.grade) ? activity : null };
}

const ExplorerPage = () => {
  const [lesson] = useState(readLessonLink);
  const [step, setStep] = useState<Step>(lesson ? 'explore' : 'consonant');
  const [selectedConsonant, setSelectedConsonant] = useState<string>('');
  const [selectedSchool, setSelectedSchool] = useState<School | null>(lesson?.school ?? null);
  const [selectedGrade, setSelectedGrade] = useState<3 | 4 | null>(lesson?.grade ?? null);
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
  const [panel, setPanel] = useState<Panel>(null);
  const [activity, setActivity] = useState<Activity | null>(null);
  const [stickers, setStickers] = useState(getFeelingStickers);
  const [textSize, setTextSize] = useState(getTextSize);
  useEffect(() => { applyTextSize(textSize); }, [textSize]);
  const [showAdmin, setShowAdmin] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [grade4VisibleIds, setGrade4VisibleIds] = useState<Set<string> | null>(null);
  const [cityFilter, setCityFilter] = useState<string | null>(null);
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

  const announced = useRef(new Set<string>());
  // 설명을 열어 읽은 자료를 도장판에 적는다.
  useEffect(() => {
    const item = selectedContent ?? selectedPlace;
    if (!selectedGrade || !item) return;
    const id = stampIdOf(item, selectedGrade);
    if (!id || !addStampRead(selectedGrade, id, item.id)) return;
    const stamp = getStamps(selectedGrade).find((s) => s.id === id);
    if (stamp?.done && !announced.current.has(id)) {
      announced.current.add(id);
      toast.success(`🎉 ${stamp.name} 도장을 받았어요!`);
    }
  }, [selectedGrade, selectedContent, selectedPlace]);

  const handleConsonantSelect = (c: string) => { setSelectedConsonant(c); setStep('school'); };
  const handleSchoolSelect = (school: School) => { setSelectedSchool(school); setStep('grade'); };
  const handleGradeSelect = (grade: 3 | 4) => {
    setSelectedGrade(grade);
    if (selectedSchool) saveLastVisit({ school: selectedSchool.name, grade });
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

  const openActivity = useCallback((a: Activity) => {
    setPanel(null);
    if (a.id === 'quiz') setShowQuiz(true);
    else if (a.id === 'route') setShowRouteExplorer(true);
    else if (a.id === 'origins') setShowPlaceNameOrigins(true);
    else if (a.id === 'gyeongnam') setShowGyeongnam(true);
    else setActivity(a);
  }, []);

  // 수업 링크로 들어온 활동을 바로 연다.
  useEffect(() => {
    if (!lesson) return;
    saveLastVisit({ school: lesson.school.name, grade: lesson.grade });
    if (lesson.activity) openActivity(lesson.activity);
  }, [lesson, openActivity]);

  // 이 기기에서 처음 탐험을 시작하면 사용 방법을 보여 준다.
  useEffect(() => {
    if (step === 'explore' && !isZooming && !lesson?.activity && !isGuideSeen()) setPanel('guide');
  }, [step, isZooming, lesson]);

  const closeActivity = () => { setActivity(null); setStickers(getFeelingStickers()); };
  const backToHub = () => { closeActivity(); setPanel('hub'); };
  const showContentOnMap = (c: MapContent) => { closeActivity(); handleContentSelect(c); };

  const lastVisit = getLastVisit();
  const lastSchool = lastVisit && getMergedSchoolByName(lastVisit.school);
  const handleContinue = () => {
    if (!lastVisit || !lastSchool) return;
    setSelectedSchool(lastSchool);
    setSelectedGrade(lastVisit.grade);
    setStep('explore');
  };
  const handleRestart = () => {
    resetStudentRecords();
    announced.current.clear();
    setStickers([]);
    setPanel(null);
    handleReset();
  };

  const handleReset = () => {
    // 수업 링크 주소가 남아 있으면 새로 고칠 때 다시 그 화면으로 돌아가므로 지운다.
    if (window.location.search) window.history.replaceState(null, '', window.location.pathname);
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
    setCityFilter(null);
  };

  // 시·군을 바꾸면 열려 있던 설명을 닫아야 지도가 그곳으로 옮겨 간다.
  const changeCity = useCallback((id: string | null) => {
    setSelectedPlace(null);
    setSelectedContent(null);
    setCityFilter(id);
  }, []);

  // 도장을 누르면 그 도장에 들어가는 자료 목록을 연다.
  const exploreStamp = (id: string) => {
    closeActivity();
    if (selectedGrade === 4) {
      changeCity(id);
      setActiveCategories(['story', 'heritage', 'person']);
    } else {
      const topic = GEOJE_TOPICS.find((t) => t.id === id);
      if (!topic) return;
      setSelectedPlace(null);
      setSelectedContent(null);
      setActiveCategories([...(topic.contents ?? []), ...(topic.places || topic.publics ? ['place' as const] : [])]);
      setActivePlaceCategories(topic.publics ? ['public'] : topic.places ?? []);
      setActivePublicSubCategories(topic.publics ?? []);
    }
    setPanel('list');
  };

  const favoriteIds = useMemo(() => favorites.map(f => f.id), [favorites]);
  const listProps = {
    grade: selectedGrade ?? 3,
    activeCategories, activePlaceCategories, activePublicSubCategories,
    selectedId: selectedPlace?.id ?? selectedContent?.id,
    onPlaceSelect: handlePlaceSelect,
    onContentSelect: handleContentSelect,
    cityFilter,
    onCityFilterChange: changeCity,
  } as const;

  return (
    <div className="flex flex-col h-[100dvh] overflow-hidden">
      {/* Header: hidden during zoom */}
      {(!isZooming || step !== 'explore') && (
        <AppHeader
          schoolName={step === 'explore' ? selectedSchool?.name : undefined}
          textSize={textSize}
          onTextSizeChange={setTextSize}
          onGuideOpen={step === 'explore' ? () => setPanel('guide') : undefined}
          onSourcesOpen={step === 'explore' ? () => setShowSources(true) : undefined}
          onPrivacyOpen={() => setShowPrivacy(true)}
          onAdminOpen={() => setShowAdmin(true)}
        />
      )}

      <NoticePopup />
      {showPrivacy && <PrivacyPolicy onClose={() => setShowPrivacy(false)} />}
      {showQuiz && (
        <QuizPopup
          onClose={() => setShowQuiz(false)}
          grade={selectedGrade}
          onPlaceSelect={(p) => { setShowQuiz(false); handlePlaceSelect(p); }}
          onContentSelect={(c) => { setShowQuiz(false); handleContentSelect(c); }}
        />
      )}
      {step === 'explore' && selectedSchool && selectedGrade && !isZooming && (
        <>
          {panel === 'guide' && <WelcomeGuide onClose={() => { markGuideSeen(); setPanel(null); }} />}
          {panel === 'hub' && (
            <ActivityHub grade={selectedGrade} onSelect={openActivity} onClose={() => setPanel(null)}
              onPlaceRequest={() => { setPanel(null); setShowPlaceRequest(true); }} onTeacher={() => setPanel('teacher')} />
          )}
          {panel === 'records' && (
            <MyRecords grade={selectedGrade} favoriteCount={favorites.length} onClose={() => setPanel(null)} onOpenActivity={openActivity}
              onOpenCourse={() => { setPanel(null); setShowFavorites(true); }} onRestart={handleRestart} />
          )}
          {panel === 'list' && (
            <ModalShell title="📋 목록" onClose={() => setPanel(null)}>
              <PlaceList {...listProps} onPlaceSelect={(p) => { setPanel(null); handlePlaceSelect(p); }} onContentSelect={(c) => { setPanel(null); handleContentSelect(c); }} />
            </ModalShell>
          )}
          <Suspense fallback={<div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/50 text-lg font-bold text-white">불러오는 중...</div>}>
            {panel === 'teacher' && <TeacherPanel schoolName={selectedSchool.name} grade={selectedGrade} onClose={() => setPanel(null)} onBack={() => setPanel('hub')} />}
            {activity?.steps && <WorksheetActivity key={activity.id} activity={activity} grade={selectedGrade} schoolName={selectedSchool.name} favoriteIds={favoriteIds} onClose={closeActivity} onBack={backToHub} />}
            {activity?.id === 'map-reading' && <MapReading school={selectedSchool} grade={selectedGrade} onClose={closeActivity} onBack={backToHub} />}
            {activity?.id === 'heritage-sort' && <HeritageSort grade={selectedGrade} onClose={closeActivity} onBack={backToHub} onShowOnMap={showContentOnMap} />}
            {activity?.id === 'past-present' && <PastPresent grade={selectedGrade} onClose={closeActivity} onBack={backToHub} onShowOnMap={showContentOnMap} />}
            {(activity?.id === 'passport' || activity?.id === 'stamp-card') && <StampBook grade={selectedGrade} schoolName={selectedSchool.name} onExplore={exploreStamp} onClose={closeActivity} onBack={backToHub} />}
            {activity?.id === 'city-compare' && <CityCompare onClose={closeActivity} onBack={backToHub} />}
          </Suspense>
        </>
      )}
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
        <main className="flex-1 flex p-3 sm:p-4 md:p-6 overflow-auto">
          <div className="w-full max-w-2xl m-auto">
            {step === 'consonant' && <ConsonantFilter onSelect={handleConsonantSelect} lastVisit={lastSchool ? lastVisit : null} hasRecords={hasStudentRecords()} onContinue={handleContinue} onRestart={handleRestart} />}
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
                <div className="flex-1 min-w-0 overflow-x-auto">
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
                  {selectedGrade === 4 && (
                    <button
                      onClick={() => setShowGyeongnam(true)}
                      aria-label="경상남도 시·군 탐색"
                      className="flex items-center gap-1 px-3 min-h-[2.75rem] rounded-full text-sm font-bold cursor-pointer bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
                    >
                      <Map size={18} />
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
              <aside className="hidden md:flex w-64 lg:w-72 border-r bg-card flex-col overflow-hidden z-10 shadow-lg">
                <div className="px-3 py-1 border-b flex items-center justify-between">
                  <button className="back-btn" onClick={handleReset}>
                    <Home size={16} /> 처음으로
                  </button>
                  <span className="text-xs font-semibold px-2 py-1 rounded-full whitespace-nowrap"
                    style={{ backgroundColor: selectedGrade === 3 ? 'hsl(var(--grade-3))' : 'hsl(var(--grade-4))', color: 'white' }}
                  >
                    {selectedGrade}학년 · {selectedGrade === 3 ? '거제시' : '경상남도'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 border-b p-3">
                  <button type="button" onClick={() => setPanel('hub')} className="btn-main justify-center px-2"><Backpack size={20} />활동</button>
                  <button type="button" onClick={() => setPanel('records')} className="btn-soft justify-center px-2"><NotebookPen size={20} />내 기록</button>
                </div>
                <div className="flex-1 overflow-auto">
                  <PlaceList {...listProps} />
                </div>
              </aside>
            )}

            {/* Mobile bottom bar: home + grade badge only */}
            {!isZooming && (
              <div className="md:hidden absolute bottom-0 left-0 right-0 z-30 flex flex-col">
                <nav className="bg-card border-t grid grid-cols-4 safe-bottom" aria-label="아래 메뉴">
                  {([
                    { label: '처음으로', icon: Home, onClick: handleReset },
                    { label: '목록', icon: List, onClick: () => setPanel('list') },
                    { label: '활동', icon: Backpack, onClick: () => setPanel('hub') },
                    { label: '내 기록', icon: NotebookPen, onClick: () => setPanel('records') },
                  ]).map(({ label, icon: Icon, onClick }) => (
                    <button key={label} type="button" onClick={onClick} className="flex min-h-[3.5rem] flex-col items-center justify-center gap-0.5 text-sm font-bold text-foreground cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary">
                      <Icon size={22} aria-hidden="true" />{label}
                    </button>
                  ))}
                </nav>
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
                  cityFilter={cityFilter}
                  onCityFilterChange={changeCity}
                  stickers={stickers}
                  fallback={<PlaceList {...listProps} showAllWhenEmpty />}
                />
              )}

              {!isZooming && selectedPlace && selectedSchool && (
                <div className="absolute bottom-[4.75rem] md:bottom-4 left-1 right-1 sm:left-2 sm:right-2 md:left-4 md:right-auto md:max-w-sm z-20">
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
                <div className="absolute bottom-[4.75rem] md:bottom-4 left-1 right-1 sm:left-2 sm:right-2 md:left-4 md:right-auto md:max-w-sm z-20">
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

      {step === 'explore' && selectedGrade && !isZooming && textSize !== 'board' && (
        <ChatBot grade={selectedGrade} cardOpen={!!(selectedPlace || selectedContent)} />
      )}

      {/* Footer */}
      {step !== 'explore' && (
        <footer className="text-center pb-2 md:pb-3 text-xs md:text-xs text-muted-foreground">
          <button type="button" onClick={() => setShowPrivacy(true)} className="min-h-[2.75rem] px-3 text-sm font-bold underline underline-offset-4 hover:text-foreground cursor-pointer">개인정보 처리방침</button>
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
