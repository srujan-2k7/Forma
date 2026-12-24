import React from 'react';
import { motion } from 'motion/react';
import { EASE_IN_OUT } from './MotionPrimitives';

export interface BarChartDatum {
  label: string;
  value: number;
  active?: boolean;
  subLabel?: string;
}

interface BarChartProps {
  data: BarChartDatum[];
  height?: number;
  barWidth?: number;
  showValuesOnActive?: boolean;
  onBarClick?: (index: number) => void;
}

export const BarChart: React.FC<BarChartProps> = ({
  data,
  height = 84,
  barWidth = 8,
  onBarClick,
}) => {
  const maxVal = Math.max(...data.map((d) => d.value), 1);

  return (
    <div className="w-full flex items-end justify-between gap-1.5 select-none">
      {data.map((d, idx) => {
        const pct = d.value > 0 ? Math.max(14, Math.round((d.value / maxVal) * 100)) : 0;
        return (
          <motion.button
            key={`${d.label}-${idx}`}
            type="button"
            onClick={() => onBarClick?.(idx)}
            disabled={!onBarClick}
            whileTap={onBarClick ? { scale: 0.94 } : undefined}
            aria-label={`${d.label}: ${d.subLabel ?? d.value}`}
            className={`flex-1 flex flex-col items-center gap-2 ${
              onBarClick ? 'cursor-pointer' : 'cursor-default'
            }`}
          >
            <div
              className="w-full flex items-end justify-center rounded-full bg-[#F1F1ED] dark:bg-[#1C1C1C] overflow-hidden"
              style={{ height, maxWidth: barWidth }}
            >
              {pct > 0 && (
                <motion.div
                  initial={{ scaleY: 0, opacity: 0.4 }}
                  animate={{ scaleY: 1, opacity: 1 }}
                  transition={{
                    duration: 0.48,
                    delay: 0.08 + idx * 0.04,
                    ease: EASE_IN_OUT,
                  }}
                  className={`w-full rounded-full origin-bottom transition-colors duration-200 ${
                    d.active
                      ? 'bg-[#E8603C]'
                      : 'bg-[#111111] dark:bg-[#F5F5F3]'
                  }`}
                  style={{ height: `${pct}%` }}
                />
              )}
            </div>
            <span
              className={`text-[10px] font-semibold tracking-wide transition-colors duration-200 ${
                d.active
                  ? 'text-[#111111] dark:text-[#F5F5F3]'
                  : 'text-[#6B6B68] dark:text-[#9C9C97]'
              }`}
            >
              {d.label}
            </span>
          </motion.button>
        );
      })}
    </div>
  );
};
