import React from 'react';
import { ManagerStats, Team } from '../types';
import { Trophy, Briefcase, TrendingUp, TrendingDown, Award, History, Percent } from 'lucide-react';
import { Modal, ModalCloseButton, Card, TeamCrest } from './ui';

interface Props {
  stats: ManagerStats;
  currentTeam: Team;
  onClose: () => void;
}

export const ManagerProfileModal: React.FC<Props> = ({ stats, currentTeam, onClose }) => {
  const winRate = stats.matches > 0 ? ((stats.won / stats.matches) * 100).toFixed(1) : '0.0';

  return (
    <Modal onClose={onClose} maxWidth="max-w-4xl" className="max-h-[90vh]">

        {/* Header */}
        <div className="relative h-40 bg-gradient-to-r from-brand-dark to-slate-900 p-8 flex items-end shrink-0">
           <div className="absolute top-0 right-0 p-8 opacity-10">
              <TeamCrest name={currentTeam.name} shortName={currentTeam.shortName} primaryColor={currentTeam.primaryColor} secondaryColor={currentTeam.secondaryColor} size="xl" />
           </div>
           <ModalCloseButton onClose={onClose} className="absolute top-4 right-4 bg-black/20 hover:bg-black/40 p-2 rounded-full" />

           <div className="relative z-10 flex items-end gap-6">
              <TeamCrest name={currentTeam.name} shortName={currentTeam.shortName} primaryColor={currentTeam.primaryColor} secondaryColor={currentTeam.secondaryColor} size="xl" className="border-4 border-white/20 shadow-xl" />
              <div className="mb-2">
                  <h2 className="text-3xl font-black text-white">{stats.name}</h2>
                  <div className="flex items-center gap-2 text-brand-light font-semibold">
                      <Briefcase size={16} /> Manager of {currentTeam.name}
                  </div>
              </div>
           </div>
        </div>

        <div className="p-8 overflow-y-auto custom-scrollbar">

            {/* Main Stats Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                <Card padding="sm" className="text-center">
                    <div className="text-slate-400 text-xs uppercase font-bold mb-1">Matches</div>
                    <div className="text-3xl font-black text-white">{stats.matches}</div>
                </Card>
                <Card padding="sm" className="text-center">
                    <div className="text-slate-400 text-xs uppercase font-bold mb-1">Wins</div>
                    <div className="text-3xl font-black text-emerald-400">{stats.won}</div>
                </Card>
                <Card padding="sm" className="text-center">
                    <div className="text-slate-400 text-xs uppercase font-bold mb-1">Win Rate</div>
                    <div className="text-3xl font-black text-brand-light flex items-center justify-center gap-1">
                        {winRate}<Percent size={14} className="mt-1"/>
                    </div>
                </Card>
                <Card padding="sm" className="text-center">
                    <div className="text-slate-400 text-xs uppercase font-bold mb-1">Trophies</div>
                    <div className="text-3xl font-black text-gold flex items-center justify-center gap-2">
                        <Trophy size={24} /> {stats.trophies.length}
                    </div>
                </Card>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Left Column: Detailed Stats & History */}
                <div className="space-y-6">
                    <div>
                        <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2"><History size={18} className="text-blue-400"/> Career Summary</h3>
                        <Card padding="none" className="overflow-hidden">
                            <div className="grid grid-cols-3 divide-x divide-white/10 border-b border-white/10">
                                <div className="p-4 text-center">
                                    <div className="text-xs text-slate-500">Draws</div>
                                    <div className="text-xl font-bold text-slate-300">{stats.drawn}</div>
                                </div>
                                <div className="p-4 text-center">
                                    <div className="text-xs text-slate-500">Losses</div>
                                    <div className="text-xl font-bold text-red-400">{stats.lost}</div>
                                </div>
                                <div className="p-4 text-center">
                                    <div className="text-xs text-slate-500">GD</div>
                                    <div className="text-xl font-bold text-white">{stats.goalsFor - stats.goalsAgainst}</div>
                                </div>
                            </div>
                            <div className="p-4">
                                <div className="text-xs text-slate-500 uppercase font-bold mb-2">Clubs Managed</div>
                                <div className="flex flex-wrap gap-2">
                                    {stats.clubsManaged.map((club, idx) => (
                                        <span key={idx} className="px-3 py-1 bg-white/5 rounded-full text-xs font-semibold text-white border border-white/10">
                                            {club}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </Card>
                    </div>

                    <div>
                         <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2"><Award size={18} className="text-gold"/> Trophy Cabinet</h3>
                         <Card className="min-h-[100px]">
                            {stats.trophies.length === 0 ? (
                                <div className="text-center text-slate-500 italic py-4">No silverware yet. Keep pushing!</div>
                            ) : (
                                <div className="space-y-3">
                                    {stats.trophies.map((t, i) => (
                                        <div key={i} className="flex items-center gap-3 bg-black/20 p-3 rounded-lg border border-gold/20">
                                            <Trophy size={20} className="text-gold" />
                                            <div>
                                                <div className="font-bold text-white text-sm">{t.name}</div>
                                                <div className="text-xs text-slate-400">{t.team} • Year {t.year}</div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                         </Card>
                    </div>
                </div>

                {/* Right Column: Financial Records */}
                <div className="space-y-6">
                    <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2"><TrendingUp size={18} className="text-emerald-400"/> Financial Records</h3>

                    {/* Biggest Signing */}
                    <Card padding="none" className="relative overflow-hidden group">
                        <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                            <TrendingDown size={80} className="text-red-500"/>
                        </div>
                        <div className="p-5">
                            <div className="text-xs font-bold text-red-400 uppercase mb-2 flex items-center gap-1">
                                <TrendingDown size={14}/> Record Signing
                            </div>
                            {stats.biggestSigning ? (
                                <div>
                                    <div className="text-2xl font-black text-white">{stats.biggestSigning.name}</div>
                                    <div className="text-3xl font-mono text-white mb-1">€{stats.biggestSigning.amount}M</div>
                                    <div className="text-xs text-slate-500">Year {stats.biggestSigning.year}</div>
                                </div>
                            ) : (
                                <div className="text-slate-500 italic">No signings yet</div>
                            )}
                        </div>
                    </Card>

                    {/* Biggest Sale */}
                    <Card padding="none" className="relative overflow-hidden group">
                        <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                            <TrendingUp size={80} className="text-emerald-500"/>
                        </div>
                        <div className="p-5">
                            <div className="text-xs font-bold text-emerald-400 uppercase mb-2 flex items-center gap-1">
                                <TrendingUp size={14}/> Record Sale
                            </div>
                            {stats.biggestSale ? (
                                <div>
                                    <div className="text-2xl font-black text-white">{stats.biggestSale.name}</div>
                                    <div className="text-3xl font-mono text-white mb-1">€{stats.biggestSale.amount}M</div>
                                    <div className="text-xs text-slate-500">Year {stats.biggestSale.year}</div>
                                </div>
                            ) : (
                                <div className="text-slate-500 italic">No sales yet</div>
                            )}
                        </div>
                    </Card>

                </div>
            </div>

        </div>
    </Modal>
  );
};
