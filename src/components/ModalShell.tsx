import { ReactNode, useCallback, useEffect, useRef } from 'react';
import { ArrowLeft, X } from 'lucide-react';
import { useModalBehavior } from '@/hooks/useModalBehavior';

interface ModalShellProps {
  title: string;
  onClose: () => void;
  onBack?: () => void;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}

/** 활동 화면이 함께 쓰는 창. 휴대폰에서는 화면을 꽉 채우고, 넓은 화면에서는 가운데에 뜬다. */
const ModalShell = ({ title, onClose, onBack, children, footer, wide }: ModalShellProps) => {
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; }, [onClose]);
  const close = useCallback(() => closeRef.current(), []);
  useModalBehavior(close);
  const boxRef = useRef<HTMLDivElement>(null);
  useEffect(() => { boxRef.current?.focus({ preventScroll: true }); }, []);

  return (
    <div className="fixed inset-0 z-[200] flex items-stretch sm:items-center justify-center bg-black/50 sm:p-4" onClick={close}>
      <div
        ref={boxRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`bg-card w-full ${wide ? 'sm:max-w-4xl' : 'sm:max-w-2xl'} sm:max-h-[calc(100dvh-2rem)] sm:rounded-2xl shadow-2xl flex flex-col outline-none`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-1 border-b px-2 py-1.5">
          {onBack && (
            <button type="button" onClick={onBack} aria-label="뒤로" className="icon-btn"><ArrowLeft size={22} /></button>
          )}
          <h2 className="flex-1 min-w-0 truncate px-2 text-lg font-bold text-foreground">{title}</h2>
          <button type="button" onClick={close} aria-label="닫기" className="icon-btn"><X size={22} /></button>
        </div>
        <div className="flex-1 overflow-auto p-4">{children}</div>
        {footer && <div className="border-t p-3">{footer}</div>}
      </div>
    </div>
  );
};

export default ModalShell;
