export interface MatchOdds {
  home: string;
  draw: string;
  away: string;
}

export interface AlternativePick {
  code: string;
  market: 'result' | 'double_chance' | 'dnb' | 'goals' | 'btts' | 'team_goals';
  prob: number;
  fairOdd: number;
  isStrong: boolean;
}

export interface ConfidenceFactors {
  entropyCertainty: number;
  dataQuality: number;
  marketAgreement: number | null;
  marginScore: number;
}

export interface RawMatch {
  fixture_id: number;
  date: string;
  league: string;
  competition_slug?: string;
  league_logo?: string;
  home_team: string;
  home_logo: string;
  away_team: string;
  away_logo: string;
  prediction_1x2: string | null;
  short_tip: string;
  percent_home: string;
  percent_draw: string;
  percent_away: string;
  prediction_gg: string;
  prediction_ou: string;
  advice: string;
  odds: MatchOdds | null;
  status: string;
  status_detail?: string;
  home_goals?: number | null;
  away_goals?: number | null;
  correct_1x2?: boolean;
  actual_1x2?: string;
  confidence_score?: number;
  confidence_level?: 'strong' | 'uncertain';
  confidence_factors?: ConfidenceFactors;
  best_safe_pick?: AlternativePick;
  alternative_picks?: AlternativePick[];
  expected_goals_home?: number;
  expected_goals_away?: number;
  prob_over_15?: number;
  prob_over_25?: number;
  prob_under_35?: number;
  prob_gg?: number;
}

export interface TeamStanding {
  id: string;
  rank: number;
  name: string;
  shortName: string;
  logo: string;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDiff: number;
  points: number;
}

export interface StandingsGroup {
  slug?: string;
  groupName: string;
  entries: TeamStanding[];
}

export interface CompetitionApiResponse {
  slug: string;
  leagueName: string;
  leagueLogo: string;
  seasonDisplay: string;
  todayDate: string;
  matches: RawMatch[];
  standingsGroups: StandingsGroup[];
  updatedAt: string;
}

export interface LaLigaApiResponse {
  todayDate: string;
  todayMatches: RawMatch[];
  upcomingMatches: RawMatch[];
  standings: TeamStanding[];
  updatedAt: string;
}

export interface HistoryDataset {
  total_1x2: number;
  correct_1x2: number;
  history_log: RawMatch[];
}

export interface PredictionsDataset {
  date: string;
  matches: RawMatch[];
}

export interface ParsedMatch extends RawMatch {
  dateKey: string;
  homeProb: number;
  drawProb: number;
  awayProb: number;
  maxProb: number;
  favoriteOutcome: '1' | 'X' | '2';
  homeOdd: number | null;
  drawOdd: number | null;
  awayOdd: number | null;
  impliedHomeProb: number | null;
  impliedDrawProb: number | null;
  impliedAwayProb: number | null;
  evHome: number | null;
  evDraw: number | null;
  evAway: number | null;
  bestEv: number;
  bestEvSide: '1' | 'X' | '2' | null;
  isValueBet: boolean;
  actualOutcome: '1' | 'X' | '2' | null;
  totalGoals: number | null;
  isGGCorrect: boolean | null;
  isOUCorrect: boolean | null;
  confidenceScore: number;
  confidenceLevel: 'strong' | 'uncertain';
  confidenceFactors: ConfidenceFactors;
  bestSafePick: AlternativePick;
  alternativePicks: AlternativePick[];
}

export interface DailySeriesPoint {
  dateKey: string;
  total: number;
  correct: number;
  dailyAccuracy: number;
  cumulativeTotal: number;
  cumulativeCorrect: number;
  cumulativeAccuracy: number;
  avgHomeProb: number;
  avgDrawProb: number;
  avgAwayProb: number;
}

export interface LeagueBreakdown {
  league: string;
  total: number;
  correct: number;
  accuracy: number;
  homeWins: number;
  draws: number;
  awayWins: number;
  avgGoals: number;
  valueBetsCount: number;
}

export interface TipBreakdown {
  tip: string;
  total: number;
  correct: number;
  accuracy: number;
}

export interface ProbabilityBucket {
  id: string;
  labelAr: string;
  labelEn: string;
  min: number;
  max: number;
  total: number;
  correct: number;
  accuracy: number;
  avgPredictedMax: number;
}

export interface SummaryMetrics {
  globalTotal: number;
  globalCorrect: number;
  globalAccuracy: number;
  logCount: number;
  logCorrect: number;
  logAccuracy: number;
  ggCorrect: number;
  ggTotal: number;
  ggAccuracy: number;
  ouCorrect: number;
  ouTotal: number;
  ouAccuracy: number;
  homeWins: number;
  draws: number;
  awayWins: number;
  avgGoalsPerMatch: number;
  valueBetsTotal: number;
  valueBetsHit: number;
  valueBetsHitRate: number;
  matchesWithOdds: number;
}

export interface MatchContextIntel {
  fixtureId: string;
  homeBudgetAr: string;
  awayBudgetAr: string;
  homeBudgetDisplay: string;
  awayBudgetDisplay: string;
  homeIssuesAr: string;
  awayIssuesAr: string;
  homeInjuries: string[];
  awayInjuries: string[];
  sourceType: 'espn_and_search' | 'search' | 'espn' | 'standings_derived';
  verifiedSources?: Array<{ title: string; uri: string }>;
}

