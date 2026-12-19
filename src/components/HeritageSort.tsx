import { useState } from 'react';
import { getMergedContentByCategory } from '@/data/dataManager';
import { MapContent } from '@/data/content';
import { HERITAGE_ANSWER, HERITAGE_KINDS, HeritageKind } from '@/data/learning';
import { shuffle } from '@/lib/mapPractice';
import ModalShell from './ModalShell';
import PhotoCredit from './PhotoCredit';

const COUNT = 8;

const HeritageSort = ({ grade, onClose, onBack, onShowOnMap }: { grade: 3 | 4; onClose: () => void; onBack: () => void; onShowOnMap: (c: MapContent) => void }) => {
  const pick = () => shuffle(getMergedContentByCategory('heritage', grade).filter((c) => HERITAGE_ANSWER[c.id])).slice(0, COUNT);
  const [items, setItems] = useState<MapContent[]>(pick);
  const [index, setIndex] = useState(0);
  const [tried, setTried] = useState<HeritageKind[]>([]);
  const [first, setFirst] = useState(0);
  const item = items[index];
  const answer = item && HERITAGE_ANSWER[item.id];
  const solved = !!answer && tried.includes(answer);

  const choose = (kind: HeritageKind) => {
    if (solved || tried.includes(kind)) return;
    if (kind === answer && tried.length === 0) setFirst((n) => n + 1);
    setTried([...tried, kind]);
  };

  return (
    <ModalShell title="🧩 국가유산 나누기" onClose={onClose} onBack={onBack}>
      {item ? (
        <section>
          <p className="text-sm font-bold text-primary">{index + 1} / {items.length}</p>
          <div className="my-3 rounded-xl border-2 bg-background p-4">
            {item.imageUrl && (
              <div className="mb-3 overflow-hidden rounded-lg">
                <img src={item.imageUrl} alt={item.name} className="h-48 w-full bg-muted object-contain" />
                <PhotoCredit url={item.imageUrl} />
              </div>
            )}
            <h3 className="text-xl font-extrabold text-foreground">{item.name}</h3>
            {solved && <p className="mt-2 text-base leading-relaxed text-foreground">{item.description}</p>}
          </div>
          <p className="mb-2 text-base font-bold text-foreground">어느 종류일까요?</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {HERITAGE_KINDS.map((k) => {
              const right = solved && k.id === answer;
              const wrong = tried.includes(k.id) && k.id !== answer;
              return (
                <button key={k.id} type="button" onClick={() => choose(k.id)} disabled={solved || wrong}
                  className={`rounded-xl border-2 p-3 text-left cursor-pointer disabled:cursor-default focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${right ? 'border-green-700 bg-green-50' : wrong ? 'border-red-600 bg-red-50' : 'bg-background enabled:hover:border-primary'}`}>
                  <span className="block text-base font-bold text-foreground">{right ? '⭕ ' : wrong ? '❌ ' : ''}{k.label}</span>
                  <span className="text-sm text-muted-foreground">{k.hint}</span>
                </button>
              );
            })}
          </div>
          <p role="status" className="mt-3 min-h-[1.5rem] text-base font-bold text-foreground">
            {solved ? '맞았어요!' : tried.length > 0 ? '이름을 다시 읽고 골라 보세요.' : ''}
          </p>
          {solved && (
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn-main" onClick={() => { setIndex(index + 1); setTried([]); }}>{index < items.length - 1 ? '다음 유산' : '결과 보기'}</button>
              <button type="button" className="btn-soft" onClick={() => onShowOnMap(item)}>지도에서 보기</button>
            </div>
          )}
        </section>
      ) : (
        <section className="py-6 text-center">
          <p className="text-2xl font-extrabold text-foreground">{items.length}개 가운데 {first}개를 한 번에 맞혔어요!</p>
          <button type="button" className="btn-main mt-4" onClick={() => { setItems(pick()); setIndex(0); setTried([]); setFirst(0); }}>다시 하기</button>
        </section>
      )}
    </ModalShell>
  );
};

export default HeritageSort;
