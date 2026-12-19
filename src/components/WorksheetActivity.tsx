import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { Check, ChevronLeft, ChevronRight, Download, Plus, Printer, Search, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { Activity, ActivityStep, buildReport, isStepDone, ReportSection } from '@/data/activities';
import { cityName, cityOf } from '@/lib/cityFilter';
import { getMergedContentByCategory, getMergedPlacesByGrade } from '@/data/dataManager';
import { getGyeongnamCities } from '@/data/gyeongnam';
import { getWorksheets, PickedPlace, saveWorksheet, StepAnswer } from '@/lib/studentStore';
import ModalShell from './ModalShell';

interface Props {
  activity: Activity;
  grade: 3 | 4;
  schoolName: string;
  favoriteIds: string[];
  onClose: () => void;
  onBack: () => void;
}

interface Option { id: string; name: string; sub: string; lat?: number; lng?: number }

const POSTER_COLORS: Record<string, [string, string]> = {
  sea: ['#0B5C8A', '#E6F4FB'], forest: ['#1F6B3A', '#EAF6EC'], sunset: ['#A8410C', '#FFF1E6'], camellia: ['#A3163B', '#FDECEF'],
};

function getOptions(from: Extract<ActivityStep, { kind: 'place' }>['from'], grade: 3 | 4): Option[] {
  const list: Option[] = [];
  const places = getMergedPlacesByGrade(grade);
  const where = (item: Parameters<typeof cityOf>[0]) => (grade === 4 ? `${cityName(cityOf(item))} · ` : '');
  const content = (type: 'heritage' | 'pastpresent' | 'nature') =>
    getMergedContentByCategory(type, grade).forEach((c) => list.push({ id: c.id, name: c.name, sub: where(c) + c.description, lat: c.lat, lng: c.lng }));
  for (const f of from) {
    if (f === 'city') {
      getGyeongnamCities().filter((c) => c.id !== 'gyeongnam' && c.id !== 'geoje')
        .forEach((c) => list.push({ id: c.id, name: c.name, sub: c.details?.industry ?? c.highlights.join(', '), lat: c.lat, lng: c.lng }));
    } else if (f === 'heritage' || f === 'pastpresent' || f === 'nature') content(f);
    else {
      places.filter((p) => f === 'public' ? p.category === 'public' : f === 'market' ? p.category === 'market' : p.category !== 'public')
        .forEach((p) => list.push({ id: p.id, name: p.name, sub: where(p) + p.description, lat: p.lat, lng: p.lng }));
    }
  }
  const seen = new Set<string>();
  return list.filter((o) => !seen.has(o.id) && !!seen.add(o.id));
}

const inputClass = 'w-full rounded-xl border-2 bg-background px-3 py-2.5 text-base text-foreground focus:outline-none focus:border-primary';

const PlaceStep = ({ step, grade, answer, favoriteIds, onChange }: {
  step: Extract<ActivityStep, { kind: 'place' }>; grade: 3 | 4; answer: StepAnswer; favoriteIds: string[]; onChange: (a: StepAnswer) => void;
}) => {
  const [query, setQuery] = useState('');
  const picked = answer.places ?? [];
  const options = useMemo(() => {
    const fav = new Set(favoriteIds);
    return getOptions(step.from, grade).sort((a, b) => Number(fav.has(b.id)) - Number(fav.has(a.id)));
  }, [step.from, grade, favoriteIds]);
  const q = query.trim();
  const shown = options.filter((o) => !picked.some((p) => p.id === o.id) && (!q || o.name.includes(q) || o.sub.includes(q)));
  const full = picked.length >= step.max;
  const update = (places: PickedPlace[]) => onChange({ ...answer, places });

  return (
    <div className="space-y-3">
      <p className="text-sm font-medium text-muted-foreground">
        {step.min === step.max ? `${step.max}곳` : `${step.min}~${step.max}곳`} 고르기 · 지금 {picked.length}곳
      </p>
      {picked.map((p, i) => (
        <div key={p.id} className="rounded-xl border-2 border-primary/40 bg-primary/5 p-3">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">{i + 1}</span>
            <span className="flex-1 text-base font-bold text-foreground">{p.name}</span>
            <button type="button" onClick={() => update(picked.filter((x) => x.id !== p.id))} aria-label={`${p.name} 빼기`} className="icon-btn"><X size={18} /></button>
          </div>
          <textarea
            value={p.note}
            rows={2}
            maxLength={300}
            aria-label={`${p.name}: ${step.notePrompt}`}
            placeholder={step.notePrompt}
            onChange={(e) => update(picked.map((x) => (x.id === p.id ? { ...x, note: e.target.value } : x)))}
            className={`${inputClass} mt-2`}
          />
        </div>
      ))}
      {!full && (
        <>
          <div className="relative">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="이름이나 설명으로 찾기" aria-label="장소 찾기" className={`${inputClass} pl-10`} />
          </div>
          <ul className="max-h-72 space-y-1.5 overflow-auto">
            {shown.map((o) => (
              <li key={o.id}>
                <button type="button" onClick={() => { update([...picked, { id: o.id, name: o.name, lat: o.lat, lng: o.lng, note: '' }]); setQuery(''); }}
                  className="flex w-full items-center gap-2 rounded-xl border bg-background p-2.5 text-left hover:border-primary hover:bg-primary/5 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                  <span className="min-w-0 flex-1">
                    <span className="block text-base font-bold text-foreground">{favoriteIds.includes(o.id) ? '⭐ ' : ''}{o.name}</span>
                    <span className="line-clamp-2 text-sm text-muted-foreground">{o.sub}</span>
                  </span>
                  <Plus size={20} className="flex-shrink-0 text-primary" aria-hidden="true" />
                </button>
              </li>
            ))}
            {shown.length === 0 && <li className="py-4 text-center text-sm text-muted-foreground">찾은 곳이 없어요. 다른 낱말로 찾아보세요.</li>}
          </ul>
        </>
      )}
    </div>
  );
};

const BudgetStep = ({ answer, onChange }: { answer: StepAnswer; onChange: (a: StepAnswer) => void }) => {
  const rows = answer.rows ?? [{ name: '', price: 0 }];
  const budget = answer.budget ?? 30000;
  const total = rows.reduce((s, r) => s + r.price, 0);
  const left = budget - total;
  const set = (next: Partial<StepAnswer>) => onChange({ ...answer, rows, budget, ...next });
  const toNumber = (v: string) => Math.min(Number(v.replace(/\D/g, '')) || 0, 10000000);
  return (
    <div className="space-y-3">
      <label className="block text-base font-bold text-foreground">우리가 쓸 수 있는 돈 (원)
        <input inputMode="numeric" value={budget ? budget.toLocaleString() : ''} onChange={(e) => set({ budget: toNumber(e.target.value) })} className={`${inputClass} mt-1`} />
      </label>
      {rows.map((r, i) => (
        <div key={i} className="flex items-center gap-2">
          <input value={r.name} maxLength={40} placeholder="무엇에 쓰나요? (입장료, 점심)" aria-label={`${i + 1}번째 쓸 곳`} onChange={(e) => set({ rows: rows.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)) })} className={inputClass} />
          <input inputMode="numeric" value={r.price ? r.price.toLocaleString() : ''} placeholder="금액" aria-label={`${i + 1}번째 금액`} onChange={(e) => set({ rows: rows.map((x, j) => (j === i ? { ...x, price: toNumber(e.target.value) } : x)) })} className={`${inputClass} max-w-[8rem] text-right`} />
          <button type="button" aria-label={`${i + 1}번째 줄 지우기`} disabled={rows.length === 1} onClick={() => set({ rows: rows.filter((_, j) => j !== i) })} className="icon-btn disabled:opacity-30"><Trash2 size={18} /></button>
        </div>
      ))}
      {rows.length < 10 && <button type="button" onClick={() => set({ rows: [...rows, { name: '', price: 0 }] })} className="btn-soft"><Plus size={18} />줄 더하기</button>}
      <p role="status" className={`rounded-xl p-3 text-base font-bold ${left < 0 ? 'bg-destructive/10 text-destructive' : 'bg-primary/10 text-primary'}`}>
        모두 {total.toLocaleString()}원 · {left < 0 ? `${(-left).toLocaleString()}원이 모자라요. 다시 골라 볼까요?` : `${left.toLocaleString()}원이 남아요.`}
      </p>
    </div>
  );
};

/** 활동지를 그림으로 그린다. 글이 길면 그만큼 길어진다. */
function drawReport(activity: Activity, sections: ReportSection[], schoolName: string, grade: number, color: string): HTMLCanvasElement {
  const [dark, light] = POSTER_COLORS[color] ?? ['#2D6B3F', '#FFFFFF'];
  const W = 1240, M = 80;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  const ctx = canvas.getContext('2d')!;
  const font = (size: number, weight = 400) => `${weight} ${size}px "Noto Sans KR", "Malgun Gothic", sans-serif`;
  const wrap = (text: string, size: number, weight: number, width: number) => {
    ctx.font = font(size, weight);
    const out: string[] = [];
    let line = '';
    for (const ch of text) {
      if (ctx.measureText(line + ch).width > width && line) { out.push(line); line = ch.trim(); } else line += ch;
    }
    out.push(line);
    return out;
  };
  const items: { text: string; size: number; weight: number; color: string; gap: number; x: number }[] = [];
  const add = (text: string, size: number, weight: number, c: string, gap: number, indent = 0) =>
    wrap(text, size, weight, W - M * 2 - indent).forEach((t, i) => items.push({ text: t, size, weight, color: c, gap: i === 0 ? gap : 10, x: M + indent }));
  for (const s of sections) {
    add(s.heading, 34, 700, dark, 48);
    (s.lines.length ? s.lines : ['']).forEach((l) => add(l, 32, 400, '#1F2A24', 14, 20));
  }
  const header = wrap(activity.title, 60, 800, W - M * 2);
  const headerHeight = 110 + header.length * 76 + 40;
  canvas.height = Math.max(1754, headerHeight + items.reduce((h, i) => h + i.size + i.gap, 0) + 120);
  ctx.fillStyle = light; ctx.fillRect(0, 0, W, canvas.height);
  ctx.fillStyle = dark; ctx.fillRect(0, 0, W, headerHeight);
  ctx.fillStyle = '#FFFFFF'; ctx.textBaseline = 'top';
  ctx.font = font(30, 500); ctx.fillText(`${schoolName} ${grade}학년`, M, 50);
  header.forEach((t, i) => { ctx.font = font(60, 800); ctx.fillText(t, M, 105 + i * 76); });
  let y = headerHeight;
  for (const i of items) { y += i.gap; ctx.font = font(i.size, i.weight); ctx.fillStyle = i.color; ctx.fillText(i.text, i.x, y); y += i.size; }
  return canvas;
}

/** 홍보 카드는 제목과 자랑거리만 크게 보여 준다. */
function getPoster(activity: Activity, answers: Record<string, StepAnswer>) {
  const places = answers.pick?.places ?? [];
  return {
    activity: { ...activity, title: answers.title?.text?.trim() || activity.title },
    sections: [
      ...places.map((p) => ({ heading: `★ ${p.name}`, lines: p.note.trim() ? [p.note.trim()] : [] })),
      ...(answers.invite?.text?.trim() ? [{ heading: answers.invite.text.trim(), lines: [] }] : []),
    ],
    color: answers.color?.choices?.[0] ?? 'sea',
  };
}

const WorksheetActivity = ({ activity, grade, schoolName, favoriteIds, onClose, onBack }: Props) => {
  const steps = activity.steps ?? [];
  const [answers, setAnswers] = useState<Record<string, StepAnswer>>(() => getWorksheets()[activity.id]?.answers ?? {});
  const [index, setIndex] = useState(0);
  const [printing, setPrinting] = useState(false);
  const warned = useRef(false);
  const topRef = useRef<HTMLDivElement>(null);
  const atEnd = index >= steps.length;
  const step = steps[index];
  const doneCount = steps.filter((s) => isStepDone(s, answers[s.id])).length;
  const poster = activity.poster ? getPoster(activity, answers) : null;
  const report = { activity: poster?.activity ?? activity, sections: poster?.sections ?? buildReport(activity, answers), color: poster?.color ?? '' };

  useEffect(() => { topRef.current?.scrollIntoView({ block: 'nearest' }); }, [index]);

  const change = (id: string, answer: StepAnswer) => {
    const next = { ...answers, [id]: answer };
    setAnswers(next);
    if (!saveWorksheet(activity.id, next) && !warned.current) {
      warned.current = true;
      toast.error('이 기기에 저장할 수 없어요. 창을 닫기 전에 인쇄하거나 그림으로 저장해 주세요.');
    }
  };

  const print = () => {
    // 인쇄용 종이를 먼저 그린 뒤 인쇄 창을 연다.
    flushSync(() => setPrinting(true));
    window.print();
    setPrinting(false);
  };

  const saveImage = async () => {
    try { await document.fonts?.ready; } catch { /* 기본 글꼴로 그린다 */ }
    const canvas = drawReport(report.activity, report.sections, schoolName, grade, report.color);
    canvas.toBlob((blob) => {
      if (!blob) { toast.error('그림을 만들지 못했어요. 인쇄를 이용해 주세요.'); return; }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${activity.title}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    }, 'image/png');
  };

  return (
    <ModalShell
      title={`${activity.emoji} ${activity.title}`}
      onClose={onClose}
      onBack={onBack}
      footer={
        <div className="flex items-center justify-between gap-2">
          <button type="button" disabled={index === 0} onClick={() => setIndex(index - 1)} className="btn-soft disabled:opacity-40"><ChevronLeft size={20} />이전</button>
          <span className="text-sm font-medium text-muted-foreground" role="status">{steps.length}개 가운데 {doneCount}개 완성</span>
          {atEnd
            ? <button type="button" onClick={onClose} className="btn-main"><Check size={20} />마치기</button>
            : <button type="button" onClick={() => setIndex(index + 1)} className="btn-main">{index === steps.length - 1 ? '다 했어요' : '다음'}<ChevronRight size={20} /></button>}
        </div>
      }
    >
      <div ref={topRef} />
      <ol className="mb-4 flex gap-1.5" aria-label="활동 단계">
        {[...steps, null].map((s, i) => (
          <li key={s?.id ?? 'end'} className="flex-1">
            <button type="button" onClick={() => setIndex(i)} aria-label={s ? `${i + 1}단계 ${s.title}` : '완성한 활동지 보기'} aria-current={i === index ? 'step' : undefined}
              className={`h-9 w-full rounded-lg text-sm font-bold cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${i === index ? 'bg-primary text-primary-foreground' : s && isStepDone(s, answers[s.id]) ? 'bg-primary/15 text-primary' : 'bg-muted text-foreground'}`}>
              {s ? i + 1 : '📄'}
            </button>
          </li>
        ))}
      </ol>

      {step && (
        <section key={step.id}>
          <h3 className="mb-1 text-lg font-bold text-foreground">{step.title}</h3>
          {step.help && <p className="mb-2 text-sm leading-relaxed text-muted-foreground">{step.help}</p>}
          {step.kind === 'place' && <PlaceStep step={step} grade={grade} favoriteIds={favoriteIds} answer={answers[step.id] ?? {}} onChange={(a) => change(step.id, a)} />}
          {step.kind === 'budget' && <BudgetStep answer={answers[step.id] ?? {}} onChange={(a) => change(step.id, a)} />}
          {step.kind === 'text' && (
            <textarea value={answers[step.id]?.text ?? ''} rows={6} maxLength={1000} aria-label={step.title} placeholder={step.placeholder} onChange={(e) => change(step.id, { text: e.target.value })} className={inputClass} />
          )}
          {step.kind === 'choice' && (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {step.options.map((o) => {
                const chosen = answers[step.id]?.choices ?? [];
                const on = chosen.includes(o.id);
                return (
                  <button key={o.id} type="button" aria-pressed={on}
                    onClick={() => change(step.id, { choices: on ? chosen.filter((c) => c !== o.id) : [...chosen, o.id].slice(-step.max) })}
                    className={`min-h-[3.25rem] rounded-xl border-2 px-3 py-2 text-base font-bold cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${on ? 'border-primary bg-primary/10 text-primary' : 'bg-background text-foreground hover:border-primary/50'}`}>
                    {o.label}
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}

      {atEnd && (
        <section className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={print} className="btn-main"><Printer size={20} />인쇄하기</button>
            <button type="button" onClick={saveImage} className="btn-soft"><Download size={20} />그림으로 저장</button>
          </div>
          <div className="space-y-3 rounded-xl border-2 p-4" style={poster ? { backgroundColor: POSTER_COLORS[report.color][1], borderColor: POSTER_COLORS[report.color][0] } : undefined}>
            <h3 className="text-xl font-extrabold" style={poster ? { color: POSTER_COLORS[report.color][0] } : undefined}>{report.activity.title}</h3>
            {report.sections.map((s) => (
              <div key={s.heading}>
                <h4 className="text-base font-bold text-foreground">{s.heading}</h4>
                {s.lines.map((l, i) => <p key={i} className="text-base leading-relaxed text-foreground">{l}</p>)}
                {s.lines.length === 0 && !poster && <p className="text-sm text-muted-foreground">아직 쓰지 않았어요.</p>}
              </div>
            ))}
            {report.sections.length === 0 && <p className="text-sm text-muted-foreground">자랑하고 싶은 곳을 먼저 골라 주세요.</p>}
          </div>
          <p className="text-sm text-muted-foreground">쓴 내용은 이 기기에만 저장돼요. 여럿이 쓰는 태블릿이라면 끝난 뒤 ‘내 기록’에서 새로 시작하기를 눌러 주세요.</p>
        </section>
      )}

      {printing && createPortal(
        <div className="print-sheet" style={poster ? { color: POSTER_COLORS[report.color][0] } : undefined}>
          <p className="print-meta">{schoolName} {grade}학년 &nbsp; 반 ______ &nbsp; 이름 ______________</p>
          <h1>{report.activity.title}</h1>
          {report.sections.map((s) => (
            <section key={s.heading}>
              <h2>{s.heading}</h2>
              {s.lines.map((l, i) => <p key={i}>{l}</p>)}
              {s.lines.length === 0 && !poster && <div className="print-blank" />}
            </section>
          ))}
        </div>,
        document.body,
      )}
    </ModalShell>
  );
};

export default WorksheetActivity;
