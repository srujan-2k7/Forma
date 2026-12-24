import React from 'react';
import { BarChart3, CalendarDays, Dumbbell, Home, User } from 'lucide-react';
import { motion } from 'motion/react';
import { AppTab } from '../../types/workout';
import { EASE_IN_OUT } from './MotionPrimitives';

interface BottomNavProps {
  activeTab: AppTab;
  onChange: (tab: AppTab) => void;
  hasActiveWorkout?: boolean;
}

const NAV_ITEMS: { id: AppTab; label: string; icon: React.ComponentType<{ className?: string; strokeWidth?: number }> }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'workouts', label: 'Workouts', icon: Dumbbell },
  { id: 'plan', label: 'Plan', icon: CalendarDays },
  { id: 'progress', label: 'Progress', icon: BarChart3 },
  { id: 'profile', label: 'Profile', icon: User },
];

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onChange,
  hasActiveWorkout = false,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: EASE_IN_OUT }}
      className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[calc(100%-32px)] max-w-[398px] z-40 pointer-events-none"
    >
      <nav
        aria-label="Primary navigation"
        className="pointer-events-auto flex items-center justify-between px-2.5 py-2 rounded-full bg-white/95 dark:bg-[#0A0A0A]/95 backdrop-blur-md shadow-[0_8px_28px_rgba(0,0,0,0.07)] dark:shadow-[0_8px_28px_rgba(0,0,0,0.45)] border border-[#111111]/6 dark:border-white/8"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <motion.button
              key={item.id}
              type="button"
              onClick={() => onChange(item.id)}
              aria-label={item.label}
              aria-current={isActive ? 'page' : undefined}
              whileTap={{ scale: 0.9 }}
              whileHover={{ scale: 1.05 }}
              transition={{ duration: 0.16, ease: EASE_IN_OUT }}
              className={`relative w-12 h-12 rounded-full flex items-center justify-center cursor-pointer transition-colors duration-200 ${
                isActive
                  ? 'text-[#111111] dark:text-[#F5F5F3]'
                  : 'text-[#6B6B68] hover:text-[#111111] dark:text-[#9C9C97] dark:hover:text-[#F5F5F3]'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="bottom-nav-active-pill"
                  transition={{ duration: 0.28, ease: EASE_IN_OUT }}
                  className="absolute inset-0 rounded-full bg-white ring-1 ring-[#111111]/85 shadow-sm dark:bg-[#1E1E1E] dark:ring-white/80"
                />
              )}
              <motion.span
                animate={{ scale: isActive ? 1.06 : 1 }}
                transition={{ duration: 0.2, ease: EASE_IN_OUT }}
                className="relative z-10 flex items-center justify-center"
              >
                <Icon className="w-[20px] h-[20px]" strokeWidth={isActive ? 2 : 1.65} />
              </motion.span>
              {item.id === 'workouts' && hasActiveWorkout && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: [1, 1.25, 1] }}
                  transition={{ repeat: Infinity, duration: 2, ease: 'easeInOut' }}
                  aria-label="Active workout in progress"
                  className="absolute top-2.5 right-2.5 z-10 w-2 h-2 rounded-full bg-[#E8603C]"
                />
              )}
            </motion.button>
          );
        })}
      </nav>
    </motion.div>
  );
};
