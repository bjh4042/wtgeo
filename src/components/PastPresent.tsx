import { useState } from 'react';
import { ImagePlus } from 'lucide-react';
import { getMergedContent } from '@/data/dataManager';
import { MapContent } from '@/data/content';
import { CHANGE_SETS, TIMELINE } from '@/data/learning';
import { CITY_OPTIONS, cityOf } from '@/lib/cityFilter';
import ModalShell from './ModalShell';
import PhotoCredit from './PhotoCredit';
import PhotoCompare from './PhotoCompare';

type Tab = 'cities' | 'timeline' | 'change' | 'photo';
const TABS: { id: Tab; label: string }[] = [{ id: 'timeline', label: '📜 연표' }, { id: 'change', label: '🚗 교통과 통신' }, { id: 'photo', label: '📷 사진 비교' }];

const MyPhotos = () => {
  const [urls, setUrls] = useState<{ old?: string; now?: string }>({});
  const load = (key: 'old' | 'now', file?: File) => {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => setUrls((p) => ({ ...p, [key]: String(reader.result) }));
    reader.readAsDataURL(file);
  };
  return (
    <div className="rounded-xl border-2 border-dashed p-4">
      <h3 className="text-base font-bold text-foreground">우리가 찾은 사진으로 비교하기</h3>
      <p className="mb-3 text-sm text-muted-foreground">같은 곳을 찍은 옛날 사진과 요즘 사진을 골라요. 사진은 인터넷에 올라가지 않아요.</p>
      <div className="mb-3 flex flex-wrap gap-2">
        {([['old', '옛날 사진'], ['now', '요즘 사진']] as const).map(([key, label]) => (
          <label key={key} className="btn-soft focus-within:ring-2 focus-within:ring-primary">
            <ImagePlus size={18} />{urls[key] ? `${label} 바꾸기` : `${label} 고르기`}
            <input type="file" accept="image/*" className="sr-only" onChange={(e) => load(key, e.target.files?.[0])} />
          </label>
        ))}
      </div>
      {urls.old && urls.now && <PhotoCompare oldUrl={urls.old} newUrl={urls.now} />}
    </div>
  );
};

const CITY_TAB: { id: Tab; label: string } = { id: 'cities', label: '🏙️ 경남 곳곳' };

const PastPresent = ({ grade, onClose, onBack, onShowOnMap }: { grade: 3 | 4; onClose: () => void; onBack: () => void; onShowOnMap: (c: MapContent) => void }) => {
  const [tab, setTab] = useState<Tab>(grade === 4 ? 'cities' : 'timeline');
  const contents = getMergedContent();
  const byCity = CITY_OPTIONS.map((c) => ({ ...c, items: contents.filter((x) => x.contentType === 'pastpresent' && cityOf(x) === c.id) })).filter((c) => c.items.length > 0);
  const photos = contents.filter((c) => c.oldImageUrl && c.imageUrl);
  const mapButton = (id?: string) => {
    const item = id && contents.find((c) => c.id === id);
    return item ? <button type="button" className="btn-soft mt-2" onClick={() => onShowOnMap(item)}>지도에서 보기</button> : null;
  };

  return (
    <ModalShell title="📷 옛날과 오늘날" onClose={onClose} onBack={onBack}>
      <div className={`mb-4 grid gap-1.5 ${grade === 4 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'}`}>
        {(grade === 4 ? [CITY_TAB, ...TABS] : TABS).map((t) => <button key={t.id} type="button" aria-pressed={tab === t.id} onClick={() => setTab(t.id)} className={`chip justify-center ${tab === t.id ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground'}`}>{t.label}</button>)}
      </div>

      {tab === 'cities' && (
        <div className="space-y-4">
          {byCity.map((c) => (
            <section key={c.id}>
              <h3 className="mb-1 text-lg font-bold text-primary">{c.name}</h3>
              <ul className="space-y-2">
                {c.items.map((x) => (
                  <li key={x.id} className="rounded-xl border-2 bg-background p-3">
                    <p className="text-base font-bold text-foreground">{x.name}</p>
                    <p className="text-base leading-relaxed text-foreground">{x.description}</p>
                    {mapButton(x.id)}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      {tab === 'timeline' && (
        <ol className="ml-2 border-l-4 border-primary/30">
          {TIMELINE.map((t) => (
            <li key={t.year + t.title} className="relative pb-5 pl-5">
              <span className="absolute -left-[0.65rem] top-1.5 h-4 w-4 rounded-full border-4 border-card bg-primary" aria-hidden="true" />
              <p className="text-base font-extrabold text-primary">{t.year}</p>
              <h3 className="text-base font-bold text-foreground">{t.title}</h3>
              <p className="text-base leading-relaxed text-foreground">{t.text}</p>
              {mapButton(t.contentId)}
            </li>
          ))}
        </ol>
      )}

      {tab === 'change' && (
        <div className="space-y-5">
          {CHANGE_SETS.map((s) => (
            <section key={s.title}>
              <h3 className="mb-2 text-lg font-bold text-foreground">{s.emoji} {s.title}</h3>
              <ol className="grid gap-2 sm:grid-cols-3">
                {s.steps.map((x) => (
                  <li key={x.when} className="rounded-xl border-2 bg-background p-3">
                    <p className="text-3xl" aria-hidden="true">{x.emoji}</p>
                    <p className="text-sm font-bold text-primary">{x.when}</p>
                    <p className="text-base leading-relaxed text-foreground">{x.text}</p>
                    {mapButton(x.contentId)}
                  </li>
                ))}
              </ol>
              <p className="mt-2 rounded-xl bg-accent/25 p-3 text-base font-medium text-foreground">💬 {s.question}</p>
            </section>
          ))}
        </div>
      )}

      {tab === 'photo' && (
        <div className="space-y-5">
          {photos.map((p) => (
            <section key={p.id}>
              <h3 className="mb-2 text-lg font-bold text-foreground">{p.name}</h3>
              <PhotoCompare oldUrl={p.oldImageUrl!} newUrl={p.imageUrl!} />
              <PhotoCredit url={p.oldImageUrl} label="옛날 사진" />
              <PhotoCredit url={p.imageUrl} label="오늘날 사진" />
              {p.oldImageCaption && <p className="mt-1 text-sm text-muted-foreground">{p.oldImageCaption}</p>}
            </section>
          ))}
          <MyPhotos />
        </div>
      )}
    </ModalShell>
  );
};

export default PastPresent;
