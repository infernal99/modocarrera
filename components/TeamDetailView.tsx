import React from 'react';
import { Team, Position, Player } from '../types';
import { Shield, MapPin, TrendingUp, DollarSign, Users, Handshake } from 'lucide-react';
import { Card, ModalCloseButton, Badge, PlayerAvatar, TeamCrest } from './ui';

interface Props {
  team: Team;
  onClose: () => void;
  onPlayerClick: (player: Player) => void;
}

export const TeamDetailView: React.FC<Props> = ({ team, onClose, onPlayerClick }) => {
  const gks = team.players.filter(p => p.position === Position.GK).sort((a, b) => b.rating - a.rating);
  const defs = team.players.filter(p => p.position === Position.DEF).sort((a, b) => b.rating - a.rating);
  const mids = team.players.filter(p => p.position === Position.MID).sort((a, b) => b.rating - a.rating);
  const fwds = team.players.filter(p => p.position === Position.FWD).sort((a, b) => b.rating - a.rating);

  const totalValue = team.players.reduce((acc, p) => acc + p.marketValue, 0);

  const renderPlayerRow = (player: Player) => (
    <div
        key={player.id}
        onClick={() => onPlayerClick(player)}
        className="flex items-center justify-between p-3 border-b border-white/5 hover:bg-white/5 transition-colors cursor-pointer group"
    >
      <div className="flex items-center gap-3">
        <PlayerAvatar rating={player.rating} form={player.form} size="sm" />
        <div>
           <div className="text-white font-bold text-sm flex items-center gap-2">
               {player.name}
               <Handshake size={14} className="opacity-0 group-hover:opacity-100 text-emerald-400 transition-opacity" />
           </div>
           <div className="text-xs text-slate-400">{player.age} yo • {player.position}</div>
        </div>
      </div>
      <div className="text-right">
         <div className="text-emerald-400 font-mono font-bold text-sm">€{player.marketValue}M</div>
         {player.transferStatus === 'LISTED' && <Badge variant="success" className="mt-1">Listed</Badge>}
      </div>
    </div>
  );

  return (
    <div className="h-full flex flex-col gap-4 animate-in fade-in slide-in-from-bottom-4 p-4 overflow-hidden">
      {/* Header */}
      <Card padding="lg" className="relative overflow-hidden shrink-0">
         <ModalCloseButton onClose={onClose} className="absolute top-4 right-4 p-2 bg-white/5 rounded-full hover:bg-white/10 z-10" />

         <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-white/5 to-transparent rounded-full transform translate-x-1/2 -translate-y-1/2 pointer-events-none"></div>

         <div className="flex flex-col md:flex-row items-center gap-6 relative z-0">
            <TeamCrest name={team.name} shortName={team.shortName} primaryColor={team.primaryColor} secondaryColor={team.secondaryColor} size="xl" />
            <div className="text-center md:text-left">
               <h2 className="text-3xl font-black text-white mb-1">{team.name}</h2>
               <div className="flex flex-wrap justify-center md:justify-start gap-4 text-sm text-slate-400 mb-4">
                  <span className="flex items-center gap-1"><MapPin size={14} /> {team.stadium}</span>
                  <span className="flex items-center gap-1"><Users size={14} /> {team.players.length} Players</span>
               </div>

               <div className="flex gap-4">
                  <div className="bg-black/20 px-4 py-2 rounded-lg border border-white/10">
                      <div className="text-[10px] text-slate-500 uppercase font-bold">OVR Rating</div>
                      <div className="text-xl font-bold text-white flex items-center gap-2">
                        <Shield size={16} className="text-brand-light"/> {Math.round((team.strengthAttack + team.strengthDefense)/2)}
                      </div>
                  </div>
                  <div className="bg-black/20 px-4 py-2 rounded-lg border border-white/10">
                      <div className="text-[10px] text-slate-500 uppercase font-bold">Squad Value</div>
                      <div className="text-xl font-bold text-emerald-400 flex items-center gap-2">
                        <TrendingUp size={16} /> €{totalValue}M
                      </div>
                  </div>
                  <div className="bg-black/20 px-4 py-2 rounded-lg border border-white/10">
                      <div className="text-[10px] text-slate-500 uppercase font-bold">Budget</div>
                      <div className="text-xl font-bold text-gold flex items-center gap-2">
                        <DollarSign size={16} /> €{team.budget}M
                      </div>
                  </div>
               </div>
            </div>
         </div>
      </Card>

      {/* Squad List */}
      <Card padding="none" className="flex-1 overflow-hidden flex flex-col min-h-0">
          <div className="flex-1 overflow-y-auto custom-scrollbar">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-white/10">

             {/* Goalkeepers */}
             <div className="flex flex-col">
                <div className="p-3 bg-black/20 font-bold text-slate-400 text-xs uppercase tracking-wider sticky top-0 border-b border-white/10 z-10">Goalkeepers</div>
                <div>
                    {gks.map(renderPlayerRow)}
                </div>
             </div>

             {/* Defenders */}
             <div className="flex flex-col">
                <div className="p-3 bg-black/20 font-bold text-slate-400 text-xs uppercase tracking-wider sticky top-0 border-b border-white/10 z-10">Defenders</div>
                <div>
                    {defs.map(renderPlayerRow)}
                </div>
             </div>

             {/* Midfielders */}
             <div className="flex flex-col">
                <div className="p-3 bg-black/20 font-bold text-slate-400 text-xs uppercase tracking-wider sticky top-0 border-b border-white/10 z-10">Midfielders</div>
                <div>
                    {mids.map(renderPlayerRow)}
                </div>
             </div>

             {/* Forwards */}
             <div className="flex flex-col">
                <div className="p-3 bg-black/20 font-bold text-slate-400 text-xs uppercase tracking-wider sticky top-0 border-b border-white/10 z-10">Forwards</div>
                <div>
                    {fwds.map(renderPlayerRow)}
                </div>
             </div>

          </div>
          </div>
      </Card>
    </div>
  );
};
