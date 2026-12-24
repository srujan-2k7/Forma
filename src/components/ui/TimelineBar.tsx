import React, { useId } from 'react';
import { motion } from 'motion/react';
import { EASE_IN_OUT } from './MotionPrimitives';

export interface TimelineSegment {
  id: string;
  type: 'completed' | 'rest' | 'remaining';
  flex: number;
}

interface TimelineBarProps {
  segments: TimelineSegment[];
  progressPercent: number; // 0..100
  showNowBadge?: boolean;
  dots?: number[]; // 0..100 positions of set dots above the bar
}

export const TimelineBar: React.FC<TimelineBarProps> = ({
  segments,
  progressPercent,
  showNowBadge = true,
  dots = [],
}) => {
  const hatchId = useId().replace(/:/g, '');
  const clamped = Math.max(4, Math.min(96, progressPercent));

  return (
    <div className="w-full select-none pt-3 pb-1">
      {/* Subtle set/interval dots above bar matching second screenshot */}
      <div className="relative h-4 mb-1.5">
        {dots.map((pos, idx) => (
          <motion.span
            key={idx}
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{
              duration: 0.25,
              delay: 0.05 + idx * 0.025,
              ease: EASE_IN_OUT,
            }}
            className="absolute w-1.5 h-1.5 rounded-full bg-[#111111] dark:bg-[#F5F5F3] -translate-x-1/2"
            style={{
              left: `${Math.max(3, Math.min(97, pos))}%`,
              top: `${(idx % 3) * 4}px`,
            }}
          />
        ))}
      </div>

      {/* Horizontal segmented bar */}
      <motion.div
        initial={{ opacity: 0, scaleX: 0.96 }}
        animate={{ opacity: 1, scaleX: 1 }}
        transition={{ duration: 0.35, ease: EASE_IN_OUT }}
        className="relative h-4 w-full flex items-center overflow-hidden rounded-[4px] bg-[#ECECE8] dark:bg-[#1E1E1E] origin-left"
      >
        {segments.map((seg) => {
          if (seg.type === 'completed') {
            return (
              <motion.div
                key={seg.id}
                layout
                initial={{ opacity: 0.5 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.28, ease: EASE_IN_OUT }}
                style={{ flexGrow: seg.flex }}
                className="h-full bg-[#111111] dark:bg-[#F5F5F3] border-r border-white/60 dark:border-[#191918]/60 last:border-r-0 transition-colors duration-200"
              />
            );
          }
          if (seg.type === 'rest') {
            return (
              <motion.div
                key={seg.id}
                layout
                transition={{ duration: 0.28, ease: EASE_IN_OUT }}
                style={{ flexGrow: seg.flex }}
                className="h-full relative border-r border-white/60 dark:border-[#191918]/60"
              >
                <svg className="w-full h-full block" preserveAspectRatio="none">
                  <defs>
                    <pattern
                      id={hatchId}
                      width="5"
                      height="5"
                      patternTransform="rotate(38 0 0)"
                      patternUnits="userSpaceOnUse"
                    >
                      <line
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="5"
                        stroke="currentColor"
                        className="text-[#111111]/65 dark:text-[#F5F5F3]/65"
                        strokeWidth="1.6"
                      />
                    </pattern>
                  </defs>
                  <rect width="100%" height="100%" fill={`url(#${hatchId})`} />
                </svg>
              </motion.div>
            );
          }
          return (
            <motion.div
              key={seg.id}
              layout
              transition={{ duration: 0.28, ease: EASE_IN_OUT }}
              style={{ flexGrow: seg.flex }}
              className="h-full bg-[#ECECE8] dark:bg-[#1E1E1E] border-r border-white/50 dark:border-[#191918]/50 last:border-r-0 transition-colors duration-200"
            />
          );
        })}
      </motion.div>

      {/* Vertical marker line + coral NOW pill */}
      {showNowBadge && (
        <div className="relative h-7 mt-0.5">
          <motion.div
            className="absolute top-0 flex flex-col items-center -translate-x-1/2"
            initial={{ left: '4%', opacity: 0 }}
            animate={{ left: `${clamped}%`, opacity: 1 }}
            transition={{ duration: 0.45, ease: EASE_IN_OUT }}
          >
            <div className="w-[1.5px] h-2 bg-[#111111]/45 dark:bg-white/45 -mt-5 mb-3.5" />
            <span className="inline-flex items-center justify-center rounded-full bg-[#E8603C] text-white text-[9px] font-bold tracking-[0.12em] uppercase px-2.5 py-0.5 shadow-sm">
              NOW
            </span>
          </motion.div>
        </div>
      )}
    </div>
  );
};
