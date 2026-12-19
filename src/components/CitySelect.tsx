import { CITY_OPTIONS } from '@/lib/cityFilter';

/** 4학년: 경상남도 전체 또는 시·군 하나를 고른다. */
const CitySelect = ({ value, onChange, className = '' }: { value: string | null; onChange: (id: string | null) => void; className?: string }) => (
  <select value={value ?? ''} onChange={(e) => onChange(e.target.value || null)} aria-label="시·군 고르기"
    className={`min-h-[2.75rem] rounded-lg border bg-card px-2 text-base font-bold text-foreground shadow-md cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${className}`}>
    <option value="">경남 전체</option>
    {CITY_OPTIONS.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
  </select>
);

export default CitySelect;
