import React from 'react';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

const paddingMap: Record<NonNullable<CardProps['padding']>, string> = {
  none: '',
  sm: 'p-3',
  md: 'p-4 md:p-6',
  lg: 'p-6 md:p-8',
};

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ padding = 'md', className = '', children, ...rest }, ref) => (
    <div ref={ref} className={`glass-panel rounded-2xl shadow-xl ${paddingMap[padding]} ${className}`} {...rest}>
      {children}
    </div>
  )
);
Card.displayName = 'Card';
