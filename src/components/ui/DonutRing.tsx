import React from 'react';
import { motion } from 'motion/react';
import { EASE_IN_OUT } from './MotionPrimitives';

interface DonutRingProps {
  percent: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  accent?: boolean;
}

export const DonutRing: React.FC<DonutRingProps> = ({
  percent,
  size = 92,
  strokeWidth = 10,
  label,
  accent = false,
}) => {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className="relative inline-flex items-center justify-center"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${clamped}% complete`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          className="stroke-[#EEEEEC] dark:stroke-[#2A2A27]"
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={accent ? '#E8603C' : 'currentColor'}
          className={accent ? '' : 'text-[#111111] dark:text-[#F5F5F3]'}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.7, delay: 0.12, ease: EASE_IN_OUT }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.span
          key={label ?? clamped}
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3, delay: 0.12, ease: EASE_IN_OUT }}
          className="text-[19px] font-bold tracking-tight tabular-nums text-[#111111] dark:text-[#F5F5F3]"
        >
          {label ?? `${clamped}%`}
        </motion.span>
      </div>
    </div>
  );
};
