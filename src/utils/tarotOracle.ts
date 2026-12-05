import type { MatchContextIntel, ParsedMatch, TeamStanding } from '../types/football';
import {
  localizeSpokenPickLabel,
  localizeTeamName,
  sanitizeTunisianSpeechText,
} from './localize';
import { computeSeventhScience, type SeventhScienceReading } from './seventhScience';
import {
  SILVER_SURPRISE_ARCHETYPE,
  TWENTY_SEVEN_TAROT_DECK,
  type TarotArchetypeDef,
  type TarotArchetypeId,
} from './tarotDeck27';

export type TarotCardChapterId = TarotArchetypeId;

export interface TarotCardReading {
  slotIndex: number; // 0..6 for the 7 chosen cards, 7 for the 8th silver surprise card
  deckIndex: number; // 0..26 in the 27-card deck, 27 for 8th silver card
  id: TarotArchetypeId;
  roman: string;
  accentHex: string;
  speechBeatsAr: string[];
  isVerdictCard?: boolean;
  isSurpriseCard?: boolean;
  isStrongVerdict?: boolean;
  approxScore?: string;
  surpriseProbability?: number;
}

function poissonPmf(k: number, lam: number): number {
  let fact = 1;
  for (let i = 2; i <= k; i++) fact *= i;
  return (Math.pow(lam, k) * Math.exp(-lam)) / fact;
}

function computeApproximateScore(match: ParsedMatch): { home: number; away: number } {
  if (
    match.status === 'Finished' &&
    match.home_goals !== null &&
    match.home_goals !== undefined &&
    match.away_goals !== null &&
    match.away_goals !== undefined
  ) {
    return { home: match.home_goals, away: match.away_goals };
  }

  const lamH = match.expected_goals_home ?? (match.homeProb >= match.awayProb ? 1.55 : 1.05);
  const lamA = match.expected_goals_away ?? (match.awayProb > match.homeProb ? 1.5 : 0.95);

  let bestH = Math.round(lamH);
  let bestA = Math.round(lamA);
  let bestP = -1;

  for (let h = 0; h <= 4; h++) {
    for (let a = 0; a <= 4; a++) {
      if (match.short_tip === '1' && h <= a) continue;
      if (match.short_tip === '2' && a <= h) continue;
      if (match.short_tip === 'X' && h !== a) continue;
      if (match.short_tip === '1X' && h < a) continue;
      if (match.short_tip === 'X2' && a < h) continue;

      const p = poissonPmf(h, lamH) * poissonPmf(a, lamA);
      if (p > bestP) {
        bestP = p;
        bestH = h;
        bestA = a;
      }
    }
  }

  if (
    match.status === 'In Play' &&
    match.home_goals !== null &&
    match.home_goals !== undefined &&
    match.away_goals !== null &&
    match.away_goals !== undefined
  ) {
    bestH = Math.max(bestH, match.home_goals);
    bestA = Math.max(bestA, match.away_goals);
  }

  return { home: bestH, away: bestA };
}

const clientContextCache = new Map<string, Promise<MatchContextIntel | undefined>>();

export function fetchMatchContextIntel(
  match: ParsedMatch,
  homeStanding?: TeamStanding,
  awayStanding?: TeamStanding
): Promise<MatchContextIntel | undefined> {
  const key = `${match.fixture_id}:${match.home_team}:${match.away_team}`;
  const existing = clientContextCache.get(key);
  if (existing) return existing;

  const params = new URLSearchParams({
    fixtureId: String(match.fixture_id),
    slug: match.competition_slug || '',
    home: match.home_team,
    away: match.away_team,
    league: match.league || '',
  });
  if (homeStanding) {
    params.set('homeRank', String(homeStanding.rank));
    params.set('homePlayed', String(homeStanding.played));
    params.set('homeGf', String(homeStanding.goalsFor));
    params.set('homeGa', String(homeStanding.goalsAgainst));
  }
  if (awayStanding) {
    params.set('awayRank', String(awayStanding.rank));
    params.set('awayPlayed', String(awayStanding.played));
    params.set('awayGf', String(awayStanding.goalsFor));
    params.set('awayGa', String(awayStanding.goalsAgainst));
  }

  const req = fetch(`/api/match-context?${params.toString()}`)
    .then(async (res) => {
      if (!res.ok) return undefined;
      return (await res.json()) as MatchContextIntel;
    })
    .catch(() => undefined);

  if (clientContextCache.size >= 40) {
    const oldest = clientContextCache.keys().next().value;
    if (oldest) clientContextCache.delete(oldest);
  }
  clientContextCache.set(key, req);
  return req;
}

/**
 * Scrubs raw numerical tokens from dynamic external context phrases so the Developer speaks
 * pure, eloquent Tunisian Darja prose without reciting raw numbers.
 */
function cleanNarrativePhrase(raw: string): string {
  return raw
    .replace(/\([^)]*\d[^)]*\)/g, '')
    .replace(/\b\d+(?:[.,]\d+)?\s*(?:مليون|مليار|ألف|هدف|نقطة|%|€|\$|يورو|دولار)?/gi, '')
    .replace(/[€$%]/g, '')
    .replace(/،\s*،+/g, '،')
    .replace(/\s+/g, ' ')
    .trim();
}

function goalCountWordAr(n: number): string {
  if (n <= 0) return 'لا شيء';
  if (n === 1) return 'هدف وحيد';
  if (n === 2) return 'هدفين';
  if (n === 3) return 'ثلاثة أهداف';
  return 'أربعة أهداف';
}

function describeScoreMeaningAr(
  homeGoals: number,
  awayGoals: number,
  homeAr: string,
  awayAr: string
): string {
  if (homeGoals === awayGoals) {
    if (homeGoals === 0) {
      return `تعادل سلبي ومغلق من غير أهداف بين ${homeAr} و${awayAr}`;
    }
    return `تعادل متكافئ ب${goalCountWordAr(homeGoals)} مقابل ${goalCountWordAr(awayGoals)} بين ${homeAr} و${awayAr}`;
  }
  if (homeGoals > awayGoals) {
    const marginTxt =
      homeGoals - awayGoals >= 2 ? 'بانتصار مريح وواضح' : 'بفارق ضيّق ومثير';
    return `تفوق ${homeAr} ${marginTxt} بتسجيل ${goalCountWordAr(homeGoals)} مقابل ${goalCountWordAr(awayGoals)} لـ${awayAr}`;
  }
  const marginTxt =
    awayGoals - homeGoals >= 2 ? 'بانتصار واضح خارج الديار' : 'بفارق ضيّق ومثير';
  return `تفوق ${awayAr} ${marginTxt} بتسجيل ${goalCountWordAr(awayGoals)} مقابل ${goalCountWordAr(homeGoals)} لـ${homeAr}`;
}

function describeStandingsTierAr(standing: TeamStanding | undefined): string {
  if (!standing) return 'سجله الجاري في المسابقة';
  if (standing.rank <= 4) return 'صدارة الترتيب ومراكز التتويج';
  if (standing.rank <= 8) return 'المنطقة الدافئة القريبة من كبار البطولة';
  if (standing.rank <= 14) return 'وسط جدول الترتيب بتوازن حذر';
  return 'مناطق الضغط وأسفل الترتيب وين كل نقطة تحسب بالذهب';
}

function describeAttackingWeightAr(rate: number): string {
  if (rate >= 1.9) return 'فاعلية هجومية ضاربة وقدرة عالية على هز الشباك';
  if (rate >= 1.35) return 'نسق هجومي منتظم وصناعة مستمرة للفرص';
  if (rate >= 0.95) return 'مردود هجومي متوسّط يبني هجماتو بالصبر';
  return 'حذر هجومي واضح وصعوبة نسبية في ترجمة الفرص';
}

function describeDefensiveVulnerabilityAr(concedeRate: number): string {
  if (concedeRate >= 1.55) return 'ثغرات دفاعية مقلقة ومساحات سهلة في الخط الخلفي';
  if (concedeRate >= 1.15) return 'قابلية لاستقبال الأهداف تحت الضغط العالي';
  if (concedeRate >= 0.8) return 'انضباط دفاعي مقبول مع بعض الهفوات العابرة';
  return 'صلابة دفاعية عالية وتماسك قوي قدّام المرمى';
}

function describeKickoffWindowAr(isoDate: string): string {
  const dt = new Date(isoDate);
  if (Number.isNaN(dt.getTime())) return 'توقيت المواجهة الحاسم';
  const hour = dt.getUTCHours();
  if (hour >= 19 || hour < 4) return 'سهرة كروية تحت الأضواء الكاشفة وين يطلع نسق التركيز';
  if (hour >= 15) return 'توقيت العشية الساخن وين يلعب العامل البدني دور كبير';
  return 'توقيت نهاري مبكر يفرض انطلاقة هادية قبل تسارع الإيقاع';
}

interface SurpriseEvaluation {
  hasSurprise: boolean;
  surpriseProb: number;
  targetLabelAr: string;
  reasonBeatAr: string;
}

function evaluateMatchSurprise(
  match: ParsedMatch,
  homeAr: string,
  awayAr: string,
  homeStanding: TeamStanding | undefined,
  awayStanding: TeamStanding | undefined,
  matchContext: MatchContextIntel | undefined,
  darkTensionPct: number
): SurpriseEvaluation {
  const nonFavProb = Math.max(0, 100 - match.maxProb);
  const underdogIsHome = match.homeProb <= match.awayProb;
  const underdogAr = underdogIsHome ? homeAr : awayAr;
  const underdogProb = Math.min(match.homeProb, match.awayProb);
  const favInjuriesCount =
    match.favoriteOutcome === '1'
      ? (matchContext?.homeInjuries.length ?? 0)
      : match.favoriteOutcome === '2'
        ? (matchContext?.awayInjuries.length ?? 0)
        : (matchContext?.homeInjuries.length ?? 0) + (matchContext?.awayInjuries.length ?? 0);

  const marketDisagreement =
    match.confidenceFactors.marketAgreement !== null &&
    match.confidenceFactors.marketAgreement < 54;
  const valueAgainstFavorite =
    match.isValueBet && match.bestEvSide !== null && match.bestEvSide !== match.favoriteOutcome;
  const tightBalancedDuel = underdogProb >= 27 && match.maxProb <= 53;
  const uncertainLowMargin = match.confidenceLevel === 'uncertain' && match.maxProb < 56;
  const rankUpsetPressure =
    homeStanding &&
    awayStanding &&
    Math.abs(homeStanding.rank - awayStanding.rank) <= 4 &&
    match.maxProb < 55;
  const hiddenTensionSpark = darkTensionPct >= 68 && match.maxProb <= 58;

  const hasSurprise =
    valueAgainstFavorite ||
    uncertainLowMargin ||
    tightBalancedDuel ||
    hiddenTensionSpark ||
    (marketDisagreement && nonFavProb >= 40) ||
    (favInjuriesCount >= 1 && match.maxProb <= 68) ||
    Boolean(rankUpsetPressure && match.drawProb >= 26);

  if (!hasSurprise) {
    return {
      hasSurprise: false,
      surpriseProb: 0,
      targetLabelAr: '',
      reasonBeatAr: '',
    };
  }

  let targetLabelAr = `فخ التعادل وإلّا انتفاضة ${underdogAr}`;
  if (valueAgainstFavorite && match.bestEvSide === 'X') {
    targetLabelAr = 'مفاجأة التعادل الصامد';
  } else if (valueAgainstFavorite || underdogProb >= match.drawProb) {
    targetLabelAr = `انتفاضة ${underdogAr}`;
  }

  const reasons: string[] = [];
  if (valueAgainstFavorite) {
    reasons.push('اتجاهات الثقة الكروية تلمّح لفرصة خفيّة تمشي عكس المرشح الأول');
  }
  if (marketDisagreement) {
    reasons.push('تباين واضح بين التقدير الشائع وقراءة المعطيات الميدانية');
  }
  if (favInjuriesCount >= 1) {
    reasons.push('الغيابات المؤثّرة في صفوف المرشح تفتح باب المفاجأة على مصراعيه');
  }
  if (hiddenTensionSpark) {
    reasons.push('التوتّر الخفي في إيقاع اللقاء ينجم يقلب موازين السهرة على العشب');
  }
  if (reasons.length === 0) {
    reasons.push('تقارب القوى على الميدان يخلي احتمال قلب التوقعات حاضر بقوة');
  }

  return {
    hasSurprise: true,
    surpriseProb: nonFavProb,
    targetLabelAr,
    reasonBeatAr: reasons.join('، وزيد عليها '),
  };
}

interface TruthBuildContext {
  match: ParsedMatch;
  homeAr: string;
  awayAr: string;
  homeStanding?: TeamStanding;
  awayStanding?: TeamStanding;
  matchContext?: MatchContextIntel;
  seventh: SeventhScienceReading;
  pickAr: string;
  safePickAr: string;
  scoreMeaningSentence: string;
  isStrong: boolean;
  homeTierMeaning: string;
  awayTierMeaning: string;
  homeAttMeaning: string;
  awayAttMeaning: string;
  homeDefMeaning: string;
  awayDefMeaning: string;
  homeBudgetPhrase: string;
  awayBudgetPhrase: string;
  homeInjuryPhrase: string;
  awayInjuryPhrase: string;
  homeIssueClause: string;
  awayIssueClause: string;
  dataClarityMeaning: string;
  xgContrastMeaning: string;
  darkTensionMeaning: string;
  goalTempoMeaning: string;
  probMeaning: string;
  marketOddsMeaning: string;
  timingWindowAr: string;
  favTeamAr: string;
  underdogAr: string;
}

const TAROT_AR_META: Record<
  TarotArchetypeId,
  { nameAr: string; threadAr: string }
> = {
  standings_crown: { nameAr: 'تاج الصدارة', threadAr: 'موازين الترتيب والثبات في القمة' },
  standings_pressure: { nameAr: 'ضغط النقاط', threadAr: 'توتّر الترتيب وحسابات المنافسة' },
  club_crisis: { nameAr: 'القلعة المتصدّعة', threadAr: 'الأزمات والكواليس المحيطة بالنادي' },
  injuries_scar: { nameAr: 'السيوف والندوب', threadAr: 'أثر الإصابات والغيابات المؤثرة' },
  squad_damage: { nameAr: 'الدرع المشقوق', threadAr: 'الأضرار الفنية والإرهاق البدني' },
  titan_strength: { nameAr: 'سيف القوة', threadAr: 'نقاط القوة والهيمنة الميدانية' },
  armor_weakness: { nameAr: 'الباب الموارب', threadAr: 'الثغرات الدفاعية ونقاط الضعف' },
  victory_joy: { nameAr: 'كأس الفرحة', threadAr: 'زخم الانتصارات وارتفاع المعنويات' },
  defeat_shadow: { nameAr: 'ظل الكسوف', threadAr: 'هاجس الخسارة وتردّد التركيز' },
  kickoff_timing: { nameAr: 'الساعة الرملية', threadAr: 'حساسية التوقيت وتقلّب الشوطين' },
  glory_heritage: { nameAr: 'إكليل المجد', threadAr: 'هيبة التاريخ وخبرة المواعيد الكبرى' },
  h2h_precedence: { nameAr: 'الرماح المتقاطعة', threadAr: 'الأسبقية المباشرة في المواجهات' },
  algorithms_poisson: { nameAr: 'شبكة الأداء', threadAr: 'توازن النسق الفني ونجاعة الفرص' },
  market_odds_cipher: { nameAr: 'منشور الترجيح', threadAr: 'اتجاهات الثقة وقيمة التوقعات' },
  numerology_names: { nameAr: 'روح المجموعة', threadAr: 'انسجام التشكيلة والرصيد المعنوي' },
  jafr_heart: { nameAr: 'قلب الميدان', threadAr: 'النقطة المحورية في وسط الملعب' },
  magic_squares: { nameAr: 'توازن الخطوط', threadAr: 'تكامل الدفاع والوسط والهجوم' },
  astronomy_planets: { nameAr: 'مدار الانتشار', threadAr: 'إدارة المساحات والتركيز الذهني' },
  zodiac_celestial: { nameAr: 'طبع المواجهة', threadAr: 'تصادم الأساليب الفنية بين الفريقين' },
  dark_astrology: { nameAr: 'الإنذار الخفي', threadAr: 'المخاطر الكامنة والتحوّلات المباغتة' },
  lunar_tide: { nameAr: 'مدّ التحوّلات', threadAr: 'سرعة الارتداد وتبدّل نسق اللعب' },
  psychology_crowd: { nameAr: 'نبض المدرجات', threadAr: 'ثبات الأعصاب وضغط الجماهير' },
  budget_weights: { nameAr: 'الخزنة الذهبية', threadAr: 'ثقل الرصيد البشري وعمق التشكيلة' },
  goals_phoenix: { nameAr: 'عنقاء الشباك', threadAr: 'حرارة الأهداف وإيقاع الهجوم' },
  tactical_scales: { nameAr: 'الميزان التكتيكي', threadAr: 'توازن الخطوط والانضباط التكتيكي' },
  oracle_mirror: { nameAr: 'مرآة الحقيقة', threadAr: 'الانعكاس الصافي لحقيقة الملعب' },
  seventh_science_seal: { nameAr: 'بوصلة الحسم', threadAr: 'التوليفة الشاملة لكل معطيات اللقاء' },
  surprise_upset: { nameAr: 'الورقة الثامنة الفضية', threadAr: 'ختام المشهد وكشف الحقيقة الكاملة' },
};

const portalSessionHistoryMem = new Map<number, number>();
const PORTAL_STORAGE_KEY = 'bawaaba_portal_open_counts_v1';

export function allocatePortalSessionSeed(fixtureId: number): number {
  let prev = portalSessionHistoryMem.get(fixtureId) ?? 0;
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      const raw = window.sessionStorage.getItem(PORTAL_STORAGE_KEY);
      const parsed = raw ? (JSON.parse(raw) as Record<string, number>) : {};
      const storedVal = Number(parsed[String(fixtureId)] ?? 0);
      if (Number.isFinite(storedVal) && storedVal > prev) {
        prev = storedVal;
      }
      const next = prev + 1;
      parsed[String(fixtureId)] = next;
      window.sessionStorage.setItem(PORTAL_STORAGE_KEY, JSON.stringify(parsed));
      portalSessionHistoryMem.set(fixtureId, next);
      return next;
    }
  } catch {
    // ignore storage limits
  }
  const next = prev + 1;
  portalSessionHistoryMem.set(fixtureId, next);
  return next;
}

interface MomentMatchPulse {
  momentumAngleAr: string;
  tempoCycleAr: string;
  momentWindowAr: string;
}

function computeCurrentMomentMatchPulse(nowMs: number): MomentMatchPulse {
  const dt = new Date(Number.isFinite(nowMs) ? nowMs : Date.now());
  const hour = dt.getUTCHours();
  const day = dt.getUTCDay();

  // Compute live temporal pulse silently under the hood, speaking strictly in football terms
  const tacticalAngles = [
    'وضوح الرؤية التكتيكية وين تبان الفوارق المستورة فوق الميدان',
    'حركيّة الكواليس النفسية وين تتبدّل موازين التركيز بسرعة',
    'الاندفاع القتالي وين يشتدّ الضغط العالي على حامل الكرة',
    'سرعة ردّة الفعل وين تسبق التمريرة الحاسمة التنظيم الدفاعي',
    'الاتزان الفني وين يغلب ثقل الخبرة وتماسك المجموعة',
    'التناغم الجماعي وين تتسلسل الهجمات بسلاسة بين الخطوط',
    'الحذر الصارم وين تحسم التفاصيل الصغيرة مصير النقاط',
  ];
  const angleIdx = (day * 24 + hour) % tacticalAngles.length;

  const cycleDays = 29.53058867;
  const epochMs = Date.UTC(2024, 0, 11, 11, 57, 0);
  const daysSince = Math.max(0, (dt.getTime() - epochMs) / 86400000);
  const phaseFrac = (daysSince % cycleDays) / cycleDays;
  let tempoCycleAr = 'بإيقاع هجومي متصاعد يدفع نحو المبادرة المبكّرة';
  if (phaseFrac >= 0.2 && phaseFrac < 0.42) {
    tempoCycleAr = 'بصراع بدني محتدم على افتكاك الكرة في وسط الميدان';
  } else if (phaseFrac >= 0.42 && phaseFrac < 0.58) {
    tempoCycleAr = 'بنسق مفتوح يكشف موازين القوة الحقيقية على العشب';
  } else if (phaseFrac >= 0.58 && phaseFrac < 0.82) {
    tempoCycleAr = 'بتنظيم دفاعي محكم يغلب عليه إغلاق المساحات';
  } else if (phaseFrac >= 0.82) {
    tempoCycleAr = 'بهدوء حذر يفتح المجال لمرتدّات مباغتة غير متوقّعة';
  }

  let momentWindowAr = 'في هذه اللحظة بالذات من قراءة المواجهة';
  if (hour >= 21 || hour < 4) {
    momentWindowAr = 'في هدوء هذا التوقيت الليلي وين تصفى قراءة أدقّ تفاصيل اللقاء';
  } else if (hour >= 4 && hour < 11) {
    momentWindowAr = 'في مطلع هذا التوقيت الصباحي وين تتضّح ملامح الأفضلية الميدانية';
  } else if (hour >= 11 && hour < 17) {
    momentWindowAr = 'في ذروة هذا التوقيت النهاري وين تنكشف جاهزية الفريقين بلا قناع';
  } else {
    momentWindowAr = 'في حرارة هذا المساء وين تلتقي الجاهزية الذهنية بحقيقة الملعب';
  }

  return {
    momentumAngleAr: tacticalAngles[angleIdx],
    tempoCycleAr,
    momentWindowAr,
  };
}

function buildSpecificCardBeats(
  def: TarotArchetypeDef,
  slotOrder: number,
  c: TruthBuildContext,
  sessionSeed: number
): string[] {
  const {
    homeAr,
    awayAr,
    homeStanding,
    awayStanding,
    seventh,
    pickAr,
    safePickAr,
    scoreMeaningSentence,
    homeTierMeaning,
    awayTierMeaning,
    homeAttMeaning,
    awayAttMeaning,
    homeDefMeaning,
    awayDefMeaning,
    homeBudgetPhrase,
    awayBudgetPhrase,
    homeInjuryPhrase,
    awayInjuryPhrase,
    homeIssueClause,
    awayIssueClause,
    dataClarityMeaning,
    xgContrastMeaning,
    darkTensionMeaning,
    goalTempoMeaning,
    probMeaning,
    marketOddsMeaning,
    timingWindowAr,
    favTeamAr,
    underdogAr,
  } = c;

  const variant = Math.abs(sessionSeed + slotOrder * 3 + def.index) % 3;
  const pickIntro = (options: [string, string, string]) => options[variant];

  let beats: string[];

  switch (def.id) {
    case 'standings_crown':
      beats = [
        pickIntro([
          `طلعت ورقة تاج الصدارة في هذه الجولة، وهي تكشف الحقيقة الصافية في سلم البطولة بين ${homeAr} و${awayAr}.`,
          `تتقدّم الآن ورقة تاج الصدارة، باش تحطّ وزن كل فريق في جدول المسابقة قدّامك.`,
          `من قلب السبع أوراق تنزل ورقة تاج الصدارة وتقرا فارق المكانة بين ${homeAr} و${awayAr}.`,
        ]),
        pickIntro([
          `${homeAr} يتحرك في ${homeTierMeaning}، في حين ${awayAr} يدافع على مكانتو وسط ${awayTierMeaning}، وفارق الاستقرار في الترتيب يعطي وزن واضح للي متعود على ضغط الصدارة.`,
          `الترتيب الفعلي يخلي ${homeAr} ثابت في ${homeTierMeaning} قدّام ${awayAr} اللي يصارع داخل ${awayTierMeaning}، وهو عامل يحسم الأعصاب وقت الشدة.`,
          `فوق لوحة الترتيب، ${homeAr} يستند ل${homeTierMeaning} بينما ${awayAr} يبحث على النجاة والتقدّم من ${awayTierMeaning}.`,
        ]),
      ];
      break;

    case 'standings_pressure':
      beats = [
        pickIntro([
          `ورقة ضغط النقاط تحكي على ثقل الترتيب اللي يعيشو كل فريق قدّام الآخر.`,
          `انكشفت ورقة ضغط النقاط لتفسّر شكون يلعب بأريحيّة وشكون تحت سيف الحاجة للانتصار.`,
          `الورقة المختارة هي ضغط النقاط، وتفكّ واقع السباق بين ${homeAr} و${awayAr}.`,
        ]),
        homeStanding && awayStanding && homeStanding.rank < awayStanding.rank
          ? `${homeAr} متقدّم في الجدول ويلعب بأريحية نسبية، بينما ${awayAr} مجبور يغامر باش ما يخسرش موقعه.`
          : `${awayAr} عندو وزن ثقيل في حساب النقاط، و${homeAr} لازم يردّ على أرضيتو باش يثبّت حضورو.`,
      ];
      break;

    case 'club_crisis':
      beats = [
        pickIntro([
          `الورقة هذي هي ورقة القلعة المتصدّعة، اللي تفضح المشاكل الداخلية والضغط المحيط بغرف الملابس.`,
          `ظهرت ورقة القلعة المتصدّعة باش تكشف التوترات المستورة داخل أسوار الناديين.`,
          `من قلب البوابة خرجت ورقة القلعة المتصدّعة وتسلّط الضوء على الكواليس والأزمات.`,
        ]),
        pickIntro([
          `عند ${homeAr}${homeIssueClause || ' استقرار نسبي رغم شدة الرهان'}، وعند ${awayAr}${awayIssueClause || ' هدوء إداري محسوب'}، وهنا الحقيقة تبان في شكون أصفى ذهنيا فوق الميدان.`,
          `الحالة الإدارية والمعنوية تظهر أن ${homeAr}${homeIssueClause || ' متماسك داخليا'} مقابل ${awayAr}${awayIssueClause || ' اللي يحاول يبعد الضجيج على المجموعة'}.`,
          `صفاء الأجواء يعطي أسبقية واضحة؛ لأن ${homeAr}${homeIssueClause || ' مركز على اللقاء'} و${awayAr}${awayIssueClause || ' يبحث على الثبات الذهني'}.`,
        ]),
      ];
      break;

    case 'injuries_scar':
      beats = [
        pickIntro([
          `ورقة السيوف والندوب خرجت باش تكشف الجاهزية البدنية الحقيقية بين الجمعيتين.`,
          `انفتحت ورقة السيوف الثلاثة والندوب لتحكي على الإصابات والغيابات اللي تقصّ من جناح الفريق.`,
          `قدّامنا ورقة السيوف والندوب، الشاهدة على أثر الغيابات في توازن التشكيلتين الليلة.`,
        ]),
        pickIntro([
          `${homeAr} يدخل اللقاء${homeInjuryPhrase}، ومن الشيرة المقابلة ${awayAr} يدخل${awayInjuryPhrase}، وهو ما يبدّل توازن الدقائق اللخرة.`,
          `قائمة الحاضرين والغائبين تبيّن أن ${homeAr} يتقدّم${homeInjuryPhrase}، في حين ${awayAr} يخوض الصدام${awayInjuryPhrase}.`,
          `في ميزان الصحة البدنية، ${homeAr} يظهر${homeInjuryPhrase}، بينما ${awayAr} يعاني أو يطمئن${awayInjuryPhrase}.`,
        ]),
      ];
      break;

    case 'squad_damage':
      beats = [
        pickIntro([
          `ورقة الدرع المشقوق تقرا الأضرار الفنية والإرهاق المتراكم بعد سلسلة المباريات.`,
          `طلعت ورقة الدرع المشقوق باش تقيس صلابة كل خط تحت ضربات الخصم.`,
          `هذه ورقة الدرع المشقوق، تكشف وين تكسّرت المنظومة ووين بقى التماسك.`,
        ]),
        `الحقيقة فوق العشب تورّي أن ${homeAr} يعيش حالة ${homeDefMeaning}، بينما ${awayAr} يكشف على ${awayDefMeaning}، واللي دكّتو أوسع يفرض قانونو.`,
      ];
      break;

    case 'titan_strength':
      beats = [
        pickIntro([
          `طلعت ورقة سيف القوة، رمز الضربة الحاسمة والهيمنة الميدانية في سهرة اليوم.`,
          `يلمع الآن سيف القوة المجنّح باش يكشف شكون يمتلك المفاتيح الهجومية الأشرس.`,
          `وصلت ورقة سيف القوة وتقارن بين شراسة ${homeAr} واندفاع ${awayAr}.`,
        ]),
        pickIntro([
          `بالمقارنة المجردة، ${homeAr} يبني خطورتو على ${homeAttMeaning}، و${awayAr} يردّ ب${awayAttMeaning}، والكفة الفنية تميل لـ${favTeamAr}.`,
          `فوق المستطيل الأخضر، ${homeAr} يضرب ب${homeAttMeaning} قدّام ${awayAr} صاحب ${awayAttMeaning}، مما يعطي ${favTeamAr} نفَس هجومي أرجح.`,
          `عند قياس القدرة الهجومية، يتحكّم ${favTeamAr} في نسق الخطر بينما تتوزّع المحاولات بين ${homeAttMeaning} و${awayAttMeaning}.`,
        ]),
      ];
      break;

    case 'armor_weakness':
      beats = [
        pickIntro([
          `ورقة الباب الموارب تفتّش على نقاط الضعف والثغرات المخفيّة في الخطوط الخلفية.`,
          `تنفتح ورقة الباب الموارب باش تدلّنا على الباب اللي ينجم يدخل منو الخطر.`,
          `ورقة الباب الموارب تكشف المساحات الفارغة خلف الظهيرين وقلب الدفاع.`,
        ]),
        `تحليل الثغرات يبيّن أن ${homeAr} يعاني من ${homeDefMeaning}، و${awayAr} يترك ثغرة تتجسّد في ${awayDefMeaning} قدّام الكرات المباغتة.`,
      ];
      break;

    case 'victory_joy':
      beats = [
        pickIntro([
          `ورقة الكأس المضيء تبشّر بالمعنويات المرتفعة وفرحة الانتصارات الأخيرة في معسكر الفريق.`,
          `يفيض الكأس المذهب قدام البوابة ليقرا روح الانتصار وثقة اللاعبين بأنفسهم.`,
          `طلعت ورقة كأس الفرحة باش تحكي على حلاوة الثقة والزخم النفسي قبل صافرة البداية.`,
        ]),
        `الروح الجماعية تعطي أفضلية ذهنية واضحة لـ${favTeamAr}، وتخلي ${underdogAr} مطالب بمجهود مضاعف باش يكسر هذا النسق المتصاعد.`,
      ];
      break;

    case 'defeat_shadow':
      beats = [
        pickIntro([
          `ظهرت ورقة ظل الكسوف، اللي تحذّر من شبح الخسارة وتردّد التركيز في اللحظات الحرجة.`,
          `يتحرّك ظل الكسوف باش ينبّه من لحظة شرود ذهني تنجم تقلب الماتش.`,
          `هذه ورقة ظل الكسوف، وتكشف ثقل الخوف من التعثّر فوق أكتاف اللاعبين.`,
        ]),
        `الضغط النفسي يخلي أي هفوة صغيرة مكلفة لـ${underdogAr}، خاصة إذا سبقو ${favTeamAr} في فرض الإيقاع.`,
      ];
      break;

    case 'kickoff_timing':
      beats = [
        pickIntro([
          `ورقة الساعة الرملية تقرا أسرار التوقيت والزخم البدني لمباراة ${homeAr} و${awayAr}.`,
          `تنقلب الساعة الرملية باش تورّينا وقتاش تتحرّر الأهداف ووقتاش يهدى اللعب.`,
          `من بين الرمال تخرج ورقة التوقيت وتقيس إيقاع الدقائق الحاسمة في الشوطين.`,
        ]),
        `إيقاع ${timingWindowAr} يرجّح صراع هادئ في البداية قبل ما تنفجر المساحات مع تقدّم الشوط الثاني.`,
      ];
      break;

    case 'glory_heritage':
      beats = [
        pickIntro([
          `طلعت ورقة إكليل المجد، اللي تستحضر ثقل التاريخ وهيبة الأسماء في المواعيد الكبرى.`,
          `يحضر إكليل الغار الذهبي باش يذكّر بقيمة القميص والخبرة التراكمية في الملاعب.`,
          `هذه ورقة إكليل المجد، تقيس عراقة ${homeAr} أمام طموح ${awayAr}.`,
        ]),
        `الخبرة القارية والمحلية تصنع فرق حقيقي في إدارة التفاصيل الصغيرة، وتعطي لـ${favTeamAr} هدوء الكبار وقت ما تتشابك الأوراق.`,
      ];
      break;

    case 'h2h_precedence':
      beats = [
        pickIntro([
          `ورقة الرماح المتقاطعة تفتح كتاب الأسبقية الميدانية في الصدام المباشر بين الفريقين.`,
          `تصطدم الرماح قدّام البوابة لتحكي على عقدة التفوّق المباشر بين ${homeAr} و${awayAr}.`,
          `ورقة الرماح المتقاطعة تكشف شكون يفرض كلمتو الأولى كل ما يتقابلو.`,
        ]),
        `في ميزان المواجهة المباشرة، ${xgContrastMeaning}، واللي يسبق بالهدف الأول يمسك زمام السهرة بيديه.`,
      ];
      break;

    case 'algorithms_poisson':
      beats = [
        pickIntro([
          `ورقة شبكة الأداء تدخل مباشرة في صلب النجاعة الهجومية وتوازن الاحتمالات فوق العشب.`,
          `ترتسم خيوط الشبكة التكتيكية باش تقرا الحقيقة الفنية المجردة للمقابلة.`,
          `هذه ورقة شبكة الأداء، تصفي الضوضاء وتخلّي إلا جوهر المردود الحقيقي.`,
        ]),
        `القراءة الفنية تكشف ${dataClarityMeaning}، وتبيّن أن ${probMeaning}.`,
      ];
      break;

    case 'market_odds_cipher':
      beats = [
        pickIntro([
          `ورقة منشور الترجيح تقارن التوقعات العامة بصدق المعطيات الميدانية.`,
          `يكسر المنشور الضوء باش يورّينا الفرق بين القراءة الظاهرة وحقيقة الملعب.`,
          `ورقة منشور الترجيح تكشف التباين أو التطابق في موازين الثقة قبل اللقاء.`,
        ]),
        `الخلاصة المتكاملة تقول أن ${probMeaning}، ${marketOddsMeaning}.`,
      ];
      break;

    case 'numerology_names':
      beats = [
        pickIntro([
          `طلعت ورقة روح المجموعة لتقيس انسجام الأسماء وثقل الشخصية الجماعية بين ${homeAr} و${awayAr}.`,
          `تتكلّم ورقة الهوية والانسجام باش تقرا مدى ترابط خطوط الفريقين تحت الضغط.`,
          `من قلب التشكيلتين تنزل ورقة روح المجموعة وتقيس التفاهم بين اللاعبين.`,
        ]),
        seventh.numerologyResonancePct >= 75
          ? `الانسجام الداخلي يبان أعلى عند ${favTeamAr}، وهو ما يعطيه سلاسة أكبر في ربط الدفاع بالهجوم.`
          : `التناغم متقارب بين ${homeAr} و${awayAr}، والانتصار يمشي للي يعرف يحافظ على وحدتو داخل الملعب.`,
      ];
      break;

    case 'jafr_heart':
      beats = [
        pickIntro([
          `ورقة قلب الميدان تنفتح باش تكشف شكون يملك مفاتيح اللعب في الوسط المحوري.`,
          `يتجلّى مركز الميدان ليجمع بين الانضباط البدني وحسن التمركز بين ${homeAr} و${awayAr}.`,
          `طلعت ورقة قلب الميدان وتحدّد الوجهة الأصيلة لصراع الاستحواذ الليلة.`,
        ]),
        `السيطرة على وسط الملعب توجّه البوصلة بوضوح نحو ${pickAr} مع تأمين ${safePickAr}.`,
      ];
      break;

    case 'magic_squares':
      beats = [
        pickIntro([
          `طلعت ورقة توازن الخطوط وين تتوزّع الأدوار بدقّة بين الدفاع والوسط والهجوم.`,
          `ينتظم التمركز الهندسي فوق العشب ليقيس توازن القوى في قلب المباراة.`,
          `هذه ورقة توازن الخطوط، اللي تحوّل الضغط إلى مسار متماسك نحو ${safePickAr}.`,
        ]),
        `تكامل الصفوف الثلاثة يشير إلى أن اللعب ما يمشيش للصدفة، بل يصبّ نحو ${safePickAr} بفضل ثبات التنظيم الميداني.`,
      ];
      break;

    case 'astronomy_planets':
      beats = [
        pickIntro([
          `ورقة مدار الانتشار ترصد قراءة المساحات البعيدة وهدوء التمرير بين ${homeAr} و${awayAr}.`,
          `تتوزّع المسارات على الأطراف والعمق باش تقيس قدرة اللاعبين على استغلال الثغرات.`,
          `من أفق الميدان تنزل ورقة مدار الانتشار وتكشف سعة التحرّك التكتيكي الليلة.`,
        ]),
        seventh.astralHarmonyPct >= 72
          ? `انضباط الانتشار يعطي نقاوة واضحة لمسار ${favTeamAr} إذا حافظ على التوازن الدفاعي وما استسهلش خصمو.`
          : `ضيق المساحات يفرض على ${favTeamAr} صبر تكتيكي كبير باش يكسر التكتّل ويصنع الخطر.`,
      ];
      break;

    case 'zodiac_celestial':
      beats = [
        pickIntro([
          `ورقة طبع المواجهة تحدّد الأسلوب الغالب بين الفريقين وتكشف شكون ينجح في فرض نسقو.`,
          `تتقابل الطباع الكروية باش تفرز الصراع بين الاندفاع الهجومي والرزانة التكتيكية لـ${homeAr} و${awayAr}.`,
          `هذه ورقة طبع المواجهة، تقرا كيفية تفاعل أسلوب كل مدرب مع ظروف المباراة.`,
        ]),
        `تطابق الأساليب يميل للجهة الأكثر انضباط في الوسط، ويضع ${homeAr} و${awayAr} في اختبار صبر حقيقي.`,
      ];
      break;

    case 'dark_astrology':
      beats = [
        pickIntro([
          `ورقة الإنذار الخفي تحذّر من تفاصيل دقيقة وكواليس مفاجئة ما ينتبهلهاش المشجّع العادي.`,
          `يطلّ وهج الإنذار الخفي ليدقّ ناقوس الحذر من أي تراخي قد يقلب الموازين.`,
          `ظهرت ورقة المخاطر الكامنة لتكشف اللحظات اللي ينجم يتغيّر فيها مسار الماتش فجأة.`,
        ]),
        `هذه الإشارة الحذرة تكشف ${darkTensionMeaning}، وتنبّه بضرورة الاحتياط من الكرات الثابتة والتحوّلات السريعة.`,
      ];
      break;

    case 'lunar_tide':
      beats = [
        pickIntro([
          `طلعت ورقة مدّ التحوّلات، اللي تقرا موجات الضغط والارتداد السريع في الشوطين.`,
          `يتحرّك مدّ اللعب صعودا وهبوطا ليقيس سرعة انتقال الفريقين من الدفاع للهجوم.`,
          `ورقة مدّ التحوّلات تكشف كيفاش تتبدّل السيطرة في فترات الضغط العالي.`,
        ]),
        `هذا النسق المتقلّب يرفع من خطورة الهجمات المرتدّة، ويخلي ${goalTempoMeaning}.`,
      ];
      break;

    case 'psychology_crowd':
      beats = [
        pickIntro([
          `ورقة نبض المدرجات تقرا الضغط الذهني وثبات الأعصاب فوق اللاعبين.`,
          `تنعكس حرارة الجماهير على وجوه الفريقين وتقيس من يربح معركة التركيز.`,
          `هذه ورقة الوعي الذهني، تكشف ثبات ${homeAr} وصمود ${awayAr} قدّام ضجيج الميدان.`,
        ]),
        seventh.psychHomePct >= 58
          ? `وسط السهرة تسيطر دفعة معنوية وضغط جمهور واضح لصالح ${homeAr}، واللي يحكم أعصابو في أول نص ساعة يفرض هيبتو.`
          : seventh.psychAwayPct >= 56
            ? `تركيز ذهني وتحفّز مضاعف يظهر عند ${awayAr}، وهو ما يخليه قادر يصمد قدّام أي ضغط مبكّر.`
            : `توتر ذهني متوازن وصراع أعصاب حقيقي بين ${homeAr} و${awayAr} حتى الصافرة الأخيرة.`,
      ];
      break;

    case 'budget_weights':
      beats = [
        pickIntro([
          `ورقة الخزنة الذهبية تقيس الوزن البشري وجودة الرصيد المتاح بين ${homeAr} و${awayAr}.`,
          `تنفتح الخزنة لتقارن عمق الدكّة وقيمة الحلول الفردية في الميدان.`,
          `ورقة الرصيد البشري تكشف الفارق في الخيارات وقت ما يتقفّل اللعب.`,
        ]),
        `${homeAr} يتسلّح بوضعو الميداني${homeBudgetPhrase}، بينما ${awayAr} يعوّل على قدراتو${awayBudgetPhrase}، والفارق في العمق يظهر مع التبديلات.`,
      ];
      break;

    case 'goals_phoenix':
      beats = [
        pickIntro([
          `طلعت ورقة عنقاء الشباك، المختصّة في حرارة الأهداف وإيقاع الهجوم.`,
          `تحلّق العنقاء النارية فوق المرمى باش تقيس سخونة الشباك وعدد الفرص.`,
          `ورقة عنقاء الشباك تكشف شكون قادر يشعل اللوحة ويهزّ الشباك.`,
        ]),
        `القراءة الهجومية الصافية تترجم إلى ${goalTempoMeaning} بين هجوم ${homeAr} ودفاع ${awayAr}.`,
      ];
      break;

    case 'tactical_scales':
      beats = [
        pickIntro([
          `ورقة الميزان التكتيكي تحط انضباط الفريقين في كفتين قدّامك.`,
          `يهتزّ الميزان النحاسي ليقارن جديّة التكتيك بين ${homeAr} و${awayAr}.`,
          `هذه ورقة الميزان، تكشف أين يميل التخطيط الفني للمدربين.`,
        ]),
        `${homeAr} يظهر ب${homeAttMeaning}، و${awayAr} يردّ ب${awayDefMeaning}، وهو ما يرسم ملامح صراع تكتيكي متشابك.`,
      ];
      break;

    case 'oracle_mirror':
      beats = [
        pickIntro([
          `ورقة مرآة الحقيقة تحط ${homeAr} و${awayAr} وجها لوجه بلا تزويق ولا مجاملة.`,
          `تصفى مرآة الحقيقة وسط الضباب باش تورّينا الصورة الواقعية دون أي وهم.`,
          `هذه ورقة المرآة الصافية، تعكس القيمة الحقيقية للمواجهة الليلة.`,
        ]),
        `الانعكاس الصافي في المرآة يؤكّد ${xgContrastMeaning} ويكشف أن ${probMeaning}.`,
      ];
      break;

    case 'seventh_science_seal':
    default:
      beats = [
        pickIntro([
          `طلعت ورقة بوصلة الحسم، التوليفة الجامعة بين الجاهزية الفنية والانضباط التكتيكي والحضور الذهني.`,
          `تترسّخ بوصلة الحسم باش تربط معطيات الملعب وتاريخ الفريقين وحالتهم البدنية في قراءة واحدة.`,
          `هذه ورقة الحسم الميداني، النقطة اللي تتلاقى فيها كل دلائل التفوّق بين ${homeAr} و${awayAr}.`,
        ]),
        `القراءة الشاملة تربط كافة الخيوط وتؤكّد ${scoreMeaningSentence} لصالح التوجه العام نحو ${safePickAr}.`,
      ];
      break;
  }

  return beats.map((b) =>
    sanitizeTunisianSpeechText(b).replace(/\d+/g, '').replace(/\s+/g, ' ').trim()
  );
}

function buildSilverEighthFinaleBeats(
  chosenDefs: TarotArchetypeDef[],
  c: TruthBuildContext,
  surprise: SurpriseEvaluation,
  sessionSeed: number,
  openedAtMs: number
): string[] {
  const {
    homeAr,
    awayAr,
    seventh,
    pickAr,
    safePickAr,
    scoreMeaningSentence,
    isStrong,
    goalTempoMeaning,
    probMeaning,
    favTeamAr,
    underdogAr,
    dataClarityMeaning,
  } = c;

  const momentNow = computeCurrentMomentMatchPulse(openedAtMs);

  // ONLY reference the exact 7 drawn Tarot cards from this portal launch
  const firstHalfNames = chosenDefs
    .slice(0, 3)
    .map((d) => TAROT_AR_META[d.id]?.nameAr ?? 'إشارة الميدان')
    .join(' و');
  const secondHalfNames = chosenDefs
    .slice(3, 7)
    .map((d) => TAROT_AR_META[d.id]?.nameAr ?? 'ورقة التوازن')
    .join(' و');

  // Synthesize dominant thematic pulse purely from the 7 drawn cards in pure football language
  const hasCrisisOrInjury = chosenDefs.some(
    (d) => d.domain === 'crisis' || d.domain === 'injuries' || d.domain === 'damage' || d.domain === 'weakness'
  );
  const hasTacticalMind = chosenDefs.some(
    (d) =>
      d.domain === 'jafr' ||
      d.domain === 'numerology' ||
      d.domain === 'astronomy' ||
      d.domain === 'zodiac' ||
      d.domain === 'seventh' ||
      d.domain === 'psychology'
  );
  const hasPowerOrGoals = chosenDefs.some(
    (d) => d.domain === 'strength' || d.domain === 'goals' || d.domain === 'joy' || d.domain === 'glory'
  );

  const threadsSummary: string[] = [];
  if (hasCrisisOrInjury) {
    threadsSummary.push('الغيابات والضغوط البدنية اللي كشفتها الأوراق');
  }
  if (hasPowerOrGoals) {
    threadsSummary.push('الشحنة الهجومية وإرادة الانتصار فوق الميدان');
  }
  if (hasTacticalMind) {
    threadsSummary.push('الحضور الذهني والانضباط التكتيكي في هذه التوليفة');
  }
  if (threadsSummary.length === 0) {
    threadsSummary.push('التوازنات الفنية الدقيقة اللي رسمتها الأوراق السبعة');
  }
  const drawnThreadSentence = threadsSummary.join('، مع ');

  // Rotate across 6 distinct narrative architectures so re-opening the SAME match never repeats the same conclusion!
  const drawHash = chosenDefs.reduce((acc, d, idx) => acc + d.index * (idx + 3), 0);
  const finaleStyle = Math.abs(sessionSeed * 5 + drawHash) % 6;

  const surpriseClause = surprise.hasSurprise
    ? `ومع تنبيه الحذر نحو ${surprise.targetLabelAr}، اليقظة واجبة لأن ${surprise.reasonBeatAr}.`
    : `ومن غير شوشرة مفاجآت بعيدة، يبقى المسار منضبط لصالح ${favTeamAr} أمام صمود ${underdogAr}.`;

  const hiddenTempoCue =
    seventh.darkTensionPct >= 66
      ? 'الضغط العالي والمنافسة على الكرة الثانية'
      : seventh.astralHarmonyPct >= 72
        ? 'سلاسة التمرير والتماسك بين الخطوط'
        : 'الانضباط التكتيكي وإدارة التفاصيل الدقيقة';

  let finaleBeats: string[];

  switch (finaleStyle) {
    case 0:
      finaleBeats = [
        `وهنا تنكشف الورقة الثامنة الفضية لتربط ختام القصة الإجمالية للأوراق السبعة وحدها، من ${firstHalfNames} وصولا إلى ${secondHalfNames}.`,
        `عند دمج ${drawnThreadSentence} مع إيقاع اللقاء ${momentNow.momentWindowAr} على وقع ${momentNow.momentumAngleAr} و${momentNow.tempoCycleAr}، تتضح الحقيقة كاملة بين ${homeAr} و${awayAr}.`,
        `الخلاصة الحاسمة لهذه اللحظة تجمع على ${scoreMeaningSentence}، ${surpriseClause} والاختيار الأصوب هو التوجّه نحو ${pickAr} وتأمين المسار ب${safePickAr}.`,
      ];
      break;

    case 1:
      finaleBeats = [
        `أهلا بالورقة الثامنة الفضية، ختام المشهد الذي يقطف ثمرة الأوراق السبعة اللي ظهرت قدّامك فقط دون سواها: ${firstHalfNames} ثم ${secondHalfNames}.`,
        `القراءة الحيّة في هذه اللحظة تركّز على ${momentNow.momentumAngleAr} وعلى ${hiddenTempoCue}، لتصهر ${drawnThreadSentence} في ميزان ميداني واحد.`,
        `نهاية القصة تحسم الاتجاه؛ لأن ${probMeaning} مع ${goalTempoMeaning}، فترسم البوابة ${scoreMeaningSentence} وتثبّت ${safePickAr} كقرار متين يحمي من كل تقلّب.`,
      ];
      break;

    case 2:
      finaleBeats = [
        `تتألّق الورقة الثامنة الفضية في الختام لتلمّ شمل القصة اللي حكتها الأوراق السبعة المختارة: ${firstHalfNames} ومسك ختامها ${secondHalfNames}.`,
        `${momentNow.momentWindowAr}، يجتمع اللعب ${momentNow.tempoCycleAr} مع دلالات ${drawnThreadSentence} ليفصل الحق في قمة ${homeAr} و${awayAr}.`,
        `${isStrong ? 'البوصلة صافية بلا التباس' : 'القراءة الحكيمة تفرض التوازن'}؛ فالمآل يتجه إلى ${scoreMeaningSentence}، ${surpriseClause} وخلاصة القول تميل نحو ${pickAr} مع الحماية ب${safePickAr}.`,
      ];
      break;

    case 3:
      finaleBeats = [
        `تغلق الورقة الثامنة الفضية دائرة المشهد وتقرأ لك النتيجة النهائية النابعة حصرا من تفاعل ${firstHalfNames} مع ${secondHalfNames}.`,
        `النسق الحالي للمباراة يشدّد على ${momentNow.momentumAngleAr}، فيتأكد ${dataClarityMeaning} وتبرز قيمة ${hiddenTempoCue} على مجريات الصدام.`,
        `تنتهي رحلة الأوراق السبعة على مشهد ${scoreMeaningSentence}، مع نسق ${goalTempoMeaning}، والراية المستقرّة ترفع اختيار ${safePickAr} بوضوح.`,
      ];
      break;

    case 4:
      finaleBeats = [
        `في المشهد الختامي تنهض الورقة الثامنة الفضية كشاهد جامع يحوّل رموز ${firstHalfNames} ثم ${secondHalfNames} إلى كلمة فصل صافية.`,
        `${momentNow.momentWindowAr}، وحيث إيقاع اللعب يسير ${momentNow.tempoCycleAr} متقاطعا مع ${drawnThreadSentence}، تسقط الأقنعة عن موازين ${homeAr} و${awayAr}.`,
        `القرار النهائي المنسوج من هذه السباعية وحدها يرشّح ${scoreMeaningSentence}، ${surpriseClause} ويضع الثقة العملية في ${pickAr} أو تغطية ${safePickAr}.`,
      ];
      break;

    case 5:
    default:
      finaleBeats = [
        `وصلنا إلى الورقة الثامنة الفضية، الخاتمة الفريدة التي تجمع حصيلة الأوراق السبعة الظاهرة فقط وهي ${firstHalfNames} متبوعة ب${secondHalfNames}.`,
        `حسب جاهزية هذه اللحظة وتحت تأثير ${momentNow.momentumAngleAr}، تجتمع كل المعطيات البدنية والفنية في ${drawnThreadSentence} لصالح حقيقة واحدة لا تتبدّل.`,
        `الختام الصريح لهذه الجلسة يبشّر ب${scoreMeaningSentence} وسط ${goalTempoMeaning}، ويؤمّن طريقك نحو ${safePickAr} ويدعم الترجيح نحو ${pickAr}.`,
      ];
      break;
  }

  return finaleBeats.map((b) =>
    sanitizeTunisianSpeechText(b).replace(/\d+/g, '').replace(/\s+/g, ' ').trim()
  );
}

export function buildSevenTarotReadings(
  match: ParsedMatch,
  homeStanding: TeamStanding | undefined,
  awayStanding: TeamStanding | undefined,
  drawnDeckIndices: number[],
  matchContext?: MatchContextIntel,
  portalSessionSeed = 1,
  openedAtMs = Date.now()
): TarotCardReading[] {
  const homeAr = localizeTeamName(match.home_team, 'ar');
  const awayAr = localizeTeamName(match.away_team, 'ar');
  const seventh = computeSeventhScience(match, homeStanding, awayStanding, matchContext);

  const xgHNum = match.expected_goals_home ?? 1.4;
  const xgANum = match.expected_goals_away ?? 1.1;
  const xgTotalNum = xgHNum + xgANum;

  const homeAttNum =
    homeStanding && homeStanding.played > 0 ? homeStanding.goalsFor / homeStanding.played : xgHNum;
  const awayAttNum =
    awayStanding && awayStanding.played > 0 ? awayStanding.goalsFor / awayStanding.played : xgANum;

  const homeConcedeNum =
    homeStanding && homeStanding.played > 0 ? homeStanding.goalsAgainst / homeStanding.played : 1.15;
  const awayConcedeNum =
    awayStanding && awayStanding.played > 0 ? awayStanding.goalsAgainst / awayStanding.played : 1.2;

  const pickAr = localizeSpokenPickLabel(match.short_tip, match.home_team, match.away_team);
  const safePickAr = localizeSpokenPickLabel(
    match.bestSafePick.code,
    match.home_team,
    match.away_team
  );

  const approx = computeApproximateScore(match);
  const approxScore = `${approx.home} - ${approx.away}`;
  const isStrong = match.confidenceLevel === 'strong';

  const over15 = match.prob_over_15 ?? 72;
  const under35 = match.prob_under_35 ?? 78;
  const ggProb = match.prob_gg ?? 50;

  const homeCleanBudget = matchContext?.homeBudgetAr ? cleanNarrativePhrase(matchContext.homeBudgetAr) : '';
  const awayCleanBudget = matchContext?.awayBudgetAr ? cleanNarrativePhrase(matchContext.awayBudgetAr) : '';
  const homeCleanInjuries = (matchContext?.homeInjuries ?? []).map(cleanNarrativePhrase).filter(Boolean);
  const awayCleanInjuries = (matchContext?.awayInjuries ?? []).map(cleanNarrativePhrase).filter(Boolean);
  const homeIssueClean = matchContext?.homeIssuesAr ? cleanNarrativePhrase(matchContext.homeIssuesAr) : '';
  const awayIssueClean = matchContext?.awayIssuesAr ? cleanNarrativePhrase(matchContext.awayIssuesAr) : '';

  const truthCtx: TruthBuildContext = {
    match,
    homeAr,
    awayAr,
    homeStanding,
    awayStanding,
    matchContext,
    seventh,
    pickAr,
    safePickAr,
    scoreMeaningSentence: describeScoreMeaningAr(approx.home, approx.away, homeAr, awayAr),
    isStrong,
    homeTierMeaning: describeStandingsTierAr(homeStanding),
    awayTierMeaning: describeStandingsTierAr(awayStanding),
    homeAttMeaning: describeAttackingWeightAr(homeAttNum),
    awayAttMeaning: describeAttackingWeightAr(awayAttNum),
    homeDefMeaning: describeDefensiveVulnerabilityAr(homeConcedeNum),
    awayDefMeaning: describeDefensiveVulnerabilityAr(awayConcedeNum),
    homeBudgetPhrase: homeCleanBudget ? `، بقيمة مالية وبشرية تتمثّل في ${homeCleanBudget}` : '',
    awayBudgetPhrase: awayCleanBudget ? `، بثقل مالي وبشري يظهر في ${awayCleanBudget}` : '',
    homeInjuryPhrase:
      homeCleanInjuries.length > 0
        ? ` مع غيابات مؤثرة أبرزها ${homeCleanInjuries.join(' و')}`
        : ' بصفوف مكتملة ومن غير غيابات مؤكّدة',
    awayInjuryPhrase:
      awayCleanInjuries.length > 0
        ? ` مع غيابات لافتة منها ${awayCleanInjuries.join(' و')}`
        : ' بجاهزية بدنية تامة دون إصابات مسجلة',
    homeIssueClause: homeIssueClean ? `، ويعيش ضغط يتعلق ب${homeIssueClean}` : '',
    awayIssueClause: awayIssueClean ? `، ويواجه إشكال في ${awayIssueClean}` : '',
    dataClarityMeaning:
      match.confidenceFactors.dataQuality >= 78 && match.confidenceFactors.entropyCertainty >= 65
        ? 'صفاء كامل في المعطيات ووضوح كبير في مسار المواجهة'
        : match.confidenceFactors.dataQuality >= 60
          ? 'توازن معقول في البيانات مع تفاصيل متقاربة'
          : 'تشابك في المؤشرات يدعو لقراءة أعمق بين السطور',
    xgContrastMeaning:
      xgHNum - xgANum >= 0.45
        ? `تفوق هجومي واضح لـ${homeAr} في صناعة الخطر قدّام الشباك`
        : xgANum - xgHNum >= 0.45
          ? `أفضلية هجومية واضحة لـ${awayAr} وقدرة أعلى على تهديد المرمى`
          : 'تقارب كبير في الوزن الهجومي والفرص المتوقعة بين الزوز جمعيات',
    darkTensionMeaning:
      seventh.darkTensionPct >= 66
        ? 'ضغط خفي وتقلّب نفسي وميداني ينجم يخلق فخاخ غير منتظرة'
        : seventh.darkTensionPct >= 44
          ? 'توتّر معتدل يكشف نقاط حسّاسة لازم كل فريق يحتاط منها'
          : 'هدوء ميداني يخلي الكفة مايلة للواقع والانضباط الكروي',
    goalTempoMeaning:
      xgTotalNum >= 2.8 || (over15 >= 75 && ggProb >= 56)
        ? 'إيقاع مفتوح وغزارة هجومية ترشّح السهرة لاهتزاز الشباك من الجهتين'
        : xgTotalNum <= 2.15 && under35 >= 75
          ? 'مواجهة تكتيكية متحفّظة وحذر دفاعي يميل لقلة الأهداف'
          : 'نسق متوازن بين الجرأة الهجومية وتأمين المناطق الخلفية',
    probMeaning:
      match.maxProb >= 62
        ? `الوزن الكلي يرجّح كفة ${match.homeProb >= match.awayProb ? homeAr : awayAr} بثقة ظاهرة`
        : match.drawProb >= 30 || Math.abs(match.homeProb - match.awayProb) <= 10
          ? 'ميزان القوى متقارب برشا، والتكافؤ يخلي كل سيناريو مرتبط بجزئيات صغيرة'
          : `أفضلية نسبية لصالح ${match.homeProb >= match.awayProb ? homeAr : awayAr} مع بقاء حظوظ الخصم حاضرة`,
    marketOddsMeaning:
      match.isValueBet
        ? 'وتقدير السوق يخلي ثغرة قيمة خفية تزيد من وجاهة القراءة'
        : match.confidenceFactors.marketAgreement !== null &&
            match.confidenceFactors.marketAgreement >= 68
          ? 'والسوق متناغم بوضوح مع نفس الوجهة'
          : 'والسوق متحفّظ في تسعيرتو بسبب تداخل التفاصيل الفنية',
    timingWindowAr: describeKickoffWindowAr(match.date),
    favTeamAr: match.homeProb >= match.awayProb ? homeAr : awayAr,
    underdogAr: match.homeProb >= match.awayProb ? awayAr : homeAr,
  };

  const chosenDefs = drawnDeckIndices
    .slice(0, 7)
    .map((idx) => TWENTY_SEVEN_TAROT_DECK[idx] ?? TWENTY_SEVEN_TAROT_DECK[0]);

  const readings: TarotCardReading[] = chosenDefs.map((def, slotOrder) => ({
    slotIndex: slotOrder,
    deckIndex: def.index,
    id: def.id,
    roman: def.roman,
    accentHex: def.accentHex,
    speechBeatsAr: buildSpecificCardBeats(def, slotOrder, truthCtx, portalSessionSeed),
    isVerdictCard: false,
    approxScore,
  }));

  const surprise = evaluateMatchSurprise(
    match,
    homeAr,
    awayAr,
    homeStanding,
    awayStanding,
    matchContext,
    seventh.darkTensionPct
  );

  // ALWAYS present the 8th Silver Card as the grand overall finale of ONLY the 7 drawn cards + live current-moment Seventh Science
  readings.push({
    slotIndex: 7,
    deckIndex: SILVER_SURPRISE_ARCHETYPE.index,
    id: SILVER_SURPRISE_ARCHETYPE.id,
    roman: SILVER_SURPRISE_ARCHETYPE.roman,
    accentHex: SILVER_SURPRISE_ARCHETYPE.accentHex,
    speechBeatsAr: buildSilverEighthFinaleBeats(
      chosenDefs,
      truthCtx,
      surprise,
      portalSessionSeed,
      openedAtMs
    ),
    isVerdictCard: true,
    isSurpriseCard: surprise.hasSurprise,
    isStrongVerdict: isStrong,
    approxScore,
    surpriseProbability: surprise.hasSurprise ? surprise.surpriseProb : undefined,
  });

  return readings;
}
