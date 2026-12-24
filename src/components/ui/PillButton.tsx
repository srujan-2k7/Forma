import React from 'react';
import { HTMLMotionProps, motion } from 'motion/react';
import { EASE_IN_OUT } from './MotionPrimitives';

interface PillButtonProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  children: React.ReactNode;
  variant?: 'primary' | 'secondary' | 'accent' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
}

export const PillButton: React.FC<PillButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className = '',
  disabled,
  ...props
}) => {
  const variantClasses: Record<NonNullable<PillButtonProps['variant']>, string> = {
    primary:
      'bg-[#111111] text-white hover:bg-[#262626] dark:bg-[#F5F5F3] dark:text-[#111111] dark:hover:bg-[#E2E2DF]',
    secondary:
      'bg-transparent border border-[#111111]/15 text-[#111111] hover:bg-[#111111]/5 dark:border-white/15 dark:text-[#F5F5F3] dark:hover:bg-white/5',
    accent:
      'bg-[#E8603C] text-white hover:bg-[#d85330]',
    ghost:
      'bg-transparent text-[#6B6B68] hover:text-[#111111] hover:bg-black/5 dark:text-[#9C9C97] dark:hover:text-[#F5F5F3] dark:hover:bg-white/5',
  };

  const sizeClasses: Record<NonNullable<PillButtonProps['size']>, string> = {
    sm: 'min-h-[36px] px-3.5 py-1.5 text-xs font-semibold',
    md: 'min-h-[44px] px-5 py-2.5 text-sm font-semibold',
    lg: 'min-h-[50px] px-6 py-3 text-[15px] font-semibold',
  };

  return (
    <motion.button
      type={props.type ?? 'button'}
      disabled={disabled}
      whileTap={disabled ? undefined : { scale: 0.96 }}
      whileHover={disabled ? undefined : { scale: 1.015 }}
      transition={{ duration: 0.16, ease: EASE_IN_OUT }}
      className={`inline-flex items-center justify-center gap-2 rounded-full whitespace-nowrap shrink-0 cursor-pointer select-none transition-colors duration-200 ease-in-out disabled:opacity-40 disabled:pointer-events-none ${variantClasses[variant]} ${sizeClasses[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    >
      {children}
    </motion.button>
  );
};
