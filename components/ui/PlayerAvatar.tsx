import React from 'react';

type AvatarSize = 'sm' | 'md' | 'lg' | 'xl';

interface PlayerAvatarProps {
  rating: number;
  size?: AvatarSize;
  form?: number;
  kitColors?: { primary: string; secondary: string };
  hasBall?: boolean;
  className?: string;
}

const sizeMap: Record<AvatarSize, string> = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-14 h-14 text-lg',
  xl: 'w-20 h-20 text-3xl',
};

/** Circular rating badge. With `kitColors` it renders as a split-color kit token (pitch/bench); otherwise a plain slate badge (list rows). */
export const PlayerAvatar: React.FC<PlayerAvatarProps> = ({ rating, size = 'md', form, kitColors, hasBall, className = '' }) => {
  const inForm = typeof form === 'number' && form > 7;
  const ringClass = hasBall
    ? 'border-gold ring-4 ring-gold/50 shadow-[0_0_14px_rgba(245,185,66,0.6)]'
    : inForm
      ? 'border-emerald-400 shadow-[0_0_12px_rgba(74,222,128,0.35)]'
      : 'border-slate-600';

  return (
    <div className={`relative rounded-full flex items-center justify-center font-black shrink-0 border-2 overflow-hidden ${ringClass} ${sizeMap[size]} ${className}`}>
      {kitColors ? (
        <>
          <div className="absolute inset-0 flex flex-col">
            <div className="h-1/2 w-full" style={{ background: kitColors.primary }} />
            <div className="h-1/2 w-full" style={{ background: kitColors.secondary }} />
          </div>
          <span className="relative z-10 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">{rating}</span>
        </>
      ) : (
        <div className="w-full h-full bg-slate-800 flex items-center justify-center text-white">{rating}</div>
      )}
    </div>
  );
};
