export interface CompetitionDef {
  slug: string;
  nameAr: string;
  nameFr: string;
  kind: 'league' | 'cup' | 'continental' | 'worldcup';
  logo: string;
}

export interface CountryGroupDef {
  id: string;
  nameAr: string;
  nameFr: string;
  region: 'world' | 'arab' | 'africa' | 'europe' | 'americas' | 'asia';
  flagCode: string;
  competitions: CompetitionDef[];
}

export const GLOBAL_DIRECTORY: CountryGroupDef[] = [
  {
    id: 'world',
    nameAr: 'البطولات العالمية وكأس العالم',
    nameFr: 'Coupes du Monde FIFA et Tournois Mondiaux',
    region: 'world',
    flagCode: 'FIFA',
    competitions: [
      {
        slug: 'fifa.world',
        nameAr: 'كأس العالم FIFA',
        nameFr: 'Coupe du Monde FIFA',
        kind: 'worldcup',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/4.png',
      },
      {
        slug: 'fifa.cwc',
        nameAr: 'كأس العالم للأندية FIFA',
        nameFr: 'Coupe du Monde des Clubs FIFA',
        kind: 'worldcup',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/1932.png',
      },
      {
        slug: 'fifa.wwc',
        nameAr: 'كأس العالم للسيدات FIFA',
        nameFr: 'Coupe du Monde Féminine FIFA',
        kind: 'worldcup',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/60.png',
      },
      {
        slug: 'fifa.worldq.uefa',
        nameAr: 'تصفيات كأس العالم — أوروبا',
        nameFr: 'Qualifications Mondial — Europe (UEFA)',
        kind: 'worldcup',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/67.png',
      },
      {
        slug: 'fifa.worldq.conmebol',
        nameAr: 'تصفيات كأس العالم — أمريكا الجنوبية',
        nameFr: 'Qualifications Mondial — Amérique du Sud',
        kind: 'worldcup',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/65.png',
      },
      {
        slug: 'fifa.worldq.caf',
        nameAr: 'تصفيات كأس العالم — أفريقيا',
        nameFr: 'Qualifications Mondial — Afrique (CAF)',
        kind: 'worldcup',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/63.png',
      },
      {
        slug: 'fifa.worldq.afc',
        nameAr: 'تصفيات كأس العالم — آسيا',
        nameFr: 'Qualifications Mondial — Asie (AFC)',
        kind: 'worldcup',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/62.png',
      },
    ],
  },
  {
    id: 'uefa',
    nameAr: 'الاتحاد الأوروبي (UEFA)',
    nameFr: 'Compétitions UEFA',
    region: 'world',
    flagCode: 'UEFA',
    competitions: [
      {
        slug: 'uefa.champions',
        nameAr: 'دوري أبطال أوروبا',
        nameFr: 'Ligue des Champions UEFA',
        kind: 'continental',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/2.png',
      },
      {
        slug: 'uefa.europa',
        nameAr: 'الدوري الأوروبي',
        nameFr: 'Ligue Europa UEFA',
        kind: 'continental',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/2310.png',
      },
      {
        slug: 'uefa.europa.conf',
        nameAr: 'دوري المؤتمر الأوروبي',
        nameFr: 'Ligue Conférence UEFA',
        kind: 'continental',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/20296.png',
      },
      {
        slug: 'uefa.super_cup',
        nameAr: 'كأس السوبر الأوروبي',
        nameFr: 'Supercoupe de l’UEFA',
        kind: 'continental',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/1742.png',
      },
      {
        slug: 'uefa.nations',
        nameAr: 'دوري الأمم الأوروبية',
        nameFr: 'Ligue des Nations UEFA',
        kind: 'continental',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/2395.png',
      },
      {
        slug: 'uefa.euro',
        nameAr: 'كأس أمم أوروبا (يورو)',
        nameFr: 'Championnat d’Europe (Euro)',
        kind: 'continental',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/74.png',
      },
    ],
  },
  {
    id: 'caf',
    nameAr: 'أفريقيا (دوري وكأس أبطال إفريقيا)',
    nameFr: 'Afrique — CAF (Ligue & Coupe des Champions)',
    region: 'africa',
    flagCode: 'CAF',
    competitions: [
      {
        slug: 'caf.champions',
        nameAr: 'دوري أبطال إفريقيا',
        nameFr: 'Ligue des Champions CAF',
        kind: 'continental',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/2391.png',
      },
      {
        slug: 'caf.confed',
        nameAr: 'كأس أبطال إفريقيا (الكونفدرالية)',
        nameFr: 'Coupe des Champions / Confédération CAF',
        kind: 'continental',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/2392.png',
      },
      {
        slug: 'caf.nations',
        nameAr: 'كأس أمم إفريقيا',
        nameFr: 'Coupe d’Afrique des Nations (CAN)',
        kind: 'continental',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/76.png',
      },
    ],
  },
  {
    id: 'caf_afc',
    nameAr: 'آسيا وأمريكا (الاتحادات القارية)',
    nameFr: 'AFC · CONMEBOL · CONCACAF',
    region: 'world',
    flagCode: 'CONFED',
    competitions: [
      {
        slug: 'afc.champions',
        nameAr: 'دوري أبطال آسيا للنخبة',
        nameFr: 'Ligue des Champions Élite AFC',
        kind: 'continental',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/2200.png',
      },
      {
        slug: 'afc.cup',
        nameAr: 'دوري أبطال آسيا 2',
        nameFr: 'Ligue des Champions 2 AFC',
        kind: 'continental',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/2243.png',
      },
      {
        slug: 'conmebol.libertadores',
        nameAr: 'كوبا ليبرتادوريس',
        nameFr: 'Copa Libertadores',
        kind: 'continental',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/58.png',
      },
      {
        slug: 'conmebol.sudamericana',
        nameAr: 'كوبا سودأميريكانا',
        nameFr: 'Copa Sudamericana',
        kind: 'continental',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/49.png',
      },
      {
        slug: 'conmebol.america',
        nameAr: 'كوبا أمريكا',
        nameFr: 'Copa América',
        kind: 'continental',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/83.png',
      },
      {
        slug: 'concacaf.champions',
        nameAr: 'كأس أبطال الكونكاكاف',
        nameFr: 'Coupe des Champions CONCACAF',
        kind: 'continental',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/2298.png',
      },
      {
        slug: 'concacaf.gold',
        nameAr: 'الكأس الذهبية للكونكاكاف',
        nameFr: 'Gold Cup CONCACAF',
        kind: 'continental',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/59.png',
      },
    ],
  },
  // Major Europe
  {
    id: 'spain',
    nameAr: 'إسبانيا',
    nameFr: 'Espagne',
    region: 'europe',
    flagCode: 'ES',
    competitions: [
      {
        slug: 'esp.1',
        nameAr: 'الدوري الإسباني (الليغا)',
        nameFr: 'La Liga espagnole',
        kind: 'league',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/15.png',
      },
      {
        slug: 'esp.2',
        nameAr: 'الدوري الإسباني الدرجة الثانية',
        nameFr: 'LaLiga 2 (Deuxième division)',
        kind: 'league',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/107.png',
      },
      {
        slug: 'esp.copa_del_rey',
        nameAr: 'كأس ملك إسبانيا',
        nameFr: 'Coupe du Roi (Copa del Rey)',
        kind: 'cup',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/80.png',
      },
      {
        slug: 'esp.super_cup',
        nameAr: 'كأس السوبر الإسباني',
        nameFr: 'Supercoupe d’Espagne',
        kind: 'cup',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/431.png',
      },
    ],
  },
  {
    id: 'england',
    nameAr: 'إنجلترا',
    nameFr: 'Angleterre',
    region: 'europe',
    flagCode: 'GB-ENG',
    competitions: [
      {
        slug: 'eng.1',
        nameAr: 'الدوري الإنجليزي الممتاز',
        nameFr: 'Premier League anglaise',
        kind: 'league',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/23.png',
      },
      {
        slug: 'eng.2',
        nameAr: 'دوري البطولة الإنجليزية (تشامبيونشيب)',
        nameFr: 'EFL Championship',
        kind: 'league',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/24.png',
      },
      {
        slug: 'eng.fa',
        nameAr: 'كأس الاتحاد الإنجليزي',
        nameFr: 'Coupe d’Angleterre (FA Cup)',
        kind: 'cup',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/40.png',
      },
      {
        slug: 'eng.league_cup',
        nameAr: 'كأس الرابطة الإنجليزية',
        nameFr: 'Coupe de la Ligue (Carabao Cup)',
        kind: 'cup',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/41.png',
      },
      {
        slug: 'eng.trophy',
        nameAr: 'كأس دوري كرة القدم الإنجليزي (EFL Trophy)',
        nameFr: 'EFL Trophy',
        kind: 'cup',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/42.png',
      },
    ],
  },
  {
    id: 'italy',
    nameAr: 'إيطاليا',
    nameFr: 'Italie',
    region: 'europe',
    flagCode: 'IT',
    competitions: [
      {
        slug: 'ita.1',
        nameAr: 'الدوري الإيطالي',
        nameFr: 'Serie A italienne',
        kind: 'league',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/12.png',
      },
      {
        slug: 'ita.2',
        nameAr: 'الدوري الإيطالي الدرجة الثانية',
        nameFr: 'Serie B italienne',
        kind: 'league',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/99.png',
      },
      {
        slug: 'ita.coppa_italia',
        nameAr: 'كأس إيطاليا',
        nameFr: 'Coupe d’Italie (Coppa Italia)',
        kind: 'cup',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/2192.png',
      },
      {
        slug: 'ita.super_cup',
        nameAr: 'كأس السوبر الإيطالي',
        nameFr: 'Supercoupe d’Italie',
        kind: 'cup',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/2315.png',
      },
    ],
  },
  {
    id: 'germany',
    nameAr: 'ألمانيا',
    nameFr: 'Allemagne',
    region: 'europe',
    flagCode: 'DE',
    competitions: [
      {
        slug: 'ger.1',
        nameAr: 'الدوري الألماني (بوندسليغا)',
        nameFr: 'Bundesliga allemande',
        kind: 'league',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/10.png',
      },
      {
        slug: 'ger.2',
        nameAr: 'الدوري الألماني الدرجة الثانية',
        nameFr: '2. Bundesliga allemande',
        kind: 'league',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/97.png',
      },
      {
        slug: 'ger.dfb_pokal',
        nameAr: 'كأس ألمانيا',
        nameFr: 'Coupe d’Allemagne (DFB-Pokal)',
        kind: 'cup',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/2061.png',
      },
      {
        slug: 'ger.super_cup',
        nameAr: 'كأس السوبر الألماني',
        nameFr: 'Supercoupe d’Allemagne',
        kind: 'cup',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/2316.png',
      },
    ],
  },
  {
    id: 'france',
    nameAr: 'فرنسا',
    nameFr: 'France',
    region: 'europe',
    flagCode: 'FR',
    competitions: [
      {
        slug: 'fra.1',
        nameAr: 'الدوري الفرنسي',
        nameFr: 'Ligue 1 française',
        kind: 'league',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/9.png',
      },
      {
        slug: 'fra.2',
        nameAr: 'الدوري الفرنسي الدرجة الثانية',
        nameFr: 'Ligue 2 française',
        kind: 'league',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/96.png',
      },
      {
        slug: 'fra.coupe_de_france',
        nameAr: 'كأس فرنسا',
        nameFr: 'Coupe de France',
        kind: 'cup',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/182.png',
      },
      {
        slug: 'fra.super_cup',
        nameAr: 'كأس الأبطال الفرنسي (السوبر)',
        nameFr: 'Trophée des Champions',
        kind: 'cup',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/2314.png',
      },
    ],
  },
  // Arab World
  {
    id: 'tunisia',
    nameAr: 'تونس',
    nameFr: 'Tunisie',
    region: 'arab',
    flagCode: 'TN',
    competitions: [
      {
        slug: 'tun.1',
        nameAr: 'الدوري التونسي الممتاز (الرابطة المحترفة 1)',
        nameFr: 'Championnat de Tunisie (Ligue 1 Pro)',
        kind: 'league',
        logo: 'https://r2.thesportsdb.com/images/media/league/badge/nafgck1791695405.png',
      },
      {
        slug: 'tun.cup',
        nameAr: 'كأس تونس لكرة القدم',
        nameFr: 'Coupe de Tunisie',
        kind: 'cup',
        logo: '',
      },
      {
        slug: 'tun.supercup',
        nameAr: 'كأس السوبر التونسي',
        nameFr: 'Supercoupe de Tunisie',
        kind: 'cup',
        logo: '',
      },
      {
        slug: 'tun.2a',
        nameAr: 'الرابطة التونسية المحترفة الثانية — المجموعة أ',
        nameFr: 'Ligue 2 Tunisie — Groupe A',
        kind: 'league',
        logo: '',
      },
      {
        slug: 'tun.2b',
        nameAr: 'الرابطة التونسية المحترفة الثانية — المجموعة ب',
        nameFr: 'Ligue 2 Tunisie — Groupe B',
        kind: 'league',
        logo: '',
      },
    ],
  },
  {
    id: 'egypt',
    nameAr: 'مصر',
    nameFr: 'Égypte',
    region: 'arab',
    flagCode: 'EG',
    competitions: [
      {
        slug: 'egy.1',
        nameAr: 'الدوري المصري الممتاز',
        nameFr: 'Premier League égyptienne',
        kind: 'league',
        logo: '',
      },
      {
        slug: 'egy.cup',
        nameAr: 'كأس مصر لكرة القدم',
        nameFr: 'Coupe d’Égypte',
        kind: 'cup',
        logo: '',
      },
    ],
  },
  {
    id: 'morocco',
    nameAr: 'المغرب',
    nameFr: 'Maroc',
    region: 'arab',
    flagCode: 'MA',
    competitions: [
      {
        slug: 'mar.1',
        nameAr: 'البطولة الاحترافية المغربية',
        nameFr: 'Botola Pro Maroc',
        kind: 'league',
        logo: '',
      },
    ],
  },
  {
    id: 'saudi',
    nameAr: 'المملكة العربية السعودية',
    nameFr: 'Arabie saoudite',
    region: 'arab',
    flagCode: 'SA',
    competitions: [
      {
        slug: 'ksa.1',
        nameAr: 'دوري روشن السعودي',
        nameFr: 'Saudi Pro League',
        kind: 'league',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/2488.png',
      },
    ],
  },
  {
    id: 'qatar',
    nameAr: 'قطر',
    nameFr: 'Qatar',
    region: 'arab',
    flagCode: 'QA',
    competitions: [
      {
        slug: 'qat.1',
        nameAr: 'دوري نجوم قطر',
        nameFr: 'Qatar Stars League',
        kind: 'league',
        logo: '',
      },
    ],
  },
  {
    id: 'iraq',
    nameAr: 'العراق',
    nameFr: 'Irak',
    region: 'arab',
    flagCode: 'IQ',
    competitions: [
      {
        slug: 'irq.1',
        nameAr: 'دوري نجوم العراق',
        nameFr: 'Iraq Stars League',
        kind: 'league',
        logo: '',
      },
    ],
  },
  {
    id: 'jordan',
    nameAr: 'الأردن',
    nameFr: 'Jordanie',
    region: 'arab',
    flagCode: 'JO',
    competitions: [
      {
        slug: 'jor.1',
        nameAr: 'الدوري الأردني للمحترفين',
        nameFr: 'Jordanian Pro League',
        kind: 'league',
        logo: '',
      },
    ],
  },
  {
    id: 'kuwait',
    nameAr: 'الكويت',
    nameFr: 'Koweït',
    region: 'arab',
    flagCode: 'KW',
    competitions: [
      {
        slug: 'kuw.1',
        nameAr: 'الدوري الكويتي الممتاز (دوري زين)',
        nameFr: 'Kuwaiti Premier League',
        kind: 'league',
        logo: '',
      },
    ],
  },
  {
    id: 'bahrain',
    nameAr: 'البحرين',
    nameFr: 'Bahreïn',
    region: 'arab',
    flagCode: 'BH',
    competitions: [
      {
        slug: 'bhr.1',
        nameAr: 'دوري ناصر بن حمد البحريني الممتاز',
        nameFr: 'Bahraini Premier League',
        kind: 'league',
        logo: '',
      },
    ],
  },
  {
    id: 'oman',
    nameAr: 'سلطنة عمان',
    nameFr: 'Oman',
    region: 'arab',
    flagCode: 'OM',
    competitions: [
      {
        slug: 'omn.1',
        nameAr: 'دوري عمانتل للمحترفين',
        nameFr: 'Oman Professional League',
        kind: 'league',
        logo: '',
      },
    ],
  },
  // Africa
  {
    id: 'south_africa',
    nameAr: 'جنوب أفريقيا',
    nameFr: 'Afrique du Sud',
    region: 'africa',
    flagCode: 'ZA',
    competitions: [
      {
        slug: 'rsa.1',
        nameAr: 'الدوري الجنوب أفريقي الممتاز',
        nameFr: 'Premier Soccer League (PSL)',
        kind: 'league',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/2291.png',
      },
    ],
  },
  {
    id: 'nigeria',
    nameAr: 'نيجيريا',
    nameFr: 'Nigeria',
    region: 'africa',
    flagCode: 'NG',
    competitions: [
      {
        slug: 'nga.1',
        nameAr: 'الدوري النيجيري للمحترفين',
        nameFr: 'Nigeria Professional Football League',
        kind: 'league',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/2293.png',
      },
    ],
  },
  // Rest of Europe
  {
    id: 'portugal',
    nameAr: 'البرتغال',
    nameFr: 'Portugal',
    region: 'europe',
    flagCode: 'PT',
    competitions: [
      {
        slug: 'por.1',
        nameAr: 'الدوري البرتغالي الممتاز',
        nameFr: 'Liga Portugal',
        kind: 'league',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/14.png',
      },
    ],
  },
  {
    id: 'netherlands',
    nameAr: 'هولندا',
    nameFr: 'Pays-Bas',
    region: 'europe',
    flagCode: 'NL',
    competitions: [
      {
        slug: 'ned.1',
        nameAr: 'الدوري الهولندي الممتاز',
        nameFr: 'Eredivisie néerlandaise',
        kind: 'league',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/11.png',
      },
    ],
  },
  {
    id: 'belgium',
    nameAr: 'بلجيكا',
    nameFr: 'Belgique',
    region: 'europe',
    flagCode: 'BE',
    competitions: [
      {
        slug: 'bel.1',
        nameAr: 'الدوري البلجيكي الممتاز',
        nameFr: 'Jupiler Pro League belge',
        kind: 'league',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/6.png',
      },
    ],
  },
  {
    id: 'turkey',
    nameAr: 'تركيا',
    nameFr: 'Turquie',
    region: 'europe',
    flagCode: 'TR',
    competitions: [
      {
        slug: 'tur.1',
        nameAr: 'الدوري التركي الممتاز',
        nameFr: 'Süper Lig turque',
        kind: 'league',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/18.png',
      },
    ],
  },
  {
    id: 'scotland',
    nameAr: 'اسكتلندا',
    nameFr: 'Écosse',
    region: 'europe',
    flagCode: 'GB-SCT',
    competitions: [
      {
        slug: 'sco.1',
        nameAr: 'الدوري الاسكتلندي الممتاز',
        nameFr: 'Premiership écossaise',
        kind: 'league',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/45.png',
      },
    ],
  },
  {
    id: 'austria',
    nameAr: 'النمسا',
    nameFr: 'Autriche',
    region: 'europe',
    flagCode: 'AT',
    competitions: [
      {
        slug: 'aut.1',
        nameAr: 'الدوري النمساوي الممتاز',
        nameFr: 'Bundesliga autrichienne',
        kind: 'league',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/5.png',
      },
    ],
  },
  {
    id: 'switzerland',
    nameAr: 'سويسرا',
    nameFr: 'Suisse',
    region: 'europe',
    flagCode: 'CH',
    competitions: [
      {
        slug: 'sui.1',
        nameAr: 'دوري السوبر السويسري',
        nameFr: 'Super League suisse',
        kind: 'league',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/17.png',
      },
    ],
  },
  {
    id: 'denmark',
    nameAr: 'الدنمارك',
    nameFr: 'Danemark',
    region: 'europe',
    flagCode: 'DK',
    competitions: [
      {
        slug: 'den.1',
        nameAr: 'الدوري الدنماركي الممتاز',
        nameFr: 'Superliga danoise',
        kind: 'league',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/7.png',
      },
    ],
  },
  {
    id: 'norway',
    nameAr: 'النرويج',
    nameFr: 'Norvège',
    region: 'europe',
    flagCode: 'NO',
    competitions: [
      {
        slug: 'nor.1',
        nameAr: 'الدوري النرويجي الممتاز',
        nameFr: 'Eliteserien norvégienne',
        kind: 'league',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/13.png',
      },
    ],
  },
  {
    id: 'sweden',
    nameAr: 'السويد',
    nameFr: 'Suède',
    region: 'europe',
    flagCode: 'SE',
    competitions: [
      {
        slug: 'swe.1',
        nameAr: 'الدوري السويدي الممتاز',
        nameFr: 'Allsvenskan suédoise',
        kind: 'league',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/16.png',
      },
    ],
  },
  {
    id: 'poland',
    nameAr: 'بولندا',
    nameFr: 'Pologne',
    region: 'europe',
    flagCode: 'PL',
    competitions: [
      {
        slug: 'pol.1',
        nameAr: 'الدوري البولندي الممتاز',
        nameFr: 'Ekstraklasa polonaise',
        kind: 'league',
        logo: '',
      },
    ],
  },
  {
    id: 'czechia',
    nameAr: 'التشيك',
    nameFr: 'Tchéquie',
    region: 'europe',
    flagCode: 'CZ',
    competitions: [
      {
        slug: 'cze.1',
        nameAr: 'الدوري التشيكي الممتاز',
        nameFr: 'Chance Liga tchèque',
        kind: 'league',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/104.png',
      },
    ],
  },
  {
    id: 'romania',
    nameAr: 'رومانيا',
    nameFr: 'Roumanie',
    region: 'europe',
    flagCode: 'RO',
    competitions: [
      {
        slug: 'rou.1',
        nameAr: 'الدوري الروماني الممتاز',
        nameFr: 'SuperLiga roumaine',
        kind: 'league',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/105.png',
      },
    ],
  },
  {
    id: 'serbia',
    nameAr: 'صربيا',
    nameFr: 'Serbie',
    region: 'europe',
    flagCode: 'RS',
    competitions: [
      {
        slug: 'srb.1',
        nameAr: 'الدوري الصربي الممتاز',
        nameFr: 'SuperLiga serbe',
        kind: 'league',
        logo: '',
      },
    ],
  },
  {
    id: 'ukraine',
    nameAr: 'أوكرانيا',
    nameFr: 'Ukraine',
    region: 'europe',
    flagCode: 'UA',
    competitions: [
      {
        slug: 'ukr.1',
        nameAr: 'الدوري الأوكراني الممتاز',
        nameFr: 'Premier-Liha ukrainienne',
        kind: 'league',
        logo: '',
      },
    ],
  },
  {
    id: 'hungary',
    nameAr: 'المجر',
    nameFr: 'Hongrie',
    region: 'europe',
    flagCode: 'HU',
    competitions: [
      {
        slug: 'hun.1',
        nameAr: 'الدوري المجري الممتاز',
        nameFr: 'NB I hongroise',
        kind: 'league',
        logo: '',
      },
    ],
  },
  {
    id: 'greece',
    nameAr: 'اليونان',
    nameFr: 'Grèce',
    region: 'europe',
    flagCode: 'GR',
    competitions: [
      {
        slug: 'gre.1',
        nameAr: 'الدوري اليوناني الممتاز',
        nameFr: 'Super League grecque',
        kind: 'league',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/98.png',
      },
    ],
  },
  {
    id: 'russia',
    nameAr: 'روسيا',
    nameFr: 'Russie',
    region: 'europe',
    flagCode: 'RU',
    competitions: [
      {
        slug: 'rus.1',
        nameAr: 'الدوري الروسي الممتاز',
        nameFr: 'Premier-Liga russe',
        kind: 'league',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/106.png',
      },
    ],
  },
  // Americas
  {
    id: 'brazil',
    nameAr: 'البرازيل',
    nameFr: 'Brésil',
    region: 'americas',
    flagCode: 'BR',
    competitions: [
      {
        slug: 'bra.1',
        nameAr: 'الدوري البرازيلي الممتاز',
        nameFr: 'Brasileirão Série A',
        kind: 'league',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/85.png',
      },
    ],
  },
  {
    id: 'argentina',
    nameAr: 'الأرجنتين',
    nameFr: 'Argentine',
    region: 'americas',
    flagCode: 'AR',
    competitions: [
      {
        slug: 'arg.1',
        nameAr: 'الدوري الأرجنتيني الممتاز',
        nameFr: 'Liga Profesional argentine',
        kind: 'league',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/1.png',
      },
    ],
  },
  {
    id: 'usa',
    nameAr: 'الولايات المتحدة',
    nameFr: 'États-Unis',
    region: 'americas',
    flagCode: 'US',
    competitions: [
      {
        slug: 'usa.1',
        nameAr: 'الدوري الأمريكي الممتاز',
        nameFr: 'Major League Soccer (MLS)',
        kind: 'league',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/19.png',
      },
    ],
  },
  {
    id: 'mexico',
    nameAr: 'المكسيك',
    nameFr: 'Mexique',
    region: 'americas',
    flagCode: 'MX',
    competitions: [
      {
        slug: 'mex.1',
        nameAr: 'الدوري المكسيكي الممتاز',
        nameFr: 'Liga BBVA MX',
        kind: 'league',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/22.png',
      },
    ],
  },
  {
    id: 'colombia',
    nameAr: 'كولومبيا',
    nameFr: 'Colombie',
    region: 'americas',
    flagCode: 'CO',
    competitions: [
      {
        slug: 'col.1',
        nameAr: 'الدوري الكولومبي الممتاز',
        nameFr: 'Liga BetPlay Dimayor',
        kind: 'league',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/1543.png',
      },
    ],
  },
  {
    id: 'chile',
    nameAr: 'تشيلي',
    nameFr: 'Chili',
    region: 'americas',
    flagCode: 'CL',
    competitions: [
      {
        slug: 'chi.1',
        nameAr: 'الدوري التشيلي الممتاز',
        nameFr: 'Primera División du Chili',
        kind: 'league',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/1544.png',
      },
    ],
  },
  {
    id: 'uruguay',
    nameAr: 'أوروغواي',
    nameFr: 'Uruguay',
    region: 'americas',
    flagCode: 'UY',
    competitions: [
      {
        slug: 'uru.1',
        nameAr: 'الدوري الأوروغوياني الممتاز',
        nameFr: 'Primera División d’Uruguay',
        kind: 'league',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/1549.png',
      },
    ],
  },
  {
    id: 'ecuador',
    nameAr: 'الإكوادور',
    nameFr: 'Équateur',
    region: 'americas',
    flagCode: 'EC',
    competitions: [
      {
        slug: 'ecu.1',
        nameAr: 'الدوري الإكوادوري الممتاز',
        nameFr: 'LigaPro d’Équateur',
        kind: 'league',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/1545.png',
      },
    ],
  },
  {
    id: 'peru',
    nameAr: 'بيرو',
    nameFr: 'Pérou',
    region: 'americas',
    flagCode: 'PE',
    competitions: [
      {
        slug: 'per.1',
        nameAr: 'الدوري البيروفي الممتاز',
        nameFr: 'Liga 1 du Pérou',
        kind: 'league',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/1547.png',
      },
    ],
  },
  {
    id: 'paraguay',
    nameAr: 'باراغواي',
    nameFr: 'Paraguay',
    region: 'americas',
    flagCode: 'PY',
    competitions: [
      {
        slug: 'par.1',
        nameAr: 'الدوري الباراغواياني الممتاز',
        nameFr: 'División Profesional du Paraguay',
        kind: 'league',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/1546.png',
      },
    ],
  },
  {
    id: 'bolivia',
    nameAr: 'بوليفيا',
    nameFr: 'Bolivie',
    region: 'americas',
    flagCode: 'BO',
    competitions: [
      {
        slug: 'bol.1',
        nameAr: 'الدوري البوليفي الممتاز',
        nameFr: 'División Profesional de Bolivie',
        kind: 'league',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/1542.png',
      },
    ],
  },
  {
    id: 'venezuela',
    nameAr: 'فنزويلا',
    nameFr: 'Venezuela',
    region: 'americas',
    flagCode: 'VE',
    competitions: [
      {
        slug: 'ven.1',
        nameAr: 'الدوري الفنزويلي الممتاز',
        nameFr: 'Liga FUTVE du Venezuela',
        kind: 'league',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/1550.png',
      },
    ],
  },
  // Asia & Oceania
  {
    id: 'japan',
    nameAr: 'اليابان',
    nameFr: 'Japon',
    region: 'asia',
    flagCode: 'JP',
    competitions: [
      {
        slug: 'jpn.1',
        nameAr: 'الدوري الياباني الممتاز',
        nameFr: 'J1 League japonaise',
        kind: 'league',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/2199.png',
      },
    ],
  },
  {
    id: 'australia',
    nameAr: 'أستراليا',
    nameFr: 'Australie',
    region: 'asia',
    flagCode: 'AU',
    competitions: [
      {
        slug: 'aus.1',
        nameAr: 'الدوري الأسترالي الممتاز',
        nameFr: 'A-League australienne',
        kind: 'league',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/1308.png',
      },
    ],
  },
  {
    id: 'china',
    nameAr: 'الصين',
    nameFr: 'Chine',
    region: 'asia',
    flagCode: 'CN',
    competitions: [
      {
        slug: 'chn.1',
        nameAr: 'الدوري الصيني الممتاز',
        nameFr: 'Super League chinoise',
        kind: 'league',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/2350.png',
      },
    ],
  },
  {
    id: 'india',
    nameAr: 'الهند',
    nameFr: 'Inde',
    region: 'asia',
    flagCode: 'IN',
    competitions: [
      {
        slug: 'ind.1',
        nameAr: 'الدوري الهندي الممتاز',
        nameFr: 'Indian Super League',
        kind: 'league',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/2334.png',
      },
    ],
  },
  {
    id: 'thailand',
    nameAr: 'تايلاند',
    nameFr: 'Thaïlande',
    region: 'asia',
    flagCode: 'TH',
    competitions: [
      {
        slug: 'tha.1',
        nameAr: 'الدوري التايلاندي الممتاز',
        nameFr: 'Thai League 1',
        kind: 'league',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/2353.png',
      },
    ],
  },
  {
    id: 'malaysia',
    nameAr: 'ماليزيا',
    nameFr: 'Malaisie',
    region: 'asia',
    flagCode: 'MY',
    competitions: [
      {
        slug: 'mys.1',
        nameAr: 'الدوري الماليزي الممتاز',
        nameFr: 'Malaysia Super League',
        kind: 'league',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/2352.png',
      },
    ],
  },
  {
    id: 'indonesia',
    nameAr: 'إندونيسيا',
    nameFr: 'Indonésie',
    region: 'asia',
    flagCode: 'ID',
    competitions: [
      {
        slug: 'idn.1',
        nameAr: 'الدوري الإندونيسي الممتاز',
        nameFr: 'Liga 1 d’Indonésie',
        kind: 'league',
        logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/2351.png',
      },
    ],
  },
];

export function findCountryAndCompetition(slug: string): {
  country: CountryGroupDef;
  competition: CompetitionDef;
} | null {
  for (const country of GLOBAL_DIRECTORY) {
    const competition = country.competitions.find((c) => c.slug === slug);
    if (competition) {
      return { country, competition };
    }
  }
  return null;
}
