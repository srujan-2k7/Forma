import React from 'react';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  padding?: 'sm' | 'md' | 'lg';
  variant?: 'default' | 'inverted';
}

export const Card: React.FC<CardProps> = ({
  children,
  className = '',
  padding = 'md',
  variant = 'default',
  ...props
}) => {
  const padClass =
    padding === 'sm' ? 'p-4' : padding === 'lg' ? 'p-6' : 'p-5';

  const surfaceClass =
    variant === 'inverted'
      ? 'bg-[#111111] text-white dark:bg-[#F5F5F3] dark:text-[#111111]'
      : 'bg-white dark:bg-[#0D0D0D] text-[#111111] dark:text-[#F5F5F3]';

  return (
    <div
      className={`${surfaceClass} rounded-[26px] shadow-[0_1px_3px_rgba(0,0,0,0.03)] transition-colors duration-200 ${padClass} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};
