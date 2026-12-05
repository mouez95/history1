export type TarotArchetypeId =
  | 'standings_crown'
  | 'standings_pressure'
  | 'club_crisis'
  | 'injuries_scar'
  | 'squad_damage'
  | 'titan_strength'
  | 'armor_weakness'
  | 'victory_joy'
  | 'defeat_shadow'
  | 'kickoff_timing'
  | 'glory_heritage'
  | 'h2h_precedence'
  | 'algorithms_poisson'
  | 'market_odds_cipher'
  | 'numerology_names'
  | 'jafr_heart'
  | 'magic_squares'
  | 'astronomy_planets'
  | 'zodiac_celestial'
  | 'dark_astrology'
  | 'lunar_tide'
  | 'psychology_crowd'
  | 'budget_weights'
  | 'goals_phoenix'
  | 'tactical_scales'
  | 'oracle_mirror'
  | 'seventh_science_seal'
  | 'surprise_upset';

export type TarotThemeDomain =
  | 'standings'
  | 'crisis'
  | 'injuries'
  | 'damage'
  | 'strength'
  | 'weakness'
  | 'joy'
  | 'loss'
  | 'timing'
  | 'glory'
  | 'precedence'
  | 'astronomy'
  | 'algorithms'
  | 'zodiac'
  | 'numerology'
  | 'jafr'
  | 'psychology'
  | 'budget'
  | 'goals'
  | 'seventh'
  | 'surprise';

export type TarotFrameVariant =
  | 'classic_filigree'
  | 'cathedral_arch'
  | 'celestial_dome'
  | 'octagonal_alchemist'
  | 'baroque_oval';

export type TarotBackdropMood =
  | 'storm_dawn'
  | 'crimson_eclipse'
  | 'midnight_cosmos'
  | 'emerald_mist'
  | 'amber_tempest'
  | 'violet_twilight'
  | 'silver_moonlight';

export type TarotBotanicalStyle =
  | 'crimson_roses'
  | 'golden_laurel'
  | 'violet_nightshade'
  | 'ember_thorns'
  | 'silver_roses';

export type TarotBezelShapeVariant =
  | 'classic'
  | 'cathedral'
  | 'octagonal'
  | 'sunburst';

export interface TarotArchetypeDef {
  index: number;
  id: TarotArchetypeId;
  roman: string;
  arcanaTitle: string;
  domain: TarotThemeDomain;
  accentHex: string;
  secondaryHex: string;
  symbolKind: string;
  frameVariant: TarotFrameVariant;
  backdropMood: TarotBackdropMood;
  botanicalStyle: TarotBotanicalStyle;
  bezelShape: TarotBezelShapeVariant;
  isSurpriseCard?: boolean;
}

export const TWENTY_SEVEN_TAROT_DECK: readonly TarotArchetypeDef[] = [
  {
    index: 0,
    id: 'standings_crown',
    roman: 'I',
    arcanaTitle: 'THE SOVEREIGN CROWN',
    domain: 'standings',
    accentHex: '#f59e0b',
    secondaryHex: '#fde68a',
    symbolKind: 'crown_ladder',
    frameVariant: 'cathedral_arch',
    backdropMood: 'storm_dawn',
    botanicalStyle: 'golden_laurel',
    bezelShape: 'cathedral',
  },
  {
    index: 1,
    id: 'standings_pressure',
    roman: 'II',
    arcanaTitle: 'ORBIT OF ASCENSION',
    domain: 'standings',
    accentHex: '#38bdf8',
    secondaryHex: '#bae6fd',
    symbolKind: 'orbit_ranks',
    frameVariant: 'celestial_dome',
    backdropMood: 'midnight_cosmos',
    botanicalStyle: 'silver_roses',
    bezelShape: 'sunburst',
  },
  {
    index: 2,
    id: 'club_crisis',
    roman: 'III',
    arcanaTitle: 'THE SHATTERED TOWER',
    domain: 'crisis',
    accentHex: '#ef4444',
    secondaryHex: '#fca5a5',
    symbolKind: 'shattered_tower',
    frameVariant: 'classic_filigree',
    backdropMood: 'crimson_eclipse',
    botanicalStyle: 'ember_thorns',
    bezelShape: 'classic',
  },
  {
    index: 3,
    id: 'injuries_scar',
    roman: 'IV',
    arcanaTitle: 'THREE OF SWORDS',
    domain: 'injuries',
    accentHex: '#dc2626',
    secondaryHex: '#fde68a',
    symbolKind: 'wounded_crest',
    frameVariant: 'classic_filigree',
    backdropMood: 'storm_dawn',
    botanicalStyle: 'crimson_roses',
    bezelShape: 'classic',
  },
  {
    index: 4,
    id: 'squad_damage',
    roman: 'V',
    arcanaTitle: 'THE BROKEN SHIELD',
    domain: 'damage',
    accentHex: '#fb7185',
    secondaryHex: '#fecdd3',
    symbolKind: 'cracked_shield',
    frameVariant: 'octagonal_alchemist',
    backdropMood: 'crimson_eclipse',
    botanicalStyle: 'crimson_roses',
    bezelShape: 'octagonal',
  },
  {
    index: 5,
    id: 'titan_strength',
    roman: 'VI',
    arcanaTitle: 'BLADE OF TRIUMPH',
    domain: 'strength',
    accentHex: '#10b981',
    secondaryHex: '#6ee7b7',
    symbolKind: 'solar_sword',
    frameVariant: 'cathedral_arch',
    backdropMood: 'emerald_mist',
    botanicalStyle: 'golden_laurel',
    bezelShape: 'cathedral',
  },
  {
    index: 6,
    id: 'armor_weakness',
    roman: 'VII',
    arcanaTitle: 'THE BREACHED GATE',
    domain: 'weakness',
    accentHex: '#f97316',
    secondaryHex: '#fdba74',
    symbolKind: 'hollow_gate',
    frameVariant: 'cathedral_arch',
    backdropMood: 'amber_tempest',
    botanicalStyle: 'ember_thorns',
    bezelShape: 'cathedral',
  },
  {
    index: 7,
    id: 'victory_joy',
    roman: 'VIII',
    arcanaTitle: 'CHALICE OF GLORY',
    domain: 'joy',
    accentHex: '#eab308',
    secondaryHex: '#fef08a',
    symbolKind: 'radiant_chalice',
    frameVariant: 'baroque_oval',
    backdropMood: 'storm_dawn',
    botanicalStyle: 'crimson_roses',
    bezelShape: 'sunburst',
  },
  {
    index: 8,
    id: 'defeat_shadow',
    roman: 'IX',
    arcanaTitle: 'VEIL OF ECLIPSE',
    domain: 'loss',
    accentHex: '#8b5cf6',
    secondaryHex: '#c4b5fd',
    symbolKind: 'sinking_eclipse',
    frameVariant: 'baroque_oval',
    backdropMood: 'violet_twilight',
    botanicalStyle: 'violet_nightshade',
    bezelShape: 'octagonal',
  },
  {
    index: 9,
    id: 'kickoff_timing',
    roman: 'X',
    arcanaTitle: 'HOURGLASS OF FATE',
    domain: 'timing',
    accentHex: '#06b6d4',
    secondaryHex: '#a5f3fc',
    symbolKind: 'cosmic_hourglass',
    frameVariant: 'octagonal_alchemist',
    backdropMood: 'midnight_cosmos',
    botanicalStyle: 'golden_laurel',
    bezelShape: 'octagonal',
  },
  {
    index: 10,
    id: 'glory_heritage',
    roman: 'XI',
    arcanaTitle: 'CROWN OF LAURELS',
    domain: 'glory',
    accentHex: '#fbbf24',
    secondaryHex: '#fef3c7',
    symbolKind: 'laurel_banner',
    frameVariant: 'celestial_dome',
    backdropMood: 'storm_dawn',
    botanicalStyle: 'golden_laurel',
    bezelShape: 'sunburst',
  },
  {
    index: 11,
    id: 'h2h_precedence',
    roman: 'XII',
    arcanaTitle: 'CROSSED SPEARS',
    domain: 'precedence',
    accentHex: '#2dd4bf',
    secondaryHex: '#99f6e4',
    symbolKind: 'crossed_spears',
    frameVariant: 'classic_filigree',
    backdropMood: 'emerald_mist',
    botanicalStyle: 'crimson_roses',
    bezelShape: 'classic',
  },
  {
    index: 12,
    id: 'algorithms_poisson',
    roman: 'XIII',
    arcanaTitle: 'THE TACTICAL COMPASS',
    domain: 'algorithms',
    accentHex: '#22d3ee',
    secondaryHex: '#cffafe',
    symbolKind: 'matrix_web',
    frameVariant: 'octagonal_alchemist',
    backdropMood: 'midnight_cosmos',
    botanicalStyle: 'silver_roses',
    bezelShape: 'octagonal',
  },
  {
    index: 13,
    id: 'market_odds_cipher',
    roman: 'XIV',
    arcanaTitle: 'PRISM OF DESTINY',
    domain: 'algorithms',
    accentHex: '#60a5fa',
    secondaryHex: '#bfdbfe',
    symbolKind: 'prism_pendulum',
    frameVariant: 'celestial_dome',
    backdropMood: 'violet_twilight',
    botanicalStyle: 'violet_nightshade',
    bezelShape: 'cathedral',
  },
  {
    index: 14,
    id: 'numerology_names',
    roman: 'XV',
    arcanaTitle: 'THE TWIN MONOLITHS',
    domain: 'numerology',
    accentHex: '#c084fc',
    secondaryHex: '#e9d5ff',
    symbolKind: 'sacred_hexagram',
    frameVariant: 'octagonal_alchemist',
    backdropMood: 'violet_twilight',
    botanicalStyle: 'violet_nightshade',
    bezelShape: 'octagonal',
  },
  {
    index: 15,
    id: 'jafr_heart',
    roman: 'XVI',
    arcanaTitle: 'HEART OF THE SANCTUARY',
    domain: 'jafr',
    accentHex: '#a78bfa',
    secondaryHex: '#ddd6fe',
    symbolKind: 'jafr_seal',
    frameVariant: 'celestial_dome',
    backdropMood: 'midnight_cosmos',
    botanicalStyle: 'golden_laurel',
    bezelShape: 'sunburst',
  },
  {
    index: 16,
    id: 'magic_squares',
    roman: 'XVII',
    arcanaTitle: 'ALTAR OF BALANCE',
    domain: 'jafr',
    accentHex: '#d97706',
    secondaryHex: '#fde68a',
    symbolKind: 'magic_grid',
    frameVariant: 'octagonal_alchemist',
    backdropMood: 'amber_tempest',
    botanicalStyle: 'golden_laurel',
    bezelShape: 'octagonal',
  },
  {
    index: 17,
    id: 'astronomy_planets',
    roman: 'XVIII',
    arcanaTitle: 'THE DISTANT WORLDS',
    domain: 'astronomy',
    accentHex: '#34d399',
    secondaryHex: '#a7f3d0',
    symbolKind: 'planetary_orrery',
    frameVariant: 'celestial_dome',
    backdropMood: 'emerald_mist',
    botanicalStyle: 'golden_laurel',
    bezelShape: 'sunburst',
  },
  {
    index: 18,
    id: 'zodiac_celestial',
    roman: 'XIX',
    arcanaTitle: 'WHEEL OF FORTUNE',
    domain: 'zodiac',
    accentHex: '#818cf8',
    secondaryHex: '#c7d2fe',
    symbolKind: 'zodiac_wheel',
    frameVariant: 'baroque_oval',
    backdropMood: 'midnight_cosmos',
    botanicalStyle: 'silver_roses',
    bezelShape: 'sunburst',
  },
  {
    index: 19,
    id: 'dark_astrology',
    roman: 'XX',
    arcanaTitle: 'THE DARK ECLIPSE',
    domain: 'astronomy',
    accentHex: '#be123c',
    secondaryHex: '#fda4af',
    symbolKind: 'black_sun',
    frameVariant: 'classic_filigree',
    backdropMood: 'crimson_eclipse',
    botanicalStyle: 'ember_thorns',
    bezelShape: 'cathedral',
  },
  {
    index: 20,
    id: 'lunar_tide',
    roman: 'XXI',
    arcanaTitle: 'THE MOONLIT TIDES',
    domain: 'astronomy',
    accentHex: '#93c5fd',
    secondaryHex: '#e0f2fe',
    symbolKind: 'crescent_tides',
    frameVariant: 'baroque_oval',
    backdropMood: 'midnight_cosmos',
    botanicalStyle: 'silver_roses',
    bezelShape: 'classic',
  },
  {
    index: 21,
    id: 'psychology_crowd',
    roman: 'XXII',
    arcanaTitle: 'THE COLISEUM GAZE',
    domain: 'psychology',
    accentHex: '#f472b6',
    secondaryHex: '#fbcfe8',
    symbolKind: 'mind_wave',
    frameVariant: 'baroque_oval',
    backdropMood: 'violet_twilight',
    botanicalStyle: 'violet_nightshade',
    bezelShape: 'octagonal',
  },
  {
    index: 22,
    id: 'budget_weights',
    roman: 'XXIII',
    arcanaTitle: 'THE GOLDEN VAULT',
    domain: 'budget',
    accentHex: '#eab308',
    secondaryHex: '#fef08a',
    symbolKind: 'golden_vault',
    frameVariant: 'classic_filigree',
    backdropMood: 'amber_tempest',
    botanicalStyle: 'golden_laurel',
    bezelShape: 'classic',
  },
  {
    index: 23,
    id: 'goals_phoenix',
    roman: 'XXIV',
    arcanaTitle: 'THE RISING PHOENIX',
    domain: 'goals',
    accentHex: '#fb923c',
    secondaryHex: '#fed7aa',
    symbolKind: 'phoenix_flame',
    frameVariant: 'cathedral_arch',
    backdropMood: 'amber_tempest',
    botanicalStyle: 'ember_thorns',
    bezelShape: 'cathedral',
  },
  {
    index: 24,
    id: 'tactical_scales',
    roman: 'XXV',
    arcanaTitle: 'SCALES OF JUSTICE',
    domain: 'strength',
    accentHex: '#38bdf8',
    secondaryHex: '#bae6fd',
    symbolKind: 'quantum_scales',
    frameVariant: 'classic_filigree',
    backdropMood: 'storm_dawn',
    botanicalStyle: 'crimson_roses',
    bezelShape: 'classic',
  },
  {
    index: 25,
    id: 'oracle_mirror',
    roman: 'XXVI',
    arcanaTitle: 'MIRROR OF TRUTH',
    domain: 'precedence',
    accentHex: '#2dd4bf',
    secondaryHex: '#ccfbf1',
    symbolKind: 'truth_mirror',
    frameVariant: 'baroque_oval',
    backdropMood: 'emerald_mist',
    botanicalStyle: 'violet_nightshade',
    bezelShape: 'sunburst',
  },
  {
    index: 26,
    id: 'seventh_science_seal',
    roman: 'XXVII',
    arcanaTitle: 'THE SENTINEL EYE',
    domain: 'seventh',
    accentHex: '#f59e0b',
    secondaryHex: '#ffffff',
    symbolKind: 'seventh_eye',
    frameVariant: 'celestial_dome',
    backdropMood: 'storm_dawn',
    botanicalStyle: 'crimson_roses',
    bezelShape: 'sunburst',
  },
];

export const SILVER_SURPRISE_ARCHETYPE: TarotArchetypeDef = {
  index: 27,
  id: 'surprise_upset',
  roman: 'VIII ★',
  arcanaTitle: 'THE SILVER ORACLE',
  domain: 'surprise',
  accentHex: '#e2e8f0',
  secondaryHex: '#ffffff',
  symbolKind: 'silver_star_prism',
  frameVariant: 'cathedral_arch',
  backdropMood: 'silver_moonlight',
  botanicalStyle: 'silver_roses',
  bezelShape: 'sunburst',
  isSurpriseCard: true,
};

/**
 * Picks `count` truly distinct random card indices from the 27-card deck
 * combining cryptographic randomness (when available) with high-res time jitter.
 */
export function pickRandomSevenCardIndices(count = 7): number[] {
  const pool = TWENTY_SEVEN_TAROT_DECK.map((c) => c.index);
  for (let i = pool.length - 1; i > 0; i--) {
    let rnd = Math.random();
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      const buf = new Uint32Array(1);
      crypto.getRandomValues(buf);
      rnd = buf[0] / 4294967296;
    }
    const j = Math.floor(rnd * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}
