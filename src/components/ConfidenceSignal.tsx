import { copy, type Lang } from '../utils/i18n';

interface ConfidenceSignalProps {
  level: 'strong' | 'uncertain';
  score?: number;
  lang: Lang;
  compact?: boolean;
}

export function ConfidenceSignal({
  level,
  score,
  lang,
  compact = false,
}: ConfidenceSignalProps) {
  const t = copy[lang];
  const isStrong = level === 'strong';
  const label = isStrong ? t.confidenceStrong : t.confidenceUncertain;

  return (
    <span
      className={`inline-flex items-center gap-2 whitespace-nowrap shrink-0 ${
        isStrong
          ? 'text-emerald-700 dark:text-emerald-400'
          : 'text-red-700 dark:text-red-400'
      }`}
      title={score !== undefined ? `${label} (${score}%)` : label}
      aria-label={score !== undefined ? `${label} ${score}%` : label}
    >
      <span
        aria-hidden="true"
        className={`w-2.5 h-2.5 rounded-full inline-block shrink-0 ${
          isStrong ? 'glow-dot-strong' : 'glow-dot-uncertain'
        }`}
      />
      {!compact && (
        <span className="text-[11px] font-semibold">
          {label}
        </span>
      )}
      {score !== undefined && (
        <span className="text-[11px] font-mono tabular-nums font-bold">
          {score}%
        </span>
      )}
    </span>
  );
}
