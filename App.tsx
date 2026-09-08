
import React, { useState, useEffect } from 'react';
import { INITIAL_TEAMS } from './constants';
import { LeagueTable } from './components/LeagueTable';
import { SquadView } from './components/SquadView';
import { TransferMarket } from './components/TransferMarket';
import { MatchEngine } from './components/MatchEngine';
import { SeasonSummary } from './components/SeasonSummary';
import { TeamDetailView } from './components/TeamDetailView';
import { PlayerDetailModal } from './components/PlayerDetailModal';
import { ManagerProfileModal } from './components/ManagerProfileModal';
import { CalendarModal } from './components/CalendarModal';
import { Team, Match, GamePhase, SeasonState, NewsItem, Player, TransferStatus, Position, IncomingOffer, TransferRecord, CompetitionType } from './types';
import { generateSchedule, simulateMatchResult, simulateTransferMarket } from './services/seasonService';
import { generatePostMatchReport, generateAssistantAdvice } from './services/geminiService';
import { Trophy, Users, LayoutDashboard, Calendar, ChevronRight, Newspaper, DollarSign, BrainCircuit, Info, CheckCircle, XCircle, User, CalendarDays, Globe, FastForward } from 'lucide-react';

interface Notification {
    id: string;
    message: string;
    type: 'success' | 'error' | 'info';
}

const App: React.FC = () => {
  const [gameState, setGameState] = useState<SeasonState>({
    currentWeek: 1,
    teams: INITIAL_TEAMS,
    schedule: [],
    userTeamId: 't1', 
    news: [],
    incomingOffers: [],
    freeAgents: [],
    shortlist: [],
    transferHistory: [],
    rejectedNegotiations: [],
    managerStats: {
        name: "The Manager",
        clubsManaged: ["Real Madrid"],
        seasons: 0,
        matches: 0,
        won: 0,
        drawn: 0,
        lost: 0,
        goalsFor: 0,
        goalsAgainst: 0,
        trophies: [],
        biggestSigning: null,
        biggestSale: null
    }
  });

  const [view, setView] = useState<GamePhase>(GamePhase.DASHBOARD);
  const [viewingTeam, setViewingTeam] = useState<Team | null>(null); 
  const [currentMatch, setCurrentMatch] = useState<Match | null>(null);
  const [preMatchAdvice, setPreMatchAdvice] = useState<string>("");
  const [loadingAdvice, setLoadingAdvice] = useState(false);
  
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [inspectingPlayer, setInspectingPlayer] = useState<Player | null>(null);
  const [negotiatingPlayer, setNegotiatingPlayer] = useState<Player | null>(null);
  const [negotiationOffer, setNegotiationOffer] = useState(0);
  const [negotiationStatus, setNegotiationStatus] = useState<'INITIAL' | 'COUNTERED' | 'REJECTED'>('INITIAL');
  const [negotiationMessage, setNegotiationMessage] = useState('');
  const [negotiationCounter, setNegotiationCounter] = useState<number | null>(null);
  const [showManagerProfile, setShowManagerProfile] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);

  useEffect(() => {
    const schedule = generateSchedule(INITIAL_TEAMS);
    setGameState(prev => ({ ...prev, schedule }));
  }, []);

  const userTeam = gameState.teams.find(t => t.id === gameState.userTeamId)!;

  const addNotification = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
      const id = Date.now().toString();
      setNotifications(prev => [...prev, { id, message, type }]);
      setTimeout(() => {
          setNotifications(prev => prev.filter(n => n.id !== id));
      }, 4000);
  };
  
  // ... Handlers (ToggleStarter, SwapPlayers, RenewContract, etc.) same as before ...
  const handleToggleStarter = (playerId: string) => {
    setGameState(prev => {
      const updatedTeams = prev.teams.map(team => {
        if (team.id !== prev.userTeamId) return team;
        const updatedPlayers = team.players.map(p => 
          p.id === playerId ? { ...p, isStarter: !p.isStarter } : p
        );
        return { ...team, players: updatedPlayers };
      });
      return { ...prev, teams: updatedTeams };
    });
  };

  const handleSwapPlayers = (player1Id: string, player2Id: string) => {
    setGameState(prev => {
        const updatedTeams = prev.teams.map(team => {
            if (team.id !== prev.userTeamId) return team;
            const p1Index = team.players.findIndex(p => p.id === player1Id);
            const p2Index = team.players.findIndex(p => p.id === player2Id);
            if (p1Index === -1 || p2Index === -1) return team;
            const newPlayers = [...team.players];
            [newPlayers[p1Index], newPlayers[p2Index]] = [newPlayers[p2Index], newPlayers[p1Index]];
            const tempStarter = newPlayers[p1Index].isStarter;
            newPlayers[p1Index].isStarter = newPlayers[p2Index].isStarter;
            newPlayers[p2Index].isStarter = tempStarter;
            return { ...team, players: newPlayers };
        });
        return { ...prev, teams: updatedTeams };
    });
  };

  const handleRenewContract = (player: Player, yearsToAdd: number) => {
     const cost = yearsToAdd * 2; 
     if (userTeam.budget < cost) {
       alert(`Insufficient funds. Renewal costs €${cost}M.`);
       return;
     }
     if (player.contractYears + yearsToAdd > 5) {
         alert(`Contract length cannot exceed 5 years.`);
         return;
     }
     const refuseChance = player.form < 6 ? 0.3 : 0.05;
     if (Math.random() < refuseChance) {
        setGameState(prev => {
            const updatedTeams = prev.teams.map(team => {
                if (team.id !== prev.userTeamId) return team;
                const updatedPlayers = team.players.map(p => 
                  p.id === player.id ? { ...p, refusedRenewal: true } : p
                );
                return { ...team, players: updatedPlayers };
            });
            return { ...prev, teams: updatedTeams };
        });
        addNotification(`${player.name} refused to negotiate!`, 'error');
        return;
     }
     setGameState(prev => {
       const updatedTeams = prev.teams.map(team => {
         if (team.id !== prev.userTeamId) return team;
         const updatedPlayers = team.players.map(p => 
           p.id === player.id ? { ...p, contractYears: p.contractYears + yearsToAdd, refusedRenewal: false } : p
         );
         return { ...team, players: updatedPlayers, budget: team.budget - cost };
       });
       return { ...prev, teams: updatedTeams };
     });
     addNotification(`${player.name} renewed for ${yearsToAdd} years!`, 'success');
  };

  const handleToggleTransferList = (player: Player) => {
      setGameState(prev => {
          const updatedTeams = prev.teams.map(team => {
              if (team.id !== prev.userTeamId) return team;
              const updatedPlayers = team.players.map(p => 
                  p.id === player.id 
                  ? { ...p, transferStatus: p.transferStatus === TransferStatus.LISTED ? TransferStatus.NONE : TransferStatus.LISTED } 
                  : p
              );
              return { ...team, players: updatedPlayers };
          });
          return { ...prev, teams: updatedTeams };
      });
  };

  const handleToggleShortlist = (playerId: string) => {
      setGameState(prev => ({
          ...prev,
          shortlist: prev.shortlist.includes(playerId) 
            ? prev.shortlist.filter(id => id !== playerId)
            : [...prev.shortlist, playerId]
      }));
  };

  const executeTransfer = (playerId: string, fromTeamId: string, toTeamId: string, amount: number) => {
      setGameState(prev => {
          const buyingTeam = prev.teams.find(t => t.id === toTeamId);
          const sellingTeam = prev.teams.find(t => t.id === fromTeamId);
          let player: Player | undefined;

          if (fromTeamId === 'free_agent') {
              player = prev.freeAgents.find(p => p.id === playerId);
          } else if (sellingTeam) {
              player = sellingTeam.players.find(p => p.id === playerId);
          }

          if (!player || !buyingTeam) return prev;

          let newManagerStats = { ...prev.managerStats };
          
          if (toTeamId === prev.userTeamId) {
             if (!newManagerStats.biggestSigning || amount > newManagerStats.biggestSigning.amount) {
                 newManagerStats.biggestSigning = { name: player.name, amount, year: prev.managerStats.seasons + 1 };
             }
          }
          else if (fromTeamId === prev.userTeamId) {
             if (!newManagerStats.biggestSale || amount > newManagerStats.biggestSale.amount) {
                 newManagerStats.biggestSale = { name: player.name, amount, year: prev.managerStats.seasons + 1 };
             }
          }

          const updatedTeams = prev.teams.map(t => {
              if (t.id === toTeamId) {
                  return { 
                      ...t, 
                      players: [...t.players, { ...player!, teamId: toTeamId, transferStatus: TransferStatus.NONE, contractYears: 3, isStarter: false, refusedRenewal: false }], 
                      budget: t.budget - amount 
                  };
              }
              if (t.id === fromTeamId) {
                  const wasStarter = player!.isStarter;
                  let remainingPlayers = t.players.filter(p => p.id !== playerId);

                  if (wasStarter) {
                      const bestSub = remainingPlayers
                          .filter(p => !p.isStarter && p.position === player!.position)
                          .sort((a,b) => b.rating - a.rating)[0]
                          ?? remainingPlayers.filter(p => !p.isStarter).sort((a,b) => b.rating - a.rating)[0];
                      if (bestSub) {
                          remainingPlayers = remainingPlayers.map(p =>
                              p.id === bestSub.id ? { ...p, isStarter: true } : p
                          );
                      }
                  }

                  return { ...t, players: remainingPlayers, budget: t.budget + amount };
              }
              return t;
          });

          const newRecord: TransferRecord = {
              id: Date.now().toString() + Math.random(),
              playerId: player.id,
              playerName: player.name,
              rating: player.rating,
              fromTeamId: fromTeamId === 'free_agent' ? 'Free Agent' : fromTeamId,
              toTeamId: toTeamId,
              amount: amount,
              week: prev.currentWeek
          };

          return {
              ...prev,
              teams: updatedTeams,
              freeAgents: fromTeamId === 'free_agent' ? prev.freeAgents.filter(p => p.id !== playerId) : prev.freeAgents,
              transferHistory: [newRecord, ...prev.transferHistory],
              shortlist: prev.shortlist.filter(id => id !== playerId),
              incomingOffers: prev.incomingOffers.filter(o => o.playerId !== playerId),
              managerStats: newManagerStats
          };
      });
  };

  const handleNegotiateBuy = (playerId: string, offerAmount: number): { status: 'ACCEPTED' | 'REJECTED' | 'COUNTER', counterAmount?: number, message: string } => {
      if (gameState.rejectedNegotiations.includes(playerId)) {
          return { status: 'REJECTED', message: "This player refuses to negotiate with you for the rest of the season." };
      }
      const currentUserTeam = gameState.teams.find(t => t.id === gameState.userTeamId)!;
      if (offerAmount > currentUserTeam.budget) {
          addNotification("Insufficient funds! You cannot afford this deal.", 'error');
          return { status: 'REJECTED', message: "The board blocked this offer due to insufficient funds." };
      }
      const targetPlayerInTeams = gameState.teams.flatMap(t => t.players).find(p => p.id === playerId);
      const isFreeAgent = gameState.freeAgents.find(p => p.id === playerId);
      const player = targetPlayerInTeams || isFreeAgent;
      if (!player) return { status: 'REJECTED', message: 'Player not found' };

      if (isFreeAgent) {
           if (offerAmount < player.marketValue * 0.8) {
               addNotification("Signing failed. Offer too low.", 'error');
               return { status: 'REJECTED', message: "Offer is too low for a signing bonus." };
           }
           executeTransfer(playerId, 'free_agent', gameState.userTeamId, offerAmount);
           addNotification(`Signed ${player.name} (Free Agent)!`, 'success');
           return { status: 'ACCEPTED', message: `Deal done! ${player.name} joins the club.` };
      }

      const owningTeam = gameState.teams.find(t => t.id === player.teamId);
      if (!owningTeam) return { status: 'REJECTED', message: "Club not found" };
      if (owningTeam.players.length <= 15) return { status: 'REJECTED', message: "We cannot afford to lose more players." };
      if (player.position === Position.GK && owningTeam.players.filter(p => p.position === Position.GK).length <= 1) return { status: 'REJECTED', message: "He is our only goalkeeper." };

      const valuation = player.marketValue;
      const isListed = player.transferStatus === TransferStatus.LISTED;
      let multiplier = isListed ? 1.0 : 1.35;
      if (player.transferStatus === TransferStatus.UNTOUCHABLE) multiplier = 2.5;
      const strictness = 0.9 + Math.random() * 0.2; 
      const acceptablePrice = Math.floor(valuation * multiplier * strictness);
      const minPrice = Math.floor(valuation * (isListed ? 0.8 : 1.1));

      if (offerAmount >= acceptablePrice) {
          executeTransfer(playerId, owningTeam.id, gameState.userTeamId, offerAmount);
          addNotification(`Transfer successful! Signed ${player.name} for €${offerAmount}M`, 'success');
          return { status: 'ACCEPTED', message: `Offer accepted. ${player.name} is yours.` };
      } else if (offerAmount < minPrice) {
          setGameState(prev => ({ ...prev, rejectedNegotiations: [...prev.rejectedNegotiations, playerId] }));
          addNotification("Negotiation failed. Player blocked until next season.", 'error');
          return { status: 'REJECTED', message: "That offer is insulting. We are ending negotiations and will not speak again this season." };
      } else {
          const counter = Math.floor((acceptablePrice + offerAmount) / 2) + 1;
          const finalCounter = Math.max(counter, minPrice);
          return { status: 'COUNTER', counterAmount: finalCounter, message: `We want at least €${finalCounter}M for him.` };
      }
  };

  const handleNegotiateSell = (offerId: string, action: 'ACCEPT' | 'REJECT' | 'COUNTER', counterAmount?: number): { success: boolean, message: string } => {
       const offer = gameState.incomingOffers.find(o => o.id === offerId);
      if (!offer) return { success: false, message: "Offer expired." };
      const player = userTeam.players.find(p => p.id === offer.playerId);
      if (!player) return { success: false, message: "Player no longer in squad." };
      const buyingTeam = gameState.teams.find(t => t.id === offer.fromTeamId);
      if (!buyingTeam) return { success: false, message: "Buying team not found." };

      if (action === 'REJECT') {
          setGameState(prev => ({ ...prev, incomingOffers: prev.incomingOffers.filter(o => o.id !== offerId) }));
          return { success: true, message: "Offer rejected." };
      }
      if (action === 'ACCEPT') {
          executeTransfer(player.id, gameState.userTeamId, buyingTeam.id, offer.amount);
          addNotification(`Sold ${player.name} for €${offer.amount}M`, 'success');
          return { success: true, message: `Sold ${player.name} for €${offer.amount}M.` };
      }
      if (action === 'COUNTER') {
          if (!counterAmount) return { success: false, message: "Invalid counter amount." };
          const aiMaxLimit = Math.floor(Math.max(offer.amount * 1.25, player.marketValue * 1.3));
          if (counterAmount <= aiMaxLimit && counterAmount <= buyingTeam.budget) {
              executeTransfer(player.id, gameState.userTeamId, buyingTeam.id, counterAmount);
              addNotification(`Counter accepted! Sold ${player.name} for €${counterAmount}M`, 'success');
              return { success: true, message: `${buyingTeam.name} accepted your counter of €${counterAmount}M. Deal done.` };
          } else {
              setGameState(prev => ({ ...prev, incomingOffers: prev.incomingOffers.filter(o => o.id !== offerId) }));
              addNotification("Negotiation failed. Buyer withdrew.", 'error');
              return { success: false, message: `${buyingTeam.name} says "Too high!" and has withdrawn their offer.` };
          }
      }
      return { success: false, message: "Unknown action." };
  };

  const startNewSeason = () => {
    setGameState(prev => {
       return { ...prev, currentWeek: 1 };
    });
    alert("New season started!");
    setView(GamePhase.DASHBOARD);
  };

  const startMatch = async (match: Match) => {
    const startersCount = userTeam.players.filter(p => p.isStarter).length;
    if (startersCount < 11) {
       alert(`You need 11 starters. You have ${startersCount}.`);
       setView(GamePhase.SQUAD);
       return;
    }
    setLoadingAdvice(true);
    const opponentId = match.homeTeamId === userTeam.id ? match.awayTeamId : match.homeTeamId;
    const opponent = gameState.teams.find(t => t.id === opponentId)!;
    const advice = await generateAssistantAdvice(userTeam, opponent);
    setPreMatchAdvice(advice);
    setLoadingAdvice(false);
    setCurrentMatch(match);
    setView(GamePhase.MATCH_LIVE);
  };

  // Helper function to simulate a week without user playing
  const handleSimulateWeek = () => {
      // Simulate all unplayed matches for the current week
      const updatedSchedule = gameState.schedule.map(m => {
          if (m.week === gameState.currentWeek && !m.isPlayed) {
               const home = gameState.teams.find(t => t.id === m.homeTeamId)!;
               const away = gameState.teams.find(t => t.id === m.awayTeamId)!;
               const result = simulateMatchResult(home, away, gameState.currentWeek);
               return { ...m, ...result, isPlayed: true };
          }
          return m;
      });
      processWeekUpdate(updatedSchedule, null);
  };

  // Shared Logic for Week Update
  const processWeekUpdate = async (updatedSchedule: Match[], completedMatch: Match | null) => {
      // 1. Calculate Standings & Player Stats
      let updatedTeams = gameState.teams.map(team => {
        const teamMatches = updatedSchedule.filter(m => m.isPlayed && (m.homeTeamId === team.id || m.awayTeamId === team.id));
        const leagueMatches = teamMatches.filter(m => m.competition === CompetitionType.LEAGUE);
        const clMatches = teamMatches.filter(m => m.competition === CompetitionType.CHAMPIONS_LEAGUE);

        const stats = {
            played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0,
            clPlayed: 0, clWon: 0, clDrawn: 0, clLost: 0, clGoalsFor: 0, clGoalsAgainst: 0, clPoints: 0
        };
        
        leagueMatches.forEach(m => {
          stats.played++;
          const isHome = m.homeTeamId === team.id;
          const gf = isHome ? m.homeScore : m.awayScore;
          const ga = isHome ? m.awayScore : m.homeScore;
          stats.goalsFor += gf; stats.goalsAgainst += ga;
          if (gf > ga) { stats.won++; stats.points += 3; }
          else if (gf === ga) { stats.drawn++; stats.points += 1; }
          else { stats.lost++; }
        });

        clMatches.forEach(m => {
          stats.clPlayed++;
          const isHome = m.homeTeamId === team.id;
          const gf = isHome ? m.homeScore : m.awayScore;
          const ga = isHome ? m.awayScore : m.homeScore;
          stats.clGoalsFor += gf; stats.clGoalsAgainst += ga;
          if (gf > ga) { stats.clWon++; stats.clPoints += 3; }
          else if (gf === ga) { stats.clDrawn++; stats.clPoints += 1; }
          else { stats.clLost++; }
        });

        const updatedPlayers = team.players.map(p => {
           let totalGoals = 0; let totalAssists = 0;
           let leagueGoals = 0; let leagueAssists = 0;
           let clGoals = 0; let clAssists = 0;

           const playedThisWeek = teamMatches.some(m => m.week === gameState.currentWeek);
           let newRatings = [...p.matchRatings];
           if (playedThisWeek && p.isStarter) newRatings.push(6 + Math.random() * 4);
           
           teamMatches.forEach(m => {
               m.events.forEach(e => {
                   if (e.type === 'GOAL') {
                       if (e.playerId === p.id) {
                           totalGoals++;
                           if(m.competition === CompetitionType.LEAGUE) leagueGoals++;
                           if(m.competition === CompetitionType.CHAMPIONS_LEAGUE) clGoals++;
                       }
                       if (e.assistId === p.id) {
                           totalAssists++;
                           if(m.competition === CompetitionType.LEAGUE) leagueAssists++;
                           if(m.competition === CompetitionType.CHAMPIONS_LEAGUE) clAssists++;
                       }
                   }
               });
           });
           return { 
               ...p, 
               goals: totalGoals, assists: totalAssists,
               leagueGoals, leagueAssists,
               championsGoals: clGoals, championsAssists: clAssists,
               matchRatings: newRatings 
           };
        });
        return { ...team, ...stats, players: updatedPlayers };
      });

      // 2. Simulate Transfer Market Activity (AI-to-AI and AI-to-User offers)
      // This is crucial for a living world
      const marketResults = simulateTransferMarket(updatedTeams, gameState.currentWeek, gameState.userTeamId);
      
      updatedTeams = marketResults.updatedTeams;
      const newOffers = marketResults.newOffers;
      const newTransfers = marketResults.newTransfers;
      const newNewsItems = marketResults.newNews;

      if (newOffers.length > 0) {
          addNotification(`You have ${newOffers.length} new transfer offer(s)!`, 'info');
      }

      let newManagerStats = { ...gameState.managerStats };
      let report: { headline: string; content: string } = { headline: "Week Simulated", content: "Matches for this week have been played." };
      
      if (completedMatch) {
          const userMatch = updatedSchedule.find(m => m.id === completedMatch.id);
          if (userMatch) {
              newManagerStats.matches += 1;
              if (userMatch.homeScore > userMatch.awayScore) { 
                  if(userMatch.homeTeamId === gameState.userTeamId) newManagerStats.won++; else newManagerStats.lost++;
              } else if (userMatch.homeScore < userMatch.awayScore) {
                  if(userMatch.awayTeamId === gameState.userTeamId) newManagerStats.won++; else newManagerStats.lost++;
              } else {
                  newManagerStats.drawn++;
              }
          }
          const home = updatedTeams.find(t => t.id === completedMatch.homeTeamId)!;
          const away = updatedTeams.find(t => t.id === completedMatch.awayTeamId)!;
          report = await generatePostMatchReport(home, away, completedMatch);
      }

      const matchReportNews: NewsItem = {
        id: Date.now().toString(),
        week: gameState.currentWeek,
        headline: report.headline,
        content: report.content,
        source: 'Press'
      };

      setGameState(prev => {
          const nextWeek = prev.currentWeek + 1;
          return {
              ...prev,
              teams: updatedTeams,
              schedule: updatedSchedule,
              currentWeek: nextWeek,
              news: [matchReportNews, ...newNewsItems, ...prev.news],
              incomingOffers: [...prev.incomingOffers, ...newOffers],
              transferHistory: [...newTransfers, ...prev.transferHistory],
              managerStats: newManagerStats
          };
      });

      const lastMatch = gameState.schedule[gameState.schedule.length - 1];
      if (gameState.currentWeek > lastMatch.week) {
          setView(GamePhase.SEASON_SUMMARY);
      } else {
          setView(GamePhase.DASHBOARD);
      }
      setCurrentMatch(null);
  };

  const handleMatchComplete = async (completedMatch: Match) => {
    // 1. Update the match the user just played
    let updatedSchedule = gameState.schedule.map(m => {
        if (m.id === completedMatch.id) {
            return { ...completedMatch, isPlayed: true };
        }
        return m;
    });

    // 2. CRITICAL FIX: Simulate ALL other unplayed matches for the CURRENT WEEK
    // This ensures no team gets left behind with fewer matches played.
    updatedSchedule = updatedSchedule.map(m => {
        if (m.week === gameState.currentWeek && !m.isPlayed) {
             const home = gameState.teams.find(t => t.id === m.homeTeamId)!;
             const away = gameState.teams.find(t => t.id === m.awayTeamId)!;
             const result = simulateMatchResult(home, away, gameState.currentWeek);
             return { ...m, ...result, isPlayed: true };
        }
        return m;
    });

    // 3. Process league table updates & transfers
    processWeekUpdate(updatedSchedule, completedMatch);
  };

  const handleInspectPlayer = (player: Player) => {
      setInspectingPlayer(player);
  };

  const handleStartNegotiation = (player: Player) => {
      setInspectingPlayer(null);
      setNegotiatingPlayer(player);
      setNegotiationOffer(player.marketValue);
      setNegotiationStatus('INITIAL');
      setNegotiationMessage('');
      setNegotiationCounter(null);
  };

  const submitNegotiation = () => {
    if (!negotiatingPlayer) return;
    const result = handleNegotiateBuy(negotiatingPlayer.id, negotiationOffer);
    setNegotiationMessage(result.message);
    if (result.status === 'ACCEPTED') {
      setTimeout(() => {
        setNegotiatingPlayer(null);
      }, 1500);
    } else if (result.status === 'REJECTED') {
      setNegotiationStatus('REJECTED');
    } else if (result.status === 'COUNTER') {
      setNegotiationStatus('COUNTERED');
      setNegotiationCounter(result.counterAmount || null);
      if (result.counterAmount) setNegotiationOffer(result.counterAmount);
    }
  };

  const renderContent = () => {
    if (viewingTeam) {
        return <TeamDetailView team={viewingTeam} onClose={() => setViewingTeam(null)} onPlayerClick={handleInspectPlayer} />;
    }

    switch (view) {
      case GamePhase.SQUAD:
        return (
          <div className="h-full p-2 md:p-4 overflow-hidden">
             <SquadView 
                team={userTeam} 
                onToggleStarter={handleToggleStarter} 
                onSellPlayer={handleToggleTransferList} 
                onRenewContract={handleRenewContract}
                onSwapPlayers={handleSwapPlayers}
             />
          </div>
        );
      case GamePhase.TRANSFERS:
        return (
           <div className="h-full p-2 md:p-4 overflow-hidden">
             <TransferMarket 
                userTeam={userTeam} 
                allTeams={gameState.teams}
                freeAgents={gameState.freeAgents}
                incomingOffers={gameState.incomingOffers}
                shortlist={gameState.shortlist}
                transferHistory={gameState.transferHistory}
                onNegotiateBuy={handleNegotiateBuy}
                onNegotiateSell={handleNegotiateSell}
                onToggleShortlist={handleToggleShortlist}
             />
           </div>
        );
      case GamePhase.STANDINGS:
         return (
            <div className="h-full p-2 md:p-4 overflow-hidden">
               <LeagueTable teams={gameState.teams} userTeamId={gameState.userTeamId} onTeamClick={(team) => setViewingTeam(team)} />
            </div>
         );
      case GamePhase.MATCH_LIVE:
         if (!currentMatch) return null;
         const home = gameState.teams.find(t => t.id === currentMatch.homeTeamId)!;
         const away = gameState.teams.find(t => t.id === currentMatch.awayTeamId)!;
         return (
            <div className="h-full p-2 md:p-4 overflow-hidden">
              <MatchEngine
                match={currentMatch}
                homeTeam={home}
                awayTeam={away}
                onMatchComplete={handleMatchComplete}
              />
            </div>
         );
      case GamePhase.SEASON_SUMMARY:
         return (
            <div className="h-full p-4 overflow-y-auto custom-scrollbar">
                <SeasonSummary teams={gameState.teams} onStartNewSeason={startNewSeason} />
            </div>
         );
      default: // DASHBOARD
        // Logic to determine if user has a match THIS week
        const userMatchThisWeek = gameState.schedule.find(m => 
            m.week === gameState.currentWeek && 
            (m.homeTeamId === userTeam.id || m.awayTeamId === userTeam.id)
        );
        
        // Is it played? (Should be false if it's "next match", but checking anyway)
        const hasMatch = !!userMatchThisWeek && !userMatchThisWeek.isPlayed;
        
        const nextMatch = userMatchThisWeek; // Can be undefined if BYE week
        
        const opponentId = nextMatch ? (nextMatch.homeTeamId === userTeam.id ? nextMatch.awayTeamId : nextMatch.homeTeamId) : null;
        const opponent = opponentId ? gameState.teams.find(t => t.id === opponentId) : null;
        const isCL = nextMatch?.competition === CompetitionType.CHAMPIONS_LEAGUE;
        
        return (
           <div className="h-full overflow-y-auto p-4 md:p-8 custom-scrollbar">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8 animate-in fade-in duration-500 max-w-7xl mx-auto">
                {/* Left Column: Next Match */}
                <div className="md:col-span-2 space-y-6">
                  <div className={`rounded-xl p-6 border shadow-lg relative overflow-hidden group ${isCL ? 'bg-[#001f4d] border-blue-500/50' : 'bg-slate-800 border-slate-700'}`}>
                    <div className={`absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity ${isCL ? 'bg-gradient-to-r from-blue-900 to-indigo-900' : 'bg-gradient-to-r from-indigo-900/50 to-purple-900/50'}`}></div>
                    
                    {isCL && (
                        <div className="absolute top-0 right-0 p-3 opacity-20">
                            <Globe size={120} className="text-blue-300" />
                        </div>
                    )}

                    <div className="flex justify-between items-center relative z-10 mb-4">
                        <div className="flex flex-col">
                            <h2 className="text-xl font-bold flex items-center gap-2 text-white">
                                <Calendar className={isCL ? 'text-blue-400' : 'text-indigo-400'} /> 
                                {hasMatch ? `Matchday - Week ${gameState.currentWeek}` : `Bye Week - Week ${gameState.currentWeek}`}
                            </h2>
                            <span className="text-xs text-slate-400 uppercase font-bold tracking-widest mt-1">Season 2025/2026</span>
                        </div>
                        <button onClick={() => setShowCalendar(true)} className="bg-white/10 hover:bg-white/20 text-white text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1 transition-colors">
                            <CalendarDays size={14} /> Full Calendar
                        </button>
                    </div>

                    {isCL && hasMatch && <div className="inline-block bg-blue-600 text-white text-xs font-bold px-2 py-1 rounded mb-4 relative z-10">CHAMPIONS LEAGUE</div>}
                    
                    {hasMatch && nextMatch && opponent ? (
                      <div className="flex flex-col gap-6 relative z-10">
                         <div className="flex items-center justify-between bg-black/30 p-6 rounded-xl border border-white/5">
                            <div className="text-center w-1/3">
                              <div className="text-2xl font-bold text-white mb-1">{userTeam.name}</div>
                              <div className="text-xs text-slate-400 font-mono">HOME</div>
                            </div>
                            <div className="text-center font-mono text-3xl font-black text-slate-500 italic">VS</div>
                            <div className="text-center w-1/3">
                              <div className="text-2xl font-bold text-white mb-1">{opponent.name}</div>
                              <div className="text-xs text-slate-400 font-mono">AWAY</div>
                            </div>
                         </div>
                         
                         {loadingAdvice ? (
                            <div className="text-sm text-indigo-300 animate-pulse flex items-center gap-2">
                               <BrainCircuit size={16} /> Analysis AI is generating match strategy...
                            </div>
                         ) : preMatchAdvice && (
                            <div className="bg-indigo-900/30 border border-indigo-500/30 p-4 rounded-lg text-sm text-indigo-200">
                               <span className="font-bold text-indigo-400">Assistant Report:</span> "{preMatchAdvice}"
                            </div>
                         )}

                         <button 
                            onClick={() => startMatch(nextMatch)}
                            disabled={loadingAdvice}
                            className={`w-full py-4 text-white font-bold rounded-xl shadow-lg transition-all transform hover:scale-[1.02] flex items-center justify-center gap-2 ${isCL ? 'bg-blue-600 hover:bg-blue-500' : 'bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-700 disabled:text-slate-500'}`}
                         >
                           {loadingAdvice ? 'Analyzing...' : 'Kick Off'} <ChevronRight />
                         </button>
                      </div>
                    ) : (
                       <div className="flex flex-col items-center justify-center py-8 relative z-10">
                           {!hasMatch && gameState.currentWeek <= 46 ? (
                               <>
                                   <div className="text-slate-300 text-lg mb-4">No match scheduled for your team this week.</div>
                                   <button onClick={handleSimulateWeek} className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 px-6 rounded-xl flex items-center gap-2 shadow-lg transition-colors">
                                       <FastForward size={18} /> Simulate Week {gameState.currentWeek}
                                   </button>
                               </>
                           ) : (
                                <div className="text-slate-400 italic">Season Finished. Check Season Summary.</div>
                           )}
                       </div>
                    )}
                  </div>

                  {/* Latest News */}
                  <div className="bg-slate-800 rounded-xl p-6 border border-slate-700 shadow-lg">
                    <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-white">
                      <Newspaper className="text-yellow-400" /> Club News
                    </h2>
                    <div className="space-y-4">
                       {gameState.news.length === 0 && <div className="text-slate-500 text-sm">No news yet.</div>}
                       {gameState.news.slice(0, 3).map(item => (
                          <div key={item.id} className="border-l-2 border-indigo-500 pl-4 py-1">
                             <div className="text-xs text-indigo-400 font-bold uppercase mb-1">Week {item.week} • {item.source}</div>
                             <h3 className="font-bold text-slate-200 mb-1">{item.headline}</h3>
                             <p className="text-sm text-slate-400 leading-relaxed">{item.content}</p>
                          </div>
                       ))}
                    </div>
                  </div>
                </div>

                {/* Right Column: Mini Table */}
                <div className="space-y-6">
                   <div className="bg-slate-800 rounded-xl p-6 border border-slate-700 shadow-lg">
                      <h2 className="text-lg font-bold mb-4 flex items-center gap-2 text-white">
                        <Trophy className="text-yellow-500" /> La Liga Standings
                      </h2>
                      <div className="overflow-hidden rounded-lg">
                        <table className="w-full text-sm text-left">
                           <thead className="bg-slate-700 text-slate-400 text-xs uppercase">
                             <tr>
                               <th className="px-3 py-2">Team</th>
                               <th className="px-3 py-2 text-center">Pts</th>
                             </tr>
                           </thead>
                           <tbody className="divide-y divide-slate-700">
                              {[...gameState.teams].filter(t => !t.id.startsWith('e')).sort((a,b) => b.points - a.points).slice(0, 8).map((t, i) => (
                                 <tr 
                                    key={t.id} 
                                    onClick={() => setViewingTeam(t)}
                                    className={`${t.id === gameState.userTeamId ? 'bg-indigo-900/30' : 'hover:bg-slate-700/50'} cursor-pointer`}
                                 >
                                    <td className="px-3 py-2 font-medium text-slate-300">
                                       <span className="text-slate-500 mr-2 w-4 inline-block">{i + 1}</span>
                                       {t.shortName}
                                    </td>
                                    <td className="px-3 py-2 text-center font-bold text-white">{t.points}</td>
                                 </tr>
                              ))}
                           </tbody>
                        </table>
                      </div>
                      <button onClick={() => setView(GamePhase.STANDINGS)} className="w-full mt-4 text-xs text-indigo-400 hover:text-indigo-300 font-bold uppercase tracking-wide">
                         View Full Table
                      </button>
                   </div>
                   
                   <div className="bg-gradient-to-br from-emerald-900 to-slate-900 rounded-xl p-6 border border-emerald-800 shadow-lg text-center">
                      <div className="text-xs text-emerald-400 uppercase font-bold mb-1">Current Budget</div>
                      <div className="text-3xl font-black text-white mb-4">€{userTeam.budget}M</div>
                      <button onClick={() => setView(GamePhase.TRANSFERS)} className="bg-emerald-600 hover:bg-emerald-500 text-white w-full py-2 rounded-lg font-bold text-sm transition-colors flex items-center justify-center gap-2">
                         <DollarSign size={14} /> Scout Players
                      </button>
                      {gameState.incomingOffers.length > 0 && (
                          <button onClick={() => setView(GamePhase.TRANSFERS)} className="mt-2 bg-indigo-600 hover:bg-indigo-500 text-white w-full py-2 rounded-lg font-bold text-sm transition-colors animate-pulse">
                             Respond to {gameState.incomingOffers.length} Offers
                          </button>
                      )}
                   </div>
                </div>
              </div>
           </div>
        )
    }
  };

  return (
    <div className="h-screen w-screen bg-[#0f172a] text-slate-100 font-sans selection:bg-indigo-500 selection:text-white flex flex-col overflow-hidden">
      
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 pointer-events-none">
          {notifications.map(note => (
              <div key={note.id} className={`flex items-center gap-3 px-4 py-3 rounded-lg shadow-xl border animate-in slide-in-from-bottom-5 fade-in duration-300 pointer-events-auto ${note.type === 'success' ? 'bg-emerald-900/90 border-emerald-500 text-white' : note.type === 'error' ? 'bg-red-900/90 border-red-500 text-white' : 'bg-slate-800/90 border-slate-600 text-slate-200'}`}>
                  {note.type === 'success' && <CheckCircle size={20} className="text-emerald-400" />}
                  {note.type === 'error' && <XCircle size={20} className="text-red-400" />}
                  {note.type === 'info' && <Info size={20} className="text-blue-400" />}
                  <span className="font-semibold text-sm">{note.message}</span>
              </div>
          ))}
      </div>

      {showManagerProfile && (
          <ManagerProfileModal 
            stats={gameState.managerStats} 
            currentTeam={userTeam}
            onClose={() => setShowManagerProfile(false)}
          />
      )}

      {showCalendar && (
          <CalendarModal 
            schedule={gameState.schedule} 
            teams={gameState.teams}
            currentWeek={gameState.currentWeek}
            userTeamId={gameState.userTeamId}
            onClose={() => setShowCalendar(false)}
          />
      )}

      {inspectingPlayer && (
          <PlayerDetailModal 
            player={inspectingPlayer}
            team={gameState.teams.find(t => t.id === inspectingPlayer.teamId)!}
            isOwnTeam={inspectingPlayer.teamId === gameState.userTeamId}
            onClose={() => setInspectingPlayer(null)}
            onToggleStarter={handleToggleStarter}
            onToggleList={handleToggleTransferList}
            onRenewContract={handleRenewContract}
            onStartNegotiation={handleStartNegotiation}
          />
      )}

      {negotiatingPlayer && (
          <div className="absolute inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in" onClick={(e) => e.stopPropagation()}>
              <div className="bg-slate-900 border border-slate-700 w-full max-w-md rounded-2xl shadow-2xl p-6">
                  <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-xl font-bold text-white mb-1">Negotiate Purchase</h3>
                        <div className="text-slate-400 text-sm">{negotiatingPlayer.name} • {negotiatingPlayer.rating} OVR</div>
                      </div>
                      <div className="bg-slate-800 px-3 py-1 rounded text-emerald-400 font-mono font-bold">€{negotiatingPlayer.marketValue}M Val</div>
                  </div>
                  
                  {negotiationMessage && (
                      <div className={`p-4 rounded-xl mb-6 border ${negotiationStatus === 'REJECTED' ? 'bg-red-900/20 border-red-900 text-red-300' : 'bg-indigo-900/20 border-indigo-900 text-indigo-300'}`}>
                          <div className="text-xs uppercase font-bold mb-1 opacity-70">Response:</div>
                          <div className="italic">"{negotiationMessage}"</div>
                      </div>
                  )}

                  {negotiationStatus !== 'REJECTED' && (
                      <div className="space-y-4 mb-8">
                          <div className="flex justify-between text-sm font-bold text-white">
                              <span>Your Offer</span>
                              <span>€{negotiationOffer}M</span>
                          </div>
                          <input 
                            type="range" 
                            min={1} 
                            max={Math.floor(userTeam.budget)} 
                            value={negotiationOffer}
                            onChange={(e) => setNegotiationOffer(Number(e.target.value))}
                            className="w-full accent-indigo-500 h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer"
                          />
                          <div className="flex justify-between text-xs text-slate-500">
                             <span>Budget: €{userTeam.budget}M</span>
                          </div>
                      </div>
                  )}

                  <div className="flex gap-3">
                      <button onClick={() => setNegotiatingPlayer(null)} className="flex-1 bg-slate-800 text-slate-300 py-3 rounded-xl font-bold hover:bg-slate-700 transition-colors">
                          {negotiationStatus === 'REJECTED' ? 'Close' : 'Cancel'}
                      </button>
                      
                      {negotiationStatus !== 'REJECTED' && (
                          <button 
                            onClick={submitNegotiation}
                            className="flex-1 bg-emerald-600 text-white py-3 rounded-xl font-bold hover:bg-emerald-500 transition-colors flex items-center justify-center gap-2"
                          >
                            {negotiationStatus === 'COUNTERED' ? 'Accept Counter' : 'Submit Offer'}
                          </button>
                      )}
                  </div>
              </div>
          </div>
      )}

      <nav className="shrink-0 h-16 bg-slate-900/90 backdrop-blur-md border-b border-white/5 z-40">
        <div className="max-w-7xl mx-auto px-4 h-full">
          <div className="flex items-center justify-between h-full">
            <button 
                onClick={() => setShowManagerProfile(true)}
                className="flex items-center gap-3 hover:bg-white/5 p-2 rounded-lg transition-colors group"
            >
               <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center font-bold text-white shadow-lg group-hover:scale-105 transition-transform">
                   <User size={18} />
               </div>
               <div className="text-left leading-none">
                    <div className="font-bold text-white text-sm">Manager Profile</div>
                    <div className="text-[10px] text-indigo-400 font-bold uppercase mt-0.5">{userTeam.name}</div>
               </div>
            </button>
            <div className="hidden md:flex items-center gap-1">
              {[
                { id: GamePhase.DASHBOARD, label: 'Dashboard', icon: LayoutDashboard },
                { id: GamePhase.SQUAD, label: 'Squad', icon: Users },
                { id: GamePhase.TRANSFERS, label: 'Transfers', icon: DollarSign, badge: gameState.incomingOffers.length },
                { id: GamePhase.STANDINGS, label: 'League', icon: Trophy },
              ].map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    if (view === GamePhase.MATCH_LIVE) {
                        if (confirm("Quit current match?")) setView(item.id);
                    } else {
                        setView(item.id);
                        setViewingTeam(null);
                    }
                  }}
                  className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all flex items-center gap-2 relative ${
                    view === item.id && !viewingTeam
                      ? 'bg-white/10 text-white shadow-inner' 
                      : 'text-slate-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <item.icon size={16} />
                  {item.label}
                  {item.badge ? <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] w-4 h-4 flex items-center justify-center rounded-full font-bold">{item.badge}</span> : null}
                </button>
              ))}
            </div>
          </div>
        </div>
      </nav>

      <main className="flex-1 overflow-hidden relative">
        {renderContent()}
      </main>
    </div>
  );
};

export default App;
