import React from 'react';
import { getContrastColor } from '../../utils/colors';

type CrestSize = 'sm' | 'md' | 'lg' | 'xl';

interface TeamCrestProps {
  name: string;
  shortName?: string;
  primaryColor: string;
  secondaryColor: string;
  size?: CrestSize;
  className?: string;
}

const sizeMap: Record<CrestSize, string> = {
  sm: 'w-6 h-6 text-[9px]',
  md: 'w-9 h-9 text-xs',
  lg: 'w-16 h-16 text-lg',
  xl: 'w-24 h-24 text-2xl',
};

/** Stylized shield placeholder standing in for a real club badge — initials on a gradient of the team's own colors. */
export const TeamCrest: React.FC<TeamCrestProps> = ({ name, shortName, primaryColor, secondaryColor, size = 'md', className = '' }) => {
  const initials = (shortName || name).replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() || name.slice(0, 3).toUpperCase();
  return (
    <div
      className={`relative flex items-center justify-center font-black shrink-0 shadow-lg ${sizeMap[size]} ${className}`}
      style={{
        clipPath: 'polygon(50% 0%, 100% 20%, 100% 68%, 50% 100%, 0% 68%, 0% 20%)',
        background: `linear-gradient(160deg, ${primaryColor}, ${secondaryColor})`,
      }}
    >
      <span className="drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]" style={{ color: getContrastColor(primaryColor) }}>
        {initials}
      </span>
    </div>
  );
};
