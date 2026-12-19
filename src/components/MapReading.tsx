import { ReactNode, useState } from 'react';
import { School } from '@/data/schools';
import { getMergedContentByCategory, getMergedPlacesByGrade } from '@/data/dataManager';
import { buildDirectionQuestions, buildDistanceQuestions, buildScaleQuestions, Direction, shuffle } from '@/lib/mapPractice';
import ModalShell from './ModalShell';

type Mode = 'direction' | 'symbol' | 'scale' | 'distance';

const MODES: { id: Mode; label: string; help: string }[] = [
  { id: 'direction', label: '🧭 방위', help: '지도에서 위쪽은 북쪽이에요. 오른쪽은 동쪽, 왼쪽은 서쪽, 아래쪽은 남쪽이에요.' },
  { id: 'symbol', label: '🔣 기호', help: '지도에는 땅 위의 모습을 간단한 그림으로 약속해 나타내요.' },
  { id: 'scale', label: '📏 축척', help: '축척은 실제 거리를 지도에 줄여 나타낸 정도예요.' },
  { id: 'distance', label: '🚶 거리', help: '학교에서 얼마나 떨어져 있을지 어림해 봐요. 곧은 줄로 잰 거리예요.' },
];

const stroke = { stroke: 'currentColor', strokeWidth: 4, fill: 'none', strokeLinecap: 'round' as const };
const SYMBOLS: { name: string; draw: ReactNode }[] = [
  { name: '산', draw: <path d="M30 10 L52 48 L8 48 Z" fill="currentColor" /> },
  { name: '논', draw: <path d="M10 44 H50 M22 44 V20 M38 44 V20" {...stroke} /> },
  { name: '밭', draw: <path d="M22 16 V46 M38 16 V46" {...stroke} /> },
  { name: '과수원', draw: <><circle cx="30" cy="36" r="13" {...stroke} /><path d="M30 23 Q31 14 38 11" {...stroke} /></> },
  { name: '학교', draw: <><path d="M20 50 V10" {...stroke} /><path d="M20 10 H46 V28 H20 Z" fill="currentColor" /></> },
  { name: '병원', draw: <><circle cx="30" cy="30" r="21" {...stroke} /><path d="M30 18 V42 M18 30 H42" {...stroke} strokeWidth={7} /></> },
];

interface Question { prompt: ReactNode; options: string[]; answer: string; explain: string }

const COUNT = 5;

const MapReading = ({ school, grade, onClose, onBack }: { school: School; grade: 3 | 4; onClose: () => void; onBack: () => void }) => {
  const [mode, setMode] = useState<Mode>('direction');
  const [questions, setQuestions] = useState<Question[]>(() => make('direction'));
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);

  function make(m: Mode): Question[] {
    const spots = [...getMergedPlacesByGrade(grade), ...getMergedContentByCategory('heritage', grade)];
    if (m === 'direction') return buildDirectionQuestions(school, spots, COUNT).map((q) => ({ prompt: <>우리 학교에서 볼 때 <b>{q.name}</b>은(는) 어느 쪽에 있을까요?</>, options: ['동쪽', '서쪽', '남쪽', '북쪽'] as Direction[], answer: q.answer, explain: `${q.name}은(는) 학교의 ${q.answer}에 있어요. 지도에서 찾아 확인해 보세요.` }));
    if (m === 'scale') return buildScaleQuestions(COUNT).map((q) => ({ prompt: <>지도에서 <b>1cm</b>가 실제로 <b>{q.perCm}m</b>예요. 지도에서 <b>{q.cm}cm</b>이면 실제 거리는 얼마일까요?</>, options: q.options, answer: q.answer, explain: `${q.perCm}m를 ${q.cm}번 더하면 ${q.answer}예요.` }));
    if (m === 'distance') return buildDistanceQuestions(school, spots, COUNT).map((q) => ({ prompt: <>우리 학교에서 <b>{q.name}</b>까지 거리는 얼마쯤일까요?</>, options: q.options, answer: q.answer, explain: `곧은 줄로 재면 ${q.answer}쯤이에요. 길을 따라가면 더 멀어요.` }));
    return shuffle(SYMBOLS).slice(0, COUNT).map((s) => ({
      prompt: <><span className="block">이 기호는 무엇을 나타낼까요?</span><svg viewBox="0 0 60 60" className="mx-auto mt-3 h-28 w-28 rounded-xl border bg-background p-2 text-foreground" role="img" aria-label="지도 기호">{s.draw}</svg></>,
      options: shuffle([s.name, ...shuffle(SYMBOLS.filter((x) => x !== s)).slice(0, 3).map((x) => x.name)]),
      answer: s.name, explain: `이 기호는 ${s.name}이에요.`,
    }));
  }

  const start = (m: Mode) => { setMode(m); setQuestions(make(m)); setIndex(0); setPicked(null); setScore(0); };
  const q = questions[index];
  const info = MODES.find((m) => m.id === mode)!;

  return (
    <ModalShell title="🗺️ 지도 읽기 연습" onClose={onClose} onBack={onBack}>
      <div className="mb-3 grid grid-cols-4 gap-1.5">
        {MODES.map((m) => (
          <button key={m.id} type="button" aria-pressed={mode === m.id} onClick={() => start(m.id)} className={`chip justify-center ${mode === m.id ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground'}`}>{m.label}</button>
        ))}
      </div>
      <p className="mb-4 rounded-xl bg-muted/60 p-3 text-sm leading-relaxed text-foreground">💡 {info.help}</p>

      {q ? (
        <section>
          <p className="text-sm font-bold text-primary">{index + 1} / {questions.length}</p>
          <div className="my-2 text-lg leading-relaxed text-foreground">{q.prompt}</div>
          <div className="grid grid-cols-2 gap-2">
            {q.options.map((o) => {
              const right = picked && o === q.answer;
              const wrong = picked === o && o !== q.answer;
              return (
                <button key={o} type="button" disabled={!!picked} onClick={() => { setPicked(o); if (o === q.answer) setScore((s) => s + 1); }}
                  className={`min-h-[3.25rem] rounded-xl border-2 px-3 text-base font-bold text-foreground cursor-pointer disabled:cursor-default focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${right ? 'border-green-700 bg-green-50' : wrong ? 'border-red-600 bg-red-50' : 'bg-background enabled:hover:border-primary'}`}>
                  {right ? '⭕ ' : wrong ? '❌ ' : ''}{o}
                </button>
              );
            })}
          </div>
          {picked && (
            <div className="mt-3" role="status">
              <p className="text-base leading-relaxed text-foreground">{picked === q.answer ? '맞았어요! ' : '아쉬워요. '}{q.explain}</p>
              <button type="button" className="btn-main mt-3" onClick={() => { setIndex(index + 1); setPicked(null); }}>{index < questions.length - 1 ? '다음 문제' : '결과 보기'}</button>
            </div>
          )}
        </section>
      ) : (
        <section className="py-6 text-center">
          {questions.length > 0
            ? <p className="text-2xl font-extrabold text-foreground">{questions.length}문제 가운데 {score}문제를 맞혔어요!</p>
            : <p className="text-base text-foreground">이 학교 둘레에서 문제로 낼 장소를 찾지 못했어요.</p>}
          <button type="button" className="btn-main mt-4" onClick={() => start(mode)}>새 문제 풀기</button>
        </section>
      )}
    </ModalShell>
  );
};

export default MapReading;
