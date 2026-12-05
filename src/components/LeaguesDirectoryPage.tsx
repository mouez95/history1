import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CalendarClock,
  CalendarX2,
  Clock,
  Globe,
  History,
  Layers,
  Radio,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import {
  GLOBAL_DIRECTORY,
  type CompetitionDef,
  type CountryGroupDef,
} from '../data/competitions';
import type {
  CompetitionApiResponse,
  ParsedMatch,
  StandingsGroup,
  TeamStanding,
} from '../types/football';
import { formatKickoffTime, parseMatch } from '../utils/analytics';
import { copy, type Lang } from '../utils/i18n';
import { localizeTeamName } from '../utils/localize';
import { ConfidenceSignal } from './ConfidenceSignal';
import { CountryFlag } from './CountryFlag';
import { StandingsSection } from './StandingsSection';
import { TeamBadge } from './TeamBadge';

interface LeaguesDirectoryPageProps {
  activeSlug: string | null;
  onSelectCompetition?: (slug: string) => void;
  onSelectAllGlobal?: () => void;
  onBackToMain?: () => void;
  onInspectMatch: (match: ParsedMatch, standingsGroups: StandingsGroup[]) => void;
  lang: Lang;
}

interface FlattenedCompetition {
  country: CountryGroupDef;
  competition: CompetitionDef;
}

type InlineScope =
  | { kind: 'country'; country: CountryGroupDef }
  | { kind: 'competition'; country: CountryGroupDef; competition: CompetitionDef };

type ScopeStatusFilter = 'all' | 'live' | 'upcoming' | 'finished';

const INLINE_PAGE_STEP = 36;
const CLIENT_COMP_TTL_MS = 60_000;

function normalizeSearchText(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .trim();
}

export function LeaguesDirectoryPage({
  activeSlug,
  onSelectCompetition,
  onSelectAllGlobal,
  onBackToMain,
  onInspectMatch,
  lang,
}: LeaguesDirectoryPageProps) {
  const t = copy[lang];
  const [query, setQuery] = useState('');
  const [selectedCountryId, setSelectedCountryId] = useState<string>('all');

  const [inlineScope, setInlineScope] = useState<InlineScope | null>(null);
  const [statusFilter, setStatusFilter] = useState<ScopeStatusFilter>('all');
  const [teamFilterQuery, setTeamFilterQuery] = useState<string>('');
  const [scopeMatches, setScopeMatches] = useState<ParsedMatch[]>([]);
  const [scopeStandings, setScopeStandings] = useState<StandingsGroup[]>([]);
  const [scopeLoading, setScopeLoading] = useState(false);
  const [scopeError, setScopeError] = useState(false);
  const [visibleCount, setVisibleCount] = useState(INLINE_PAGE_STEP);

  const matchesPanelRef = useRef<HTMLDivElement | null>(null);
  const compCacheRef = useRef<Map<string, { fetchedAt: number; payload: CompetitionApiResponse }>>(
    new Map()
  );
  const requestSeqRef = useRef(0);

  const fetchCompCached = useCallback(async (slug: string): Promise<CompetitionApiResponse> => {
    const cached = compCacheRef.current.get(slug);
    const now = Date.now();
    if (cached && now - cached.fetchedAt < CLIENT_COMP_TTL_MS) {
      return cached.payload;
    }
    const res = await fetch(`/api/competition?slug=${encodeURIComponent(slug)}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const payload = (await res.json()) as CompetitionApiResponse;
    compCacheRef.current.set(slug, { fetchedAt: now, payload });
    return payload;
  }, []);

  const loadScopeMatches = useCallback(
    async (scope: InlineScope) => {
      const reqId = ++requestSeqRef.current;
      setScopeLoading(true);
      setScopeError(false);
      setVisibleCount(INLINE_PAGE_STEP);

      const slugs =
        scope.kind === 'country'
          ? scope.country.competitions.map((c) => c.slug)
          : [scope.competition.slug];

      try {
        const settled = await Promise.allSettled(slugs.map((s) => fetchCompCached(s)));
        if (reqId !== requestSeqRef.current) return;

        const fulfilled = settled
          .filter((r): r is PromiseFulfilledResult<CompetitionApiResponse> => r.status === 'fulfilled')
          .map((r) => r.value);

        if (fulfilled.length === 0) {
          setScopeMatches([]);
          setScopeStandings([]);
          setScopeError(true);
          return;
        }

        const dedupedMap = new Map<number, ParsedMatch>();
        const mergedStandings: StandingsGroup[] = [];

        for (const payload of fulfilled) {
          for (const raw of payload.matches ?? []) {
            const parsed = parseMatch(raw);
            if (
              parsed.status !== 'In Play' &&
              parsed.status !== 'Pending' &&
              parsed.status !== 'Finished'
            ) {
              continue;
            }
            if (!dedupedMap.has(parsed.fixture_id)) {
              dedupedMap.set(parsed.fixture_id, parsed);
            }
          }
          if (payload.standingsGroups?.length) {
            mergedStandings.push(...payload.standingsGroups);
          }
        }

        // Order: Live first, Upcoming soonest, Finished newest
        const sorted = Array.from(dedupedMap.values()).sort((a, b) => {
          const rank = (s: string) => (s === 'In Play' ? 0 : s === 'Pending' ? 1 : 2);
          const ra = rank(a.status);
          const rb = rank(b.status);
          if (ra !== rb) return ra - rb;
          const ta = new Date(a.date).getTime() || 0;
          const tb = new Date(b.date).getTime() || 0;
          return ra === 2 ? tb - ta : ta - tb;
        });

        setScopeMatches(sorted);
        setScopeStandings(mergedStandings);
      } catch {
        if (reqId !== requestSeqRef.current) return;
        setScopeMatches([]);
        setScopeStandings([]);
        setScopeError(true);
      } finally {
        if (reqId === requestSeqRef.current) {
          setScopeLoading(false);
        }
      }
    },
    [fetchCompCached]
  );

  useEffect(() => {
    if (!inlineScope) return;
    void loadScopeMatches(inlineScope);
  }, [inlineScope, loadScopeMatches]);

  const scrollToMatchesPanel = () => {
    window.requestAnimationFrame(() => {
      matchesPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const selectCountryInline = (country: CountryGroupDef) => {
    setSelectedCountryId(country.id);
    setStatusFilter('all');
    setTeamFilterQuery('');
    setInlineScope({ kind: 'country', country });
    scrollToMatchesPanel();
  };

  const selectCompetitionInline = (country: CountryGroupDef, competition: CompetitionDef) => {
    setStatusFilter('all');
    setTeamFilterQuery('');
    setInlineScope({ kind: 'competition', country, competition });
    onSelectCompetition?.(competition.slug);
    scrollToMatchesPanel();
  };

  const clearInlineScope = () => {
    requestSeqRef.current += 1;
    setInlineScope(null);
    setTeamFilterQuery('');
    setScopeMatches([]);
    setScopeStandings([]);
    setScopeError(false);
  };

  const scopeCounts = useMemo(() => {
    let live = 0;
    let upcoming = 0;
    let finished = 0;
    for (const m of scopeMatches) {
      if (m.status === 'In Play') live += 1;
      else if (m.status === 'Pending') upcoming += 1;
      else if (m.status === 'Finished') finished += 1;
    }
    return {
      all: scopeMatches.length,
      live,
      upcoming,
      finished,
    };
  }, [scopeMatches]);

  const teamStandingMap = useMemo(() => {
    const map = new Map<string, TeamStanding>();
    for (const grp of scopeStandings) {
      for (const entry of grp.entries) {
        map.set(normalizeSearchText(entry.name), entry);
        map.set(normalizeSearchText(localizeTeamName(entry.name, 'ar')), entry);
        map.set(normalizeSearchText(localizeTeamName(entry.name, 'fr')), entry);
      }
    }
    return map;
  }, [scopeStandings]);

  const displayedMatches = useMemo(() => {
    const tq = normalizeSearchText(teamFilterQuery);
    return scopeMatches.filter((m) => {
      if (statusFilter === 'live' && m.status !== 'In Play') return false;
      if (statusFilter === 'upcoming' && m.status !== 'Pending') return false;
      if (statusFilter === 'finished' && m.status !== 'Finished') return false;
      if (tq) {
        const hay = normalizeSearchText(
          `${m.home_team} ${m.away_team} ${localizeTeamName(m.home_team, 'ar')} ${localizeTeamName(m.away_team, 'ar')} ${localizeTeamName(m.home_team, 'fr')} ${localizeTeamName(m.away_team, 'fr')}`
        );
        if (!hay.includes(tq)) return false;
      }
      return true;
    });
  }, [scopeMatches, statusFilter, teamFilterQuery]);

  const visibleMatches = useMemo(
    () => displayedMatches.slice(0, visibleCount),
    [displayedMatches, visibleCount]
  );

  const totalCompetitions = useMemo(
    () => GLOBAL_DIRECTORY.reduce((acc, c) => acc + c.competitions.length, 0),
    []
  );

  const filteredCountries = useMemo(() => {
    const q = normalizeSearchText(query);
    return GLOBAL_DIRECTORY.map((country) => {
      if (selectedCountryId !== 'all' && country.id !== selectedCountryId) return null;

      const countryMatches =
        !q ||
        normalizeSearchText(country.nameAr).includes(q) ||
        normalizeSearchText(country.nameFr).includes(q);

      const comps = country.competitions.filter((comp) => {
        if (countryMatches) return true;
        return (
          normalizeSearchText(comp.nameAr).includes(q) ||
          normalizeSearchText(comp.nameFr).includes(q)
        );
      });

      if (comps.length === 0) return null;
      return { ...country, competitions: comps };
    }).filter((x): x is CountryGroupDef => x !== null);
  }, [query, selectedCountryId]);

  const domesticCountryGroups = useMemo(() => {
    return filteredCountries
      .map((country) => ({
        ...country,
        competitions: country.competitions.filter(
          (c) => c.kind === 'league' || c.kind === 'cup'
        ),
      }))
      .filter((c) => c.competitions.length > 0);
  }, [filteredCountries]);

  const continentalItems = useMemo<FlattenedCompetition[]>(() => {
    const items: FlattenedCompetition[] = [];
    for (const country of filteredCountries) {
      for (const competition of country.competitions) {
        if (competition.kind === 'continental' || competition.kind === 'worldcup') {
          items.push({ country, competition });
        }
      }
    }
    return items;
  }, [filteredCountries]);

  const visibleCompCount = useMemo(
    () => filteredCountries.reduce((acc, c) => acc + c.competitions.length, 0),
    [filteredCountries]
  );

  const kindLabel = (kind: CompetitionDef['kind']) => {
    if (kind === 'worldcup') return t.kindWorldCup;
    if (kind === 'continental') return t.kindContinental;
    if (kind === 'cup') return t.kindCup;
    return t.kindLeague;
  };

  const regionLabel = (region: CountryGroupDef['region']) => {
    if (region === 'world') return t.regionWorld;
    if (region === 'arab') return t.regionArab;
    if (region === 'africa') return t.regionAfrica;
    if (region === 'europe') return t.regionEurope;
    if (region === 'americas') return t.regionAmericas;
    return t.regionAsia;
  };

  const hasFilters = Boolean(query || selectedCountryId !== 'all');

  const resetAll = () => {
    setQuery('');
    setSelectedCountryId('all');
    clearInlineScope();
  };

  const renderStatusLabel = (m: ParsedMatch) => {
    if (m.status === 'In Play') {
      return `${t.statusLive}${m.status_detail ? ` · ${m.status_detail}` : ''}`;
    }
    if (m.status === 'Finished') {
      return `${t.statusFinishedShort}${
        m.status_detail && m.status_detail !== 'FT' ? ` · ${m.status_detail}` : ''
      }`;
    }
    return t.statusUpcomingShort;
  };

  const hasScore = (m: ParsedMatch) =>
    (m.status === 'In Play' || m.status === 'Finished') &&
    m.home_goals !== null &&
    m.home_goals !== undefined &&
    m.away_goals !== null &&
    m.away_goals !== undefined;

  const activeCompSlug =
    inlineScope?.kind === 'competition' ? inlineScope.competition.slug : activeSlug;

  return (
    <section className="space-y-7">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 max-w-3xl">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/70 flex items-center justify-center text-emerald-700 dark:text-emerald-400 shrink-0">
            <Globe className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-zinc-100 [text-wrap:balance]">
              {t.leaguesPageTitle}
            </h1>
            <p className="text-sm text-slate-600 dark:text-zinc-400 mt-1 leading-relaxed">
              {t.leaguesPageSubtitle}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {onSelectAllGlobal && (
            <button
              type="button"
              onClick={onSelectAllGlobal}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-emerald-800 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/80 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{t.allGlobalScopeBtn}</span>
            </button>
          )}

          {onBackToMain && (
            <button
              type="button"
              onClick={onBackToMain}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-zinc-200 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {lang === 'ar' ? (
                <ArrowRight className="w-3.5 h-3.5" />
              ) : (
                <ArrowLeft className="w-3.5 h-3.5" />
              )}
              <span>{t.backToDashboard}</span>
            </button>
          )}
        </div>
      </div>

      {/* Search & Country Flags Showcase */}
      <div className="bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[230px]">
            <Search className="w-4 h-4 text-slate-400 dark:text-zinc-500 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.searchCountriesPlaceholder}
              className="w-full ps-9 pe-3 py-2 text-xs bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600 text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500"
            />
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-zinc-400">
              {t.showingCount}{' '}
              <strong className="text-slate-900 dark:text-zinc-100">{visibleCompCount}</strong>{' '}
              {t.ofCount} {totalCompetitions} {t.competitionsCountLabel}
            </span>

            {hasFilters && (
              <button
                type="button"
                onClick={resetAll}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-zinc-200 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-900 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t.clearFilters}</span>
              </button>
            )}
          </div>
        </div>

        {/* Prominent Showcase of ALL Country & Federation Flags */}
        <div className="pt-3 border-t border-slate-100 dark:border-zinc-800 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
              {t.allCountriesFlagsTitle}
            </span>
            <span className="text-[11px] font-mono tabular-nums text-slate-400 dark:text-zinc-500">
              {GLOBAL_DIRECTORY.length}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSelectedCountryId('all');
                clearInlineScope();
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                selectedCountryId === 'all' && !inlineScope
                  ? 'bg-slate-900 dark:bg-emerald-700 text-white border-slate-900 dark:border-emerald-700'
                  : 'bg-slate-50 dark:bg-zinc-900 text-slate-700 dark:text-zinc-200 border-slate-200 dark:border-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-800'
              }`}
            >
              {t.regionAll} ({GLOBAL_DIRECTORY.length})
            </button>
            {GLOBAL_DIRECTORY.map((c) => {
              const active =
                selectedCountryId === c.id ||
                (inlineScope?.kind === 'country' && inlineScope.country.id === c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    if (active && inlineScope?.kind === 'country') {
                      setSelectedCountryId('all');
                      clearInlineScope();
                    } else {
                      selectCountryInline(c);
                    }
                  }}
                  className={`inline-flex items-center gap-2 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-white dark:bg-zinc-900 text-slate-800 dark:text-zinc-200 border-slate-200 dark:border-zinc-800 hover:border-slate-300 dark:hover:border-zinc-700 hover:bg-slate-50 dark:hover:bg-zinc-800'
                  }`}
                >
                  <CountryFlag code={c.flagCode} size="md" />
                  <span>{lang === 'ar' ? c.nameAr : c.nameFr}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Inline Same-Page Matches Panel: ONLY Finished, Upcoming (التي مازالت), or Live (المباشر) */}
      {inlineScope && (
        <div
          ref={matchesPanelRef}
          className="scroll-mt-20 bg-white dark:bg-zinc-950 border border-emerald-300 dark:border-emerald-700/70 rounded-xl p-4 sm:p-5 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-slate-100 dark:border-zinc-800">
            <div className="flex items-center gap-3 min-w-0">
              <CountryFlag code={inlineScope.country.flagCode} size="lg" />
              {inlineScope.kind === 'competition' && (
                <TeamBadge
                  src={inlineScope.competition.logo}
                  teamName={
                    lang === 'ar'
                      ? inlineScope.competition.nameAr
                      : inlineScope.competition.nameFr
                  }
                  size="md"
                  kind={inlineScope.competition.kind}
                />
              )}
              <div className="min-w-0">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-zinc-100 truncate">
                  {inlineScope.kind === 'competition'
                    ? lang === 'ar'
                      ? inlineScope.competition.nameAr
                      : inlineScope.competition.nameFr
                    : lang === 'ar'
                      ? inlineScope.country.nameAr
                      : inlineScope.country.nameFr}
                </h2>
                <div className="text-xs text-slate-500 dark:text-zinc-400 truncate">
                  {inlineScope.kind === 'competition'
                    ? `${lang === 'ar' ? inlineScope.country.nameAr : inlineScope.country.nameFr} · ${kindLabel(inlineScope.competition.kind)}`
                    : `${t.countryMatchesScopeTag} (${inlineScope.country.competitions.length})`}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={clearInlineScope}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-zinc-200 bg-slate-100 dark:bg-zinc-900 hover:bg-slate-200 dark:hover:bg-zinc-800 border border-slate-200 dark:border-zinc-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <X className="w-3.5 h-3.5" />
              <span>{t.closeMatchesView}</span>
            </button>
          </div>

          {/* ONLY the 3 Requested Status Categories + Combined View */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {(
              [
                {
                  id: 'all',
                  label: t.statusAllThreeLabel,
                  count: scopeCounts.all,
                  icon: Layers,
                  tone: 'text-emerald-700 dark:text-emerald-400',
                },
                {
                  id: 'live',
                  label: t.statusFilterLive,
                  count: scopeCounts.live,
                  icon: Radio,
                  tone: 'text-emerald-700 dark:text-emerald-400',
                },
                {
                  id: 'upcoming',
                  label: t.statusUpcomingShort,
                  count: scopeCounts.upcoming,
                  icon: CalendarClock,
                  tone: 'text-blue-700 dark:text-blue-400',
                },
                {
                  id: 'finished',
                  label: t.statusFinishedShort,
                  count: scopeCounts.finished,
                  icon: History,
                  tone: 'text-slate-600 dark:text-zinc-400',
                },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const isSelected = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setStatusFilter(tab.id);
                    setVisibleCount(INLINE_PAGE_STEP);
                  }}
                  className={`px-3.5 py-2.5 rounded-xl border text-start transition-colors flex items-center justify-between gap-2 ${
                    isSelected
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-slate-50 dark:bg-zinc-900 text-slate-800 dark:text-zinc-200 border-slate-200 dark:border-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-800'
                  }`}
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${isSelected ? 'text-emerald-100' : tab.tone}`}
                    />
                    <span className="text-xs font-bold truncate">{tab.label}</span>
                  </span>
                  <span
                    className={`text-xs font-mono tabular-nums font-bold shrink-0 ${
                      isSelected ? 'text-white' : 'text-slate-900 dark:text-zinc-100'
                    }`}
                  >
                    {scopeLoading ? '…' : tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {scopeError && (
            <div className="bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 rounded-xl px-4 py-2.5 flex items-center justify-between gap-4 text-xs text-amber-900 dark:text-amber-200">
              <span>{t.laLigaFetchError}</span>
              <button
                type="button"
                onClick={() => void loadScopeMatches(inlineScope)}
                className="font-semibold underline underline-offset-2 whitespace-nowrap shrink-0"
              >
                {t.retryFetch}
              </button>
            </div>
          )}

          {teamFilterQuery && (
            <div className="flex items-center justify-between gap-2 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-lg px-3 py-2 text-xs">
              <span className="font-semibold text-emerald-800 dark:text-emerald-200">
                {teamFilterQuery}
              </span>
              <button
                type="button"
                onClick={() => setTeamFilterQuery('')}
                className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300 hover:underline font-medium"
              >
                <X className="w-3.5 h-3.5" />
                <span>{t.clearFilters}</span>
              </button>
            </div>
          )}

          {/* Matches with Date, Kickoff Time & Team Ranks (Finished / Upcoming / Live) */}
          {scopeLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-32 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl animate-pulse"
                />
              ))}
            </div>
          ) : visibleMatches.length === 0 ? (
            <div className="bg-slate-50 dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-800 rounded-xl p-8 text-center flex flex-col items-center justify-center gap-2">
              <CalendarX2 className="w-6 h-6 text-slate-400 dark:text-zinc-500" />
              <p className="text-xs sm:text-sm font-medium text-slate-600 dark:text-zinc-300 max-w-md">
                {t.noScopedMatchesDesc}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {visibleMatches.map((m) => {
                  const homeDisplay = localizeTeamName(m.home_team, lang);
                  const awayDisplay = localizeTeamName(m.away_team, lang);
                  const homeSt =
                    teamStandingMap.get(normalizeSearchText(m.home_team)) ??
                    teamStandingMap.get(normalizeSearchText(homeDisplay));
                  const awaySt =
                    teamStandingMap.get(normalizeSearchText(m.away_team)) ??
                    teamStandingMap.get(normalizeSearchText(awayDisplay));

                  return (
                    <button
                      key={m.fixture_id}
                      type="button"
                      onClick={() => onInspectMatch(m, scopeStandings)}
                      className="w-full text-start bg-slate-50/70 dark:bg-zinc-900/70 border border-slate-200 dark:border-zinc-800 hover:border-emerald-400 dark:hover:border-emerald-600 rounded-xl p-4 cursor-pointer transition-colors flex flex-col justify-between gap-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-zinc-400">
                        <div className="flex flex-wrap items-center gap-2 font-mono tabular-nums min-w-0">
                          <span className="inline-flex items-center gap-1 font-semibold text-slate-800 dark:text-zinc-200 shrink-0">
                            <Calendar className="w-3 h-3 text-emerald-700 dark:text-emerald-400" />
                            <span>{m.dateKey}</span>
                          </span>
                          <span className="inline-flex items-center gap-1 font-semibold text-slate-700 dark:text-zinc-300 shrink-0">
                            <Clock className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                            <span>{formatKickoffTime(m.date)}</span>
                          </span>
                          {m.league && (
                            <>
                              <span className="text-slate-300 dark:text-zinc-700 shrink-0">·</span>
                              <span className="font-sans text-[11px] text-slate-500 dark:text-zinc-400 truncate max-w-[150px]">
                                {m.league}
                              </span>
                            </>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={`font-semibold ${
                              m.status === 'In Play'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : m.status === 'Finished'
                                  ? 'text-slate-600 dark:text-zinc-400'
                                  : 'text-blue-700 dark:text-blue-400'
                            }`}
                          >
                            {renderStatusLabel(m)}
                          </span>
                          <span className="text-slate-300 dark:text-zinc-700">·</span>
                          <span className="inline-flex items-center gap-1.5 font-mono font-bold text-slate-900 dark:text-zinc-100">
                            <span>{m.short_tip}</span>
                            <ConfidenceSignal
                              level={m.confidenceLevel}
                              score={m.confidenceScore}
                              lang={lang}
                              compact
                            />
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <TeamBadge src={m.home_logo} teamName={homeDisplay} size="md" />
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-slate-900 dark:text-zinc-100 truncate">
                              {homeDisplay}
                            </div>
                            {homeSt && (
                              <div className="text-[11px] font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                                #{homeSt.rank} · {homeSt.points} {t.pointsLabel}
                              </div>
                            )}
                          </div>
                        </div>

                        {hasScore(m) ? (
                          <div className="inline-flex items-center justify-center gap-1.5 text-base font-bold font-mono tabular-nums text-slate-900 dark:text-zinc-100 shrink-0 px-2">
                            <span>{m.home_goals}</span>
                            <span>-</span>
                            <span>{m.away_goals}</span>
                          </div>
                        ) : (
                          <span className="text-xs font-mono text-slate-400 dark:text-zinc-500 shrink-0">
                            VS
                          </span>
                        )}

                        <div className="flex items-center gap-2.5 min-w-0 flex-1 flex-row-reverse text-end">
                          <TeamBadge src={m.away_logo} teamName={awayDisplay} size="md" />
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-slate-900 dark:text-zinc-100 truncate">
                              {awayDisplay}
                            </div>
                            {awaySt && (
                              <div className="text-[11px] font-mono tabular-nums text-blue-700 dark:text-blue-400">
                                #{awaySt.rank} · {awaySt.points} {t.pointsLabel}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex justify-between text-[11px] font-mono tabular-nums text-slate-500 dark:text-zinc-400">
                        <span>
                          {t.homeLabel} {m.homeProb}%
                        </span>
                        <span>
                          {t.drawLabel} {m.drawProb}%
                        </span>
                        <span>
                          {t.awayLabel} {m.awayProb}%
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {displayedMatches.length > visibleCount && (
                <div className="flex justify-center pt-1">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + INLINE_PAGE_STEP)}
                    className="px-5 py-2.5 text-xs font-semibold text-slate-800 dark:text-zinc-200 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-800 rounded-lg transition-colors whitespace-nowrap"
                  >
                    {t.loadMoreMatches} ({visibleCount} / {displayedMatches.length})
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Standings / Group Rankings for Selected League, Country, or CAF Tournament */}
          {(scopeLoading || scopeStandings.length > 0) && (
            <div className="pt-4 border-t border-slate-100 dark:border-zinc-800">
              <StandingsSection
                groups={scopeStandings}
                isLoading={scopeLoading}
                onSelectTeam={(teamDisplay) => {
                  setTeamFilterQuery((prev) => (prev === teamDisplay ? '' : teamDisplay));
                  scrollToMatchesPanel();
                }}
                lang={lang}
              />
            </div>
          )}
        </div>
      )}

      {/* Empty State for Directory Search */}
      {visibleCompCount === 0 && (
        <div className="bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl p-10 text-center space-y-3">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
            {t.noResultsTitle}
          </h3>
          <p className="text-xs text-slate-500 dark:text-zinc-400">{t.noResultsDesc}</p>
          <button
            type="button"
            onClick={resetAll}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-emerald-700 hover:bg-slate-800 dark:hover:bg-emerald-600 rounded-lg transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t.clearFilters}</span>
          </button>
        </div>
      )}

      {/* Section 1: ALL Countries with their National Leagues & Local Cups */}
      {domesticCountryGroups.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-baseline justify-between gap-4 border-b border-slate-200 dark:border-zinc-800 pb-2.5">
            <h2 className="text-lg font-bold text-slate-900 dark:text-zinc-100">
              {t.domesticSectionTitle}
            </h2>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-zinc-400">
              {domesticCountryGroups.length} {t.countriesCountLabel}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {domesticCountryGroups.map((country) => {
              const isCountryActive =
                (inlineScope?.kind === 'country' && inlineScope.country.id === country.id) ||
                Boolean(
                  activeCompSlug && country.competitions.some((c) => c.slug === activeCompSlug)
                );

              return (
                <div
                  key={country.id}
                  className={`bg-white dark:bg-zinc-950 border rounded-xl p-5 flex flex-col justify-between gap-4 ${
                    isCountryActive
                      ? 'border-emerald-400 dark:border-emerald-500'
                      : 'border-slate-200 dark:border-zinc-800'
                  }`}
                >
                  <div>
                    <button
                      type="button"
                      onClick={() => selectCountryInline(country)}
                      className="w-full flex items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-zinc-800 text-start group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <CountryFlag code={country.flagCode} size="lg" />
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-slate-900 dark:text-zinc-100 group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors truncate">
                            {lang === 'ar' ? country.nameAr : country.nameFr}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-zinc-400 truncate">
                            {regionLabel(country.region)} ·{' '}
                            {lang === 'ar' ? country.nameFr : country.nameAr}
                          </div>
                        </div>
                      </div>
                      <span className="text-xs font-mono tabular-nums text-slate-400 dark:text-zinc-500 shrink-0">
                        {country.competitions.length}
                      </span>
                    </button>

                    <div className="mt-3 space-y-1.5">
                      {country.competitions.map((comp) => {
                        const isCompActive = activeCompSlug === comp.slug;
                        return (
                          <button
                            key={comp.slug}
                            type="button"
                            onClick={() => selectCompetitionInline(country, comp)}
                            className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-lg text-start transition-colors ${
                              isCompActive
                                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800'
                                : 'hover:bg-slate-50 dark:hover:bg-zinc-900 text-slate-800 dark:text-zinc-200 border border-transparent'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <TeamBadge
                                src={comp.logo}
                                teamName={lang === 'ar' ? comp.nameAr : comp.nameFr}
                                size="sm"
                                kind={comp.kind}
                              />
                              <span className="text-xs font-medium truncate">
                                {lang === 'ar' ? comp.nameAr : comp.nameFr}
                              </span>
                            </div>
                            <span className="text-[11px] text-slate-500 dark:text-zinc-400 whitespace-nowrap shrink-0">
                              {kindLabel(comp.kind)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Section 2: Continental & World Championships */}
      {continentalItems.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-baseline justify-between gap-4 border-b border-slate-200 dark:border-zinc-800 pb-2.5">
            <h2 className="text-lg font-bold text-slate-900 dark:text-zinc-100">
              {t.catContinental}
            </h2>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-zinc-400">
              {continentalItems.length} {t.competitionsCountLabel}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {continentalItems.map(({ country, competition }) => {
              const isActive = activeCompSlug === competition.slug;
              return (
                <button
                  key={competition.slug}
                  type="button"
                  onClick={() => selectCompetitionInline(country, competition)}
                  className={`bg-white dark:bg-zinc-950 border rounded-xl p-4 text-start flex flex-col justify-between gap-3 transition-colors ${
                    isActive
                      ? 'border-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/50'
                      : 'border-slate-200 dark:border-zinc-800 hover:border-slate-300 dark:hover:border-zinc-700 hover:bg-slate-50/60 dark:hover:bg-zinc-900'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <TeamBadge
                      src={competition.logo}
                      teamName={lang === 'ar' ? competition.nameAr : competition.nameFr}
                      size="md"
                      kind={competition.kind}
                    />
                    <CountryFlag code={country.flagCode} size="md" />
                  </div>

                  <div className="space-y-1">
                    <div className="text-sm font-bold text-slate-900 dark:text-zinc-100 leading-snug">
                      {lang === 'ar' ? competition.nameAr : competition.nameFr}
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-zinc-400">
                      <span>{kindLabel(competition.kind)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">
                        {lang === 'ar' ? country.nameAr : country.nameFr}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
