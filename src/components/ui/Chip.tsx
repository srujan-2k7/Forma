import React from 'react';
import { motion } from 'motion/react';
import { EASE_IN_OUT } from './MotionPrimitives';

interface ChipProps {
  children: React.ReactNode;
  active?: boolean;
  onClick?: () => void;
  variant?: 'outline' | 'coral';
  className?: string;
}

export const Chip: React.FC<ChipProps> = ({
  children,
  active = false,
  onClick,
  variant = 'outline',
  className = '',
}) => {
  const base =
    'inline-flex items-center justify-center rounded-full text-[11px] font-medium px-2.5 py-1 whitespace-nowrap shrink-0 transition-colors duration-200 ease-in-out';

  const style =
    variant === 'coral'
      ? 'bg-[#E8603C]/12 text-[#E8603C] border border-[#E8603C]/25'
      : active
      ? 'bg-[#111111] text-white border border-[#111111] dark:bg-[#F5F5F3] dark:text-[#111111] dark:border-[#F5F5F3]'
      : 'bg-transparent text-[#6B6B68] border border-[#111111]/15 dark:text-[#9C9C97] dark:border-white/15';

  if (onClick) {
    return (
      <motion.button
        type="button"
        onClick={onClick}
        whileTap={{ scale: 0.94 }}
        whileHover={{ scale: 1.03 }}
        transition={{ duration: 0.16, ease: EASE_IN_OUT }}
        className={`${base} ${style} min-h-[34px] px-3 cursor-pointer hover:border-[#111111]/40 dark:hover:border-white/40 ${className}`}
      >
        {children}
      </motion.button>
    );
  }

  return <span className={`${base} ${style} ${className}`}>{children}</span>;
};
