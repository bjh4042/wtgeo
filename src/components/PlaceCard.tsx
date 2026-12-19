import { Place, categoryColors, categoryIcons, getRoadViewUrl, getDirectionUrl, getDistance, getEstimatedTime } from '@/data/places';
import { School } from '@/data/schools';
import { X, MapPin, Navigation, Eye, ExternalLink, Clock, Route, BookOpen, Youtube, Star, AlertTriangle, Send, ChevronDown, ChevronUp } from 'lucide-react';
import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { safeUrl } from '@/lib/adminValidation';
import { supabase } from '@/integrations/supabase/client';
import { containsPersonalInfo, PERSONAL_INFO_MESSAGE } from '@/lib/contentFilter';
import { toast } from 'sonner';
import RoadViewModal from './RoadViewModal';
import GlossaryText from './GlossaryText';
import PhotoCredit from './PhotoCredit';
import { findRoutes, formatDistance, formatDuration, RoadRoute } from '@/lib/roadRoute';

interface PlaceCardProps {
  place: Place;
  school: School;
  onClose: () => void;
  isFavorite?: boolean;
  onToggleFavorite?: (place: Place) => void;
}

const DESC_EXPAND_THRESHOLD = 120;

const PlaceCard = ({ place, school, onClose, isFavorite, onToggleFavorite }: PlaceCardProps) => {
  const color = categoryColors[place.category];
  const icon = categoryIcons[place.category];
  const [imgError, setImgError] = useState(false);
  const [showOrigin, setShowOrigin] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [reportMsg, setReportMsg] = useState('');
  const [sending, setSending] = useState(false);
  const [showRoadView, setShowRoadView] = useState(false);
  const [descExpanded, setDescExpanded] = useState(false);

  // Reset per-place local UI state when switching places
  useEffect(() => {
    setImgError(false);
    setShowOrigin(false);
    setShowReport(false);
    setReportMsg('');
    setDescExpanded(false);
  }, [place.id]);

  // 학교에서 가는 찻길. 찾기 전이나 찾지 못했을 때는 직선거리로 어림한 값을 보여 준다.
  const [road, setRoad] = useState<RoadRoute | null>(null);
  useEffect(() => {
    setRoad(null);
    let cancelled = false;
    const from = { lat: school.lat, lng: school.lng };
    findRoutes([from, { lat: place.lat, lng: place.lng }], ['recommend'], { osrm: false })
      .then((r) => { if (!cancelled) setRoad(r?.routes.recommend ?? null); });
    return () => { cancelled = true; };
  }, [place.lat, place.lng, school.lat, school.lng]);

  const handleReport = async () => {
    if (!reportMsg.trim()) return;
    if (containsPersonalInfo(reportMsg)) { toast.error(PERSONAL_INFO_MESSAGE); return; }
    setSending(true);
    const { error } = await supabase.from('error_reports').insert({
      place_id: place.id,
      place_name: place.name,
      message: reportMsg.trim(),
      category: categoryLabel,
    });
    setSending(false);
    if (error) { toast.error('전송 실패'); return; }
    toast.success('오류가 제보되었습니다');
    setReportMsg('');
    setShowReport(false);
  };
  const roadViewUrl = getRoadViewUrl(place.lat, place.lng);
  const directionUrl = getDirectionUrl(place.lat, place.lng, place.name);

  const distanceKm = getDistance(school.lat, school.lng, place.lat, place.lng);
  const estimatedTime = getEstimatedTime(distanceKm);
  const distanceText = road ? formatDistance(road.distance) : `곧은 줄로 ${formatDistance(distanceKm * 1000)}`;

  const categoryLabel = place.category === 'tourism' ? '관광' : place.category === 'nature' ? '자연' : place.category === 'culture' ? '문화' : place.category === 'public' ? '공공기관' : place.category === 'experience' ? '체험' : '시장';
  const description = place.description || '';
  const isLongDesc = description.length > DESC_EXPAND_THRESHOLD;

  return (
    <div className="place-card animate-slide-up max-w-sm max-h-[58dvh] overflow-y-auto">
      {place.imageUrl && !imgError ? (
        <div className="relative -mx-4 -mt-4 mb-3 rounded-t-xl overflow-hidden">
          <img src={place.imageUrl} alt={place.name} className="w-full h-44 object-cover" onError={() => setImgError(true)} />
          <div className="absolute top-2 left-2 text-xs font-bold px-2 py-1 rounded-full text-white" style={{ backgroundColor: color }}>
            {icon} {categoryLabel}
          </div>
          <PhotoCredit url={place.imageUrl} />
        </div>
      ) : (
        <div className="flex items-start justify-between mb-3">
          <span className="category-badge text-xs font-bold px-2.5 py-1 rounded-full" style={{ backgroundColor: color + '20', color }}>
            {icon} {categoryLabel}
          </span>
        </div>
      )}

      <div className="flex items-start justify-between mb-2 gap-2">
        <h3 className="text-base sm:text-lg font-bold text-foreground flex-1 min-w-0 break-keep line-clamp-2" title={place.name}>{place.name}</h3>
        <div className="flex items-center gap-1 flex-shrink-0">
          {onToggleFavorite && (
            <button
              onClick={() => onToggleFavorite(place)}
              className="icon-btn"
              title={isFavorite ? '내 코스에서 빼기' : '내 코스에 담기'}
              aria-label={isFavorite ? '내 코스에서 빼기' : '내 코스에 담기'}
              aria-pressed={!!isFavorite}
            >
              <Star size={20} className={isFavorite ? 'text-accent fill-accent' : 'text-muted-foreground hover:text-accent'} />
            </button>
          )}
          <button onClick={onClose} aria-label="닫기" className="icon-btn">
            <X size={20} />
          </button>
        </div>
      </div>

      {description && (
        <div className="mb-2">
          <p
            className={`text-sm text-muted-foreground leading-relaxed ${isLongDesc && !descExpanded ? 'line-clamp-3' : ''}`}
          >
            <GlossaryText text={description} />
          </p>
          {isLongDesc && (
            <button
              onClick={() => setDescExpanded(v => !v)}
              className="mt-1 flex items-center gap-1 text-xs font-semibold text-primary hover:underline cursor-pointer"
              aria-expanded={descExpanded}
            >
              {descExpanded ? (<><ChevronUp size={12} />간단히 보기</>) : (<><ChevronDown size={12} />더 알아보기</>)}
            </button>
          )}
        </div>
      )}

      {place.origin && (
        <div className="mb-2">
          <button onClick={() => setShowOrigin(!showOrigin)} className="flex items-center gap-1 text-xs font-semibold cursor-pointer transition-colors" style={{ color }}>
            <BookOpen size={13} />
            {showOrigin ? '유래 접기' : '📖 유래 보기'}
          </button>
          {showOrigin && (
            <div className="mt-1.5 p-2.5 rounded-lg text-xs leading-relaxed text-foreground/80" style={{ backgroundColor: color + '10' }}>
              <GlossaryText text={place.origin} />
            </div>
          )}
        </div>
      )}

      {place.address && (
        <div className="flex items-start gap-1 text-xs text-muted-foreground mb-1">
          <MapPin size={14} className="flex-shrink-0 mt-0.5" />
          <span className="break-keep">{place.address}</span>
        </div>
      )}

      <div className="flex items-center gap-3 text-xs mb-3 px-2 py-1.5 rounded-lg bg-muted/50">
        <span className="flex items-center gap-1 text-primary font-medium">
          <Route size={13} />{distanceText}
        </span>
        <span className="flex items-center gap-1 text-muted-foreground">
          <Clock size={13} />{road?.ferry ? '⛴️' : '🚗'} {road ? formatDuration(road.duration) : estimatedTime}
        </span>
      </div>

      <div className="flex gap-2 flex-wrap">
        <button onClick={() => setShowRoadView(true)} aria-label="로드뷰 보기" className="flex items-center gap-1 px-3 min-h-[2.75rem] rounded-lg text-xs font-medium bg-primary/10 text-primary hover:bg-primary/20 transition-colors cursor-pointer">
          <Eye size={14} />로드뷰 보기
        </button>
        <a href={directionUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 px-3 min-h-[2.75rem] rounded-lg text-xs font-medium bg-muted text-muted-foreground hover:bg-muted/80 transition-colors">
          <Navigation size={14} />길찾기
        </a>
        <a href={`https://map.kakao.com/link/map/${encodeURIComponent(place.name)},${place.lat},${place.lng}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 px-3 min-h-[2.75rem] rounded-lg text-xs font-medium bg-muted text-muted-foreground hover:bg-muted/80 transition-colors">
          <ExternalLink size={14} />지도
        </a>
        {safeUrl(place.referenceUrl) && (
          <a href={safeUrl(place.referenceUrl)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 px-3 min-h-[2.75rem] rounded-lg text-xs font-medium border hover:bg-muted/50 transition-colors" style={{ color }}>
            <ExternalLink size={14} />관련 사이트
          </a>
        )}
        {safeUrl(place.youtubeUrl) && (
          <a href={safeUrl(place.youtubeUrl)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 px-3 min-h-[2.75rem] rounded-lg text-xs font-medium bg-red-500/10 text-red-600 hover:bg-red-500/20 transition-colors">
            <Youtube size={14} />영상 보기
          </a>
        )}
      </div>

      {/* Error Report */}
      <div className="mt-2 border-t pt-2">
        {!showReport ? (
          <button onClick={() => setShowReport(true)} className="flex items-center gap-1 text-xs text-muted-foreground hover:text-destructive transition-colors cursor-pointer">
            <AlertTriangle size={12} /> 오류 제보
          </button>
        ) : (
          <div className="space-y-1.5">
            <textarea value={reportMsg} onChange={e => setReportMsg(e.target.value)} placeholder="어떤 오류가 있나요? (예: 주소가 잘못됨, 사진이 다름)" rows={2} maxLength={1000}
              className="w-full px-2.5 py-1.5 rounded-lg border bg-background text-foreground text-xs resize-none focus:outline-none focus:ring-1 focus:ring-destructive" />
            <p className="text-xs text-muted-foreground">이름이나 전화번호는 쓰지 마세요.</p>
            <div className="flex gap-1.5">
              <button onClick={handleReport} disabled={!reportMsg.trim() || sending}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-destructive text-destructive-foreground hover:opacity-90 cursor-pointer disabled:opacity-50">
                <Send size={11} />{sending ? '전송 중...' : '제보'}
              </button>
              <button onClick={() => { setShowReport(false); setReportMsg(''); }}
                className="px-2.5 py-1 rounded-lg text-xs text-muted-foreground bg-muted hover:bg-muted/80 cursor-pointer">취소</button>
            </div>
          </div>
        )}
      </div>

      {/* 카드에는 등장 애니메이션(transform)이 걸려 있어, 안에 두면 전체 화면 창이 카드 크기에 갇힌다. */}
      {showRoadView && createPortal(
        <RoadViewModal lat={place.lat} lng={place.lng} name={place.name} onClose={() => setShowRoadView(false)} />,
        document.body,
      )}
    </div>
  );
};

export default PlaceCard;
