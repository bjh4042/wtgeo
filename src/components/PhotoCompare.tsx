import { useState } from 'react';

/** 옛 사진과 지금 사진을 겹쳐 놓고 밀어서 비교한다. 손가락, 마우스, 방향키로 움직일 수 있다. */
const PhotoCompare = ({ oldUrl, newUrl, oldLabel = '옛날', newLabel = '오늘날' }: { oldUrl: string; newUrl: string; oldLabel?: string; newLabel?: string }) => {
  const [pos, setPos] = useState(50);
  return (
    <div className="relative aspect-[4/3] w-full select-none overflow-hidden rounded-xl border bg-muted">
      <img src={newUrl} alt={newLabel} className="absolute inset-0 h-full w-full object-cover" draggable={false} />
      <img src={oldUrl} alt={oldLabel} className="absolute inset-0 h-full w-full object-cover" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }} draggable={false} />
      <span className="absolute left-2 top-2 rounded-full bg-black/70 px-3 py-1 text-sm font-bold text-white">{oldLabel}</span>
      <span className="absolute right-2 top-2 rounded-full bg-black/70 px-3 py-1 text-sm font-bold text-white">{newLabel}</span>
      <div className="pointer-events-none absolute inset-y-0 w-1 -translate-x-1/2 bg-white shadow" style={{ left: `${pos}%` }}>
        <span className="absolute left-1/2 top-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-lg font-bold text-black shadow-lg" aria-hidden="true">↔</span>
      </div>
      <input type="range" min={0} max={100} value={pos} onChange={(e) => setPos(Number(e.target.value))} aria-label="옛날과 오늘날 사진을 밀어서 비교" className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0" />
    </div>
  );
};

export default PhotoCompare;
