import { useState } from 'react';
import { Shield, Trophy } from 'lucide-react';

interface TeamBadgeProps {
  src?: string;
  teamName: string;
  size?: 'sm' | 'md' | 'lg';
  kind?: 'league' | 'cup' | 'continental' | 'worldcup';
}

export function TeamBadge({ src, teamName, size = 'md', kind }: TeamBadgeProps) {
  const [hasError, setHasError] = useState(false);

  const dims =
    size === 'sm'
      ? 'w-6 h-6 text-[10px]'
      : size === 'lg'
        ? 'w-12 h-12 text-sm'
        : 'w-8 h-8 text-xs';

  const iconDims =
    size === 'sm' ? 'w-3.5 h-3.5' : size === 'lg' ? 'w-6 h-6' : 'w-4 h-4';

  const initials = teamName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');

  if (!src || hasError) {
    if (kind === 'cup' || kind === 'worldcup') {
      return (
        <div
          className={`${dims} shrink-0 rounded-md bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800/70 flex items-center justify-center text-amber-700 dark:text-amber-300 select-none`}
          title={teamName}
          aria-label={teamName}
        >
          <Trophy className={iconDims} />
        </div>
      );
    }

    if (kind === 'league' || kind === 'continental') {
      return (
        <div
          className={`${dims} shrink-0 rounded-md bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/70 flex items-center justify-center text-emerald-700 dark:text-emerald-300 select-none`}
          title={teamName}
          aria-label={teamName}
        >
          <Shield className={iconDims} />
        </div>
      );
    }

    return (
      <div
        className={`${dims} shrink-0 rounded-md bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 flex items-center justify-center font-mono font-semibold text-slate-600 dark:text-zinc-300 select-none`}
        title={teamName}
        aria-label={teamName}
      >
        {initials || 'FC'}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={teamName}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={`${dims} shrink-0 object-contain rounded-md bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 p-0.5`}
    />
  );
}
