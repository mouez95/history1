import { useEffect, useMemo, useState } from 'react';
import { LayoutGrid, Table as TableIcon, TrendingUp, CalendarX2 } from 'lucide-react';
import type { ParsedMatch } from '../types/football';
import { findBetOfTheDay, formatKickoffTime } from '../utils/analytics';
import { copy, type Lang } from '../utils/i18n';
import {
  localizeAdvice,
  localizePickShortCode,
  localizeTeamName,
} from '../utils/localize';
import { ConfidenceSignal } from './ConfidenceSignal';
import { TeamBadge } from './TeamBadge';

interface FixturesExplorerProps {
  matches: ParsedMatch[];
  isLoading: boolean;
  onResetFilters: () => void;
  onInspectMatch: (match: ParsedMatch) => void;
  lang: Lang;
}

const PAGE_STEP = 48;

export function FixturesExplorer({
  matches,
  isLoading,
  onResetFilters,
  onInspectMatch,
  lang,
}: FixturesExplorerProps) {
  const t = copy[lang];
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [visibleCount, setVisibleCount] = useState(PAGE_STEP);

  useEffect(() => {
    setVisibleCount(PAGE_STEP);
  }, [matches]);

  const vipMatch = useMemo(() => findBetOfTheDay(matches), [matches]);
  const otherMatches = useMemo(
    () => matches.filter((m) => m.fixture_id !== vipMatch?.fixture_id),
    [matches, vipMatch]
  );
  const visibleOtherMatches = useMemo(
    () => otherMatches.slice(0, visibleCount),
    [otherMatches, visibleCount]
  );
  const visibleTableMatches = useMemo(
    () => matches.slice(0, visibleCount),
    [matches, visibleCount]
  );

  const renderStatusText = (m: ParsedMatch) => {
    if (m.status === 'In Play') {
      return `${t.statusLive}${m.status_detail ? ` · ${m.status_detail}` : ''}`;
    }
    if (m.status === 'Finished') {
      return `${t.statusFt}${m.status_detail && m.status_detail !== 'FT' ? ` · ${m.status_detail}` : ''}`;
    }
    return t.statusPending;
  };

  const hasScore = (m: ParsedMatch) =>
    (m.status === 'In Play' || m.status === 'Finished') &&
    m.home_goals !== null &&
    m.home_goals !== undefined &&
    m.away_goals !== null &&
    m.away_goals !== undefined;

  return (
    <section id="fixtures" className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-zinc-100">{t.fixturesTitle}</h2>
          <p className="text-sm text-slate-500 dark:text-zinc-400 mt-1">{t.fixturesDesc}</p>
        </div>

        {/* View Mode Toggle */}
        <div className="inline-flex items-center p-1 bg-slate-100 dark:bg-zinc-900 rounded-lg border border-slate-200 dark:border-zinc-800">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              viewMode === 'grid'
                ? 'bg-white dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 shadow-xs'
                : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>{t.viewGrid}</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              viewMode === 'table'
                ? 'bg-white dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 shadow-xs'
                : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100'
            }`}
          >
            <TableIcon className="w-3.5 h-3.5" />
            <span>{t.viewTable}</span>
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="h-44 bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : matches.length === 0 ? (
        <div className="bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl p-10 text-center flex flex-col items-center justify-center">
          <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 flex items-center justify-center text-slate-500 dark:text-zinc-400 mb-3">
            <CalendarX2 className="w-5 h-5" />
          </div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-zinc-100">{t.noFixturesTitle}</h3>
          <p className="text-sm text-slate-500 dark:text-zinc-400 mt-1 max-w-md">{t.noFixturesDesc}</p>
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-5 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap"
          >
            {t.clearFilters}
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="space-y-6">
          {/* Top Algorithmic / Value Highlight */}
          {vipMatch && (
            <div className="bg-white dark:bg-zinc-950 border border-emerald-300 dark:border-emerald-700/70 rounded-xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-zinc-800">
                <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  <span className="inline-flex items-center gap-1.5">
                    <TrendingUp className="w-4 h-4" />
                    <span>{t.vipPickLabel}</span>
                  </span>
                  <span className="text-slate-300 dark:text-zinc-700">·</span>
                  <ConfidenceSignal
                    level={vipMatch.confidenceLevel}
                    score={vipMatch.confidenceScore}
                    lang={lang}
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums text-slate-600 dark:text-zinc-400">
                  {vipMatch.league && (
                    <>
                      <span className="font-sans font-medium text-slate-500 dark:text-zinc-400">{vipMatch.league}</span>
                      <span className="text-slate-300 dark:text-zinc-700">·</span>
                    </>
                  )}
                  <span>{vipMatch.dateKey}</span>
                  <span>{formatKickoffTime(vipMatch.date)}</span>
                  <span className="text-slate-300 dark:text-zinc-700">·</span>
                  <span className="font-sans font-semibold text-slate-800 dark:text-zinc-200">
                    {renderStatusText(vipMatch)}
                  </span>
                  {vipMatch.bestEv > 0 && (
                    <>
                      <span className="text-slate-300 dark:text-zinc-700">·</span>
                      <span className="font-semibold text-amber-700 dark:text-amber-400">
                        {t.valueBetTag}: {vipMatch.bestEv.toFixed(2)}x ({vipMatch.bestEvSide})
                      </span>
                    </>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-4 items-center">
                <div className="lg:col-span-5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <TeamBadge
                      src={vipMatch.home_logo}
                      teamName={localizeTeamName(vipMatch.home_team, lang)}
                      size="lg"
                    />
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 dark:text-zinc-100 truncate">
                        {localizeTeamName(vipMatch.home_team, lang)}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-zinc-400">{t.homeLabel}</div>
                    </div>
                  </div>
                  {hasScore(vipMatch) ? (
                    <div className="text-center shrink-0 px-2">
                      <div className="inline-flex items-center justify-center gap-1.5 text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-zinc-100">
                        <span>{vipMatch.home_goals}</span>
                        <span>-</span>
                        <span>{vipMatch.away_goals}</span>
                      </div>
                      <div className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                        {renderStatusText(vipMatch)}
                      </div>
                    </div>
                  ) : (
                    <span className="text-xs font-mono font-semibold text-slate-400 dark:text-zinc-500 shrink-0">VS</span>
                  )}
                  <div className="flex items-center gap-3 min-w-0 flex-1 flex-row-reverse text-end">
                    <TeamBadge
                      src={vipMatch.away_logo}
                      teamName={localizeTeamName(vipMatch.away_team, lang)}
                      size="lg"
                    />
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 dark:text-zinc-100 truncate">
                        {localizeTeamName(vipMatch.away_team, lang)}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-zinc-400">{t.awayLabel}</div>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-4 space-y-2">
                  <div className="flex justify-between text-xs font-mono tabular-nums text-slate-600 dark:text-zinc-400">
                    <span>{t.homeLabel}: {vipMatch.homeProb}%</span>
                    <span>{t.drawLabel}: {vipMatch.drawProb}%</span>
                    <span>{t.awayLabel}: {vipMatch.awayProb}%</span>
                  </div>
                  <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-slate-100 dark:bg-zinc-800">
                    <div className="bg-emerald-600" style={{ width: `${vipMatch.homeProb}%` }} />
                    <div className="bg-slate-400 dark:bg-zinc-500" style={{ width: `${vipMatch.drawProb}%` }} />
                    <div className="bg-blue-600" style={{ width: `${vipMatch.awayProb}%` }} />
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-zinc-400 pt-1">
                    <span className="inline-flex items-center gap-2">
                      <span>{t.colTip}:</span>
                      <strong className="font-mono text-slate-900 dark:text-zinc-100">{vipMatch.short_tip}</strong>
                      <span
                        aria-hidden="true"
                        className={`w-2 h-2 rounded-full inline-block ${
                          vipMatch.confidenceLevel === 'strong'
                            ? 'glow-dot-strong'
                            : 'glow-dot-uncertain'
                        }`}
                      />
                    </span>
                    <span className="font-mono">{vipMatch.prediction_gg} · {vipMatch.prediction_ou}</span>
                  </div>
                </div>

                <div className="lg:col-span-3 flex flex-col items-stretch sm:items-end justify-between gap-2">
                  {vipMatch.homeOdd ? (
                    <div className="flex items-center gap-3 font-mono tabular-nums text-xs text-slate-700 dark:text-zinc-300">
                      <span>1: <strong>{vipMatch.homeOdd.toFixed(2)}</strong></span>
                      <span className="text-slate-300 dark:text-zinc-700">/</span>
                      <span>X: <strong>{vipMatch.drawOdd?.toFixed(2)}</strong></span>
                      <span className="text-slate-300 dark:text-zinc-700">/</span>
                      <span>2: <strong>{vipMatch.awayOdd?.toFixed(2)}</strong></span>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-400 dark:text-zinc-500">{t.noOdds}</span>
                  )}
                  <button
                    type="button"
                    onClick={() => onInspectMatch(vipMatch)}
                    className="px-3 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 border border-emerald-200 dark:border-emerald-800/70 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 rounded-lg transition-colors whitespace-nowrap"
                  >
                    {t.detailTitle}
                  </button>
                </div>
              </div>

              {/* High-probability algorithmic alternative markets */}
              {vipMatch.alternativePicks.length > 0 && (
                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <span className="font-medium text-slate-500 dark:text-zinc-400">{t.algoAlternativesTitle}:</span>
                  <div className="flex flex-wrap items-center gap-4">
                    {vipMatch.alternativePicks.map((opt) => (
                      <div key={opt.code} className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                        <span
                          aria-hidden="true"
                          className={`w-2 h-2 rounded-full inline-block ${
                            opt.isStrong ? 'glow-dot-strong' : 'glow-dot-uncertain'
                          }`}
                        />
                        <span className="font-sans font-semibold text-slate-800 dark:text-zinc-200">
                          {localizePickShortCode(opt.code, lang)}
                        </span>
                        <span className={opt.isStrong ? 'font-bold text-emerald-700 dark:text-emerald-400' : 'text-slate-600 dark:text-zinc-400'}>
                          {opt.prob}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Remaining Match Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {visibleOtherMatches.map((m) => {
              const homeDisplay = localizeTeamName(m.home_team, lang);
              const awayDisplay = localizeTeamName(m.away_team, lang);
              const adviceDisplay = localizeAdvice(
                m.short_tip,
                m.home_team,
                m.away_team,
                m.advice,
                lang
              );

              return (
                <div
                  key={m.fixture_id}
                  onClick={() => onInspectMatch(m)}
                  className="bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 hover:border-slate-300 dark:hover:border-zinc-600 rounded-xl p-4 cursor-pointer transition-colors flex flex-col justify-between gap-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-zinc-400">
                    <div className="flex items-center gap-2 font-mono tabular-nums min-w-0">
                      <span className="font-medium text-slate-700 dark:text-zinc-300 shrink-0">{m.dateKey}</span>
                      <span className="text-slate-300 dark:text-zinc-700 shrink-0">·</span>
                      <span className="shrink-0">{formatKickoffTime(m.date)}</span>
                      {m.league && (
                        <>
                          <span className="text-slate-300 dark:text-zinc-700 shrink-0">·</span>
                          <span className="font-sans text-[11px] text-slate-500 dark:text-zinc-400 truncate max-w-[160px]">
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
                        {renderStatusText(m)}
                      </span>
                      <span className="text-slate-300 dark:text-zinc-700">·</span>
                      <span className="inline-flex items-center gap-1.5 font-mono font-bold text-slate-900 dark:text-zinc-100">
                        <span>{m.short_tip}</span>
                        <ConfidenceSignal
                          level={m.confidenceLevel}
                          score={m.confidenceScore}
                          lang={lang}
                        />
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <TeamBadge src={m.home_logo} teamName={homeDisplay} size="md" />
                      <span className="text-sm font-semibold text-slate-900 dark:text-zinc-100 truncate">{homeDisplay}</span>
                    </div>
                    {hasScore(m) ? (
                      <div className="text-center shrink-0 px-2">
                        <div className="inline-flex items-center justify-center gap-1.5 text-base font-bold font-mono tabular-nums text-slate-900 dark:text-zinc-100">
                          <span>{m.home_goals}</span>
                          <span>-</span>
                          <span>{m.away_goals}</span>
                        </div>
                      </div>
                    ) : (
                      <span className="text-xs font-mono text-slate-400 dark:text-zinc-500 shrink-0">VS</span>
                    )}
                    <div className="flex items-center gap-2.5 min-w-0 flex-1 flex-row-reverse text-end">
                      <TeamBadge src={m.away_logo} teamName={awayDisplay} size="md" />
                      <span className="text-sm font-semibold text-slate-900 dark:text-zinc-100 truncate">{awayDisplay}</span>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-[11px] font-mono tabular-nums text-slate-500 dark:text-zinc-400">
                      <span>{t.homeLabel} {m.homeProb}%</span>
                      <span>{t.drawLabel} {m.drawProb}%</span>
                      <span>{t.awayLabel} {m.awayProb}%</span>
                    </div>
                    <div className="h-2 w-full rounded-full overflow-hidden flex bg-slate-100 dark:bg-zinc-800">
                      <div className="bg-emerald-600" style={{ width: `${m.homeProb}%` }} />
                      <div className="bg-slate-400 dark:bg-zinc-500" style={{ width: `${m.drawProb}%` }} />
                      <div className="bg-blue-600" style={{ width: `${m.awayProb}%` }} />
                    </div>
                  </div>

                  {/* Algorithmic Alternative Options */}
                  {m.alternativePicks.length > 0 && (
                    <div className="pt-2 border-t border-slate-100 dark:border-zinc-800 space-y-1.5">
                      <div className="text-[11px] font-medium text-slate-400 dark:text-zinc-500">
                        {t.algoAlternativesTitle}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
                        {m.alternativePicks.slice(0, 3).map((opt) => (
                          <span
                            key={opt.code}
                            className="inline-flex items-center gap-1.5 font-mono tabular-nums"
                          >
                            <span
                              aria-hidden="true"
                              className={`w-2 h-2 rounded-full inline-block ${
                                opt.isStrong ? 'glow-dot-strong' : 'glow-dot-uncertain'
                              }`}
                            />
                            <span className="font-sans font-medium text-slate-700 dark:text-zinc-300">
                              {localizePickShortCode(opt.code, lang)}
                            </span>
                            <span className={opt.isStrong ? 'font-bold text-emerald-700 dark:text-emerald-400' : 'text-slate-500 dark:text-zinc-400'}>
                              {opt.prob}%
                            </span>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="pt-2 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-600 dark:text-zinc-400 truncate max-w-[65%]">{adviceDisplay}</span>
                    {m.isValueBet ? (
                      <span className="font-mono tabular-nums font-semibold text-amber-700 dark:text-amber-400 shrink-0">
                        EV {m.bestEv.toFixed(2)}x
                      </span>
                    ) : m.homeOdd ? (
                      <span className="font-mono tabular-nums text-slate-500 dark:text-zinc-400 shrink-0">
                        {m.homeOdd.toFixed(2)} / {m.drawOdd?.toFixed(2)} / {m.awayOdd?.toFixed(2)}
                      </span>
                    ) : (
                      <span className="text-slate-400 dark:text-zinc-500 shrink-0">{t.noOdds}</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {otherMatches.length > visibleCount && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + PAGE_STEP)}
                className="px-5 py-2.5 text-xs font-semibold text-slate-800 dark:text-zinc-200 bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-900 rounded-lg transition-colors whitespace-nowrap"
              >
                {t.loadMoreMatches} ({visibleCount} / {otherMatches.length})
              </button>
            </div>
          )}
        </div>
      ) : (
        /* Table View */
        <div className="space-y-4">
          <div className="bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-zinc-900 border-b border-slate-200 dark:border-zinc-800 text-slate-500 dark:text-zinc-400">
                    <th className="py-3 px-4 font-medium text-start">{t.colDate}</th>
                    <th className="py-3 px-4 font-medium text-start">{t.colTime}</th>
                    <th className="py-3 px-4 font-medium text-start">{t.colLeague}</th>
                    <th className="py-3 px-4 font-medium text-start">{t.colMatch}</th>
                    <th className="py-3 px-4 font-medium text-end">{t.colStatus}</th>
                    <th className="py-3 px-4 font-medium text-end">{t.colProbs}</th>
                    <th className="py-3 px-4 font-medium text-end">{t.colTip}</th>
                    <th className="py-3 px-4 font-medium text-end">{t.bestSafePickLabel}</th>
                    <th className="py-3 px-4 font-medium text-end">{t.oddsLabel}</th>
                    <th className="py-3 px-4 font-medium text-end">{t.colEv}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                  {visibleTableMatches.map((m) => {
                    const homeDisplay = localizeTeamName(m.home_team, lang);
                    const awayDisplay = localizeTeamName(m.away_team, lang);
                    return (
                      <tr
                        key={m.fixture_id}
                        onClick={() => onInspectMatch(m)}
                        className="hover:bg-slate-50 dark:hover:bg-zinc-900/70 cursor-pointer transition-colors"
                      >
                        <td className="py-3 px-4 font-mono tabular-nums text-slate-500 dark:text-zinc-400 whitespace-nowrap">
                          {m.dateKey}
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums text-slate-600 dark:text-zinc-300 whitespace-nowrap">
                          {formatKickoffTime(m.date)}
                        </td>
                        <td className="py-3 px-4 text-slate-600 dark:text-zinc-400 max-w-[160px] truncate">
                          {m.league}
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-900 dark:text-zinc-100">
                          <div className="flex items-center gap-2">
                            <TeamBadge src={m.home_logo} teamName={homeDisplay} size="sm" />
                            <span className="truncate max-w-[125px]">{homeDisplay}</span>
                            <span className="text-slate-400 dark:text-zinc-600">-</span>
                            <span className="truncate max-w-[125px]">{awayDisplay}</span>
                            <TeamBadge src={m.away_logo} teamName={awayDisplay} size="sm" />
                          </div>
                        </td>
                      <td className="py-3 px-4 text-end whitespace-nowrap">
                        {hasScore(m) ? (
                          <span className="inline-flex items-center gap-1.5 font-mono tabular-nums font-bold text-slate-900 dark:text-zinc-100">
                            <span className="inline-flex items-center gap-1">
                              <span>{m.home_goals}</span>
                              <span>-</span>
                              <span>{m.away_goals}</span>
                            </span>
                            <span className="font-sans text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                              ({renderStatusText(m)})
                            </span>
                          </span>
                        ) : (
                          <span className="text-blue-700 dark:text-blue-400 font-medium">{t.statusPending}</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-end font-mono tabular-nums text-slate-700 dark:text-zinc-300">
                        {m.homeProb}% / {m.drawProb}% / {m.awayProb}%
                      </td>
                      <td className="py-3 px-4 text-end whitespace-nowrap">
                        <span className="inline-flex items-center gap-2 font-mono font-semibold text-slate-900 dark:text-zinc-100">
                          <span>{m.short_tip}</span>
                          <ConfidenceSignal
                            level={m.confidenceLevel}
                            score={m.confidenceScore}
                            lang={lang}
                            compact
                          />
                        </span>
                      </td>
                      <td className="py-3 px-4 text-end whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                          <span
                            aria-hidden="true"
                            className={`w-2 h-2 rounded-full inline-block ${
                              m.bestSafePick.isStrong ? 'glow-dot-strong' : 'glow-dot-uncertain'
                            }`}
                          />
                          <span className="font-sans font-medium text-slate-800 dark:text-zinc-200">
                            {localizePickShortCode(m.bestSafePick.code, lang)}
                          </span>
                          <span
                            className={
                              m.bestSafePick.isStrong
                                ? 'font-bold text-emerald-700 dark:text-emerald-400'
                                : 'text-slate-600 dark:text-zinc-400'
                            }
                          >
                            {m.bestSafePick.prob}%
                          </span>
                        </span>
                      </td>
                      <td className="py-3 px-4 text-end font-mono tabular-nums text-slate-600 dark:text-zinc-400 whitespace-nowrap">
                        {m.homeOdd ? `${m.homeOdd.toFixed(2)} / ${m.drawOdd?.toFixed(2)} / ${m.awayOdd?.toFixed(2)}` : '—'}
                      </td>
                      <td className="py-3 px-4 text-end font-mono tabular-nums whitespace-nowrap">
                        {m.bestEv > 0 ? (
                          <span className={m.isValueBet ? 'font-semibold text-amber-700 dark:text-amber-400' : 'text-slate-600 dark:text-zinc-400'}>
                            {m.bestEv.toFixed(2)}x
                          </span>
                        ) : (
                          <span className="text-slate-400 dark:text-zinc-500">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          </div>

          {matches.length > visibleCount && (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + PAGE_STEP)}
                className="px-5 py-2.5 text-xs font-semibold text-slate-800 dark:text-zinc-200 bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-900 rounded-lg transition-colors whitespace-nowrap"
              >
                {t.loadMoreMatches} ({visibleCount} / {matches.length})
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
