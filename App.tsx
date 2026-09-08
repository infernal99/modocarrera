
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
import { Card, SectionHeader, Badge, Button, Modal, TeamCrest, TableContainer, TableHead, TableBody } from './components/ui';
import { Trophy, Users, LayoutDashboard, Calendar, ChevronRight, Newspaper, DollarSign, BrainCircuit, Info, CheckCircle, XCircle, CalendarDays, Globe, FastForward } from 'lucide-react';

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
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-in fade-in duration-500 max-w-7xl mx-auto">
                {/* Left Column: Next Match */}
                <div className="md:col-span-2 space-y-6">
                  <Card padding="lg" className={`relative overflow-hidden ${isCL ? 'ring-1 ring-blue-500/40' : ''}`}>
                    <div className={`absolute -top-24 -right-24 w-72 h-72 rounded-full blur-3xl opacity-20 pointer-events-none ${isCL ? 'bg-blue-500' : 'bg-brand'}`}></div>
                    {isCL && (
                        <div className="absolute top-0 right-0 p-3 opacity-10 pointer-events-none">
                            <Globe size={120} className="text-blue-300" />
                        </div>
                    )}

                    <SectionHeader
                      className="relative z-10 mb-6"
                      icon={<Calendar className={isCL ? 'text-blue-400' : 'text-brand-light'} size={20} />}
                      title={hasMatch ? `Matchday — Week ${gameState.currentWeek}` : `Bye Week — Week ${gameState.currentWeek}`}
                      subtitle="Season 2025/2026"
                      action={<Button variant="secondary" size="sm" onClick={() => setShowCalendar(true)}><CalendarDays size={14} /> Full Calendar</Button>}
                    />

                    {isCL && hasMatch && <Badge variant="info" className="mb-4 relative z-10">Champions League</Badge>}

                    {hasMatch && nextMatch && opponent ? (
                      <div className="flex flex-col gap-6 relative z-10">
                         <div className="flex items-center justify-between bg-black/30 p-6 rounded-2xl border border-white/5">
                            <div className="flex flex-col items-center gap-3 w-1/3">
                              <TeamCrest name={userTeam.name} shortName={userTeam.shortName} primaryColor={userTeam.primaryColor} secondaryColor={userTeam.secondaryColor} size="lg" />
                              <div className="text-center">
                                <div className="text-base md:text-xl font-bold text-white leading-tight">{userTeam.name}</div>
                                <div className="text-[10px] text-slate-400 font-mono uppercase tracking-widest">Home</div>
                              </div>
                            </div>
                            <div className="text-center font-mono text-3xl font-black text-slate-600 italic">VS</div>
                            <div className="flex flex-col items-center gap-3 w-1/3">
                              <TeamCrest name={opponent.name} shortName={opponent.shortName} primaryColor={opponent.primaryColor} secondaryColor={opponent.secondaryColor} size="lg" />
                              <div className="text-center">
                                <div className="text-base md:text-xl font-bold text-white leading-tight">{opponent.name}</div>
                                <div className="text-[10px] text-slate-400 font-mono uppercase tracking-widest">Away</div>
                              </div>
                            </div>
                         </div>

                         {loadingAdvice ? (
                            <div className="text-sm text-brand-light animate-pulse flex items-center gap-2">
                               <BrainCircuit size={16} /> Analysis AI is generating match strategy...
                            </div>
                         ) : preMatchAdvice && (
                            <div className="bg-brand/10 border border-brand/30 p-4 rounded-xl text-sm text-brand-light">
                               <span className="font-bold text-white">Assistant Report:</span> "{preMatchAdvice}"
                            </div>
                         )}

                         <Button
                            variant={isCL ? 'secondary' : 'primary'}
                            size="lg"
                            fullWidth
                            onClick={() => startMatch(nextMatch)}
                            disabled={loadingAdvice}
                            className="transform hover:scale-[1.01]"
                         >
                           {loadingAdvice ? 'Analyzing...' : 'Kick Off'} <ChevronRight size={18} />
                         </Button>
                      </div>
                    ) : (
                       <div className="flex flex-col items-center justify-center py-8 relative z-10">
                           {!hasMatch && gameState.currentWeek <= 46 ? (
                               <>
                                   <div className="text-slate-300 text-lg mb-4">No match scheduled for your team this week.</div>
                                   <Button variant="success" size="lg" onClick={handleSimulateWeek}>
                                       <FastForward size={18} /> Simulate Week {gameState.currentWeek}
                                   </Button>
                               </>
                           ) : (
                                <div className="text-slate-400 italic">Season Finished. Check Season Summary.</div>
                           )}
                       </div>
                    )}
                  </Card>

                  {/* Latest News */}
                  <Card>
                    <SectionHeader className="mb-4" icon={<Newspaper className="text-gold" size={18} />} title="Club News" />
                    <div className="space-y-4">
                       {gameState.news.length === 0 && <div className="text-slate-500 text-sm">No news yet.</div>}
                       {gameState.news.slice(0, 3).map(item => (
                          <div key={item.id} className="border-l-2 border-brand pl-4 py-1">
                             <div className="text-xs text-brand-light font-bold uppercase mb-1">Week {item.week} • {item.source}</div>
                             <h3 className="font-bold text-slate-200 mb-1">{item.headline}</h3>
                             <p className="text-sm text-slate-400 leading-relaxed">{item.content}</p>
                          </div>
                       ))}
                    </div>
                  </Card>
                </div>

                {/* Right Column: Mini Table */}
                <div className="space-y-6">
                   <Card>
                      <SectionHeader className="mb-4" icon={<Trophy className="text-gold" size={18} />} title="La Liga Standings" />
                      <TableContainer>
                        <TableHead columns={[{ label: 'Team' }, { label: 'Pts', align: 'center' }]} />
                        <TableBody>
                              {[...gameState.teams].filter(t => !t.id.startsWith('e')).sort((a,b) => b.points - a.points).slice(0, 8).map((t, i) => (
                                 <tr
                                    key={t.id}
                                    onClick={() => setViewingTeam(t)}
                                    className={`${t.id === gameState.userTeamId ? 'bg-brand/10' : 'hover:bg-white/5'} cursor-pointer transition-colors`}
                                 >
                                    <td className="px-4 py-2.5 font-medium text-slate-300">
                                       <span className="text-slate-500 mr-2 w-4 inline-block">{i + 1}</span>
                                       {t.shortName}
                                    </td>
                                    <td className="px-4 py-2.5 text-center font-bold text-white">{t.points}</td>
                                 </tr>
                              ))}
                        </TableBody>
                      </TableContainer>
                      <button onClick={() => setView(GamePhase.STANDINGS)} className="w-full mt-4 text-xs text-brand-light hover:text-white font-bold uppercase tracking-wide transition-colors">
                         View Full Table
                      </button>
                   </Card>

                   <Card className="bg-gradient-to-br from-emerald-500/10 to-transparent text-center">
                      <div className="text-xs text-emerald-400 uppercase font-bold mb-1">Current Budget</div>
                      <div className="text-3xl font-black text-white mb-4">€{userTeam.budget}M</div>
                      <Button variant="success" fullWidth onClick={() => setView(GamePhase.TRANSFERS)}>
                         <DollarSign size={14} /> Scout Players
                      </Button>
                      {gameState.incomingOffers.length > 0 && (
                          <Button variant="primary" fullWidth className="mt-2 animate-pulse" onClick={() => setView(GamePhase.TRANSFERS)}>
                             Respond to {gameState.incomingOffers.length} Offers
                          </Button>
                      )}
                   </Card>
                </div>
              </div>
           </div>
        )
    }
  };

  return (
    <div className="h-screen w-screen text-slate-100 font-sans selection:bg-brand selection:text-white flex flex-col overflow-hidden">
      
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 pointer-events-none">
          {notifications.map(note => (
              <div key={note.id} className={`glass-panel flex items-center gap-3 px-4 py-3 rounded-xl shadow-2xl animate-in slide-in-from-bottom-5 fade-in duration-300 pointer-events-auto ${note.type === 'success' ? 'ring-1 ring-emerald-500/40' : note.type === 'error' ? 'ring-1 ring-red-500/40' : 'ring-1 ring-white/10'}`}>
                  {note.type === 'success' && <CheckCircle size={20} className="text-emerald-400 shrink-0" />}
                  {note.type === 'error' && <XCircle size={20} className="text-red-400 shrink-0" />}
                  {note.type === 'info' && <Info size={20} className="text-brand-light shrink-0" />}
                  <span className="font-semibold text-sm text-white">{note.message}</span>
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
          <Modal onClose={() => setNegotiatingPlayer(null)} maxWidth="max-w-md" className="p-6">
                  <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-xl font-bold text-white mb-1">Negotiate Purchase</h3>
                        <div className="text-slate-400 text-sm">{negotiatingPlayer.name} • {negotiatingPlayer.rating} OVR</div>
                      </div>
                      <div className="bg-slate-800 px-3 py-1 rounded-lg text-emerald-400 font-mono font-bold">€{negotiatingPlayer.marketValue}M Val</div>
                  </div>

                  {negotiationMessage && (
                      <div className={`p-4 rounded-xl mb-6 border ${negotiationStatus === 'REJECTED' ? 'bg-red-900/20 border-red-900 text-red-300' : 'bg-brand/10 border-brand/30 text-brand-light'}`}>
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
                            className="w-full accent-brand h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer"
                          />
                          <div className="flex justify-between text-xs text-slate-500">
                             <span>Budget: €{userTeam.budget}M</span>
                          </div>
                      </div>
                  )}

                  <div className="flex gap-3">
                      <Button variant="secondary" fullWidth onClick={() => setNegotiatingPlayer(null)}>
                          {negotiationStatus === 'REJECTED' ? 'Close' : 'Cancel'}
                      </Button>

                      {negotiationStatus !== 'REJECTED' && (
                          <Button variant="success" fullWidth onClick={submitNegotiation}>
                            {negotiationStatus === 'COUNTERED' ? 'Accept Counter' : 'Submit Offer'}
                          </Button>
                      )}
                  </div>
          </Modal>
      )}

      <nav className="shrink-0 h-20 glass-panel border-0 border-b border-white/10 z-40 relative">
        <div className="max-w-7xl mx-auto px-4 h-full">
          <div className="flex items-center justify-between h-full gap-4">
            <button
                onClick={() => setShowManagerProfile(true)}
                className="flex items-center gap-3 hover:bg-white/5 p-2 rounded-xl transition-colors group shrink-0"
            >
               <TeamCrest name={userTeam.name} shortName={userTeam.shortName} primaryColor={userTeam.primaryColor} secondaryColor={userTeam.secondaryColor} className="group-hover:scale-105 transition-transform" />
               <div className="text-left leading-none hidden sm:block">
                    <div className="font-bold text-white text-sm">Manager Profile</div>
                    <div className="text-[10px] text-brand-light font-bold uppercase mt-0.5">{userTeam.name}</div>
               </div>
            </button>
            <div className="flex items-center gap-1 overflow-x-auto">
              {[
                { id: GamePhase.DASHBOARD, label: 'Dashboard', icon: LayoutDashboard },
                { id: GamePhase.SQUAD, label: 'Squad', icon: Users },
                { id: GamePhase.TRANSFERS, label: 'Transfers', icon: DollarSign, badge: gameState.incomingOffers.length },
                { id: GamePhase.STANDINGS, label: 'League', icon: Trophy },
              ].map((item) => {
                const active = view === item.id && !viewingTeam;
                return (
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
                  className={`px-3 md:px-4 py-2.5 rounded-xl text-sm font-bold transition-all flex items-center gap-2 relative whitespace-nowrap ${
                    active
                      ? 'bg-white/10 text-white'
                      : 'text-slate-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <item.icon size={16} />
                  <span className="hidden sm:inline">{item.label}</span>
                  {item.badge ? <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] w-4 h-4 flex items-center justify-center rounded-full font-bold">{item.badge}</span> : null}
                  {active && <span className="absolute -bottom-[9px] left-3 right-3 h-0.5 rounded-full bg-brand shadow-glow" />}
                </button>
              )})}
            </div>
            <div className="hidden lg:flex items-center gap-4 shrink-0">
               <div className="text-right leading-none">
                  <div className="text-[10px] text-slate-500 uppercase font-bold">Week</div>
                  <div className="text-sm font-bold text-white mt-0.5">{gameState.currentWeek}</div>
               </div>
               <div className="w-px h-8 bg-white/10" />
               <div className="text-right leading-none">
                  <div className="text-[10px] text-slate-500 uppercase font-bold">Budget</div>
                  <div className="text-sm font-bold text-emerald-400 mt-0.5">€{userTeam.budget}M</div>
               </div>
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
