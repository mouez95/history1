import type { ParsedMatch } from '../types/football';
import type { UpcomingSummary } from '../utils/analytics';
import { formatKickoffTime } from '../utils/analytics';
import { copy, type Lang } from '../utils/i18n';
import { localizePickShortCode, localizeTeamName } from '../utils/localize';
import { ConfidenceSignal } from './ConfidenceSignal';
import { TeamBadge } from './TeamBadge';

interface CurrentUpcomingAnalyticsProps {
  matches: ParsedMatch[];
  summary: UpcomingSummary;
  isLoading: boolean;
  onInspectMatch: (match: ParsedMatch) => void;
  lang: Lang;
}

export function CurrentUpcomingAnalytics({
  matches,
  summary,
  isLoading,
  onInspectMatch,
  lang,
}: CurrentUpcomingAnalyticsProps) {
  const t = copy[lang];

  const tipCounts = matches.reduce<Record<string, number>>((acc, m) => {
    const key = m.short_tip || '1X2';
    acc[key] = (acc[key] ?? 0) + 1;
    return acc;
  }, {});

  const liveCount = matches.filter((m) => m.status === 'In Play').length;
  const pendingCount = matches.filter((m) => m.status === 'Pending').length;
  const finishedCount = matches.filter((m) => m.status === 'Finished').length;

  const chartMatches = matches.slice(0, 24);
  const matchesWithOdds = matches
    .filter(
      (m) =>
        m.homeOdd !== null &&
        m.impliedHomeProb !== null &&
        m.impliedDrawProb !== null &&
        m.impliedAwayProb !== null
    )
    .slice(0, 12);

  return (
    <div className="space-y-8">
      {/* Row 1: Win Probability Bars + Status & Market Breakdown */}
      <section id="probabilities" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Per-Match 1X2 Win Probabilities */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
              <div>
                <h2 className="text-base font-semibold text-slate-900">{t.probChartTitle}</h2>
                <p className="text-xs text-slate-500 mt-1">{t.probChartDesc}</p>
              </div>
              <div className="flex items-center gap-3 text-[11px] text-slate-600 shrink-0">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600 inline-block" />
                  {t.homeLabel} (1)
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-slate-400 inline-block" />
                  {t.drawLabel} (X)
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-blue-600 inline-block" />
                  {t.awayLabel} (2)
                </span>
              </div>
            </div>

            {isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <div key={idx} className="h-20 bg-slate-100 rounded-lg animate-pulse" />
                ))}
              </div>
            ) : matches.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400">
                {t.noMatchesForStatus}
              </div>
            ) : (
              <div className="space-y-3">
                {chartMatches.map((m) => {
                  const homeDisplay = localizeTeamName(m.home_team, lang);
                  const awayDisplay = localizeTeamName(m.away_team, lang);
                  const hasScore =
                    (m.status === 'In Play' || m.status === 'Finished') &&
                    m.home_goals !== null &&
                    m.home_goals !== undefined &&
                    m.away_goals !== null &&
                    m.away_goals !== undefined;

                  return (
                    <button
                      key={m.fixture_id}
                      type="button"
                      onClick={() => onInspectMatch(m)}
                      className="w-full text-start p-3 rounded-lg border border-slate-100 hover:border-slate-300 hover:bg-slate-50/70 transition-colors space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        {/* Teams & Score: natural flow so Home & HomeGoals are always on the same side */}
                        <div className="flex items-center gap-2 min-w-0">
                          <TeamBadge src={m.home_logo} teamName={homeDisplay} size="sm" />
                          <span className="font-semibold text-slate-900 truncate max-w-[130px]">
                            {homeDisplay}
                          </span>
                          {hasScore ? (
                            <span className="inline-flex items-center gap-1 font-mono tabular-nums font-bold text-slate-900 px-1.5 shrink-0">
                              <span>{m.home_goals}</span>
                              <span>-</span>
                              <span>{m.away_goals}</span>
                            </span>
                          ) : (
                            <span className="text-slate-400 shrink-0">–</span>
                          )}
                          <span className="font-semibold text-slate-900 truncate max-w-[130px]">
                            {awayDisplay}
                          </span>
                          <TeamBadge src={m.away_logo} teamName={awayDisplay} size="sm" />
                        </div>

                        <div className="flex items-center gap-2 text-[11px] text-slate-500 shrink-0 font-mono tabular-nums">
                          {m.league && (
                            <>
                              <span className="font-sans text-[11px] text-slate-400 truncate max-w-[120px]">
                                {m.league}
                              </span>
                              <span className="text-slate-300">·</span>
                            </>
                          )}
                          <span>{m.dateKey}</span>
                          <span>{formatKickoffTime(m.date)}</span>
                          <span className="text-slate-300">·</span>
                          <span
                            className={`font-sans font-semibold ${
                              m.status === 'In Play'
                                ? 'text-emerald-700'
                                : m.status === 'Finished'
                                  ? 'text-slate-600'
                                  : 'text-blue-700'
                            }`}
                          >
                            {m.status === 'In Play'
                              ? `${t.statusLive}${m.status_detail ? ` ${m.status_detail}` : ''}`
                              : m.status === 'Finished'
                                ? t.statusFt
                                : t.statusPending}
                          </span>
                          <span className="text-slate-300">·</span>
                          <span className="font-semibold text-slate-900">{m.short_tip}</span>
                          <ConfidenceSignal
                            level={m.confidenceLevel}
                            score={m.confidenceScore}
                            lang={lang}
                            compact
                          />
                        </div>
                      </div>

                      {/* Stacked Probabilities: aligned with Home -> Draw -> Away visual direction */}
                      <div className="h-3 w-full rounded-md overflow-hidden flex bg-slate-100">
                        {m.homeProb > 0 && (
                          <div
                            className="bg-emerald-600 h-full flex items-center justify-center text-[10px] font-mono text-white font-medium"
                            style={{ width: `${m.homeProb}%` }}
                          >
                            {m.homeProb >= 15 ? `${m.homeProb}%` : ''}
                          </div>
                        )}
                        {m.drawProb > 0 && (
                          <div
                            className="bg-slate-400 h-full flex items-center justify-center text-[10px] font-mono text-white font-medium"
                            style={{ width: `${m.drawProb}%` }}
                          >
                            {m.drawProb >= 15 ? `${m.drawProb}%` : ''}
                          </div>
                        )}
                        {m.awayProb > 0 && (
                          <div
                            className="bg-blue-600 h-full flex items-center justify-center text-[10px] font-mono text-white font-medium"
                            style={{ width: `${m.awayProb}%` }}
                          >
                            {m.awayProb >= 15 ? `${m.awayProb}%` : ''}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-slate-500">
                        <span>{t.homeLabel}: {m.homeProb}%</span>
                        <span>{t.drawLabel}: {m.drawProb}%</span>
                        <span>{t.awayLabel}: {m.awayProb}%</span>
                        <span className="inline-flex items-center gap-1.5 text-slate-700">
                          <span
                            aria-hidden="true"
                            className={`w-1.5 h-1.5 rounded-full inline-block ${
                              m.bestSafePick.isStrong ? 'glow-dot-strong' : 'glow-dot-uncertain'
                            }`}
                          />
                          <span className="font-sans font-medium">
                            {localizePickShortCode(m.bestSafePick.code, lang)}
                          </span>
                          <strong className={m.bestSafePick.isStrong ? 'text-emerald-700' : 'text-slate-700'}>
                            {m.bestSafePick.prob}%
                          </strong>
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Status & Market Breakdown */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-6">
          <div>
            <div className="mb-4">
              <h2 className="text-base font-semibold text-slate-900">{t.leagueDistTitle}</h2>
              <p className="text-xs text-slate-500 mt-1">{t.leagueDistDesc}</p>
            </div>

            <div className="space-y-3">
              {[
                { label: t.statusFilterLive, count: liveCount, color: 'bg-emerald-600' },
                { label: t.statusFilterUpcoming, count: pendingCount, color: 'bg-blue-600' },
                { label: t.statusFilterFinished, count: finishedCount, color: 'bg-slate-500' },
              ].map((st) => {
                const pct = matches.length > 0 ? (st.count / matches.length) * 100 : 0;
                return (
                  <div key={st.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700">{st.label}</span>
                      <span className="font-mono tabular-nums text-slate-900 font-semibold">
                        {st.count} ({pct.toFixed(0)}%)
                      </span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${st.color}`}
                        style={{ width: `${Math.min(100, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 space-y-4">
            <div>
              <div className="text-xs font-semibold text-slate-700 mb-2">{t.tipDistLabel}</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(['1X', 'X2', '1', '2'] as const).map((tip) => (
                  <div
                    key={tip}
                    className="border border-slate-200 rounded-lg p-2.5 bg-slate-50/60 flex items-baseline justify-between"
                  >
                    <span className="font-mono text-xs font-bold text-slate-800">{tip}</span>
                    <span className="font-mono tabular-nums text-sm font-semibold text-slate-900">
                      {tipCounts[tip] ?? 0}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-slate-700 mb-2">{t.goalMarketsLabel}</div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="border border-slate-200 rounded-lg p-2.5 flex items-center justify-between">
                  <span className="text-slate-600">{t.ggLabel}</span>
                  <span className="font-mono tabular-nums font-bold text-slate-900">
                    {summary.ggCount}/{summary.totalMatches}
                  </span>
                </div>
                <div className="border border-slate-200 rounded-lg p-2.5 flex items-center justify-between">
                  <span className="text-slate-600">{t.overLabel}</span>
                  <span className="font-mono tabular-nums font-bold text-slate-900">
                    {summary.over25Count}/{summary.totalMatches}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Row 2: Model Probability vs Market Implied Probability (Expected Value Edge) */}
      <section id="value-edge" className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900">{t.evChartTitle}</h2>
            <p className="text-xs text-slate-500 mt-1">{t.evChartDesc}</p>
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-600 shrink-0">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600 inline-block" />
              {t.modelProbLabel}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-slate-300 inline-block" />
              {t.impliedProbLabel}
            </span>
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div key={idx} className="h-44 bg-slate-100 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : matchesWithOdds.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400">{t.noOddsData}</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {matchesWithOdds.map((m) => {
              const homeDisplay = localizeTeamName(m.home_team, lang);
              const awayDisplay = localizeTeamName(m.away_team, lang);
              const sides = [
                {
                  key: '1',
                  label: t.homeLabel,
                  model: m.homeProb,
                  implied: m.impliedHomeProb ?? 0,
                  ev: m.evHome ?? 0,
                  odd: m.homeOdd ?? 0,
                },
                {
                  key: 'X',
                  label: t.drawLabel,
                  model: m.drawProb,
                  implied: m.impliedDrawProb ?? 0,
                  ev: m.evDraw ?? 0,
                  odd: m.drawOdd ?? 0,
                },
                {
                  key: '2',
                  label: t.awayLabel,
                  model: m.awayProb,
                  implied: m.impliedAwayProb ?? 0,
                  ev: m.evAway ?? 0,
                  odd: m.awayOdd ?? 0,
                },
              ];

              return (
                <div
                  key={m.fixture_id}
                  onClick={() => onInspectMatch(m)}
                  className="border border-slate-200 hover:border-slate-300 rounded-lg p-4 cursor-pointer transition-colors space-y-3"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                    <div className="min-w-0">
                      <div className="text-[11px] font-mono tabular-nums text-slate-500 truncate">
                        {m.dateKey} · {formatKickoffTime(m.date)}
                        {m.league ? ` · ${m.league}` : ''}
                      </div>
                      <div className="text-xs font-semibold text-slate-900 truncate mt-0.5">
                        {homeDisplay} – {awayDisplay}
                      </div>
                    </div>
                    {m.isValueBet && (
                      <span className="font-mono tabular-nums text-[11px] font-semibold text-amber-700 shrink-0">
                        EV {m.bestEv.toFixed(2)}x
                      </span>
                    )}
                  </div>

                  <div className="space-y-3">
                    {sides.map((s) => (
                      <div key={s.key} className="space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-medium text-slate-700">
                            {s.label} ({s.key}) ·{' '}
                            <span className="font-mono text-slate-500">@{s.odd.toFixed(2)}</span>
                          </span>
                          <span
                            className={`font-mono tabular-nums ${
                              s.ev > 1.1 ? 'font-semibold text-amber-700' : 'text-slate-600'
                            }`}
                          >
                            {s.model}% / {s.implied.toFixed(0)}% · EV {s.ev.toFixed(2)}
                          </span>
                        </div>

                        <div className="space-y-1">
                          <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-emerald-600 rounded-full"
                              style={{ width: `${Math.min(100, s.model)}%` }}
                            />
                          </div>
                          <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-slate-400 rounded-full"
                              style={{ width: `${Math.min(100, s.implied)}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
