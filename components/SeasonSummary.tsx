import React from 'react';
import { Team, Player } from '../types';
import { Trophy, Footprints, Goal, Star, RotateCcw } from 'lucide-react';
import { Card, Button, TeamCrest } from './ui';

interface Props {
  teams: Team[];
  onStartNewSeason: () => void;
}

export const SeasonSummary: React.FC<Props> = ({ teams, onStartNewSeason }) => {
  // 1. Calculate Champion
  const sortedTeams = [...teams].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    return (b.goalsFor - b.goalsAgainst) - (a.goalsFor - a.goalsAgainst);
  });
  const champion = sortedTeams[0];

  // 2. Flatten Players
  const allPlayers = teams.flatMap(t => t.players);

  // 3. Awards
  const topScorer = [...allPlayers].sort((a, b) => b.goals - a.goals)[0];
  const topAssister = [...allPlayers].sort((a, b) => b.assists - a.assists)[0];

  // MVP: Heuristic = Goals*2 + Assists*1.5 + Rating/2
  const getMvpScore = (p: Player) => (p.goals * 2) + (p.assists * 1.5) + (p.rating / 2);
  const mvp = [...allPlayers].sort((a, b) => getMvpScore(b) - getMvpScore(a))[0];

  return (
    <div className="flex flex-col items-center justify-center min-h-full space-y-8 p-8">

      <div className="text-center animate-in fade-in zoom-in duration-500">
         <h1 className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-gold-light via-gold to-red-500 mb-2">
            SEASON COMPLETED
         </h1>
         <p className="text-slate-400">The results are in. Here are the season highlights.</p>
      </div>

      {/* Champion Card - Big */}
      <div
        className="bg-gradient-to-br from-gold to-gold-dark p-1 rounded-3xl shadow-2xl w-full max-w-2xl transform hover:scale-105 transition-transform duration-300 animate-in fade-in zoom-in duration-500"
        style={{ animationDelay: '120ms', animationFillMode: 'backwards' }}
      >
         <div className="bg-slate-900 rounded-[22px] p-8 flex flex-col items-center text-center relative overflow-hidden">
            <div className="absolute inset-0 bg-gold/10 animate-pulse"></div>
            <TeamCrest name={champion.name} shortName={champion.shortName} primaryColor={champion.primaryColor} secondaryColor={champion.secondaryColor} size="xl" className="mb-4 shadow-[0_0_25px_rgba(245,185,66,0.4)]" />
            <h2 className="text-xl font-bold text-gold-light uppercase tracking-widest mb-1 flex items-center gap-2"><Trophy size={20} /> League Champions</h2>
            <div className="text-5xl font-black text-white mb-2">{champion.name}</div>
            <div className="text-gold font-mono text-xl">{champion.points} pts • {champion.won} Wins</div>
         </div>
      </div>

      {/* Individual Awards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-5xl">

         {/* MVP */}
         <Card
           className="flex flex-col items-center text-center animate-in fade-in slide-in-from-bottom-4 duration-500"
           style={{ animationDelay: '260ms', animationFillMode: 'backwards' }}
         >
            <div className="bg-purple-500/20 p-4 rounded-full mb-3">
               <Star size={32} className="text-purple-400" />
            </div>
            <h3 className="text-sm font-bold text-slate-400 uppercase mb-1">Player of the Season</h3>
            <div className="text-2xl font-bold text-white mb-1">{mvp.name}</div>
            <div className="text-xs text-slate-500 mb-2">{teams.find(t => t.id === mvp.teamId)?.name}</div>
            <div className="flex gap-3 text-sm font-mono text-purple-200 bg-purple-900/40 px-3 py-1 rounded-full">
               <span>{mvp.goals} G</span>
               <span>{mvp.assists} A</span>
               <span>{mvp.rating} OVR</span>
            </div>
         </Card>

         {/* Golden Boot */}
         <Card
           className="flex flex-col items-center text-center animate-in fade-in slide-in-from-bottom-4 duration-500"
           style={{ animationDelay: '380ms', animationFillMode: 'backwards' }}
         >
            <div className="bg-emerald-500/20 p-4 rounded-full mb-3">
               <Goal size={32} className="text-emerald-400" />
            </div>
            <h3 className="text-sm font-bold text-slate-400 uppercase mb-1">Golden Boot</h3>
            <div className="text-2xl font-bold text-white mb-1">{topScorer.name}</div>
            <div className="text-xs text-slate-500 mb-2">{teams.find(t => t.id === topScorer.teamId)?.name}</div>
            <div className="text-2xl font-black text-emerald-400">{topScorer.goals} Goals</div>
         </Card>

         {/* Playmaker */}
         <Card
           className="flex flex-col items-center text-center animate-in fade-in slide-in-from-bottom-4 duration-500"
           style={{ animationDelay: '500ms', animationFillMode: 'backwards' }}
         >
            <div className="bg-blue-500/20 p-4 rounded-full mb-3">
               <Footprints size={32} className="text-blue-400" />
            </div>
            <h3 className="text-sm font-bold text-slate-400 uppercase mb-1">Top Playmaker</h3>
            <div className="text-2xl font-bold text-white mb-1">{topAssister.name}</div>
            <div className="text-xs text-slate-500 mb-2">{teams.find(t => t.id === topAssister.teamId)?.name}</div>
            <div className="text-2xl font-black text-blue-400">{topAssister.assists} Assists</div>
         </Card>

      </div>

      <div className="animate-in fade-in duration-500" style={{ animationDelay: '620ms', animationFillMode: 'backwards' }}>
        <Button variant="gold" size="lg" onClick={onStartNewSeason}>
           <RotateCcw size={24} />
           Start Next Season
        </Button>
      </div>

    </div>
  );
};
