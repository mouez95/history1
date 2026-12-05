import type { StandingsGroup } from '../types/football';
import { copy, type Lang } from '../utils/i18n';
import { localizeTeamName } from '../utils/localize';
import { TeamBadge } from './TeamBadge';

interface StandingsSectionProps {
  groups: StandingsGroup[];
  isLoading: boolean;
  onSelectTeam: (teamName: string) => void;
  lang: Lang;
}

export function StandingsSection({
  groups,
  isLoading,
  onSelectTeam,
  lang,
}: StandingsSectionProps) {
  const t = copy[lang];

  return (
    <section id="standings" className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-zinc-100">
          {t.standingsSectionTitle}
        </h2>
        <p className="text-sm text-slate-500 dark:text-zinc-400 mt-1">
          {t.standingsSectionDesc}
        </p>
      </div>

      {isLoading ? (
        <div className="bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl p-4 space-y-2.5">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-9 bg-slate-100 dark:bg-zinc-900 rounded-md animate-pulse" />
          ))}
        </div>
      ) : groups.length === 0 ? (
        <div className="bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl p-8 text-center text-xs text-slate-500 dark:text-zinc-400">
          {t.noStandingsAvailable}
        </div>
      ) : (
        <div className={groups.length > 1 ? 'grid grid-cols-1 lg:grid-cols-2 gap-5' : 'space-y-5'}>
          {groups.map((group) => (
            <div
              key={group.groupName}
              className="bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl overflow-hidden"
            >
              {groups.length > 1 && (
                <div className="px-4 py-2.5 bg-slate-50 dark:bg-zinc-900 border-b border-slate-200 dark:border-zinc-800 text-xs font-semibold text-slate-800 dark:text-zinc-200">
                  {group.groupName}
                </div>
              )}
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-zinc-900 border-b border-slate-200 dark:border-zinc-800 text-slate-500 dark:text-zinc-400">
                      <th className="py-2.5 px-3 font-medium text-start w-10">{t.colRank}</th>
                      <th className="py-2.5 px-3 font-medium text-start">{t.colTeam}</th>
                      <th className="py-2.5 px-3 font-medium text-end">{t.colPlayed}</th>
                      <th className="py-2.5 px-3 font-medium text-end">{t.colWon}</th>
                      <th className="py-2.5 px-3 font-medium text-end">{t.colDrawn}</th>
                      <th className="py-2.5 px-3 font-medium text-end">{t.colLost}</th>
                      <th className="py-2.5 px-3 font-medium text-end">{t.colGoals}</th>
                      <th className="py-2.5 px-3 font-medium text-end">{t.colDiff}</th>
                      <th className="py-2.5 px-3 font-medium text-end">{t.colPoints}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80">
                    {group.entries.map((team) => {
                      const teamDisplay = localizeTeamName(team.name, lang);
                      return (
                        <tr
                          key={team.id}
                          onClick={() => onSelectTeam(teamDisplay)}
                          className="hover:bg-slate-50 dark:hover:bg-zinc-900 cursor-pointer transition-colors h-[38px]"
                        >
                          <td className="py-2 px-3 font-mono tabular-nums font-semibold text-slate-500 dark:text-zinc-400">
                            {team.rank}
                          </td>
                          <td className="py-2 px-3 font-medium text-slate-900 dark:text-zinc-100">
                            <div className="flex items-center gap-2.5">
                              <TeamBadge src={team.logo} teamName={teamDisplay} size="sm" />
                              <span className="truncate max-w-[170px]">{teamDisplay}</span>
                            </div>
                          </td>
                          <td className="py-2 px-3 text-end font-mono tabular-nums text-slate-600 dark:text-zinc-300">
                            {team.played}
                          </td>
                          <td className="py-2 px-3 text-end font-mono tabular-nums text-emerald-700 dark:text-emerald-400 font-medium">
                            {team.wins}
                          </td>
                          <td className="py-2 px-3 text-end font-mono tabular-nums text-slate-600 dark:text-zinc-300">
                            {team.draws}
                          </td>
                          <td className="py-2 px-3 text-end font-mono tabular-nums text-slate-600 dark:text-zinc-300">
                            {team.losses}
                          </td>
                          <td className="py-2 px-3 text-end font-mono tabular-nums text-slate-600 dark:text-zinc-300">
                            <span className="inline-flex items-center gap-1">
                              <span>{team.goalsFor}</span>
                              <span>:</span>
                              <span>{team.goalsAgainst}</span>
                            </span>
                          </td>
                          <td
                            className="py-2 px-3 text-end font-mono tabular-nums text-slate-700 dark:text-zinc-300"
                            dir="ltr"
                          >
                            {team.goalDiff > 0 ? `+${team.goalDiff}` : team.goalDiff}
                          </td>
                          <td className="py-2 px-3 text-end font-mono tabular-nums font-bold text-slate-900 dark:text-zinc-100">
                            {team.points}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
