import type { Lang } from './i18n';

const TEAM_TRANSLATIONS: Record<string, { ar: string; fr: string }> = {
  // Spain
  'Barcelona': { ar: 'برشلونة', fr: 'FC Barcelone' },
  'Real Madrid': { ar: 'ريال مدريد', fr: 'Real Madrid' },
  'Atlético Madrid': { ar: 'أتلتيكو مدريد', fr: 'Atlético de Madrid' },
  'Atletico Madrid': { ar: 'أتلتيكو مدريد', fr: 'Atlético de Madrid' },
  'Villarreal': { ar: 'فياريال', fr: 'Villarreal' },
  'Real Sociedad': { ar: 'ريال سوسيداد', fr: 'Real Sociedad' },
  'Athletic Club': { ar: 'أتلتيك بلباو', fr: 'Athletic Bilbao' },
  'Real Betis': { ar: 'ريال بيتيس', fr: 'Real Betis' },
  'Sevilla': { ar: 'إشبيلية', fr: 'Séville FC' },
  'Valencia': { ar: 'فالنسيا', fr: 'Valence CF' },
  'Girona': { ar: 'جيرونا', fr: 'Gérone' },
  'Osasuna': { ar: 'أوساسونا', fr: 'Osasuna' },
  'Getafe': { ar: 'خيتافي', fr: 'Getafe' },
  'Celta Vigo': { ar: 'سيلتا فيغو', fr: 'Celta Vigo' },
  'Rayo Vallecano': { ar: 'رايو فايكانو', fr: 'Rayo Vallecano' },
  'Alavés': { ar: 'ديبورتيفو ألافيس', fr: 'Deportivo Alavés' },
  'Espanyol': { ar: 'إسبانيول', fr: 'Espanyol Barcelone' },
  'Mallorca': { ar: 'ريال مايوركا', fr: 'RCD Majorque' },
  'Las Palmas': { ar: 'لاس بالماس', fr: 'Las Palmas' },
  'Leganés': { ar: 'ليغانيس', fr: 'Leganés' },
  'Real Valladolid': { ar: 'بلد الوليد', fr: 'Real Valladolid' },
  'Levante': { ar: 'ليفانتي', fr: 'Levante' },
  'Elche': { ar: 'إلتشي', fr: 'Elche' },
  'Deportivo': { ar: 'ديبورتيفو لا كورونيا', fr: 'Deportivo La Corogne' },
  'Deportivo La Coruña': { ar: 'ديبورتيفو لا كورونيا', fr: 'Deportivo La Corogne' },
  'Racing Santander': { ar: 'راسينغ سانتاندير', fr: 'Racing Santander' },
  'Real Oviedo': { ar: 'ريال أوفييدو', fr: 'Real Oviedo' },
  'Granada': { ar: 'غرناطة', fr: 'Grenade' },
  'Almería': { ar: 'ألميريا', fr: 'Almería' },
  'Cádiz': { ar: 'قادش', fr: 'Cadix' },
  'Sporting Gijón': { ar: 'سبورتينغ خيخون', fr: 'Sporting Gijón' },
  'Real Zaragoza': { ar: 'ريال سرقسطة', fr: 'Real Saragosse' },

  // England
  'Arsenal': { ar: 'أرسنال', fr: 'Arsenal' },
  'Liverpool': { ar: 'ليفربول', fr: 'Liverpool' },
  'Manchester City': { ar: 'مانشستر سيتي', fr: 'Manchester City' },
  'Manchester United': { ar: 'مانشستر يونايتد', fr: 'Manchester United' },
  'Chelsea': { ar: 'تشيلسي', fr: 'Chelsea' },
  'Tottenham Hotspur': { ar: 'توتنهام هوتسبير', fr: 'Tottenham Hotspur' },
  'Newcastle United': { ar: 'نيوكاسل يونايتد', fr: 'Newcastle United' },
  'Aston Villa': { ar: 'أستون فيلا', fr: 'Aston Villa' },
  'Brighton & Hove Albion': { ar: 'برايتون', fr: 'Brighton' },
  'West Ham United': { ar: 'وست هام يونايتد', fr: 'West Ham' },
  'Everton': { ar: 'إيفرتون', fr: 'Everton' },
  'Fulham': { ar: 'فولهام', fr: 'Fulham' },
  'Brentford': { ar: 'برينتفورد', fr: 'Brentford' },
  'Crystal Palace': { ar: 'كريستال بالاس', fr: 'Crystal Palace' },
  'Wolverhampton Wanderers': { ar: 'وولفرهامبتون', fr: 'Wolverhampton' },
  'Nottingham Forest': { ar: 'نوتنغهام فورست', fr: 'Nottingham Forest' },
  'AFC Bournemouth': { ar: 'بورنموث', fr: 'Bournemouth' },
  'Leicester City': { ar: 'ليستر سيتي', fr: 'Leicester City' },
  'Leeds United': { ar: 'ليدز يونايتد', fr: 'Leeds United' },

  // Italy, Germany, France
  'Inter Milan': { ar: 'إنتر ميلان', fr: 'Inter Milan' },
  'AC Milan': { ar: 'إيه سي ميلان', fr: 'AC Milan' },
  'Juventus': { ar: 'يوفنتوس', fr: 'Juventus' },
  'Napoli': { ar: 'نابولي', fr: 'Naples' },
  'AS Roma': { ar: 'روما', fr: 'AS Rome' },
  'Lazio': { ar: 'لاتسيو', fr: 'Lazio Rome' },
  'Atalanta': { ar: 'أتالانتا', fr: 'Atalanta' },
  'Fiorentina': { ar: 'فيورنتينا', fr: 'Fiorentina' },
  'Bayern Munich': { ar: 'بايرن ميونخ', fr: 'Bayern Munich' },
  'Borussia Dortmund': { ar: 'بوروسيا دورتموند', fr: 'Borussia Dortmund' },
  'Bayer Leverkusen': { ar: 'باير ليفركوزن', fr: 'Bayer Leverkusen' },
  'RB Leipzig': { ar: 'لايبزيغ', fr: 'RB Leipzig' },
  'Eintracht Frankfurt': { ar: 'آينتراخت فرانكفورت', fr: 'Eintracht Francfort' },
  // Additional France Ligue 1 & Europe
  'Olympique de Marseille': { ar: 'أولمبيك مارسيليا', fr: 'Olympique de Marseille' },
  'Olympique Lyonnais': { ar: 'أولمبيك ليون', fr: 'Olympique Lyonnais' },
  'LOSC Lille': { ar: 'نادي ليل', fr: 'LOSC Lille' },
  'RC Lens': { ar: 'لانس', fr: 'RC Lens' },
  'Lens': { ar: 'لانس', fr: 'RC Lens' },
  'Stade Rennais': { ar: 'رين', fr: 'Stade Rennais' },
  'Rennes': { ar: 'رين', fr: 'Stade Rennais' },
  'OGC Nice': { ar: 'نيس', fr: 'OGC Nice' },
  'Nice': { ar: 'نيس', fr: 'OGC Nice' },
  'Strasbourg': { ar: 'ستراسبورغ', fr: 'RC Strasbourg' },
  'RC Strasbourg': { ar: 'ستراسبورغ', fr: 'RC Strasbourg' },
  'Nantes': { ar: 'نانت', fr: 'FC Nantes' },
  'FC Nantes': { ar: 'نانت', fr: 'FC Nantes' },
  'Toulouse': { ar: 'تولوز', fr: 'Toulouse FC' },
  'Brest': { ar: 'بريست', fr: 'Stade Brestois' },
  'Stade Brestois': { ar: 'بريست', fr: 'Stade Brestois' },
  'Auxerre': { ar: 'أوكسير', fr: 'AJ Auxerre' },
  'Reims': { ar: 'ريمس', fr: 'Stade de Reims' },
  'Stade de Reims': { ar: 'ريمس', fr: 'Stade de Reims' },
  'Montpellier': { ar: 'مونبلييه', fr: 'Montpellier' },
  'Angers': { ar: 'أنجيه', fr: 'Angers SCO' },
  'Saint-Étienne': { ar: 'سانت إيتيان', fr: 'AS Saint-Étienne' },
  'AS Saint-Étienne': { ar: 'سانت إيتيان', fr: 'AS Saint-Étienne' },
  'Le Havre': { ar: 'لوهافر', fr: 'Le Havre' },
  'Benfica': { ar: 'بنفيكا', fr: 'Benfica' },
  'Porto': { ar: 'بورتو', fr: 'FC Porto' },
  'FC Porto': { ar: 'بورتو', fr: 'FC Porto' },
  'Sporting CP': { ar: 'سبورتينغ لشبونة', fr: 'Sporting CP' },
  'Ajax': { ar: 'أياكس', fr: 'Ajax' },
  'PSV': { ar: 'آيندهوفن', fr: 'PSV' },
  'Feyenoord': { ar: 'فينورد', fr: 'Feyenoord' },
  'Celtic': { ar: 'سيلتيك', fr: 'Celtic' },
  'Rangers': { ar: 'رينجرز', fr: 'Rangers' },
  'Club Brugge': { ar: 'كلوب بروج', fr: 'Club Bruges' },
  'Galatasaray': { ar: 'غلطة سراي', fr: 'Galatasaray' },
  'Fenerbahçe': { ar: 'فنربخشة', fr: 'Fenerbahçe' },
  'Besiktas': { ar: 'بشكتاش', fr: 'Besiktas' },
  'VfB Stuttgart': { ar: 'شتوتغارت', fr: 'VfB Stuttgart' },
  'Stuttgart': { ar: 'شتوتغارت', fr: 'Stuttgart' },
  'SC Freiburg': { ar: 'فرايبورغ', fr: 'SC Freiburg' },
  'Werder Bremen': { ar: 'فيردر بريمن', fr: 'Werder Brême' },
  'VfL Wolfsburg': { ar: 'فولفسبورغ', fr: 'Wolfsburg' },
  'Borussia Monchengladbach': { ar: 'بوروسيا مونشنغلادباخ', fr: 'Mönchengladbach' },
  'TSG Hoffenheim': { ar: 'هوفنهايم', fr: 'Hoffenheim' },
  'Mainz': { ar: 'ماينتس', fr: 'Mayence' },
  'FC Augsburg': { ar: 'أوغسبورغ', fr: 'Augsbourg' },
  '1. FC Union Berlin': { ar: 'يونيون برلين', fr: 'Union Berlin' },
  'Bologna': { ar: 'بولونيا', fr: 'Bologne' },
  'Torino': { ar: 'تورينو', fr: 'Torino' },
  'Udinese': { ar: 'أودينيزي', fr: 'Udinese' },
  'Genoa': { ar: 'جنوى', fr: 'Genoa' },
  'Cagliari': { ar: 'كالياري', fr: 'Cagliari' },
  'Parma': { ar: 'بارما', fr: 'Parme' },
  'Como': { ar: 'كومو', fr: 'Côme' },
  'Empoli': { ar: 'إمبولي', fr: 'Empoli' },
  'Hellas Verona': { ar: 'هيلاس فيرونا', fr: 'Hellas Vérone' },
  'Lecce': { ar: 'ليتشي', fr: 'Lecce' },
  'Ipswich Town': { ar: 'إيبسويتش تاون', fr: 'Ipswich Town' },
  'Southampton': { ar: 'ساوثهامبتون', fr: 'Southampton' },
  'Burnley': { ar: 'بيرنلي', fr: 'Burnley' },
  'Sunderland': { ar: 'سندرلاند', fr: 'Sunderland' },

  // Tunisia Clubs
  'Esperance': { ar: 'الترجي الرياضي التونسي', fr: 'Espérance de Tunis' },
  'Espérance de Tunis': { ar: 'الترجي الرياضي التونسي', fr: 'Espérance de Tunis' },
  'Espérance Sportive de Tunis': { ar: 'الترجي الرياضي التونسي', fr: 'Espérance Sportive de Tunis' },
  'ES Tunis': { ar: 'الترجي الرياضي التونسي', fr: 'Espérance de Tunis' },
  'Club Africain': { ar: 'النادي الإفريقي', fr: 'Club Africain' },
  'Etoile du Sahel': { ar: 'النجم الرياضي الساحلي', fr: 'Étoile du Sahel' },
  'Étoile du Sahel': { ar: 'النجم الرياضي الساحلي', fr: 'Étoile du Sahel' },
  'Étoile Sportive du Sahel': { ar: 'النجم الرياضي الساحلي', fr: 'Étoile Sportive du Sahel' },
  'CS Sfaxien': { ar: 'النادي الرياضي الصفاقسي', fr: 'CS Sfaxien' },
  'Club Sportif Sfaxien': { ar: 'النادي الرياضي الصفاقسي', fr: 'Club Sportif Sfaxien' },
  'Stade Tunisien': { ar: 'الملعب التونسي', fr: 'Stade Tunisien' },
  'US Monastir': { ar: 'الاتحاد الرياضي المنستيري', fr: 'US Monastir' },
  'US Monastirienne': { ar: 'الاتحاد الرياضي المنستيري', fr: 'US Monastir' },
  'Ben Guerdane': { ar: 'اتحاد بن قردان', fr: 'US Ben Guerdane' },
  'US Ben Guerdane': { ar: 'اتحاد بن قردان', fr: 'US Ben Guerdane' },
  'CA Bizertin': { ar: 'النادي الرياضي البنزرتي', fr: 'CA Bizertin' },
  'Avenir de La Marsa': { ar: 'المستقبل الرياضي بالمرسى', fr: 'AS Marsa' },
  'AS Marsa': { ar: 'المستقبل الرياضي بالمرسى', fr: 'AS Marsa' },
  'Etoile Metlaoui': { ar: 'النجم الرياضي بالمتلوي', fr: 'ES Métlaoui' },
  'ES Métlaoui': { ar: 'النجم الرياضي بالمتلوي', fr: 'ES Métlaoui' },
  'Zarzis': { ar: 'الترجي الرياضي الجرجيسي', fr: 'ES Zarzis' },
  'ES Zarzis': { ar: 'الترجي الرياضي الجرجيسي', fr: 'ES Zarzis' },
  'Olympique de Beja': { ar: 'الأولمبي الباجي', fr: 'Olympique de Béja' },
  'Olympique de Béja': { ar: 'الأولمبي الباجي', fr: 'Olympique de Béja' },
  'CS Hammam-Lif': { ar: 'النادي الرياضي لحمام الأنف', fr: 'CS Hammam-Lif' },
  'ES Hamam Sousse': { ar: 'الأمل الرياضي بحمام سوسة', fr: 'ES Hammam-Sousse' },
  'Hammam-Sousse': { ar: 'الأمل الرياضي بحمام سوسة', fr: 'ES Hammam-Sousse' },
  'Js Omrane': { ar: 'الشبيبة الرياضية بالعمران', fr: 'JS El Omrane' },
  'JS El Omrane': { ar: 'الشبيبة الرياضية بالعمران', fr: 'JS El Omrane' },
  'PS Sakiet Eddaier': { ar: 'التقدم الرياضي بساقية الداير', fr: 'PS Sakiet Eddaier' },
  'AS Soliman': { ar: 'المستقبل الرياضي بسليمان', fr: 'AS Soliman' },
  'AS Gabès': { ar: 'المستقبل الرياضي بقابس', fr: 'AS Gabès' },
  'US Tataouine': { ar: 'الاتحاد الرياضي بتطاوين', fr: 'US Tataouine' },
  'EGS Gafsa': { ar: 'القوافل الرياضية بقفصة', fr: 'EGS Gafsa' },
  'JS Kairouan': { ar: 'الشبيبة الرياضية القيروانية', fr: 'JS Kairouan' },

  // Egypt, Morocco, Algeria, Gulf & Africa Clubs
  'Al Ahly': { ar: 'الأهلي المصري', fr: 'Al Ahly SC' },
  'Zamalek': { ar: 'الزمالك', fr: 'Zamalek SC' },
  'Pyramids FC': { ar: 'بيراميدز', fr: 'Pyramids FC' },
  'Al Masry': { ar: 'المصري البورسعيدي', fr: 'Al-Masry' },
  'MC Alger': { ar: 'مولودية الجزائر', fr: 'MC Alger' },
  'CR Belouizdad': { ar: 'شباب بلوزداد', fr: 'CR Belouizdad' },
  'USM Alger': { ar: 'اتحاد العاصمة', fr: 'USM Alger' },
  'JS Kabylie': { ar: 'شبيبة القبائل', fr: 'JS Kabylie' },
  'Wydad Casablanca': { ar: 'الوداد الرياضي', fr: 'Wydad AC' },
  'Wydad AC': { ar: 'الوداد الرياضي', fr: 'Wydad AC' },
  'Raja Casablanca': { ar: 'الرجاء الرياضي', fr: 'Raja CA' },
  'Raja CA': { ar: 'الرجاء الرياضي', fr: 'Raja CA' },
  'RS Berkane': { ar: 'نهضة بركان', fr: 'RS Berkane' },
  'RSB Berkane': { ar: 'نهضة بركان', fr: 'RSB Berkane' },
  'AS FAR': { ar: 'الجيش الملكي', fr: 'AS FAR Rabat' },
  'Maghreb As De Fès': { ar: 'المغرب الفاسي', fr: 'MAS de Fès' },
  'Al Hilal Omdurman': { ar: 'الهلال السوداني', fr: 'Al-Hilal Omdurman' },
  'Al Ahli Tripoli': { ar: 'الأهلي طرابلس', fr: 'Al-Ahli Tripoli' },
  'Asswehly SC': { ar: 'السويحلي الليبي', fr: 'Asswehly SC' },
  'Al Sadd': { ar: 'السد', fr: 'Al-Sadd' },
  'Al Duhail': { ar: 'الدحيل', fr: 'Al-Duhail' },
  'Al Rayyan': { ar: 'الريان', fr: 'Al-Rayyan' },
  'Al Gharafa': { ar: 'الغرافة', fr: 'Al-Gharafa' },
  'Mamelodi Sundowns': { ar: 'ماميلودي صن داونز', fr: 'Mamelodi Sundowns' },
  'Orlando Pirates': { ar: 'أورلاندو بايرتس', fr: 'Orlando Pirates' },
  'Kaizer Chiefs': { ar: 'كايزر تشيفز', fr: 'Kaizer Chiefs' },
  'Simba SC': { ar: 'سيمبا التنزاني', fr: 'Simba SC' },
  'Young Africans': { ar: 'يانغ أفريكانز', fr: 'Young Africans' },
  'Azam FC': { ar: 'عزام التنزاني', fr: 'Azam FC' },
  'Singida Black Stars': { ar: 'سينغيدا بلاك ستارز', fr: 'Singida Black Stars' },
  'Petro de Luanda': { ar: 'بيترو أتلتيكو', fr: 'Petro de Luanda' },
  'CD Primeiro de Agosto': { ar: 'بريميرو دي أغوستو', fr: 'Primeiro de Agosto' },
  'Wiliete SC': { ar: 'ويلييت الأنغولي', fr: 'Wiliete SC' },
  'Horoya': { ar: 'حوريا كوناكري', fr: 'Horoya AC' },
  'FC Nouadhibou': { ar: 'أف سي نواذيبو', fr: 'FC Nouadhibou' },
  'TP Mazembe': { ar: 'تي بي مازيمبي', fr: 'TP Mazembe' },
  'AS Vita Club': { ar: 'فيتا كلوب', fr: 'AS Vita Club' },
  'AS Maniema Union': { ar: 'مانيما يونيون', fr: 'AS Maniema Union' },
  'Red Arrows': { ar: 'ريد أروز', fr: 'Red Arrows' },
  'Durban City': { ar: 'ديربان سيتي', fr: 'Durban City' },
  'Associação Black Bulls': { ar: 'بلاك بولز', fr: 'Black Bulls' },
  'ASKO Kara': { ar: 'أسكو كارا', fr: 'ASKO Kara' },
  'Réal Bamako': { ar: 'ريال باماكو', fr: 'Réal Bamako' },
  'ASEC Mimosas': { ar: 'أسيك ميموزا', fr: 'ASEC Mimosas' },
  'Colombe Sportiv Du Dja Et Lobo': { ar: 'كولومب الكاميروني', fr: 'Colombe Sportive' },
  'Douanes': { ar: 'الجمارك', fr: 'AS Douanes' },

  // Saudi Arabia & National Teams
  'Al Hilal': { ar: 'الهلال', fr: 'Al-Hilal' },
  'Al Nassr': { ar: 'النصر', fr: 'Al-Nassr' },
  'Al Ittihad': { ar: 'الاتحاد', fr: 'Al-Ittihad' },
  'Al Ahli': { ar: 'الأهلي', fr: 'Al-Ahli' },
  'Al Shabab': { ar: 'الشباب', fr: 'Al-Shabab' },
  'Spain': { ar: 'إسبانيا', fr: 'Espagne' },
  'France': { ar: 'فرنسا', fr: 'France' },
  'Argentina': { ar: 'الأرجنتين', fr: 'Argentine' },
  'Brazil': { ar: 'البرازيل', fr: 'Brésil' },
  'Germany': { ar: 'ألمانيا', fr: 'Allemagne' },
  'England': { ar: 'إنجلترا', fr: 'Angleterre' },
  'Portugal': { ar: 'البرتغال', fr: 'Portugal' },
  'Italy': { ar: 'إيطاليا', fr: 'Italie' },
  'Netherlands': { ar: 'هولندا', fr: 'Pays-Bas' },
  'Belgium': { ar: 'بلجيكا', fr: 'Belgique' },
  'Croatia': { ar: 'كرواتيا', fr: 'Croatie' },
  'Switzerland': { ar: 'سويسرا', fr: 'Suisse' },
  'United States': { ar: 'أمريكا', fr: 'États-Unis' },
  'USA': { ar: 'أمريكا', fr: 'États-Unis' },
  'Mexico': { ar: 'المكسيك', fr: 'Mexique' },
  'Canada': { ar: 'كندا', fr: 'Canada' },
  'Japan': { ar: 'اليابان', fr: 'Japon' },
  'South Korea': { ar: 'كوريا الجنوبية', fr: 'Corée du Sud' },
  'Senegal': { ar: 'السنغال', fr: 'Sénégal' },
  'Nigeria': { ar: 'نيجيريا', fr: 'Nigeria' },
  'Ivory Coast': { ar: 'كوت ديفوار', fr: "Côte d'Ivoire" },
  'Cameroon': { ar: 'الكاميرون', fr: 'Cameroun' },
  'Colombia': { ar: 'كولومبيا', fr: 'Colombie' },
  'Uruguay': { ar: 'أوروغواي', fr: 'Uruguay' },
  'Morocco': { ar: 'المغرب', fr: 'Maroc' },
  'Saudi Arabia': { ar: 'السعودية', fr: 'Arabie saoudite' },
  'Tunisia': { ar: 'تونس', fr: 'Tunisie' },
  'Egypt': { ar: 'مصر', fr: 'Égypte' },
  'Algeria': { ar: 'الجزائر', fr: 'Algérie' },
};

function normalizeTeamKey(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const NORMALIZED_TEAM_MAP = new Map<string, { ar: string; fr: string }>();
for (const [k, v] of Object.entries(TEAM_TRANSLATIONS)) {
  NORMALIZED_TEAM_MAP.set(normalizeTeamKey(k), v);
}

const WORD_TRANSLITERATION_DICT: Record<string, string> = {
  fc: 'نادي',
  sc: 'نادي',
  ac: 'إيه سي',
  as: 'جمعية',
  us: 'اتحاد',
  es: 'الترجي',
  ca: 'النادي',
  cs: 'النادي',
  js: 'الشبيبة',
  rc: 'نادي',
  ogc: 'نادي',
  losc: 'نادي',
  vfl: 'نادي',
  vfb: 'نادي',
  rb: 'آر بي',
  cf: 'نادي',
  cd: 'نادي',
  ud: 'نادي',
  sd: 'نادي',
  real: 'ريال',
  atletico: 'أتلتيكو',
  athletic: 'أتلتيك',
  sporting: 'سبورتينغ',
  olympique: 'أولمبيك',
  stade: 'ملعب',
  union: 'يونيون',
  united: 'يونايتد',
  city: 'سيتي',
  town: 'تاون',
  rovers: 'روفرز',
  wanderers: 'واندررز',
  albion: 'ألبيون',
  saint: 'سان',
  san: 'سان',
  santa: 'سانتا',
  inter: 'إنتر',
  club: 'كلوب',
  de: '',
  du: '',
  des: '',
  la: '',
  le: '',
  les: '',
  el: 'ال',
  al: 'ال',
  et: 'و',
  vs: 'ضد',
};

function transliterateLatinWordToArabic(word: string): string {
  const clean = word
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  if (clean in WORD_TRANSLITERATION_DICT) {
    return WORD_TRANSLITERATION_DICT[clean];
  }

  let out = '';
  let i = 0;
  while (i < clean.length) {
    const rest = clean.slice(i);
    if (rest.startsWith('eau')) {
      out += 'و';
      i += 3;
    } else if (rest.startsWith('ch') || rest.startsWith('sh')) {
      out += 'ش';
      i += 2;
    } else if (rest.startsWith('ph')) {
      out += 'ف';
      i += 2;
    } else if (rest.startsWith('th')) {
      out += 'ت';
      i += 2;
    } else if (rest.startsWith('qu')) {
      out += 'ك';
      i += 2;
    } else if (rest.startsWith('ou') || rest.startsWith('oo')) {
      out += 'و';
      i += 2;
    } else if (rest.startsWith('au')) {
      out += 'و';
      i += 2;
    } else if (rest.startsWith('oi')) {
      out += 'وا';
      i += 2;
    } else if (rest.startsWith('gn')) {
      out += 'ني';
      i += 2;
    } else if (rest.startsWith('ai') || rest.startsWith('ei')) {
      out += 'ي';
      i += 2;
    } else if (rest.startsWith('ee')) {
      out += 'ي';
      i += 2;
    } else {
      const ch = clean[i];
      const next = clean[i + 1] ?? '';
      switch (ch) {
        case 'a':
          out += i === 0 ? 'أ' : 'ا';
          break;
        case 'b':
          out += 'ب';
          break;
        case 'c':
          out += 'eiy'.includes(next) ? 'س' : 'ك';
          break;
        case 'd':
          out += 'د';
          break;
        case 'e':
          if (i === 0) out += 'إ';
          else if (i < clean.length - 1) out += 'ي';
          break;
        case 'f':
          out += 'ف';
          break;
        case 'g':
          out += 'eiy'.includes(next) ? 'ج' : 'غ';
          break;
        case 'h':
          out += i === 0 ? 'هـ' : '';
          break;
        case 'i':
        case 'y':
          out += i === 0 ? 'إي' : 'ي';
          break;
        case 'j':
          out += 'ج';
          break;
        case 'k':
          out += 'ك';
          break;
        case 'l':
          out += 'ل';
          break;
        case 'm':
          out += 'م';
          break;
        case 'n':
          out += 'ن';
          break;
        case 'o':
          out += i === 0 ? 'أو' : 'و';
          break;
        case 'p':
          out += 'ب';
          break;
        case 'q':
          out += 'ك';
          break;
        case 'r':
          out += 'ر';
          break;
        case 's':
          out += 'س';
          break;
        case 't':
          out += 'ت';
          break;
        case 'u':
          out += 'و';
          break;
        case 'v':
          out += 'ف';
          break;
        case 'w':
          out += 'و';
          break;
        case 'x':
          out += 'كس';
          break;
        case 'z':
          out += 'ز';
          break;
        default:
          break;
      }
      i += 1;
    }
  }
  return out;
}

export function sanitizeTunisianSpeechText(input: string): string {
  return input
    .replace(/\(\s*GG\s*\)/gi, '')
    .replace(/\(\s*NG\s*\)/gi, '')
    .replace(/\(\s*12\s*\)/gi, '')
    .replace(/\(\s*\+0\.5\s*\)/gi, '')
    .replace(/\bDNB\s*1\b/gi, 'المضيف بدون تعادل')
    .replace(/\bDNB\s*2\b/gi, 'الضيف بدون تعادل')
    .replace(/\bxG\b/gi, 'أهداف متوقعة')
    .replace(/€/g, ' يورو ')
    .replace(/\$/g, ' دولار ')
    .replace(/(\d+)\.(\d+)/g, '$1 فاصل $2')
    .replace(/%/g, ' بالمية')
    .replace(/[A-Za-zÀ-ÖØ-öø-ÿ]+/g, (token) => transliterateLatinWordToArabic(token))
    .replace(/\s+/g, ' ')
    .trim();
}

export function localizeTeamName(name: string, lang: Lang): string {
  const exact = TEAM_TRANSLATIONS[name];
  if (exact) return exact[lang];

  const normalized = NORMALIZED_TEAM_MAP.get(normalizeTeamKey(name));
  if (normalized) return normalized[lang];

  if (lang === 'ar' && /[A-Za-zÀ-ÖØ-öø-ÿ]/.test(name)) {
    const phonetic = sanitizeTunisianSpeechText(name);
    if (phonetic) return phonetic;
  }
  return name;
}

export function localizeAdvice(
  shortTip: string,
  homeName: string,
  awayName: string,
  rawAdvice: string,
  lang: Lang
): string {
  const home = localizeTeamName(homeName, lang);
  const away = localizeTeamName(awayName, lang);

  // Extract xG if formatted like "Poisson xG (2.10 - 1.15) · ..."
  const xgMatch = rawAdvice.match(/Poisson xG \(([\d.]+) - ([\d.]+)\)/);
  const xgLabel = xgMatch
    ? lang === 'ar'
      ? `الأهداف المتوقعة: ${xgMatch[1]} للمضيف، ${xgMatch[2]} للضيف`
      : `xG estimés (${xgMatch[1]} - ${xgMatch[2]})`
    : '';

  let pickText = '';
  if (shortTip === '1') {
    pickText = lang === 'ar' ? `فوز ${home}` : `Victoire ${home}`;
  } else if (shortTip === '2') {
    pickText = lang === 'ar' ? `فوز ${away}` : `Victoire ${away}`;
  } else if (shortTip === '1X') {
    pickText = lang === 'ar' ? `${home} أو تعادل` : `${home} ou Nul`;
  } else if (shortTip === 'X2') {
    pickText = lang === 'ar' ? `تعادل أو ${away}` : `Nul ou ${away}`;
  } else if (shortTip === 'X') {
    pickText = lang === 'ar' ? 'تعادل' : 'Match nul';
  } else {
    pickText = shortTip;
  }

  return xgLabel ? `${pickText} · ${xgLabel}` : pickText;
}

export function localizeSpokenPickLabel(
  code: string,
  homeName: string,
  awayName: string
): string {
  const home = localizeTeamName(homeName, 'ar');
  const away = localizeTeamName(awayName, 'ar');

  if (code === '1') return `ربح ${home}`;
  if (code === '2') return `ربح ${away}`;
  if (code === 'X') return 'التعادل';
  if (code === '1X') return `${home} يربح وإلا يتعادل`;
  if (code === 'X2') return `التعادل وإلا ربح ${away}`;
  if (code === '12') return 'واحد مَالزوز يربح ما فمّاش تعادل';
  if (code === 'DNB 1') return `${home} واذا تعادل ترجع`;
  if (code === 'DNB 2') return `${away} واذا تعادل ترجع`;
  if (code === 'Over 1.5') return 'أكثر من هدف ونص';
  if (code === 'Over 2.5') return 'أكثر من زوز أهداف ونص';
  if (code === 'Under 2.5') return 'أقل من زوز أهداف ونص';
  if (code === 'Under 3.5') return 'أقل من ثلاثة أهداف ونص';
  if (code === 'GG') return 'الزوز جمعيات يماركيو';
  if (code === 'NG') return 'فريق واحد بركة يماركي ولا حتى واحد';
  if (code === 'Home +0.5') return `${home} يماركي على الأقل هدف`;
  if (code === 'Away +0.5') return `${away} يماركي على الأقل هدف`;
  return sanitizeTunisianSpeechText(code);
}

export function localizePickLabel(
  code: string,
  homeName: string,
  awayName: string,
  lang: Lang
): string {
  const home = localizeTeamName(homeName, lang);
  const away = localizeTeamName(awayName, lang);

  if (code === '1') return lang === 'ar' ? `فوز ${home}` : `Victoire ${home}`;
  if (code === '2') return lang === 'ar' ? `فوز ${away}` : `Victoire ${away}`;
  if (code === 'X') return lang === 'ar' ? 'تعادل' : 'Match nul';
  if (code === '1X') return lang === 'ar' ? `فرصة مزدوجة: ${home} أو تعادل` : `Double chance : ${home} ou Nul`;
  if (code === 'X2') return lang === 'ar' ? `فرصة مزدوجة: تعادل أو ${away}` : `Double chance : Nul ou ${away}`;
  if (code === '12') return lang === 'ar' ? 'فوز أحد الطرفين (12)' : 'Double chance (12)';
  if (code === 'DNB 1') return lang === 'ar' ? `${home} (تعادل مسترد)` : `${home} (Remboursé si nul)`;
  if (code === 'DNB 2') return lang === 'ar' ? `${away} (تعادل مسترد)` : `${away} (Remboursé si nul)`;
  if (code === 'Over 1.5') return lang === 'ar' ? 'أكثر من 1.5 هدف' : 'Plus de 1,5 buts';
  if (code === 'Over 2.5') return lang === 'ar' ? 'أكثر من 2.5 هدف' : 'Plus de 2,5 buts';
  if (code === 'Under 2.5') return lang === 'ar' ? 'أقل من 2.5 هدف' : 'Moins de 2,5 buts';
  if (code === 'Under 3.5') return lang === 'ar' ? 'أقل من 3.5 هدف' : 'Moins de 3,5 buts';
  if (code === 'GG') return lang === 'ar' ? 'كلا الفريقين يسجل (GG)' : 'Les 2 marquent (GG)';
  if (code === 'NG') return lang === 'ar' ? 'شباك نظيفة لأحد الطرفين (NG)' : 'Cage inviolée (NG)';
  if (code === 'Home +0.5') return lang === 'ar' ? `تسجيل ${home} (+0.5)` : `${home} marque (+0,5)`;
  if (code === 'Away +0.5') return lang === 'ar' ? `تسجيل ${away} (+0.5)` : `${away} marque (+0,5)`;
  return code;
}

export function localizePickShortCode(code: string, lang: Lang): string {
  if (code === 'DNB 1') return lang === 'ar' ? 'مضيف بدون تعادل' : 'DNB Dom.';
  if (code === 'DNB 2') return lang === 'ar' ? 'ضيف بدون تعادل' : 'DNB Ext.';
  if (code === 'Over 1.5') return lang === 'ar' ? '+1.5 هدف' : '+1,5 buts';
  if (code === 'Over 2.5') return lang === 'ar' ? '+2.5 هدف' : '+2,5 buts';
  if (code === 'Under 2.5') return lang === 'ar' ? '-2.5 هدف' : '-2,5 buts';
  if (code === 'Under 3.5') return lang === 'ar' ? '-3.5 هدف' : '-3,5 buts';
  if (code === 'Home +0.5') return lang === 'ar' ? 'هدف مضيف+' : 'But Dom.+';
  if (code === 'Away +0.5') return lang === 'ar' ? 'هدف ضيف+' : 'But Ext.+';
  if (code === 'GG') return lang === 'ar' ? 'كلاهما يسجل' : '2 marquent';
  if (code === 'NG') return lang === 'ar' ? 'لا يسجل كلاهما' : 'Pas les 2';
  return code;
}


