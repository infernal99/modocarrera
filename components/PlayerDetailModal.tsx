import React, { useState } from 'react';
import { Player, Team, TransferStatus } from '../types';
import { Briefcase, DollarSign, RefreshCcw, X, AlertTriangle, Activity, Move, Target, Shield, Zap, BarChart3, Lock, Handshake } from 'lucide-react';
import { Modal, ModalCloseButton, Button, Badge, PlayerAvatar, StatBar } from './ui';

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
    <Modal onClose={onClose} maxWidth="max-w-lg" className="max-h-[90vh]">
            {/* Header Card */}
            <div className="relative shrink-0 h-32 bg-gradient-to-br from-brand-dark via-slate-900 to-black p-8 flex items-end border-b border-white/5">
                <div className="absolute top-0 right-0 p-8 opacity-10">
                    <span className="text-9xl font-black text-white">{player.squadNumber}</span>
                </div>
                <div className="relative z-10 flex items-end gap-4">
                    <PlayerAvatar rating={player.rating} size="xl" />
                    <div className="mb-1">
                        <h2 className="text-3xl font-black text-white leading-none tracking-tight">{player.name}</h2>
                        <div className="text-brand-light font-bold mt-1 flex items-center gap-2 text-sm uppercase tracking-wide">
                            {player.position} • {team.shortName}
                        </div>
                    </div>
                </div>
                <ModalCloseButton onClose={onClose} className="absolute top-4 right-4" />
            </div>

            {/* Scrollable Body */}
            <div className="p-6 md:p-8 space-y-6 md:space-y-8 overflow-y-auto custom-scrollbar">
                {/* Key Metrics Row */}
                <div className="grid grid-cols-3 gap-3 md:gap-4">
                    <div className="bg-white/[0.03] p-3 rounded-2xl border border-white/10 flex flex-col items-center justify-center">
                        <span className="text-slate-500 text-[10px] uppercase font-bold">Contract</span>
                        <span className={`text-xl md:text-2xl font-black ${player.contractYears <= 1 ? 'text-red-400' : 'text-white'}`}>
                            {player.contractYears}y
                        </span>
                    </div>
                    <div className="bg-white/[0.03] p-3 rounded-2xl border border-white/10 flex flex-col items-center justify-center">
                        <span className="text-slate-500 text-[10px] uppercase font-bold">Value</span>
                        <span className="text-lg md:text-xl font-bold text-emerald-400">€{player.marketValue}M</span>
                    </div>
                        <div className="bg-white/[0.03] p-3 rounded-2xl border border-white/10 flex flex-col items-center justify-center">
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
                    <div className="flex items-center justify-between border-b border-white/10 pb-2">
                            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
                            <Activity size={14} /> Attributes
                        </h3>
                    </div>

                    <div className="grid grid-cols-2 gap-x-8 gap-y-4">
                        <StatBar label="Pace" value={player.stats.pac} icon={<Move size={12} />} color="bg-blue-500" />
                        <StatBar label="Dribbling" value={player.stats.dri} icon={<Activity size={12} />} color="bg-orange-500" />
                        <StatBar label="Shooting" value={player.stats.sho} icon={<Target size={12} />} color="bg-emerald-500" />
                        <StatBar label="Defending" value={player.stats.def} icon={<Shield size={12} />} color="bg-brand" />
                        <StatBar label="Passing" value={player.stats.pas} icon={<Zap size={12} />} color="bg-gold" />
                        <StatBar label="Physical" value={player.stats.phy} icon={<BarChart3 size={12} />} color="bg-red-500" />
                    </div>
                </div>

                {/* Renewal Overlay Input */}
                {showRenewInput && (
                    <div className="bg-white/[0.03] p-4 rounded-xl border border-brand/50 animate-in fade-in slide-in-from-bottom-2">
                        <div className="flex justify-between items-center mb-3">
                            <h4 className="text-white font-bold flex items-center gap-2"><Briefcase size={16} className="text-brand-light"/> Contract Extension</h4>
                            <button onClick={() => setShowRenewInput(false)}><X size={16} className="text-slate-500 hover:text-white"/></button>
                        </div>
                        <div className="space-y-4">
                            <div className="flex items-center gap-4">
                                <input
                                    type="range" min={1} max={5 - player.contractYears}
                                    value={renewYears}
                                    onChange={(e) => setRenewYears(Number(e.target.value))}
                                    className="flex-1 accent-brand h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer"
                                />
                                <span className="text-white font-bold w-12 text-right">+{renewYears} yrs</span>
                            </div>
                            <div className="flex justify-between text-xs">
                                <span className="text-slate-400">Bonus Cost: <span className="text-red-400 font-bold">-€{renewYears * 2}M</span></span>
                                <Button variant="primary" size="sm" onClick={confirmRenew}>Sign</Button>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Actions Footer - Fixed at bottom */}
            <div className="p-6 border-t border-white/10 bg-black/20 backdrop-blur shrink-0">
                <div className="flex gap-3">
                    {isOwnTeam ? (
                        <>
                            {onToggleStarter && (
                                <Button variant="primary" fullWidth onClick={() => { onToggleStarter(player.id); onClose(); }}>
                                    {player.isStarter ? 'To Bench' : 'To Start'}
                                </Button>
                            )}

                            {onRenewContract && !showRenewInput && (
                                <Button
                                    variant="secondary"
                                    fullWidth
                                    onClick={handleRenewClick}
                                    disabled={!!player.refusedRenewal || player.contractYears >= 5}
                                    className={!player.refusedRenewal && player.contractYears < 5 ? 'text-blue-400 hover:border-blue-700' : ''}
                                >
                                    <RefreshCcw size={16} /> {player.contractYears >= 5 ? 'Maxed' : 'Renew'}
                                </Button>
                            )}

                            {onToggleList && (
                                <Button
                                    variant="secondary"
                                    fullWidth
                                    onClick={() => { onToggleList(player); onClose(); }}
                                    className={player.transferStatus === TransferStatus.LISTED
                                        ? 'bg-red-900/20 text-red-400 border-red-900/50 hover:bg-red-900/40'
                                        : 'bg-emerald-900/20 text-emerald-400 border-emerald-900/50 hover:bg-emerald-900/40'}
                                >
                                    <DollarSign size={16} />
                                    {player.transferStatus === TransferStatus.LISTED ? 'Unlist' : 'List'}
                                </Button>
                            )}
                        </>
                    ) : (
                        // Rival Player Actions
                        <>
                            <div className="flex-1 flex items-center justify-center text-slate-500 text-xs italic">
                                {player.transferStatus === TransferStatus.UNTOUCHABLE ? <Badge variant="warning"><Lock size={10}/> Not for sale</Badge> : 'Available for transfer'}
                            </div>
                            {onStartNegotiation && (
                                <Button variant="success" size="lg" className="flex-[2]" onClick={() => onStartNegotiation(player)}>
                                    <Handshake size={18} /> Buy Player
                                </Button>
                            )}
                        </>
                    )}
                </div>
            </div>
    </Modal>
  );
};
