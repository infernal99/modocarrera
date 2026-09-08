
import { Team, Match, MatchEvent, Position, Player, CompetitionType, IncomingOffer, TransferRecord, NewsItem, TransferStatus } from '../types';

// La Liga: 20 Teams, Double Round Robin (38 Weeks)
const generateLigaSchedule = (teams: Team[], startMatchId: number): Match[] => {
  const matches: Match[] = [];
  const teamIds = teams.map(t => t.id);
  const n = teamIds.length;
  const matchesPerRound = n / 2;
  let mId = startMatchId;

  // Round Robin Algorithm
  for (let round = 0; round < (n - 1); round++) {
    for (let i = 0; i < matchesPerRound; i++) {
      const homeIdx = (round + i) % (n - 1);
      const awayIdx = (n - 1 - i + round) % (n - 1);
      
      let homeId = teamIds[homeIdx];
      let awayId = teamIds[awayIdx];
      if (i === 0) awayId = teamIds[n - 1];

      // First Leg
      const match1: Match = {
        id: `liga_${mId++}`, homeTeamId: round % 2 === 0 ? homeId : awayId, awayTeamId: round % 2 === 0 ? awayId : homeId,
        homeScore: 0, awayScore: 0, isPlayed: false, events: [], week: 0, competition: CompetitionType.LEAGUE
      };
      // Second Leg
      const match2: Match = {
        id: `liga_${mId++}`, homeTeamId: round % 2 === 0 ? awayId : homeId, awayTeamId: round % 2 === 0 ? homeId : awayId,
        homeScore: 0, awayScore: 0, isPlayed: false, events: [], week: 0, competition: CompetitionType.LEAGUE
      };

      // Internal Round Number (1-based)
      match1.week = round + 1;
      match2.week = round + 1 + (n - 1);
      
      matches.push(match1, match2);
    }
  }
  return matches;
};

// Champions League: Swiss Model-ish (Random pairings for simplicity)
const generateCLSchedule = (clTeams: Team[], startMatchId: number): Match[] => {
    const matches: Match[] = [];
    const teamIds = clTeams.map(t => t.id);
    let mId = startMatchId;

    // 8 Rounds of CL
    for(let round = 1; round <= 8; round++) {
        // Shuffle for random pairings each round
        const shuffled = [...teamIds].sort(() => Math.random() - 0.5);
        for(let i=0; i<shuffled.length; i+=2) {
             const homeId = shuffled[i];
             const awayId = shuffled[i+1];
             if(!homeId || !awayId) continue;

             matches.push({
                 id: `cl_${mId++}`,
                 homeTeamId: homeId, awayTeamId: awayId,
                 homeScore: 0, awayScore: 0, isPlayed: false, events: [], week: round, competition: CompetitionType.CHAMPIONS_LEAGUE
             });
        }
    }
    return matches;
};

export const generateSchedule = (allTeams: Team[]): Match[] => {
    const ligaTeams = allTeams.filter(t => !t.id.startsWith('e')); // Spanish teams
    const clTeams = allTeams.filter(t => t.isInChampionsLeague);

    const ligaMatches = generateLigaSchedule(ligaTeams, 1);
    const clMatches = generateCLSchedule(clTeams, 10000);

    const finalSchedule: Match[] = [];

    // Define specifically which GAME WEEKS are reserved for Champions League
    // This leaves gaps in the Liga schedule to ensure they never overlap
    const clGameWeeks = [4, 8, 12, 16, 20, 24, 28, 32]; 
    
    // 1. Assign CL Matches to their specific weeks
    clMatches.forEach(m => {
        const roundIndex = m.week - 1; // 0 to 7
        if (roundIndex < clGameWeeks.length) {
            finalSchedule.push({ ...m, week: clGameWeeks[roundIndex] });
        }
    });

    // 2. Assign Liga Matches to all OTHER weeks
    // Sort by internal round to keep order
    ligaMatches.sort((a, b) => a.week - b.week);
    
    let currentLigaRound = 1;
    let calendarWeek = 1;

    // We have 38 Liga rounds. We iterate through calendar weeks until we place them all.
    while (currentLigaRound <= 38) {
        // If this calendar week is a CL week, skip it for Liga
        if (clGameWeeks.includes(calendarWeek)) {
            calendarWeek++;
            continue;
        }

        // Get all matches for this Liga round
        const roundMatches = ligaMatches.filter(m => m.week === currentLigaRound);
        
        // Assign them to the current calendar week
        roundMatches.forEach(m => {
            finalSchedule.push({ ...m, week: calendarWeek });
        });

        currentLigaRound++;
        calendarWeek++;
    }

    // Sort schedule by week to ensure chronological order
    return finalSchedule.sort((a, b) => a.week - b.week);
};

// --- REALISTIC STATS ENGINE ---

export const pickPlayerForGoal = (players: Player[]): Player => {
  const candidates = players.filter(p => p.position !== Position.GK);
  const weightedList: Player[] = [];
  
  // Revised weighting to reduce "same player always scores" syndrome
  candidates.forEach(p => {
    // Base probability by position (Reduced gap between FWD and others)
    let positionWeight = 10;
    if (p.position === Position.FWD) positionWeight = 50; 
    else if (p.position === Position.MID) positionWeight = 25; 
    else if (p.position === Position.DEF) positionWeight = 8; 

    // Rating Factor: Linear instead of exponential to allow variance
    // A 90 rating adds 30 points. A 70 rating adds 10 points.
    const ratingFactor = Math.max(0, p.rating - 60);
    
    // Chaos Factor: Random luck for this specific goal calculation
    // This allows a random defender to occasionally get a massive temporary boost (e.g., header from corner)
    const randomLuck = Math.floor(Math.random() * 25);

    const totalWeight = Math.floor(positionWeight + ratingFactor + randomLuck);
    
    // Add to pool
    for(let i=0; i<totalWeight; i++) weightedList.push(p);
  });

  // Fallback to first player if list empty (shouldn't happen)
  return weightedList[Math.floor(Math.random() * weightedList.length)] || players[0];
};

export const pickAssister = (players: Player[], scorerId: string): Player | undefined => {
  // 40% of goals are unassisted (solo run, rebound, penalty, mistake)
  if (Math.random() < 0.40) return undefined; 
  
  const candidates = players.filter(p => p.id !== scorerId && p.position !== Position.GK);
  if (candidates.length === 0) return undefined;
  
  const weightedList: Player[] = [];
  candidates.forEach(p => {
    let weight = 5;
    // Midfielders are the engines
    if (p.position === Position.MID) weight = 45;
    else if (p.position === Position.FWD) weight = 25; // Wingers/Strikers linking up
    else if (p.position === Position.DEF) weight = 15; // Fullbacks crossing

    const pasStat = p.stats ? p.stats.pas : 70;
    const passingBonus = Math.max(0, pasStat - 60);
    
    // Add randomness
    const randomLuck = Math.floor(Math.random() * 15);

    const totalWeight = Math.floor(weight + passingBonus + randomLuck);

    for(let i=0; i<totalWeight; i++) weightedList.push(p);
  });
  
  return weightedList[Math.floor(Math.random() * weightedList.length)];
};

export const simulateMatchResult = (home: Team, away: Team, week: number): { homeScore: number, awayScore: number, events: MatchEvent[] } => {
  // 1. Calculate Team Power
  const homeForm = 0.9 + Math.random() * 0.2; // 0.9 to 1.1
  const awayForm = 0.85 + Math.random() * 0.2; 
  const homeAdvantage = 1.15; // Significant home advantage

  const homeAtt = home.strengthAttack * homeForm * homeAdvantage;
  const homeDef = home.strengthDefense * homeForm * homeAdvantage;
  const awayAtt = away.strengthAttack * awayForm;
  const awayDef = away.strengthDefense * awayForm;

  // 2. Determine xG (Expected Goals)
  // Higher Attack vs Lower Defense = More Goals
  const homeXG = (homeAtt / awayDef) * 1.35; 
  const awayXG = (awayAtt / homeDef) * 1.05;

  // 3. Convert xG to Actual Goals using randomized Poisson-like approximation
  const calculateGoals = (xg: number) => {
      let goals = 0;
      // Loop represents chances created. 
      // A stronger team creates more chances (e.g., 6-12).
      const chances = 6 + Math.floor(Math.random() * 6); 
      const conversionRate = xg / 8; // Normalize xG to a per-chance probability

      for(let i=0; i<chances; i++) {
          if(Math.random() < conversionRate) goals++;
      }
      return goals;
  };

  const homeGoals = calculateGoals(homeXG);
  const awayGoals = calculateGoals(awayXG);

  // 4. Generate Events
  const events: MatchEvent[] = [];
  
  // Home Goals
  for (let i = 0; i < homeGoals; i++) {
    const scorer = pickPlayerForGoal(home.players);
    const assister = pickAssister(home.players, scorer.id);
    const minute = Math.floor(Math.random() * 90) + 1;
    events.push({ minute, type: 'GOAL', teamId: home.id, playerId: scorer.id, assistId: assister?.id, description: `GOAL! ${scorer.name}` });
  }
  
  // Away Goals
  for (let i = 0; i < awayGoals; i++) {
    const scorer = pickPlayerForGoal(away.players);
    const assister = pickAssister(away.players, scorer.id);
    const minute = Math.floor(Math.random() * 90) + 1;
    events.push({ minute, type: 'GOAL', teamId: away.id, playerId: scorer.id, assistId: assister?.id, description: `GOAL! ${scorer.name}` });
  }

  // Sort events chronologically
  events.sort((a, b) => a.minute - b.minute);
  
  return { homeScore: homeGoals, awayScore: awayGoals, events };
};

// --- MARKET SIMULATION ---

export const simulateTransferMarket = (
    teams: Team[], 
    currentWeek: number, 
    userTeamId: string
): { 
    updatedTeams: Team[], 
    newOffers: IncomingOffer[], 
    newTransfers: TransferRecord[],
    newNews: NewsItem[]
} => {
    let updatedTeams = [...teams];
    const newOffers: IncomingOffer[] = [];
    const newTransfers: TransferRecord[] = [];
    const newNews: NewsItem[] = [];

    const userTeam = updatedTeams.find(t => t.id === userTeamId);
    if (!userTeam) return { updatedTeams, newOffers, newTransfers, newNews };

    // 1. AI -> User Offers (30% chance per week)
    if (Math.random() < 0.30) {
        // Pick a player from User Team
        // Higher chance if listed or high form
        const candidates = userTeam.players.filter(p => p.transferStatus !== TransferStatus.UNTOUCHABLE);
        if (candidates.length > 0) {
            // Sort by likelihood: Listed > High Rating > Random
            candidates.sort((a, b) => {
                if (a.transferStatus === TransferStatus.LISTED) return -1;
                if (b.transferStatus === TransferStatus.LISTED) return 1;
                return b.rating - a.rating;
            });
            
            // Take top 3 as pool, pick 1
            const poolSize = Math.min(candidates.length, 3);
            const targetPlayer = candidates[Math.floor(Math.random() * poolSize)];

            // Find a buyer with budget
            const potentialBuyers = updatedTeams.filter(t => t.id !== userTeamId && t.budget >= targetPlayer.marketValue);
            
            if (potentialBuyers.length > 0 && targetPlayer) {
                const buyer = potentialBuyers[Math.floor(Math.random() * potentialBuyers.length)];
                
                // Calculate Offer Amount (Market Value +/- 10%)
                const variance = 0.9 + Math.random() * 0.2;
                const amount = Math.floor(targetPlayer.marketValue * variance);

                newOffers.push({
                    id: Date.now().toString(),
                    playerId: targetPlayer.id,
                    fromTeamId: buyer.id,
                    amount: amount,
                    week: currentWeek
                });
            }
        }
    }

    // 2. AI -> AI Transfers (Simulate 1-2 transactions per week)
    const transfersToSimulate = Math.floor(Math.random() * 2); // 0 or 1 per week mostly
    
    for (let i = 0; i < transfersToSimulate; i++) {
        // Pick Seller (Not User)
        const sellers = updatedTeams.filter(t => t.id !== userTeamId && t.players.length > 18); // Ensure squad depth
        if (sellers.length === 0) continue;
        const seller = sellers[Math.floor(Math.random() * sellers.length)];

        // Pick Player to Sell
        const sellablePlayers = seller.players.filter(p => p.transferStatus !== TransferStatus.UNTOUCHABLE);
        if (sellablePlayers.length === 0) continue;
        const player = sellablePlayers[Math.floor(Math.random() * sellablePlayers.length)];

        // Pick Buyer (Not User, Not Seller, Has Budget)
        const buyers = updatedTeams.filter(t => t.id !== userTeamId && t.id !== seller.id && t.budget >= player.marketValue);
        if (buyers.length === 0) continue;
        const buyer = buyers[Math.floor(Math.random() * buyers.length)];

        // EXECUTE TRANSFER
        const fee = player.marketValue;
        
        // Remove from Seller
        seller.players = seller.players.filter(p => p.id !== player.id);
        seller.budget += fee;

        // Add to Buyer
        player.teamId = buyer.id;
        player.contractYears = 3;
        player.isStarter = Math.random() > 0.3; // 70% chance to start
        buyer.players.push(player);
        buyer.budget -= fee;

        // Record
        newTransfers.push({
            id: `tr_${Date.now()}_${i}`,
            playerId: player.id,
            playerName: player.name,
            rating: player.rating,
            fromTeamId: seller.id,
            toTeamId: buyer.id,
            amount: fee,
            week: currentWeek
        });

        // News (Only for big transfers > 40M or 84+ rating)
        if (fee > 40 || player.rating >= 84) {
            newNews.push({
                id: `news_${Date.now()}_${i}`,
                week: currentWeek,
                headline: "Blockbuster Transfer!",
                content: `${player.name} has moved from ${seller.name} to ${buyer.name} for a fee of €${fee}M.`,
                source: 'Transfer Market'
            });
        }
    }

    return { updatedTeams, newOffers, newTransfers, newNews };
};
