import { useMemo, useState } from 'react';
import { Globe, Search, ArrowRight, ArrowLeft } from 'lucide-react';
import { GLOBAL_DIRECTORY, type CompetitionDef, type CountryGroupDef } from '../data/competitions';
import { copy, type Lang } from '../utils/i18n';
import { CountryFlag } from './CountryFlag';
import { TeamBadge } from './TeamBadge';

interface CountriesDirectoryProps {
  activeSlug: string;
  onSelectCompetition: (slug: string) => void;
  onBackToMain: () => void;
  lang: Lang;
}

export function CountriesDirectory({
  activeSlug,
  onSelectCompetition,
  onBackToMain,
  lang,
}: CountriesDirectoryProps) {
  const t = copy[lang];
  const [query, setQuery] = useState('');
  const [regionFilter, setRegionFilter] = useState<'all' | CountryGroupDef['region']>('all');

  const filteredDirectory = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GLOBAL_DIRECTORY.map((country) => {
      if (regionFilter !== 'all' && country.region !== regionFilter) return null;

      if (!q) return country;

      const countryMatch =
        country.nameAr.toLowerCase().includes(q) ||
        country.nameFr.toLowerCase().includes(q);

      if (countryMatch) return country;

      const matchingComps = country.competitions.filter(
        (c) =>
          c.nameAr.toLowerCase().includes(q) ||
          c.nameFr.toLowerCase().includes(q)
      );

      if (matchingComps.length === 0) return null;
      return { ...country, competitions: matchingComps };
    }).filter((x): x is CountryGroupDef => x !== null);
  }, [query, regionFilter]);

  const kindLabel = (kind: CompetitionDef['kind']) => {
    if (kind === 'worldcup') return t.kindWorldCup;
    if (kind === 'continental') return t.kindContinental;
    if (kind === 'cup') return t.kindCup;
    return t.kindLeague;
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 shrink-0">
            <Globe className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{t.countriesPageTitle}</h1>
            <p className="text-sm text-slate-500 mt-0.5">{t.countriesPageSubtitle}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onBackToMain}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          {lang === 'ar' ? (
            <ArrowRight className="w-3.5 h-3.5" />
          ) : (
            <ArrowLeft className="w-3.5 h-3.5" />
          )}
          <span>{t.backToDashboard}</span>
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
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
              { id: 'all', label: t.regionAll },
              { id: 'world', label: t.regionWorld },
              { id: 'arab', label: t.regionArab },
              { id: 'africa', label: t.regionAfrica },
              { id: 'europe', label: t.regionEurope },
              { id: 'americas', label: t.regionAmericas },
              { id: 'asia', label: t.regionAsia },
            ] as const
          ).map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRegionFilter(r.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                regionFilter === r.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* Single-Page Country & Competitions Directory Grid */}
      {filteredDirectory.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <h3 className="text-sm font-semibold text-slate-900">{t.noResultsTitle}</h3>
          <p className="text-xs text-slate-500 mt-1">{t.noResultsDesc}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredDirectory.map((country) => {
            const primarySlug = country.competitions[0]?.slug ?? 'esp.1';
            const isCountryActive = country.competitions.some((c) => c.slug === activeSlug);

            return (
              <div
                key={country.id}
                className={`bg-white border rounded-xl p-5 flex flex-col justify-between gap-4 ${
                  isCountryActive ? 'border-emerald-400' : 'border-slate-200'
                }`}
              >
                <div>
                  <button
                    type="button"
                    onClick={() => onSelectCompetition(primarySlug)}
                    className="w-full flex items-center justify-between gap-3 pb-3 border-b border-slate-100 text-start group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <CountryFlag code={country.flagCode} size="md" />
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-900 group-hover:text-emerald-700 transition-colors truncate">
                          {lang === 'ar' ? country.nameAr : country.nameFr}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {lang === 'ar' ? country.nameFr : country.nameAr}
                        </div>
                      </div>
                    </div>
                    <span className="text-[11px] font-mono tabular-nums text-slate-400 shrink-0">
                      {country.competitions.length}
                    </span>
                  </button>

                  <div className="mt-3 space-y-1.5">
                    {country.competitions.map((comp) => {
                      const isCompActive = comp.slug === activeSlug;
                      return (
                        <button
                          key={comp.slug}
                          type="button"
                          onClick={() => onSelectCompetition(comp.slug)}
                          className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-lg text-start transition-colors ${
                            isCompActive
                              ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                              : 'hover:bg-slate-50 text-slate-800 border border-transparent'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <TeamBadge
                              src={comp.logo}
                              teamName={lang === 'ar' ? comp.nameAr : comp.nameFr}
                              size="sm"
                            />
                            <span className="text-xs font-medium truncate">
                              {lang === 'ar' ? comp.nameAr : comp.nameFr}
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-400 whitespace-nowrap shrink-0">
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
      )}
    </section>
  );
}
