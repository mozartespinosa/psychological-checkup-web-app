import { useEffect, useState } from 'react';
import {
  Home,
  ClipboardCheck,
  MessageCircle,
  LineChart,
  Info,
  LifeBuoy,
  Sun,
  Moon,
} from 'lucide-react';
import type { AppView, StressLogEntry, UserRole } from './types/checkup';
import {
  appendStressEntry,
  clearStressHistory,
  loadSavedRole,
  loadSavedTheme,
  loadStressHistory,
  restoreSampleHistory,
  saveRole,
  saveTheme,
} from './utils/storage';
import { HomeView } from './components/HomeView';
import { CheckinView } from './components/CheckinView';
import { ChatView } from './components/ChatView';
import { HistoryView } from './components/HistoryView';
import { AboutView } from './components/AboutView';
import { CrisisModal } from './components/CrisisModal';

const NAV_ITEMS: Array<{ id: AppView; label: string }> = [
  { id: 'home', label: 'Home' },
  { id: 'checkin', label: 'Check-in' },
  { id: 'chat', label: 'Calm Chat' },
  { id: 'history', label: 'History' },
  { id: 'about', label: 'About' },
];

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('home');
  const [role, setRole] = useState<UserRole>(() => loadSavedRole());
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadSavedTheme());
  const [history, setHistory] = useState<StressLogEntry[]>(() =>
    loadStressHistory(loadSavedRole()),
  );
  const [isCrisisOpen, setIsCrisisOpen] = useState(false);
  const [pendingChatPrompt, setPendingChatPrompt] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  const handleSelectRole = (nextRole: UserRole) => {
    setRole(nextRole);
    saveRole(nextRole);
  };

  const handleSaveEntry = (entry: StressLogEntry) => {
    const updated = appendStressEntry(entry);
    setHistory(updated);
  };

  const handleClearData = () => {
    setHistory(clearStressHistory());
  };

  const handleRestoreSample = () => {
    setHistory(restoreSampleHistory(role));
  };

  const handleOpenChatWithPrompt = (prompt: string) => {
    setPendingChatPrompt(prompt);
    setActiveView('chat');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigate = (view: AppView) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderNavIcon = (id: AppView) => {
    switch (id) {
      case 'home':
        return <Home className="h-5 w-5" aria-hidden="true" />;
      case 'checkin':
        return <ClipboardCheck className="h-5 w-5" aria-hidden="true" />;
      case 'chat':
        return <MessageCircle className="h-5 w-5" aria-hidden="true" />;
      case 'history':
        return <LineChart className="h-5 w-5" aria-hidden="true" />;
      case 'about':
        return <Info className="h-5 w-5" aria-hidden="true" />;
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFBFD] text-slate-900 transition-colors dark:bg-[#0B1117] dark:text-slate-100">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-teal-700 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      {/* Top Navigation Bar (3-zone contract, <=56px mobile height) */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/90">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:h-16 sm:gap-8 sm:px-6">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => handleNavigate('home')}
            className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-600 dark:text-slate-50 sm:text-lg"
          >
            Psychological Check-up
          </button>

          {/* Zone 2: Clean single-line text navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`whitespace-nowrap shrink-0 border-b-2 py-1 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-600 ${
                    active
                      ? 'border-teal-600 text-teal-800 dark:border-teal-400 dark:text-teal-300'
                      : 'border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:text-slate-300 dark:hover:border-slate-700 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Theme Switch & Always-Visible "Need help now?" button */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              aria-label={
                theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
              }
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setIsCrisisOpen(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-violet-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-violet-800 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 dark:bg-violet-500 dark:text-slate-950 dark:hover:bg-violet-400 sm:px-4 sm:text-sm"
            >
              <LifeBuoy className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Need help now?</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main
        id="main-content"
        className="mx-auto max-w-6xl px-4 py-8 pb-24 sm:px-6 sm:py-10 md:pb-12"
      >
        {activeView === 'home' && (
          <HomeView
            role={role}
            onSelectRole={handleSelectRole}
            onNavigate={handleNavigate}
            history={history}
          />
        )}
        {activeView === 'checkin' && (
          <CheckinView
            role={role}
            onSelectRole={handleSelectRole}
            onSaveEntry={handleSaveEntry}
            onOpenChatWithPrompt={handleOpenChatWithPrompt}
            onShowCrisisModal={() => setIsCrisisOpen(true)}
          />
        )}
        {activeView === 'chat' && (
          <ChatView
            role={role}
            pendingPrompt={pendingChatPrompt}
            onConsumePendingPrompt={() => setPendingChatPrompt(null)}
            onShowCrisisModal={() => setIsCrisisOpen(true)}
          />
        )}
        {activeView === 'history' && (
          <HistoryView
            history={history}
            onClearData={handleClearData}
            onRestoreSampleData={handleRestoreSample}
            onStartCheckin={() => handleNavigate('checkin')}
          />
        )}
        {activeView === 'about' && <AboutView />}
      </main>

      {/* Quiet Footer */}
      <footer className="hidden border-t border-slate-200/80 py-6 text-center text-xs text-slate-500 dark:border-slate-800/80 dark:text-slate-400 md:block">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6">
          <p>
            <span>Psychological Check-up</span>
            <span aria-hidden="true" className="mx-2">·</span>
            <span>Supporting UN SDG 3: Good Health &amp; Well-being</span>
          </p>
          <p>Not a medical or emergency service. Your logs stay on this device.</p>
        </div>
      </footer>

      {/* Mobile Bottom Navigation Bar (<=60px height, thumb-friendly 44px+ targets) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-30 grid h-[60px] grid-cols-5 border-t border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/95 md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavigate(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-medium transition-colors ${
                active
                  ? 'text-teal-700 dark:text-teal-300'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              {renderNavIcon(item.id)}
              <span className="truncate max-w-full">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Crisis Modal */}
      <CrisisModal
        isOpen={isCrisisOpen}
        onClose={() => setIsCrisisOpen(false)}
      />
    </div>
  );
}
