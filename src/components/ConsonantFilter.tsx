import { useEffect, useMemo, useState } from 'react';
import { getMergedAvailableConsonants, SCHOOLS_UPDATED_EVENT } from '@/data/dataManager';
import { Monitor, Play, RotateCcw } from 'lucide-react';
import { LastVisit } from '@/lib/studentStore';
import logoImg from '@/assets/logo_optimized.webp';

interface ConsonantFilterProps {
  onSelect: (consonant: string) => void;
  lastVisit: LastVisit | null;
  hasRecords: boolean;
  onContinue: () => void;
  onRestart: () => void;
}

const ConsonantFilter = ({ onSelect, lastVisit, hasRecords, onContinue, onRestart }: ConsonantFilterProps) => {
  const [asking, setAsking] = useState(false);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const handleSchoolUpdate = () => setVersion((current) => current + 1);
    window.addEventListener(SCHOOLS_UPDATED_EVENT, handleSchoolUpdate);
    return () => window.removeEventListener(SCHOOLS_UPDATED_EVENT, handleSchoolUpdate);
  }, []);

  const consonants = useMemo(() => getMergedAvailableConsonants(), [version]);

  return (
    <div className="flex flex-col items-center gap-4 md:gap-6 animate-fade-in px-2">
      <img src={logoImg} alt="거제 탐험대 로고" className={`${lastVisit ? 'w-40 h-40 md:w-52 md:h-52' : 'w-52 h-52 md:w-72 md:h-72'} object-contain`} loading="eager" decoding="async" />
      <h1 className="text-2xl md:text-4xl font-extrabold text-foreground text-center break-keep">
        우리 고장에 대해 알아보아요
      </h1>
      {lastVisit && (
        <div className="w-full max-w-lg rounded-2xl border-2 border-primary/40 bg-card p-4 text-center">
          <button type="button" onClick={onContinue} className="btn-main min-h-[3.25rem] w-full justify-center text-lg">
            <Play size={20} />{lastVisit.school} {lastVisit.grade}학년으로 계속하기
          </button>
          {hasRecords && !asking && (
            <button type="button" onClick={() => setAsking(true)} className="btn-soft mt-2 w-full justify-center">
              <RotateCcw size={18} />앞 친구의 기록 지우고 새로 시작하기
            </button>
          )}
          {asking && (
            <div role="alert" className="mt-3">
              <p className="mb-2 text-base font-bold text-foreground">이 기기의 내 코스와 활동지가 모두 지워져요. 되돌릴 수 없어요.</p>
              <div className="flex gap-2">
                <button type="button" onClick={() => setAsking(false)} className="btn-soft flex-1 justify-center">그만두기</button>
                <button type="button" onClick={() => { setAsking(false); onRestart(); }} className="btn-danger flex-1 justify-center">지우기</button>
              </div>
            </div>
          )}
        </div>
      )}
      <p className="text-base md:text-lg text-muted-foreground font-medium text-center">
        {lastVisit ? '다른 학교라면 첫 글자를 골라요' : '우리 학교 이름의 첫 글자는?'}
      </p>
      <div className="flex flex-wrap justify-center gap-3 md:gap-4 max-w-lg">
        {consonants.map((c) => (
          <button
            key={c}
            className="consonant-btn"
            onClick={() => onSelect(c)}
          >
            {c}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-2 text-xs text-muted-foreground/70 mt-2">
        <Monitor size={14} />
        <span>가로모드(PC/태블릿)에서 최적화된 화면을 볼 수 있어요</span>
      </div>
    </div>
  );
};

export default ConsonantFilter;
