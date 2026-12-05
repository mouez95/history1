import { useMemo, useState } from 'react';
import { Globe, RotateCcw, Search, X } from 'lucide-react';
import {
  GLOBAL_DIRECTORY,
  type CompetitionDef,
  type CountryGroupDef,
} from '../data/competitions';
import { copy, type Lang } from '../utils/i18n';
import { CountryFlag } from './CountryFlag';
import { TeamBadge } from './TeamBadge';

type CategoryFilter = 'all' | 'domestic' | 'cups' | 'continental';
type RegionFilter = 'all' | CountryGroupDef['region'];

interface SamePageCountriesPanelProps {
  activeSlug: string | null;
  onSelectCompetition: (slug: string) => void;
  onSelectAllGlobal: () => void;
  onClose?: () => void;
  lang: Lang;
}

export function SamePageCountriesPanel({
  activeSlug,
  onSelectCompetition,
  onSelectAllGlobal,
  onClose,
  lang,
}: SamePageCountriesPanelProps) {
  const t = copy[lang];
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [regionFilter, setRegionFilter] = useState<RegionFilter>('all');
  const [selectedCountryId, setSelectedCountryId] = useState<string>('all');

  const matchesCategory = (kind: CompetitionDef['kind'], filter: CategoryFilter) => {
    if (filter === 'all') return true;
    if (filter === 'continental') return kind === 'continental' || kind === 'worldcup';
    if (filter === 'domestic') return kind === 'league';
    if (filter === 'cups') return kind === 'cup';
    return true;
  };

  const filteredCountries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GLOBAL_DIRECTORY.map((country) => {
      if (selectedCountryId !== 'all' && country.id !== selectedCountryId) return null;
      if (regionFilter !== 'all' && country.region !== regionFilter) return null;

      const countryMatches =
        !q ||
        country.nameAr.toLowerCase().includes(q) ||
        country.nameFr.toLowerCase().includes(q);

      const comps = country.competitions.filter((comp) => {
        if (!matchesCategory(comp.kind, categoryFilter)) return false;
        if (countryMatches) return true;
        return (
          comp.nameAr.toLowerCase().includes(q) || comp.nameFr.toLowerCase().includes(q)
        );
      });

      if (comps.length === 0) return null;
      return { ...country, competitions: comps };
    }).filter((x): x is CountryGroupDef => x !== null);
  }, [query, categoryFilter, regionFilter, selectedCountryId]);

  const visibleCount = useMemo(
    () => filteredCountries.reduce((acc, c) => acc + c.competitions.length, 0),
    [filteredCountries]
  );

  const totalCompetitions = useMemo(
    () => GLOBAL_DIRECTORY.reduce((acc, c) => acc + c.competitions.length, 0),
    []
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

  const hasFilters = Boolean(
    query || categoryFilter !== 'all' || regionFilter !== 'all' || selectedCountryId !== 'all'
  );

  const resetAll = () => {
    setQuery('');
    setCategoryFilter('all');
    setRegionFilter('all');
    setSelectedCountryId('all');
  };

  return (
    <section
      aria-label={t.leaguesPageTitle}
      className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4"
    >
      {/* Header row */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 shrink-0">
            <Globe className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-bold text-slate-900 truncate">
              {t.leaguesPageTitle}
            </h2>
            <p className="text-xs text-slate-500 truncate">
              {GLOBAL_DIRECTORY.length} {t.countriesCountLabel} · {totalCompetitions}{' '}
              {t.competitionsCountLabel}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onSelectAllGlobal}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
              activeSlug === null
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
            }`}
          >
            {t.allGlobalScopeBtn}
          </button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
              aria-label={t.close}
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[210px]">
            <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.searchCountriesPlaceholder}
              className="w-full ps-9 pe-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600 text-slate-900 placeholder:text-slate-400"
            />
          </div>

          <div className="inline-flex flex-wrap items-center p-1 bg-slate-100 rounded-lg border border-slate-200 gap-1">
            {(
              [
                { id: 'all', label: t.catAll },
                { id: 'domestic', label: t.catDomestic },
                { id: 'cups', label: t.catLocalCups },
                { id: 'continental', label: t.catContinental },
              ] as const
            ).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(cat.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  categoryFilter === cat.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={resetAll}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t.clearFilters}</span>
            </button>
          )}
        </div>

        {/* Region Filter + Visible Count */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex flex-wrap items-center p-1 bg-slate-100 rounded-lg border border-slate-200 gap-1">
            {(
              [
                { id: 'all', label: t.regionAll },
                { id: 'arab', label: t.regionArab },
                { id: 'africa', label: t.regionAfrica },
                { id: 'europe', label: t.regionEurope },
                { id: 'americas', label: t.regionAmericas },
                { id: 'asia', label: t.regionAsia },
                { id: 'world', label: t.regionWorld },
              ] as const
            ).map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  setRegionFilter(r.id);
                  setSelectedCountryId('all');
                }}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  regionFilter === r.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>

          <span className="text-xs font-mono tabular-nums text-slate-500">
            {t.showingCount} <strong className="text-slate-900">{visibleCount}</strong> {t.ofCount}{' '}
            {totalCompetitions} {t.competitionsCountLabel}
          </span>
        </div>

        {/* Always-accessible Country Flags Quick Filter */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedCountryId('all')}
            className={`px-2.5 py-1 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
              selectedCountryId === 'all'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            {t.regionAll} ({GLOBAL_DIRECTORY.length})
          </button>
          {GLOBAL_DIRECTORY.map((c) => {
            const active = selectedCountryId === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedCountryId(active ? 'all' : c.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <CountryFlag code={c.flagCode} size="sm" />
                <span>{lang === 'ar' ? c.nameAr : c.nameFr}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Countries, Divisions, Leagues & Championships Grid (Bounded Scrollable Container on Same Page) */}
      {filteredCountries.length === 0 ? (
        <div className="py-8 text-center space-y-2 border border-dashed border-slate-200 rounded-lg">
          <div className="text-sm font-semibold text-slate-900">{t.noResultsTitle}</div>
          <p className="text-xs text-slate-500">{t.noResultsDesc}</p>
        </div>
      ) : (
        <div className="max-h-[420px] overflow-y-auto pe-1 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {filteredCountries.map((country) => {
            const isCountryActive = Boolean(
              activeSlug && country.competitions.some((c) => c.slug === activeSlug)
            );
            const firstSlug = country.competitions[0]?.slug ?? 'tun.1';

            return (
              <div
                key={country.id}
                className={`border rounded-xl p-3.5 bg-slate-50/40 flex flex-col gap-2.5 ${
                  isCountryActive ? 'border-emerald-400 bg-emerald-50/25' : 'border-slate-200'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectCompetition(firstSlug)}
                  className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/70 text-start group"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CountryFlag code={country.flagCode} size="md" />
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-emerald-700 transition-colors truncate">
                        {lang === 'ar' ? country.nameAr : country.nameFr}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {regionLabel(country.region)}
                      </div>
                    </div>
                  </div>
                  <span className="text-[11px] font-mono tabular-nums text-slate-400 shrink-0">
                    {country.competitions.length}
                  </span>
                </button>

                <div className="space-y-1">
                  {country.competitions.map((comp) => {
                    const active = activeSlug === comp.slug;
                    return (
                      <button
                        key={comp.slug}
                        type="button"
                        onClick={() => onSelectCompetition(comp.slug)}
                        className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg text-start transition-colors ${
                          active
                            ? 'bg-emerald-700 text-white'
                            : 'hover:bg-white text-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <TeamBadge
                            src={comp.logo}
                            teamName={lang === 'ar' ? comp.nameAr : comp.nameFr}
                            size="sm"
                          />
                          <span className="text-xs font-medium truncate">
                            {lang === 'ar' ? comp.nameAr : comp.nameFr}
                          </span>
                        </div>
                        <span
                          className={`text-[10px] whitespace-nowrap shrink-0 ${
                            active ? 'text-emerald-100' : 'text-slate-400'
                          }`}
                        >
                          {kindLabel(comp.kind)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
