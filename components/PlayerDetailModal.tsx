import React, { useState } from 'react';
import { Player, Team, TransferStatus } from '../types';
import { Briefcase, DollarSign, RefreshCcw, X, AlertTriangle, Activity, Move, Target, Shield, Zap, BarChart3, Lock, Handshake } from 'lucide-react';

interface Props {
  player: Player;
  team: Team;
  isOwnTeam: boolean;
  onClose: () => void;
  // Actions for Own Team
  onToggleStarter?: (id: string) => void;
  onToggleList?: (player: Player) => void;
  onRenewContract?: (player: Player, years: number) => void;
  // Actions for Rival Team
  onStartNegotiation?: (player: Player) => void;
}

export const PlayerDetailModal: React.FC<Props> = ({ 
    player, team, isOwnTeam, onClose, 
    onToggleStarter, onToggleList, onRenewContract, onStartNegotiation 
}) => {
  const [showRenewInput, setShowRenewInput] = useState(false);
  const [renewYears, setRenewYears] = useState(1);

  const handleRenewClick = () => {
      if (player.refusedRenewal) return;
      setShowRenewInput(true);
  };

  const confirmRenew = () => {
      if (onRenewContract) {
          onRenewContract(player, renewYears);
          setShowRenewInput(false);
      }
  };

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200" onClick={onClose}>
        <div className="bg-slate-900 border border-slate-700 w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] scale-100 animate-in zoom-in-95 duration-200" onClick={e => e.stopPropagation()}>
            
            {/* Header Card */}
            <div className="relative shrink-0 h-32 bg-gradient-to-br from-indigo-900 via-slate-900 to-black p-8 flex items-end border-b border-white/5">
                <div className="absolute top-0 right-0 p-8 opacity-10">
                    <span className="text-9xl font-black text-white">{player.squadNumber}</span>
                </div>
                <div className="relative z-10 flex items-end gap-4">
                    <div className={`w-20 h-20 rounded-full border-4 border-slate-800 shadow-2xl flex items-center justify-center bg-slate-200 text-slate-900 font-black text-3xl`}>
                        {player.rating}
                    </div>
                    <div className="mb-1">
                        <h2 className="text-3xl font-black text-white leading-none tracking-tight">{player.name}</h2>
                        <div className="text-indigo-400 font-bold mt-1 flex items-center gap-2 text-sm uppercase tracking-wide">
                            {player.position} • {team.shortName}
                        </div>
                    </div>
                </div>
                <button onClick={onClose} className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors">
                    <X size={24} />
                </button>
            </div>

            {/* Scrollable Body */}
            <div className="p-6 md:p-8 space-y-6 md:space-y-8 overflow-y-auto custom-scrollbar">
                {/* Key Metrics Row */}
                <div className="grid grid-cols-3 gap-3 md:gap-4">
                    <div className="bg-slate-800 p-3 rounded-2xl border border-slate-700 flex flex-col items-center justify-center">
                        <span className="text-slate-500 text-[10px] uppercase font-bold">Contract</span>
                        <span className={`text-xl md:text-2xl font-black ${player.contractYears <= 1 ? 'text-red-400' : 'text-white'}`}>
                            {player.contractYears}y
                        </span>
                    </div>
                    <div className="bg-slate-800 p-3 rounded-2xl border border-slate-700 flex flex-col items-center justify-center">
                        <span className="text-slate-500 text-[10px] uppercase font-bold">Value</span>
                        <span className="text-lg md:text-xl font-bold text-emerald-400">€{player.marketValue}M</span>
                    </div>
                        <div className="bg-slate-800 p-3 rounded-2xl border border-slate-700 flex flex-col items-center justify-center">
                        <span className="text-slate-500 text-[10px] uppercase font-bold">Status</span>
                        <span className="text-lg md:text-xl font-bold text-slate-300">
                            {player.transferStatus === TransferStatus.LISTED ? 'Listed' : 'Active'}
                        </span>
                    </div>
                </div>

                {player.refusedRenewal && isOwnTeam && (
                    <div className="bg-red-900/20 border border-red-500/30 p-3 rounded-xl flex items-center gap-3 text-red-300 text-sm">
                        <AlertTriangle size={20} />
                        <span>Player refuses to negotiate renewal.</span>
                    </div>
                )}

                {/* Stats Grid */}
                <div className="space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
                            <Activity size={14} /> Attributes
                        </h3>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-x-8 gap-y-4">
                        <StatBar label="Pace" value={player.stats.pac} icon={<Move size={12} />} color="bg-blue-500" />
                        <StatBar label="Dribbling" value={player.stats.dri} icon={<Activity size={12} />} color="bg-orange-500" />
                        <StatBar label="Shooting" value={player.stats.sho} icon={<Target size={12} />} color="bg-green-500" />
                        <StatBar label="Defending" value={player.stats.def} icon={<Shield size={12} />} color="bg-indigo-500" />
                        <StatBar label="Passing" value={player.stats.pas} icon={<Zap size={12} />} color="bg-yellow-500" />
                        <StatBar label="Physical" value={player.stats.phy} icon={<BarChart3 size={12} />} color="bg-red-500" />
                    </div>
                </div>

                {/* Renewal Overlay Input */}
                {showRenewInput && (
                    <div className="bg-slate-800 p-4 rounded-xl border border-indigo-500/50 animate-in fade-in slide-in-from-bottom-2">
                        <div className="flex justify-between items-center mb-3">
                            <h4 className="text-white font-bold flex items-center gap-2"><Briefcase size={16} className="text-indigo-400"/> Contract Extension</h4>
                            <button onClick={() => setShowRenewInput(false)}><X size={16} className="text-slate-500 hover:text-white"/></button>
                        </div>
                        <div className="space-y-4">
                            <div className="flex items-center gap-4">
                                <input 
                                    type="range" min={1} max={5 - player.contractYears} 
                                    value={renewYears}
                                    onChange={(e) => setRenewYears(Number(e.target.value))}
                                    className="flex-1 accent-indigo-500 h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer"
                                />
                                <span className="text-white font-bold w-12 text-right">+{renewYears} yrs</span>
                            </div>
                            <div className="flex justify-between text-xs">
                                <span className="text-slate-400">Bonus Cost: <span className="text-red-400 font-bold">-€{renewYears * 2}M</span></span>
                                <button onClick={confirmRenew} className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-1 rounded-lg font-bold text-xs">Sign</button>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Actions Footer - Fixed at bottom */}
            <div className="p-6 border-t border-slate-800 bg-slate-900/90 backdrop-blur shrink-0">
                <div className="flex gap-3">
                    {isOwnTeam ? (
                        <>
                            {onToggleStarter && (
                                <button onClick={() => { onToggleStarter(player.id); onClose(); }} className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white py-3 rounded-xl font-bold text-sm transition-colors shadow-lg shadow-indigo-900/20">
                                    {player.isStarter ? 'To Bench' : 'To Start'}
                                </button>
                            )}
                            
                            {onRenewContract && !showRenewInput && (
                                <button 
                                    onClick={handleRenewClick} 
                                    disabled={!!player.refusedRenewal || player.contractYears >= 5}
                                    className={`flex-1 border py-3 rounded-xl font-bold text-sm transition-colors flex items-center justify-center gap-2 ${
                                        !!player.refusedRenewal || player.contractYears >= 5
                                        ? 'bg-slate-800 text-slate-600 border-slate-700 cursor-not-allowed'
                                        : 'bg-slate-800 hover:bg-blue-900/30 text-blue-400 border-slate-700 hover:border-blue-700'
                                    }`}
                                >
                                    <RefreshCcw size={16} /> {player.contractYears >= 5 ? 'Maxed' : 'Renew'}
                                </button>
                            )}

                            {onToggleList && (
                                <button 
                                    onClick={() => { onToggleList(player); onClose(); }} 
                                    className={`flex-1 border py-3 rounded-xl font-bold text-sm transition-colors flex items-center justify-center gap-2 ${
                                        player.transferStatus === TransferStatus.LISTED 
                                        ? 'bg-red-900/20 text-red-400 border-red-900/50 hover:bg-red-900/40' 
                                        : 'bg-emerald-900/20 text-emerald-400 border-emerald-900/50 hover:bg-emerald-900/40'
                                    }`}
                                >
                                    <DollarSign size={16} />
                                    {player.transferStatus === TransferStatus.LISTED ? 'Unlist' : 'List'}
                                </button>
                            )}
                        </>
                    ) : (
                        // Rival Player Actions
                        <>
                            <div className="flex-1 flex items-center justify-center text-slate-500 text-xs italic">
                                {player.transferStatus === TransferStatus.UNTOUCHABLE ? <span className="flex items-center gap-1"><Lock size={12}/> Not for sale</span> : 'Available for transfer'}
                            </div>
                            {onStartNegotiation && (
                                <button 
                                    onClick={() => onStartNegotiation(player)} 
                                    className="flex-[2] bg-emerald-600 hover:bg-emerald-500 text-white py-3 rounded-xl font-bold text-sm transition-colors shadow-lg shadow-emerald-900/20 flex items-center justify-center gap-2"
                                >
                                    <Handshake size={18} /> Buy Player
                                </button>
                            )}
                        </>
                    )}
                </div>
            </div>
        </div>
    </div>
  );
};

const StatBar = ({ label, value, icon, color }: { label: string, value: number, icon: any, color: string }) => (
    <div className="flex items-center gap-3">
        <div className="w-20 text-xs font-bold text-slate-400 flex items-center gap-1.5 uppercase">
            {label}
        </div>
        <div className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden shadow-inner">
            <div className={`h-full ${color} transition-all duration-1000 ease-out`} style={{ width: `${value}%` }}></div>
        </div>
        <div className={`w-6 text-right text-xs font-black ${value > 80 ? 'text-green-400' : 'text-white'}`}>
            {value}
        </div>
    </div>
);