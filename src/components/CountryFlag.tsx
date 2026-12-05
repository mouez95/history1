interface CountryFlagProps {
  code: string;
  size?: 'sm' | 'md' | 'lg';
}

export function CountryFlag({ code, size = 'md' }: CountryFlagProps) {
  const cls =
    size === 'sm'
      ? 'w-6 h-4 rounded-[3px]'
      : size === 'lg'
        ? 'w-10 h-7 rounded-md'
        : 'w-8 h-5 rounded-sm';

  const baseCls = `${cls} shrink-0 border border-slate-200 dark:border-zinc-700 overflow-hidden inline-block`;

  switch (code) {
    case 'ES':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="30" height="5" fill="#AA151B" />
          <rect y="5" width="30" height="10" fill="#F1BF00" />
          <rect y="15" width="30" height="5" fill="#AA151B" />
          <circle cx="9" cy="10" r="2.2" fill="#AA151B" />
        </svg>
      );
    case 'GB-ENG':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="30" height="20" fill="#FFFFFF" />
          <rect x="12.5" width="5" height="20" fill="#CE1124" />
          <rect y="7.5" width="30" height="5" fill="#CE1124" />
        </svg>
      );
    case 'IT':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="10" height="20" fill="#009246" />
          <rect x="10" width="10" height="20" fill="#FFFFFF" />
          <rect x="20" width="10" height="20" fill="#CE2B37" />
        </svg>
      );
    case 'DE':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="30" height="6.7" fill="#111827" />
          <rect y="6.7" width="30" height="6.7" fill="#DD0000" />
          <rect y="13.4" width="30" height="6.6" fill="#FFCE00" />
        </svg>
      );
    case 'FR':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="10" height="20" fill="#0055A4" />
          <rect x="10" width="10" height="20" fill="#FFFFFF" />
          <rect x="20" width="10" height="20" fill="#EF4135" />
        </svg>
      );
    case 'SA':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="30" height="20" fill="#006C35" />
          <rect x="6" y="7" width="18" height="2.2" rx="1" fill="#FFFFFF" />
          <rect x="8" y="12.2" width="14" height="1.5" rx="0.7" fill="#FFFFFF" />
        </svg>
      );
    case 'TN':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="30" height="20" fill="#E70013" />
          <circle cx="15" cy="10" r="5.2" fill="#FFFFFF" />
          <circle cx="15.3" cy="10" r="3.6" fill="#E70013" />
          <circle cx="16.4" cy="10" r="2.8" fill="#FFFFFF" />
          <polygon
            points="16.7,8.2 17.1,9.4 18.4,9.4 17.4,10.2 17.8,11.4 16.7,10.6 15.6,11.4 16,10.2 15,9.4 16.3,9.4"
            fill="#E70013"
          />
        </svg>
      );
    case 'PT':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="12" height="20" fill="#006600" />
          <rect x="12" width="18" height="20" fill="#FF0000" />
          <circle cx="12" cy="10" r="3.5" fill="#FFCC00" />
        </svg>
      );
    case 'NL':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="30" height="6.7" fill="#AE1C28" />
          <rect y="6.7" width="30" height="6.7" fill="#FFFFFF" />
          <rect y="13.4" width="30" height="6.6" fill="#21468B" />
        </svg>
      );
    case 'BE':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="10" height="20" fill="#111827" />
          <rect x="10" width="10" height="20" fill="#FAE042" />
          <rect x="20" width="10" height="20" fill="#ED2939" />
        </svg>
      );
    case 'TR':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="30" height="20" fill="#E30A17" />
          <circle cx="12" cy="10" r="4.5" fill="#FFFFFF" />
          <circle cx="13.5" cy="10" r="3.6" fill="#E30A17" />
          <circle cx="18" cy="10" r="1.4" fill="#FFFFFF" />
        </svg>
      );
    case 'GB-SCT':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="30" height="20" fill="#005EB8" />
          <line x1="0" y1="0" x2="30" y2="20" stroke="#FFFFFF" strokeWidth="3.5" />
          <line x1="30" y1="0" x2="0" y2="20" stroke="#FFFFFF" strokeWidth="3.5" />
        </svg>
      );
    case 'GR':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="30" height="20" fill="#0D5EAF" />
          <rect y="4" width="30" height="2.2" fill="#FFFFFF" />
          <rect y="8.5" width="30" height="2.2" fill="#FFFFFF" />
          <rect y="13" width="30" height="2.2" fill="#FFFFFF" />
          <rect width="11" height="11" fill="#0D5EAF" />
          <rect x="4.5" width="2" height="11" fill="#FFFFFF" />
          <rect y="4.5" width="11" height="2" fill="#FFFFFF" />
        </svg>
      );
    case 'RU':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="30" height="6.7" fill="#FFFFFF" />
          <rect y="6.7" width="30" height="6.7" fill="#0039A6" />
          <rect y="13.4" width="30" height="6.6" fill="#D52B1E" />
        </svg>
      );
    case 'BR':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="30" height="20" fill="#009B3A" />
          <polygon points="15,3 26,10 15,17 4,10" fill="#FEDF00" />
          <circle cx="15" cy="10" r="3.8" fill="#002776" />
        </svg>
      );
    case 'AR':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="30" height="6.7" fill="#74ACDF" />
          <rect y="6.7" width="30" height="6.7" fill="#FFFFFF" />
          <rect y="13.4" width="30" height="6.6" fill="#74ACDF" />
          <circle cx="15" cy="10" r="2.2" fill="#F6B40E" />
        </svg>
      );
    case 'US':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="30" height="20" fill="#FFFFFF" />
          <rect y="0" width="30" height="2.8" fill="#B22234" />
          <rect y="5.6" width="30" height="2.8" fill="#B22234" />
          <rect y="11.2" width="30" height="2.8" fill="#B22234" />
          <rect y="16.8" width="30" height="3.2" fill="#B22234" />
          <rect width="13" height="11" fill="#3C3B6E" />
        </svg>
      );
    case 'MX':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="10" height="20" fill="#006847" />
          <rect x="10" width="10" height="20" fill="#FFFFFF" />
          <rect x="20" width="10" height="20" fill="#CE1126" />
          <circle cx="15" cy="10" r="2.2" fill="#78350F" />
        </svg>
      );
    case 'JP':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="30" height="20" fill="#FFFFFF" />
          <circle cx="15" cy="10" r="4.8" fill="#BC002D" />
        </svg>
      );
    case 'AU':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="30" height="20" fill="#012169" />
          <rect width="13" height="10" fill="#012169" />
          <rect x="5.5" width="2" height="10" fill="#FFFFFF" />
          <rect y="4" width="13" height="2" fill="#FFFFFF" />
          <circle cx="22" cy="7" r="1.3" fill="#FFFFFF" />
          <circle cx="24" cy="13" r="1.3" fill="#FFFFFF" />
          <circle cx="19" cy="14" r="1.1" fill="#FFFFFF" />
        </svg>
      );
    case 'CN':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="30" height="20" fill="#DE2910" />
          <circle cx="7" cy="6" r="2.3" fill="#FFDE00" />
          <circle cx="11.5" cy="4" r="0.8" fill="#FFDE00" />
          <circle cx="12.5" cy="6.5" r="0.8" fill="#FFDE00" />
          <circle cx="11.5" cy="9" r="0.8" fill="#FFDE00" />
        </svg>
      );
    case 'IN':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="30" height="6.7" fill="#FF9933" />
          <rect y="6.7" width="30" height="6.7" fill="#FFFFFF" />
          <rect y="13.4" width="30" height="6.6" fill="#138808" />
          <circle cx="15" cy="10" r="2.2" fill="#000080" />
        </svg>
      );
    case 'EG':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="30" height="6.7" fill="#CE1126" />
          <rect y="6.7" width="30" height="6.7" fill="#FFFFFF" />
          <rect y="13.4" width="30" height="6.6" fill="#111827" />
          <circle cx="15" cy="10" r="1.9" fill="#C09300" />
        </svg>
      );
    case 'MA':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="30" height="20" fill="#C1272D" />
          <polygon points="15,5.5 16.4,9.6 20.6,9.6 17.2,12 18.5,16 15,13.6 11.5,16 12.8,12 9.4,9.6 13.6,9.6" fill="none" stroke="#006233" strokeWidth="1.2" />
        </svg>
      );
    case 'QA':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="30" height="20" fill="#8A1538" />
          <polygon points="0,0 10,0 8.5,2.5 10,5 8.5,7.5 10,10 8.5,12.5 10,15 8.5,17.5 10,20 0,20" fill="#FFFFFF" />
        </svg>
      );
    case 'IQ':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="30" height="6.7" fill="#CE1126" />
          <rect y="6.7" width="30" height="6.7" fill="#FFFFFF" />
          <rect y="13.4" width="30" height="6.6" fill="#111827" />
          <rect x="9" y="9" width="12" height="2" rx="1" fill="#007A3D" />
        </svg>
      );
    case 'JO':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="30" height="6.7" fill="#111827" />
          <rect y="6.7" width="30" height="6.7" fill="#FFFFFF" />
          <rect y="13.4" width="30" height="6.6" fill="#007A3D" />
          <polygon points="0,0 12,10 0,20" fill="#CE1126" />
          <circle cx="4.2" cy="10" r="1.4" fill="#FFFFFF" />
        </svg>
      );
    case 'KW':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="30" height="6.7" fill="#007A3D" />
          <rect y="6.7" width="30" height="6.7" fill="#FFFFFF" />
          <rect y="13.4" width="30" height="6.6" fill="#CE1126" />
          <polygon points="0,0 9,6.7 9,13.4 0,20" fill="#111827" />
        </svg>
      );
    case 'BH':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="30" height="20" fill="#CE1126" />
          <polygon points="0,0 9,0 11,2.5 9,5 11,7.5 9,10 11,12.5 9,15 11,17.5 9,20 0,20" fill="#FFFFFF" />
        </svg>
      );
    case 'OM':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="30" height="6.7" fill="#FFFFFF" />
          <rect y="6.7" width="30" height="6.7" fill="#DB161B" />
          <rect y="13.4" width="30" height="6.6" fill="#008000" />
          <rect width="9" height="20" fill="#DB161B" />
        </svg>
      );
    case 'ZA':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="30" height="10" fill="#E03C31" />
          <rect y="10" width="30" height="10" fill="#001489" />
          <polygon points="0,0 13,10 0,20" fill="#007749" />
          <rect x="11" y="7.5" width="19" height="5" fill="#007749" />
          <polygon points="0,3 8,10 0,17" fill="#111827" />
        </svg>
      );
    case 'NG':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="10" height="20" fill="#008751" />
          <rect x="10" width="10" height="20" fill="#FFFFFF" />
          <rect x="20" width="10" height="20" fill="#008751" />
        </svg>
      );
    case 'AT':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="30" height="6.7" fill="#ED2939" />
          <rect y="6.7" width="30" height="6.7" fill="#FFFFFF" />
          <rect y="13.4" width="30" height="6.6" fill="#ED2939" />
        </svg>
      );
    case 'CH':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="30" height="20" fill="#D52B1E" />
          <rect x="13" y="4" width="4" height="12" fill="#FFFFFF" />
          <rect x="9" y="8" width="12" height="4" fill="#FFFFFF" />
        </svg>
      );
    case 'DK':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="30" height="20" fill="#C60C30" />
          <rect x="9" width="3.5" height="20" fill="#FFFFFF" />
          <rect y="8.2" width="30" height="3.5" fill="#FFFFFF" />
        </svg>
      );
    case 'NO':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="30" height="20" fill="#BA0C2F" />
          <rect x="8.5" width="5" height="20" fill="#FFFFFF" />
          <rect y="7.5" width="30" height="5" fill="#FFFFFF" />
          <rect x="9.7" width="2.6" height="20" fill="#00205B" />
          <rect y="8.7" width="30" height="2.6" fill="#00205B" />
        </svg>
      );
    case 'SE':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="30" height="20" fill="#006AA7" />
          <rect x="9" width="4" height="20" fill="#FECC00" />
          <rect y="8" width="30" height="4" fill="#FECC00" />
        </svg>
      );
    case 'PL':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="30" height="10" fill="#FFFFFF" />
          <rect y="10" width="30" height="10" fill="#DC143C" />
        </svg>
      );
    case 'CZ':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="30" height="10" fill="#FFFFFF" />
          <rect y="10" width="30" height="10" fill="#D7141A" />
          <polygon points="0,0 14,10 0,20" fill="#11457E" />
        </svg>
      );
    case 'RO':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="10" height="20" fill="#002B7F" />
          <rect x="10" width="10" height="20" fill="#FCD116" />
          <rect x="20" width="10" height="20" fill="#CE1126" />
        </svg>
      );
    case 'RS':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="30" height="6.7" fill="#C6363C" />
          <rect y="6.7" width="30" height="6.7" fill="#0C4076" />
          <rect y="13.4" width="30" height="6.6" fill="#FFFFFF" />
        </svg>
      );
    case 'UA':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="30" height="10" fill="#0057B7" />
          <rect y="10" width="30" height="10" fill="#FFD700" />
        </svg>
      );
    case 'HU':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="30" height="6.7" fill="#CE2939" />
          <rect y="6.7" width="30" height="6.7" fill="#FFFFFF" />
          <rect y="13.4" width="30" height="6.6" fill="#477050" />
        </svg>
      );
    case 'CO':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="30" height="10" fill="#FCD116" />
          <rect y="10" width="30" height="5" fill="#003893" />
          <rect y="15" width="30" height="5" fill="#CE1126" />
        </svg>
      );
    case 'CL':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="30" height="10" fill="#FFFFFF" />
          <rect y="10" width="30" height="10" fill="#D52B1E" />
          <rect width="10" height="10" fill="#0039A6" />
          <circle cx="5" cy="5" r="2" fill="#FFFFFF" />
        </svg>
      );
    case 'UY':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="30" height="20" fill="#FFFFFF" />
          <rect y="4" width="30" height="2.2" fill="#0038A8" />
          <rect y="8.5" width="30" height="2.2" fill="#0038A8" />
          <rect y="13" width="30" height="2.2" fill="#0038A8" />
          <rect y="17.5" width="30" height="2.2" fill="#0038A8" />
          <rect width="10" height="10" fill="#FFFFFF" />
          <circle cx="5" cy="5" r="2.6" fill="#FCD116" />
        </svg>
      );
    case 'EC':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="30" height="10" fill="#FFD100" />
          <rect y="10" width="30" height="5" fill="#0033A0" />
          <rect y="15" width="30" height="5" fill="#EF3340" />
          <circle cx="15" cy="10" r="2" fill="#78350F" />
        </svg>
      );
    case 'PE':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="10" height="20" fill="#D91023" />
          <rect x="10" width="10" height="20" fill="#FFFFFF" />
          <rect x="20" width="10" height="20" fill="#D91023" />
        </svg>
      );
    case 'PY':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="30" height="6.7" fill="#D52B1E" />
          <rect y="6.7" width="30" height="6.7" fill="#FFFFFF" />
          <rect y="13.4" width="30" height="6.6" fill="#0038A8" />
          <circle cx="15" cy="10" r="1.8" fill="#FCD116" />
        </svg>
      );
    case 'BO':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="30" height="6.7" fill="#D52B1E" />
          <rect y="6.7" width="30" height="6.7" fill="#F9E300" />
          <rect y="13.4" width="30" height="6.6" fill="#007934" />
        </svg>
      );
    case 'VE':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="30" height="6.7" fill="#FCE300" />
          <rect y="6.7" width="30" height="6.7" fill="#0033A0" />
          <rect y="13.4" width="30" height="6.6" fill="#CF142B" />
        </svg>
      );
    case 'TH':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="30" height="20" fill="#A51931" />
          <rect y="3.5" width="30" height="13" fill="#F4F5F8" />
          <rect y="6.5" width="30" height="7" fill="#2D2A4A" />
        </svg>
      );
    case 'MY':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="30" height="20" fill="#CC0001" />
          <rect y="3" width="30" height="3" fill="#FFFFFF" />
          <rect y="9" width="30" height="3" fill="#FFFFFF" />
          <rect y="15" width="30" height="3" fill="#FFFFFF" />
          <rect width="14" height="11" fill="#010066" />
          <circle cx="6.5" cy="5.5" r="2.8" fill="#FFCC00" />
        </svg>
      );
    case 'ID':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="30" height="10" fill="#CE1126" />
          <rect y="10" width="30" height="10" fill="#FFFFFF" />
        </svg>
      );
    case 'CAF':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="30" height="20" fill="#064E3B" />
          <circle cx="15" cy="10" r="6.5" fill="none" stroke="#FBBF24" strokeWidth="1.4" />
          <polygon
            points="15,5.2 18.2,8.4 17.3,13.6 14.5,15.6 12.6,12.2 11.8,8.2"
            fill="#FDE68A"
            opacity="0.92"
          />
          <circle cx="15" cy="10" r="1.4" fill="#064E3B" />
        </svg>
      );
    case 'CONFED':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="30" height="20" fill="#0F172A" />
          <circle cx="15" cy="10" r="6.5" fill="none" stroke="#FBBF24" strokeWidth="1.3" />
          <ellipse cx="15" cy="10" rx="3.2" ry="6.5" fill="none" stroke="#FBBF24" strokeWidth="1" />
          <line x1="8.5" y1="10" x2="21.5" y2="10" stroke="#FBBF24" strokeWidth="1" />
        </svg>
      );
    case 'UEFA':
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="30" height="20" fill="#003399" />
          <circle cx="15" cy="10" r="6.2" fill="none" stroke="#FFCC00" strokeWidth="1.4" strokeDasharray="1.8 1.8" />
          <circle cx="15" cy="10" r="2.2" fill="#FFFFFF" />
        </svg>
      );
    case 'FIFA':
    default:
      return (
        <svg viewBox="0 0 30 20" className={baseCls} aria-hidden="true">
          <rect width="30" height="20" fill="#065F46" />
          <circle cx="15" cy="10" r="6.4" fill="none" stroke="#FDE68A" strokeWidth="1.3" />
          <ellipse cx="15" cy="10" rx="3" ry="6.4" fill="none" stroke="#A7F3D0" strokeWidth="1.1" />
          <line x1="8.6" y1="10" x2="21.4" y2="10" stroke="#A7F3D0" strokeWidth="1.1" />
        </svg>
      );
  }
}
