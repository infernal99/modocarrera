import React from 'react';

interface StatBarProps {
  label: string;
  value: number;
  icon?: React.ReactNode;
  color?: string;
}

export const StatBar: React.FC<StatBarProps> = ({ label, value, icon, color = 'bg-brand' }) => (
  <div className="flex items-center gap-3">
    <div className="w-20 text-xs font-bold text-slate-400 flex items-center gap-1.5 uppercase">
      {icon}
      {label}
    </div>
    <div className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden shadow-inner">
      <div className={`h-full ${color} transition-all duration-1000 ease-out`} style={{ width: `${value}%` }}></div>
    </div>
    <div className={`w-6 text-right text-xs font-black ${value > 80 ? 'text-emerald-400' : 'text-white'}`}>{value}</div>
  </div>
);
