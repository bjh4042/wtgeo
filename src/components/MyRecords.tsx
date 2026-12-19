import { useState } from 'react';
import { RotateCcw, Star, Trash2 } from 'lucide-react';
import { Activity, getActivity, isStepDone } from '@/data/activities';
import { deleteWorksheet, getWorksheets } from '@/lib/studentStore';
import { getStamps } from '@/lib/stamps';
import ModalShell from './ModalShell';

interface Props {
  grade: 3 | 4;
  favoriteCount: number;
  onOpenCourse: () => void;
  onOpenActivity: (a: Activity) => void;
  onRestart: () => void;
  onClose: () => void;
}

const MyRecords = ({ grade, favoriteCount, onOpenCourse, onOpenActivity, onRestart, onClose }: Props) => {
  const [records, setRecords] = useState(getWorksheets);
  const [asking, setAsking] = useState<string | null>(null);
  const passport = getActivity(grade === 4 ? 'passport' : 'stamp-card');
  const stamps = getStamps(grade);
  const sheets = Object.entries(records)
    .flatMap(([id, r]) => { const a = getActivity(id); return a?.steps ? [{ a, r }] : []; })
    .sort((x, y) => y.r.updatedAt - x.r.updatedAt);

  return (
    <ModalShell title="📒 내 기록" onClose={onClose} footer={
      asking === 'all' ? (
        <div role="alert">
          <p className="mb-2 text-base font-bold text-foreground">내 코스와 활동지, 도장이 모두 지워져요. 되돌릴 수 없어요.</p>
          <div className="flex gap-2">
            <button type="button" onClick={() => setAsking(null)} className="btn-soft flex-1 justify-center">그만두기</button>
            <button type="button" onClick={onRestart} className="btn-danger flex-1 justify-center">지우고 새로 시작하기</button>
          </div>
        </div>
      ) : <button type="button" onClick={() => setAsking('all')} className="btn-soft"><RotateCcw size={20} />새로 시작하기</button>
    }>
      <button type="button" onClick={onOpenCourse} className="mb-4 flex w-full items-center gap-3 rounded-xl border-2 bg-background p-3 text-left cursor-pointer hover:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
        <Star size={28} className="fill-accent text-accent" aria-hidden="true" />
        <span><span className="block text-base font-bold text-foreground">내 코스</span><span className="text-sm text-muted-foreground">{favoriteCount > 0 ? `${favoriteCount}곳을 담았어요.` : '장소 카드에서 별을 눌러 담아요.'}</span></span>
      </button>
      {passport && (
        <button type="button" onClick={() => onOpenActivity(passport)} className="mb-4 flex w-full items-center gap-3 rounded-xl border-2 bg-background p-3 text-left cursor-pointer hover:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
          <span className="text-2xl" aria-hidden="true">{passport.emoji}</span>
          <span><span className="block text-base font-bold text-foreground">{passport.title}</span><span className="text-sm text-muted-foreground">도장 {stamps.length}개 가운데 {stamps.filter((s) => s.done).length}개를 모았어요.</span></span>
        </button>
      )}
      <h3 className="mb-2 text-lg font-bold text-foreground">내 활동지</h3>
      {sheets.length === 0 && <p className="rounded-xl bg-muted/60 p-4 text-base text-foreground">아직 쓴 활동지가 없어요. ‘활동’에서 탐험 미션을 골라 보세요.</p>}
      <ul className="space-y-2">
        {sheets.map(({ a, r }) => (
          <li key={a.id} className="rounded-xl border-2 bg-background">
            <div className="flex items-center">
              <button type="button" onClick={() => onOpenActivity(a)} className="flex flex-1 items-center gap-3 rounded-xl p-3 text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                <span className="text-2xl" aria-hidden="true">{a.emoji}</span>
                <span><span className="block text-base font-bold text-foreground">{a.title}</span>
                  <span className="text-sm text-muted-foreground">{a.steps!.length}개 중 {a.steps!.filter((s) => isStepDone(s, r.answers[s.id])).length}개 완성</span></span>
              </button>
              <button type="button" onClick={() => setAsking(a.id)} aria-label={`${a.title} 활동지 지우기`} className="icon-btn mr-1 text-destructive"><Trash2 size={20} /></button>
            </div>
            {asking === a.id && (
              <div role="alert" className="flex items-center gap-2 border-t p-2">
                <span className="flex-1 text-sm font-bold text-foreground">이 활동지를 지울까요?</span>
                <button type="button" className="btn-soft" onClick={() => setAsking(null)}>아니요</button>
                <button type="button" className="btn-danger" onClick={() => { deleteWorksheet(a.id); setRecords(getWorksheets()); setAsking(null); }}>지우기</button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </ModalShell>
  );
};

export default MyRecords;
