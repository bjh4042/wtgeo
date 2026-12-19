import { useMemo, useState } from 'react';
import { Building2, BarChart3 } from 'lucide-react';
import { GyeongnamCity } from '@/data/gyeongnam';
import { AdminUnit, CITY_STATS, CITY_STATS_DATE, PROVINCE_STATS, STATS_SOURCE, UNIT_STATS_DATE, UnitKind } from '@/data/gyeongnamStats';

const KINDS: UnitKind[] = ['읍', '면', '동'];

const toggleClass = (active: boolean) =>
  `px-3 min-h-[36px] rounded-full text-xs font-bold cursor-pointer transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
    active ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground hover:bg-muted/70'
  }`;

/** 인구 순위, 인구밀도, 65세 이상 비율 */
export const CityFacts = ({ city, cities }: { city: GyeongnamCity; cities: GyeongnamCity[] }) => {
  const isProvince = city.id === 'gyeongnam';
  const elderlyRate = isProvince ? PROVINCE_STATS.elderlyRate : CITY_STATS[city.id]?.elderlyRate;
  const rank = cities.filter(c => c.id !== 'gyeongnam' && c.population > city.population).length + 1;
  const facts = [
    isProvince
      ? { label: '시·군 수', value: '8시 10군' }
      : { label: '경남에서 인구 순위', value: `18곳 중 ${rank}위` },
    { label: '1km²에 사는 사람', value: city.area > 0 ? `약 ${Math.round(city.population / city.area).toLocaleString()}명` : '-' },
    { label: '65세 이상', value: elderlyRate != null ? `100명 중 약 ${Math.round(elderlyRate)}명` : '-' },
  ];
  return (
    <div>
      <dl className="grid grid-cols-3 gap-2">
        {facts.map(f => (
          <div key={f.label} className="bg-muted/50 rounded-xl p-2.5 text-center">
            <dt className="text-xs text-muted-foreground">{f.label}</dt>
            <dd className="text-sm font-bold text-foreground">{f.value}</dd>
          </div>
        ))}
      </dl>
      <p className="text-xs text-muted-foreground mt-1.5">인구 기준: {CITY_STATS_DATE} (주민등록 인구)</p>
    </div>
  );
};

const UnitList = ({ units }: { units: AdminUnit[] }) => (
  <ul className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
    {units.map(u => (
      <li key={`${u.gu ?? ''}-${u.name}`} className="rounded-lg border bg-background px-2.5 py-1.5">
        <p className="text-sm font-bold text-foreground">
          {u.name} <span className="text-xs font-normal text-muted-foreground">{u.hanja}</span>
        </p>
        <p className="text-xs text-muted-foreground">{u.population.toLocaleString()}명 · {u.area}km²</p>
      </li>
    ))}
  </ul>
);

/** 시·군 아래의 읍·면·동 목록 */
export const CityUnits = ({ city }: { city: GyeongnamCity }) => {
  const [sort, setSort] = useState<'name' | 'population'>('name');
  const all = useMemo(() => CITY_STATS[city.id]?.units ?? [], [city.id]);

  const groups = useMemo(() => {
    const sorted = [...all].sort((a, b) =>
      sort === 'population' ? b.population - a.population : a.name.localeCompare(b.name, 'ko'));
    const gus = [...new Set(all.map(u => u.gu).filter((g): g is string => !!g))];
    // 창원시는 구별로, 나머지는 읍·면·동별로 묶는다.
    const result = gus.length > 0
      ? gus.map(gu => ({ title: gu, units: sorted.filter(u => u.gu === gu) }))
      : KINDS.map(kind => ({ title: kind, units: sorted.filter(u => u.kind === kind) }));
    return result.filter(g => g.units.length > 0);
  }, [all, sort]);

  if (all.length === 0) return null;
  const guCount = new Set(all.map(u => u.gu).filter(Boolean)).size;
  const summary = [
    guCount > 0 ? `${guCount}개 구` : '',
    ...KINDS.map(k => {
      const n = all.filter(u => u.kind === k).length;
      return n > 0 ? `${n}개 ${k}` : '';
    }),
  ].filter(Boolean).join(', ');

  return (
    <section className="border rounded-xl p-3" aria-label={`${city.name} 행정구역`}>
      <div className="flex items-center gap-1.5 mb-1">
        <Building2 size={16} className="text-primary" aria-hidden="true" />
        <h4 className="text-sm font-bold text-foreground">행정구역: {summary}</h4>
      </div>
      <p className="text-xs md:text-sm text-muted-foreground mb-2">
        시와 군은 읍, 면, 동으로 나누어 살림을 해요. 동은 주로 도시에, 면은 주로 농어촌에 있고, 읍은 면보다 사람이 많이 모여 사는 곳이에요.
      </p>
      <div className="flex gap-1.5 mb-2">
        <button type="button" aria-pressed={sort === 'name'} onClick={() => setSort('name')} className={toggleClass(sort === 'name')}>가나다순</button>
        <button type="button" aria-pressed={sort === 'population'} onClick={() => setSort('population')} className={toggleClass(sort === 'population')}>인구 많은 순</button>
      </div>
      <div className="space-y-3">
        {groups.map(g => (
          <div key={g.title}>
            <h5 className="text-sm font-bold text-foreground mb-1">{g.title} <span className="font-normal text-muted-foreground">{g.units.length}곳</span></h5>
            <UnitList units={g.units} />
          </div>
        ))}
      </div>
      <p className="text-xs text-muted-foreground mt-2">읍·면·동 기준: {UNIT_STATS_DATE} · 출처: {STATS_SOURCE}</p>
    </section>
  );
};

/** 경상남도 화면: 18개 시·군 인구·면적 비교 */
export const CityComparison = ({ cities, onSelect }: { cities: GyeongnamCity[]; onSelect: (city: GyeongnamCity) => void }) => {
  const [metric, setMetric] = useState<'population' | 'area'>('population');
  const rows = useMemo(
    () => cities.filter(c => c.id !== 'gyeongnam').sort((a, b) => b[metric] - a[metric]),
    [cities, metric],
  );
  const max = rows[0]?.[metric] || 1;
  return (
    <section className="border rounded-xl p-3" aria-label="18개 시·군 비교">
      <div className="flex items-center gap-1.5 mb-2">
        <BarChart3 size={16} className="text-primary" aria-hidden="true" />
        <h4 className="text-sm font-bold text-foreground">18개 시·군 비교하기</h4>
      </div>
      <div className="flex gap-1.5 mb-2">
        <button type="button" aria-pressed={metric === 'population'} onClick={() => setMetric('population')} className={toggleClass(metric === 'population')}>인구</button>
        <button type="button" aria-pressed={metric === 'area'} onClick={() => setMetric('area')} className={toggleClass(metric === 'area')}>면적</button>
      </div>
      <ol>
        {rows.map((c, i) => (
          <li key={c.id}>
            <button
              type="button"
              onClick={() => onSelect(c)}
              className="w-full flex items-center gap-2 min-h-[36px] px-1 rounded-lg text-left cursor-pointer hover:bg-muted/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span className="w-5 text-xs text-right text-muted-foreground">{i + 1}</span>
              <span className="w-24 text-sm font-medium text-foreground">{c.name}</span>
              <span className="flex-1 h-3" aria-hidden="true">
                <span className="block h-full rounded-r bg-primary" style={{ width: `${Math.max(1, (c[metric] / max) * 100)}%` }} />
              </span>
              <span className="w-24 text-xs text-right text-foreground">
                {c[metric].toLocaleString()}{metric === 'population' ? '명' : 'km²'}
              </span>
            </button>
          </li>
        ))}
      </ol>
      <p className="text-xs text-muted-foreground mt-2">
        {metric === 'population' ? `인구: ${CITY_STATS_DATE}` : `면적: ${UNIT_STATS_DATE}`} · 출처: {STATS_SOURCE}
      </p>
    </section>
  );
};
