import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarClock,
  Download,
  Globe,
  History,
  Layers,
  Radio,
  RotateCcw,
  Search,
  Settings,
} from 'lucide-react';
import { findCountryAndCompetition } from './data/competitions';
import type { CompetitionApiResponse, ParsedMatch, StandingsGroup } from './types/football';
import { exportMatchesToCsv, parseMatch } from './utils/analytics';
import { copy, type Lang } from './utils/i18n';
import { localizeTeamName } from './utils/localize';
import { CountryFlag } from './components/CountryFlag';
import { FixturesExplorer } from './components/FixturesExplorer';
import { LeaguesDirectoryPage } from './components/LeaguesDirectoryPage';
import { MatchDetailModal } from './components/MatchDetailModal';
import { SettingsPage, type ThemeMode } from './components/SettingsPage';
import { StandingsSection } from './components/StandingsSection';
import { TeamBadge } from './components/TeamBadge';

type MatchStatusFilter = 'all' | 'live' | 'upcoming' | 'finished';
type ConfidenceFilter = 'all' | 'strong' | 'uncertain';
type PageView = 'matches' | 'leagues' | 'settings';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function isWithinLast7Days(isoDate: string, nowMs: number): boolean {
  const ts = new Date(isoDate).getTime();
  if (!Number.isFinite(ts)) return false;
  return ts >= nowMs - SEVEN_DAYS_MS && ts <= nowMs + 2 * 60 * 60 * 1000;
}

function getPageFromHash(): PageView {
  if (window.location.hash === '#leagues') return 'leagues';
  if (window.location.hash === '#settings') return 'settings';
  return 'matches';
}

export default function App() {
  const [lang, setLang] = useState<Lang>(() => {
    try {
      return window.localStorage.getItem('app_lang') === 'fr' ? 'fr' : 'ar';
    } catch {
      return 'ar';
    }
  });
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      return window.localStorage.getItem('app_theme') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });
  const [activePage, setActivePage] = useState<PageView>(getPageFromHash);
  const [activeSlug, setActiveSlug] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<MatchStatusFilter>('all');
  const [confidenceFilter, setConfidenceFilter] = useState<ConfidenceFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTip, setSelectedTip] = useState('');
  const [inspectedMatch, setInspectedMatch] = useState<ParsedMatch | null>(null);
  const [inspectedStandings, setInspectedStandings] = useState<StandingsGroup[] | null>(null);

  const [globalData, setGlobalData] = useState<CompetitionApiResponse | null>(null);
  const [globalLoading, setGlobalLoading] = useState(true);
  const [globalError, setGlobalError] = useState(false);

  const [compData, setCompData] = useState<CompetitionApiResponse | null>(null);
  const [compLoading, setCompLoading] = useState(false);
  const [compError, setCompError] = useState(false);

  const t = copy[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    try {
      window.localStorage.setItem('app_lang', lang);
    } catch {
      // ignore storage quota errors
    }
  }, [lang]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      window.localStorage.setItem('app_theme', theme);
    } catch {
      // ignore storage quota errors
    }
  }, [theme]);

  useEffect(() => {
    const syncHash = () => {
      setActivePage(getPageFromHash());
    };
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, []);

  const navigateToPage = useCallback((page: PageView) => {
    setActivePage(page);
    const nextHash =
      page === 'leagues' ? '#leagues' : page === 'settings' ? '#settings' : '#overview';
    if (window.location.hash !== nextHash) {
      window.history.pushState(null, '', nextHash);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const loadGlobalMatches = useCallback(async () => {
    setGlobalLoading(true);
    setGlobalError(false);
    try {
      const res = await fetch('/api/all-matches');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const payload = (await res.json()) as CompetitionApiResponse;
      setGlobalData(payload);
    } catch {
      setGlobalError(true);
    } finally {
      setGlobalLoading(false);
    }
  }, []);

  const loadCompetition = useCallback(async (slug: string) => {
    setCompLoading(true);
    setCompError(false);
    try {
      const res = await fetch(`/api/competition?slug=${encodeURIComponent(slug)}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const payload = (await res.json()) as CompetitionApiResponse;
      setCompData(payload);
    } catch {
      setCompError(true);
    } finally {
      setCompLoading(false);
    }
  }, []);

  useEffect(() => {
    loadGlobalMatches();
  }, [loadGlobalMatches]);

  useEffect(() => {
    if (activeSlug) {
      loadCompetition(activeSlug);
    }
  }, [activeSlug, loadCompetition]);

  const activeMeta = useMemo(() => {
    if (!activeSlug) return null;
    return findCountryAndCompetition(activeSlug);
  }, [activeSlug]);

  const globalParsedMatches = useMemo(() => {
    const nowMs = Date.now();
    return (globalData?.matches ?? [])
      .map(parseMatch)
      .filter((m) => m.status !== 'Finished' || isWithinLast7Days(m.date, nowMs));
  }, [globalData]);

  const globalCounts = useMemo(() => {
    let live = 0;
    let upcoming = 0;
    let finished = 0;
    for (const m of globalParsedMatches) {
      if (m.status === 'In Play') live += 1;
      else if (m.status === 'Pending') upcoming += 1;
      else if (m.status === 'Finished') finished += 1;
    }
    return {
      all: globalParsedMatches.length,
      live,
      upcoming,
      finished,
    };
  }, [globalParsedMatches]);

  const activeData = activeSlug ? compData : globalData;
  const isLoading = activeSlug ? compLoading : globalLoading;
  const hasError = activeSlug ? compError : globalError;

  const allMatches = useMemo(() => {
    if (!activeSlug) return globalParsedMatches;
    const nowMs = Date.now();
    return (compData?.matches ?? [])
      .map(parseMatch)
      .filter((m) => m.status !== 'Finished' || isWithinLast7Days(m.date, nowMs));
  }, [activeSlug, globalParsedMatches, compData]);

  const filteredMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const nowMs = Date.now();
    return allMatches.filter((m) => {
      if (statusFilter === 'live' && m.status !== 'In Play') return false;
      if (statusFilter === 'upcoming' && m.status !== 'Pending') return false;
      if (statusFilter === 'finished') {
        if (m.status !== 'Finished' || !isWithinLast7Days(m.date, nowMs)) return false;
      }
      if (confidenceFilter !== 'all' && m.confidenceLevel !== confidenceFilter) return false;
      if (selectedTip && m.short_tip !== selectedTip) return false;
      if (q) {
        const hay = [
          m.home_team,
          m.away_team,
          localizeTeamName(m.home_team, 'ar'),
          localizeTeamName(m.away_team, 'ar'),
          localizeTeamName(m.home_team, 'fr'),
          localizeTeamName(m.away_team, 'fr'),
          m.league,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allMatches, statusFilter, confidenceFilter, selectedTip, searchQuery]);

  const standingsGroups: StandingsGroup[] =
    activeData?.standingsGroups ?? globalData?.standingsGroups ?? [];

  const hasActiveFilters = Boolean(
    searchQuery || selectedTip || statusFilter !== 'all' || confidenceFilter !== 'all'
  );

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedTip('');
    setStatusFilter('all');
    setConfidenceFilter('all');
  };

  const handleGlobalStatusSelect = (status: MatchStatusFilter) => {
    setActiveSlug(null);
    setStatusFilter(status);
    setConfidenceFilter('all');
    setSelectedTip('');
    navigateToPage('matches');
    if (globalError && !globalLoading) {
      loadGlobalMatches();
    }
  };

  const handleSelectCompetition = (slug: string) => {
    setActiveSlug(slug);
    setStatusFilter('all');
    setConfidenceFilter('all');
    setSearchQuery('');
    setSelectedTip('');
    navigateToPage('matches');
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-black text-slate-900 dark:text-zinc-100 flex flex-col transition-colors">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-xs border-b border-slate-200 dark:border-zinc-800">
        <div className="max-w-[1320px] mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-3 sm:gap-6">
          <a
            href="#overview"
            onClick={(e) => {
              e.preventDefault();
              handleGlobalStatusSelect('all');
            }}
            className="text-sm sm:text-lg font-bold tracking-tight text-slate-900 dark:text-zinc-100 whitespace-nowrap shrink-0"
          >
            {t.brand}
          </a>

          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-zinc-400">
            <button
              type="button"
              onClick={() => handleGlobalStatusSelect('all')}
              className={`inline-flex items-center gap-1.5 hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors whitespace-nowrap shrink-0 ${
                activePage === 'matches' && activeSlug === null && statusFilter === 'all'
                  ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                  : ''
              }`}
            >
              <Layers className="w-4 h-4" />
              <span>{t.statusAll}</span>
            </button>
            <button
              type="button"
              onClick={() => handleGlobalStatusSelect('live')}
              className={`inline-flex items-center gap-1.5 hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors whitespace-nowrap shrink-0 ${
                activePage === 'matches' && activeSlug === null && statusFilter === 'live'
                  ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                  : ''
              }`}
            >
              <Radio className="w-4 h-4" />
              <span>{t.statusFilterLive}</span>
            </button>
            <a
              href="#fixtures"
              onClick={(e) => {
                if (activePage !== 'matches') {
                  e.preventDefault();
                  navigateToPage('matches');
                }
              }}
              className="hover:text-slate-900 dark:hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0"
            >
              {t.navFixtures}
            </a>
          </nav>

          {/* Left-side Action Cluster in RTL: Countries Selector + Language + Export + Settings (ظبط at far left) */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 min-w-0">
            <button
              type="button"
              onClick={() => navigateToPage(activePage === 'leagues' ? 'matches' : 'leagues')}
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 max-w-[38vw] sm:max-w-none ${
                activePage === 'leagues'
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-white dark:bg-zinc-900 text-slate-800 dark:text-zinc-100 border-slate-200 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-800'
              }`}
              title={t.samePageCountriesIcon}
            >
              <Globe
                className={`w-3.5 h-3.5 shrink-0 ${
                  activePage === 'leagues'
                    ? 'text-emerald-100'
                    : 'text-emerald-700 dark:text-emerald-400'
                }`}
              />
              <span className="truncate">{t.samePageCountriesIcon}</span>
            </button>

            <button
              type="button"
              onClick={() => setLang(lang === 'ar' ? 'fr' : 'ar')}
              className="px-2.5 sm:px-3 py-2 text-xs font-medium text-slate-700 dark:text-zinc-200 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {t.langToggle}
            </button>

            <button
              type="button"
              onClick={() => exportMatchesToCsv(filteredMatches)}
              className="hidden md:inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-zinc-800 hover:bg-slate-800 dark:hover:bg-zinc-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t.exportCsv}</span>
            </button>

            <button
              type="button"
              onClick={() => navigateToPage(activePage === 'settings' ? 'matches' : 'settings')}
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                activePage === 'settings'
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-white dark:bg-zinc-900 text-slate-800 dark:text-zinc-100 border-slate-200 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-800'
              }`}
            >
              <Settings
                className={`w-3.5 h-3.5 shrink-0 ${
                  activePage === 'settings'
                    ? 'text-emerald-100'
                    : 'text-emerald-700 dark:text-emerald-400'
                }`}
              />
              <span>{t.settingsBtn}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1320px] w-full mx-auto px-4 sm:px-6 py-6 space-y-8">
        {activePage === 'leagues' ? (
          <LeaguesDirectoryPage
            activeSlug={activeSlug}
            onSelectCompetition={(slug) => setActiveSlug(slug)}
            onSelectAllGlobal={() => handleGlobalStatusSelect('all')}
            onBackToMain={() => navigateToPage('matches')}
            onInspectMatch={(match, scopedStandings) => {
              setInspectedStandings(scopedStandings);
              setInspectedMatch(match);
            }}
            lang={lang}
          />
        ) : activePage === 'settings' ? (
          <SettingsPage
            lang={lang}
            onChangeLang={setLang}
            theme={theme}
            onChangeTheme={setTheme}
            onBackToMain={() => navigateToPage('matches')}
          />
        ) : (
          <>
            {/* Primary 4 Global Status Icons */}
            <section
              aria-label={t.globalScopeTitle}
              className="grid grid-cols-2 lg:grid-cols-4 gap-3"
            >
              {/* 1. All Matches Icon */}
              <button
                type="button"
                onClick={() => handleGlobalStatusSelect('all')}
                className={`p-3.5 rounded-xl border text-start transition-colors flex items-center justify-between gap-3 ${
                  activeSlug === null && statusFilter === 'all'
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 border-slate-200 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-900'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Layers
                    className={`w-5 h-5 shrink-0 ${
                      activeSlug === null && statusFilter === 'all'
                        ? 'text-emerald-100'
                        : 'text-emerald-700 dark:text-emerald-400'
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-bold truncate">{t.statusAll}</div>
                    <div
                      className={`text-[11px] truncate ${
                        activeSlug === null && statusFilter === 'all'
                          ? 'text-emerald-100'
                          : 'text-slate-500 dark:text-zinc-400'
                      }`}
                    >
                      {t.statusAllSub}
                    </div>
                  </div>
                </div>
                <span
                  className={`text-sm font-mono tabular-nums font-bold shrink-0 ${
                    activeSlug === null && statusFilter === 'all'
                      ? 'text-white'
                      : 'text-slate-900 dark:text-zinc-100'
                  }`}
                >
                  {globalLoading && !globalData ? '…' : globalCounts.all}
                </span>
              </button>

              {/* 2. Live Matches Only Icon */}
              <button
                type="button"
                onClick={() => handleGlobalStatusSelect('live')}
                className={`p-3.5 rounded-xl border text-start transition-colors flex items-center justify-between gap-3 ${
                  activeSlug === null && statusFilter === 'live'
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 border-slate-200 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-900'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Radio
                    className={`w-5 h-5 shrink-0 ${
                      activeSlug === null && statusFilter === 'live'
                        ? 'text-emerald-100'
                        : 'text-emerald-700 dark:text-emerald-400'
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-bold truncate">
                      {t.statusFilterLive}
                    </div>
                    <div
                      className={`text-[11px] truncate ${
                        activeSlug === null && statusFilter === 'live'
                          ? 'text-emerald-100'
                          : 'text-slate-500 dark:text-zinc-400'
                      }`}
                    >
                      {t.statusFilterLiveSub}
                    </div>
                  </div>
                </div>
                <span
                  className={`text-sm font-mono tabular-nums font-bold shrink-0 ${
                    activeSlug === null && statusFilter === 'live'
                      ? 'text-white'
                      : 'text-emerald-700 dark:text-emerald-400'
                  }`}
                >
                  {globalLoading && !globalData ? '…' : globalCounts.live}
                </span>
              </button>

              {/* 3. Upcoming Matches Only Icon */}
              <button
                type="button"
                onClick={() => handleGlobalStatusSelect('upcoming')}
                className={`p-3.5 rounded-xl border text-start transition-colors flex items-center justify-between gap-3 ${
                  activeSlug === null && statusFilter === 'upcoming'
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 border-slate-200 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-900'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <CalendarClock
                    className={`w-5 h-5 shrink-0 ${
                      activeSlug === null && statusFilter === 'upcoming'
                        ? 'text-emerald-100'
                        : 'text-blue-700 dark:text-blue-400'
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-bold truncate">
                      {t.statusFilterUpcoming}
                    </div>
                    <div
                      className={`text-[11px] truncate ${
                        activeSlug === null && statusFilter === 'upcoming'
                          ? 'text-emerald-100'
                          : 'text-slate-500 dark:text-zinc-400'
                      }`}
                    >
                      {t.statusFilterUpcomingSub}
                    </div>
                  </div>
                </div>
                <span
                  className={`text-sm font-mono tabular-nums font-bold shrink-0 ${
                    activeSlug === null && statusFilter === 'upcoming'
                      ? 'text-white'
                      : 'text-blue-700 dark:text-blue-400'
                  }`}
                >
                  {globalLoading && !globalData ? '…' : globalCounts.upcoming}
                </span>
              </button>

              {/* 4. Finished Last 7 Days Only Icon */}
              <button
                type="button"
                onClick={() => handleGlobalStatusSelect('finished')}
                className={`p-3.5 rounded-xl border text-start transition-colors flex items-center justify-between gap-3 ${
                  activeSlug === null && statusFilter === 'finished'
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 border-slate-200 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-900'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <History
                    className={`w-5 h-5 shrink-0 ${
                      activeSlug === null && statusFilter === 'finished'
                        ? 'text-emerald-100'
                        : 'text-slate-600 dark:text-zinc-400'
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-bold truncate">
                      {t.statusFilterFinished}
                    </div>
                    <div
                      className={`text-[11px] truncate ${
                        activeSlug === null && statusFilter === 'finished'
                          ? 'text-emerald-100'
                          : 'text-slate-500 dark:text-zinc-400'
                      }`}
                    >
                      {t.statusFilterFinishedSub}
                    </div>
                  </div>
                </div>
                <span
                  className={`text-sm font-mono tabular-nums font-bold shrink-0 ${
                    activeSlug === null && statusFilter === 'finished'
                      ? 'text-white'
                      : 'text-slate-700 dark:text-zinc-300'
                  }`}
                >
                  {globalLoading && !globalData ? '…' : globalCounts.finished}
                </span>
              </button>
            </section>

            {/* Active Scope Header */}
            <section id="overview" className="space-y-6">
              {activeSlug && activeMeta ? (
                <div className="space-y-4">
                  <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                    <div className="space-y-2 max-w-3xl">
                      <div className="flex items-center gap-3">
                        <CountryFlag code={activeMeta.country.flagCode} size="lg" />
                        <TeamBadge
                          src={compData?.leagueLogo || activeMeta.competition.logo}
                          teamName={
                            lang === 'ar'
                              ? activeMeta.competition.nameAr
                              : activeMeta.competition.nameFr
                          }
                          size="md"
                          kind={activeMeta.competition.kind}
                        />
                        <span className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                          {lang === 'ar'
                            ? activeMeta.country.nameAr
                            : activeMeta.country.nameFr}
                        </span>
                        {compData?.seasonDisplay && (
                          <>
                            <span className="text-slate-300 dark:text-zinc-700">·</span>
                            <span className="text-xs font-mono text-slate-500 dark:text-zinc-400">
                              {compData.seasonDisplay}
                            </span>
                          </>
                        )}
                      </div>

                      <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-zinc-100 [text-wrap:balance]">
                        {lang === 'ar'
                          ? activeMeta.competition.nameAr
                          : activeMeta.competition.nameFr}
                      </h1>
                      <p className="text-sm text-slate-600 dark:text-zinc-400 leading-relaxed">
                        {t.heroSubtitle}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleGlobalStatusSelect('all')}
                        className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-emerald-800 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 rounded-lg transition-colors whitespace-nowrap shrink-0"
                      >
                        <Layers className="w-4 h-4" />
                        <span>{t.allGlobalScopeBtn}</span>
                      </button>

                      <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-zinc-400">
                        {t.showingCount}{' '}
                        <strong className="text-slate-900 dark:text-zinc-100">
                          {filteredMatches.length}
                        </strong>{' '}
                        {t.ofCount} {allMatches.length} {t.matchesUnit}
                      </span>
                    </div>
                  </div>

                  {/* Divisions & Cups under Selected Country */}
                  {activeMeta.country.competitions.length > 1 && (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-medium text-slate-500 dark:text-zinc-400 me-1">
                        {t.divisionsLabel}
                      </span>
                      {activeMeta.country.competitions.map((div) => {
                        const active = div.slug === activeSlug;
                        return (
                          <button
                            key={div.slug}
                            type="button"
                            onClick={() => handleSelectCompetition(div.slug)}
                            className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                              active
                                ? 'bg-slate-900 dark:bg-emerald-700 text-white border-slate-900 dark:border-emerald-700'
                                : 'bg-white dark:bg-zinc-900 text-slate-700 dark:text-zinc-200 border-slate-200 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-800'
                            }`}
                          >
                            <TeamBadge
                              src={div.logo}
                              teamName={lang === 'ar' ? div.nameAr : div.nameFr}
                              size="sm"
                              kind={div.kind}
                            />
                            <span>{lang === 'ar' ? div.nameAr : div.nameFr}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                  <div className="space-y-1.5 max-w-3xl">
                    <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-zinc-100 [text-wrap:balance]">
                      {t.globalScopeTitle}
                    </h1>
                    <p className="text-sm text-slate-600 dark:text-zinc-400 leading-relaxed">
                      {t.globalScopeSubtitle}
                    </p>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-zinc-400 shrink-0">
                    {t.showingCount}{' '}
                    <strong className="text-slate-900 dark:text-zinc-100">
                      {filteredMatches.length}
                    </strong>{' '}
                    {t.ofCount} {allMatches.length} {t.matchesUnit}
                  </span>
                </div>
              )}

              {hasError && (
                <div className="bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 rounded-xl px-4 py-2.5 flex items-center justify-between gap-4 text-xs text-amber-900 dark:text-amber-200">
                  <span>{t.laLigaFetchError}</span>
                  <button
                    type="button"
                    onClick={() =>
                      activeSlug ? loadCompetition(activeSlug) : loadGlobalMatches()
                    }
                    className="font-semibold underline underline-offset-2 whitespace-nowrap shrink-0"
                  >
                    {t.retryFetch}
                  </button>
                </div>
              )}

              {/* Workspace Filter Toolbar */}
              <div className="bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl p-3 flex flex-wrap items-center gap-3">
                <div className="inline-flex flex-wrap items-center p-1 bg-slate-100 dark:bg-zinc-900 rounded-lg border border-slate-200 dark:border-zinc-800 gap-1">
                  {(
                    [
                      { id: 'all', label: t.statusAll },
                      { id: 'live', label: t.statusFilterLive },
                      { id: 'upcoming', label: t.statusFilterUpcoming },
                      { id: 'finished', label: t.statusFilterFinished },
                    ] as const
                  ).map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setStatusFilter(st.id)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        statusFilter === st.id
                          ? 'bg-white dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 shadow-xs'
                          : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>

                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-4 h-4 text-slate-400 dark:text-zinc-500 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t.searchPlaceholder}
                    className="w-full ps-9 pe-3 py-2 text-xs bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600 text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500"
                  />
                </div>

                <div className="inline-flex items-center p-1 bg-slate-100 dark:bg-zinc-900 rounded-lg border border-slate-200 dark:border-zinc-800">
                  {(['', '1X', 'X2', '1', '2'] as const).map((tip) => (
                    <button
                      key={tip || 'all'}
                      type="button"
                      onClick={() => setSelectedTip(tip)}
                      className={`px-2.5 py-1 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        selectedTip === tip
                          ? 'bg-white dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 shadow-xs'
                          : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100'
                      }`}
                    >
                      {tip === '' ? t.allTips : tip}
                    </button>
                  ))}
                </div>

                <div className="inline-flex items-center p-1 bg-slate-100 dark:bg-zinc-900 rounded-lg border border-slate-200 dark:border-zinc-800 gap-1">
                  {(
                    [
                      { id: 'all', label: t.confidenceFilterAll, dot: null },
                      { id: 'strong', label: t.confidenceFilterStrong, dot: 'glow-dot-strong' },
                      {
                        id: 'uncertain',
                        label: t.confidenceFilterUncertain,
                        dot: 'glow-dot-uncertain',
                      },
                    ] as const
                  ).map((cf) => (
                    <button
                      key={cf.id}
                      type="button"
                      onClick={() => setConfidenceFilter(cf.id)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        confidenceFilter === cf.id
                          ? 'bg-white dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 shadow-xs'
                          : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100'
                      }`}
                    >
                      {cf.dot && (
                        <span aria-hidden="true" className={`w-2 h-2 rounded-full ${cf.dot}`} />
                      )}
                      <span>{cf.label}</span>
                    </button>
                  ))}
                </div>

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-zinc-200 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-900 rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{t.clearFilters}</span>
                  </button>
                )}
              </div>
            </section>

            {/* Match Schedule with Date, Exact Time, Live/Finished/Upcoming Status & Score */}
            <FixturesExplorer
              matches={filteredMatches}
              isLoading={isLoading}
              onResetFilters={resetFilters}
              onInspectMatch={setInspectedMatch}
              lang={lang}
            />

            {/* Competition Standings & Groups */}
            {activeSlug && (
              <StandingsSection
                groups={standingsGroups}
                isLoading={isLoading}
                onSelectTeam={(teamDisplay) => setSearchQuery(teamDisplay)}
                lang={lang}
              />
            )}
          </>
        )}
      </main>

      <footer className="border-t border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 mt-12">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500 dark:text-zinc-400">
          <span>
            {lang === 'ar'
              ? 'مرصد التوقعات العالمي — الدوريات الوطنية، الكؤوس، البطولات القارية وكأس العالم.'
              : 'Observatoire Mondial du Football — Ligues nationales, Coupes, Tournois continentaux et Coupe du Monde.'}
          </span>
          <span className="font-mono tabular-nums">
            {activeData?.todayDate ?? new Date().toISOString().slice(0, 10)}
          </span>
        </div>
      </footer>

      <MatchDetailModal
        match={inspectedMatch}
        standingsGroups={inspectedStandings ?? standingsGroups}
        onClose={() => {
          setInspectedMatch(null);
          setInspectedStandings(null);
        }}
        lang={lang}
      />
    </div>
  );
}
