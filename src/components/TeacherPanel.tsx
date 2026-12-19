import { useMemo, useState } from 'react';
import { Copy, Download } from 'lucide-react';
import { toast } from 'sonner';
import { ACTIVITIES } from '@/data/activities';
import { buildLessonUrl } from '@/lib/studentStore';
import { createQrMatrix } from '@/lib/qr';
import ModalShell from './ModalShell';

const QUIET = 4;

const TeacherPanel = ({ schoolName, grade: initialGrade, onClose, onBack }: { schoolName: string; grade: 3 | 4; onClose: () => void; onBack: () => void }) => {
  const [grade, setGrade] = useState<3 | 4>(initialGrade);
  const [activityId, setActivityId] = useState('');
  const available = ACTIVITIES.filter((a) => a.grades.includes(grade));
  const activity = available.find((a) => a.id === activityId);
  const url = buildLessonUrl(window.location.origin, { school: schoolName, grade, activity: activity?.id });
  const matrix = useMemo(() => { try { return createQrMatrix(url); } catch { return null; } }, [url]);
  const size = matrix ? matrix.length + QUIET * 2 : 0;
  const path = matrix?.flatMap((row, r) => row.flatMap((on, c) => (on ? [`M${c + QUIET} ${r + QUIET}h1v1h-1z`] : []))).join('');

  const copy = async () => {
    try { await navigator.clipboard.writeText(url); toast.success('링크를 복사했어요'); }
    catch { toast.error('복사하지 못했어요. 주소를 길게 눌러 복사해 주세요.'); }
  };

  const saveQr = () => {
    if (!matrix) return;
    const scale = Math.ceil(900 / size);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size * scale;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#000';
    matrix.forEach((row, r) => row.forEach((on, c) => { if (on) ctx.fillRect((c + QUIET) * scale, (r + QUIET) * scale, scale, scale); }));
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `수업 QR ${schoolName} ${grade}학년${activity ? ` ${activity.title}` : ''}.png`;
    a.click();
  };

  return (
    <ModalShell title="🧑‍🏫 선생님 화면" onClose={onClose} onBack={onBack} wide>
      <section className="rounded-xl border-2 p-4">
        <h3 className="text-lg font-bold text-foreground">수업 링크와 QR</h3>
        <p className="mb-3 text-sm text-muted-foreground">학생이 열면 {schoolName} 화면에서 바로 시작해요.</p>
        <div className="flex flex-col gap-4 sm:flex-row">
          <div className="flex-1 space-y-3">
            <div className="grid grid-cols-2 gap-2">
              {([3, 4] as const).map((g) => (
                <button key={g} type="button" aria-pressed={grade === g} onClick={() => setGrade(g)} className={`chip justify-center ${grade === g ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground'}`}>{g}학년</button>
              ))}
            </div>
            <label className="block text-sm font-bold text-foreground">바로 열 활동
              <select value={activity?.id ?? ''} onChange={(e) => setActivityId(e.target.value)} className="mt-1 w-full min-h-[2.75rem] rounded-xl border-2 bg-background px-2 text-base text-foreground focus:outline-none focus:border-primary">
                <option value="">지도 첫 화면</option>
                {available.map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}
              </select>
            </label>
            <p className="select-all break-all rounded-xl bg-muted/60 p-3 text-sm text-foreground">{url}</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={copy} className="btn-main"><Copy size={18} />링크 복사</button>
              {matrix && <button type="button" onClick={saveQr} className="btn-soft"><Download size={18} />QR 저장</button>}
            </div>
          </div>
          {matrix
            ? <svg viewBox={`0 0 ${size} ${size}`} shapeRendering="crispEdges" className="mx-auto h-56 w-56 rounded-xl border bg-white" role="img" aria-label="수업 링크 QR 코드"><path d={path} fill="#000" /></svg>
            : <p className="text-sm text-muted-foreground">주소가 길어 QR을 만들 수 없어요. 링크를 이용해 주세요.</p>}
        </div>
      </section>
    </ModalShell>
  );
};

export default TeacherPanel;
