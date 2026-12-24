import React from 'react';
import { motion } from 'motion/react';
import { getCurrentWeekDates } from '../../utils/format';
import { EASE_IN_OUT } from './MotionPrimitives';

interface WeekStripProps {
  completedDates: Set<string>;
  selectedDate: string;
  onSelectDate: (iso: string) => void;
}

export const WeekStrip: React.FC<WeekStripProps> = ({
  completedDates,
  selectedDate,
  onSelectDate,
}) => {
  const week = getCurrentWeekDates();

  return (
    <div className="grid grid-cols-7 gap-1.5 items-center" role="group" aria-label="Current week workouts">
      {week.map((day, idx) => {
        const isCompleted = completedDates.has(day.iso);
        const isSelected = selectedDate === day.iso;

        let circleClass =
          'bg-[#EEEEEA] text-[#111111] dark:bg-[#1C1C1C] dark:text-[#9C9C97]';

        if (day.isToday) {
          circleClass = 'bg-[#E8603C] text-white';
        } else if (isCompleted) {
          circleClass =
            'bg-[#111111] text-white dark:bg-[#F5F5F3] dark:text-[#111111]';
        } else if (!day.isFuture) {
          circleClass =
            'bg-[#EEEEEA] text-[#6B6B68] dark:bg-[#161616] dark:text-[#686863]';
        }

        return (
          <motion.button
            key={day.iso}
            type="button"
            onClick={() => onSelectDate(day.iso)}
            aria-label={`${day.letter} ${day.dayNum}${isCompleted ? ', workout completed' : ''}${day.isToday ? ', today' : ''}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, delay: idx * 0.03, ease: EASE_IN_OUT }}
            whileTap={{ scale: 0.9 }}
            whileHover={{ scale: 1.04 }}
            className="flex flex-col items-center gap-2 py-1 cursor-pointer group"
          >
            <span className="text-[11px] font-medium text-[#6B6B68] dark:text-[#9C9C97] tracking-wide">
              {day.letter}
            </span>
            <span className="relative w-11 h-11 flex items-center justify-center">
              {isSelected && (
                <motion.span
                  layoutId="week-strip-selected-ring"
                  transition={{ duration: 0.24, ease: EASE_IN_OUT }}
                  className={`absolute inset-0 rounded-full ${
                    day.isToday
                      ? 'ring-2 ring-[#111111] dark:ring-white ring-offset-2 ring-offset-[#F9F9F7] dark:ring-offset-[#0F0F0E]'
                      : 'ring-2 ring-[#E8603C] ring-offset-2 ring-offset-[#F9F9F7] dark:ring-offset-[#0F0F0E]'
                  }`}
                />
              )}
              <span
                className={`relative z-10 w-11 h-11 rounded-full flex items-center justify-center text-[13px] font-bold tabular-nums transition-colors duration-200 ease-in-out ${circleClass}`}
              >
                {day.dayNum}
              </span>
            </span>
          </motion.button>
        );
      })}
    </div>
  );
};
