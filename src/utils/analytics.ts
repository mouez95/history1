import type { ParsedMatch, RawMatch } from '../types/football';

function parsePercent(val: string | undefined | null): number {
  if (!val) return 0;
  const num = parseFloat(String(val).replace('%', '').trim());
  return Number.isFinite(num) ? num : 0;
}

function parseOdd(val: string | undefined | null): number | null {
  if (!val || val === 'N/A') return null;
  const num = parseFloat(String(val));
  return Number.isFinite(num) && num > 1 ? num : null;
}

export function formatKickoffTime(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
}

export function parseMatch(raw: RawMatch): ParsedMatch {
  const homeProb = parsePercent(raw.percent_home);
  const drawProb = parsePercent(raw.percent_draw);
  const awayProb = parsePercent(raw.percent_away);
  const maxProb = Math.max(homeProb, drawProb, awayProb);

  let favoriteOutcome: '1' | 'X' | '2' = '1';
  if (awayProb >= homeProb && awayProb >= drawProb) {
    favoriteOutcome = '2';
  } else if (drawProb > homeProb && drawProb > awayProb) {
    favoriteOutcome = 'X';
  }

  const homeOdd = raw.odds ? parseOdd(raw.odds.home) : null;
  const drawOdd = raw.odds ? parseOdd(raw.odds.draw) : null;
  const awayOdd = raw.odds ? parseOdd(raw.odds.away) : null;

  let impliedHomeProb: number | null = null;
  let impliedDrawProb: number | null = null;
  let impliedAwayProb: number | null = null;

  if (homeOdd && drawOdd && awayOdd) {
    const rawSum = 1 / homeOdd + 1 / drawOdd + 1 / awayOdd;
    impliedHomeProb = Math.round(((1 / homeOdd) / rawSum) * 1000) / 10;
    impliedDrawProb = Math.round(((1 / drawOdd) / rawSum) * 1000) / 10;
    impliedAwayProb = Math.round(((1 / awayOdd) / rawSum) * 1000) / 10;
  }

  const evHome = homeOdd ? (homeProb / 100) * homeOdd : null;
  const evDraw = drawOdd ? (drawProb / 100) * drawOdd : null;
  const evAway = awayOdd ? (awayProb / 100) * awayOdd : null;

  let bestEv = 0;
  let bestEvSide: '1' | 'X' | '2' | null = null;

  if (evHome !== null && evHome > bestEv) {
    bestEv = evHome;
    bestEvSide = '1';
  }
  if (evDraw !== null && evDraw > bestEv) {
    bestEv = evDraw;
    bestEvSide = 'X';
  }
  if (evAway !== null && evAway > bestEv) {
    bestEv = evAway;
    bestEvSide = '2';
  }

  const tipProb =
    raw.short_tip === '1'
      ? homeProb
      : raw.short_tip === '2'
        ? awayProb
        : raw.short_tip === '1X'
          ? homeProb + drawProb
          : raw.short_tip === 'X2'
            ? drawProb + awayProb
            : drawProb;

  const fallbackConfidenceScore = Math.round(
    Math.min(96, Math.max(20, tipProb * 0.65 + Math.abs(homeProb - awayProb) * 0.45))
  );
  const confidenceScore = raw.confidence_score ?? fallbackConfidenceScore;
  const confidenceLevel: 'strong' | 'uncertain' =
    raw.confidence_level ?? (confidenceScore >= 64 && tipProb >= 62 ? 'strong' : 'uncertain');

  const confidenceFactors = raw.confidence_factors ?? {
    entropyCertainty: Math.round(Math.min(100, Math.abs(homeProb - awayProb) * 1.8)),
    dataQuality: 65,
    marketAgreement: null,
    marginScore: Math.round(Math.min(100, Math.abs(homeProb - awayProb) * 2.1)),
  };

  const pct1X = homeProb + drawProb;
  const pctX2 = drawProb + awayProb;
  const fallbackBestSafePick = {
    code: pct1X >= pctX2 ? '1X' : 'X2',
    market: 'double_chance' as const,
    prob: Math.max(pct1X, pctX2),
    fairOdd: Number((100 / Math.max(1, Math.max(pct1X, pctX2))).toFixed(2)),
    isStrong: Math.max(pct1X, pctX2) >= 72,
  };

  const bestSafePick = raw.best_safe_pick ?? fallbackBestSafePick;
  const alternativePicks = raw.alternative_picks ?? [fallbackBestSafePick];

  return {
    ...raw,
    dateKey: raw.date.slice(0, 10),
    homeProb,
    drawProb,
    awayProb,
    maxProb,
    favoriteOutcome,
    homeOdd,
    drawOdd,
    awayOdd,
    impliedHomeProb,
    impliedDrawProb,
    impliedAwayProb,
    evHome,
    evDraw,
    evAway,
    bestEv,
    bestEvSide,
    isValueBet: bestEv > 1.1,
    actualOutcome: null,
    totalGoals: null,
    isGGCorrect: null,
    isOUCorrect: null,
    confidenceScore,
    confidenceLevel,
    confidenceFactors,
    bestSafePick,
    alternativePicks,
  };
}

export interface UpcomingSummary {
  totalMatches: number;
  leaguesCount: number;
  avgHomeProb: number;
  avgDrawProb: number;
  avgAwayProb: number;
  valueBetsCount: number;
  peakEv: number;
  ggCount: number;
  over25Count: number;
  withOddsCount: number;
  strongConfidenceCount: number;
  uncertainCount: number;
}

export function computeUpcomingSummary(matches: ParsedMatch[]): UpcomingSummary {
  const totalMatches = matches.length;
  const leagues = new Set(matches.map((m) => m.league));

  if (totalMatches === 0) {
    return {
      totalMatches: 0,
      leaguesCount: 0,
      avgHomeProb: 0,
      avgDrawProb: 0,
      avgAwayProb: 0,
      valueBetsCount: 0,
      peakEv: 0,
      ggCount: 0,
      over25Count: 0,
      withOddsCount: 0,
      strongConfidenceCount: 0,
      uncertainCount: 0,
    };
  }

  const avgHomeProb =
    Math.round((matches.reduce((s, m) => s + m.homeProb, 0) / totalMatches) * 10) / 10;
  const avgDrawProb =
    Math.round((matches.reduce((s, m) => s + m.drawProb, 0) / totalMatches) * 10) / 10;
  const avgAwayProb =
    Math.round((matches.reduce((s, m) => s + m.awayProb, 0) / totalMatches) * 10) / 10;

  const valueBetsCount = matches.filter((m) => m.isValueBet).length;
  const peakEv = matches.reduce((max, m) => (m.bestEv > max ? m.bestEv : max), 0);
  const ggCount = matches.filter((m) => m.prediction_gg === 'GG').length;
  const over25Count = matches.filter((m) => m.prediction_ou === 'Over 2.5').length;
  const withOddsCount = matches.filter((m) => m.homeOdd !== null).length;
  const strongConfidenceCount = matches.filter((m) => m.confidenceLevel === 'strong').length;
  const uncertainCount = totalMatches - strongConfidenceCount;

  return {
    totalMatches,
    leaguesCount: leagues.size,
    avgHomeProb,
    avgDrawProb,
    avgAwayProb,
    valueBetsCount,
    peakEv,
    ggCount,
    over25Count,
    withOddsCount,
    strongConfidenceCount,
    uncertainCount,
  };
}

export interface UpcomingLeagueSummary {
  league: string;
  count: number;
  avgHomeProb: number;
  avgDrawProb: number;
  avgAwayProb: number;
  valueBetsCount: number;
}

export function computeUpcomingLeagues(matches: ParsedMatch[]): UpcomingLeagueSummary[] {
  const map = new Map<string, ParsedMatch[]>();
  for (const m of matches) {
    const list = map.get(m.league) ?? [];
    list.push(m);
    map.set(m.league, list);
  }

  return Array.from(map.entries())
    .map(([league, list]) => ({
      league,
      count: list.length,
      avgHomeProb: Math.round((list.reduce((s, m) => s + m.homeProb, 0) / list.length) * 10) / 10,
      avgDrawProb: Math.round((list.reduce((s, m) => s + m.drawProb, 0) / list.length) * 10) / 10,
      avgAwayProb: Math.round((list.reduce((s, m) => s + m.awayProb, 0) / list.length) * 10) / 10,
      valueBetsCount: list.filter((m) => m.isValueBet).length,
    }))
    .sort((a, b) => b.count - a.count || a.league.localeCompare(b.league));
}

export function findBetOfTheDay(matches: ParsedMatch[]): ParsedMatch | null {
  if (matches.length === 0) return null;

  let bestMatch: ParsedMatch | null = null;
  let bestVal = 0;

  for (const m of matches) {
    if (m.bestEv > bestVal) {
      bestVal = m.bestEv;
      bestMatch = m;
    }
  }

  if (!bestMatch || bestVal === 0) {
    let maxWinProb = -1;
    for (const m of matches) {
      const top = Math.max(m.homeProb, m.awayProb);
      if (top > maxWinProb) {
        maxWinProb = top;
        bestMatch = m;
      }
    }
  }

  return bestMatch;
}

export function exportMatchesToCsv(matches: ParsedMatch[]): void {
  const headers = [
    'Fixture ID',
    'Date',
    'League',
    'Home Team',
    'Away Team',
    'Home Prob (%)',
    'Draw Prob (%)',
    'Away Prob (%)',
    'Short Tip',
    'GG/NG',
    'Over/Under',
    'Home Odds',
    'Draw Odds',
    'Away Odds',
    'Best EV',
    'Advice',
  ];

  const escapeCsv = (val: string | number | boolean | null | undefined) => {
    const str = val === null || val === undefined ? '' : String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = matches.map((m) =>
    [
      m.fixture_id,
      m.dateKey,
      m.league,
      m.home_team,
      m.away_team,
      m.homeProb,
      m.drawProb,
      m.awayProb,
      m.short_tip,
      m.prediction_gg,
      m.prediction_ou,
      m.homeOdd ?? '',
      m.drawOdd ?? '',
      m.awayOdd ?? '',
      m.bestEv > 0 ? m.bestEv.toFixed(2) : '',
      m.advice,
    ]
      .map(escapeCsv)
      .join(',')
  );

  const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `football-upcoming-predictions-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
