import { useState, useEffect, useMemo, useCallback } from 'react';
import { Settings, X, Send, Trash2, Plus, Save, Edit3, ChevronDown, ChevronUp, Youtube, BarChart3, Search, Filter, Map, BarChart, AlertTriangle, CheckCircle, Eye } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import VisitorDashboard from './VisitorDashboard';
import { places as defaultPlaces, Place, PlaceCategory, categoryLabels } from '@/data/places';
import { stories, placenames, heritages, people, pastPresent, natureContent, MapContent, ContentCategory, contentCategoryLabels } from '@/data/content';
import { schools, School } from '@/data/schools';
import { getGyeongnamCities, saveGyeongnamEdit, loadGyeongnamEditsFromCloud, GyeongnamCity } from '@/data/gyeongnam';
import {
  SCHOOLS_UPDATED_EVENT, getMergedSchools, getMergedPlaces, getMergedContent,
  savePlaceEdit, saveCustomPlace, deletePlace,
  saveContentEdit, saveCustomContent, deleteCustomContent,
  saveSchoolEdit, loadSchoolPhones, getNotice, saveNotice, getSiteInfo, saveSiteInfo,
  getVisitorCount, loadAllDataFromCloud, isDefaultPlaceId, isDefaultContentId,
} from '@/data/dataManager';
import { parseExcelToPlaces, exportPlacesToExcel, parseExcelToContent, exportContentToExcel, deduplicatePlaces, deduplicateContent, parseExcelToGyeongnam, exportGyeongnamToExcel } from '@/data/excelSync';
import { uploadImageToStorage } from '@/lib/uploadImage';
import { setAdminPassword, clearAdminPassword, verifyAdminPassword, adminApi } from '@/lib/adminApi';
import { toast } from 'sonner';
import { parseCoords, trimText, isBlank, tooLong, safeUrl, isBundledImage, MAX_NAME_LEN, MAX_ADDRESS_LEN, MAX_TEXT_LEN } from '@/lib/adminValidation';

export interface SiteInfo {
  serviceName: string;
  version: string;
  devTool: string;
  mapApi: string;
  dataSource: string;
  siteNotice: string;
  devName: string;
  devTitle1: string;
  devTitle2: string;
  devTitle3: string;
  devEmail: string;
}

type AdminTab = 'notice' | 'requests' | 'places' | 'content' | 'schools' | 'gyeongnam' | 'quiz' | 'info' | 'stats' | 'reports';

interface PlaceRequest {
  id: string;
  name: string;
  address: string;
  category: string;
  phone: string | null;
  description: string | null;
  status: string;
  created_at: string;
}

interface ErrorReport {
  id: string;
  place_id: string;
  place_name: string;
  message: string;
  category: string | null;
  is_read: boolean;
  created_at: string;
}

import AdminMapEditor from './AdminMapEditor';
import QuizAdminTab from './QuizAdminTab';

interface EditablePlace {
  id: string;
  name: string;
  description: string;
  address: string;
  lat: number;
  lng: number;
  category: PlaceCategory;
  imageUrl?: string;
  origin?: string;
  referenceUrl?: string;
  youtubeUrl?: string;
}

interface EditableContent {
  id: string;
  name: string;
  description: string;
  lat: number;
  lng: number;
  contentType: ContentCategory;
  icon: string;
  imageUrl?: string;
  oldImageUrl?: string;
  oldImageCaption?: string;
  source?: string;
  referenceUrl?: string;
  youtubeUrl?: string;
}

interface EditableSchool {
  name: string;
  address: string;
  lat: number;
  lng: number;
  phone?: string;
  district: string;
  website?: string;
}

interface AdminPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

const AdminPanel = ({ isOpen, onClose }: AdminPanelProps) => {
  const [isAdmin, setIsAdmin] = useState(false);
  const [password, setPassword] = useState('');
  const [notice, setNotice] = useState('');
  const [currentNotice, setCurrentNotice] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<AdminTab>('notice');
  const [editingPlace, setEditingPlace] = useState<EditablePlace | null>(null);
  const [editingContent, setEditingContent] = useState<EditableContent | null>(null);
  const [editingSchool, setEditingSchool] = useState<EditableSchool | null>(null);
  const [editingSchoolIdx, setEditingSchoolIdx] = useState<number | null>(null);
  const [editingCity, setEditingCity] = useState<GyeongnamCity | null>(null);
  // placeEdits/contentEdits/customPlaces/customContent are now managed in dataManager cache
  const [searchTerm, setSearchTerm] = useState('');
  const [placeCategoryFilter, setPlaceCategoryFilter] = useState<PlaceCategory | 'all'>('all');
  const [contentTypeFilter, setContentTypeFilter] = useState<ContentCategory | 'all'>('all');
  const [siteInfo, setSiteInfo] = useState<SiteInfo>(getSiteInfo() as SiteInfo);
  const [editingSiteInfo, setEditingSiteInfo] = useState(false);
  const [excelUploading, setExcelUploading] = useState(false);
  const [excelUploadResult, setExcelUploadResult] = useState<string | null>(null);
  const [excelTab, setExcelTab] = useState<'places' | 'content' | 'gyeongnam'>('places');
  // schoolEdits now managed in dataManager cache
  const visitorCount = getVisitorCount();
  // Force re-render trigger
  const [renderKey, forceUpdate] = useState(0);
  const [showMapEditor, setShowMapEditor] = useState(false);
  const [reports, setReports] = useState<ErrorReport[]>([]);
  const [selectedReport, setSelectedReport] = useState<ErrorReport | null>(null);
  const [requests, setRequests] = useState<PlaceRequest[]>([]);
  // 신청 → 장소 폼 prefill 시 원본 신청 ID를 기억한다. 실제 저장 성공 시에만 reviewed 처리한다.
  const [importedRequestId, setImportedRequestId] = useState<string | null>(null);
  // 저장/삭제 요청이 진행 중인 동안 같은 동작이 중복 실행되지 않도록 막는다.
  const [busy, setBusy] = useState(false);

  const unreadCount = reports.filter(r => !r.is_read).length;
  const pendingRequestCount = requests.filter(r => r.status === 'pending').length;

  const loadRequests = useCallback(async () => {
    try {
      const res: any = await adminApi.select('place_requests', { order: { column: 'created_at', ascending: false } });
      if (res?.data) setRequests(res.data as PlaceRequest[]);
    } catch (e) {
      console.error('Failed to load place requests', e);
    }
  }, []);

  const deleteRequest = async (req: PlaceRequest) => {
    if (busy) return;
    if (!confirm(`'${req.name}' 장소 신청을 삭제할까요?`)) return;
    setBusy(true);
    try {
      await adminApi.delete('place_requests', { match: { id: req.id } });
      setRequests(prev => prev.filter(r => r.id !== req.id));
      toast.success('신청을 삭제했어요.');
    } catch (e) {
      toast.error('삭제하지 못했어요. 잠시 후 다시 시도해 주세요.');
    } finally {
      setBusy(false);
    }
  };

  // ID 기준으로 단 한 건만 처리 완료로 변경한다. (busy 는 호출부에서 관리)
  const markRequestReviewed = async (requestId: string) => {
    try {
      await adminApi.update('place_requests', { status: 'reviewed' }, { match: { id: requestId } });
      setRequests(prev => prev.map(r => (r.id === requestId ? { ...r, status: 'reviewed' } : r)));
      return true;
    } catch (e) {
      console.error(e);
      return false;
    }
  };

  const importRequestToPlace = (req: PlaceRequest) => {
    const category = (Object.keys(categoryLabels) as PlaceCategory[]).includes(req.category as PlaceCategory)
      ? (req.category as PlaceCategory)
      : 'tourism';
    setEditingPlace({
      id: `custom-p-${Date.now()}`,
      name: req.name,
      description: [req.description, req.phone ? `전화: ${req.phone}` : ''].filter(Boolean).join('\n'),
      address: req.address,
      lat: 34.88,
      lng: 128.62,
      category,
    });
    setImportedRequestId(req.id);
    setActiveTab('places');
    toast.info('좌표와 내용을 확인한 뒤 저장해 주세요. 저장해야 신청이 처리 완료돼요.');
  };

  const loadReports = useCallback(async () => {
    try {
      const res: any = await adminApi.select('error_reports', { order: { column: 'created_at', ascending: false } });
      if (res?.data) setReports(res.data as ErrorReport[]);
    } catch (e) {
      console.error('Failed to load reports', e);
    }
  }, []);

  const markAsRead = async (id: string) => {
    try {
      await adminApi.update('error_reports', { is_read: true }, { match: { id } });
      setReports(prev => prev.map(r => r.id === id ? { ...r, is_read: true } : r));
      if (selectedReport?.id === id) setSelectedReport(prev => prev ? { ...prev, is_read: true } : null);
    } catch (e) {
      console.error(e);
      toast.error('처리하지 못했어요. 다시 시도해주세요.');
    }
  };

  const markAllRead = async () => {
    try {
      await adminApi.update('error_reports', { is_read: true }, { match: { is_read: false } });
      setReports(prev => prev.map(r => ({ ...r, is_read: true })));
    } catch (e) {
      console.error(e);
      toast.error('처리하지 못했어요. 다시 시도해주세요.');
    }
  };

  const deleteReport = async (report: ErrorReport) => {
    if (busy) return;
    if (!confirm(`'${report.place_name}' 제보를 삭제할까요?\n삭제한 데이터는 되돌릴 수 없습니다.`)) return;
    setBusy(true);
    try {
      await adminApi.delete('error_reports', { match: { id: report.id } });
      setReports(prev => prev.filter(r => r.id !== report.id));
      setSelectedReport(null);
      toast.success('삭제했습니다.');
    } catch (e) {
      console.error(e);
      toast.error('삭제하지 못했어요. 다시 시도해주세요.');
    } finally {
      setBusy(false);
    }
  };

  const deleteAllReports = async () => {
    if (busy) return;
    if (!confirm(`오류 제보 ${reports.length}건을 모두 삭제할까요?\n삭제한 데이터는 되돌릴 수 없습니다.`)) return;
    setBusy(true);
    try {
      // id 는 UUID 라 빈 문자열과 비교할 수 없다. 항상 값이 있는 글자 열(place_id)로 전체를 지정한다.
      await adminApi.delete('error_reports', { matchNeq: { place_id: '' } });
      setReports([]);
      setSelectedReport(null);
      toast.success('모두 삭제했습니다.');
    } catch (e) {
      console.error(e);
      toast.error('삭제하지 못했어요. 다시 시도해주세요.');
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    setCurrentNotice(getNotice());
    setSiteInfo(getSiteInfo() as SiteInfo);
    // 관리자 창이 어떤 방법으로 닫히든 비밀번호를 지운다.
    return clearAdminPassword;
  }, []);

  const handleLogout = () => {
    clearAdminPassword();
    setIsAdmin(false);
    setPassword('');
    onClose();
  };

  const handleLogin = async () => {
    const result = await verifyAdminPassword(password);
    if (result === 'ok') {
      setAdminPassword(password);
      setPassword('');
      setIsAdmin(true); setError('');
      loadReports();
      loadAllDataFromCloud().then(async () => {
        await loadSchoolPhones().catch((e) => console.error('Failed to load school phones:', e));
        loadGyeongnamEditsFromCloud();
        forceUpdate(n => n + 1);
        const nx = getNotice();
        setCurrentNotice(nx);
        setNotice(nx ?? '');
        setSiteInfo(getSiteInfo() as SiteInfo);
      });
    } else {
      setError({
        wrong: '비밀번호가 올바르지 않습니다.',
        locked: '여러 번 틀려서 잠시 막혔어요. 10분 뒤에 다시 시도해 주세요.',
        failed: '확인하지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.',
      }[result]);
    }
  };

  const handleSaveNotice = async () => {
    if (busy) return;
    const trimmed = notice.trim();
    if (tooLong(trimmed, MAX_TEXT_LEN)) { toast.error('공지가 너무 깁니다.'); return; }
    setBusy(true);
    try {
      if (trimmed) {
        await saveNotice(trimmed);
        setCurrentNotice(trimmed);
        toast.success('공지를 저장했습니다.');
      } else {
        // 빈 값으로 저장 = 공지 삭제 (메인화면 팝업 뜨지 않음)
        await saveNotice(null);
        setCurrentNotice(null);
        toast.success('공지를 삭제했습니다.');
      }
    } catch (e) {
      console.error(e);
      toast.error('저장하지 못했어요. 다시 시도해주세요.');
    } finally { setBusy(false); }
  };

  const handleDeleteNotice = async () => {
    if (busy) return;
    if (!confirm('현재 공지를 삭제할까요?\n삭제한 데이터는 되돌릴 수 없습니다.')) return;
    setBusy(true);
    try {
      await saveNotice(null);
      setCurrentNotice(null);
      setNotice('');
      toast.success('공지를 삭제했습니다.');
    } catch (e) {
      console.error(e);
      toast.error('삭제하지 못했어요. 다시 시도해주세요.');
    } finally { setBusy(false); }
  };

  /** 이름·좌표·URL 공통 검증. 문제가 있으면 toast 후 null 반환. */
  const validateBase = (name: string, lat: unknown, lng: unknown, urls: (string | undefined)[]) => {
    const trimmedName = trimText(name);
    if (isBlank(trimmedName)) { toast.error('이름을 입력해주세요.'); return null; }
    if (tooLong(trimmedName, MAX_NAME_LEN)) { toast.error(`이름은 ${MAX_NAME_LEN}자 이내로 입력해주세요.`); return null; }
    const coords = parseCoords(lat, lng);
    if (!coords.ok) { toast.error(coords.error!); return null; }
    for (const u of urls) {
      if (u && u.trim() && !safeUrl(u) && !isBundledImage(u)) { toast.error('링크는 http:// 또는 https:// 로 시작해야 합니다.'); return null; }
    }
    return { name: trimmedName, lat: coords.lat, lng: coords.lng };
  };

  const handleSavePlace = async () => {
    if (!editingPlace || busy) return;
    const base = validateBase(editingPlace.name, editingPlace.lat, editingPlace.lng,
      [editingPlace.referenceUrl, editingPlace.youtubeUrl, editingPlace.imageUrl]);
    if (!base) return;
    const address = trimText(editingPlace.address);
    if (tooLong(address, MAX_ADDRESS_LEN)) { toast.error('주소가 너무 깁니다.'); return; }
    const parsed = { ...editingPlace, ...base, address };
    setBusy(true);
    try {
      const isDefault = defaultPlaces.some(p => p.id === parsed.id);
      if (isDefault) await savePlaceEdit(parsed.id, parsed as any);
      else await saveCustomPlace(parsed as any);
      // 장소 저장이 성공한 뒤에만 원본 신청을 처리 완료로 변경한다.
      if (importedRequestId) {
        const ok = await markRequestReviewed(importedRequestId);
        if (!ok) {
          toast.warning('장소는 저장했지만 신청 상태 변경에 실패했어요. 신청 목록에서 직접 삭제/반려해 주세요.');
        }
        setImportedRequestId(null);
      }
      setEditingPlace(null);
      forceUpdate(n => n + 1);
      toast.success('저장했습니다.');
    } catch (e) {
      console.error(e);
      toast.error('저장하지 못했어요. 다시 시도해주세요.');
    } finally { setBusy(false); }
  };

  const handleSaveContent = async () => {
    if (!editingContent || busy) return;
    const base = validateBase(editingContent.name, editingContent.lat, editingContent.lng,
      [editingContent.referenceUrl, editingContent.youtubeUrl, editingContent.imageUrl, editingContent.oldImageUrl]);
    if (!base) return;
    const parsed = { ...editingContent, ...base };
    setBusy(true);
    try {
      const allDefault = [...stories, ...placenames, ...heritages, ...people, ...pastPresent, ...natureContent];
      const isDefault = allDefault.some(c => c.id === parsed.id);
      if (isDefault) await saveContentEdit(parsed.id, parsed as any);
      else await saveCustomContent(parsed as any);
      setEditingContent(null);
      forceUpdate(n => n + 1);
      toast.success('저장했습니다.');
    } catch (e) {
      console.error(e);
      toast.error('저장하지 못했어요. 다시 시도해주세요.');
    } finally { setBusy(false); }
  };

  const handleSaveSchool = async () => {
    if (!editingSchool || editingSchoolIdx === null || busy) return;
    const base = validateBase(editingSchool.name, editingSchool.lat, editingSchool.lng, [editingSchool.website]);
    if (!base) return;
    const parsed = { ...editingSchool, ...base, address: trimText(editingSchool.address), district: trimText(editingSchool.district) };
    setBusy(true);
    try {
      await saveSchoolEdit(editingSchoolIdx, parsed);
      setEditingSchool(null);
      setEditingSchoolIdx(null);
      forceUpdate(n => n + 1);
      toast.success('저장했습니다.');
    } catch (e) {
      console.error(e);
      toast.error('저장하지 못했어요. 다시 시도해주세요.');
    } finally { setBusy(false); }
  };

  const handleSaveCity = async () => {
    if (!editingCity || busy) return;
    const base = validateBase(editingCity.name, editingCity.lat, editingCity.lng,
      [editingCity.officialSite, editingCity.logoUrl, editingCity.mascotImageUrl]);
    if (!base) return;
    const { boundary, ...editWithoutBoundary } = editingCity;
    const toSave = { ...editWithoutBoundary, lat: base.lat, lng: base.lng };
    setBusy(true);
    try {
      await saveGyeongnamEdit(editingCity.id, toSave);
      setEditingCity(null);
      toast.success('저장했습니다.');
    } catch (e) {
      console.error(e);
      toast.error('저장하지 못했어요. 다시 시도해주세요.');
    } finally { setBusy(false); }
  };

  const handleDeletePlace = async (id: string) => {
    if (busy) return;
    setBusy(true);
    try {
      await deletePlace(id);
      forceUpdate(n => n + 1);
      toast.success('삭제했습니다.');
    } catch (e) {
      console.error(e);
      toast.error('삭제하지 못했어요. 다시 시도해주세요.');
    } finally { setBusy(false); }
  };

  const handleDeleteContent = async (id: string) => {
    if (busy) return;
    setBusy(true);
    try {
      await deleteCustomContent(id);
      forceUpdate(n => n + 1);
      toast.success('삭제했습니다.');
    } catch (e) {
      console.error(e);
      toast.error('삭제하지 못했어요. 다시 시도해주세요.');
    } finally { setBusy(false); }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'place' | 'content') => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await uploadImageToStorage(file, type === 'place' ? 'places' : 'content');
      // 올리는 동안 입력한 내용이 사라지지 않도록 최신 상태에 이미지 주소만 더한다.
      if (type === 'place') {
        setEditingPlace(p => (p ? { ...p, imageUrl: url } : p));
      } else {
        setEditingContent(c => (c ? { ...c, imageUrl: url } : c));
      }
    } catch (err) {
      console.error(err);
      toast.error('이미지를 올리지 못했어요. 다시 시도해주세요.');
    } finally {
      e.target.value = '';
    }
  };

  const handleOldImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingContent) return;
    try {
      const url = await uploadImageToStorage(file, 'content-old');
      setEditingContent(c => (c ? { ...c, oldImageUrl: url } : c));
    } catch (err) {
      console.error(err);
      toast.error('이미지를 올리지 못했어요. 다시 시도해주세요.');
    } finally {
      e.target.value = '';
    }
  };

  const handleCityImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, field: 'mascotImageUrl' | 'logoUrl') => {
    const file = e.target.files?.[0];
    if (!file || !editingCity) return;
    try {
      const url = await uploadImageToStorage(file, field === 'logoUrl' ? 'city-logos' : 'city-mascots');
      setEditingCity(c => (c ? { ...c, [field]: url } : c));
    } catch (err) {
      console.error(err);
      toast.error('이미지를 올리지 못했어요. 다시 시도해주세요.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveSiteInfo = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await saveSiteInfo(siteInfo);
      setEditingSiteInfo(false);
      toast.success('저장했습니다.');
    } catch (e) {
      console.error(e);
      toast.error('저장하지 못했어요. 다시 시도해주세요.');
    } finally { setBusy(false); }
  };

  // Filtered places - use merged data so edits are visible
  const allPlaces = useMemo(() => getMergedPlaces(), [renderKey]);
  const filteredPlaces = useMemo(() => {
    let result = allPlaces;
    if (placeCategoryFilter !== 'all') {
      result = result.filter(p => p.category === placeCategoryFilter);
    }
    if (searchTerm) {
      result = result.filter(p => p.name.includes(searchTerm) || p.address?.includes(searchTerm));
    }
    return result;
  }, [allPlaces, placeCategoryFilter, searchTerm]);

  // Filtered content - use merged data so edits are visible
  const allContentItems = useMemo(() => getMergedContent(), [renderKey]);
  const filteredContent = useMemo(() => {
    let result = allContentItems;
    if (contentTypeFilter !== 'all') {
      result = result.filter(c => c.contentType === contentTypeFilter);
    }
    if (searchTerm) {
      result = result.filter(c => c.name.includes(searchTerm) || c.description.includes(searchTerm));
    }
    return result;
  }, [allContentItems, contentTypeFilter, searchTerm]);

  // Filtered schools
  const mergedSchools = useMemo(() => getMergedSchools(), [renderKey]);
  const schoolRows = useMemo(() => mergedSchools.map((school, index) => ({ school, index })), [mergedSchools]);
  const filteredSchools = useMemo(() => {
    if (!searchTerm) return schoolRows;
    return schoolRows.filter(({ school }) => school.name.includes(searchTerm) || school.district.includes(searchTerm) || school.address.includes(searchTerm));
  }, [schoolRows, searchTerm]);

  // Filtered cities
  const gyeongnamCitiesList = getGyeongnamCities();
  const filteredCities = useMemo(() => {
    if (!searchTerm) return gyeongnamCitiesList;
    return gyeongnamCitiesList.filter(c => c.name.includes(searchTerm) || c.mascot.includes(searchTerm));
  }, [gyeongnamCitiesList, searchTerm]);

  if (!isOpen) return null;

  if (!isAdmin) {
    return (
      <div className="admin-scale fixed inset-0 z-[200] flex items-center justify-center bg-black/50">
        <div className="bg-card rounded-2xl p-6 max-w-sm mx-4 shadow-2xl w-full" onClick={e => e.stopPropagation()}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-foreground">🔐 관리자 로그인</h3>
            <button onClick={() => { onClose(); setError(''); setPassword(''); }} aria-label="관리자 로그인 닫기" className="text-muted-foreground hover:text-foreground cursor-pointer"><X size={20} /></button>
          </div>
          <div className="space-y-3">
            <input type="password" value={password} onChange={e => { setPassword(e.target.value); setError(''); }} autoComplete="off" aria-label="관리자 비밀번호" onKeyDown={e => e.key === 'Enter' && handleLogin()} placeholder="비밀번호 입력"
              className="w-full px-4 py-2.5 rounded-lg border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
            {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
            <button onClick={handleLogin} className="w-full px-4 py-2.5 rounded-lg bg-primary text-primary-foreground font-medium text-sm hover:opacity-90 transition-opacity cursor-pointer">로그인</button>
          </div>
        </div>
      </div>
    );
  }

  const inputClass = "w-full mt-1 px-3 py-2 rounded-lg border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary";

  const tabConfig: { key: AdminTab; label: string; badge?: number }[] = [
    { key: 'notice', label: '📢 공지' },
    { key: 'reports', label: '⚠️ 제보', badge: unreadCount },
    { key: 'requests', label: '🙋 장소 신청', badge: pendingRequestCount },
    { key: 'places', label: '📍 장소' },
    { key: 'content', label: '📖 콘텐츠' },
    { key: 'schools', label: '🏫 학교' },
    { key: 'gyeongnam', label: '🗺️ 경남' },
    { key: 'quiz', label: '🎯 퀴즈' },
    { key: 'info', label: 'ℹ️ 정보' },
    { key: 'stats', label: '📊 통계' },
  ];

  return (
    <>
    {showMapEditor && <AdminMapEditor onClose={() => { setShowMapEditor(false); forceUpdate(n => n + 1); }} />}
    {!showMapEditor && <div className="admin-scale fixed inset-0 z-[200] flex items-center justify-center bg-black/50">
      <div className="bg-card rounded-2xl p-4 md:p-5 max-w-3xl mx-2 md:mx-4 shadow-2xl w-full max-h-[90vh] overflow-auto" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-base md:text-lg font-bold text-foreground">⚙️ 관리자 패널</h3>
          <button onClick={handleLogout} className="flex items-center gap-1 rounded-lg bg-muted px-3 py-1.5 text-sm font-bold text-foreground hover:bg-muted/80 cursor-pointer"><X size={16} />로그아웃하고 닫기</button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-3 overflow-x-auto no-scrollbar">
          {tabConfig.map(tab => (
            <button key={tab.key} onClick={() => { setActiveTab(tab.key); setSearchTerm(''); setEditingSiteInfo(false); setPlaceCategoryFilter('all'); setContentTypeFilter('all'); if (tab.key === 'reports') loadReports(); if (tab.key === 'requests') loadRequests(); }}
              className={`relative px-2.5 py-1.5 rounded-full text-[11px] font-bold cursor-pointer whitespace-nowrap ${activeTab === tab.key ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
              {tab.label}
              {tab.badge != null && tab.badge > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 flex items-center justify-center rounded-full bg-destructive text-destructive-foreground text-[9px] font-bold">{tab.badge}</span>
              )}
            </button>
          ))}
          <button onClick={() => setShowMapEditor(true)}
            className="px-2.5 py-1.5 rounded-full text-[11px] font-bold cursor-pointer whitespace-nowrap bg-accent text-accent-foreground hover:bg-accent/80 flex items-center gap-1">
            <Map size={11} /> 지도
          </button>
        </div>

        {/* Notice Tab */}
        {activeTab === 'notice' && (
          <div className="space-y-3">
            {currentNotice && (
              <div className="p-3 rounded-lg bg-accent/20 border border-accent/30">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-foreground mb-1">📢 현재 공지</p>
                    <p className="text-xs text-muted-foreground">{currentNotice}</p>
                  </div>
                  <button onClick={handleDeleteNotice} disabled={busy} aria-label="현재 공지 삭제" className="text-destructive hover:text-destructive/80 cursor-pointer flex-shrink-0"><Trash2 size={14} /></button>
                </div>
              </div>
            )}
            <div>
              <textarea value={notice} onChange={e => setNotice(e.target.value)} placeholder="공지사항을 입력하세요... (비워두고 저장하면 공지가 삭제됩니다)"
                className="w-full px-3 py-2 rounded-lg border bg-background text-foreground text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary" rows={3} />
              <div className="mt-2 flex gap-2">
                <button onClick={handleSaveNotice} disabled={busy}
                  className="flex-1 flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-primary-foreground font-medium text-sm hover:opacity-90 cursor-pointer">
                  <Send size={14} /> 저장
                </button>
                {(currentNotice || notice) && (
                  <button onClick={handleDeleteNotice} disabled={busy}
                    className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-destructive text-destructive-foreground font-medium text-sm hover:opacity-90 cursor-pointer">
                    <Trash2 size={14} /> 삭제
                  </button>
                )}
              </div>
              <p className="mt-2 text-[11px] text-muted-foreground">공지 내용을 모두 지운 뒤 <b>저장</b>을 누르면 메인화면 팝업이 뜨지 않습니다.</p>
            </div>
          </div>
        )}

        {/* Places Tab */}
        {activeTab === 'places' && !editingPlace && (
          <div className="space-y-2">
            <div className="flex gap-1.5">
              <div className="flex-1 relative">
                <Search size={14} className="absolute left-2.5 top-2.5 text-muted-foreground" />
                <input value={searchTerm} onChange={e => setSearchTerm(e.target.value)} placeholder="장소 검색..."
                  className="w-full pl-8 pr-3 py-2 rounded-lg border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
              </div>
            </div>
            {/* Category filter chips */}
            <div className="flex gap-1 overflow-x-auto no-scrollbar pb-1">
              <button onClick={() => setPlaceCategoryFilter('all')}
                className={`px-2 py-1 rounded-full text-[10px] font-bold whitespace-nowrap cursor-pointer ${placeCategoryFilter === 'all' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
                전체 ({allPlaces.length})
              </button>
              {(Object.keys(categoryLabels) as PlaceCategory[]).map(cat => {
                const count = allPlaces.filter(p => p.category === cat).length;
                return (
                  <button key={cat} onClick={() => setPlaceCategoryFilter(cat)}
                    className={`px-2 py-1 rounded-full text-[10px] font-bold whitespace-nowrap cursor-pointer ${placeCategoryFilter === cat ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
                    {categoryLabels[cat].split(' ')[0]} {count}
                  </button>
                );
              })}
            </div>
            <button onClick={() => setEditingPlace({ id: `custom-p-${Date.now()}`, name: '', description: '', address: '', lat: 34.88, lng: 128.62, category: 'tourism' })}
              className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border-2 border-dashed border-primary/30 text-primary text-xs font-medium cursor-pointer hover:bg-primary/5">
              <Plus size={14} /> 새 장소 추가
            </button>
            <div className="max-h-[45vh] overflow-auto space-y-1">
              <p className="text-[10px] text-muted-foreground px-1">{filteredPlaces.length}개 항목</p>
              {filteredPlaces.map(p => (
                <div key={p.id} className="p-2 rounded-lg border bg-muted/10 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-foreground truncate">{p.name}</p>
                    <p className="text-[10px] text-muted-foreground truncate">{categoryLabels[p.category]?.split(' ')[0]} · {p.address}</p>
                  </div>
                  <div className="flex gap-1 flex-shrink-0">
                    <button onClick={() => setEditingPlace({ id: p.id, name: p.name, description: p.description, address: p.address, lat: p.lat, lng: p.lng, category: p.category, imageUrl: p.imageUrl, origin: p.origin, referenceUrl: p.referenceUrl, youtubeUrl: p.youtubeUrl })}
                      className="p-1.5 rounded bg-muted cursor-pointer"><Edit3 size={12} /></button>
                    <button onClick={() => { if (!busy && confirm(`'${p.name}' 장소를 삭제할까요?\n삭제한 데이터는 되돌릴 수 없습니다.`)) { handleDeletePlace(p.id); } }}
                      className="p-1.5 rounded bg-destructive/10 text-destructive cursor-pointer hover:bg-destructive/20"><Trash2 size={12} /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Place Editor */}
        {activeTab === 'places' && editingPlace && (
          <div className="space-y-2.5">
            <button onClick={() => { setEditingPlace(null); setImportedRequestId(null); }} className="text-xs text-primary cursor-pointer">← 목록으로</button>
            <div>
              <label className="text-[10px] font-semibold text-foreground">이름</label>
              <input value={editingPlace.name} onChange={e => setEditingPlace({ ...editingPlace, name: e.target.value })} className={inputClass} />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-foreground">설명</label>
              <textarea value={editingPlace.description} onChange={e => setEditingPlace({ ...editingPlace, description: e.target.value })} className={`${inputClass} resize-none`} rows={2} />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-foreground">카테고리</label>
              <select value={editingPlace.category} onChange={e => setEditingPlace({ ...editingPlace, category: e.target.value as PlaceCategory })} className={inputClass}>
                {(Object.entries(categoryLabels) as [PlaceCategory, string][]).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[10px] font-semibold text-foreground">주소</label>
              <input value={editingPlace.address} onChange={e => setEditingPlace({ ...editingPlace, address: e.target.value })} className={inputClass} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] font-semibold text-foreground">위도</label>
                <input type="text" inputMode="decimal" value={editingPlace.lat} onChange={e => setEditingPlace({ ...editingPlace, lat: e.target.value as any })} className={inputClass} />
              </div>
              <div>
                <label className="text-[10px] font-semibold text-foreground">경도</label>
                <input type="text" inputMode="decimal" value={editingPlace.lng} onChange={e => setEditingPlace({ ...editingPlace, lng: e.target.value as any })} className={inputClass} />
              </div>
            </div>
            <div>
              <label className="text-[10px] font-semibold text-foreground">유래</label>
              <textarea value={editingPlace.origin || ''} onChange={e => setEditingPlace({ ...editingPlace, origin: e.target.value })} className={`${inputClass} resize-none`} rows={2} />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-foreground">참고 링크</label>
              <input value={editingPlace.referenceUrl || ''} onChange={e => setEditingPlace({ ...editingPlace, referenceUrl: e.target.value })} className={inputClass} placeholder="https://..." />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-foreground flex items-center gap-1"><Youtube size={12} className="text-red-500" /> 유튜브</label>
              <input value={editingPlace.youtubeUrl || ''} onChange={e => setEditingPlace({ ...editingPlace, youtubeUrl: e.target.value })} className={inputClass} placeholder="https://..." />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-foreground">사진</label>
              <input
                type="url"
                value={editingPlace.imageUrl?.startsWith('data:') ? '' : (editingPlace.imageUrl || '')}
                onChange={e => setEditingPlace({ ...editingPlace, imageUrl: e.target.value })}
                placeholder="이미지 웹 링크 (https://...)"
                className={inputClass}
              />
              <input type="file" accept="image/*" onChange={e => handleImageUpload(e, 'place')}
                className="w-full mt-1 text-xs file:mr-2 file:py-1 file:px-2 file:rounded-lg file:border-0 file:bg-primary/10 file:text-primary file:font-medium file:cursor-pointer" />
              {editingPlace.imageUrl && <img src={editingPlace.imageUrl} alt="" className="w-full h-20 object-cover rounded-lg mt-1" />}
              {editingPlace.imageUrl && (
                <button type="button" onClick={() => setEditingPlace({ ...editingPlace, imageUrl: '' })} className="text-[10px] text-destructive hover:underline mt-1 cursor-pointer">사진 제거</button>
              )}
            </div>
            <button onClick={handleSavePlace} disabled={busy || !editingPlace.name.trim()}
              className="w-full flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-primary-foreground font-medium text-sm hover:opacity-90 cursor-pointer disabled:opacity-50">
              <Save size={14} /> 저장
            </button>
          </div>
        )}

        {/* Content Tab */}
        {activeTab === 'content' && !editingContent && (
          <div className="space-y-2">
            <div className="flex gap-1.5">
              <div className="flex-1 relative">
                <Search size={14} className="absolute left-2.5 top-2.5 text-muted-foreground" />
                <input value={searchTerm} onChange={e => setSearchTerm(e.target.value)} placeholder="콘텐츠 검색..."
                  className="w-full pl-8 pr-3 py-2 rounded-lg border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
              </div>
            </div>
            <div className="flex gap-1 overflow-x-auto no-scrollbar pb-1">
              <button onClick={() => setContentTypeFilter('all')}
                className={`px-2 py-1 rounded-full text-[10px] font-bold whitespace-nowrap cursor-pointer ${contentTypeFilter === 'all' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
                전체 ({allContentItems.length})
              </button>
              {(Object.keys(contentCategoryLabels) as ContentCategory[]).map(cat => {
                const count = allContentItems.filter(c => c.contentType === cat).length;
                const label = contentCategoryLabels[cat] || cat;
                return (
                  <button key={cat} onClick={() => setContentTypeFilter(cat)}
                    className={`px-2 py-1 rounded-full text-[10px] font-bold whitespace-nowrap cursor-pointer ${contentTypeFilter === cat ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
                    {label} {count}
                  </button>
                );
              })}
            </div>
            <button onClick={() => setEditingContent({ id: `custom-c-${Date.now()}`, name: '', description: '', lat: 34.88, lng: 128.62, contentType: 'story', icon: '📖' })}
              className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border-2 border-dashed border-primary/30 text-primary text-xs font-medium cursor-pointer hover:bg-primary/5">
              <Plus size={14} /> 새 콘텐츠 추가
            </button>
            <div className="max-h-[45vh] overflow-auto space-y-1">
              <p className="text-[10px] text-muted-foreground px-1">{filteredContent.length}개 항목</p>
              {filteredContent.map(c => (
                <div key={c.id} className="p-2 rounded-lg border bg-muted/10 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-foreground truncate">{c.icon} {c.name}</p>
                    <p className="text-[10px] text-muted-foreground">{contentCategoryLabels[c.contentType] || c.contentType}</p>
                  </div>
                  <div className="flex gap-1 flex-shrink-0">
                    <button onClick={() => setEditingContent({ id: c.id, name: c.name, description: c.description, lat: c.lat, lng: c.lng, contentType: c.contentType, icon: c.icon, imageUrl: c.imageUrl, oldImageUrl: c.oldImageUrl, oldImageCaption: c.oldImageCaption, source: c.source, referenceUrl: c.referenceUrl, youtubeUrl: c.youtubeUrl })}
                      className="p-1.5 rounded bg-muted cursor-pointer"><Edit3 size={12} /></button>
                    <button onClick={() => { if (!busy && confirm(`'${c.name}' 콘텐츠를 삭제할까요?\n삭제한 데이터는 되돌릴 수 없습니다.`)) { handleDeleteContent(c.id); } }}
                      className="p-1.5 rounded bg-destructive/10 text-destructive cursor-pointer hover:bg-destructive/20"><Trash2 size={12} /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Content Editor */}
        {activeTab === 'content' && editingContent && (
          <div className="space-y-2.5">
            <button onClick={() => setEditingContent(null)} className="text-xs text-primary cursor-pointer">← 목록으로</button>
            <div>
              <label className="text-[10px] font-semibold text-foreground">이름</label>
              <input value={editingContent.name} onChange={e => setEditingContent({ ...editingContent, name: e.target.value })} className={inputClass} />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-foreground">설명</label>
              <textarea value={editingContent.description} onChange={e => setEditingContent({ ...editingContent, description: e.target.value })} className={`${inputClass} resize-none`} rows={2} />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-foreground">콘텐츠 유형</label>
              <select value={editingContent.contentType} onChange={e => setEditingContent({ ...editingContent, contentType: e.target.value as ContentCategory })} className={inputClass}>
                {(Object.entries(contentCategoryLabels) as [ContentCategory, string][]).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] font-semibold text-foreground">위도</label>
                <input type="text" inputMode="decimal" value={editingContent.lat} onChange={e => setEditingContent({ ...editingContent, lat: e.target.value as any })} className={inputClass} />
              </div>
              <div>
                <label className="text-[10px] font-semibold text-foreground">경도</label>
                <input type="text" inputMode="decimal" value={editingContent.lng} onChange={e => setEditingContent({ ...editingContent, lng: e.target.value as any })} className={inputClass} />
              </div>
            </div>
            <div>
              <label className="text-[10px] font-semibold text-foreground">아이콘</label>
              <input value={editingContent.icon} onChange={e => setEditingContent({ ...editingContent, icon: e.target.value })} className={inputClass} />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-foreground">출처</label>
              <input value={editingContent.source || ''} onChange={e => setEditingContent({ ...editingContent, source: e.target.value })} className={inputClass} />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-foreground">참고 링크</label>
              <input value={editingContent.referenceUrl || ''} onChange={e => setEditingContent({ ...editingContent, referenceUrl: e.target.value })} className={inputClass} placeholder="https://..." />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-foreground flex items-center gap-1"><Youtube size={12} className="text-red-500" /> 유튜브</label>
              <input value={editingContent.youtubeUrl || ''} onChange={e => setEditingContent({ ...editingContent, youtubeUrl: e.target.value })} className={inputClass} placeholder="https://..." />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-foreground">사진</label>
              <input
                type="url"
                value={editingContent.imageUrl?.startsWith('data:') ? '' : (editingContent.imageUrl || '')}
                onChange={e => setEditingContent({ ...editingContent, imageUrl: e.target.value })}
                placeholder="이미지 웹 링크 (https://...)"
                className={inputClass}
              />
              <input type="file" accept="image/*" onChange={e => handleImageUpload(e, 'content')}
                className="w-full mt-1 text-xs file:mr-2 file:py-1 file:px-2 file:rounded-lg file:border-0 file:bg-primary/10 file:text-primary file:font-medium file:cursor-pointer" />
              {editingContent.imageUrl && <img src={editingContent.imageUrl} alt="" className="w-full h-20 object-cover rounded-lg mt-1" />}
              {editingContent.imageUrl && (
                <button type="button" onClick={() => setEditingContent({ ...editingContent, imageUrl: '' })} className="text-[10px] text-destructive hover:underline mt-1 cursor-pointer">사진 제거</button>
              )}
            </div>
            {editingContent.contentType === 'pastpresent' && (
              <div>
                <label className="text-[10px] font-semibold text-foreground">옛날 사진</label>
                <input type="url" value={editingContent.oldImageUrl?.startsWith('data:') ? '' : (editingContent.oldImageUrl || '')} onChange={e => setEditingContent({ ...editingContent, oldImageUrl: e.target.value })} placeholder="옛날 사진 웹 링크 (https://...)" className={inputClass} />
                <input type="file" accept="image/*" onChange={handleOldImageUpload} className="w-full mt-1 text-xs file:mr-2 file:py-1 file:px-2 file:rounded-lg file:border-0 file:bg-primary/10 file:text-primary file:font-medium file:cursor-pointer" />
                <input value={editingContent.oldImageCaption || ''} onChange={e => setEditingContent({ ...editingContent, oldImageCaption: e.target.value })} placeholder="옛날 사진 설명" className={inputClass} />
                {editingContent.oldImageUrl && <img src={editingContent.oldImageUrl} alt="" className="w-full h-20 object-cover rounded-lg mt-1" />}
                {editingContent.oldImageUrl && <button type="button" onClick={() => setEditingContent({ ...editingContent, oldImageUrl: '', oldImageCaption: '' })} className="text-[10px] text-destructive hover:underline mt-1 cursor-pointer">옛날 사진 제거</button>}
              </div>
            )}
            <button onClick={handleSaveContent} disabled={busy || !editingContent.name.trim()}
              className="w-full flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-primary-foreground font-medium text-sm hover:opacity-90 cursor-pointer disabled:opacity-50">
              <Save size={14} /> 저장
            </button>
          </div>
        )}

        {/* Schools Tab */}
        {activeTab === 'schools' && !editingSchool && (
          <div className="space-y-2">
            <div className="relative">
              <Search size={14} className="absolute left-2.5 top-2.5 text-muted-foreground" />
              <input value={searchTerm} onChange={e => setSearchTerm(e.target.value)} placeholder="학교 검색 (이름, 지역)..."
                className="w-full pl-8 pr-3 py-2 rounded-lg border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
            </div>
            <div className="max-h-[50vh] overflow-auto space-y-1">
              <p className="text-[10px] text-muted-foreground px-1">{filteredSchools.length}개 학교</p>
              {filteredSchools.map(({ school: display, index: origIdx }) => {
                const edited = display.name !== schools[origIdx]?.name || display.address !== schools[origIdx]?.address;
                return (
                  <div key={origIdx} className="p-2 rounded-lg border bg-muted/10 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-foreground truncate">
                        🏫 {display.name}
                        {edited && <span className="text-[9px] text-primary ml-1">(수정됨)</span>}
                      </p>
                      <p className="text-[10px] text-muted-foreground truncate">{display.district} · {display.lat.toFixed(4)}, {display.lng.toFixed(4)}</p>
                    </div>
                    <button onClick={() => { setEditingSchool({ ...display }); setEditingSchoolIdx(origIdx); }}
                      className="p-1.5 rounded bg-muted cursor-pointer flex-shrink-0"><Edit3 size={12} /></button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* School Editor */}
        {activeTab === 'schools' && editingSchool && (
          <div className="space-y-2.5">
            <button onClick={() => { setEditingSchool(null); setEditingSchoolIdx(null); }} className="text-xs text-primary cursor-pointer">← 목록으로</button>
            <div>
              <label className="text-[10px] font-semibold text-foreground">학교명</label>
              <input value={editingSchool.name} onChange={e => setEditingSchool({ ...editingSchool, name: e.target.value })} className={inputClass} />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-foreground">주소</label>
              <input value={editingSchool.address} onChange={e => setEditingSchool({ ...editingSchool, address: e.target.value })} className={inputClass} />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-foreground">행정구역 (동/면)</label>
              <input value={editingSchool.district} onChange={e => setEditingSchool({ ...editingSchool, district: e.target.value })} className={inputClass} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] font-semibold text-foreground">위도</label>
                <input type="text" inputMode="decimal" value={editingSchool.lat} onChange={e => setEditingSchool({ ...editingSchool, lat: e.target.value as any })} className={inputClass} />
              </div>
              <div>
                <label className="text-[10px] font-semibold text-foreground">경도</label>
                <input type="text" inputMode="decimal" value={editingSchool.lng} onChange={e => setEditingSchool({ ...editingSchool, lng: e.target.value as any })} className={inputClass} />
              </div>
            </div>
            <div>
              <label className="text-[10px] font-semibold text-foreground">전화번호</label>
              <input value={editingSchool.phone || ''} onChange={e => setEditingSchool({ ...editingSchool, phone: e.target.value })} className={inputClass} />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-foreground">웹사이트</label>
              <input value={editingSchool.website || ''} onChange={e => setEditingSchool({ ...editingSchool, website: e.target.value })} className={inputClass} placeholder="https://..." />
            </div>
            <button onClick={handleSaveSchool} disabled={busy}
              className="w-full flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-primary-foreground font-medium text-sm hover:opacity-90 cursor-pointer">
              <Save size={14} /> 저장
            </button>
          </div>
        )}

        {/* Gyeongnam Tab */}
        {activeTab === 'gyeongnam' && !editingCity && (
          <div className="space-y-2">
            <div className="relative">
              <Search size={14} className="absolute left-2.5 top-2.5 text-muted-foreground" />
              <input value={searchTerm} onChange={e => setSearchTerm(e.target.value)} placeholder="시·군 검색..."
                className="w-full pl-8 pr-3 py-2 rounded-lg border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
            </div>
            <div className="max-h-[50vh] overflow-auto space-y-1">
              <p className="text-[10px] text-muted-foreground px-1">{filteredCities.length}개 시·군</p>
              {filteredCities.map(c => (
                <div key={c.id} className="p-2 rounded-lg border bg-muted/10 flex items-center justify-between gap-2">
                  <div className="min-w-0 flex items-center gap-2">
                    {c.mascotImageUrl ? (
                      <img src={c.mascotImageUrl} alt={c.mascot} className="w-8 h-8 object-contain flex-shrink-0" />
                    ) : (
                      <span className="text-lg flex-shrink-0">{c.mascotEmoji}</span>
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-foreground truncate">{c.name}</p>
                      <p className="text-[10px] text-muted-foreground truncate">{c.mascot} · 인구 {c.population.toLocaleString()}</p>
                    </div>
                  </div>
                  <button onClick={() => setEditingCity({ ...c })}
                    className="p-1.5 rounded bg-muted cursor-pointer flex-shrink-0"><Edit3 size={12} /></button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Gyeongnam City Editor */}
        {activeTab === 'gyeongnam' && editingCity && (
          <div className="space-y-2.5">
            <button onClick={() => setEditingCity(null)} className="text-xs text-primary cursor-pointer">← 목록으로</button>
            <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/30">
              <span className="text-2xl">{editingCity.mascotEmoji}</span>
              <div>
                <p className="text-sm font-bold text-foreground">{editingCity.name} ({editingCity.nameHanja})</p>
              </div>
            </div>
            <div>
              <label className="text-[10px] font-semibold text-foreground">마스코트 이름</label>
              <input value={editingCity.mascot} onChange={e => setEditingCity({ ...editingCity, mascot: e.target.value })} className={inputClass} />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-foreground">마스코트 이모지</label>
              <input value={editingCity.mascotEmoji} onChange={e => setEditingCity({ ...editingCity, mascotEmoji: e.target.value })} className={inputClass} />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-foreground">마스코트 이미지 (URL 또는 파일 업로드)</label>
              <input value={editingCity.mascotImageUrl || ''} onChange={e => setEditingCity({ ...editingCity, mascotImageUrl: e.target.value })} className={inputClass} placeholder="https://... 또는 아래에서 파일 선택" />
              <div className="flex items-center gap-2 mt-1.5">
                <label className="px-2.5 py-1 rounded-md bg-primary/10 text-primary text-[11px] font-bold cursor-pointer hover:bg-primary/20">
                  📁 파일 업로드
                  <input type="file" accept="image/*" className="hidden" onChange={e => handleCityImageUpload(e, 'mascotImageUrl')} />
                </label>
                {editingCity.mascotImageUrl && (
                  <button type="button" onClick={() => setEditingCity({ ...editingCity, mascotImageUrl: '' })} className="text-[11px] text-destructive cursor-pointer">삭제</button>
                )}
                {editingCity.mascotImageUrl && <img src={editingCity.mascotImageUrl} alt="" className="w-12 h-12 object-contain rounded border" />}
              </div>
            </div>
            <div>
              <label className="text-[10px] font-semibold text-foreground">로고 이미지 (URL 또는 파일 업로드)</label>
              <input value={editingCity.logoUrl || ''} onChange={e => setEditingCity({ ...editingCity, logoUrl: e.target.value })} className={inputClass} placeholder="https://... 또는 아래에서 파일 선택" />
              <div className="flex items-center gap-2 mt-1.5">
                <label className="px-2.5 py-1 rounded-md bg-primary/10 text-primary text-[11px] font-bold cursor-pointer hover:bg-primary/20">
                  📁 파일 업로드
                  <input type="file" accept="image/*" className="hidden" onChange={e => handleCityImageUpload(e, 'logoUrl')} />
                </label>
                {editingCity.logoUrl && (
                  <button type="button" onClick={() => setEditingCity({ ...editingCity, logoUrl: '' })} className="text-[11px] text-destructive cursor-pointer">삭제</button>
                )}
                {editingCity.logoUrl && <img src={editingCity.logoUrl} alt="" className="w-12 h-12 object-contain rounded border" />}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] font-semibold text-foreground">인구</label>
                <input type="number" value={editingCity.population} onChange={e => setEditingCity({ ...editingCity, population: parseInt(e.target.value) || 0 })} className={inputClass} />
              </div>
              <div>
                <label className="text-[10px] font-semibold text-foreground">면적 (km²)</label>
                <input type="number" step="0.1" value={editingCity.area} onChange={e => setEditingCity({ ...editingCity, area: parseFloat(e.target.value) || 0 })} className={inputClass} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] font-semibold text-foreground">위도</label>
                <input type="text" inputMode="decimal" value={editingCity.lat} onChange={e => setEditingCity({ ...editingCity, lat: e.target.value as any })} className={inputClass} />
              </div>
              <div>
                <label className="text-[10px] font-semibold text-foreground">경도</label>
                <input type="text" inputMode="decimal" value={editingCity.lng} onChange={e => setEditingCity({ ...editingCity, lng: e.target.value as any })} className={inputClass} />
              </div>
            </div>
            <div>
              <label className="text-[10px] font-semibold text-foreground">지명 유래</label>
              <textarea value={editingCity.nameOrigin} onChange={e => setEditingCity({ ...editingCity, nameOrigin: e.target.value })} className={`${inputClass} resize-none`} rows={3} />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-foreground">공식 사이트</label>
              <input value={editingCity.officialSite} onChange={e => setEditingCity({ ...editingCity, officialSite: e.target.value })} className={inputClass} />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-foreground">대표 명소 (쉼표로 구분)</label>
              <input value={editingCity.highlights.join(', ')} onChange={e => setEditingCity({ ...editingCity, highlights: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })} className={inputClass} />
            </div>
            <button onClick={handleSaveCity} disabled={busy}
              className="w-full flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-primary-foreground font-medium text-sm hover:opacity-90 cursor-pointer">
              <Save size={14} /> 저장
            </button>
          </div>
        )}

        {/* Info Tab */}
        {activeTab === 'info' && !editingSiteInfo && (
          <div className="space-y-3 text-sm">
            {/* Excel 업로드/다운로드 */}
            <div className="p-3 rounded-lg bg-accent/30 border border-accent space-y-2">
              <h4 className="text-xs font-bold flex items-center gap-1">📊 Excel 데이터 관리</h4>
              <div className="flex gap-1">
                <button onClick={() => { setExcelTab('places'); setExcelUploadResult(null); }} className={`flex-1 px-2 py-1 rounded text-[10px] font-medium cursor-pointer ${excelTab === 'places' ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground'}`}>📍 장소</button>
                <button onClick={() => { setExcelTab('content'); setExcelUploadResult(null); }} className={`flex-1 px-2 py-1 rounded text-[10px] font-medium cursor-pointer ${excelTab === 'content' ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground'}`}>📖 콘텐츠</button>
                <button onClick={() => { setExcelTab('gyeongnam'); setExcelUploadResult(null); }} className={`flex-1 px-2 py-1 rounded text-[10px] font-medium cursor-pointer ${excelTab === 'gyeongnam' ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground'}`}>🗺️ 경남</button>
              </div>

              {excelTab === 'places' && (
                <div className="space-y-2">
                  <p className="text-[10px] text-muted-foreground">장소 데이터를 Excel로 관리합니다. 이름이 같은 장소는 자동으로 덮어쓰기됩니다.</p>
                  <button onClick={() => exportPlacesToExcel(getMergedPlaces())} className="w-full flex items-center justify-center gap-1 px-3 py-1.5 rounded-md bg-primary text-primary-foreground text-xs font-medium hover:opacity-90 cursor-pointer">
                    📥 장소 데이터 Excel 다운로드
                  </button>
                  <label className="w-full flex items-center justify-center gap-1 px-3 py-1.5 rounded-md bg-muted text-foreground text-xs font-medium hover:opacity-90 cursor-pointer">
                    📤 장소 Excel 업로드 (추가/덮어쓰기)
                    <input type="file" accept=".xlsx,.xls" className="hidden" disabled={excelUploading} onChange={async (e) => {
                      const file = e.target.files?.[0]; if (!file) return;
                      setExcelUploading(true); setExcelUploadResult(null);
                      try {
                        const { items: parsed, skipped } = parseExcelToPlaces(await file.arrayBuffer());
                        const skippedNote = skipped > 0 ? `, 제외 ${skipped}행(이름·좌표 확인)` : '';
                        if (parsed.length === 0) { setExcelUploadResult(`⚠️ 유효한 장소 데이터가 없습니다.${skipped > 0 ? ` (제외 ${skipped}행: 이름·좌표 확인)` : ''}`); }
                        else {
                          const { toSave, added, updated, unchanged } = deduplicatePlaces(parsed, getMergedPlaces());
                          let done = 0;
                          try {
                            for (const { item, changes } of toSave) {
                              // 기본 장소는 달라진 값만 수정으로 저장한다. (추가 장소로 저장하면 같은 장소가 두 번 생긴다)
                              if (isDefaultPlaceId(item.id)) await savePlaceEdit(item.id, changes ?? item);
                              else await saveCustomPlace(item);
                              done++;
                            }
                            setExcelUploadResult(`✅ 신규 ${added}개, 수정 ${updated}개, 변경 없음 ${unchanged}개${skippedNote}`);
                          } catch (err) {
                            console.error(err);
                            setExcelUploadResult(`❌ ${toSave.length}개 중 ${done}개까지만 저장했어요. '${toSave[done]?.item.name ?? ''}'에서 멈췄습니다. 다시 올리면 나머지를 이어서 저장합니다.`);
                          }
                          forceUpdate(n => n + 1);
                        }
                      } catch (err) { console.error(err); setExcelUploadResult('❌ 파일을 읽지 못했습니다. Excel 형식을 확인해 주세요.'); }
                      finally { setExcelUploading(false); e.target.value = ''; }
                    }} />
                  </label>
                  <details className="text-[10px]">
                    <summary className="cursor-pointer text-muted-foreground hover:text-foreground">📋 열 형식 안내</summary>
                    <div className="mt-1 p-2 rounded bg-muted/50 space-y-0.5 text-muted-foreground">
                      <p className="font-semibold text-foreground">필수: 장소명, 위도, 경도</p>
                      <p>선택: 시군, 카테고리, 세부분류, 설명, 도로명주소, 학년, 홈페이지, 이미지URL, 유튜브</p>
                      <p>카테고리: 관광, 자연, 문화, 공공, 체험, 시장</p>
                      <p className="text-foreground mt-1">💡 먼저 다운로드로 형식을 참고하세요.</p>
                    </div>
                  </details>
                </div>
              )}

              {excelTab === 'content' && (
                <div className="space-y-2">
                  <p className="text-[10px] text-muted-foreground">콘텐츠(옛이야기, 지명유래 등)를 Excel로 관리합니다. 이름이 같으면 덮어쓰기됩니다.</p>
                  <button onClick={() => exportContentToExcel(getMergedContent())} className="w-full flex items-center justify-center gap-1 px-3 py-1.5 rounded-md bg-primary text-primary-foreground text-xs font-medium hover:opacity-90 cursor-pointer">
                    📥 콘텐츠 데이터 Excel 다운로드
                  </button>
                  <label className="w-full flex items-center justify-center gap-1 px-3 py-1.5 rounded-md bg-muted text-foreground text-xs font-medium hover:opacity-90 cursor-pointer">
                    📤 콘텐츠 Excel 업로드 (추가/덮어쓰기)
                    <input type="file" accept=".xlsx,.xls" className="hidden" disabled={excelUploading} onChange={async (e) => {
                      const file = e.target.files?.[0]; if (!file) return;
                      setExcelUploading(true); setExcelUploadResult(null);
                      try {
                        const { items: parsed, skipped } = parseExcelToContent(await file.arrayBuffer());
                        const skippedNote = skipped > 0 ? `, 제외 ${skipped}행(이름·좌표 확인)` : '';
                        if (parsed.length === 0) { setExcelUploadResult(`⚠️ 유효한 콘텐츠 데이터가 없습니다.${skipped > 0 ? ` (제외 ${skipped}행: 이름·좌표 확인)` : ''}`); }
                        else {
                          const { toSave, added, updated, unchanged } = deduplicateContent(parsed, getMergedContent());
                          let done = 0;
                          try {
                            for (const { item, changes } of toSave) {
                              if (isDefaultContentId(item.id)) await saveContentEdit(item.id, changes ?? item);
                              else await saveCustomContent(item);
                              done++;
                            }
                            setExcelUploadResult(`✅ 신규 ${added}개, 수정 ${updated}개, 변경 없음 ${unchanged}개${skippedNote}`);
                          } catch (err) {
                            console.error(err);
                            setExcelUploadResult(`❌ ${toSave.length}개 중 ${done}개까지만 저장했어요. '${toSave[done]?.item.name ?? ''}'에서 멈췄습니다. 다시 올리면 나머지를 이어서 저장합니다.`);
                          }
                          forceUpdate(n => n + 1);
                        }
                      } catch (err) { console.error(err); setExcelUploadResult('❌ 파일을 읽지 못했습니다. Excel 형식을 확인해 주세요.'); }
                      finally { setExcelUploading(false); e.target.value = ''; }
                    }} />
                  </label>
                  <details className="text-[10px]">
                    <summary className="cursor-pointer text-muted-foreground hover:text-foreground">📋 열 형식 안내</summary>
                    <div className="mt-1 p-2 rounded bg-muted/50 space-y-0.5 text-muted-foreground">
                      <p className="font-semibold text-foreground">필수: 이름, 위도, 경도</p>
                      <p>선택: 카테고리, 설명, 학년, 아이콘, 출처, 홈페이지, 이미지URL, 유튜브</p>
                      <p>카테고리: 옛이야기, 지명유래, 국가유산, 옛날과 오늘날, 자연, 장소</p>
                      <p className="text-foreground mt-1">💡 먼저 다운로드로 형식을 참고하세요.</p>
                    </div>
                  </details>
                </div>
              )}

              {excelTab === 'gyeongnam' && (
                <div className="space-y-2">
                  <p className="text-[10px] text-muted-foreground">경남 18개 시군 데이터를 Excel로 관리합니다. 시군명 기준으로 매칭되어 수정됩니다.</p>
                  <button onClick={() => exportGyeongnamToExcel(getGyeongnamCities())} className="w-full flex items-center justify-center gap-1 px-3 py-1.5 rounded-md bg-primary text-primary-foreground text-xs font-medium hover:opacity-90 cursor-pointer">
                    📥 경남 시군 데이터 Excel 다운로드
                  </button>
                  <label className="w-full flex items-center justify-center gap-1 px-3 py-1.5 rounded-md bg-muted text-foreground text-xs font-medium hover:opacity-90 cursor-pointer">
                    📤 경남 시군 Excel 업로드 (수정)
                    <input type="file" accept=".xlsx,.xls" className="hidden" disabled={excelUploading} onChange={async (e) => {
                      const file = e.target.files?.[0]; if (!file) return;
                      setExcelUploading(true); setExcelUploadResult(null);
                      try {
                        const parsed = parseExcelToGyeongnam(await file.arrayBuffer());
                        if (parsed.length === 0) { setExcelUploadResult('⚠️ 유효한 시군 데이터가 없습니다.'); }
                        else {
                          const existingCities = getGyeongnamCities();
                          let updated = 0;
                          const unmatched: string[] = [];
                          for (const partial of parsed) {
                            const match = existingCities.find(c => c.name === partial.name);
                            if (match) {
                              const { name, ...editData } = partial;
                              await saveGyeongnamEdit(match.id, editData);
                              updated++;
                            } else if (partial.name) {
                              unmatched.push(partial.name);
                            }
                          }
                          forceUpdate(n => n + 1);
                          setExcelUploadResult(`✅ ${updated}개 시군 데이터가 수정되었습니다.${unmatched.length > 0 ? ` (이름이 맞지 않아 제외: ${unmatched.slice(0, 5).join(', ')}${unmatched.length > 5 ? ' 외' : ''})` : ''}`);
                        }
                      } catch (err) { console.error(err); setExcelUploadResult('❌ 파일 처리 중 오류가 발생했습니다.'); }
                      finally { setExcelUploading(false); e.target.value = ''; }
                    }} />
                  </label>
                  <details className="text-[10px]">
                    <summary className="cursor-pointer text-muted-foreground hover:text-foreground">📋 열 형식 안내</summary>
                    <div className="mt-1 p-2 rounded bg-muted/50 space-y-0.5 text-muted-foreground">
                      <p className="font-semibold text-foreground">필수: 시군명</p>
                      <p>선택: 한자, 인구, 면적, 마스코트, 이모지, 공식사이트, 이름유래, 위도, 경도, 주요특징</p>
                      <p className="text-foreground mt-1">💡 먼저 다운로드로 현재 데이터를 확인하세요.</p>
                    </div>
                  </details>
                </div>
              )}

              {excelUploading && <p className="text-[10px] text-muted-foreground">⏳ 업로드 중...</p>}
              {excelUploadResult && <p className="text-[10px] font-medium">{excelUploadResult}</p>}
            </div>

            <div className="p-3 rounded-lg bg-muted/50 space-y-1.5">
              {[
                ['서비스명', siteInfo.serviceName], ['버전', siteInfo.version],
                ['개발 도구', siteInfo.devTool], ['지도 API', siteInfo.mapApi],
                ['개발자', siteInfo.devName], ['연락처', siteInfo.devEmail],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between text-xs">
                  <span className="font-semibold">{k}:</span><span className="text-muted-foreground">{v}</span>
                </div>
              ))}
            </div>
            <button onClick={() => setEditingSiteInfo(true)}
              className="w-full flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-primary-foreground font-medium text-sm hover:opacity-90 cursor-pointer">
              <Edit3 size={14} /> 수정
            </button>
          </div>
        )}

        {/* Info Editor */}
        {activeTab === 'info' && editingSiteInfo && (
          <div className="space-y-2.5">
            <button onClick={() => setEditingSiteInfo(false)} className="text-xs text-primary cursor-pointer">← 돌아가기</button>
            {[
              { label: '서비스명', key: 'serviceName' as keyof SiteInfo },
              { label: '버전', key: 'version' as keyof SiteInfo },
              { label: '개발 도구', key: 'devTool' as keyof SiteInfo },
              { label: '지도 API', key: 'mapApi' as keyof SiteInfo },
              { label: '자료 출처', key: 'dataSource' as keyof SiteInfo },
              { label: '개발자', key: 'devName' as keyof SiteInfo },
              { label: '소속 1', key: 'devTitle1' as keyof SiteInfo },
              { label: '소속 2', key: 'devTitle2' as keyof SiteInfo },
              { label: '소속 3', key: 'devTitle3' as keyof SiteInfo },
              // 이메일은 공개 설정에 저장하지 않으므로(서버에서 제거) 여기서 수정하지 않는다.
            ].map(({ label, key }) => (
              <div key={key}>
                <label className="text-[10px] font-semibold text-foreground">{label}</label>
                <input value={siteInfo[key]} onChange={e => setSiteInfo({ ...siteInfo, [key]: e.target.value })} className={inputClass} />
              </div>
            ))}
            <div>
              <label className="text-[10px] font-semibold text-foreground">안내문</label>
              <textarea value={siteInfo.siteNotice} onChange={e => setSiteInfo({ ...siteInfo, siteNotice: e.target.value })} className={`${inputClass} resize-none`} rows={3} />
            </div>
            <button onClick={handleSaveSiteInfo} disabled={busy}
              className="w-full flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-primary-foreground font-medium text-sm hover:opacity-90 cursor-pointer">
              <Save size={14} /> 저장
            </button>
          </div>
        )}

        {/* Quiz Tab */}
        {activeTab === 'quiz' && (
          <QuizAdminTab />
        )}

        {/* Stats Tab */}
        {activeTab === 'stats' && (
          <VisitorDashboard />
        )}

        {/* Place Requests Tab */}
        {activeTab === 'requests' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-foreground">장소 추가 신청 ({requests.length}건)</p>
              <p className="text-[10px] text-muted-foreground">검토 후 ‘장소 추가로 가져오기’로 등록하세요</p>
            </div>
            {requests.length === 0 ? (
              <p className="text-center text-xs text-muted-foreground py-8">신청이 없습니다</p>
            ) : (
              <div className="space-y-1.5 max-h-[50vh] overflow-auto">
                {requests.map(r => (
                  <div key={r.id} className={`p-2.5 rounded-lg border ${r.status === 'pending' ? 'bg-accent/10 border-accent/30' : 'bg-muted/30 border-muted'}`}>
                    <div className="flex items-center justify-between gap-2 mb-0.5">
                      <span className="text-xs font-bold text-foreground truncate">
                        {r.status === 'pending' && <span className="w-1.5 h-1.5 rounded-full bg-destructive inline-block mr-1" />}
                        📍 {r.name}
                        <span className="ml-1 text-[9px] font-normal px-1.5 py-0.5 rounded-full bg-muted text-muted-foreground">
                          {categoryLabels[r.category as PlaceCategory] ?? r.category}
                        </span>
                      </span>
                      <span className="text-[9px] text-muted-foreground flex-shrink-0">{new Date(r.created_at).toLocaleString('ko-KR')}</span>
                    </div>
                    <p className="text-[11px] text-muted-foreground break-words">{r.address}</p>
                    {r.phone && <p className="text-[11px] text-muted-foreground">☎ {r.phone}</p>}
                    {r.description && <p className="text-[11px] text-foreground whitespace-pre-wrap mt-1">{r.description}</p>}
                    <div className="flex gap-1.5 pt-1.5">
                      <button onClick={() => importRequestToPlace(r)} disabled={busy}
                        className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-primary text-primary-foreground cursor-pointer">
                        <Plus size={10} /> 장소 추가로 가져오기
                      </button>
                      <button onClick={() => deleteRequest(r)} disabled={busy}
                        className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-destructive/10 text-destructive cursor-pointer hover:bg-destructive/20">
                        <Trash2 size={10} /> 삭제/반려
                      </button>
                      <span className="text-[10px] text-muted-foreground self-center ml-auto">{r.status === 'pending' ? '대기' : '검토됨'}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Reports Tab */}
        {activeTab === 'reports' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-foreground">오류 제보 ({reports.length}건)</p>
              <div className="flex gap-1.5">
                <button onClick={markAllRead} disabled={busy} className="text-[10px] px-2 py-1 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 cursor-pointer font-medium">
                  <span className="flex items-center gap-1"><CheckCircle size={10} />전체 읽음</span>
                </button>
                <button onClick={deleteAllReports} disabled={busy} className="text-[10px] px-2 py-1 rounded-lg bg-destructive/10 text-destructive hover:bg-destructive/20 cursor-pointer font-medium">
                  <span className="flex items-center gap-1"><Trash2 size={10} />전체 삭제</span>
                </button>
              </div>
            </div>

            {selectedReport ? (
              <div className="p-3 rounded-lg border space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-foreground">📍 {selectedReport.place_name}</span>
                  <button onClick={() => setSelectedReport(null)} className="text-muted-foreground hover:text-foreground cursor-pointer"><X size={14} /></button>
                </div>
                {selectedReport.category && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground inline-block">{selectedReport.category}</span>
                )}
                <p className="text-sm text-foreground leading-relaxed">{selectedReport.message}</p>
                <p className="text-[10px] text-muted-foreground">{new Date(selectedReport.created_at).toLocaleString('ko-KR')}</p>
                <div className="flex gap-2 pt-1">
                  {!selectedReport.is_read && (
                    <button onClick={() => markAsRead(selectedReport.id)} className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-primary text-primary-foreground hover:opacity-90 cursor-pointer">
                      <CheckCircle size={12} />확인
                    </button>
                  )}
                  <button onClick={() => deleteReport(selectedReport)} disabled={busy} className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-destructive text-destructive-foreground hover:opacity-90 cursor-pointer">
                    <Trash2 size={12} />삭제
                  </button>
                </div>
              </div>
            ) : reports.length === 0 ? (
              <p className="text-center text-xs text-muted-foreground py-8">오류 제보가 없습니다</p>
            ) : (
              <div className="space-y-1.5 max-h-[50vh] overflow-auto">
                {reports.map(r => (
                  <button key={r.id} onClick={() => setSelectedReport(r)}
                    className={`w-full text-left p-2.5 rounded-lg border cursor-pointer transition-colors ${r.is_read ? 'bg-muted/30 border-muted' : 'bg-accent/10 border-accent/30'}`}>
                    <div className="flex items-center justify-between mb-0.5">
                      <span className="text-xs font-bold text-foreground flex items-center gap-1">
                        {!r.is_read && <span className="w-1.5 h-1.5 rounded-full bg-destructive inline-block" />}
                        📍 {r.place_name}
                        {r.category && <span className="text-[9px] font-normal px-1.5 py-0.5 rounded-full bg-muted text-muted-foreground">{r.category}</span>}
                      </span>
                      <span className="text-[9px] text-muted-foreground">{new Date(r.created_at).toLocaleString('ko-KR')}</span>
                    </div>
                    <p className="text-[11px] text-muted-foreground truncate">{r.message}</p>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>}
    </>
  );
};

export default AdminPanel;
