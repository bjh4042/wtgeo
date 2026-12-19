import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Printer } from 'lucide-react';
import { getStamps } from '@/lib/stamps';
import ModalShell from './ModalShell';

interface Props {
  grade: 3 | 4;
  schoolName: string;
  onExplore: (stampId: string) => void;
  onClose: () => void;
  onBack: () => void;
}

const Picture = ({ url, emoji, className }: { url?: string; emoji: string; className: string }) =>
  url
    ? <img src={url} alt="" referrerPolicy="no-referrer" className={`object-contain ${className}`} />
    : <span className={`flex items-center justify-center text-5xl ${className}`} aria-hidden="true">{emoji}</span>;

/** 표지 그림 (이미지 생성 AI로 만든 상상 그림) */
const Scene = ({ className }: { className: string }) => <img src="/stamps/cover.webp" alt="" className={`object-cover ${className}`} />;

const TEXT = {
  3: { title: '📔 거제 도장판', cover: '거제 탐험 도장판', how: ['거제의 이야기와 장소를 주제마다 ', ' 읽으면 도장을 찍어 줘요.'], all: '거제를 구석구석 탐험했어요!', paper: '거제 탐험증', praise: '위 어린이는 거제의 이야기와 국가유산, 인물, 장소를 찾아 읽고 도장을 모두 모았습니다.' },
  4: { title: '📔 시·군 도장 여권', cover: '경상남도 탐험 여권', how: ['시·군마다 이야기, 국가유산, 인물, 장소를 ', ' 읽으면 마스코트 도장을 찍어 줘요.'], all: '경상남도 18개 시·군을 모두 탐험했어요!', paper: '경상남도 탐험증', praise: '위 어린이는 경상남도 18개 시·군의 이야기와 국가유산, 인물을 찾아 읽고 도장을 모두 모았습니다.' },
} as const;

/** 자료를 읽으면 도장이 찍히는 책. 4학년은 시·군, 3학년은 거제 자료의 주제마다 도장이 있다. */
const StampBook = ({ grade, schoolName, onExplore, onClose, onBack }: Props) => {
  const [stamps] = useState(() => getStamps(grade));
  const text = TEXT[grade];
  const stamped = stamps.filter((s) => s.done).length;
  const complete = stamped === stamps.length;

  return (
    <ModalShell title={text.title} onClose={onClose} onBack={onBack} wide>
      <div className="relative mb-3 overflow-hidden rounded-xl border-4 border-double border-primary">
        <Scene className="block h-36 w-full sm:h-52" />
        <p className="absolute inset-x-0 top-2 text-center"><span className="rounded-full bg-white/90 px-4 py-1 text-lg font-extrabold text-[#1F5A38]">{text.cover}</span></p>
      </div>
      <p className="text-base leading-relaxed text-foreground">
        {text.how[0]}<b>3개</b>{text.how[1]}
      </p>
      <p role="status" className="mt-2 text-lg font-extrabold text-primary">도장 {stamps.length}개 가운데 {stamped}개를 모았어요.</p>
      <div className="mb-4 mt-1 h-3 overflow-hidden rounded-full bg-muted" aria-hidden="true">
        <div className="h-full rounded-full bg-primary" style={{ width: `${(stamped / stamps.length) * 100}%` }} />
      </div>

      {complete && (
        <div className="mb-4 rounded-xl border-2 border-primary bg-primary/10 p-4 text-center">
          <p className="mb-2 text-lg font-bold text-foreground">🎉 {text.all}</p>
          <button type="button" onClick={() => window.print()} className="btn-main"><Printer size={20} />탐험증 인쇄하기</button>
        </div>
      )}

      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
        {stamps.map((c) => {
          const { count, done, goal } = c;
          return (
            <li key={c.id}>
              <button type="button" onClick={() => onExplore(c.id)} aria-label={`${c.name} ${done ? '도장을 받았어요' : `${goal}개 가운데 ${count}개 읽었어요`}. 자료 보러 가기`}
                className={`flex h-full w-full flex-col items-center gap-1 rounded-xl border-2 p-2 cursor-pointer hover:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${done ? 'border-primary/50 bg-primary/5' : 'bg-background'}`}>
                <span className={`flex h-24 w-24 items-center justify-center rounded-full border-4 bg-white ${done ? '-rotate-6 border-double border-primary' : 'border-dashed border-muted-foreground/30'}`}>
                  <Picture url={c.imageUrl} emoji={c.emoji} className={`h-16 w-16 ${done ? '' : 'opacity-30 grayscale'}`} />
                </span>
                <span className="text-base font-bold text-foreground">{c.name}</span>
                <span className={`text-sm font-bold ${done ? 'text-primary' : 'text-muted-foreground'}`}>{done ? '도장 받음' : `${count} / ${goal}`}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 text-sm text-muted-foreground">도장은 이 기기에만 남아요. 여럿이 쓰는 태블릿이라면 끝난 뒤 ‘내 기록’에서 새로 시작하기를 눌러 주세요.</p>

      {/* 그림을 미리 불러 두어야 인쇄할 때 빠지지 않는다. 화면에서는 보이지 않는다. */}
      {complete && createPortal(
        <div className="print-sheet print-certificate">
          <Scene className="print-scene" />
          <p className="print-meta">{schoolName} {grade}학년 &nbsp; 반 ______ &nbsp; 이름 ______________</p>
          <h1>{text.paper}</h1>
          <p>{text.praise}</p>
          <div className="print-stamps">
            {stamps.map((c) => <div key={c.id}><Picture url={c.imageUrl} emoji={c.emoji} className="print-stamp" /><p>{c.name}</p></div>)}
          </div>
        </div>,
        document.body,
      )}
    </ModalShell>
  );
};

export default StampBook;
