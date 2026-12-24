import React, { useState } from 'react';
import { motion } from 'motion/react';
import { EASE_IN_OUT } from './MotionPrimitives';

export interface LineChartPoint {
  label: string;
  value: number;
  meta?: string;
}

interface LineChartProps {
  data: LineChartPoint[];
  height?: number;
  unit?: string;
  accent?: boolean;
}

export const LineChart: React.FC<LineChartProps> = ({
  data,
  height = 140,
  unit = '',
  accent = true,
}) => {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <div
        className="flex items-center justify-center text-xs text-[#6B6B68] dark:text-[#9C9C97]"
        style={{ height }}
      >
        No entries in this range yet
      </div>
    );
  }

  const padX = 12;
  const padY = 16;
  const width = 320;
  const values = data.map((d) => d.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;

  const coords = data.map((d, i) => {
    const x =
      data.length === 1
        ? width / 2
        : padX + (i / (data.length - 1)) * (width - padX * 2);
    const y = padY + (1 - (d.value - min) / range) * (height - padY * 2);
    return { x, y, ...d };
  });

  const pathD = coords
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');

  const activeIndex = selectedIdx !== null && coords[selectedIdx] ? selectedIdx : coords.length - 1;
  const activePt = coords[activeIndex];

  return (
    <div className="w-full select-none">
      <div className="flex items-baseline justify-between mb-1.5 px-1">
        <span className="text-[11px] font-medium text-[#6B6B68] dark:text-[#9C9C97]">
          {activePt.label}
        </span>
        <motion.span
          key={`${activePt.label}-${activePt.value}`}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: EASE_IN_OUT }}
          className="text-xs font-bold tabular-nums text-[#E8603C]"
        >
          {activePt.value} {unit}
        </motion.span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full overflow-visible"
        role="img"
        aria-label="Trend line chart"
      >
        {/* Subtle horizontal guides */}
        {[0.25, 0.5, 0.75].map((ratio) => {
          const y = padY + ratio * (height - padY * 2);
          return (
            <line
              key={ratio}
              x1={padX}
              x2={width - padX}
              y1={y}
              y2={y}
              stroke="currentColor"
              className="text-[#111111]/6 dark:text-white/8"
              strokeDasharray="3 3"
              strokeWidth={1}
            />
          );
        })}

        {/* Main line */}
        {coords.length > 1 && (
          <motion.path
            key={pathD}
            d={pathD}
            fill="none"
            stroke={accent ? '#111111' : '#E8603C'}
            className="dark:stroke-[#F5F5F3]"
            strokeWidth={2.25}
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0, opacity: 0.3 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 0.65, ease: EASE_IN_OUT }}
          />
        )}

        {/* Points */}
        {coords.map((pt, i) => {
          const isActive = i === activeIndex;
          return (
            <g
              key={`${pt.label}-${i}`}
              onClick={() => setSelectedIdx(i)}
              className="cursor-pointer"
            >
              <circle cx={pt.x} cy={pt.y} r={14} fill="transparent" />
              <motion.circle
                cx={pt.x}
                cy={pt.y}
                initial={{ scale: 0, opacity: 0 }}
                animate={{
                  scale: 1,
                  opacity: 1,
                  r: isActive ? 5 : 3,
                }}
                transition={{
                  duration: 0.25,
                  delay: Math.min(i, 12) * 0.03,
                  ease: EASE_IN_OUT,
                }}
                fill={isActive ? '#E8603C' : 'currentColor'}
                className={
                  isActive
                    ? 'stroke-white dark:stroke-[#191918]'
                    : 'text-[#111111]/40 dark:text-white/40'
                }
                strokeWidth={isActive ? 2 : 0}
              />
            </g>
          );
        })}
      </svg>

      <div className="flex justify-between text-[10px] font-medium text-[#9A9A95] mt-1 px-1 tabular-nums">
        <span>{data[0]?.label}</span>
        {data.length > 2 && <span>{data[Math.floor(data.length / 2)]?.label}</span>}
        <span>{data[data.length - 1]?.label}</span>
      </div>
    </div>
  );
};
