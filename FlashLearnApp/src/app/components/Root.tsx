// @refresh reset
// Remount this route layout when its page-data hooks change in development.
import { dataRepository, errorMessage, type CatalogSet } from '../dataRepository';
import { useAuth } from '../contexts/AuthContext';
import { useFlashcards } from '../contexts/FlashcardContext';
import { usePageData } from './usePageData';
import { RefreshCw } from 'lucide-react';
import { Outlet, useLocation, useNavigate, useOutletContext } from 'react-router';
import { motion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { useSettings } from '../contexts/SettingsContext';
import type { TKey } from '../i18n';
import { Home, BookOpen, Plus, Compass, BarChart3, Trophy, Settings } from 'lucide-react';

const tabs: { path: string; label: TKey; icon: typeof Home }[] = [
  { path: '/', label: 'tab.mySets', icon: BookOpen },
  { path: '/create', label: 'tab.create', icon: Plus },
  { path: '/browse', label: 'tab.browse', icon: Compass },
  { path: '/statistics', label: 'tab.stats', icon: BarChart3 },
  { path: '/leaderboard', label: 'tab.leaders', icon: Trophy },
  { path: '/settings', label: 'tab.settings', icon: Settings },
];

export const Root = () => {
  const { t } = useSettings();
  const location = useLocation();
  const navigate = useNavigate();
  const [quizLocked, setQuizLocked] = useState(false);

  const currentTab = tabs.find(tab => tab.path === location.pathname) || tabs[0];

  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden overscroll-none bg-gradient-to-br from-blue-50 to-purple-50">
      {/* Header */}
      <header className="shrink-0 bg-white shadow-sm border-b border-gray-200 px-4 pb-4 pt-[max(1rem,env(safe-area-inset-top))] flex items-center justify-center">
        <h1 className="text-xl font-semibold text-gray-800">{t(currentTab.label)}</h1>
      </header>

      {/* Main Content Area */}
      <main className="relative min-h-0 flex-1 overflow-hidden">
        <motion.div
          key={location.pathname}
          initial={{ opacity: 1, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="h-full min-h-0 overflow-hidden"
        >
          <PageContent key={location.pathname} path={location.pathname} locked={quizLocked} setLocked={setQuizLocked} />
        </motion.div>
      </main>

      {/* Bottom Navigation */}
      {!quizLocked && <nav
        aria-label="Основная навигация"
        className="relative z-40 shrink-0 bg-white border-t border-gray-200 shadow-lg pb-[max(0.25rem,env(safe-area-inset-bottom))]"
      >
        <div className="grid grid-cols-6 gap-0">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = location.pathname === tab.path;
            
            return (
              <button
                type="button"
                key={tab.path}
                aria-label={t(tab.label)}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => navigate(tab.path)}
                className={`
                  relative min-w-0 min-h-14 touch-manipulation select-none focus-visible:ring-2 flex flex-col items-center justify-center py-2 px-0.5 transition-all duration-200
                  ${isActive ? 'text-blue-600' : 'text-gray-600'}
                  active:scale-95
                `}
              >
                {isActive && (
                  <motion.div
                    layoutId="activeTab"
                    className="absolute inset-0 bg-blue-50"
                    transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }}
                  />
                )}
                <Icon className={`w-5 h-5 mb-1 relative z-10 ${isActive ? 'stroke-[2.5]' : 'stroke-[2]'}`} />
                <span className={`relative z-10 max-w-full truncate text-[10px] leading-tight sm:text-xs ${isActive ? 'font-semibold' : 'font-medium'}`}>
                  {t(tab.label)}
                </span>
              </button>
            );
          })}
        </div>
      </nav>}
    </div>
  );
};

interface PageContext {
  setLocked: (value: boolean) => void;
  catalog: CatalogSet[];
  leaderboard: Awaited<ReturnType<typeof dataRepository.getLeaderboard>> | null;
}
export const usePageContext = () => useOutletContext<PageContext>();

function PageContent({ path, locked, setLocked }: { path: string; locked: boolean; setLocked: (value: boolean) => void }) {
  const { t } = useSettings();
  const { refreshSets, refreshResults } = useFlashcards();
  const { refreshProfile } = useAuth();
  const [catalog, setCatalog] = useState<CatalogSet[]>([]);
  const [leaderboard, setLeaderboard] = useState<PageContext['leaderboard']>(null);
  const enabled = ['/', '/browse', '/statistics', '/leaderboard', '/settings'].includes(path);
  const load = useCallback(async () => {
    if (path === '/') await refreshSets();
    if (path === '/browse') setCatalog(await dataRepository.getCatalog());
    if (path === '/statistics') await refreshResults();
    if (path === '/leaderboard') setLeaderboard(await dataRepository.getLeaderboard());
    if (path === '/settings') await refreshProfile();
  }, [path, refreshSets, refreshResults, refreshProfile]);
  const match = useCallback((mutation: string) => !locked && (
    (path === '/' && /^\/catalog\/(create|delete|save)/.test(mutation)) ||
    (path === '/browse' && mutation.startsWith('/catalog/')) ||
    ((path === '/statistics' || path === '/leaderboard') && mutation === '/user/result')
  ), [path, locked]);
  const { loading, error, refresh } = usePageData(enabled ? load : undefined, match);
  useEffect(() => {
    if (error) toast.error(errorMessage(error, t));
  }, [error, t]);
  const start = useRef<{ x: number; y: number } | null>(null);
  const [pull, setPull] = useState(0);
  const reset = () => { start.current = null; setPull(0); };
  return <div className="relative flex h-full min-h-0 flex-col overscroll-y-contain" onTouchStart={event => {
    reset();
    if (!enabled || locked || loading || event.touches.length !== 1) return;
    let node = event.target instanceof Element ? event.target : null;
    while (node) {
      if (node.scrollTop > 0) return;
      if (node === event.currentTarget) break;
      node = node.parentElement;
    }
    const touch = event.touches[0]; start.current = { x: touch.clientX, y: touch.clientY };
  }} onTouchMove={event => {
    if (!start.current || !event.touches.length) return;
    const touch = event.touches[0]; const y = touch.clientY - start.current.y;
    if (Math.abs(touch.clientX - start.current.x) > Math.max(15, y)) { reset(); return; }
    setPull(Math.max(0, Math.min(86, y * 0.55)));
  }} onTouchCancel={reset} onTouchEnd={() => {
    if (pull >= 60 && start.current && !locked) void refresh();
    reset();
  }}>
    {enabled && !locked && <>
      <div className="pointer-events-none absolute inset-x-0 top-0 z-30 flex justify-center transition-transform duration-200 motion-reduce:transition-none" style={{ transform: `translateY(${loading ? 12 : pull > 0 ? pull - 45 : -52}px)` }}>
        <div className="grid size-11 place-items-center rounded-full border border-gray-200 bg-white text-blue-700 shadow-md" role={loading ? 'status' : undefined} aria-label={loading ? t('api.loading') : undefined} aria-hidden={!loading}>
          <RefreshCw aria-hidden="true" className={`size-5 ${loading ? 'motion-safe:animate-spin' : ''}`} style={loading ? undefined : { transform: `rotate(${pull * 4}deg)` }} />
        </div>
      </div>
      {!loading && <button type="button" className="sr-only focus:not-sr-only focus:min-h-11 focus:px-4 focus-visible:ring-2" onClick={() => void refresh()}>{t('api.refresh')}</button>}
    </>}
    <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-y-contain">
      <Outlet context={{ setLocked, catalog, leaderboard } satisfies PageContext} />
    </div>
  </div>;
}
