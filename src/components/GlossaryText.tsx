import { useMemo } from 'react';
import { splitGlossary } from '@/data/learning';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

/** 어려운 낱말에 점선을 긋고, 누르면 쉬운 뜻을 보여 준다. */
const GlossaryText = ({ text }: { text: string }) => {
  const parts = useMemo(() => splitGlossary(text), [text]);
  return (
    <>
      {parts.map((p, i) => p.meaning ? (
        <Popover key={i}>
          <PopoverTrigger asChild>
            <button type="button" aria-label={`${p.text} 뜻 보기`} className="inline font-semibold text-foreground underline decoration-dotted decoration-2 decoration-primary underline-offset-4 cursor-pointer rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
              {p.text}
            </button>
          </PopoverTrigger>
          <PopoverContent className="z-[300] w-64 p-3" side="top">
            <p className="text-base font-bold text-foreground">{p.text}</p>
            <p className="mt-1 text-sm leading-relaxed text-foreground">{p.meaning}</p>
          </PopoverContent>
        </Popover>
      ) : <span key={i}>{p.text}</span>)}
    </>
  );
};

export default GlossaryText;
