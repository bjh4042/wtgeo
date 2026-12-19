import { Info, X, Link2, Settings, HelpCircle, ALargeSmall } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { TextSize } from '@/lib/studentStore';
import { useState, useEffect } from 'react';
import { getSiteInfo } from '@/data/dataManager';
import { SiteInfo } from './AdminPanel';
import { CHANGELOG, newerVersion } from '@/data/changelog';

interface AppHeaderProps {
  schoolName?: string;
  onGuideOpen?: () => void;
  textSize: TextSize;
  onTextSizeChange: (size: TextSize) => void;
  onSourcesOpen?: () => void;
  onInfoOpen?: () => void;
  onPrivacyOpen: () => void;
  onAdminOpen?: () => void;
}

const AppHeader = ({ schoolName, onGuideOpen, textSize, onTextSizeChange, onSourcesOpen, onInfoOpen, onPrivacyOpen, onAdminOpen }: AppHeaderProps) => {
  const [showAbout, setShowAbout] = useState(false);
  const [aboutTab, setAboutTab] = useState<'site' | 'dev'>('site');
  const [siteInfo, setSiteInfo] = useState<SiteInfo | null>(null);

  useEffect(() => {
    setSiteInfo(getSiteInfo());
  }, [showAbout]);

  return (
    <>
      <header className="header-bar flex items-center justify-between px-3 sm:px-4 py-1.5 shadow-md relative z-50">
        <h1 className="text-xl font-extrabold tracking-tight">거제 탐험대</h1>
        <div className="flex items-center gap-1 sm:gap-2">
          {schoolName && (
            <span className="text-sm font-medium opacity-90 hidden sm:inline max-w-[10rem] md:max-w-[16rem] truncate" title={schoolName}>
              📍 {schoolName}
            </span>
          )}
          {schoolName && onSourcesOpen && (
            <button onClick={onSourcesOpen} aria-label="관련 누리집" className="w-11 h-11 rounded-full bg-white/20 flex items-center justify-center hover:bg-white/30 transition-colors cursor-pointer" title="관련 누리집">
              <Link2 size={22} />
            </button>
          )}
          <Popover>
            <PopoverTrigger asChild>
              <button type="button" aria-label="글자 크기" title="글자 크기" className="w-11 h-11 rounded-full bg-white/20 flex items-center justify-center hover:bg-white/30 transition-colors cursor-pointer">
                <ALargeSmall size={22} />
              </button>
            </PopoverTrigger>
            <PopoverContent align="end" className="z-[120] w-60 p-2">
              <p className="px-1 pb-1.5 text-sm font-bold text-foreground">글자와 버튼 크기</p>
              {([['normal', '보통'], ['large', '크게'], ['board', '전자칠판']] as const).map(([id, label]) => (
                <button key={id} type="button" aria-pressed={textSize === id} onClick={() => onTextSizeChange(id)}
                  className={`chip mb-1 w-full ${textSize === id ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground'}`}>
                  {textSize === id ? '✓ ' : ''}{label}
                </button>
              ))}
            </PopoverContent>
          </Popover>
          {onGuideOpen && (
            <button type="button" onClick={onGuideOpen} aria-label="사용 방법" title="사용 방법" className="w-11 h-11 rounded-full bg-white/20 flex items-center justify-center hover:bg-white/30 transition-colors cursor-pointer">
              <HelpCircle size={22} />
            </button>
          )}
          <button
            onClick={() => setShowAbout(true)}
            aria-label="안내 사항"
            className="w-11 h-11 rounded-full bg-white/20 flex items-center justify-center hover:bg-white/30 transition-colors cursor-pointer"
            title="안내"
          >
            <Info size={22} />
          </button>
          {onAdminOpen && (
            <button
              onClick={onAdminOpen}
              aria-label="관리자"
              className="w-11 h-11 rounded-full bg-white/20 flex items-center justify-center hover:bg-white/30 transition-colors cursor-pointer"
              title="관리자"
            >
              <Settings size={22} />
            </button>
          )}
        </div>
      </header>

      {/* 웹사이트/개발자 정보 */}
      {showAbout && siteInfo && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/50" onClick={() => setShowAbout(false)}>
          <div className="bg-card rounded-2xl p-6 max-w-md mx-4 max-h-[calc(100dvh-2rem)] overflow-y-auto shadow-2xl animate-scale-in" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-foreground">안내 사항</h2>
              <button onClick={() => setShowAbout(false)} aria-label="안내 사항 닫기" className="text-muted-foreground hover:text-foreground cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"><X size={22} /></button>
            </div>

            {/* Tabs */}
            <div className="flex border-b mb-4">
              <button
                onClick={() => setAboutTab('site')}
                aria-pressed={aboutTab === 'site'}
                className={`flex-1 py-2 text-sm font-semibold cursor-pointer transition-colors ${aboutTab === 'site' ? 'text-primary border-b-2 border-primary' : 'text-muted-foreground'}`}
              >
                웹사이트 정보
              </button>
              <button
                onClick={() => setAboutTab('dev')}
                aria-pressed={aboutTab === 'dev'}
                className={`flex-1 py-2 text-sm font-semibold cursor-pointer transition-colors ${aboutTab === 'dev' ? 'text-primary border-b-2 border-primary' : 'text-muted-foreground'}`}
              >
                개발자 정보
              </button>
            </div>

            {aboutTab === 'site' ? (
              <div className="space-y-3 text-sm">
                <div className="flex justify-between"><span className="font-semibold text-foreground">서비스 명:</span><span className="text-muted-foreground">{siteInfo.serviceName}</span></div>
                <div className="flex justify-between"><span className="font-semibold text-foreground">버전:</span><span className="text-muted-foreground">{newerVersion(siteInfo.version, CHANGELOG[0].version)}</span></div>
                <div className="flex justify-between"><span className="font-semibold text-foreground">개발 도구:</span><span className="text-muted-foreground">{siteInfo.devTool}</span></div>
                <div className="flex justify-between"><span className="font-semibold text-foreground">사용 도구:</span><span className="text-muted-foreground">{siteInfo.mapApi}</span></div>
                <div className="flex justify-between"><span className="font-semibold text-foreground">자료 출처:</span><span className="text-muted-foreground">{siteInfo.dataSource}</span></div>
                <hr className="border-border" />
                <p className="leading-relaxed text-muted-foreground">{siteInfo.siteNotice}</p>
                <button type="button" onClick={() => { setShowAbout(false); onPrivacyOpen(); }} className="btn-soft w-full justify-center">개인정보 처리방침</button>
                <details>
                  <summary className="cursor-pointer py-2 font-semibold text-foreground">버전 내역</summary>
                  {CHANGELOG.map((r) => (
                    <div key={r.version} className="mt-1 text-muted-foreground">
                      <p className="font-semibold text-foreground">{r.version} ({r.date})</p>
                      <ul className="list-disc pl-5">{r.changes.map((c) => <li key={c}>{c}</li>)}</ul>
                    </div>
                  ))}
                </details>
              </div>
            ) : (
              <div className="space-y-3 text-sm">
                <p className="text-lg font-bold text-foreground">{siteInfo.devName}</p>
                <div className="space-y-2">
                  {siteInfo.devTitle1 && <div className="p-2.5 rounded-lg bg-muted/50 text-muted-foreground">{siteInfo.devTitle1}</div>}
                  {siteInfo.devTitle2 && <div className="p-2.5 rounded-lg bg-muted/50 text-muted-foreground">{siteInfo.devTitle2}</div>}
                  {siteInfo.devTitle3 && <div className="p-2.5 rounded-lg bg-muted/50 text-muted-foreground">{siteInfo.devTitle3}</div>}
                </div>
                <hr className="border-border" />
                <p className="text-muted-foreground">
                  contact: <a href={`mailto:${siteInfo.devEmail}`} className="text-primary font-medium underline">{siteInfo.devEmail}</a>
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};

export default AppHeader;
