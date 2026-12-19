import { useState } from 'react';
import ModalShell from './ModalShell';

const PAGES = [
  { emoji: '🗺️', title: '찾기', text: '위쪽에서 장소, 옛이야기, 국가유산을 눌러 지도에 표시해요. 이름을 알면 검색해도 돼요.' },
  { emoji: '⭐', title: '읽고 담기', text: '지도에서 이름표를 누르면 설명이 나와요. 밑줄 친 낱말을 누르면 쉬운 뜻이 나오고, 별을 누르면 내 코스에 담겨요.' },
  { emoji: '🎒', title: '활동하기', text: '‘활동’에서 미션과 놀이를 골라요. 쓴 활동지는 ‘내 기록’에 모이고, 인쇄할 수 있어요.' },
];

const WelcomeGuide = ({ onClose }: { onClose: () => void }) => {
  const [page, setPage] = useState(0);
  const last = page === PAGES.length - 1;
  const p = PAGES[page];
  return (
    <ModalShell title="🧭 사용 방법" onClose={onClose} footer={
      <div className="flex items-center justify-between gap-2">
        <button type="button" className="btn-soft" onClick={page === 0 ? onClose : () => setPage(page - 1)}>{page === 0 ? '건너뛰기' : '이전'}</button>
        <span className="text-sm font-medium text-muted-foreground" role="status">{page + 1} / {PAGES.length}</span>
        <button type="button" className="btn-main" onClick={last ? onClose : () => setPage(page + 1)}>{last ? '시작하기' : '다음'}</button>
      </div>
    }>
      <div className="py-6 text-center">
        <p className="text-6xl" aria-hidden="true">{p.emoji}</p>
        <h3 className="mt-4 text-2xl font-extrabold text-foreground">{page + 1}. {p.title}</h3>
        <p className="mx-auto mt-2 max-w-md break-keep text-lg leading-relaxed text-foreground">{p.text}</p>
      </div>
    </ModalShell>
  );
};

export default WelcomeGuide;
