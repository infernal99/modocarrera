
import React, { useState } from 'react';
import { Team, CompetitionType } from '../types';
import { Trophy, Footprints, Goal, ExternalLink, Globe } from 'lucide-react';

interface Props {
  teams: Team[];
  userTeamId: string;
  onTeamClick?: (team: Team) => void;
}

export const LeagueTable: React.FC<Props> = ({ teams, userTeamId, onTeamClick }) => {
  const [activeComp, setActiveComp] = useState<CompetitionType>(CompetitionType.LEAGUE);

  // Filter teams based on view
  const displayTeams = activeComp === CompetitionType.LEAGUE 
    ? teams.filter(t => !t.id.startsWith('e')) // Only La Liga teams
    : teams.filter(t => t.isInChampionsLeague); // All CL teams

  const sortedTeams = [...displayTeams].sort((a, b) => {
    // Sort logic differs by competition stats
    if (activeComp === CompetitionType.LEAGUE) {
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
  
  const getGoalStat = (p: any) => activeComp === CompetitionType.LEAGUE ? p.leagueGoals : p.championsGoals;
  const getAssistStat = (p: any) => activeComp === CompetitionType.LEAGUE ? p.leagueAssists : p.championsAssists;

  const topScorers = [...allPlayers]
    .filter(p => getGoalStat(p) > 0)
    .sort((a, b) => getGoalStat(b) - getGoalStat(a))
    .slice(0, 5);

  const topAssisters = [...allPlayers]
    .filter(p => getAssistStat(p) > 0)
    .sort((a, b) => getAssistStat(b) - getAssistStat(a))
    .slice(0, 5);

  const getTeamShortName = (teamId: string) => {
    return teams.find(t => t.id === teamId)?.shortName || '???';
  }

  return (
    <div className="h-full overflow-y-auto custom-scrollbar space-y-6 p-1">
      <div className="bg-slate-800 rounded-xl p-6 shadow-lg border border-slate-700">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <h2 className="text-xl font-bold text-white flex items-center">
            {activeComp === CompetitionType.LEAGUE ? <span className="mr-2">🇪🇸</span> : <span className="mr-2">🇪🇺</span>} 
            {activeComp === CompetitionType.LEAGUE ? "La Liga" : "Champions League"}
            </h2>
            
            <div className="flex bg-slate-900 p-1 rounded-lg">
                <button 
                    onClick={() => setActiveComp(CompetitionType.LEAGUE)}
                    className={`px-4 py-2 text-sm font-bold rounded-md transition-colors ${activeComp === CompetitionType.LEAGUE ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
                >
                    La Liga
                </button>
                <button 
                    onClick={() => setActiveComp(CompetitionType.CHAMPIONS_LEAGUE)}
                    className={`px-4 py-2 text-sm font-bold rounded-md transition-colors ${activeComp === CompetitionType.CHAMPIONS_LEAGUE ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
                >
                    Champions League
                </button>
            </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-300">
            <thead className="text-xs uppercase bg-slate-700/50 text-slate-400">
              <tr>
                <th className="px-4 py-3 rounded-l-lg">Pos</th>
                <th className="px-4 py-3">Team</th>
                <th className="px-4 py-3 text-center">P</th>
                <th className="px-4 py-3 text-center">W</th>
                <th className="px-4 py-3 text-center">D</th>
                <th className="px-4 py-3 text-center">L</th>
                <th className="px-4 py-3 text-center">GF</th>
                <th className="px-4 py-3 text-center">GA</th>
                <th className="px-4 py-3 text-center">GD</th>
                <th className="px-4 py-3 text-center font-bold text-white rounded-r-lg">Pts</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700">
              {sortedTeams.map((team, index) => {
                const stats = activeComp === CompetitionType.LEAGUE 
                   ? { p: team.played, w: team.won, d: team.drawn, l: team.lost, gf: team.goalsFor, ga: team.goalsAgainst, pts: team.points }
                   : { p: team.clPlayed, w: team.clWon, d: team.clDrawn, l: team.clLost, gf: team.clGoalsFor, ga: team.clGoalsAgainst, pts: team.clPoints };
                
                return (
                <tr 
                    key={team.id} 
                    onClick={() => onTeamClick && onTeamClick(team)}
                    className={`${team.id === userTeamId ? 'bg-indigo-900/30 border-l-4 border-indigo-500' : 'hover:bg-slate-700/30'} transition-colors cursor-pointer group`}
                >
                  <td className="px-4 py-3 font-medium">
                      <span className={`inline-block w-6 text-center rounded ${
                          index < 4 && activeComp === CompetitionType.LEAGUE ? 'bg-emerald-900/50 text-emerald-400' : 
                          index >= sortedTeams.length - 3 && activeComp === CompetitionType.LEAGUE ? 'bg-red-900/50 text-red-400' : 
                          index < 8 && activeComp === CompetitionType.CHAMPIONS_LEAGUE ? 'bg-emerald-900/50 text-emerald-400' : ''
                      }`}>
                          {index + 1}
                      </span>
                  </td>
                  <td className="px-4 py-3 font-semibold text-white flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: team.primaryColor }}></div>
                    {team.name}
                    {team.id.startsWith('e') && activeComp === CompetitionType.CHAMPIONS_LEAGUE && <Globe size={12} className="text-slate-500"/>}
                    <ExternalLink size={12} className="opacity-0 group-hover:opacity-100 transition-opacity text-slate-400" />
                  </td>
                  <td className="px-4 py-3 text-center">{stats.p}</td>
                  <td className="px-4 py-3 text-center text-emerald-400">{stats.w}</td>
                  <td className="px-4 py-3 text-center text-yellow-400">{stats.d}</td>
                  <td className="px-4 py-3 text-center text-red-400">{stats.l}</td>
                  <td className="px-4 py-3 text-center">{stats.gf}</td>
                  <td className="px-4 py-3 text-center">{stats.ga}</td>
                  <td className="px-4 py-3 text-center">{stats.gf - stats.ga}</td>
                  <td className="px-4 py-3 text-center font-bold text-white">{stats.pts}</td>
                </tr>
              )})}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-slate-800 rounded-xl p-6 shadow-lg border border-slate-700">
             <h3 className="text-lg font-bold mb-4 text-white flex items-center gap-2">
               <Goal size={20} className="text-emerald-400" /> Top Scorers ({activeComp === CompetitionType.LEAGUE ? 'Liga' : 'UCL'})
             </h3>
             <table className="w-full text-sm">
               <thead className="text-xs uppercase bg-slate-700/50 text-slate-400">
                 <tr>
                   <th className="px-3 py-2 text-left">Player</th>
                   <th className="px-3 py-2 text-center">Club</th>
                   <th className="px-3 py-2 text-center font-bold text-white">Goals</th>
                 </tr>
               </thead>
               <tbody className="divide-y divide-slate-700 text-slate-300">
                 {topScorers.length === 0 && (
                   <tr><td colSpan={3} className="text-center py-4 text-slate-500 italic">No goals yet</td></tr>
                 )}
                 {topScorers.map(p => (
                   <tr key={p.id}>
                     <td className="px-3 py-2 font-medium">{p.name}</td>
                     <td className="px-3 py-2 text-center text-xs opacity-70">{getTeamShortName(p.teamId)}</td>
                     <td className="px-3 py-2 text-center font-bold text-emerald-400">{getGoalStat(p)}</td>
                   </tr>
                 ))}
               </tbody>
             </table>
          </div>

          <div className="bg-slate-800 rounded-xl p-6 shadow-lg border border-slate-700">
             <h3 className="text-lg font-bold mb-4 text-white flex items-center gap-2">
               <Footprints size={20} className="text-blue-400" /> Top Assists ({activeComp === CompetitionType.LEAGUE ? 'Liga' : 'UCL'})
             </h3>
             <table className="w-full text-sm">
               <thead className="text-xs uppercase bg-slate-700/50 text-slate-400">
                 <tr>
                   <th className="px-3 py-2 text-left">Player</th>
                   <th className="px-3 py-2 text-center">Club</th>
                   <th className="px-3 py-2 text-center font-bold text-white">Assists</th>
                 </tr>
               </thead>
               <tbody className="divide-y divide-slate-700 text-slate-300">
                 {topAssisters.length === 0 && (
                   <tr><td colSpan={3} className="text-center py-4 text-slate-500 italic">No assists yet</td></tr>
                 )}
                 {topAssisters.map(p => (
                   <tr key={p.id}>
                     <td className="px-3 py-2 font-medium">{p.name}</td>
                     <td className="px-3 py-2 text-center text-xs opacity-70">{getTeamShortName(p.teamId)}</td>
                     <td className="px-3 py-2 text-center font-bold text-blue-400">{getAssistStat(p)}</td>
                   </tr>
                 ))}
               </tbody>
             </table>
          </div>
      </div>
    </div>
  );
};