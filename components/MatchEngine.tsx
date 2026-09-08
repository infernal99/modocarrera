
import React, { useState, useEffect, useRef } from 'react';
import { Team, Match, MatchEvent, Player, Position } from '../types';
import { pickPlayerForGoal, pickAssister } from '../services/seasonService';
import { Play, FastForward, Pause, Timer, Flag, CircleDot, Trophy, Footprints, MapPin, SkipForward, ArrowLeftRight, X, UserMinus, UserPlus, BarChart2, Activity, TrendingUp } from 'lucide-react';

interface Props {
  match: Match;
  homeTeam: Team;
  awayTeam: Team;
  onMatchComplete: (match: Match) => void;
}

interface PlayerEntity extends Player {
  x: number;
  y: number;
  roleX: number;
  roleY: number;
  noiseOffset: number;
}

// Internal tracker for granular stats
interface LivePlayerStats {
    goals: number;
    assists: number;
    shots: number;
    passesAttempted: number;
    passesCompleted: number;
    tackles: number;
    dribbles: number;
}

interface PlayerMatchStats extends LivePlayerStats {
    id: string;
    name: string;
    position: Position;
    rating: string;
    teamId: string; // Add teamId to distinguish colors
    isMotm?: boolean;
    isStarter: boolean;
}

const getContrastYIQ = (hexcolor: string) => {
  const hex = hexcolor.replace('#', '');
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);
  const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
  return yiq >= 128 ? '#000000' : '#ffffff';
};

export const MatchEngine: React.FC<Props> = ({ match, homeTeam, awayTeam, onMatchComplete }) => {
  // Game State
  const [minute, setMinute] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [gameSpeedMultiplier, setGameSpeedMultiplier] = useState(1);
  const [showGoalMessage, setShowGoalMessage] = useState(false);
  const [goalDetails, setGoalDetails] = useState<{scorer: string, assist?: string} | null>(null);
  
  // Subs State
  const [showSubsModal, setShowSubsModal] = useState(false);
  const [subsUsed, setSubsUsed] = useState(0);
  const [selectedFieldPlayer, setSelectedFieldPlayer] = useState<string | null>(null);
  const [selectedBenchPlayer, setSelectedBenchPlayer] = useState<string | null>(null);
  
  // Stats State
  const [showStatsModal, setShowStatsModal] = useState(false);
  const [finalPlayerStats, setFinalPlayerStats] = useState<{ home: PlayerMatchStats[], away: PlayerMatchStats[] } | null>(null);
  const [statsTab, setStatsTab] = useState<'home' | 'away'>('home');

  // Real-time Ratings State
  const [topPerformers, setTopPerformers] = useState<PlayerMatchStats[]>([]);

  const [homeScore, setHomeScore] = useState(0);
  const [awayScore, setAwayScore] = useState(0);
  const [events, setEvents] = useState<MatchEvent[]>([]);
  const [lastAction, setLastAction] = useState<string>("Kick off!");

  // Render State
  const [ball, setBall] = useState({ x: 50, y: 50 });
  const [homePlayers, setHomePlayers] = useState<PlayerEntity[]>([]);
  const [awayPlayers, setAwayPlayers] = useState<PlayerEntity[]>([]);
  
  // Stats Ref (Source of truth for summing)
  const statsRef = useRef<Record<string, LivePlayerStats>>({});
  const lastRatingUpdateRef = useRef<number>(0);

  // Logic State
  const gameState = useRef({
    ball: { x: 50, y: 50, ownerId: null as string | null, targetX: 50, targetY: 50, isMoving: false },
    lastPossessorId: null as string | null, // To track assists
    homePlayers: [] as PlayerEntity[],
    awayPlayers: [] as PlayerEntity[],
    phase: 'KICKOFF' as 'KICKOFF' | 'PLAY' | 'GOAL_CELEBRATION' | 'RESETTING' | 'GOAL_KICK',
    possessionTeam: 'home' as 'home' | 'away',
    minute: 0,
    timeAccumulator: 0,
    decisionAccumulator: 0,
    resetTimer: 0,
    hasCalculatedStats: false
  });

  // How many "does the ball carrier do something" decisions happen per simulated
  // game-minute. Kept independent of the render frame rate (see animate()) so
  // shot/pass volume — and therefore the final scoreline — reflects team quality
  // instead of how many animation frames a device happens to render.
  const DECISIONS_PER_MINUTE = 2.2;

  const requestRef = useRef<number>(0);
  const lastFrameTimeRef = useRef<number | null>(null);
  const matchRef = useRef<Match>({ ...match, events: [], homeScore: 0, awayScore: 0 });
  const eventListRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (eventListRef.current) {
      eventListRef.current.scrollTop = eventListRef.current.scrollHeight;
    }
  }, [events]);

  // --- Initialization ---
  useEffect(() => {
    // Initialize Stats Map for everyone
    const allPlayers = [...homeTeam.players, ...awayTeam.players];
    allPlayers.forEach(p => {
        statsRef.current[p.id] = {
            goals: 0, assists: 0, shots: 0, passesAttempted: 0, passesCompleted: 0, tackles: 0, dribbles: 0
        };
    });

    const setupFormation = (team: Team, isHome: boolean) => {
      const players = team.players.filter(p => p.isStarter); 
      // Fallback if not enough starters, take best available
      if (players.length < 11) {
          const others = team.players.filter(p => !p.isStarter).sort((a,b) => b.rating - a.rating);
          players.push(...others.slice(0, 11 - players.length));
      }

      const gk = players.find(p => p.position === Position.GK) || players[0];
      const defs = players.filter(p => p.position === Position.DEF);
      const mids = players.filter(p => p.position === Position.MID);
      const fwds = players.filter(p => p.position === Position.FWD);
      
      const entities: PlayerEntity[] = [];

      const distributeY = (index: number, total: number) => {
          if (total === 1) return 50;
          return 10 + (80 / (total - 1)) * index; 
      };

      // GK - Start closer to goal line
      entities.push({ 
        ...gk, x: isHome ? 5 : 95, y: 50, roleX: isHome ? 5 : 95, roleY: 50, noiseOffset: Math.random() * 100
      });

      // Defenders
      defs.forEach((p, i) => {
        const y = distributeY(i, defs.length);
        const x = isHome ? 25 : 75;
        entities.push({ ...p, x, y, roleX: x, roleY: y, noiseOffset: Math.random() * 100 });
      });

      // Mids
      mids.forEach((p, i) => {
        const y = distributeY(i, mids.length);
        const x = isHome ? 50 : 50;
        entities.push({ ...p, x, y, roleX: x, roleY: y, noiseOffset: Math.random() * 100 });
      });

      // Fwds
      fwds.forEach((p, i) => {
        const y = distributeY(i, fwds.length);
        const x = isHome ? 75 : 25;
        entities.push({ ...p, x, y, roleX: x, roleY: y, noiseOffset: Math.random() * 100 });
      });
      
      return entities;
    };

    const h = setupFormation(homeTeam, true);
    const a = setupFormation(awayTeam, false);

    setHomePlayers(h);
    setAwayPlayers(a);
    gameState.current.homePlayers = h;
    gameState.current.awayPlayers = a;
    
    gameState.current.ball.ownerId = h.find(p => p.position === Position.FWD)?.id || h[0].id;
    gameState.current.lastPossessorId = null; 
    setBall({ x: 50, y: 50 });

  }, [homeTeam, awayTeam]);

  // --- Helpers to Update Stats ---
  const updateStat = (playerId: string, stat: keyof LivePlayerStats, value: number = 1) => {
      if (statsRef.current[playerId]) {
          statsRef.current[playerId][stat] += value;
      }
  };

  // --- Logic: Substitutions ---
  const openSubsModal = () => {
      setIsPlaying(false);
      setShowSubsModal(true);
      setSelectedFieldPlayer(null);
      setSelectedBenchPlayer(null);
  };

  const performSubstitution = () => {
      if (!selectedFieldPlayer || !selectedBenchPlayer) return;
      if (subsUsed >= 5) {
          alert("Maximum substitutions (5) used.");
          return;
      }

      const benchPlayer = homeTeam.players.find(p => p.id === selectedBenchPlayer);
      if (!benchPlayer) return;

      // Initialize stats for bench player if not present
      if (!statsRef.current[benchPlayer.id]) {
        statsRef.current[benchPlayer.id] = { goals: 0, assists: 0, shots: 0, passesAttempted: 0, passesCompleted: 0, tackles: 0, dribbles: 0 };
      }

      // Update State Refs
      const newHomePlayers = gameState.current.homePlayers.map(p => {
          if (p.id === selectedFieldPlayer) {
              // Create new entity for the sub, inheriting position data
              return {
                  ...benchPlayer,
                  x: p.x,
                  y: p.y,
                  roleX: p.roleX,
                  roleY: p.roleY,
                  noiseOffset: p.noiseOffset
              } as PlayerEntity;
          }
          return p;
      });

      gameState.current.homePlayers = newHomePlayers;
      setHomePlayers(newHomePlayers);
      setSubsUsed(prev => prev + 1);
      setShowSubsModal(false);
      
      const pOut = homeTeam.players.find(p => p.id === selectedFieldPlayer);
      setLastAction(`SUB: ${benchPlayer.name} IN, ${pOut?.name} OUT`);
      
      // Log event
      const evt: MatchEvent = {
          minute: minute,
          type: 'MISS', 
          description: `SUB: ${benchPlayer.name} replaces ${pOut?.name}`
      };
      setEvents(prev => [evt, ...prev]);
  };

  // --- Shared Logic: Calculate Ratings (Used for Live & Final) ---
  const calculatePlayerRatings = (scoreFor: number, scoreAgainst: number, teamId: string, teamPlayers: Player[]): PlayerMatchStats[] => {
      return teamPlayers.map(p => {
          const s = statsRef.current[p.id];
          if (!s) return null; // Should not happen

          // Rating Algorithm
          let rating = 6.0;
          
          rating += (s.goals * 1.5);
          rating += (s.assists * 1.0);
          rating += (s.shots * 0.2);
          rating += (s.passesCompleted * 0.05); // Boosted for live feedback
          rating += (s.tackles * 0.3);
          rating += (s.dribbles * 0.1);

          const passesMissed = s.passesAttempted - s.passesCompleted;
          rating -= (passesMissed * 0.05);

          if (scoreFor > scoreAgainst) rating += 0.2;
          if (scoreFor < scoreAgainst) rating -= 0.1;

          rating = Math.max(3.0, Math.min(10.0, rating));
          
          return {
              id: p.id,
              name: p.name,
              position: p.position,
              rating: rating.toFixed(1),
              teamId: teamId,
              isStarter: p.isStarter,
              ...s
          };
      }).filter(Boolean) as PlayerMatchStats[];
  };


  // --- Logic: Post Match Stats ---
  const calculateFinalStats = () => {
      if (gameState.current.hasCalculatedStats) return;
      
      const homeStats = calculatePlayerRatings(homeScore, awayScore, homeTeam.id, homeTeam.players);
      const awayStats = calculatePlayerRatings(awayScore, homeScore, awayTeam.id, awayTeam.players);
      
      // Filter only those who played for final display
      const playedHome = homeStats.filter(p => p.passesAttempted > 0 || p.tackles > 0 || p.isStarter);
      const playedAway = awayStats.filter(p => p.passesAttempted > 0 || p.tackles > 0 || p.isStarter);

      playedHome.sort((a,b) => parseFloat(b.rating) - parseFloat(a.rating));
      playedAway.sort((a,b) => parseFloat(b.rating) - parseFloat(a.rating));

      // Award MOTM
      const allStats = [...playedHome, ...playedAway];
      allStats.sort((a,b) => parseFloat(b.rating) - parseFloat(a.rating));
      if (allStats.length > 0) allStats[0].isMotm = true;

      setFinalPlayerStats({ home: playedHome, away: playedAway });
      gameState.current.hasCalculatedStats = true;
  };

  // --- Logic: Live Stats Update (Throttled) ---
  const updateLiveStats = () => {
      const now = Date.now();
      if (now - lastRatingUpdateRef.current > 1000) { // Update every 1s
          const homeStats = calculatePlayerRatings(homeScore, awayScore, homeTeam.id, gameState.current.homePlayers);
          const awayStats = calculatePlayerRatings(awayScore, homeScore, awayTeam.id, gameState.current.awayPlayers);
          
          const allActive = [...homeStats, ...awayStats];
          // Sort by rating desc
          allActive.sort((a,b) => parseFloat(b.rating) - parseFloat(a.rating));
          
          setTopPerformers(allActive.slice(0, 5));
          lastRatingUpdateRef.current = now;
      }
  };


  // --- Game Loop ---
  const animate = (now: number) => {
    const state = gameState.current;

    // Real elapsed time since the last frame. Using the rAF timestamp (instead of
    // assuming a fixed 16.6ms/frame) keeps match pacing and decision frequency
    // consistent regardless of the device's actual refresh rate or hiccups.
    const last = lastFrameTimeRef.current ?? now;
    const dt = Math.min(now - last, 100); // clamp so a backgrounded tab can't fast-forward
    lastFrameTimeRef.current = now;

    if (state.phase === 'PLAY') {
      // EXACT TIMING CALCULATION
      // Normal: 2 minutes = 120,000ms total. 120,000 / 90 mins = 1333.33ms per game minute.
      // Fast: 1 minute = 60,000ms total. 60,000 / 90 mins = 666.66ms per game minute.
      const msPerGameMinute = gameSpeedMultiplier === 2 ? 666.66 : 1333.33;

      state.timeAccumulator += dt;

      if (state.timeAccumulator >= msPerGameMinute) {
         state.timeAccumulator -= msPerGameMinute; // Preserve remainder for precision
         state.minute += 1;
         setMinute(state.minute);

         if (state.minute >= 90) {
           setIsPlaying(false);
           setLastAction("FULL TIME");
           calculateFinalStats();
           return;
         }
      }

      // The ball carrier only "decides" (shoot/pass/dribble) a bounded number of
      // times per simulated minute, not once per rendered frame. This is what
      // keeps shot counts and final scorelines realistic and tied to team
      // strength instead of to how fast the browser can render.
      const msPerDecision = msPerGameMinute / DECISIONS_PER_MINUTE;
      state.decisionAccumulator += dt;
      let decisionGuard = 0;
      while (state.decisionAccumulator >= msPerDecision && decisionGuard < 5) {
          state.decisionAccumulator -= msPerDecision;
          resolveBallCarrierDecision(state);
          decisionGuard++;
      }

      // Update Live Ratings during play
      updateLiveStats();
    }

    updatePhysics(dt);

    setBall({ x: state.ball.x, y: state.ball.y });
    setHomePlayers([...state.homePlayers]);
    setAwayPlayers([...state.awayPlayers]);

    if (isPlaying) {
      requestRef.current = requestAnimationFrame(animate);
    }
  };

  useEffect(() => {
    if (isPlaying) {
      lastFrameTimeRef.current = null;
      requestRef.current = requestAnimationFrame(animate);
    } else {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    }
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [isPlaying, gameSpeedMultiplier]);


  const updatePhysics = (dt: number) => {
    const state = gameState.current;

    if (state.phase === 'GOAL_CELEBRATION') {
        state.resetTimer += 1;
        [...state.homePlayers, ...state.awayPlayers].forEach(p => {
             if (p.id === state.ball.ownerId) { 
                 p.y += Math.sin(state.resetTimer * 0.5) * 0.5;
             }
        });
        if (state.resetTimer > 180) { 
            state.phase = 'RESETTING';
            setShowGoalMessage(false);
            setGoalDetails(null);
            state.ball.x = 50; state.ball.y = 50; state.ball.isMoving = false; state.ball.ownerId = null;
        }
        return;
    }

    if (state.phase === 'RESETTING') {
        let allInPosition = true;
        const resetSpeed = 0.05;
        const moveBack = (p: PlayerEntity) => {
            const dx = p.roleX - p.x; const dy = p.roleY - p.y;
            p.x += dx * resetSpeed; p.y += dy * resetSpeed;
            if (Math.abs(dx) > 1 || Math.abs(dy) > 1) allInPosition = false;
        };
        state.homePlayers.forEach(moveBack);
        state.awayPlayers.forEach(moveBack);

        if (allInPosition) {
            state.phase = 'PLAY'; state.resetTimer = 0; setLastAction("Match Resumed");
            const givingTeam = state.possessionTeam === 'home' ? state.awayPlayers : state.homePlayers;
            const taker = givingTeam.find((p: PlayerEntity) => p.position === Position.FWD) || givingTeam[0];
            state.ball.ownerId = taker.id; state.lastPossessorId = null; 
        }
        return;
    }

    // Ball Logic
    if (state.ball.isMoving) {
        const dx = state.ball.targetX - state.ball.x;
        const dy = state.ball.targetY - state.ball.y;
        state.ball.x += dx * 0.15;
        state.ball.y += dy * 0.15;

        if (Math.abs(dx) < 1 && Math.abs(dy) < 1) {
            state.ball.isMoving = false;
            if (state.ball.ownerId) {
                const owner = [...state.homePlayers, ...state.awayPlayers].find(p => p.id === state.ball.ownerId);
                if (owner) { state.ball.x = owner.x; state.ball.y = owner.y; }
            }
        }
    } else if (state.ball.ownerId) {
        const owner = [...state.homePlayers, ...state.awayPlayers].find(p => p.id === state.ball.ownerId);
        if (owner) {
            state.ball.x = owner.x; state.ball.y = owner.y;
        } else {
            assignNearestPlayerToBall(state);
        }
    } else {
        assignNearestPlayerToBall(state);
    }
    movePlayers(state, dt);
  };

  // Called on a fixed cadence (see DECISIONS_PER_MINUTE in animate()), not once
  // per rendered frame, so the ball carrier's chance to shoot/pass/dribble stays
  // bounded and meaningful regardless of device frame rate.
  const resolveBallCarrierDecision = (state: any) => {
      if (!state.ball.ownerId || state.ball.isMoving) return;
      const owner = [...state.homePlayers, ...state.awayPlayers].find((p: PlayerEntity) => p.id === state.ball.ownerId);
      if (!owner) return;
      processPlayerDecision(owner, state);
  };

  const assignNearestPlayerToBall = (state: any) => {
     let minDist = 1000;
     let nearestId = null;
     let nearestTeam = null;

     [...state.homePlayers, ...state.awayPlayers].forEach(p => {
        const d = Math.sqrt(Math.pow(p.x - state.ball.x, 2) + Math.pow(p.y - state.ball.y, 2));
        if (d < minDist) {
           minDist = d; nearestId = p.id;
           nearestTeam = state.homePlayers.find((hp: PlayerEntity) => hp.id === p.id) ? 'home' : 'away';
        }
     });

     if (nearestId) {
        // Recovery Stat
        if (state.possessionTeam !== nearestTeam) {
             updateStat(nearestId, 'tackles');
        }
        state.ball.ownerId = nearestId;
        state.lastPossessorId = null;
        state.possessionTeam = nearestTeam;
        setLastAction(`${state.possessionTeam === 'home' ? homeTeam.shortName : awayTeam.shortName} regain possession.`);
     }
  };

  const processPlayerDecision = (player: PlayerEntity, state: any) => {
    const isHome = state.homePlayers.some((p: PlayerEntity) => p.id === player.id);
    const attackDir = isHome ? 1 : -1;
    const distToGoal = Math.abs((isHome ? 100 : 0) - player.x);
    const myTeam = isHome ? homeTeam : awayTeam;
    const oppTeam = isHome ? awayTeam : homeTeam;

    // Dribble flourish stat (cosmetic flavor for the stats sheet)
    if (Math.random() < 0.12) updateStat(player.id, 'dribbles');

    // These probabilities are per-decision (a handful of times per simulated
    // minute — see DECISIONS_PER_MINUTE), not per rendered frame, so they can be
    // tuned directly against how many shots/goals a real match should have.
    const shootRange = player.rating > 85 ? 30 : 24;
    if (distToGoal < shootRange) {
        const shootWillingness = Math.min(0.6, 0.22 + Math.max(0, player.rating - 72) * 0.012);
        if (Math.random() < shootWillingness) {
            handleShoot(player, isHome, state);
            return;
        }
    }

    const teammates = isHome ? state.homePlayers : state.awayPlayers;
    const forwardTeammates = teammates.filter((t: PlayerEntity) => t.id !== player.id && (isHome ? t.x > player.x : t.x < player.x));
    const passChance = 0.55 + Math.max(0, (player.stats?.pas ?? 70) - 70) * 0.004;

    if (forwardTeammates.length > 0 && Math.random() < passChance) {
       const receiver = forwardTeammates[Math.floor(Math.random() * forwardTeammates.length)];
       state.lastPossessorId = player.id;
       state.ball.ownerId = receiver.id;
       state.ball.isMoving = true;
       state.ball.targetX = receiver.x;
       state.ball.targetY = receiver.y;
       setLastAction(`${player.name} passes to ${receiver.name}`);

       updateStat(player.id, 'passesAttempted');
       updateStat(player.id, 'passesCompleted'); // Assume success for visual flow, interception handles failure stats implicitly by not rewarding
       return;
    }

    // Carry the ball forward a step (this only happens a couple of times a
    // minute now, so the step is bigger than the old per-frame nudge).
    player.x += 3 * attackDir;
    player.y += (Math.random() - 0.5) * 6;
    player.y = Math.max(5, Math.min(95, player.y));
    player.x = Math.max(3, Math.min(97, player.x));

    // The chance of losing the ball while dribbling scales with the gap between
    // this player's own quality and the OPPONENT's defensive strength — a weak
    // side trying to carry the ball past a strong defense should cough it up
    // far more often than a strong side dribbling past a weak one. This is the
    // main lever that makes match difficulty actually reflect team strength.
    const pressure = (oppTeam.strengthDefense - myTeam.strengthAttack) * 0.006;
    let dropChance = 0.16 + pressure - ((player.rating - 60) * 0.0018);
    if (isHome) dropChance *= 0.92; // small home comfort
    dropChance = Math.max(0.04, Math.min(0.55, dropChance));

    if (Math.random() < dropChance) {
       state.ball.ownerId = null; state.lastPossessorId = null;
       state.possessionTeam = isHome ? 'away' : 'home';
       setLastAction("Possession lost!");
       // Failed pass or dribble loss implicit
    }
  };

  const handleShoot = (player: PlayerEntity, isHome: boolean, state: any) => {
     updateStat(player.id, 'shots');

     const opponentGk = isHome 
        ? state.awayPlayers.find((p: PlayerEntity) => p.position === Position.GK) 
        : state.homePlayers.find((p: PlayerEntity) => p.position === Position.GK);
     
     const gkRating = opponentGk ? opponentGk.rating : 75;
     const shooterRating = player.rating;
     const myTeam = isHome ? homeTeam : awayTeam;
     const oppTeam = isHome ? awayTeam : homeTeam;

     // Individual shooter-vs-keeper duel, plus a team-strength term so the
     // overall quality gap (not just this one matchup) shapes the scoreline —
     // a big favorite should convert its chances far more often than a huge
     // underdog getting a rare sniff at goal.
     let goalChance = 0.26
        + ((shooterRating - gkRating) * 0.011)
        + ((myTeam.strengthAttack - oppTeam.strengthDefense) * 0.0035);
     if (isHome) goalChance *= 1.08;
     goalChance = Math.max(0.05, Math.min(0.75, goalChance));

     const roll = Math.random();
     const isGoal = roll < goalChance;
     const isSave = !isGoal && roll < (goalChance + 0.5);

     state.ball.ownerId = null; state.ball.isMoving = true;
     state.ball.targetX = isHome ? 102 : -2; state.ball.targetY = 45 + Math.random() * 10;

     if (isGoal) {
        updateStat(player.id, 'goals');
        if (state.lastPossessorId) updateStat(state.lastPossessorId, 'assists');

        setLastAction(`GOAL!!! ${player.name} scores!`);
        const assister = [...state.homePlayers, ...state.awayPlayers].find(p => p.id === state.lastPossessorId);
        
        setTimeout(() => {
            state.phase = 'GOAL_CELEBRATION'; state.resetTimer = 0;
            state.ball.ownerId = player.id; state.ball.isMoving = false;
            setGoalDetails({ scorer: player.name, assist: assister ? assister.name : undefined });
            setShowGoalMessage(true);
            
            if (isHome) setHomeScore(s => s + 1); else setAwayScore(s => s + 1);
            
            const evt: MatchEvent = {
                minute: state.minute, type: 'GOAL',
                teamId: isHome ? homeTeam.id : awayTeam.id, playerId: player.id, assistId: assister?.id,
                description: `GOAL! ${player.name}`
            };
            setEvents(prev => [evt, ...prev]);
            matchRef.current.events.push(evt);
        }, 300);
     } else if (isSave) {
        setLastAction(`Great save by ${opponentGk?.name || 'the keeper'}!`);
        if (opponentGk) {
             updateStat(opponentGk.id, 'tackles'); // Count save as "tackle/recovery" for rating
             state.ball.targetX = opponentGk.x; state.ball.targetY = opponentGk.y;
             setTimeout(() => { state.ball.ownerId = opponentGk.id; state.lastPossessorId = opponentGk.id; state.possessionTeam = isHome ? 'away' : 'home'; }, 600);
        }
     } else {
        setLastAction(`Shot by ${player.name} goes wide.`);
        setTimeout(() => {
           const gk = isHome ? state.awayPlayers[0] : state.homePlayers[0];
           state.ball.x = gk.x; state.ball.y = gk.y; state.ball.ownerId = gk.id; state.lastPossessorId = gk.id; state.ball.isMoving = false;
           state.possessionTeam = isHome ? 'away' : 'home';
        }, 1000);
     }
  };

  const movePlayers = (state: any, dt: number) => {
    const ballX = state.ball.x;
    const time = Date.now();

    // 1. Calculate Offside Lines (2nd closest opponent to goal line)
    
    // For Home Team (Attacking -> 100):
    // Sort Away players by X descending (99, 90, 80...). 2nd is the line.
    const sortedAway = [...state.awayPlayers].sort((a: PlayerEntity, b: PlayerEntity) => b.x - a.x);
    const homeOffsideLine = sortedAway.length > 1 ? sortedAway[1].x : 100;

    // For Away Team (Attacking -> 0):
    // Sort Home players by X ascending (1, 10, 20...). 2nd is the line.
    const sortedHome = [...state.homePlayers].sort((a: PlayerEntity, b: PlayerEntity) => a.x - b.x);
    const awayOffsideLine = sortedHome.length > 1 ? sortedHome[1].x : 0;

    const updateEntity = (p: PlayerEntity, teamName: 'home' | 'away') => {
      if (p.id === state.ball.ownerId) return; // Ball carrier moves via input/decision not formation flow
      
      const isHome = teamName === 'home';
      const isAttacking = state.possessionTeam === teamName;
      
      // Dynamic Flow based on Ball Position
      // If ball is at 50, flow is 0.
      // If ball is at 90 (Home Attacking deep), flow moves everyone right.
      let flow = (ballX - 50) * 0.6; // Reduced flow multiplier to keep shape better

      // Base target
      let targetX = p.roleX + flow;
      let targetY = p.roleY;

      // Tactical Adjustments
      if (isHome) {
          if (isAttacking) {
              // Attack Adjustments
              if (p.position === Position.DEF) targetX = Math.min(60, targetX + 10); // High line but not too high
              if (p.position === Position.FWD) targetX += 15;
          } else {
              // Defense Adjustments
              if (p.position === Position.DEF) targetX -= 5; // Drop deep
              if (p.position === Position.FWD) targetX = Math.max(30, targetX - 10); // Come back to help/counter
          }

          // Offside Check for Home FWD/MID
          if (p.position === Position.FWD || p.position === Position.MID) {
               // Must be behind offside line OR behind ball
               // The effective line is max(homeOffsideLine, ballX) - tiny buffer
               const limitX = Math.max(ballX, homeOffsideLine) - 2;
               if (targetX > limitX) targetX = limitX;
          }

      } else {
          // Away Team (Attacking Left <- 0)
          if (isAttacking) {
              if (p.position === Position.DEF) targetX = Math.max(40, targetX - 10);
              if (p.position === Position.FWD) targetX -= 15;
          } else {
               if (p.position === Position.DEF) targetX += 5;
               if (p.position === Position.FWD) targetX = Math.min(70, targetX + 10);
          }

          // Offside Check for Away
          if (p.position === Position.FWD || p.position === Position.MID) {
              // Min allowable X = min(ballX, awayOffsideLine) + 2
              const limitX = Math.min(ballX, awayOffsideLine) + 2;
              if (targetX < limitX) targetX = limitX;
          }
      }

      // GK Specifics
      if (p.position === Position.GK) {
          if (isHome) targetX = Math.min(15, Math.max(2, 5 + (ballX * 0.1))); 
          else targetX = Math.max(85, Math.min(98, 95 - ((100-ballX) * 0.1)));
          
          // Move Y slightly to follow ball
          targetY = 50 + (state.ball.y - 50) * 0.3;
      } else {
          // Subtle idle sway so players don't look frozen — slow and gentle
          // rather than the jittery, high-frequency wobble this had before.
          const uniqueTicker = (time / 3200) + p.noiseOffset;
          targetX += Math.sin(uniqueTicker) * 1;
          targetY += Math.cos(uniqueTicker * 0.8) * 1.5;
      }

      // Hard Clamping — kept a bit inside the pitch markings so tokens never
      // visually clip the boundary lines drawn around the field.
      targetX = Math.max(3, Math.min(97, targetX));
      targetY = Math.max(4, Math.min(96, targetY));

      // Frame-rate independent easing: convert the old "move X% of the gap
      // per frame" feel into a per-second rate so movement looks identical
      // at 30fps, 60fps or 144fps instead of speeding up/slowing down with
      // the device's refresh rate.
      const ratePerSecond = p.position === Position.GK ? 1.1 : 1.4;
      const factor = 1 - Math.exp(-ratePerSecond * (dt / 1000));
      p.x += (targetX - p.x) * factor;
      p.y += (targetY - p.y) * factor;
    };

    state.homePlayers.forEach((p: PlayerEntity) => updateEntity(p, 'home'));
    state.awayPlayers.forEach((p: PlayerEntity) => updateEntity(p, 'away'));

    // Gentle separation pass so teammates never render stacked on top of each
    // other — two independent player-movement rules can otherwise converge on
    // nearly the same spot, which read as a visual glitch.
    const allEntities = [...state.homePlayers, ...state.awayPlayers];
    const minDist = 3.2;
    for (let i = 0; i < allEntities.length; i++) {
        for (let j = i + 1; j < allEntities.length; j++) {
            const a = allEntities[i], b = allEntities[j];
            if (a.id === state.ball.ownerId || b.id === state.ball.ownerId) continue;
            const dx = b.x - a.x, dy = b.y - a.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist > 0 && dist < minDist) {
                const push = (minDist - dist) / 2;
                const nx = dx / dist, ny = dy / dist;
                a.x -= nx * push; a.y -= ny * push;
                b.x += nx * push; b.y += ny * push;
            }
        }
    }
  };

  const handleSkipToResult = () => {
    setIsPlaying(false);
    const remainingMinutes = 90 - gameState.current.minute;
    if (remainingMinutes <= 0) { handleFinish(); return; }

    const homeStr = homeTeam.strengthAttack - awayTeam.strengthDefense;
    const awayStr = awayTeam.strengthAttack - homeTeam.strengthDefense;
    const homeProb = (0.01 + (homeStr * 0.0005)) * 1.1;
    const awayProb = 0.01 + (awayStr * 0.0005);

    let simHomeScore = homeScore;
    let simAwayScore = awayScore;
    let currentMin = gameState.current.minute;
    const newEvents = [...events];

    // Helper: Simulate stats for skip duration
    const simulateStats = (minutes: number) => {
        const allPlayers = [...homeTeam.players, ...awayTeam.players]; // Use team.players to include subs if needed, but safe to use state players for active
        
        // Use current active players for sim stats
        const activeHome = gameState.current.homePlayers;
        const activeAway = gameState.current.awayPlayers;

        [...activeHome, ...activeAway].forEach(p => {
             // Random stats based on position per 10 mins
             const cycles = minutes / 10;
             if (p.position === Position.MID) {
                 updateStat(p.id, 'passesAttempted', Math.floor(Math.random() * 5 * cycles));
                 updateStat(p.id, 'passesCompleted', Math.floor(Math.random() * 4 * cycles));
                 updateStat(p.id, 'tackles', Math.floor(Math.random() * 1 * cycles));
             } else if (p.position === Position.DEF) {
                 updateStat(p.id, 'passesAttempted', Math.floor(Math.random() * 3 * cycles));
                 updateStat(p.id, 'passesCompleted', Math.floor(Math.random() * 3 * cycles));
                 updateStat(p.id, 'tackles', Math.floor(Math.random() * 2 * cycles));
             } else if (p.position === Position.FWD) {
                 updateStat(p.id, 'shots', Math.floor(Math.random() * 1.5 * cycles));
                 updateStat(p.id, 'dribbles', Math.floor(Math.random() * 2 * cycles));
                 updateStat(p.id, 'passesAttempted', Math.floor(Math.random() * 2 * cycles));
             } else {
                 // GK
                 updateStat(p.id, 'passesAttempted', Math.floor(Math.random() * 2 * cycles));
                 updateStat(p.id, 'tackles', Math.floor(Math.random() * 0.5 * cycles)); // Saves
             }
        });
    };

    simulateStats(remainingMinutes);

    for(let i=0; i<remainingMinutes; i++) {
        currentMin++;
        if (Math.random() < homeProb) {
            simHomeScore++;
            const scorer = pickPlayerForGoal(gameState.current.homePlayers);
            const assister = pickAssister(gameState.current.homePlayers, scorer.id);

            updateStat(scorer.id, 'goals');
            updateStat(scorer.id, 'shots');
            if(assister) updateStat(assister.id, 'assists');

            const evt: MatchEvent = { minute: currentMin, type: 'GOAL', teamId: homeTeam.id, playerId: scorer.id, assistId: assister?.id, description: `GOAL! ${scorer.name} (Sim)` };
            newEvents.unshift(evt); matchRef.current.events.push(evt);
        } else if (Math.random() < awayProb) {
            simAwayScore++;
            const scorer = pickPlayerForGoal(gameState.current.awayPlayers);
            const assister = pickAssister(gameState.current.awayPlayers, scorer.id);

            updateStat(scorer.id, 'goals');
            updateStat(scorer.id, 'shots');
            if(assister) updateStat(assister.id, 'assists');

            const evt: MatchEvent = { minute: currentMin, type: 'GOAL', teamId: awayTeam.id, playerId: scorer.id, assistId: assister?.id, description: `GOAL! ${scorer.name} (Sim)` };
            newEvents.unshift(evt); matchRef.current.events.push(evt);
        }
    }

    setHomeScore(simHomeScore); setAwayScore(simAwayScore); setMinute(90); setEvents(newEvents);
    setLastAction("Match Simulated to End"); gameState.current.minute = 90;
    setTimeout(() => { calculateFinalStats(); }, 100);
  };

  const handleFinish = () => {
    matchRef.current.homeScore = homeScore;
    matchRef.current.awayScore = awayScore;
    matchRef.current.isPlayed = true;
    onMatchComplete(matchRef.current);
  };

  const getPlayerName = (id?: string) => {
      if (!id) return '';
      const allPlayers = [...homeTeam.players, ...awayTeam.players];
      return allPlayers.find(p => p.id === id)?.name || 'Unknown';
  };

  const activeIds = homePlayers.map(p => p.id);
  const benchPlayers = homeTeam.players.filter(p => !activeIds.includes(p.id));

  const renderStatsModal = () => {
      if (!finalPlayerStats) return null;
      const stats = statsTab === 'home' ? finalPlayerStats.home : finalPlayerStats.away;
      const team = statsTab === 'home' ? homeTeam : awayTeam;

      return (
          <div className="absolute inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-slate-800 border border-slate-600 rounded-xl shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col max-h-[90%]">
                  <div className="p-4 border-b border-slate-700 flex justify-between items-center bg-slate-900">
                      <div className="flex items-center gap-4">
                          <h3 className="text-xl font-bold text-white flex items-center gap-2">
                              <BarChart2 className="text-emerald-400" /> Match Stats
                          </h3>
                          <div className="flex bg-slate-800 rounded-lg p-1">
                              <button onClick={() => setStatsTab('home')} className={`px-3 py-1 text-xs font-bold rounded ${statsTab === 'home' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}>{homeTeam.shortName}</button>
                              <button onClick={() => setStatsTab('away')} className={`px-3 py-1 text-xs font-bold rounded ${statsTab === 'away' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}>{awayTeam.shortName}</button>
                          </div>
                      </div>
                      <button onClick={() => setShowStatsModal(false)} className="text-slate-400 hover:text-white"><X /></button>
                  </div>
                  
                  <div className="flex-1 overflow-y-auto">
                      <table className="w-full text-left text-sm text-slate-300">
                          <thead className="bg-slate-700/50 text-slate-400 uppercase text-xs sticky top-0">
                              <tr>
                                  <th className="px-4 py-3">Player</th>
                                  <th className="px-2 py-3 text-center">Pos</th>
                                  <th className="px-2 py-3 text-center" title="Goals">G</th>
                                  <th className="px-2 py-3 text-center" title="Assists">A</th>
                                  <th className="px-2 py-3 text-center" title="Shots">Sh</th>
                                  <th className="px-2 py-3 text-center" title="Passes (Completed/Attempted)">Pas</th>
                                  <th className="px-2 py-3 text-center" title="Tackles/Recoveries">Rec</th>
                                  <th className="px-2 py-3 text-center" title="Dribbles">Drb</th>
                                  <th className="px-4 py-3 text-right">Rating</th>
                              </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-700">
                              {stats.map(s => (
                                  <tr key={s.id} className="hover:bg-slate-700/30">
                                      <td className="px-4 py-2 font-medium text-white flex items-center gap-2">
                                          {s.name}
                                          {s.isMotm && <StarBadge />}
                                      </td>
                                      <td className="px-2 py-2 text-center text-xs opacity-70">{s.position}</td>
                                      <td className={`px-2 py-2 text-center font-bold ${s.goals > 0 ? 'text-emerald-400' : 'text-slate-600'}`}>{s.goals}</td>
                                      <td className={`px-2 py-2 text-center font-bold ${s.assists > 0 ? 'text-blue-400' : 'text-slate-600'}`}>{s.assists}</td>
                                      <td className="px-2 py-2 text-center text-slate-400">{s.shots}</td>
                                      <td className="px-2 py-2 text-center text-xs">
                                          <span className={s.passesCompleted === s.passesAttempted && s.passesAttempted > 0 ? 'text-emerald-400' : 'text-slate-300'}>{s.passesCompleted}</span>
                                          <span className="text-slate-600">/{s.passesAttempted}</span>
                                      </td>
                                      <td className="px-2 py-2 text-center text-slate-400">{s.tackles}</td>
                                      <td className="px-2 py-2 text-center text-slate-400">{s.dribbles}</td>
                                      <td className="px-4 py-2 text-right">
                                          <span className={`px-2 py-1 rounded font-bold text-xs ${parseFloat(s.rating) >= 8.0 ? 'bg-emerald-500/20 text-emerald-400' : parseFloat(s.rating) >= 6.0 ? 'bg-indigo-500/20 text-indigo-400' : 'bg-red-500/20 text-red-400'}`}>
                                              {s.rating}
                                          </span>
                                      </td>
                                  </tr>
                              ))}
                          </tbody>
                      </table>
                  </div>
              </div>
          </div>
      );
  };

  const StarBadge = () => (
      <span className="bg-yellow-500 text-black text-[10px] font-bold px-1.5 rounded-full flex items-center gap-0.5" title="Man of the Match"><Trophy size={10} /></span>
  );

  return (
    <div className="flex flex-col h-full gap-2 relative">
      {/* Goal Overlay */}
      {showGoalMessage && goalDetails && (
          <div className="absolute inset-0 z-50 flex items-center justify-center pointer-events-none">
              <div className="bg-black/90 backdrop-blur-md p-10 rounded-3xl border-4 border-yellow-400 shadow-[0_0_50px_rgba(250,204,21,0.5)] transform animate-[ping_0.5s_ease-out_reverse] flex flex-col items-center">
                  <div className="animate-[bounce_1s_infinite] mb-4"><Trophy size={64} className="text-yellow-400" /></div>
                  <h1 className="text-8xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 via-orange-500 to-red-500 tracking-tighter mb-4 drop-shadow-lg">GOAL!</h1>
                  <div className="text-4xl font-bold text-white mb-2">{goalDetails.scorer}</div>
                  {goalDetails.assist && <div className="text-xl text-slate-300 font-mono flex items-center gap-2"><Footprints size={18} /> Assist: {goalDetails.assist}</div>}
              </div>
          </div>
      )}

      {/* Subs Modal */}
      {showSubsModal && (
          <div className="absolute inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-slate-800 border border-slate-600 rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90%]">
                  <div className="p-4 border-b border-slate-700 flex justify-between items-center bg-slate-900">
                      <h3 className="text-xl font-bold text-white flex items-center gap-2"><ArrowLeftRight className="text-indigo-400" /> Tactics & Substitutions</h3>
                      <button onClick={() => setShowSubsModal(false)} className="text-slate-400 hover:text-white"><X /></button>
                  </div>
                  <div className="p-4 flex-1 overflow-y-auto grid grid-cols-2 gap-6">
                      <div className="space-y-2">
                          <h4 className="text-sm font-bold text-emerald-400 uppercase mb-2 flex justify-between">On Pitch <span>Select Out</span></h4>
                          {homePlayers.map(p => (
                              <button key={p.id} onClick={() => setSelectedFieldPlayer(p.id)} className={`w-full text-left p-2 rounded flex justify-between items-center ${selectedFieldPlayer === p.id ? 'bg-red-900/50 border border-red-500' : 'bg-slate-700/50 hover:bg-slate-700 border border-transparent'}`}>
                                  <div><div className="font-bold text-white text-sm">{p.name}</div><div className="text-xs text-slate-400">{p.position} • {p.rating}</div></div>
                                  {selectedFieldPlayer === p.id && <UserMinus size={16} className="text-red-400" />}
                              </button>
                          ))}
                      </div>
                      <div className="space-y-2">
                          <h4 className="text-sm font-bold text-indigo-400 uppercase mb-2 flex justify-between">Bench <span>Select In</span></h4>
                          {benchPlayers.length === 0 && <div className="text-slate-500 text-sm">No subs available</div>}
                          {benchPlayers.map(p => (
                              <button key={p.id} onClick={() => setSelectedBenchPlayer(p.id)} className={`w-full text-left p-2 rounded flex justify-between items-center ${selectedBenchPlayer === p.id ? 'bg-green-900/50 border border-green-500' : 'bg-slate-700/50 hover:bg-slate-700 border border-transparent'}`}>
                                  <div><div className="font-bold text-white text-sm">{p.name}</div><div className="text-xs text-slate-400">{p.position} • {p.rating}</div></div>
                                  {selectedBenchPlayer === p.id && <UserPlus size={16} className="text-green-400" />}
                              </button>
                          ))}
                      </div>
                  </div>
                  <div className="p-4 border-t border-slate-700 bg-slate-900 flex justify-between items-center">
                      <div className="text-slate-400 text-sm">Subs Used: <span className="text-white font-bold">{subsUsed} / 5</span></div>
                      <button onClick={performSubstitution} disabled={!selectedFieldPlayer || !selectedBenchPlayer || subsUsed >= 5} className="px-6 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold rounded-lg transition-colors flex items-center gap-2"><ArrowLeftRight size={18} /> Confirm Substitution</button>
                  </div>
              </div>
          </div>
      )}

      {/* Stats Modal */}
      {showStatsModal && renderStatsModal()}

      {/* Top Bar */}
      <div className="bg-slate-900 rounded-xl p-3 border border-slate-800 shadow-xl flex flex-col items-center shrink-0 z-30 relative">
        <div className="text-slate-400 text-xs uppercase font-bold tracking-widest mb-1 flex items-center gap-1"><MapPin size={10} /> {homeTeam.stadium}</div>
        <div className="flex justify-between items-center w-full">
            <div className="flex-1 flex items-center gap-4">
            <div className="text-2xl font-bold text-white">{homeTeam.shortName}</div>
            <div className="flex gap-1"><div className="w-3 h-3 rounded-full" style={{background: homeTeam.primaryColor}}></div><div className="w-3 h-3 rounded-full" style={{background: homeTeam.secondaryColor}}></div></div>
            </div>
            <div className="px-4 text-center">
            <div className="text-3xl font-mono font-bold text-white bg-black/40 px-6 py-1 rounded-lg border border-slate-700 inline-block">{homeScore} - {awayScore}</div>
            <div className="text-emerald-400 font-mono mt-1 text-xs flex items-center justify-center gap-1"><Timer size={12} /> {minute}'</div>
            </div>
            <div className="flex-1 flex items-center justify-end gap-4">
            <div className="flex gap-1"><div className="w-3 h-3 rounded-full" style={{background: awayTeam.primaryColor}}></div><div className="w-3 h-3 rounded-full" style={{background: awayTeam.secondaryColor}}></div></div>
            <div className="text-2xl font-bold text-white">{awayTeam.shortName}</div>
            </div>
        </div>
      </div>

      {/* MAIN CONTENT SPLIT: Pitch & Stats Sidebar */}
      <div className="flex-1 flex gap-4 min-h-0 relative z-10 overflow-hidden">
          
          {/* Pitch Container (3/4 Width) */}
          <div className="flex-[3] relative w-full bg-gradient-to-b from-green-700 to-green-800 rounded-lg overflow-hidden border-4 border-slate-800 shadow-inner group select-none h-full">
            {/* Mown-grass stripes, matching the tactics pitch for a consistent look */}
            <div className="absolute inset-0 opacity-20 bg-[linear-gradient(0deg,rgba(0,0,0,0.15)_50%,transparent_50%)] bg-[length:100%_8%] pointer-events-none"></div>
            <div className="absolute inset-0 border-2 border-white/30 m-4 rounded pointer-events-none"></div>
            <div className="absolute top-0 bottom-0 left-1/2 w-0.5 bg-white/30 transform -translate-x-1/2 pointer-events-none"></div>
            <div className="absolute top-1/2 left-1/2 w-32 h-32 border-2 border-white/30 rounded-full transform -translate-x-1/2 -translate-y-1/2 pointer-events-none"></div>
            <div className="absolute top-1/2 left-4 w-[16%] h-[55%] border-r-2 border-y-2 border-white/30 transform -translate-y-1/2 pointer-events-none"></div>
            <div className="absolute top-1/2 left-4 w-[6%] h-[24%] border-r-2 border-y-2 border-white/30 transform -translate-y-1/2 pointer-events-none"></div>
            <div className="absolute top-1/2 right-4 w-[16%] h-[55%] border-l-2 border-y-2 border-white/30 transform -translate-y-1/2 pointer-events-none"></div>
            <div className="absolute top-1/2 right-4 w-[6%] h-[24%] border-l-2 border-y-2 border-white/30 transform -translate-y-1/2 pointer-events-none"></div>
            <div className="absolute top-1/2 left-0 w-2 h-16 bg-white/50 transform -translate-y-1/2 pointer-events-none"></div>
            <div className="absolute top-1/2 right-0 w-2 h-16 bg-white/50 transform -translate-y-1/2 pointer-events-none"></div>

            {homePlayers.map((p) => {
              const hasBall = p.id === gameState.current.ball.ownerId;
              return (
              <div key={p.id}
                  className={`absolute rounded-full border-2 border-white flex items-center justify-center text-[12px] font-extrabold z-10 will-change-transform transition-[width,height] duration-150 ${hasBall ? 'w-9 h-9 ring-4 ring-yellow-400/70 shadow-[0_0_12px_rgba(250,204,21,0.6)]' : 'w-8 h-8 shadow-sm'}`}
                  style={{ backgroundColor: homeTeam.primaryColor, color: getContrastYIQ(homeTeam.primaryColor), left: `${p.x}%`, top: `${p.y}%`, transform: 'translate(-50%, -50%)' }}>
                  {p.squadNumber}
              </div>
            )})}
            {awayPlayers.map((p) => {
              const hasBall = p.id === gameState.current.ball.ownerId;
              return (
              <div key={p.id}
                  className={`absolute rounded-full border-2 border-white flex items-center justify-center text-[12px] font-extrabold z-10 will-change-transform transition-[width,height] duration-150 ${hasBall ? 'w-9 h-9 ring-4 ring-yellow-400/70 shadow-[0_0_12px_rgba(250,204,21,0.6)]' : 'w-8 h-8 shadow-sm'}`}
                  style={{ backgroundColor: awayTeam.primaryColor, color: getContrastYIQ(awayTeam.primaryColor), left: `${p.x}%`, top: `${p.y}%`, transform: 'translate(-50%, -50%)' }}>
                  {p.squadNumber}
              </div>
            )})}
            <div className="absolute w-3.5 h-3.5 rounded-full border border-black/60 shadow-lg z-20 will-change-transform" style={{ left: `${ball.x}%`, top: `${ball.y}%`, transform: 'translate(-50%, -50%)', background: 'radial-gradient(circle at 35% 30%, #ffffff, #cbd5e1 70%)' }}></div>
            <div className="absolute bottom-4 left-0 right-0 text-center"><span className="bg-black/70 text-white px-4 py-1 rounded-full text-sm backdrop-blur-md">{lastAction}</span></div>
          </div>

          {/* Real-time Ratings Sidebar (1/4 Width) */}
          <div className="flex-1 bg-slate-800 rounded-xl border border-slate-700 shadow-xl overflow-hidden flex flex-col">
               <div className="p-3 bg-slate-900 border-b border-slate-700 flex items-center gap-2">
                   <Activity size={16} className="text-indigo-400 animate-pulse"/>
                   <span className="text-xs font-bold text-white uppercase tracking-wider">Live Ratings</span>
               </div>
               <div className="flex-1 overflow-y-auto p-2 space-y-2 custom-scrollbar">
                   {topPerformers.length === 0 ? (
                       <div className="text-center text-slate-500 text-xs py-4">Waiting for match data...</div>
                   ) : (
                       topPerformers.map((p, idx) => {
                           const team = p.teamId === homeTeam.id ? homeTeam : awayTeam;
                           const ratingVal = parseFloat(p.rating);
                           return (
                               <div key={p.id} className="bg-slate-700/50 p-2 rounded-lg flex items-center justify-between border-l-2" style={{ borderColor: team.primaryColor }}>
                                   <div className="flex items-center gap-2">
                                       <span className="text-slate-500 font-mono text-[10px] w-3">{idx + 1}</span>
                                       <div>
                                           <div className="text-xs font-bold text-white leading-none">{p.name}</div>
                                           <div className="text-[10px] text-slate-400">{p.position} • {p.goals > 0 ? `${p.goals}G ` : ''}{p.assists > 0 ? `${p.assists}A` : ''}</div>
                                       </div>
                                   </div>
                                   <div className="text-right">
                                       <div className={`text-sm font-black ${ratingVal >= 8 ? 'text-emerald-400' : ratingVal >= 7 ? 'text-blue-400' : 'text-slate-300'}`}>
                                           {p.rating}
                                       </div>
                                       <div className="flex justify-end text-[10px]">
                                            {ratingVal > 7.5 ? <TrendingUp size={10} className="text-emerald-500" /> : null}
                                       </div>
                                   </div>
                               </div>
                           );
                       })
                   )}
               </div>
               <div className="p-2 bg-slate-900/50 text-[10px] text-slate-500 text-center">
                   Ratings update in real-time
               </div>
          </div>
      </div>

      {/* Bottom Panel */}
      <div className="shrink-0 h-48 grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="md:col-span-1 bg-slate-800 p-3 rounded-xl border border-slate-700 flex flex-col justify-center">
           <h3 className="text-white font-bold mb-2 text-sm">Match Control</h3>
           <div className="grid grid-cols-2 gap-2">
            {minute < 90 ? (
              <>
                <button onClick={() => { if (!isPlaying) { setIsPlaying(true); setGameSpeedMultiplier(1); if (gameState.current.phase === 'KICKOFF') gameState.current.phase = 'PLAY'; } else { setIsPlaying(false); } }} className={`flex items-center justify-center gap-2 px-2 py-2 rounded-lg font-semibold transition-colors shadow-lg text-xs ${isPlaying && gameSpeedMultiplier === 1 ? 'bg-indigo-700 ring-2 ring-indigo-400' : 'bg-indigo-600 hover:bg-indigo-700'} text-white col-span-2`}>
                  {isPlaying && gameSpeedMultiplier === 1 ? <Pause size={14} /> : <Play size={14} />} {isPlaying ? (gameSpeedMultiplier === 1 ? 'Pause Game' : 'Resume Normal (2m)') : 'Play Match (2m)'}
                </button>
                <button onClick={() => { setIsPlaying(true); setGameSpeedMultiplier(2); if (gameState.current.phase === 'KICKOFF') gameState.current.phase = 'PLAY'; }} className={`flex items-center justify-center gap-1 px-2 py-2 rounded-lg font-semibold transition-colors shadow-lg text-xs ${isPlaying && gameSpeedMultiplier === 2 ? 'bg-slate-600 ring-2 ring-slate-400' : 'bg-slate-700 hover:bg-slate-600'} text-white`}>
                  <FastForward size={14} /> Fast (1m)
                </button>
                <button onClick={openSubsModal} className="flex items-center justify-center gap-1 px-2 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition-colors shadow-lg text-xs" title="Substitutions"><ArrowLeftRight size={14} /> Subs ({5 - subsUsed})</button>
                <button onClick={handleSkipToResult} className="flex items-center justify-center gap-1 px-2 py-2 bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg font-semibold transition-colors shadow-lg text-xs col-span-2"><SkipForward size={14} /> Skip to End</button>
              </>
            ) : (
              <>
                <button onClick={() => setShowStatsModal(true)} className="flex items-center justify-center gap-2 px-4 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold transition-colors shadow-lg"><Activity size={16} /> Player Stats</button>
                <button onClick={handleFinish} className="flex items-center justify-center gap-2 px-4 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold transition-colors shadow-lg animate-bounce"><Flag size={16} /> Finish Match</button>
              </>
            )}
           </div>
        </div>
        <div ref={eventListRef} className="md:col-span-2 bg-slate-800 rounded-xl p-3 border border-slate-700 shadow-lg overflow-y-auto">
          <h3 className="text-slate-400 text-xs uppercase font-bold mb-2 tracking-wider sticky top-0 bg-slate-800 pb-1">Match Events</h3>
          <div className="space-y-2">
            {events.length === 0 && <div className="text-center text-slate-500 py-4 italic text-sm">The match is underway...</div>}
            {events.map((event, idx) => (
              <div key={idx} className="flex items-center gap-3 p-2 bg-slate-700/50 rounded border-l-2 border-emerald-500 text-xs animate-in fade-in slide-in-from-right-2">
                <span className="font-mono text-emerald-400 font-bold min-w-[24px] mt-0.5">{event.minute}'</span>
                <div className="text-white flex flex-wrap items-center gap-1">{event.type === 'GOAL' && <CircleDot size={12} className="text-emerald-400" />}<span className="font-semibold">{event.description}</span>{event.assistId && <span className="text-slate-400 text-[10px] font-normal">(Ast: {getPlayerName(event.assistId)})</span>}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
