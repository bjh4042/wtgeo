import { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { escapeHtml } from '@/lib/safeHtml';
import { Place, PlaceCategory, categoryLabels, categoryColors, categoryIcons, publicSubCategoryLabels, PublicSubCategory } from '@/data/places';
import { MapContent, ContentCategory, contentCategoryLabels, contentCategoryColors, contentCategoryIcons } from '@/data/content';
import { School } from '@/data/schools';
import { getMergedPlaces, getMergedSchools, getMergedContent, savePlaceEdit, saveCustomPlace, deletePlace, saveSchoolEdit, saveContentEdit, saveCustomContent, deleteContent, PLACES_UPDATED_EVENT, SCHOOLS_UPDATED_EVENT, CONTENT_UPDATED_EVENT } from '@/data/dataManager';
import { stories, placenames, heritages, people, pastPresent, natureContent } from '@/data/content';
import { places as defaultPlaces } from '@/data/places';
import { X, Save, Trash2, Plus, MapPin, Youtube, Search, ChevronDown, ChevronUp, Filter, GraduationCap, BookOpen, Move } from 'lucide-react';
import { uploadImageToStorage } from '@/lib/uploadImage';
import { toast } from 'sonner';
import { parseCoords, trimText, isBlank, safeUrl, tooLong, MAX_NAME_LEN } from '@/lib/adminValidation';

const KAKAO_API_KEY = 'e59d21f6d3e29ccff958317c0b44fcbb';

interface EditablePlace {
  id: string;
  name: string;
  description: string;
  address: string;
  lat: number;
  lng: number;
  category: PlaceCategory;
  subCategory?: PublicSubCategory;
  imageUrl?: string;
  origin?: string;
  referenceUrl?: string;
  youtubeUrl?: string;
  grade?: 3 | 4 | 'all';
}

interface EditableSchool {
  index: number;
  name: string;
  address: string;
  lat: number;
  lng: number;
  phone?: string;
  district: string;
  website?: string;
}

type EditorMode = 'place' | 'school' | 'content';

interface EditableContent {
  id: string;
  name: string;
  contentType: ContentCategory;
  description: string;
  lat: number;
  lng: number;
  icon: string;
  imageUrl?: string;
  oldImageUrl?: string;
  oldImageCaption?: string;
  source?: string;
  grade?: 3 | 4 | 'all';
  referenceUrl?: string;
  youtubeUrl?: string;
}

interface AdminMapEditorProps {
  onClose: () => void;
}

const AdminMapEditor = ({ onClose }: AdminMapEditorProps) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<any>(null);
  const overlaysRef = useRef<any[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [selectedPlace, setSelectedPlace] = useState<EditablePlace | null>(null);
  const [selectedSchool, setSelectedSchool] = useState<EditableSchool | null>(null);
  const [selectedContentItem, setSelectedContentItem] = useState<EditableContent | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  // 저장/삭제 중복 실행 방지
  const [busy, setBusy] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [renderKey, setRenderKey] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [detailsExpanded, setDetailsExpanded] = useState(false);
  const [activeFilters, setActiveFilters] = useState<PlaceCategory[]>([]);
  const [showFilter, setShowFilter] = useState(false);
  const [editorMode, setEditorMode] = useState<EditorMode>('place');
  const [showSchools, setShowSchools] = useState(true);
  const [showContent, setShowContent] = useState(true);
  const [activeContentFilters, setActiveContentFilters] = useState<ContentCategory[]>([]);
  const [dragMode, setDragMode] = useState(false);
  const dragMarkerRef = useRef<any>(null);

  const allPlaces = useMemo(() => getMergedPlaces(), [renderKey]);
  const allSchools = useMemo(() => getMergedSchools().map((s, i) => ({ ...s, index: i })), [renderKey]);
  const allContent = useMemo(() => getMergedContent(), [renderKey]);

  const filteredContent = useMemo(() => {
    if (activeContentFilters.length === 0) return allContent;
    return allContent.filter(c => activeContentFilters.includes(c.contentType));
  }, [allContent, activeContentFilters]);

  const filteredPlaces = useMemo(() => {
    if (activeFilters.length === 0) return allPlaces;
    return allPlaces.filter(p => activeFilters.includes(p.category));
  }, [allPlaces, activeFilters]);

  const searchResults = useMemo(() => {
    const empty = { places: [] as Place[], schools: [] as (School & { index: number })[], contents: [] as MapContent[] };
    const q = searchTerm.trim();
    if (!q) return empty;
    // 학생 화면 최종 병합 데이터 전체를 대상으로 검색 (카테고리 필터에 묶이지 않음)
    const places = allPlaces.filter(p => p.name.includes(q) || p.address?.includes(q)).slice(0, 8);
    const schools = allSchools.filter(s => s.name.includes(q) || s.address?.includes(q) || s.district?.includes(q)).slice(0, 8);
    const contents = allContent.filter(c => c.name.includes(q) || c.description?.includes(q)).slice(0, 8);
    return { places, schools, contents };
  }, [allPlaces, allSchools, allContent, searchTerm]);

  const toggleFilter = (cat: PlaceCategory) => {
    setActiveFilters(prev => prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]);
  };

  const toggleContentFilter = (cat: ContentCategory) => {
    setActiveContentFilters(prev => prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]);
  };

  // Load Kakao Maps
  useEffect(() => {
    if (window.kakao?.maps) { setIsLoaded(true); return; }
    const script = document.createElement('script');
    script.src = `//dapi.kakao.com/v2/maps/sdk.js?appkey=${KAKAO_API_KEY}&autoload=false`;
    script.async = true;
    script.onload = () => { window.kakao.maps.load(() => setIsLoaded(true)); };
    document.head.appendChild(script);
  }, []);

  // Initialize map
  useEffect(() => {
    if (!isLoaded || !mapRef.current) return;
    const center = new window.kakao.maps.LatLng(34.88, 128.62);
    mapInstance.current = new window.kakao.maps.Map(mapRef.current, { center, level: 5 });
  }, [isLoaded]);

  // isAdding click handler
  const isAddingRef = useRef(isAdding);
  useEffect(() => { isAddingRef.current = isAdding; }, [isAdding]);

  useEffect(() => {
    if (!isLoaded || !mapInstance.current) return;
    const listener = window.kakao.maps.event.addListener(mapInstance.current, 'click', (mouseEvent: any) => {
      if (!isAddingRef.current) return;
      const lat = mouseEvent.latLng.getLat();
      const lng = mouseEvent.latLng.getLng();
      setSelectedPlace({
        id: `custom-p-${Date.now()}`,
        name: '', description: '', address: '',
        lat: parseFloat(lat.toFixed(6)),
        lng: parseFloat(lng.toFixed(6)),
        category: 'tourism', grade: 'all',
      });
      setSelectedSchool(null);
      setEditorMode('place');
      setIsEditing(true);
      setIsAdding(false);
    });
    return () => { window.kakao.maps.event.removeListener(listener); };
  }, [isLoaded]);

  // Render markers
  useEffect(() => {
    if (!isLoaded || !mapInstance.current) return;
    overlaysRef.current.forEach(o => o.setMap(null));
    overlaysRef.current = [];

    // Place markers
    filteredPlaces.forEach((place) => {
      const position = new window.kakao.maps.LatLng(place.lat, place.lng);
      const color = categoryColors[place.category];
      const icon = categoryIcons[place.category];
      const isSelected = selectedPlace?.id === place.id && editorMode === 'place' && !isEditing;

      const el = document.createElement('div');
      el.innerHTML = `<div style="
        background:${color};color:white;
        padding:${isSelected ? '5px 12px' : '3px 8px'};
        border-radius:16px;font-size:${isSelected ? '12px' : '10px'};font-weight:600;
        white-space:nowrap;cursor:pointer;
        box-shadow:${isSelected ? `0 4px 16px ${color}80` : '0 1px 4px rgba(0,0,0,0.2)'};
        transform:translateX(-50%) ${isSelected ? 'scale(1.1)' : 'scale(1)'};
        transition:all 0.2s ease;
        border:${isSelected ? '2px solid white' : 'none'};
        z-index:${isSelected ? '100' : '1'};
      ">${icon} ${escapeHtml(place.name)}</div>`;

      const overlay = new window.kakao.maps.CustomOverlay({
        position, content: el, yAnchor: 1.3,
        zIndex: isSelected ? 100 : 1, map: mapInstance.current,
      });
      el.addEventListener('click', () => {
        setSelectedSchool(null);
        setEditorMode('place');
        setSelectedPlace({
          id: place.id, name: place.name, description: place.description,
          address: place.address, lat: place.lat, lng: place.lng,
          category: place.category, subCategory: (place as any).subCategory,
          imageUrl: place.imageUrl, origin: place.origin,
          referenceUrl: place.referenceUrl, youtubeUrl: place.youtubeUrl, grade: place.grade,
        });
        setIsEditing(false);
        setDetailsExpanded(false);
        const pos = new window.kakao.maps.LatLng(place.lat, place.lng);
        mapInstance.current.panTo(pos);
      });
      overlaysRef.current.push(overlay);
    });

    // School markers
    if (showSchools) {
      allSchools.forEach((school) => {
        const position = new window.kakao.maps.LatLng(school.lat, school.lng);
        const isSelected = selectedSchool?.index === school.index && editorMode === 'school' && !isEditing;

        const el = document.createElement('div');
        el.innerHTML = `<div style="
          background:#6366f1;color:white;
          padding:${isSelected ? '5px 12px' : '3px 8px'};
          border-radius:16px;font-size:${isSelected ? '12px' : '10px'};font-weight:600;
          white-space:nowrap;cursor:pointer;
          box-shadow:${isSelected ? '0 4px 16px rgba(99,102,241,0.5)' : '0 1px 4px rgba(0,0,0,0.2)'};
          transform:translateX(-50%) ${isSelected ? 'scale(1.1)' : 'scale(1)'};
          transition:all 0.2s ease;
          border:${isSelected ? '2px solid white' : 'none'};
          z-index:${isSelected ? '100' : '1'};
        ">🏫 ${escapeHtml(school.name)}</div>`;

        const overlay = new window.kakao.maps.CustomOverlay({
          position, content: el, yAnchor: 1.3,
          zIndex: isSelected ? 100 : 1, map: mapInstance.current,
        });
        el.addEventListener('click', () => {
          setSelectedPlace(null);
          setEditorMode('school');
          setSelectedSchool({
            index: school.index, name: school.name, address: school.address,
            lat: school.lat, lng: school.lng, phone: school.phone,
            district: school.district, website: school.website,
          });
          setIsEditing(false);
          setDetailsExpanded(false);
          const pos = new window.kakao.maps.LatLng(school.lat, school.lng);
          mapInstance.current.panTo(pos);
        });
        overlaysRef.current.push(overlay);
      });
    }

    // Content markers
    if (showContent) {
      filteredContent.forEach((item) => {
        const position = new window.kakao.maps.LatLng(item.lat, item.lng);
        const color = contentCategoryColors[item.contentType];
        const catIcon = contentCategoryIcons[item.contentType];
        const isSelected = selectedContentItem?.id === item.id && editorMode === 'content' && !isEditing;

        const el = document.createElement('div');
        el.innerHTML = `<div style="
          background:${color};color:white;
          padding:${isSelected ? '5px 12px' : '3px 8px'};
          border-radius:16px;font-size:${isSelected ? '12px' : '10px'};font-weight:600;
          white-space:nowrap;cursor:pointer;
          box-shadow:${isSelected ? `0 4px 16px ${color}80` : '0 1px 4px rgba(0,0,0,0.2)'};
          transform:translateX(-50%) ${isSelected ? 'scale(1.1)' : 'scale(1)'};
          transition:all 0.2s ease;
          border:${isSelected ? '2px solid white' : 'none'};
          z-index:${isSelected ? '100' : '1'};
        ">${escapeHtml(item.icon || catIcon)} ${escapeHtml(item.name)}</div>`;

        const overlay = new window.kakao.maps.CustomOverlay({
          position, content: el, yAnchor: 1.3,
          zIndex: isSelected ? 100 : 1, map: mapInstance.current,
        });
        el.addEventListener('click', () => {
          setSelectedPlace(null);
          setSelectedSchool(null);
          setEditorMode('content');
          setSelectedContentItem({
            id: item.id, name: item.name, contentType: item.contentType,
            description: item.description, lat: item.lat, lng: item.lng,
            icon: item.icon, imageUrl: item.imageUrl, oldImageUrl: item.oldImageUrl,
            oldImageCaption: item.oldImageCaption, source: item.source,
            grade: item.grade, referenceUrl: item.referenceUrl, youtubeUrl: item.youtubeUrl,
          });
          setIsEditing(false);
          setDetailsExpanded(false);
          const pos = new window.kakao.maps.LatLng(item.lat, item.lng);
          mapInstance.current.panTo(pos);
        });
        overlaysRef.current.push(overlay);
      });
    }
  }, [isLoaded, filteredPlaces, filteredContent, allSchools, selectedPlace, selectedSchool, selectedContentItem, isEditing, editorMode, showSchools, showContent]);

  /** 이름·좌표·URL 최소 검증 — 문제가 있으면 toast 후 null */
  const validateBase = useCallback((name: string, lat: unknown, lng: unknown, urls: (string | undefined)[]) => {
    const trimmedName = trimText(name);
    if (isBlank(trimmedName)) { toast.error('이름을 입력해주세요.'); return null; }
    if (tooLong(trimmedName, MAX_NAME_LEN)) { toast.error(`이름은 ${MAX_NAME_LEN}자 이내로 입력해주세요.`); return null; }
    const coords = parseCoords(lat, lng);
    if (!coords.ok) { toast.error(coords.error!); return null; }
    for (const u of urls) {
      if (u && u.trim() && !safeUrl(u)) { toast.error('링크는 http:// 또는 https:// 로 시작해야 합니다.'); return null; }
    }
    return { name: trimmedName, lat: coords.lat, lng: coords.lng };
  }, []);

  const handleSavePlace = useCallback(async () => {
    if (!selectedPlace || busy) return;
    const base = validateBase(selectedPlace.name, selectedPlace.lat, selectedPlace.lng,
      [selectedPlace.referenceUrl, selectedPlace.youtubeUrl, selectedPlace.imageUrl]);
    if (!base) return;
    const parsed = { ...selectedPlace, ...base, address: trimText(selectedPlace.address) };
    setBusy(true);
    try {
      const isDefault = defaultPlaces.some(p => p.id === parsed.id);
      if (isDefault) await savePlaceEdit(parsed.id, parsed as any);
      else await saveCustomPlace(parsed as any);
      setSelectedPlace(parsed);
      setIsEditing(false);
      setRenderKey(n => n + 1);
      toast.success('저장했습니다.');
    } catch (e) {
      console.error(e);
      toast.error('저장하지 못했어요. 다시 시도해주세요.');
    } finally { setBusy(false); }
  }, [selectedPlace, busy, validateBase]);

  const handleDeletePlace = useCallback(async () => {
    if (!selectedPlace || busy) return;
    if (!confirm(`'${selectedPlace.name}' 장소를 삭제할까요?\n삭제한 데이터는 되돌릴 수 없습니다.`)) return;
    setBusy(true);
    try {
      await deletePlace(selectedPlace.id);
      setSelectedPlace(null);
      setIsEditing(false);
      setRenderKey(n => n + 1);
      toast.success('삭제했습니다.');
    } catch (e) {
      console.error(e);
      toast.error('삭제하지 못했어요. 다시 시도해주세요.');
    } finally { setBusy(false); }
  }, [selectedPlace, busy]);

  const handleSaveSchool = useCallback(async () => {
    if (!selectedSchool || busy) return;
    const base = validateBase(selectedSchool.name, selectedSchool.lat, selectedSchool.lng, [selectedSchool.website]);
    if (!base) return;
    const parsed = { ...selectedSchool, ...base };
    setBusy(true);
    try {
      const { index, ...schoolData } = parsed;
      await saveSchoolEdit(index, schoolData);
      setSelectedSchool(parsed);
      setIsEditing(false);
      setRenderKey(n => n + 1);
      toast.success('저장했습니다.');
    } catch (e) {
      console.error(e);
      toast.error('저장하지 못했어요. 다시 시도해주세요.');
    } finally { setBusy(false); }
  }, [selectedSchool, busy, validateBase]);

  const handleSaveContent = useCallback(async () => {
    if (!selectedContentItem || busy) return;
    const base = validateBase(selectedContentItem.name, selectedContentItem.lat, selectedContentItem.lng,
      [selectedContentItem.referenceUrl, selectedContentItem.youtubeUrl, selectedContentItem.imageUrl, selectedContentItem.oldImageUrl]);
    if (!base) return;
    const parsed = { ...selectedContentItem, ...base };
    setBusy(true);
    try {
      const allDefault = [...stories, ...placenames, ...heritages, ...people, ...pastPresent, ...natureContent];
      const isDefault = allDefault.some(c => c.id === parsed.id);
      if (isDefault) await saveContentEdit(parsed.id, parsed as any);
      else await saveCustomContent(parsed as any);
      setSelectedContentItem(parsed);
      setIsEditing(false);
      setRenderKey(n => n + 1);
      toast.success('저장했습니다.');
    } catch (e) {
      console.error(e);
      toast.error('저장하지 못했어요. 다시 시도해주세요.');
    } finally { setBusy(false); }
  }, [selectedContentItem, busy, validateBase]);

  const handleImageFileToPlace = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file || !selectedPlace) return;
    try {
      const url = await uploadImageToStorage(file, 'places');
      setSelectedPlace(p => p ? { ...p, imageUrl: url } : p);
    } catch (err) {
      console.error(err);
      toast.error('이미지를 올리지 못했어요. 다시 시도해주세요.');
    } finally {
      e.target.value = '';
    }
  }, [selectedPlace]);

  const handleImageFileToContent = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file || !selectedContentItem) return;
    try {
      const url = await uploadImageToStorage(file, 'content');
      setSelectedContentItem(c => c ? { ...c, imageUrl: url } : c);
    } catch (err) {
      console.error(err);
      toast.error('이미지를 올리지 못했어요. 다시 시도해주세요.');
    } finally {
      e.target.value = '';
    }
  }, [selectedContentItem]);

  const handleOldImageFileToContent = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file || !selectedContentItem) return;
    try {
      const url = await uploadImageToStorage(file, 'content-old');
      setSelectedContentItem(c => c ? { ...c, oldImageUrl: url } : c);
    } catch (err) {
      console.error(err);
      toast.error('이미지를 올리지 못했어요. 다시 시도해주세요.');
    } finally {
      e.target.value = '';
    }
  }, [selectedContentItem]);

  const handleDeleteContent = useCallback(async () => {
    if (!selectedContentItem || busy) return;
    if (!confirm(`'${selectedContentItem.name}' 콘텐츠를 삭제할까요?\n삭제한 데이터는 되돌릴 수 없습니다.`)) return;
    setBusy(true);
    try {
      await deleteContent(selectedContentItem.id);
      setSelectedContentItem(null);
      setIsEditing(false);
      setRenderKey(n => n + 1);
      toast.success('삭제했습니다.');
    } catch (e) {
      console.error(e);
      toast.error('삭제하지 못했어요. 다시 시도해주세요.');
    } finally { setBusy(false); }
  }, [selectedContentItem, busy]);

  const handleSearchSelectPlace = useCallback((place: Place) => {
    setSelectedSchool(null);
    setSelectedContentItem(null);
    setEditorMode('place');
    setSelectedPlace({
      id: place.id, name: place.name, description: place.description,
      address: place.address, lat: place.lat, lng: place.lng,
      category: place.category, subCategory: (place as any).subCategory,
      imageUrl: place.imageUrl, origin: place.origin,
      referenceUrl: place.referenceUrl, youtubeUrl: place.youtubeUrl, grade: place.grade,
    });
    setIsEditing(false); setShowSearch(false); setSearchTerm(''); setDetailsExpanded(false);
    if (mapInstance.current) {
      mapInstance.current.panTo(new window.kakao.maps.LatLng(place.lat, place.lng));
      if (mapInstance.current.getLevel() > 4) mapInstance.current.setLevel(4, { animate: true });
    }
  }, []);

  const handleSearchSelectSchool = useCallback((school: School & { index: number }) => {
    setSelectedPlace(null);
    setSelectedContentItem(null);
    setEditorMode('school');
    setSelectedSchool({
      index: school.index, name: school.name, address: school.address,
      lat: school.lat, lng: school.lng, phone: school.phone,
      district: school.district, website: school.website,
    });
    setIsEditing(false); setShowSearch(false); setSearchTerm(''); setDetailsExpanded(false);
    if (mapInstance.current) {
      mapInstance.current.panTo(new window.kakao.maps.LatLng(school.lat, school.lng));
      if (mapInstance.current.getLevel() > 4) mapInstance.current.setLevel(4, { animate: true });
    }
  }, []);

  const handleSearchSelectContent = useCallback((item: MapContent) => {
    setSelectedPlace(null);
    setSelectedSchool(null);
    setEditorMode('content');
    setShowContent(true);
    setSelectedContentItem({
      id: item.id, name: item.name, contentType: item.contentType,
      description: item.description, lat: item.lat, lng: item.lng,
      icon: item.icon, imageUrl: item.imageUrl, oldImageUrl: item.oldImageUrl,
      oldImageCaption: item.oldImageCaption, source: item.source,
      grade: item.grade, referenceUrl: item.referenceUrl, youtubeUrl: item.youtubeUrl,
    });
    setIsEditing(false); setShowSearch(false); setSearchTerm(''); setDetailsExpanded(false);
    if (mapInstance.current) {
      mapInstance.current.panTo(new window.kakao.maps.LatLng(item.lat, item.lng));
      if (mapInstance.current.getLevel() > 4) mapInstance.current.setLevel(4, { animate: true });
    }
  }, []);

  // 취소: 저장하지 않은 입력을 버리고 저장된 값으로 되돌린다. (새로 추가하던 항목은 선택을 해제한다)
  const cancelEdit = useCallback(() => {
    setIsEditing(false);
    if (selectedPlace) {
      const saved = getMergedPlaces().find(p => p.id === selectedPlace.id);
      setSelectedPlace(saved ? {
        id: saved.id, name: saved.name, description: saved.description,
        address: saved.address, lat: saved.lat, lng: saved.lng,
        category: saved.category, subCategory: saved.subCategory,
        imageUrl: saved.imageUrl, origin: saved.origin,
        referenceUrl: saved.referenceUrl, youtubeUrl: saved.youtubeUrl, grade: saved.grade,
      } : null);
    }
    if (selectedSchool) {
      const saved = getMergedSchools()[selectedSchool.index];
      setSelectedSchool(saved ? {
        index: selectedSchool.index, name: saved.name, address: saved.address,
        lat: saved.lat, lng: saved.lng, phone: saved.phone,
        district: saved.district, website: saved.website,
      } : null);
    }
    if (selectedContentItem) {
      const saved = getMergedContent().find(c => c.id === selectedContentItem.id);
      setSelectedContentItem(saved ? {
        id: saved.id, name: saved.name, contentType: saved.contentType,
        description: saved.description, lat: saved.lat, lng: saved.lng,
        icon: saved.icon, imageUrl: saved.imageUrl, oldImageUrl: saved.oldImageUrl,
        oldImageCaption: saved.oldImageCaption, source: saved.source,
        grade: saved.grade, referenceUrl: saved.referenceUrl, youtubeUrl: saved.youtubeUrl,
      } : null);
    }
  }, [selectedPlace, selectedSchool, selectedContentItem]);

  useEffect(() => {
    const handler = () => setRenderKey(n => n + 1);
    window.addEventListener(PLACES_UPDATED_EVENT, handler);
    window.addEventListener(SCHOOLS_UPDATED_EVENT, handler);
    window.addEventListener(CONTENT_UPDATED_EVENT, handler);
    return () => { window.removeEventListener(PLACES_UPDATED_EVENT, handler); window.removeEventListener(SCHOOLS_UPDATED_EVENT, handler); window.removeEventListener(CONTENT_UPDATED_EVENT, handler); };
  }, []);

  // Turn off drag mode when leaving edit mode
  useEffect(() => { if (!isEditing) setDragMode(false); }, [isEditing]);

  // Draggable marker for the currently-edited item
  useEffect(() => {
    if (dragMarkerRef.current) {
      dragMarkerRef.current.setMap(null);
      dragMarkerRef.current = null;
    }
    if (!isLoaded || !mapInstance.current || !isEditing || !dragMode) return;

    let lat: number | undefined;
    let lng: number | undefined;
    if (editorMode === 'place' && selectedPlace) { lat = Number(selectedPlace.lat); lng = Number(selectedPlace.lng); }
    else if (editorMode === 'school' && selectedSchool) { lat = Number(selectedSchool.lat); lng = Number(selectedSchool.lng); }
    else if (editorMode === 'content' && selectedContentItem) { lat = Number(selectedContentItem.lat); lng = Number(selectedContentItem.lng); }
    if (lat === undefined || lng === undefined || Number.isNaN(lat) || Number.isNaN(lng)) return;

    const pos = new window.kakao.maps.LatLng(lat, lng);
    const marker = new window.kakao.maps.Marker({ position: pos, draggable: true, map: mapInstance.current, zIndex: 9999 });
    dragMarkerRef.current = marker;

    const onDragEnd = () => {
      const p = marker.getPosition();
      const nLat = parseFloat(p.getLat().toFixed(6));
      const nLng = parseFloat(p.getLng().toFixed(6));
      if (editorMode === 'place') setSelectedPlace(prev => prev ? { ...prev, lat: nLat, lng: nLng } : prev);
      else if (editorMode === 'school') setSelectedSchool(prev => prev ? { ...prev, lat: nLat, lng: nLng } : prev);
      else if (editorMode === 'content') setSelectedContentItem(prev => prev ? { ...prev, lat: nLat, lng: nLng } : prev);
    };
    window.kakao.maps.event.addListener(marker, 'dragend', onDragEnd);

    return () => {
      window.kakao.maps.event.removeListener(marker, 'dragend', onDragEnd);
      marker.setMap(null);
      if (dragMarkerRef.current === marker) dragMarkerRef.current = null;
    };
  }, [isLoaded, isEditing, dragMode, editorMode, selectedPlace?.id, selectedSchool?.index, selectedContentItem?.id, selectedPlace?.lat, selectedPlace?.lng, selectedSchool?.lat, selectedSchool?.lng, selectedContentItem?.lat, selectedContentItem?.lng]);

  const inputClass = "w-full mt-1 px-3 py-1.5 rounded-lg border bg-background text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-primary";

  const currentItem = editorMode === 'place' ? selectedPlace : editorMode === 'content' ? selectedContentItem : selectedSchool;

  return (
    <div className="fixed inset-0 z-[200] flex flex-col bg-background">
      {/* Top bar */}
      <div className="flex items-center justify-between px-3 py-2 bg-card border-b z-10 flex-shrink-0">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-bold text-foreground">🗺️ 지도 편집기</h3>
          <span className="text-[10px] text-muted-foreground bg-muted px-2 py-0.5 rounded-full">{filteredPlaces.length}개 장소</span>
          <span className="text-[10px] text-muted-foreground bg-muted px-2 py-0.5 rounded-full">{allSchools.length}개 학교</span>
          <span className="text-[10px] text-muted-foreground bg-muted px-2 py-0.5 rounded-full">{allContent.length}개 콘텐츠</span>
        </div>
        <div className="flex items-center gap-1.5">
          <button onClick={() => setShowContent(!showContent)}
            className={`flex items-center gap-1 p-1.5 rounded-lg cursor-pointer transition-colors ${showContent ? 'bg-accent text-accent-foreground' : 'bg-muted text-muted-foreground hover:bg-muted/80'}`}
            title="콘텐츠 표시/숨기기">
            <BookOpen size={14} />
          </button>
          <button onClick={() => setShowSchools(!showSchools)}
            className={`flex items-center gap-1 p-1.5 rounded-lg cursor-pointer transition-colors ${showSchools ? 'bg-[#6366f1] text-white' : 'bg-muted text-muted-foreground hover:bg-muted/80'}`}
            title="학교 표시/숨기기">
            <GraduationCap size={14} />
          </button>
          <button onClick={() => { setShowFilter(!showFilter); setShowSearch(false); }}
            className={`p-1.5 rounded-lg cursor-pointer transition-colors ${showFilter ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-muted/80'}`}>
            <Filter size={14} />
          </button>
          <button onClick={() => { setShowSearch(!showSearch); setShowFilter(false); }}
            className={`p-1.5 rounded-lg cursor-pointer transition-colors ${showSearch ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-muted/80'}`}>
            <Search size={14} />
          </button>
          <button onClick={() => { setIsAdding(!isAdding); setSelectedPlace(null); setSelectedSchool(null); setIsEditing(false); }}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${isAdding ? 'bg-primary text-primary-foreground' : 'bg-accent text-accent-foreground hover:bg-accent/80'}`}>
            <Plus size={12} /> {isAdding ? '추가 취소' : '장소 추가'}
          </button>
          <button onClick={onClose} className="p-1.5 rounded-lg bg-muted text-muted-foreground hover:text-foreground cursor-pointer">
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Search bar */}
      {showSearch && (
        <div className="px-3 py-2 bg-card border-b z-10 flex-shrink-0">
          <div className="relative">
            <Search size={14} className="absolute left-2.5 top-2 text-muted-foreground" />
            <input value={searchTerm} onChange={e => setSearchTerm(e.target.value)} placeholder="장소명, 학교명, 콘텐츠명 또는 주소 검색..."
              className="w-full pl-8 pr-3 py-1.5 rounded-lg border bg-background text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-primary" autoFocus />
          </div>
          {(searchResults.places.length > 0 || searchResults.schools.length > 0 || searchResults.contents.length > 0) && (
            <div className="mt-1 max-h-48 overflow-auto rounded-lg border bg-card">
              {searchResults.places.length > 0 && (
                <div className="px-3 py-1 text-[9px] text-muted-foreground font-bold bg-muted/30">📍 장소</div>
              )}
              {searchResults.places.map(p => (
                <button key={`place-${p.id}`} onClick={() => handleSearchSelectPlace(p)}
                  className="w-full text-left px-3 py-1.5 text-xs hover:bg-muted/50 cursor-pointer border-b last:border-b-0 flex items-center gap-2">
                  <span>{categoryIcons[p.category]}</span>
                  <span className="font-medium truncate">{p.name}</span>
                  <span className="text-[10px] text-muted-foreground ml-auto truncate max-w-[40%]">{p.address}</span>
                </button>
              ))}
              {searchResults.schools.length > 0 && (
                <div className="px-3 py-1 text-[9px] text-muted-foreground font-bold bg-muted/30">🏫 학교</div>
              )}
              {searchResults.schools.map(s => (
                <button key={`school-${s.index}`} onClick={() => handleSearchSelectSchool(s)}
                  className="w-full text-left px-3 py-1.5 text-xs hover:bg-muted/50 cursor-pointer border-b last:border-b-0 flex items-center gap-2">
                  <span>🏫</span>
                  <span className="font-medium truncate">{s.name}</span>
                  <span className="text-[10px] text-muted-foreground ml-auto truncate max-w-[40%]">{s.district}</span>
                </button>
              ))}
              {searchResults.contents.length > 0 && (
                <div className="px-3 py-1 text-[9px] text-muted-foreground font-bold bg-muted/30">📚 콘텐츠</div>
              )}
              {searchResults.contents.map(c => (
                <button key={`content-${c.id}`} onClick={() => handleSearchSelectContent(c)}
                  className="w-full text-left px-3 py-1.5 text-xs hover:bg-muted/50 cursor-pointer border-b last:border-b-0 flex items-center gap-2">
                  <span>{c.icon || contentCategoryIcons[c.contentType]}</span>
                  <span className="font-medium truncate">{c.name}</span>
                  <span className="text-[10px] text-muted-foreground ml-auto truncate max-w-[40%]">{contentCategoryLabels[c.contentType]}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Category filter */}
      {showFilter && (
        <div className="px-3 py-2 bg-card border-b z-10 flex-shrink-0">
          <p className="text-[9px] text-muted-foreground font-bold mb-1">📍 장소 카테고리</p>
          <div className="flex flex-wrap gap-1.5">
            <button onClick={() => setActiveFilters([])}
              className={`px-2 py-1 rounded-full text-[10px] font-bold cursor-pointer transition-colors ${activeFilters.length === 0 ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-muted/80'}`}>
              전체 ({allPlaces.length})
            </button>
            {(Object.entries(categoryLabels) as [PlaceCategory, string][]).map(([key, label]) => {
              const count = allPlaces.filter(p => p.category === key).length;
              const active = activeFilters.includes(key);
              return (
                <button key={key} onClick={() => toggleFilter(key)}
                  className={`px-2 py-1 rounded-full text-[10px] font-bold cursor-pointer transition-colors ${active ? 'text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-muted/80'}`}
                  style={active ? { backgroundColor: categoryColors[key] } : {}}>
                  {categoryIcons[key]} {label} ({count})
                </button>
              );
            })}
          </div>
          <p className="text-[9px] text-muted-foreground font-bold mt-2 mb-1">📚 콘텐츠 카테고리</p>
          <div className="flex flex-wrap gap-1.5">
            <button onClick={() => setActiveContentFilters([])}
              className={`px-2 py-1 rounded-full text-[10px] font-bold cursor-pointer transition-colors ${activeContentFilters.length === 0 ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-muted/80'}`}>
              전체 ({allContent.length})
            </button>
            {(Object.entries(contentCategoryLabels) as [ContentCategory, string][]).filter(([key]) => key !== 'place').map(([key, label]) => {
              const count = allContent.filter(c => c.contentType === key).length;
              const active = activeContentFilters.includes(key);
              return (
                <button key={key} onClick={() => toggleContentFilter(key)}
                  className={`px-2 py-1 rounded-full text-[10px] font-bold cursor-pointer transition-colors ${active ? 'text-white' : 'bg-muted text-muted-foreground hover:bg-muted/80'}`}
                  style={active ? { backgroundColor: contentCategoryColors[key] } : {}}>
                  {contentCategoryIcons[key]} {label} ({count})
                </button>
              );
            })}
          </div>
        </div>
      )}

      {isAdding && (
        <div className="px-3 py-2 bg-primary/10 border-b z-10 flex-shrink-0">
          <p className="text-xs text-primary font-medium text-center">📍 지도를 클릭하여 새 장소를 추가하세요</p>
        </div>
      )}

      {/* Map + Side panel layout */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Map */}
        <div ref={mapRef} className="flex-1 h-full" />

        {/* Side panel - place or school details / editor */}
        {currentItem && (
          <div className="w-80 md:w-96 h-full bg-card border-l overflow-auto flex-shrink-0 flex flex-col">
            {/* Panel header */}
            <div className="flex items-center justify-between px-3 py-2 border-b bg-muted/30 flex-shrink-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="text-sm">
                  {editorMode === 'place' && selectedPlace ? categoryIcons[selectedPlace.category] : editorMode === 'content' && selectedContentItem ? contentCategoryIcons[selectedContentItem.contentType] : '🏫'}
                </span>
                <span className="text-xs font-bold text-foreground truncate">
                  {editorMode === 'place' ? (selectedPlace?.name || '새 장소') : editorMode === 'content' ? (selectedContentItem?.name || '') : (selectedSchool?.name || '')}
                </span>
              </div>
              <div className="flex items-center gap-1 flex-shrink-0">
                {!isEditing && (
                  <button onClick={() => { setIsEditing(true); setDetailsExpanded(true); }}
                    className="px-2 py-1 rounded text-[10px] font-bold bg-primary text-primary-foreground cursor-pointer hover:opacity-90">수정</button>
                )}
                {isEditing && (
                  <button
                    onClick={() => setDragMode(m => !m)}
                    title="핀을 드래그해서 위치 이동"
                    className={`flex items-center gap-1 px-2 py-1 rounded text-[10px] font-bold cursor-pointer transition-colors ${dragMode ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-muted/80'}`}>
                    <Move size={10} /> {dragMode ? '드래그 ON' : '드래그'}
                  </button>
                )}
                {(editorMode === 'place' || editorMode === 'content') && (
                  <button onClick={editorMode === 'place' ? handleDeletePlace : handleDeleteContent} disabled={busy}
                    className="p-1 rounded bg-destructive/10 text-destructive cursor-pointer hover:bg-destructive/20"><Trash2 size={12} /></button>
                )}
                <button onClick={() => { setSelectedPlace(null); setSelectedSchool(null); setSelectedContentItem(null); setIsEditing(false); }}
                  className="p-1 rounded text-muted-foreground hover:text-foreground cursor-pointer"><X size={14} /></button>
              </div>
            </div>

            {/* Panel body */}
            <div className="flex-1 overflow-auto p-3 space-y-2">
              {editorMode === 'place' && selectedPlace && (
                !isEditing ? (
                  <>
                    <div>
                      <p className="text-[10px] font-semibold text-muted-foreground">카테고리</p>
                      <p className="text-xs text-foreground">{categoryLabels[selectedPlace.category]}
                        {selectedPlace.subCategory && ` > ${publicSubCategoryLabels[selectedPlace.subCategory]}`}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold text-muted-foreground">설명</p>
                      <p className="text-xs text-foreground leading-relaxed">{selectedPlace.description || '-'}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold text-muted-foreground">주소</p>
                      <p className="text-xs text-foreground">{selectedPlace.address || '-'}</p>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div><p className="text-[10px] font-semibold text-muted-foreground">위도</p><p className="text-xs text-foreground font-mono">{selectedPlace.lat}</p></div>
                      <div><p className="text-[10px] font-semibold text-muted-foreground">경도</p><p className="text-xs text-foreground font-mono">{selectedPlace.lng}</p></div>
                    </div>
                    <button onClick={() => setDetailsExpanded(!detailsExpanded)}
                      className="w-full flex items-center justify-center gap-1 text-[10px] text-muted-foreground hover:text-foreground cursor-pointer py-1">
                      {detailsExpanded ? <><ChevronUp size={12} /> 접기</> : <><ChevronDown size={12} /> 더보기</>}
                    </button>
                    {detailsExpanded && (
                      <>
                        {selectedPlace.origin && <div><p className="text-[10px] font-semibold text-muted-foreground">유래</p><p className="text-xs text-foreground leading-relaxed">{selectedPlace.origin}</p></div>}
                        {selectedPlace.referenceUrl && <div><p className="text-[10px] font-semibold text-muted-foreground">참고 링크</p><a href={safeUrl(selectedPlace.referenceUrl)} target="_blank" rel="noreferrer" className="text-xs text-primary hover:underline break-all">{selectedPlace.referenceUrl}</a></div>}
                        {selectedPlace.youtubeUrl && <div><p className="text-[10px] font-semibold text-muted-foreground">유튜브</p><a href={safeUrl(selectedPlace.youtubeUrl)} target="_blank" rel="noreferrer" className="text-xs text-primary hover:underline break-all">{selectedPlace.youtubeUrl}</a></div>}
                        {selectedPlace.imageUrl && <img src={selectedPlace.imageUrl} alt="" className="w-full h-24 object-cover rounded-lg" />}
                        <div><p className="text-[10px] font-semibold text-muted-foreground">학년</p><p className="text-xs text-foreground">{selectedPlace.grade === 'all' ? '전체' : `${selectedPlace.grade}학년`}</p></div>
                        <div><p className="text-[10px] font-semibold text-muted-foreground">ID</p><p className="text-[10px] text-muted-foreground font-mono">{selectedPlace.id}</p></div>
                      </>
                    )}
                  </>
                ) : (
                  <>
                    <div><label className="text-[10px] font-semibold text-foreground">이름 *</label><input value={selectedPlace.name} onChange={e => setSelectedPlace({ ...selectedPlace, name: e.target.value })} className={inputClass} placeholder="장소명 입력" /></div>
                    <div><label className="text-[10px] font-semibold text-foreground">설명</label><textarea value={selectedPlace.description} onChange={e => setSelectedPlace({ ...selectedPlace, description: e.target.value })} className={`${inputClass} resize-none`} rows={3} /></div>
                    <div>
                      <label className="text-[10px] font-semibold text-foreground">카테고리</label>
                      <select value={selectedPlace.category} onChange={e => setSelectedPlace({ ...selectedPlace, category: e.target.value as PlaceCategory })} className={inputClass}>
                        {(Object.entries(categoryLabels) as [PlaceCategory, string][]).map(([k, v]) => (<option key={k} value={k}>{v}</option>))}
                      </select>
                    </div>
                    {selectedPlace.category === 'public' && (
                      <div>
                        <label className="text-[10px] font-semibold text-foreground">세부 카테고리</label>
                        <select value={selectedPlace.subCategory || ''} onChange={e => setSelectedPlace({ ...selectedPlace, subCategory: (e.target.value || undefined) as PublicSubCategory | undefined })} className={inputClass}>
                          <option value="">선택안함</option>
                          {(Object.entries(publicSubCategoryLabels) as [PublicSubCategory, string][]).map(([k, v]) => (<option key={k} value={k}>{v}</option>))}
                        </select>
                      </div>
                    )}
                    <div><label className="text-[10px] font-semibold text-foreground">주소</label><input value={selectedPlace.address} onChange={e => setSelectedPlace({ ...selectedPlace, address: e.target.value })} className={inputClass} /></div>
                    <div className="grid grid-cols-2 gap-2">
                      <div><label className="text-[10px] font-semibold text-foreground">위도</label><input type="text" inputMode="decimal" value={selectedPlace.lat} onChange={e => setSelectedPlace({ ...selectedPlace, lat: e.target.value as any })} className={inputClass} /></div>
                      <div><label className="text-[10px] font-semibold text-foreground">경도</label><input type="text" inputMode="decimal" value={selectedPlace.lng} onChange={e => setSelectedPlace({ ...selectedPlace, lng: e.target.value as any })} className={inputClass} /></div>
                    </div>
                    <div>
                      <label className="text-[10px] font-semibold text-foreground">학년</label>
                      <select value={String(selectedPlace.grade || 'all')} onChange={e => setSelectedPlace({ ...selectedPlace, grade: e.target.value === 'all' ? 'all' : Number(e.target.value) as 3 | 4 })} className={inputClass}>
                        <option value="all">전체</option><option value="3">3학년</option><option value="4">4학년</option>
                      </select>
                    </div>
                    <div><label className="text-[10px] font-semibold text-foreground">유래</label><textarea value={selectedPlace.origin || ''} onChange={e => setSelectedPlace({ ...selectedPlace, origin: e.target.value })} className={`${inputClass} resize-none`} rows={2} /></div>
                    <div><label className="text-[10px] font-semibold text-foreground">참고 링크</label><input value={selectedPlace.referenceUrl || ''} onChange={e => setSelectedPlace({ ...selectedPlace, referenceUrl: e.target.value })} className={inputClass} placeholder="https://..." /></div>
                    <div><label className="text-[10px] font-semibold text-foreground flex items-center gap-1"><Youtube size={10} className="text-destructive" /> 유튜브</label><input value={selectedPlace.youtubeUrl || ''} onChange={e => setSelectedPlace({ ...selectedPlace, youtubeUrl: e.target.value })} className={inputClass} placeholder="https://..." /></div>
                    <div>
                      <label className="text-[10px] font-semibold text-foreground">사진</label>
                      <input
                        type="url"
                        value={selectedPlace.imageUrl?.startsWith('data:') ? '' : (selectedPlace.imageUrl || '')}
                        onChange={e => setSelectedPlace({ ...selectedPlace, imageUrl: e.target.value })}
                        placeholder="이미지 웹 링크 (https://...)"
                        className={inputClass}
                      />
                      <input type="file" accept="image/*" onChange={handleImageFileToPlace}
                        className="w-full mt-1 text-[10px] file:mr-2 file:py-1 file:px-2 file:rounded-lg file:border-0 file:bg-primary/10 file:text-primary file:font-medium file:cursor-pointer" />
                      {selectedPlace.imageUrl && <img src={selectedPlace.imageUrl} alt="" className="w-full h-20 object-cover rounded-lg mt-1" />}
                      {selectedPlace.imageUrl && (
                        <button type="button" onClick={() => setSelectedPlace({ ...selectedPlace, imageUrl: '' })} className="text-[10px] text-destructive hover:underline mt-1 cursor-pointer">사진 제거</button>
                      )}
                    </div>
                    <div className="flex gap-2 pt-1">
                      <button onClick={handleSavePlace} disabled={busy || !selectedPlace.name.trim()}
                        className="flex-1 flex items-center justify-center gap-1 px-3 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer hover:opacity-90 disabled:opacity-50">
                        <Save size={12} /> 저장
                      </button>
                      <button onClick={cancelEdit}
                        className="px-3 py-2 rounded-lg bg-muted text-muted-foreground text-xs font-bold cursor-pointer hover:bg-muted/80">취소</button>
                    </div>
                  </>
                )
              )}

              {editorMode === 'school' && selectedSchool && (
                !isEditing ? (
                  <>
                    <div><p className="text-[10px] font-semibold text-muted-foreground">학교명</p><p className="text-xs text-foreground font-medium">{selectedSchool.name}</p></div>
                    <div><p className="text-[10px] font-semibold text-muted-foreground">주소</p><p className="text-xs text-foreground">{selectedSchool.address || '-'}</p></div>
                    <div><p className="text-[10px] font-semibold text-muted-foreground">학군</p><p className="text-xs text-foreground">{selectedSchool.district || '-'}</p></div>
                    <div className="grid grid-cols-2 gap-2">
                      <div><p className="text-[10px] font-semibold text-muted-foreground">위도</p><p className="text-xs text-foreground font-mono">{selectedSchool.lat}</p></div>
                      <div><p className="text-[10px] font-semibold text-muted-foreground">경도</p><p className="text-xs text-foreground font-mono">{selectedSchool.lng}</p></div>
                    </div>
                    {selectedSchool.phone && <div><p className="text-[10px] font-semibold text-muted-foreground">전화</p><p className="text-xs text-foreground">{selectedSchool.phone}</p></div>}
                    {selectedSchool.website && <div><p className="text-[10px] font-semibold text-muted-foreground">웹사이트</p><a href={safeUrl(selectedSchool.website)} target="_blank" rel="noreferrer" className="text-xs text-primary hover:underline break-all">{selectedSchool.website}</a></div>}
                  </>
                ) : (
                  <>
                    <div><label className="text-[10px] font-semibold text-foreground">학교명 *</label><input value={selectedSchool.name} onChange={e => setSelectedSchool({ ...selectedSchool, name: e.target.value })} className={inputClass} /></div>
                    <div><label className="text-[10px] font-semibold text-foreground">주소</label><input value={selectedSchool.address} onChange={e => setSelectedSchool({ ...selectedSchool, address: e.target.value })} className={inputClass} /></div>
                    <div><label className="text-[10px] font-semibold text-foreground">학군</label><input value={selectedSchool.district} onChange={e => setSelectedSchool({ ...selectedSchool, district: e.target.value })} className={inputClass} /></div>
                    <div className="grid grid-cols-2 gap-2">
                      <div><label className="text-[10px] font-semibold text-foreground">위도</label><input type="text" inputMode="decimal" value={selectedSchool.lat} onChange={e => setSelectedSchool({ ...selectedSchool, lat: e.target.value as any })} className={inputClass} /></div>
                      <div><label className="text-[10px] font-semibold text-foreground">경도</label><input type="text" inputMode="decimal" value={selectedSchool.lng} onChange={e => setSelectedSchool({ ...selectedSchool, lng: e.target.value as any })} className={inputClass} /></div>
                    </div>
                    <div><label className="text-[10px] font-semibold text-foreground">전화</label><input value={selectedSchool.phone || ''} onChange={e => setSelectedSchool({ ...selectedSchool, phone: e.target.value })} className={inputClass} /></div>
                    <div><label className="text-[10px] font-semibold text-foreground">웹사이트</label><input value={selectedSchool.website || ''} onChange={e => setSelectedSchool({ ...selectedSchool, website: e.target.value })} className={inputClass} placeholder="https://..." /></div>
                    <div className="flex gap-2 pt-1">
                      <button onClick={handleSaveSchool} disabled={busy || !selectedSchool.name.trim()}
                        className="flex-1 flex items-center justify-center gap-1 px-3 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer hover:opacity-90 disabled:opacity-50">
                        <Save size={12} /> 저장
                      </button>
                      <button onClick={cancelEdit}
                        className="px-3 py-2 rounded-lg bg-muted text-muted-foreground text-xs font-bold cursor-pointer hover:bg-muted/80">취소</button>
                    </div>
                  </>
                )
              )}

              {editorMode === 'content' && selectedContentItem && (
                !isEditing ? (
                  <>
                    <div>
                      <p className="text-[10px] font-semibold text-muted-foreground">카테고리</p>
                      <p className="text-xs text-foreground">{contentCategoryIcons[selectedContentItem.contentType]} {contentCategoryLabels[selectedContentItem.contentType]}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold text-muted-foreground">설명</p>
                      <p className="text-xs text-foreground leading-relaxed">{selectedContentItem.description || '-'}</p>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div><p className="text-[10px] font-semibold text-muted-foreground">위도</p><p className="text-xs text-foreground font-mono">{selectedContentItem.lat}</p></div>
                      <div><p className="text-[10px] font-semibold text-muted-foreground">경도</p><p className="text-xs text-foreground font-mono">{selectedContentItem.lng}</p></div>
                    </div>
                    <button onClick={() => setDetailsExpanded(!detailsExpanded)}
                      className="w-full flex items-center justify-center gap-1 text-[10px] text-muted-foreground hover:text-foreground cursor-pointer py-1">
                      {detailsExpanded ? <><ChevronUp size={12} /> 접기</> : <><ChevronDown size={12} /> 더보기</>}
                    </button>
                    {detailsExpanded && (
                      <>
                        {selectedContentItem.source && <div><p className="text-[10px] font-semibold text-muted-foreground">출처</p><p className="text-xs text-foreground">{selectedContentItem.source}</p></div>}
                        {selectedContentItem.referenceUrl && <div><p className="text-[10px] font-semibold text-muted-foreground">참고 링크</p><a href={safeUrl(selectedContentItem.referenceUrl)} target="_blank" rel="noreferrer" className="text-xs text-primary hover:underline break-all">{selectedContentItem.referenceUrl}</a></div>}
                        {selectedContentItem.youtubeUrl && <div><p className="text-[10px] font-semibold text-muted-foreground">유튜브</p><a href={safeUrl(selectedContentItem.youtubeUrl)} target="_blank" rel="noreferrer" className="text-xs text-primary hover:underline break-all">{selectedContentItem.youtubeUrl}</a></div>}
                        {selectedContentItem.imageUrl && <img src={selectedContentItem.imageUrl} alt="" className="w-full h-24 object-cover rounded-lg" />}
                        {selectedContentItem.contentType === 'pastpresent' && selectedContentItem.oldImageUrl && <div><p className="text-[10px] font-semibold text-muted-foreground">옛날 사진</p><img src={selectedContentItem.oldImageUrl} alt={selectedContentItem.oldImageCaption || ''} className="w-full h-24 object-cover rounded-lg" />{selectedContentItem.oldImageCaption && <p className="text-[10px] text-muted-foreground mt-1">{selectedContentItem.oldImageCaption}</p>}</div>}
                        <div><p className="text-[10px] font-semibold text-muted-foreground">학년</p><p className="text-xs text-foreground">{selectedContentItem.grade === 'all' ? '전체' : `${selectedContentItem.grade}학년`}</p></div>
                        <div><p className="text-[10px] font-semibold text-muted-foreground">ID</p><p className="text-[10px] text-muted-foreground font-mono">{selectedContentItem.id}</p></div>
                      </>
                    )}
                  </>
                ) : (
                  <>
                    <div><label className="text-[10px] font-semibold text-foreground">이름 *</label><input value={selectedContentItem.name} onChange={e => setSelectedContentItem({ ...selectedContentItem, name: e.target.value })} className={inputClass} /></div>
                    <div><label className="text-[10px] font-semibold text-foreground">설명</label><textarea value={selectedContentItem.description} onChange={e => setSelectedContentItem({ ...selectedContentItem, description: e.target.value })} className={`${inputClass} resize-none`} rows={3} /></div>
                    <div>
                      <label className="text-[10px] font-semibold text-foreground">콘텐츠 카테고리</label>
                      <select value={selectedContentItem.contentType} onChange={e => setSelectedContentItem({ ...selectedContentItem, contentType: e.target.value as ContentCategory })} className={inputClass}>
                        {(Object.entries(contentCategoryLabels) as [ContentCategory, string][]).filter(([k]) => k !== 'place').map(([k, v]) => (<option key={k} value={k}>{contentCategoryIcons[k]} {v}</option>))}
                      </select>
                    </div>
                    <div><label className="text-[10px] font-semibold text-foreground">아이콘</label><input value={selectedContentItem.icon || ''} onChange={e => setSelectedContentItem({ ...selectedContentItem, icon: e.target.value })} className={inputClass} placeholder="이모지 입력" /></div>
                    <div className="grid grid-cols-2 gap-2">
                      <div><label className="text-[10px] font-semibold text-foreground">위도</label><input type="text" inputMode="decimal" value={selectedContentItem.lat} onChange={e => setSelectedContentItem({ ...selectedContentItem, lat: e.target.value as any })} className={inputClass} /></div>
                      <div><label className="text-[10px] font-semibold text-foreground">경도</label><input type="text" inputMode="decimal" value={selectedContentItem.lng} onChange={e => setSelectedContentItem({ ...selectedContentItem, lng: e.target.value as any })} className={inputClass} /></div>
                    </div>
                    <div>
                      <label className="text-[10px] font-semibold text-foreground">학년</label>
                      <select value={String(selectedContentItem.grade || 'all')} onChange={e => setSelectedContentItem({ ...selectedContentItem, grade: e.target.value === 'all' ? 'all' : Number(e.target.value) as 3 | 4 })} className={inputClass}>
                        <option value="all">전체</option><option value="3">3학년</option><option value="4">4학년</option>
                      </select>
                    </div>
                    <div><label className="text-[10px] font-semibold text-foreground">출처</label><input value={selectedContentItem.source || ''} onChange={e => setSelectedContentItem({ ...selectedContentItem, source: e.target.value })} className={inputClass} /></div>
                    <div>
                      <label className="text-[10px] font-semibold text-foreground">사진</label>
                      <input
                        type="url"
                        value={selectedContentItem.imageUrl?.startsWith('data:') ? '' : (selectedContentItem.imageUrl || '')}
                        onChange={e => setSelectedContentItem({ ...selectedContentItem, imageUrl: e.target.value })}
                        placeholder="이미지 웹 링크 (https://...)"
                        className={inputClass}
                      />
                      <input type="file" accept="image/*" onChange={handleImageFileToContent}
                        className="w-full mt-1 text-[10px] file:mr-2 file:py-1 file:px-2 file:rounded-lg file:border-0 file:bg-primary/10 file:text-primary file:font-medium file:cursor-pointer" />
                      {selectedContentItem.imageUrl && <img src={selectedContentItem.imageUrl} alt="" className="w-full h-20 object-cover rounded-lg mt-1" />}
                      {selectedContentItem.imageUrl && (
                        <button type="button" onClick={() => setSelectedContentItem({ ...selectedContentItem, imageUrl: '' })} className="text-[10px] text-destructive hover:underline mt-1 cursor-pointer">사진 제거</button>
                      )}
                    </div>
                    {selectedContentItem.contentType === 'pastpresent' && (
                      <div>
                        <label className="text-[10px] font-semibold text-foreground">옛날 사진</label>
                        <input type="url" value={selectedContentItem.oldImageUrl?.startsWith('data:') ? '' : (selectedContentItem.oldImageUrl || '')} onChange={e => setSelectedContentItem({ ...selectedContentItem, oldImageUrl: e.target.value })} placeholder="옛날 사진 웹 링크 (https://...)" className={inputClass} />
                        <input type="file" accept="image/*" onChange={handleOldImageFileToContent} className="w-full mt-1 text-[10px] file:mr-2 file:py-1 file:px-2 file:rounded-lg file:border-0 file:bg-primary/10 file:text-primary file:font-medium file:cursor-pointer" />
                        <input value={selectedContentItem.oldImageCaption || ''} onChange={e => setSelectedContentItem({ ...selectedContentItem, oldImageCaption: e.target.value })} placeholder="옛날 사진 설명" className={inputClass} />
                        {selectedContentItem.oldImageUrl && <img src={selectedContentItem.oldImageUrl} alt="" className="w-full h-20 object-cover rounded-lg mt-1" />}
                        {selectedContentItem.oldImageUrl && <button type="button" onClick={() => setSelectedContentItem({ ...selectedContentItem, oldImageUrl: '', oldImageCaption: '' })} className="text-[10px] text-destructive hover:underline mt-1 cursor-pointer">옛날 사진 제거</button>}
                      </div>
                    )}
                    <div><label className="text-[10px] font-semibold text-foreground">참고 링크</label><input value={selectedContentItem.referenceUrl || ''} onChange={e => setSelectedContentItem({ ...selectedContentItem, referenceUrl: e.target.value })} className={inputClass} placeholder="https://..." /></div>
                    <div><label className="text-[10px] font-semibold text-foreground flex items-center gap-1"><Youtube size={10} className="text-destructive" /> 유튜브</label><input value={selectedContentItem.youtubeUrl || ''} onChange={e => setSelectedContentItem({ ...selectedContentItem, youtubeUrl: e.target.value })} className={inputClass} placeholder="https://..." /></div>
                    <div className="flex gap-2 pt-1">
                      <button onClick={handleSaveContent} disabled={busy || !selectedContentItem.name.trim()}
                        className="flex-1 flex items-center justify-center gap-1 px-3 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer hover:opacity-90 disabled:opacity-50">
                        <Save size={12} /> 저장
                      </button>
                      <button onClick={cancelEdit}
                        className="px-3 py-2 rounded-lg bg-muted text-muted-foreground text-xs font-bold cursor-pointer hover:bg-muted/80">취소</button>
                    </div>
                  </>
                )
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminMapEditor;
