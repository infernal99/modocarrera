import React, { useState } from 'react';
import { Team, Player, Position, TransferStatus, IncomingOffer, TransferRecord } from '../types';
import { ShoppingCart, Search, DollarSign, Filter, Handshake, Briefcase, ChevronRight, Check, X, Ban, Heart, HeartOff, User, ArrowRightLeft, History } from 'lucide-react';

interface Props {
  userTeam: Team;
  allTeams: Team[];
  freeAgents: Player[];
  incomingOffers: IncomingOffer[];
  shortlist: string[];
  transferHistory: TransferRecord[];
  onNegotiateBuy: (playerId: string, offerAmount: number) => { status: 'ACCEPTED' | 'REJECTED' | 'COUNTER', counterAmount?: number, message: string };
  onNegotiateSell: (offerId: string, action: 'ACCEPT' | 'REJECT' | 'COUNTER', counterAmount?: number) => { success: boolean, message: string };
  onToggleShortlist: (playerId: string) => void;
}

type MarketTab = 'MARKET' | 'MY_LISTINGS' | 'SEARCH' | 'SHORTLIST' | 'FREE_AGENTS' | 'OFFERS' | 'HISTORY';

export const TransferMarket: React.FC<Props> = ({ userTeam, allTeams, freeAgents, incomingOffers, shortlist, transferHistory, onNegotiateBuy, onNegotiateSell, onToggleShortlist }) => {
  const [activeTab, setActiveTab] = useState<MarketTab>('MARKET');
  const [positionFilter, setPositionFilter] = useState<Position | 'ALL'>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  
  const [buyTarget, setBuyTarget] = useState<Player | null>(null);
  const [buyOffer, setBuyOffer] = useState<number>(0);
  const [buyStatus, setBuyStatus] = useState<'INITIAL' | 'COUNTERED' | 'REJECTED'>('INITIAL');
  const [aiCounterOffer, setAiCounterOffer] = useState<number | null>(null);
  const [aiMessage, setAiMessage] = useState<string>('');

  const [sellOfferTarget, setSellOfferTarget] = useState<IncomingOffer | null>(null);
  const [sellCounterAmount, setSellCounterAmount] = useState<number>(0);

  const filterPlayers = (players: Player[]) => {
      return players.filter(p => {
        const matchesPos = positionFilter === 'ALL' || p.position === positionFilter;
        const matchesName = p.name.toLowerCase().includes(searchTerm.toLowerCase());
        return matchesPos && matchesName;
      });
  };

  const getTeamName = (teamId: string) => {
      if (teamId === 'free_agent') return 'Free Agent';
      return allTeams.find(t => t.id === teamId)?.name || 'Unknown';
  }

  const marketPlayers = allTeams.filter(t => t.id !== userTeam.id).flatMap(t => t.players).filter(p => p.transferStatus === TransferStatus.LISTED);
  const myListedPlayers = userTeam.players.filter(p => p.transferStatus === TransferStatus.LISTED);
  const allSearchPlayers = allTeams.filter(t => t.id !== userTeam.id).flatMap(t => t.players);
  const shortlistPlayers = allTeams.flatMap(t => t.players).concat(freeAgents).filter(p => shortlist.includes(p.id));

  let displayPlayers: Player[] = [];
  if (activeTab === 'MARKET') displayPlayers = filterPlayers(marketPlayers).sort((a, b) => b.rating - a.rating);
  else if (activeTab === 'MY_LISTINGS') displayPlayers = filterPlayers(myListedPlayers);
  else if (activeTab === 'SEARCH') displayPlayers = filterPlayers(allSearchPlayers).sort((a, b) => b.rating - a.rating);
  else if (activeTab === 'SHORTLIST') displayPlayers = filterPlayers(shortlistPlayers);
  else if (activeTab === 'FREE_AGENTS') displayPlayers = filterPlayers(freeAgents).sort((a, b) => b.rating - a.rating);

  const openBuyModal = (player: Player) => {
      setBuyTarget(player);
      setBuyOffer(player.marketValue);
      setBuyStatus('INITIAL');
      setAiCounterOffer(null);
      setAiMessage('');
  };

  const submitBuyOffer = () => {
      if (!buyTarget) return;
      const result = onNegotiateBuy(buyTarget.id, buyOffer);
      setAiMessage(result.message);
      if (result.status === 'ACCEPTED') {
          alert(result.message); 
          setBuyTarget(null); 
      } else if (result.status === 'REJECTED') {
          setBuyStatus('REJECTED');
      } else if (result.status === 'COUNTER') {
          setBuyStatus('COUNTERED');
          setAiCounterOffer(result.counterAmount || 0);
          setBuyOffer(result.counterAmount || 0);
      }
  };

  const openSellCounterModal = (offer: IncomingOffer) => {
      setSellOfferTarget(offer);
      setSellCounterAmount(Math.floor(offer.amount * 1.2)); 
  };

  const submitSellAction = (action: 'ACCEPT' | 'REJECT' | 'COUNTER', specificOffer?: IncomingOffer) => {
      const target = specificOffer || sellOfferTarget;
      if (!target) return;
      const result = onNegotiateSell(target.id, action, action === 'COUNTER' ? sellCounterAmount : undefined);
      if (result.success) {
          alert(result.message);
          setSellOfferTarget(null);
      } else {
          alert(result.message);
          setSellOfferTarget(null);
      }
  };

  return (
    <div className="h-full flex flex-col gap-4 relative">
      {buyTarget && (
          <div className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
              <div className="bg-slate-900 border border-slate-700 w-full max-w-md rounded-2xl shadow-2xl p-6">
                  {/* ... Buy Modal Content same as before ... */}
                   <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-xl font-bold text-white mb-1">Negotiate Purchase</h3>
                        <div className="text-slate-400 text-sm">{buyTarget.name} • {buyTarget.rating} OVR</div>
                      </div>
                      <div className="bg-slate-800 px-3 py-1 rounded text-emerald-400 font-mono font-bold">€{buyTarget.marketValue}M Val</div>
                  </div>
                  
                  {aiMessage && (
                      <div className={`p-4 rounded-xl mb-6 border ${buyStatus === 'REJECTED' ? 'bg-red-900/20 border-red-900 text-red-300' : 'bg-indigo-900/20 border-indigo-900 text-indigo-300'}`}>
                          <div className="text-xs uppercase font-bold mb-1 opacity-70">{getTeamName(buyTarget.teamId)} Rep:</div>
                          <div className="italic">"{aiMessage}"</div>
                      </div>
                  )}

                  {buyStatus !== 'REJECTED' && (
                      <div className="space-y-4 mb-8">
                          <div className="flex justify-between text-sm font-bold text-white">
                              <span>Your Offer</span>
                              <span>€{buyOffer}M</span>
                          </div>
                          <input 
                            type="range" 
                            min={1} 
                            max={Math.floor(userTeam.budget)} 
                            value={buyOffer}
                            onChange={(e) => setBuyOffer(Number(e.target.value))}
                            className="w-full accent-indigo-500 h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer"
                          />
                          <div className="flex justify-between text-xs text-slate-500">
                             <span>Budget: €{userTeam.budget}M</span>
                          </div>
                      </div>
                  )}

                  <div className="flex gap-3">
                      <button onClick={() => setBuyTarget(null)} className="flex-1 bg-slate-800 text-slate-300 py-3 rounded-xl font-bold hover:bg-slate-700 transition-colors">
                          {buyStatus === 'REJECTED' ? 'Walk Away' : 'Cancel'}
                      </button>
                      
                      {buyStatus !== 'REJECTED' && (
                          <button onClick={submitBuyOffer} className="flex-1 bg-emerald-600 text-white py-3 rounded-xl font-bold hover:bg-emerald-500 transition-colors flex items-center justify-center gap-2">
                            {buyStatus === 'COUNTERED' ? 'Accept / Re-Offer' : 'Submit Offer'}
                          </button>
                      )}
                  </div>
              </div>
          </div>
      )}

      {sellOfferTarget && (
          <div className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
               <div className="bg-slate-900 border border-slate-700 w-full max-w-md rounded-2xl shadow-2xl p-6">
                  {/* ... Sell Modal Content same as before ... */}
                   <h3 className="text-xl font-bold text-white mb-4">Counter Offer</h3>
                  <div className="bg-slate-800 p-4 rounded-xl mb-6 space-y-2">
                       <div className="flex justify-between">
                           <span className="text-slate-400 text-sm">Original Offer</span>
                           <span className="text-emerald-400 font-bold">€{sellOfferTarget.amount}M</span>
                       </div>
                       <div className="flex justify-between">
                           <span className="text-slate-400 text-sm">Buying Team</span>
                           <span className="text-white font-bold">{getTeamName(sellOfferTarget.fromTeamId)}</span>
                       </div>
                  </div>

                  <div className="space-y-4 mb-8">
                      <div className="flex justify-between text-sm font-bold text-white">
                          <span>Counter Amount</span>
                          <span>€{sellCounterAmount}M</span>
                      </div>
                      <input 
                        type="range" 
                        min={sellOfferTarget.amount} 
                        max={sellOfferTarget.amount * 3} 
                        value={sellCounterAmount}
                        onChange={(e) => setSellCounterAmount(Number(e.target.value))}
                        className="w-full accent-yellow-500 h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer"
                      />
                  </div>

                  <div className="flex gap-3">
                      <button onClick={() => setSellOfferTarget(null)} className="flex-1 bg-slate-800 text-slate-300 py-3 rounded-xl font-bold hover:bg-slate-700">Cancel</button>
                      <button onClick={() => submitSellAction('COUNTER')} className="flex-1 bg-yellow-600 text-white py-3 rounded-xl font-bold hover:bg-yellow-500 flex items-center justify-center gap-2">
                          <ArrowRightLeft size={16} /> Send Counter
                      </button>
                  </div>
               </div>
          </div>
      )}

      <div className="bg-slate-800 p-4 rounded-xl border border-slate-700 shadow-lg shrink-0">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4 mb-4">
          <div>
            <h2 className="text-2xl font-bold text-white flex items-center gap-2">
              <Briefcase className="text-emerald-400" /> Transfer Hub
            </h2>
            <p className="text-slate-400 text-sm">Manage incomings and outgoings</p>
          </div>
          <div className="bg-slate-900 px-4 py-2 rounded-lg border border-slate-700 flex flex-col items-end">
             <div className="text-[10px] text-slate-400 uppercase">Transfer Budget</div>
             <div className="text-xl font-bold text-green-400">€{userTeam.budget}M</div>
          </div>
        </div>

        <div className="flex gap-1 bg-slate-900/50 p-1 rounded-lg overflow-x-auto custom-scrollbar">
            {[
                { id: 'MARKET', label: 'Market', icon: ShoppingCart },
                { id: 'MY_LISTINGS', label: 'My Listings', icon: User },
                { id: 'SEARCH', label: 'Search', icon: Search },
                { id: 'SHORTLIST', label: 'Shortlist', icon: Heart },
                { id: 'FREE_AGENTS', label: 'Free Agents', icon: Check },
                { id: 'OFFERS', label: `Offers (${incomingOffers.length})`, icon: Handshake },
                { id: 'HISTORY', label: 'History', icon: History },
            ].map(tab => (
                <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as MarketTab)}
                    className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-md text-sm font-bold transition-all whitespace-nowrap ${activeTab === tab.id ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white hover:bg-slate-700'}`}
                >
                    <tab.icon size={14} /> {tab.label}
                </button>
            ))}
        </div>
      </div>

      {activeTab !== 'OFFERS' && activeTab !== 'HISTORY' && (
             <div className="flex flex-col md:flex-row gap-4 shrink-0 animate-in fade-in">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-500" size={16} />
                    <input 
                    type="text" 
                    placeholder="Search player name..." 
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg py-2 pl-9 pr-4 text-white focus:outline-none focus:border-indigo-500 transition-colors text-sm"
                    />
                </div>
                <div className="flex gap-2 overflow-x-auto pb-1 md:pb-0">
                    {['ALL', Position.GK, Position.DEF, Position.MID, Position.FWD].map((pos) => (
                    <button
                        key={pos}
                        onClick={() => setPositionFilter(pos as any)}
                        className={`px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                        positionFilter === pos 
                            ? 'bg-slate-600 text-white' 
                            : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                        }`}
                    >
                        {pos}
                    </button>
                    ))}
                </div>
            </div>
        )}

      <div className="flex-1 bg-slate-900 rounded-lg border border-slate-700 overflow-hidden flex flex-col min-h-0">
          
          {activeTab === 'OFFERS' && (
              <div className="p-4 space-y-3 overflow-y-auto custom-scrollbar flex-1">
                  {incomingOffers.length === 0 && (
                      <div className="flex flex-col items-center justify-center h-full text-slate-500">
                          <Ban size={48} className="mb-4 opacity-50" />
                          <p>No offers received yet.</p>
                      </div>
                  )}
                  {incomingOffers.map(offer => {
                      const player = userTeam.players.find(p => p.id === offer.playerId);
                      if (!player) return null;
                      const fromTeam = allTeams.find(t => t.id === offer.fromTeamId);
                      return (
                          <div key={offer.id} className="bg-slate-800 p-4 rounded-xl border border-slate-600 flex flex-col md:flex-row items-center justify-between gap-4">
                              <div className="flex items-center gap-4">
                                  <div className="bg-indigo-900/50 p-3 rounded-full text-indigo-400 font-bold text-xl">{player.rating}</div>
                                  <div>
                                      <div className="font-bold text-white text-lg">{player.name}</div>
                                      <div className="text-slate-400 text-sm">Offer from <span className="text-white font-bold">{fromTeam?.name}</span></div>
                                  </div>
                              </div>
                              <div className="flex items-center gap-4">
                                  <div className="text-center mr-4">
                                      <div className="text-xs text-slate-500 uppercase">Offer</div>
                                      <div className="text-2xl font-bold text-emerald-400 font-mono">€{offer.amount}M</div>
                                  </div>
                                  <div className="flex gap-2">
                                      <button onClick={() => submitSellAction('REJECT', offer)} className="p-2 bg-red-900/30 text-red-400 rounded-lg hover:bg-red-900/50 border border-red-900/50" title="Reject"><X size={18} /></button>
                                      <button onClick={() => openSellCounterModal(offer)} className="px-3 py-2 bg-yellow-900/30 text-yellow-400 rounded-lg hover:bg-yellow-900/50 border border-yellow-900/50 font-bold text-sm" title="Counter">Counter</button>
                                      <button onClick={() => submitSellAction('ACCEPT', offer)} className="px-3 py-2 bg-green-900/30 text-green-400 rounded-lg hover:bg-green-900/50 border border-green-900/50 font-bold text-sm flex items-center gap-1"><Check size={18} /> Accept</button>
                                  </div>
                              </div>
                          </div>
                      );
                  })}
              </div>
          )}

          {activeTab === 'HISTORY' && (
             <div className="flex-1 overflow-y-auto custom-scrollbar">
                 <table className="w-full text-left text-sm text-slate-300">
                     <thead className="text-xs uppercase bg-slate-800 text-slate-400 border-b border-slate-700 sticky top-0">
                         <tr>
                             <th className="px-4 py-3">Week</th>
                             <th className="px-4 py-3">Player</th>
                             <th className="px-4 py-3">From</th>
                             <th className="px-4 py-3">To</th>
                             <th className="px-4 py-3 text-right">Fee</th>
                         </tr>
                     </thead>
                     <tbody className="divide-y divide-slate-800">
                         {transferHistory.length === 0 && <tr><td colSpan={5} className="p-8 text-center text-slate-500">No transfers recorded yet.</td></tr>}
                         {transferHistory.map(rec => (
                             <tr key={rec.id} className="hover:bg-slate-800/50">
                                 <td className="px-4 py-3 text-slate-500 font-mono text-xs">{rec.week}</td>
                                 <td className="px-4 py-3 font-bold text-white flex items-center gap-2">
                                     <span className="bg-slate-700 text-xs px-1.5 rounded">{rec.rating}</span> {rec.playerName}
                                 </td>
                                 <td className="px-4 py-3 text-slate-400">{getTeamName(rec.fromTeamId)}</td>
                                 <td className="px-4 py-3 text-white">{getTeamName(rec.toTeamId)}</td>
                                 <td className="px-4 py-3 text-right font-mono text-emerald-400">€{rec.amount}M</td>
                             </tr>
                         ))}
                     </tbody>
                 </table>
             </div>
          )}

          {activeTab !== 'OFFERS' && activeTab !== 'HISTORY' && (
          <div className="flex-1 overflow-y-auto custom-scrollbar">
            <table className="w-full text-left text-sm text-slate-300">
              <thead className="text-xs uppercase bg-slate-800 text-slate-400 border-b border-slate-700 sticky top-0 z-10">
                <tr>
                  <th className="px-4 py-3">Player</th>
                  <th className="px-4 py-3 text-center">Pos</th>
                  <th className="px-4 py-3 text-center">Rat</th>
                  <th className="px-4 py-3 text-center">Age</th>
                  {activeTab !== 'FREE_AGENTS' && <th className="px-4 py-3">Team</th>}
                  <th className="px-4 py-3 text-right">Value</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {displayPlayers.map((player) => {
                    const isShortlisted = shortlist.includes(player.id);
                    return (
                  <tr key={player.id} className="hover:bg-slate-800/50 transition-colors">
                    <td className="px-4 py-3 font-semibold text-white">
                        <div className="flex items-center gap-2">
                             <button onClick={() => onToggleShortlist(player.id)} className="hover:scale-110 transition-transform">
                                 {isShortlisted ? <Heart size={14} className="text-pink-500 fill-pink-500" /> : <Heart size={14} className="text-slate-600" />}
                             </button>
                             {player.name}
                             {player.transferStatus === TransferStatus.LISTED && activeTab === 'SEARCH' && (
                                <span className="text-[9px] bg-green-900 text-green-400 px-1 py-0.5 rounded uppercase font-bold">Listed</span>
                             )}
                        </div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="text-[10px] bg-slate-700 px-2 py-0.5 rounded">{player.position}</span>
                    </td>
                    <td className="px-4 py-3 text-center font-bold text-white">{player.rating}</td>
                    <td className="px-4 py-3 text-center">{player.age}</td>
                    {activeTab !== 'FREE_AGENTS' && <td className="px-4 py-3 text-xs opacity-70">{getTeamName(player.teamId)}</td>}
                    <td className="px-4 py-3 text-right font-mono text-emerald-400">
                        {activeTab === 'FREE_AGENTS' ? 'Free' : `€${player.marketValue}M`}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {activeTab === 'MY_LISTINGS' ? (
                          <span className="text-xs text-slate-500 italic">Manage in Squad</span>
                      ) : (
                          <button
                            onClick={() => openBuyModal(player)}
                            className={`px-3 py-1.5 rounded text-xs font-bold transition-colors flex items-center gap-1 ml-auto ${
                            activeTab === 'FREE_AGENTS' 
                            ? 'bg-blue-600 hover:bg-blue-500 text-white'
                            : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                            }`}
                        >
                            {activeTab === 'FREE_AGENTS' ? 'Sign' : 'Bid'} <ChevronRight size={12} />
                        </button>
                      )}
                    </td>
                  </tr>
                )})}
              </tbody>
            </table>
            {displayPlayers.length === 0 && (
                <div className="p-8 text-center text-slate-500 h-full flex items-center justify-center">No players found.</div>
            )}
          </div>
          )}
        </div>
    </div>
  );
};