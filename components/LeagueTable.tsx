
import React, { useState } from 'react';
import { Team, CompetitionType } from '../types';
import { Footprints, Goal, ExternalLink, Globe } from 'lucide-react';
import { Card, SectionHeader, Badge, TeamCrest, TableContainer, TableHead, TableBody } from './ui';

interface Props {
  teams: Team[];
  userTeamId: string;
  onTeamClick?: (team: Team) => void;
}

export const LeagueTable: React.FC<Props> = ({ teams, userTeamId, onTeamClick }) => {
  const [activeComp, setActiveComp] = useState<CompetitionType>(CompetitionType.LEAGUE);
  const isLeague = activeComp === CompetitionType.LEAGUE;

  // Filter teams based on view
  const displayTeams = isLeague
    ? teams.filter(t => !t.id.startsWith('e')) // Only La Liga teams
    : teams.filter(t => t.isInChampionsLeague); // All CL teams

  const sortedTeams = [...displayTeams].sort((a, b) => {
    // Sort logic differs by competition stats
    if (isLeague) {
        if (b.points !== a.points) return b.points - a.points;
        const gdA = a.goalsFor - a.goalsAgainst;
        const gdB = b.goalsFor - b.goalsAgainst;
        if (gdB !== gdA) return gdB - gdA;
        return b.goalsFor - a.goalsFor;
    } else {
        if (b.clPoints !== a.clPoints) return b.clPoints - a.clPoints;
        const gdA = a.clGoalsFor - a.clGoalsAgainst;
        const gdB = b.clGoalsFor - b.clGoalsAgainst;
        if (gdB !== gdA) return gdB - gdA;
        return b.clGoalsFor - a.clGoalsFor;
    }
  });

  const allPlayers = teams.flatMap(t => t.players);

  const getGoalStat = (p: any) => isLeague ? p.leagueGoals : p.championsGoals;
  const getAssistStat = (p: any) => isLeague ? p.leagueAssists : p.championsAssists;

  const topScorers = [...allPlayers]
    .filter(p => getGoalStat(p) > 0)
    .sort((a, b) => getGoalStat(b) - getGoalStat(a))
    .slice(0, 5);

  const topAssisters = [...allPlayers]
    .filter(p => getAssistStat(p) > 0)
    .sort((a, b) => getAssistStat(b) - getAssistStat(a))
    .slice(0, 5);

  const getTeam = (teamId: string) => teams.find(t => t.id === teamId);

  return (
    <div className="h-full overflow-y-auto custom-scrollbar space-y-6 p-1">
      <Card>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <SectionHeader
              icon={isLeague ? <span>🇪🇸</span> : <span>🇪🇺</span>}
              title={isLeague ? 'La Liga' : 'Champions League'}
            />
            <div className="flex bg-black/30 p-1 rounded-xl">
                <button
                    onClick={() => setActiveComp(CompetitionType.LEAGUE)}
                    className={`px-4 py-2 text-sm font-bold rounded-lg transition-colors ${isLeague ? 'bg-brand text-white' : 'text-slate-400 hover:text-white'}`}
                >
                    La Liga
                </button>
                <button
                    onClick={() => setActiveComp(CompetitionType.CHAMPIONS_LEAGUE)}
                    className={`px-4 py-2 text-sm font-bold rounded-lg transition-colors ${!isLeague ? 'bg-brand text-white' : 'text-slate-400 hover:text-white'}`}
                >
                    Champions League
                </button>
            </div>
        </div>

        <TableContainer>
            <TableHead columns={[
              { label: 'Pos' }, { label: 'Team' },
              { label: 'P', align: 'center' }, { label: 'W', align: 'center' }, { label: 'D', align: 'center' }, { label: 'L', align: 'center' },
              { label: 'GF', align: 'center' }, { label: 'GA', align: 'center' }, { label: 'GD', align: 'center' },
              { label: 'Pts', align: 'center', className: 'font-bold text-white' },
            ]} />
            <TableBody>
              {sortedTeams.map((team, index) => {
                const stats = isLeague
                   ? { p: team.played, w: team.won, d: team.drawn, l: team.lost, gf: team.goalsFor, ga: team.goalsAgainst, pts: team.points }
                   : { p: team.clPlayed, w: team.clWon, d: team.clDrawn, l: team.clLost, gf: team.clGoalsFor, ga: team.clGoalsAgainst, pts: team.clPoints };

                const inChampionsZone = isLeague ? index < 4 : index < 8;
                const inRelegationZone = isLeague && index >= sortedTeams.length - 3;

                return (
                <tr
                    key={team.id}
                    onClick={() => onTeamClick && onTeamClick(team)}
                    className={`${team.id === userTeamId ? 'bg-brand/10 border-l-4 border-brand' : 'hover:bg-white/5'} transition-colors cursor-pointer group`}
                >
                  <td className="px-4 py-3 font-medium">
                      <span className={`inline-flex items-center justify-center w-6 h-6 rounded-md ${
                          inChampionsZone ? 'bg-emerald-500/20 text-emerald-400' :
                          inRelegationZone ? 'bg-red-500/20 text-red-400' : 'text-slate-400'
                      }`}>
                          {index + 1}
                      </span>
                  </td>
                  <td className="px-4 py-3 font-semibold text-white">
                    <div className="flex items-center gap-3">
                      <TeamCrest name={team.name} shortName={team.shortName} primaryColor={team.primaryColor} secondaryColor={team.secondaryColor} size="sm" />
                      {team.name}
                      {team.id.startsWith('e') && !isLeague && <Globe size={12} className="text-slate-500" />}
                      <ExternalLink size={12} className="opacity-0 group-hover:opacity-100 transition-opacity text-slate-400" />
                    </div>
                  </td>
                  <td className="px-4 py-3 text-center">{stats.p}</td>
                  <td className="px-4 py-3 text-center text-emerald-400">{stats.w}</td>
                  <td className="px-4 py-3 text-center text-amber-400">{stats.d}</td>
                  <td className="px-4 py-3 text-center text-red-400">{stats.l}</td>
                  <td className="px-4 py-3 text-center">{stats.gf}</td>
                  <td className="px-4 py-3 text-center">{stats.ga}</td>
                  <td className="px-4 py-3 text-center">{stats.gf - stats.ga}</td>
                  <td className="px-4 py-3 text-center font-bold text-white">{stats.pts}</td>
                </tr>
              )})}
            </TableBody>
        </TableContainer>

        <div className="flex flex-wrap gap-4 mt-4 text-[11px] text-slate-400">
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-emerald-500/60" /> {isLeague ? 'Champions League' : 'Knockout stage'}</span>
            {isLeague && <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-red-500/60" /> Relegation</span>}
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
             <SectionHeader className="mb-4" icon={<Goal size={20} className="text-emerald-400" />} title="Top Scorers" subtitle={isLeague ? 'La Liga' : 'Champions League'} />
             <TableContainer>
               <TableHead columns={[{ label: 'Player' }, { label: 'Club', align: 'center' }, { label: 'Goals', align: 'center', className: 'font-bold text-white' }]} />
               <TableBody>
                 {topScorers.length === 0 && (
                   <tr><td colSpan={3} className="text-center py-6 text-slate-500 italic">No goals yet</td></tr>
                 )}
                 {topScorers.map(p => {
                   const team = getTeam(p.teamId);
                   return (
                   <tr key={p.id}>
                     <td className="px-4 py-2.5 font-medium">{p.name}</td>
                     <td className="px-4 py-2.5">
                        <div className="flex items-center justify-center gap-2 text-xs opacity-80">
                          {team && <TeamCrest name={team.name} shortName={team.shortName} primaryColor={team.primaryColor} secondaryColor={team.secondaryColor} size="sm" />}
                          {team?.shortName || '???'}
                        </div>
                     </td>
                     <td className="px-4 py-2.5 text-center font-bold text-emerald-400">{getGoalStat(p)}</td>
                   </tr>
                 )})}
               </TableBody>
             </TableContainer>
          </Card>

          <Card>
             <SectionHeader className="mb-4" icon={<Footprints size={20} className="text-blue-400" />} title="Top Assists" subtitle={isLeague ? 'La Liga' : 'Champions League'} />
             <TableContainer>
               <TableHead columns={[{ label: 'Player' }, { label: 'Club', align: 'center' }, { label: 'Assists', align: 'center', className: 'font-bold text-white' }]} />
               <TableBody>
                 {topAssisters.length === 0 && (
                   <tr><td colSpan={3} className="text-center py-6 text-slate-500 italic">No assists yet</td></tr>
                 )}
                 {topAssisters.map(p => {
                   const team = getTeam(p.teamId);
                   return (
                   <tr key={p.id}>
                     <td className="px-4 py-2.5 font-medium">{p.name}</td>
                     <td className="px-4 py-2.5">
                        <div className="flex items-center justify-center gap-2 text-xs opacity-80">
                          {team && <TeamCrest name={team.name} shortName={team.shortName} primaryColor={team.primaryColor} secondaryColor={team.secondaryColor} size="sm" />}
                          {team?.shortName || '???'}
                        </div>
                     </td>
                     <td className="px-4 py-2.5 text-center font-bold text-blue-400">{getAssistStat(p)}</td>
                   </tr>
                 )})}
               </TableBody>
             </TableContainer>
          </Card>
      </div>
    </div>
  );
};
