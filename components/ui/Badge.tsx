import React from 'react';

export type BadgeVariant = 'neutral' | 'success' | 'danger' | 'warning' | 'info' | 'gold';

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}

const variantMap: Record<BadgeVariant, string> = {
  neutral: 'bg-slate-700 text-slate-200',
  success: 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30',
  danger: 'bg-red-500/20 text-red-400 border border-red-500/30',
  warning: 'bg-amber-500/20 text-amber-400 border border-amber-500/30',
  info: 'bg-brand/20 text-brand-light border border-brand/30',
  gold: 'bg-gold/20 text-gold border border-gold/30',
};

export const Badge: React.FC<BadgeProps> = ({ children, variant = 'neutral', className = '' }) => (
  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide whitespace-nowrap ${variantMap[variant]} ${className}`}>
    {children}
  </span>
);
