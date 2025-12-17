
export enum Position {
  GK = 'GK',
  DEF = 'DEF',
  MID = 'MID',
  FWD = 'FWD'
}

export enum TransferStatus {
  NONE = 'NONE',
  LISTED = 'LISTED', // The club actively wants to sell
  UNTOUCHABLE = 'UNTOUCHABLE', // The club won't sell easily
  FREE_AGENT = 'FREE_AGENT' // No club
}

export enum CompetitionType {
  LEAGUE = 'La Liga',
  CHAMPIONS_LEAGUE = 'Champions League'
}

export interface PlayerStats {
  pac: number;
  sho: number;
  pas: number;
  dri: number;
  def: number;
  phy: number;
}

export interface Player {
  id: string;
  name: string;
  position: Position;
  rating: number;
  age: number;
  form: number;
  
  // Total Stats (All Comps)
  goals: number;
  assists: number;
  
  // Specific Competition Stats
  leagueGoals: number;
  leagueAssists: number;
  championsGoals: number;
  championsAssists: number;

  marketValue: number;
  isStarter: boolean;
  teamId: string;
  contractYears: number;
  refusedRenewal?: boolean;
  squadNumber: number;
  stats: PlayerStats;
  matchRatings: number[];
  transferStatus: TransferStatus;
}

export interface Team {
  id: string;
  name: string;
  shortName: string;
  stadium: string;
  primaryColor: string;
  secondaryColor: string;
  players: Player[];
  // Domestic League Stats
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
  // Champions League Stats
  clPlayed: number;
  clWon: number;
  clDrawn: number;
  clLost: number;
  clGoalsFor: number;
  clGoalsAgainst: number;
  clPoints: number;
  isInChampionsLeague: boolean;
  
  strengthAttack: number;
  strengthDefense: number;
  budget: number;
}

export interface MatchEvent {
  minute: number;
  type: 'GOAL' | 'MISS' | 'CARD' | 'HALF_TIME' | 'FULL_TIME';
  teamId?: string;
  playerId?: string;
  assistId?: string;
  description: string;
}

export interface Match {
  id: string;
  homeTeamId: string;
  awayTeamId: string;
  homeScore: number;
  awayScore: number;
  isPlayed: boolean;
  events: MatchEvent[];
  week: number;
  competition: CompetitionType;
}

export interface IncomingOffer {
  id: string;
  playerId: string;
  fromTeamId: string;
  amount: number;
  week: number;
}

export interface TransferRecord {
  id: string;
  playerId: string;
  playerName: string;
  rating: number;
  fromTeamId: string;
  toTeamId: string;
  amount: number;
  week: number;
}

export interface ManagerStats {
  name: string;
  clubsManaged: string[];
  seasons: number;
  matches: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  trophies: { year: number, name: string, team: string }[];
  biggestSigning: { name: string, amount: number, year: number } | null;
  biggestSale: { name: string, amount: number, year: number } | null;
}

export interface SeasonState {
  currentWeek: number;
  teams: Team[];
  schedule: Match[];
  userTeamId: string;
  news: NewsItem[];
  incomingOffers: IncomingOffer[]; // Offers FROM AI TO User
  freeAgents: Player[]; // Players without a club
  shortlist: string[]; // IDs of players user is watching
  transferHistory: TransferRecord[];
  rejectedNegotiations: string[]; // IDs of players who refused to join this season
  managerStats: ManagerStats; // Career Tracking
}

export interface NewsItem {
  id: string;
  week: number;
  headline: string;
  content: string;
  source: 'Press' | 'Board' | 'Assistant' | 'Transfer Market';
}

export enum GamePhase {
  DASHBOARD = 'DASHBOARD',
  SQUAD = 'SQUAD',
  TRANSFERS = 'TRANSFERS',
  STANDINGS = 'STANDINGS',
  MATCH_PREVIEW = 'MATCH_PREVIEW',
  MATCH_LIVE = 'MATCH_LIVE',
  POST_MATCH = 'POST_MATCH',
  SEASON_SUMMARY = 'SEASON_SUMMARY'
}
