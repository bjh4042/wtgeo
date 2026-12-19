import { useEffect, useState } from 'react';
import { getGyeongnamCities, GyeongnamCity, GYEONGNAM_UPDATED_EVENT, loadGyeongnamEditsFromCloud } from '@/data/gyeongnam';
import { CITY_STATS, CITY_STATS_DATE, STATS_SOURCE } from '@/data/gyeongnamStats';
import ModalShell from './ModalShell';

const ROWS: { label: string; unit: string; value: (c: GyeongnamCity) => number }[] = [
  { label: '인구', unit: '명', value: (c) => c.population },
  { label: '면적', unit: 'km²', value: (c) => c.area },
  { label: '1km²에 사는 사람', unit: '명', value: (c) => Math.round(c.population / c.area) },
  { label: '100명 가운데 65세 이상', unit: '명', value: (c) => Math.round(CITY_STATS[c.id]?.elderlyRate ?? 0) },
];
const TEXTS: { label: string; key: 'nature' | 'industry' | 'culture' }[] = [
  { label: '🌳 자연환경', key: 'nature' }, { label: '🏭 특산물과 산업', key: 'industry' }, { label: '🎉 문화유산과 축제', key: 'culture' },
];

const CityCompare = ({ onClose, onBack }: { onClose: () => void; onBack: () => void }) => {
  const list = () => getGyeongnamCities().filter((c) => c.id !== 'gyeongnam');
  const [cities, setCities] = useState(list);
  const [ids, setIds] = useState<[string, string]>(['geoje', 'changwon']);
  useEffect(() => {
    const refresh = () => setCities(list());
    loadGyeongnamEditsFromCloud().then(refresh);
    window.addEventListener(GYEONGNAM_UPDATED_EVENT, refresh);
    return () => window.removeEventListener(GYEONGNAM_UPDATED_EVENT, refresh);
  }, []);
  const pair = ids.map((id) => cities.find((c) => c.id === id)!);
  const tones = ['bg-primary', 'bg-grade-4'];

  return (
    <ModalShell title="⚖️ 두 시·군 비교" onClose={onClose} onBack={onBack} wide>
      <div className="mb-4 grid grid-cols-2 gap-3">
        {pair.map((c, i) => (
          <label key={i} className="text-sm font-bold text-foreground">{i === 0 ? '첫 번째' : '두 번째'} 시·군
            <select value={c.id} onChange={(e) => setIds(i === 0 ? [e.target.value, ids[1]] : [ids[0], e.target.value])}
              className="mt-1 w-full min-h-[2.75rem] rounded-xl border-2 bg-background px-2 text-base font-bold text-foreground focus:outline-none focus:border-primary">
              {cities.map((x) => <option key={x.id} value={x.id} disabled={ids[1 - i] === x.id}>{x.name}</option>)}
            </select>
          </label>
        ))}
      </div>
      <div className="space-y-4">
        {ROWS.map((r) => {
          const values = pair.map(r.value);
          const max = Math.max(...values, 1);
          return (
            <section key={r.label} aria-label={r.label}>
              <h3 className="mb-1 text-base font-bold text-foreground">{r.label}</h3>
              {pair.map((c, i) => (
                <div key={i} className="mb-1 flex items-center gap-2">
                  <span className="w-24 text-sm font-medium text-foreground">{c.name}</span>
                  <span className="h-4 flex-1" aria-hidden="true"><span className={`block h-full rounded-r ${tones[i]}`} style={{ width: `${Math.max(1, (values[i] / max) * 100)}%` }} /></span>
                  <span className="w-28 text-right text-sm font-bold text-foreground">{values[i].toLocaleString()}{r.unit}</span>
                </div>
              ))}
            </section>
          );
        })}
        {TEXTS.map((t) => (
          <section key={t.key}>
            <h3 className="mb-1 text-base font-bold text-foreground">{t.label}</h3>
            <div className="grid gap-2 sm:grid-cols-2">
              {pair.map((c, i) => (
                <div key={i} className="rounded-xl border p-3">
                  <p className="text-sm font-bold text-primary">{c.name}</p>
                  <p className="text-base leading-relaxed text-foreground">{c.details?.[t.key] ?? '자료를 준비하고 있어요.'}</p>
                </div>
              ))}
            </div>
          </section>
        ))}
        <p className="text-sm text-muted-foreground">인구 기준: {CITY_STATS_DATE} · 출처: {STATS_SOURCE}</p>
      </div>
    </ModalShell>
  );
};

export default CityCompare;
