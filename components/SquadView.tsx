import React, { useState } from 'react';
import { Team, Player, Position, TransferStatus } from '../types';
import { User, DollarSign, RefreshCcw, Info, BarChart3, Shield, Zap, Target, Activity, Move, ChevronDown, Check, X, AlertTriangle, Briefcase } from 'lucide-react';
import { PlayerDetailModal } from './PlayerDetailModal';

interface Props {
  team: Team;
  onToggleStarter: (playerId: string) => void;
  onSellPlayer: (player: Player) => void; // This actually toggles transfer list status now
  onRenewContract: (player: Player, yearsToAdd: number) => void;
  onSwapPlayers: (id1: string, id2: string) => void;
}

const FORMATIONS: Record<string, { x: number; y: number }[]> = {
  '4-4-2': [
    { x: 50, y: 88 }, // GK
    { x: 15, y: 72 }, { x: 38, y: 78 }, { x: 62, y: 78 }, { x: 85, y: 72 }, // DEF
    { x: 15, y: 45 }, { x: 38, y: 55 }, { x: 62, y: 55 }, { x: 85, y: 45 }, // MID
    { x: 35, y: 15 }, { x: 65, y: 15 }  // FWD
  ],
  '4-3-3': [
    { x: 50, y: 88 }, // GK
    { x: 15, y: 72 }, { x: 38, y: 78 }, { x: 62, y: 78 }, { x: 85, y: 72 }, // DEF
    { x: 50, y: 55 }, { x: 25, y: 45 }, { x: 75, y: 45 }, // MID (CDM, CM, CM)
    { x: 15, y: 20 }, { x: 50, y: 15 }, { x: 85, y: 20 }  // FWD (LW, ST, RW)
  ],
  '3-5-2': [
    { x: 50, y: 88 }, // GK
    { x: 25, y: 75 }, { x: 50, y: 78 }, { x: 75, y: 75 }, // DEF
    { x: 50, y: 60 }, { x: 30, y: 50 }, { x: 70, y: 50 }, { x: 10, y: 40 }, { x: 90, y: 40 }, // MID
    { x: 35, y: 15 }, { x: 65, y: 15 }  // FWD
  ],
  '5-3-2': [
    { x: 50, y: 88 },
    { x: 10, y: 65 }, { x: 30, y: 75 }, { x: 50, y: 78 }, { x: 70, y: 75 }, { x: 90, y: 65 }, // 5 ATB
    { x: 50, y: 52 }, { x: 35, y: 42 }, { x: 65, y: 42 }, // MID
    { x: 35, y: 15 }, { x: 65, y: 15 }  // FWD
  ]
};

export const SquadView: React.FC<Props> = ({ team, onToggleStarter, onSellPlayer, onRenewContract, onSwapPlayers }) => {
  const [currentFormation, setCurrentFormation] = useState('4-3-3');
  const [draggedPlayerId, setDraggedPlayerId] = useState<string | null>(null);
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null);

  const starters = team.players.filter(p => p.isStarter);
  const formationCoords = FORMATIONS[currentFormation];
  const bench = team.players.filter(p => !p.isStarter).sort((a,b) => b.rating - a.rating);

  const handleDragStart = (e: React.DragEvent, id: string) => {
    setDraggedPlayerId(id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    if (draggedPlayerId && draggedPlayerId !== targetId) {
      onSwapPlayers(draggedPlayerId, targetId);
    }
    setDraggedPlayerId(null);
  };

  const getAvgRating = (ratings: number[]) => {
      if (!ratings.length) return 0;
      const sum = ratings.reduce((a, b) => a + b, 0);
      return (sum / ratings.length).toFixed(1);
  };

  const renderPlayerToken = (player: Player, coords?: { x: number, y: number }, isBench = false) => {
    const avgRating = getAvgRating(player.matchRatings);
    
    return (
      <div
        key={player.id}
        draggable
        onDragStart={(e) => handleDragStart(e, player.id)}
        onDragOver={handleDragOver}
        onDrop={(e) => handleDrop(e, player.id)}
        onClick={() => setSelectedPlayer(player)}
        className={`absolute flex flex-col items-center cursor-pointer transition-transform hover:scale-105 active:scale-95 group z-10 ${isBench ? 'relative w-full !transform-none' : ''}`}
        style={coords ? { left: `${coords.x}%`, top: `${coords.y}%`, transform: 'translate(-50%, -50%)' } : {}}
      >
        {isBench ? (
            // Bench Card Style
            <div className="flex items-center gap-4 w-full bg-slate-700/40 p-3 rounded-xl border border-slate-600/50 hover:bg-slate-700 hover:border-indigo-400 transition-all shadow-sm">
                 <div className={`w-10 h-10 rounded-full flex items-center justify-center font-black text-sm border-2 shadow-md ${player.form > 7 ? 'border-green-400 text-green-400 bg-green-900/20' : 'border-slate-500 text-slate-300 bg-slate-800'}`}>
                    {player.rating}
                 </div>
                 <div className="flex-1">
                     <div className="font-bold text-base text-white flex items-center gap-2">
                        {player.name}
                        {player.transferStatus === TransferStatus.LISTED && <span className="bg-green-500 text-black text-[9px] px-1.5 py-0.5 rounded font-bold uppercase">Listed</span>}
                        {player.contractYears <= 1 && <span className="bg-red-500 text-white text-[9px] px-1.5 py-0.5 rounded font-bold uppercase">Expiring</span>}
                     </div>
                     <div className="text-xs text-slate-400 font-medium uppercase tracking-wider">{player.position}</div>
                 </div>
                 <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                    <Info size={16} className="text-indigo-400" />
                 </div>
            </div>
        ) : (
            // Pitch Token Style
            <>
                <div className={`w-12 h-12 md:w-14 md:h-14 rounded-full border-[3px] ${player.form > 7 ? 'border-green-400 shadow-[0_0_15px_rgba(74,222,128,0.4)]' : 'border-white shadow-xl'} flex items-center justify-center font-black text-lg text-slate-900 relative overflow-hidden bg-slate-200 transition-colors`}>
                    {/* Simplified Kit Graphic */}
                    <div className="absolute inset-0 flex flex-col">
                        <div className="h-1/2 w-full" style={{ background: team.primaryColor }}></div>
                        <div className="h-1/2 w-full" style={{ background: team.secondaryColor }}></div>
                    </div>
                    <span className="relative z-10 text-white drop-shadow-[0_2px_2px_rgba(0,0,0,0.9)]">{player.squadNumber}</span>
                </div>
                
                {/* Name Plate */}
                <div className="mt-1.5 bg-black/70 backdrop-blur-md px-3 py-0.5 rounded-full text-[10px] md:text-[11px] font-bold text-white text-center min-w-[60px] border border-white/10 shadow-lg relative">
                    {player.name}
                    {player.transferStatus === TransferStatus.LISTED && <div className="absolute -top-1 -right-1 w-2 h-2 bg-green-500 rounded-full border border-black"></div>}
                </div>
                
                {/* Stats / Info Overlay on Hover */}
                <div className="absolute -top-10 opacity-0 group-hover:opacity-100 transition-all transform group-hover:-translate-y-1 bg-slate-900/90 backdrop-blur border border-indigo-500/30 text-white text-[10px] px-3 py-1.5 rounded-lg flex flex-col items-center pointer-events-none whitespace-nowrap z-20 shadow-xl">
                    <span className="font-bold text-indigo-300">{player.position}</span>
                    <span className={Number(avgRating) >= 7.0 ? 'text-green-400 font-bold' : 'text-slate-300'}>Rating: {player.rating}</span>
                </div>
            </>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col lg:flex-row h-full gap-4 relative">
      
      {/* --- LEFT HALF: PITCH (Vertical) --- */}
      <div className="w-full lg:w-1/2 bg-slate-900 rounded-2xl border-4 border-slate-800 shadow-2xl overflow-hidden flex flex-col relative select-none">
        
        {/* Pitch Graphic */}
        <div className="flex-1 relative bg-gradient-to-b from-green-800 to-green-600 m-2 rounded-xl border border-white/10 shadow-inner overflow-hidden">
            {/* Grass Pattern */}
            <div className="absolute inset-0 opacity-20 bg-[linear-gradient(0deg,rgba(0,0,0,0.1)_50%,transparent_50%)] bg-[length:100%_5%]"></div>
            
            {/* Markings */}
            <div className="absolute inset-5 border-2 border-white/40 rounded-sm pointer-events-none opacity-60"></div>
            <div className="absolute top-5 left-1/2 -translate-x-1/2 w-40 h-20 border-b-2 border-x-2 border-white/40 pointer-events-none opacity-60"></div>
            <div className="absolute bottom-5 left-1/2 -translate-x-1/2 w-40 h-20 border-t-2 border-x-2 border-white/40 pointer-events-none opacity-60"></div>
            <div className="absolute top-1/2 left-5 right-5 h-0.5 bg-white/40 pointer-events-none opacity-60"></div>
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-28 h-28 border-2 border-white/40 rounded-full pointer-events-none opacity-60"></div>

            {/* Players on Pitch */}
            {starters.map((player, index) => {
                const coords = formationCoords[index] || { x: 50, y: 50 };
                return renderPlayerToken(player, coords, false);
            })}
        </div>
      </div>

      {/* --- RIGHT HALF: CONTROLS & BENCH --- */}
      <div className="w-full lg:w-1/2 flex flex-col gap-4 h-full min-h-0">
          
          {/* Top Control Panel */}
          <div className="bg-slate-800 p-4 rounded-2xl border border-slate-700 shadow-xl grid grid-cols-2 gap-4 shrink-0">
              
              {/* Formation Selector */}
              <div className="flex flex-col gap-1.5">
                 <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Formation</label>
                 <div className="relative">
                    <select 
                        value={currentFormation}
                        onChange={(e) => setCurrentFormation(e.target.value)}
                        className="w-full appearance-none bg-slate-900 text-white font-bold py-2.5 px-4 rounded-xl border border-slate-600 outline-none hover:border-indigo-500 focus:border-indigo-500 transition-colors cursor-pointer text-sm"
                    >
                        {Object.keys(FORMATIONS).map(f => <option key={f} value={f}>{f}</option>)}
                    </select>
                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={14} />
                 </div>
              </div>

              {/* Team Stats */}
              <div className="flex items-center justify-between bg-slate-900/50 p-2.5 rounded-xl border border-slate-700">
                  <div className="text-center">
                      <div className="text-[9px] text-slate-500 uppercase font-bold mb-0.5">ATT</div>
                      <div className="text-lg font-black text-emerald-400">{team.strengthAttack}</div>
                  </div>
                  <div className="w-px h-6 bg-slate-700"></div>
                  <div className="text-center">
                      <div className="text-[9px] text-slate-500 uppercase font-bold mb-0.5">DEF</div>
                      <div className="text-lg font-black text-blue-400">{team.strengthDefense}</div>
                  </div>
                  <div className="w-px h-6 bg-slate-700"></div>
                  <div className="text-center">
                      <div className="text-[9px] text-slate-500 uppercase font-bold mb-0.5">OVR</div>
                      <div className="text-lg font-black text-white">{Math.round((team.strengthAttack + team.strengthDefense)/2)}</div>
                  </div>
              </div>
          </div>

          {/* Bench List */}
          <div className="flex-1 bg-slate-800 rounded-2xl border border-slate-700 shadow-xl flex flex-col overflow-hidden min-h-0">
              <div className="p-3 border-b border-slate-700 bg-slate-900/80 backdrop-blur flex justify-between items-center shrink-0">
                  <h3 className="text-sm font-bold text-slate-200 uppercase flex items-center gap-2 tracking-wide">
                      <RefreshCcw size={14} className="text-indigo-400" /> Substitutes
                  </h3>
                  <span className="bg-slate-700 text-slate-300 text-xs px-2 py-0.5 rounded font-bold">{bench.length}</span>
              </div>
              <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar">
                  {bench.map(player => renderPlayerToken(player, undefined, true))}
              </div>
          </div>
      </div>

      {/* --- REUSABLE PLAYER DETAIL MODAL --- */}
      {selectedPlayer && (
          <PlayerDetailModal 
            player={selectedPlayer}
            team={team}
            isOwnTeam={true}
            onClose={() => setSelectedPlayer(null)}
            onToggleStarter={onToggleStarter}
            onToggleList={onSellPlayer}
            onRenewContract={onRenewContract}
          />
      )}
    </div>
  );
};