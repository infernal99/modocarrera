import React from 'react';

interface SectionHeaderProps {
  icon?: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({ icon, title, subtitle, action, className = '' }) => (
  <div className={`flex items-center justify-between gap-4 ${className}`}>
    <div>
      <h2 className="text-lg md:text-xl font-bold text-white flex items-center gap-2">
        {icon}
        {title}
      </h2>
      {subtitle && <p className="text-xs md:text-sm text-slate-400 mt-0.5">{subtitle}</p>}
    </div>
    {action}
  </div>
);
