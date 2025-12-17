import React, { useState, useEffect, useRef } from 'react';
import { Match, Team } from '../types';
import { Calendar, ChevronDown, X, Trophy, MapPin, CheckCircle, Clock } from 'lucide-react';

interface Props {
  schedule: Match[];
  teams: Team[];
  currentWeek: number;
  userTeamId: string;
  onClose: () => void;
}

export const CalendarModal: React.FC<Props> = ({ schedule, teams, currentWeek, userTeamId, onClose }) => {
  const [selectedTeamId, setSelectedTeamId] = useState(userTeamId);
  const scrollRef = useRef<HTMLDivElement>(null);
  const currentWeekRef = useRef<HTMLDivElement>(null);

  // Filter matches for the selected team
  const filteredMatches = schedule.filter(
    m => m.homeTeamId === selectedTeamId || m.awayTeamId === selectedTeamId
  ).sort((a, b) => a.week - b.week);

  const getTeam = (id: string) => teams.find(t => t.id === id);

  // Auto-scroll to current week on mount
  useEffect(() => {
    if (currentWeekRef.current && scrollRef.current) {
      scrollRef.current.scrollTop = currentWeekRef.current.offsetTop - 100;
    }
  }, [selectedTeamId]);

  const getResultColor = (match: Match, teamId: string) => {
    if (!match.isPlayed) return 'border-slate-700';
    
    const isHome = match.homeTeamId === teamId;
    const teamScore = isHome ? match.homeScore : match.awayScore;
    const oppScore = isHome ? match.awayScore : match.homeScore;

    if (teamScore > oppScore) return 'border-l-4 border-l-emerald-500 bg-emerald-900/10';
    if (teamScore === oppScore) return 'border-l-4 border-l-yellow-500 bg-yellow-900/10';
    return 'border-l-4 border-l-red-500 bg-red-900/10';
  };

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in" onClick={onClose}>
      <div className="bg-slate-900 border border-slate-700 w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]" onClick={e => e.stopPropagation()}>
        
        {/* Header */}
        <div className="p-6 bg-slate-800 border-b border-slate-700 flex justify-between items-center shrink-0">
            <div>
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                    <Calendar className="text-indigo-400" /> Season Calendar
                </h2>
                <p className="text-sm text-slate-400">View schedule and results</p>
            </div>
            
            <div className="flex items-center gap-4">
                {/* Team Selector */}
                <div className="relative">
                    <select 
                        value={selectedTeamId}
                        onChange={(e) => setSelectedTeamId(e.target.value)}
                        className="appearance-none bg-slate-900 text-white font-bold py-2 pl-4 pr-10 rounded-xl border border-slate-600 outline-none hover:border-indigo-500 focus:border-indigo-500 transition-colors cursor-pointer text-sm"
                    >
                        {teams.map(t => (
                            <option key={t.id} value={t.id}>{t.name}</option>
                        ))}
                    </select>
                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={14} />
                </div>

                <button onClick={onClose} className="p-2 hover:bg-slate-700 rounded-full transition-colors text-slate-400 hover:text-white">
                    <X size={20} />
                </button>
            </div>
        </div>

        {/* Match List */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
            {filteredMatches.map((match) => {
                const isHome = match.homeTeamId === selectedTeamId;
                const opponentId = isHome ? match.awayTeamId : match.homeTeamId;
                const opponent = getTeam(opponentId);
                const myTeam = getTeam(selectedTeamId);
                const isNext = match.week === currentWeek;
                
                return (
                    <div 
                        key={match.id}
                        ref={isNext ? currentWeekRef : null}
                        className={`relative rounded-xl border p-4 transition-all ${getResultColor(match, selectedTeamId)} ${isNext ? 'ring-2 ring-indigo-500 bg-indigo-900/20' : 'bg-slate-800 border-slate-700'}`}
                    >
                        {isNext && (
                            <div className="absolute -top-2 left-1/2 -translate-x-1/2 bg-indigo-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-lg">
                                UPCOMING
                            </div>
                        )}
                        
                        <div className="flex justify-between items-center">
                            {/* Week Indicator */}
                            <div className="text-xs font-bold text-slate-500 uppercase w-16">
                                Week {match.week}
                            </div>

                            {/* Matchup */}
                            <div className="flex-1 flex items-center justify-center gap-6">
                                {/* Home Team */}
                                <div className={`flex flex-col items-end w-1/3 ${match.homeScore > match.awayScore && match.isPlayed ? 'text-white font-bold' : 'text-slate-300'}`}>
                                    <span className="text-sm md:text-base text-right">{getTeam(match.homeTeamId)?.shortName}</span>
                                    <span className="text-[10px] text-slate-500">Home</span>
                                </div>

                                {/* Score / VS */}
                                <div className="bg-black/30 px-3 py-1 rounded-lg min-w-[60px] text-center border border-white/5">
                                    {match.isPlayed ? (
                                        <span className="text-xl font-black text-white tracking-widest">
                                            {match.homeScore}-{match.awayScore}
                                        </span>
                                    ) : (
                                        <span className="text-lg font-bold text-slate-500 font-mono">VS</span>
                                    )}
                                </div>

                                {/* Away Team */}
                                <div className={`flex flex-col items-start w-1/3 ${match.awayScore > match.homeScore && match.isPlayed ? 'text-white font-bold' : 'text-slate-300'}`}>
                                    <span className="text-sm md:text-base text-left">{getTeam(match.awayTeamId)?.shortName}</span>
                                    <span className="text-[10px] text-slate-500">Away</span>
                                </div>
                            </div>

                            {/* Status Icon */}
                            <div className="w-16 flex justify-end">
                                {match.isPlayed ? (
                                    <CheckCircle size={16} className="text-slate-600" />
                                ) : (
                                    <Clock size={16} className={isNext ? 'text-indigo-400' : 'text-slate-600'} />
                                )}
                            </div>
                        </div>
                    </div>
                );
            })}
        </div>
      </div>
    </div>
  );
};