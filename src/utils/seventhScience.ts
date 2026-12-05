import type { MatchContextIntel, ParsedMatch, TeamStanding } from '../types/football';
import { localizeTeamName } from './localize';

export interface SeventhScienceReading {
  // 1. Algorithms (الخوارزميات)
  algorithmsSummaryAr: string;
  algorithmsSummaryFr: string;
  algorithmicEdgeLabelAr: string;

  // 2. Numerology (علم الأرقام وحساب الجمل)
  homeAbjadSum: number;
  awayAbjadSum: number;
  homeRootDigit: number; // 1..9
  awayRootDigit: number; // 1..9
  matchDestinyDigit: number; // 1..9
  numerologyLeaderAr: string;
  numerologyLeaderFr: string;
  numerologyResonancePct: number;

  // 3. Dark Astrology (علم التنجيم المظلم)
  darkOmenTitleAr: string;
  darkOmenTitleFr: string;
  darkTensionPct: number;
  darkRiskTargetAr: string;

  // 4. Heart of Al-Jafr Al-Akbar & Magic Square (قلب الجفر الأكبر في علم الوفاق والمربعات السحرية)
  jafrHeart: number;
  jafrMagicConstant: number;
  jafrKeyDigit: number;
  jafrDirectionAr: string;
  jafrDirectionFr: string;
  magicSquareGrid: number[][]; // 3x3 Muthallath Al-Awfaq

  // 5. Astronomy (علم الفلك)
  celestialSignAr: string;
  celestialSignFr: string;
  lunarPhaseAr: string;
  lunarPhaseFr: string;
  astralHarmonyPct: number;

  // 6. Psychology (علم النفس)
  psychHomePct: number;
  psychAwayPct: number;
  psychDynamicAr: string;
  psychDynamicFr: string;

  // 7. The Seventh Science Synthesis (العلم السابع)
  seventhVerdictIndexPct: number;
  seventhSealLabelAr: string;
  seventhSealLabelFr: string;
}

const ABJAD_MAP: Record<string, number> = {
  أ: 1,
  إ: 1,
  آ: 1,
  ا: 1,
  ء: 1,
  ؤ: 6,
  ئ: 10,
  ى: 10,
  ة: 5,
  ب: 2,
  ج: 3,
  د: 4,
  ه: 5,
  و: 6,
  ز: 7,
  ح: 8,
  ط: 9,
  ي: 10,
  ك: 20,
  ل: 30,
  م: 40,
  ن: 50,
  س: 60,
  ع: 70,
  ف: 80,
  ص: 90,
  ق: 100,
  ر: 200,
  ش: 300,
  ت: 400,
  ث: 500,
  خ: 600,
  ذ: 700,
  ض: 800,
  ظ: 900,
  غ: 1000,
};

function computeAbjadSum(text: string): number {
  let sum = 0;
  for (const ch of text.trim()) {
    if (ch in ABJAD_MAP) {
      sum += ABJAD_MAP[ch];
    } else {
      const code = ch.charCodeAt(0);
      if (code >= 65 && code <= 90) sum += code - 64;
      else if (code >= 97 && code <= 122) sum += code - 96;
      else if (code >= 48 && code <= 57) sum += code - 48;
    }
  }
  return Math.max(9, sum);
}

function digitalRoot(n: number): number {
  let val = Math.abs(Math.floor(n));
  if (val === 0) return 9;
  while (val > 9) {
    let next = 0;
    while (val > 0) {
      next += val % 10;
      val = Math.floor(val / 10);
    }
    val = next;
  }
  return val || 9;
}

const CELESTIAL_SIGNS = [
  { ar: 'برج القوس الناري', fr: 'Sagittaire (Feu)' },
  { ar: 'برج الجدي الترابي', fr: 'Capricorne (Terre)' },
  { ar: 'برج الدلو الهوائي', fr: 'Verseau (Air)' },
  { ar: 'برج الحوت المائي', fr: 'Poissons (Eau)' },
  { ar: 'برج الحمل الطالع', fr: 'Bélier (Ascendant)' },
  { ar: 'برج الثور الراسخ', fr: 'Taureau (Fixe)' },
  { ar: 'برج الجوزاء المزدوج', fr: 'Gémeaux (Dual)' },
  { ar: 'برج السرطان القمري', fr: 'Cancer (Lunaire)' },
  { ar: 'برج الأسد الشمسي', fr: 'Lion (Solaire)' },
  { ar: 'برج العذراء الدقيق', fr: 'Vierge (Analytique)' },
  { ar: 'برج الميزان المتعادل', fr: 'Balance (Équilibre)' },
  { ar: 'برج العقرب الخفي', fr: 'Scorpion (Occulte)' },
];

const DARK_OMENS = [
  { ar: 'عقدة الخسوف القمرية', fr: 'Nœud d’Éclipse Lunaire' },
  { ar: 'اقتران زحل المظلم', fr: 'Conjonction Sombre de Saturne' },
  { ar: 'تربيع المريخ الحاد', fr: 'Carré Critique de Mars' },
  { ar: 'ظل بلوتو الكروي', fr: 'Ombre Profonde de Pluton' },
  { ar: 'تراجع عطارد التكتيكي', fr: 'Rétrograde Tactique de Mercure' },
];

export function computeSeventhScience(
  match: ParsedMatch,
  homeStanding?: TeamStanding,
  awayStanding?: TeamStanding,
  matchContext?: MatchContextIntel
): SeventhScienceReading {
  const homeAr = localizeTeamName(match.home_team, 'ar');
  const awayAr = localizeTeamName(match.away_team, 'ar');
  const homeFr = localizeTeamName(match.home_team, 'fr');
  const awayFr = localizeTeamName(match.away_team, 'fr');

  // 1. Numerology (علم الأرقام)
  const homeAbjadSum = computeAbjadSum(homeAr);
  const awayAbjadSum = computeAbjadSum(awayAr);
  const homeRootDigit = digitalRoot(homeAbjadSum);
  const awayRootDigit = digitalRoot(awayAbjadSum);
  const dateDigits = match.dateKey.replace(/\D/g, '');
  const dateSum = dateDigits.split('').reduce((acc, d) => acc + Number(d), 0);
  const matchDestinyDigit = digitalRoot(homeRootDigit + awayRootDigit + dateSum + (match.fixture_id % 9));

  const homeDiff = Math.abs(homeRootDigit - matchDestinyDigit);
  const awayDiff = Math.abs(awayRootDigit - matchDestinyDigit);
  const numerologyResonancePct = Math.min(
    94,
    Math.max(52, 92 - Math.min(homeDiff, awayDiff) * 7 + (match.confidenceScore % 9))
  );

  const numerologyLeaderAr =
    homeDiff < awayDiff
      ? `تناغم عددي لصالح ${homeAr}`
      : awayDiff < homeDiff
        ? `ذبذبة عددية لصالح ${awayAr}`
        : 'تعادل الذبذبة العددية بين الطرفين';
  const numerologyLeaderFr =
    homeDiff < awayDiff
      ? `Résonance numérique · ${homeFr}`
      : awayDiff < homeDiff
        ? `Résonance numérique · ${awayFr}`
        : 'Équilibre numérique parfait';

  // 2. Heart of Al-Jafr Al-Akbar & 3x3 Muthallath Magic Square (قلب الجفر الأكبر في علم الوفاق والمربعات السحرية)
  // Base Lo Shu / Al-Ghazali Muthallath:
  // [4, 9, 2]
  // [3, 5, 7] -> Center Heart ("قلب الجفر") = 5 + offset
  // [8, 1, 6]
  const offset = (homeAbjadSum + awayAbjadSum + match.fixture_id) % 19 + 1;
  const baseGrid = [
    [4, 9, 2],
    [3, 5, 7],
    [8, 1, 6],
  ];
  const magicSquareGrid = baseGrid.map((row) => row.map((v) => v + offset));
  const jafrHeart = 5 + offset; // exact center cell
  const jafrMagicConstant = 3 * jafrHeart; // exact sum of every row, column, and diagonal
  const jafrKeyDigit = digitalRoot(jafrMagicConstant + jafrHeart);

  const jafrDirectionAr =
    match.short_tip === '1' || match.short_tip === '1X'
      ? `قلب الجفر يميل نحو كفة ${homeAr}`
      : match.short_tip === '2' || match.short_tip === 'X2'
        ? `قلب الجفر يميل نحو كفة ${awayAr}`
        : 'قلب الجفر يثبت نقطة التوازن والتعادل';
  const jafrDirectionFr =
    match.short_tip === '1' || match.short_tip === '1X'
      ? `Axe du Jafr · ${homeFr}`
      : match.short_tip === '2' || match.short_tip === 'X2'
        ? `Axe du Jafr · ${awayFr}`
        : 'Axe du Jafr · Équilibre';

  // 3. Astronomy (علم الفلك)
  const kickoffDate = new Date(match.date);
  const monthIdx = Number.isNaN(kickoffDate.getTime())
    ? (dateSum % 12)
    : (kickoffDate.getMonth() + (kickoffDate.getDate() >= 21 ? 1 : 0)) % 12;
  const sign = CELESTIAL_SIGNS[monthIdx];
  const lunarDay = Number.isNaN(kickoffDate.getTime())
    ? (match.fixture_id % 29) + 1
    : ((kickoffDate.getDate() + kickoffDate.getMonth() * 3) % 29) + 1;
  const lunarPhaseAr =
    lunarDay <= 7
      ? 'هلال صاعد'
      : lunarDay <= 14
        ? 'تربيع أول مشرق'
        : lunarDay <= 21
          ? 'بدر مكتمل السطوع'
          : 'محاق عميق السكون';
  const lunarPhaseFr =
    lunarDay <= 7
      ? 'Croissant ascendant'
      : lunarDay <= 14
        ? 'Premier quartier'
        : lunarDay <= 21
          ? 'Pleine lune'
          : 'Lune décroissante';

  const astralHarmonyPct = Math.min(
    95,
    Math.max(48, Math.round(52 + match.maxProb * 0.42 + ((lunarDay % 7) - 3) * 2))
  );

  // 4. Dark Astrology (علم التنجيم المظلم)
  const marketGap =
    match.confidenceFactors.marketAgreement !== null
      ? Math.max(0, 100 - match.confidenceFactors.marketAgreement)
      : Math.max(12, 100 - match.maxProb);
  const injuriesCount =
    (matchContext?.homeInjuries.length ?? 0) + (matchContext?.awayInjuries.length ?? 0);
  const darkTensionPct = Math.min(
    92,
    Math.max(18, Math.round(100 - match.maxProb * 0.65 + marketGap * 0.35 + injuriesCount * 6))
  );
  const omenIdx = (match.fixture_id + lunarDay + matchDestinyDigit) % DARK_OMENS.length;
  const omen = DARK_OMENS[omenIdx];
  const darkRiskTargetAr =
    match.homeProb >= match.awayProb
      ? `حذر من فخاخ ${awayAr} أو تقلّب الشوط الثاني`
      : `حذر من انتفاضة ${homeAr} فوق ميدانو`;

  // 5. Psychology (علم النفس)
  const homeRank = homeStanding?.rank ?? 8;
  const awayRank = awayStanding?.rank ?? 8;
  const rankGap = awayRank - homeRank; // positive means home is better ranked
  const psychRawHome =
    52 +
    Math.max(-16, Math.min(16, rankGap * 1.4)) +
    (match.homeProb - match.awayProb) * 0.28 -
    (matchContext?.homeInjuries.length ?? 0) * 3;
  const psychHomePct = Math.round(Math.max(28, Math.min(82, psychRawHome)));
  const psychAwayPct = 100 - psychHomePct;

  const psychDynamicAr =
    psychHomePct >= 58
      ? `اندفاع معنوي وضغط جمهور لصالح ${homeAr}`
      : psychAwayPct >= 56
        ? `تركيز ذهني وتحفّز مضاعف عند ${awayAr}`
        : 'توتر نفسي متوازن وصراع أعصاب حتى الصافرة';
  const psychDynamicFr =
    psychHomePct >= 58
      ? `Ascendant psychologique · ${homeFr}`
      : psychAwayPct >= 56
        ? `Détermination mentale · ${awayFr}`
        : 'Tension psychologique équilibrée';

  // 6 & 7. Algorithms & The Seventh Science Synthesis (الخوارزميات -> العلم السابع)
  const seventhVerdictIndexPct = Math.round(
    match.confidenceScore * 0.55 +
      astralHarmonyPct * 0.2 +
      numerologyResonancePct * 0.15 +
      (100 - darkTensionPct) * 0.1
  );
  const clampedSeventh = Math.min(96, Math.max(44, seventhVerdictIndexPct));

  const seventhSealLabelAr =
    match.confidenceLevel === 'strong'
      ? 'إجماع العلم السابع على المسار الأقوى'
      : 'قراءة العلم السابع تدعو للتأمين الذكي';
  const seventhSealLabelFr =
    match.confidenceLevel === 'strong'
      ? 'Consensus de la Septième Science'
      : 'Prudence selon la Septième Science';

  const xgH = (match.expected_goals_home ?? 1.4).toFixed(2);
  const xgA = (match.expected_goals_away ?? 1.1).toFixed(2);

  return {
    algorithmsSummaryAr: `بواسون (${xgH} - ${xgA}) · يقين ${match.confidenceScore}%`,
    algorithmsSummaryFr: `Poisson (${xgH} - ${xgA}) · Fiabilité ${match.confidenceScore}%`,
    algorithmicEdgeLabelAr: match.isValueBet
      ? `فجوة قيمة EV ${match.bestEv.toFixed(2)}x`
      : `توازن السوق ${match.confidenceFactors.marketAgreement ?? match.maxProb}%`,

    homeAbjadSum,
    awayAbjadSum,
    homeRootDigit,
    awayRootDigit,
    matchDestinyDigit,
    numerologyLeaderAr,
    numerologyLeaderFr,
    numerologyResonancePct,

    darkOmenTitleAr: omen.ar,
    darkOmenTitleFr: omen.fr,
    darkTensionPct,
    darkRiskTargetAr,

    jafrHeart,
    jafrMagicConstant,
    jafrKeyDigit,
    jafrDirectionAr,
    jafrDirectionFr,
    magicSquareGrid,

    celestialSignAr: sign.ar,
    celestialSignFr: sign.fr,
    lunarPhaseAr,
    lunarPhaseFr,
    astralHarmonyPct,

    psychHomePct,
    psychAwayPct,
    psychDynamicAr,
    psychDynamicFr,

    seventhVerdictIndexPct: clampedSeventh,
    seventhSealLabelAr,
    seventhSealLabelFr,
  };
}
