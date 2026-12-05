import { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import type { MatchContextIntel, ParsedMatch, StandingsGroup, TeamStanding } from '../types/football';
import { formatKickoffTime } from '../utils/analytics';
import { cosmicAudio } from '../utils/cosmicAudio';
import { copy, type Lang } from '../utils/i18n';
import {
  localizeAdvice,
  localizePickLabel,
  localizeTeamName,
} from '../utils/localize';
import { computeSeventhScience } from '../utils/seventhScience';
import { ConfidenceSignal } from './ConfidenceSignal';
import { CrystalTarotPortal } from './CrystalTarotPortal';
import { TeamBadge } from './TeamBadge';
import { fetchMatchContextIntel } from '../utils/tarotOracle';

interface MatchDetailModalProps {
  match: ParsedMatch | null;
  standingsGroups?: StandingsGroup[];
  onClose: () => void;
  lang: Lang;
}

function findTeamStanding(
  teamName: string,
  groups: StandingsGroup[],
  competitionSlug?: string
): TeamStanding | undefined {
  const target = teamName.trim().toLowerCase();
  if (!target || groups.length === 0) return undefined;

  const searchInGroups = (subset: StandingsGroup[]): TeamStanding | undefined => {
    for (const g of subset) {
      const exact = g.entries.find(
        (e) =>
          e.name.trim().toLowerCase() === target ||
          e.shortName.trim().toLowerCase() === target
      );
      if (exact) return exact;
    }

    for (const g of subset) {
      const partial = g.entries.find((e) => {
        const n = e.name.trim().toLowerCase();
        const s = e.shortName.trim().toLowerCase();
        return (
          n.includes(target) ||
          target.includes(n) ||
          (s.length >= 3 && (s.includes(target) || target.includes(s)))
        );
      });
      if (partial) return partial;
    }

    return undefined;
  };

  if (competitionSlug) {
    const scoped = groups.filter((g) => g.slug === competitionSlug);
    if (scoped.length > 0) {
      const foundScoped = searchInGroups(scoped);
      if (foundScoped) return foundScoped;
    }
  }

  return searchInGroups(groups);
}

function RadiantCrystalIcon() {
  return (
    <svg viewBox="0 0 48 48" className="w-8 h-8 shrink-0" aria-hidden="true">
      <defs>
        <linearGradient id="crystal-body" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#67e8f9" />
          <stop offset="45%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#818cf8" />
        </linearGradient>
        <radialGradient id="crystal-aura" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#22d3ee" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="24" cy="24" r="22" fill="url(#crystal-aura)" />
      <polygon
        points="24,4 37,16 33,38 24,45 15,38 11,16"
        fill="url(#crystal-body)"
        stroke="#ecfeff"
        strokeWidth="1.6"
      />
      <polyline points="24,4 24,45" stroke="#e0f2fe" strokeWidth="1.2" opacity="0.85" />
      <polyline points="11,16 24,22 37,16" fill="none" stroke="#e0f2fe" strokeWidth="1.2" opacity="0.85" />
      <polyline points="15,38 24,22 33,38" fill="none" stroke="#bae6fd" strokeWidth="1.1" opacity="0.7" />
    </svg>
  );
}

export function MatchDetailModal({
  match,
  standingsGroups = [],
  onClose,
  lang,
}: MatchDetailModalProps) {
  const [crystalOpen, setCrystalOpen] = useState(false);
  const [matchContext, setMatchContext] = useState<MatchContextIntel | undefined>(undefined);
  const t = copy[lang];

  useEffect(() => {
    setCrystalOpen(false);
    setMatchContext(undefined);
  }, [match?.fixture_id]);

  useEffect(() => {
    if (!match || crystalOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [match, crystalOpen, onClose]);

  const homeStanding = useMemo(
    () =>
      match
        ? findTeamStanding(match.home_team, standingsGroups, match.competition_slug)
        : undefined,
    [match, standingsGroups]
  );
  const awayStanding = useMemo(
    () =>
      match
        ? findTeamStanding(match.away_team, standingsGroups, match.competition_slug)
        : undefined,
    [match, standingsGroups]
  );

  useEffect(() => {
    if (!match) return;
    let alive = true;
    void fetchMatchContextIntel(match, homeStanding, awayStanding).then((intel) => {
      if (alive && intel) setMatchContext(intel);
    });
    return () => {
      alive = false;
    };
  }, [match, homeStanding, awayStanding]);

  const seventh = useMemo(
    () => (match ? computeSeventhScience(match, homeStanding, awayStanding, matchContext) : null),
    [match, homeStanding, awayStanding, matchContext]
  );

  if (!match || !seventh) return null;

  const homeDisplay = localizeTeamName(match.home_team, lang);
  const awayDisplay = localizeTeamName(match.away_team, lang);
  const adviceDisplay = localizeAdvice(
    match.short_tip,
    match.home_team,
    match.away_team,
    match.advice,
    lang
  );

  const rows = [
    {
      label: `${t.homeLabel} (1)`,
      model: match.homeProb,
      implied: match.impliedHomeProb,
      odd: match.homeOdd,
      ev: match.evHome,
    },
    {
      label: `${t.drawLabel} (X)`,
      model: match.drawProb,
      implied: match.impliedDrawProb,
      odd: match.drawOdd,
      ev: match.evDraw,
    },
    {
      label: `${t.awayLabel} (2)`,
      model: match.awayProb,
      implied: match.impliedAwayProb,
      odd: match.awayOdd,
      ev: match.evAway,
    },
  ];

  const factorRows = [
    { label: t.factorEntropy, value: match.confidenceFactors.entropyCertainty },
    { label: t.factorMargin, value: match.confidenceFactors.marginScore },
    { label: t.factorData, value: match.confidenceFactors.dataQuality },
    ...(match.confidenceFactors.marketAgreement !== null
      ? [{ label: t.factorMarket, value: match.confidenceFactors.marketAgreement }]
      : []),
  ];

  return (
    <>
      <div
        className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-4"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-label={t.detailTitle}
      >
        <div
          className="bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 shadow-xl space-y-5"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-start justify-between gap-4 border-b border-slate-100 dark:border-zinc-800 pb-4">
            <div>
              <div className="text-xs text-slate-500 dark:text-zinc-400 flex flex-wrap items-center gap-3">
                <span className="font-mono tabular-nums">
                  {match.dateKey} · {formatKickoffTime(match.date)}
                </span>
                <span className="text-slate-300 dark:text-zinc-700">·</span>
                <ConfidenceSignal
                  level={match.confidenceLevel}
                  score={match.confidenceScore}
                  lang={lang}
                />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-zinc-100 mt-1">
                {t.detailTitle}
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 dark:text-zinc-500 hover:text-slate-700 dark:hover:text-zinc-200 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-900 transition-colors"
              aria-label={t.close}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Radiant Crystal 3D Tarot Oracle Portal Button */}
          <button
            type="button"
            onClick={() => {
              cosmicAudio.setMuted(false);
              cosmicAudio.unlock();
              setCrystalOpen(true);
            }}
            className="w-full rounded-xl p-3.5 bg-slate-950 dark:bg-zinc-900 hover:bg-slate-900 dark:hover:bg-zinc-800 border border-cyan-400/50 text-white flex items-center justify-between gap-3 transition-all shadow-[0_0_24px_rgba(34,211,238,0.22)] hover:shadow-[0_0_32px_rgba(34,211,238,0.4)] group"
          >
            <div className="flex items-center gap-3 min-w-0 text-start">
              <div className="group-hover:scale-110 transition-transform duration-300">
                <RadiantCrystalIcon />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-cyan-200 truncate">
                  {t.radiantCrystalBtn}
                </div>
                <div className="text-[11px] text-slate-300 truncate mt-0.5">
                  {t.radiantCrystalSub}
                </div>
              </div>
            </div>
            <span className="px-3 py-1.5 rounded-lg bg-cyan-500/20 border border-cyan-300/40 text-xs font-semibold text-cyan-100 shrink-0">
              {lang === 'ar' ? 'دخول البوابة' : 'Ouvrir'}
            </span>
          </button>

          {/* The Seventh Science (العلم السابع) Unified Breakdown */}
          <div className="space-y-2.5 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-xs font-bold text-slate-900 dark:text-zinc-100">
                {t.seventhSectionTitle}
              </h4>
              <span className="text-[11px] font-mono tabular-nums text-slate-600 dark:text-zinc-300">
                {t.seventhIndexLabel}:{' '}
                <strong className="text-emerald-700 dark:text-emerald-400">
                  {seventh.seventhVerdictIndexPct}%
                </strong>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
              <div className="border border-slate-200 dark:border-zinc-800 rounded-lg p-3 bg-slate-50/50 dark:bg-zinc-900/70 space-y-1">
                <div className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                  {t.scienceAlgorithmsLabel}
                </div>
                <div className="font-semibold text-slate-900 dark:text-zinc-100 tabular-nums">
                  {lang === 'ar' ? seventh.algorithmsSummaryAr : seventh.algorithmsSummaryFr}
                </div>
                <div className="text-[11px] text-slate-600 dark:text-zinc-400">
                  {lang === 'ar' ? seventh.algorithmicEdgeLabelAr : `${match.maxProb}%`}
                </div>
              </div>

              <div className="border border-slate-200 dark:border-zinc-800 rounded-lg p-3 bg-slate-50/50 dark:bg-zinc-900/70 space-y-1">
                <div className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                  {t.scienceNumerologyLabel}
                </div>
                <div className="font-mono font-bold text-slate-900 dark:text-zinc-100 tabular-nums">
                  {seventh.homeRootDigit} ⇄ {seventh.awayRootDigit} · #{seventh.matchDestinyDigit}
                </div>
                <div className="text-[11px] text-slate-600 dark:text-zinc-400 truncate">
                  {lang === 'ar' ? seventh.numerologyLeaderAr : seventh.numerologyLeaderFr}
                </div>
              </div>

              <div className="border border-slate-200 dark:border-zinc-800 rounded-lg p-3 bg-slate-50/50 dark:bg-zinc-900/70 space-y-1">
                <div className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                  {t.scienceDarkAstroLabel}
                </div>
                <div className="font-semibold text-rose-700 dark:text-rose-400 tabular-nums">
                  {lang === 'ar' ? seventh.darkOmenTitleAr : seventh.darkOmenTitleFr}
                </div>
                <div className="text-[11px] font-mono tabular-nums text-slate-600 dark:text-zinc-400">
                  {seventh.darkTensionPct}%
                </div>
              </div>

              <div className="border border-slate-200 dark:border-zinc-800 rounded-lg p-3 bg-slate-50/50 dark:bg-zinc-900/70 space-y-1">
                <div className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                  {t.scienceAstronomyLabel}
                </div>
                <div className="font-semibold text-slate-900 dark:text-zinc-100">
                  {lang === 'ar' ? seventh.celestialSignAr : seventh.celestialSignFr}
                </div>
                <div className="text-[11px] text-slate-600 dark:text-zinc-400 tabular-nums">
                  {lang === 'ar'
                    ? `${seventh.lunarPhaseAr} · ${seventh.astralHarmonyPct}%`
                    : `${seventh.lunarPhaseFr} · ${seventh.astralHarmonyPct}%`}
                </div>
              </div>

              <div className="border border-slate-200 dark:border-zinc-800 rounded-lg p-3 bg-slate-50/50 dark:bg-zinc-900/70 space-y-1">
                <div className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                  {t.sciencePsychologyLabel}
                </div>
                <div className="font-mono font-bold text-slate-900 dark:text-zinc-100 tabular-nums">
                  {seventh.psychHomePct}% ⇄ {seventh.psychAwayPct}%
                </div>
                <div className="text-[11px] text-slate-600 dark:text-zinc-400 truncate">
                  {lang === 'ar' ? seventh.psychDynamicAr : seventh.psychDynamicFr}
                </div>
              </div>

              <div className="border border-slate-200 dark:border-zinc-800 rounded-lg p-3 bg-slate-50/50 dark:bg-zinc-900/70 flex items-center justify-between gap-2">
                <div className="min-w-0 space-y-1">
                  <div className="text-[11px] font-medium text-slate-500 dark:text-zinc-400 truncate">
                    {t.scienceJafrLabel}
                  </div>
                  <div className="font-bold text-amber-700 dark:text-amber-400 tabular-nums">
                    {t.jafrHeartLabel}: {seventh.jafrHeart}
                  </div>
                  <div className="text-[11px] font-mono tabular-nums text-slate-600 dark:text-zinc-400">
                    {t.jafrConstantLabel}: {seventh.jafrMagicConstant}
                  </div>
                </div>
                <div
                  dir="ltr"
                  className="grid grid-cols-3 gap-0.5 shrink-0 font-mono tabular-nums text-[10px]"
                  aria-label="Al-Jafr 3x3 Magic Square"
                >
                  {seventh.magicSquareGrid.flatMap((row, rIdx) =>
                    row.map((val, cIdx) => {
                      const isCenter = rIdx === 1 && cIdx === 1;
                      return (
                        <span
                          key={`${rIdx}-${cIdx}`}
                          className={`w-5 h-5 flex items-center justify-center rounded-xs border ${
                            isCenter
                              ? 'border-amber-500/70 bg-amber-500/15 font-bold text-amber-700 dark:text-amber-300'
                              : 'border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-300'
                          }`}
                        >
                          {val}
                        </span>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Teams Header */}
          <div className="flex items-center justify-between gap-4 py-1">
            <div className="flex flex-col items-center text-center gap-2 flex-1 min-w-0">
              <TeamBadge src={match.home_logo} teamName={homeDisplay} size="lg" />
              <span className="text-sm font-bold text-slate-900 dark:text-zinc-100 truncate max-w-full">
                {homeDisplay}
              </span>
            </div>

            <div className="flex flex-col items-center shrink-0 px-3">
              {(match.status === 'In Play' || match.status === 'Finished') &&
              match.home_goals !== null &&
              match.home_goals !== undefined &&
              match.away_goals !== null &&
              match.away_goals !== undefined ? (
                <>
                  <div className="inline-flex items-center justify-center gap-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-zinc-100">
                    <span>{match.home_goals}</span>
                    <span>-</span>
                    <span>{match.away_goals}</span>
                  </div>
                  <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 mt-1">
                    {match.status === 'In Play'
                      ? `${t.statusLive}${match.status_detail ? ` · ${match.status_detail}` : ''}`
                      : t.statusFt}
                  </span>
                </>
              ) : (
                <span className="text-sm font-mono font-bold text-slate-400 dark:text-zinc-500">
                  VS
                </span>
              )}
            </div>

            <div className="flex flex-col items-center text-center gap-2 flex-1 min-w-0">
              <TeamBadge src={match.away_logo} teamName={awayDisplay} size="lg" />
              <span className="text-sm font-bold text-slate-900 dark:text-zinc-100 truncate max-w-full">
                {awayDisplay}
              </span>
            </div>
          </div>

          {/* Direct Team-vs-Team Standings Comparison */}
          <div className="border border-slate-200 dark:border-zinc-800 rounded-lg overflow-hidden">
            <div className="bg-slate-50 dark:bg-zinc-900 px-3 py-2 border-b border-slate-200 dark:border-zinc-800 text-xs font-semibold text-slate-700 dark:text-zinc-300">
              {t.teamComparisonTitle}
            </div>
            <div className="divide-y divide-slate-100 dark:divide-zinc-800/80 text-xs">
              <div className="grid grid-cols-3 py-2 px-3 items-center font-mono tabular-nums">
                <div className="text-start font-bold text-slate-900 dark:text-zinc-100">
                  {homeStanding ? `#${homeStanding.rank}` : '—'}
                </div>
                <div className="text-center font-sans text-slate-500 dark:text-zinc-400">
                  {t.rankLabel}
                </div>
                <div className="text-end font-bold text-slate-900 dark:text-zinc-100">
                  {awayStanding ? `#${awayStanding.rank}` : '—'}
                </div>
              </div>
              <div className="grid grid-cols-3 py-2 px-3 items-center font-mono tabular-nums">
                <div className="text-start font-bold text-emerald-700 dark:text-emerald-400">
                  {homeStanding ? homeStanding.points : '—'}
                </div>
                <div className="text-center font-sans text-slate-500 dark:text-zinc-400">
                  {t.pointsLabel}
                </div>
                <div className="text-end font-bold text-blue-700 dark:text-blue-400">
                  {awayStanding ? awayStanding.points : '—'}
                </div>
              </div>
              <div className="grid grid-cols-3 py-2 px-3 items-center font-mono tabular-nums">
                <div className="text-start text-slate-800 dark:text-zinc-200">
                  {homeStanding
                    ? `${homeStanding.wins}-${homeStanding.draws}-${homeStanding.losses}`
                    : '—'}
                </div>
                <div className="text-center font-sans text-slate-500 dark:text-zinc-400">
                  {t.recordLabel}
                </div>
                <div className="text-end text-slate-800 dark:text-zinc-200">
                  {awayStanding
                    ? `${awayStanding.wins}-${awayStanding.draws}-${awayStanding.losses}`
                    : '—'}
                </div>
              </div>
              <div className="grid grid-cols-3 py-2 px-3 items-center font-mono tabular-nums">
                <div className="text-start text-slate-800 dark:text-zinc-200">
                  {homeStanding
                    ? `${homeStanding.goalsFor} : ${homeStanding.goalsAgainst}`
                    : '—'}
                </div>
                <div className="text-center font-sans text-slate-500 dark:text-zinc-400">
                  {t.goalsForAgainstLabel}
                </div>
                <div className="text-end text-slate-800 dark:text-zinc-200">
                  {awayStanding
                    ? `${awayStanding.goalsFor} : ${awayStanding.goalsAgainst}`
                    : '—'}
                </div>
              </div>
              <div className="grid grid-cols-3 py-2 px-3 items-center font-mono tabular-nums">
                <div className="text-start font-semibold text-slate-900 dark:text-zinc-100">
                  {match.expected_goals_home !== undefined
                    ? match.expected_goals_home.toFixed(2)
                    : '—'}
                </div>
                <div className="text-center font-sans text-slate-500 dark:text-zinc-400">
                  {t.xgLabel}
                </div>
                <div className="text-end font-semibold text-slate-900 dark:text-zinc-100">
                  {match.expected_goals_away !== undefined
                    ? match.expected_goals_away.toFixed(2)
                    : '—'}
                </div>
              </div>
            </div>
          </div>

          {/* High-Probability Algorithmic Alternative Options */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold text-slate-800 dark:text-zinc-200">
                {t.algoAlternativesTitle}
              </h4>
              <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-zinc-400">
                {t.algoCertaintyScore}:{' '}
                <strong className="text-slate-900 dark:text-zinc-100">
                  {match.confidenceScore}%
                </strong>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {match.alternativePicks.map((opt) => (
                <div
                  key={opt.code}
                  className="border border-slate-200 dark:border-zinc-800 rounded-lg p-3 flex items-center justify-between gap-3 bg-slate-50/50 dark:bg-zinc-900/70"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      aria-hidden="true"
                      className={`w-2.5 h-2.5 rounded-full inline-block shrink-0 ${
                        opt.isStrong ? 'glow-dot-strong' : 'glow-dot-uncertain'
                      }`}
                    />
                    <span className="text-xs font-semibold text-slate-900 dark:text-zinc-100 truncate">
                      {localizePickLabel(opt.code, match.home_team, match.away_team, lang)}
                    </span>
                  </div>
                  <div className="text-end shrink-0 font-mono tabular-nums">
                    <div
                      className={`text-xs font-bold ${
                        opt.isStrong
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-red-700 dark:text-red-400'
                      }`}
                    >
                      {opt.prob}%
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-zinc-400">
                      {t.fairOddLabel} {opt.fairOdd.toFixed(2)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Confidence Sensitivity Factors */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            {factorRows.map((f) => (
              <div
                key={f.label}
                className="border border-slate-200 dark:border-zinc-800 rounded-lg p-2.5 space-y-1.5"
              >
                <div className="text-[11px] text-slate-500 dark:text-zinc-400 truncate">
                  {f.label}
                </div>
                <div className="text-sm font-mono tabular-nums font-bold text-slate-900 dark:text-zinc-100">
                  {f.value}%
                </div>
                <div className="h-1.5 bg-slate-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                  <div
                    className={f.value >= 64 ? 'h-full bg-emerald-600' : 'h-full bg-red-500'}
                    style={{ width: `${Math.min(100, f.value)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Probability vs Implied Table */}
          <div>
            <h4 className="text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-2">
              {t.modelVsMarket}
            </h4>
            <div className="border border-slate-200 dark:border-zinc-800 rounded-lg overflow-hidden">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-zinc-900 border-b border-slate-200 dark:border-zinc-800 text-slate-500 dark:text-zinc-400">
                    <th className="py-2 px-3 text-start font-medium">{t.colTip}</th>
                    <th className="py-2 px-3 text-end font-medium">{t.modelProb}</th>
                    <th className="py-2 px-3 text-end font-medium">{t.oddsLabel}</th>
                    <th className="py-2 px-3 text-end font-medium">{t.marketImplied}</th>
                    <th className="py-2 px-3 text-end font-medium">{t.expectedValue}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80 font-mono tabular-nums">
                  {rows.map((r) => (
                    <tr key={r.label}>
                      <td className="py-2 px-3 font-sans font-medium text-slate-800 dark:text-zinc-200">
                        {r.label}
                      </td>
                      <td className="py-2 px-3 text-end font-semibold text-slate-900 dark:text-zinc-100">
                        {r.model}%
                      </td>
                      <td className="py-2 px-3 text-end text-slate-600 dark:text-zinc-300">
                        {r.odd ? r.odd.toFixed(2) : '—'}
                      </td>
                      <td className="py-2 px-3 text-end text-slate-600 dark:text-zinc-300">
                        {r.implied ? `${r.implied.toFixed(1)}%` : '—'}
                      </td>
                      <td className="py-2 px-3 text-end">
                        {r.ev ? (
                          <span
                            className={
                              r.ev > 1.1
                                ? 'font-semibold text-amber-700 dark:text-amber-400'
                                : 'text-slate-600 dark:text-zinc-300'
                            }
                          >
                            {r.ev.toFixed(2)}x
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Advice & Goal Markets */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="border border-slate-200 dark:border-zinc-800 rounded-lg p-3 bg-slate-50/60 dark:bg-zinc-900/70">
              <div className="text-[11px] text-slate-500 dark:text-zinc-400">{t.adviceLabel}</div>
              <div className="text-xs font-semibold text-slate-900 dark:text-zinc-100 mt-1">
                {adviceDisplay}
              </div>
            </div>
            <div className="border border-slate-200 dark:border-zinc-800 rounded-lg p-3 bg-slate-50/60 dark:bg-zinc-900/70">
              <div className="text-[11px] text-slate-500 dark:text-zinc-400">{t.goalMarkets}</div>
              <div className="text-xs font-mono font-semibold text-slate-900 dark:text-zinc-100 mt-1">
                {match.prediction_gg} · {match.prediction_ou} · {t.colTip}: {match.short_tip}
              </div>
            </div>
          </div>
        </div>
      </div>

      {crystalOpen && (
        <CrystalTarotPortal
          match={match}
          homeStanding={homeStanding}
          awayStanding={awayStanding}
          onClose={() => setCrystalOpen(false)}
        />
      )}
    </>
  );
}
