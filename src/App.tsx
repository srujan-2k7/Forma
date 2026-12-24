import React from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { BottomNav } from './components/ui/BottomNav';
import { EASE_IN_OUT } from './components/ui/MotionPrimitives';
import { OfflineIndicator } from './components/ui/PWAInstallUI';
import { ExerciseDetailSheet } from './components/workouts/ExerciseDetailSheet';
import { AppProvider, useApp } from './context/AppContext';
import { MusicProvider } from './context/MusicContext';
import { HomePage } from './pages/HomePage';
import { PlansPage } from './pages/PlansPage';
import { ProfilePage } from './pages/ProfilePage';
import { ProgressPage } from './pages/ProgressPage';
import { WorkoutsPage } from './pages/WorkoutsPage';

const AppShell: React.FC = () => {
  const {
    state,
    activeTab,
    setActiveTab,
    selectedExerciseId,
    setSelectedExerciseId,
  } = useApp();

  return (
    <MotionConfig
      reducedMotion="user"
      transition={{ duration: 0.28, ease: EASE_IN_OUT }}
    >
      <OfflineIndicator />
      <div className="min-h-screen w-full bg-[#F0F0EC] dark:bg-black flex justify-center transition-colors duration-300 ease-in-out">
        <div className="relative w-full max-w-[430px] min-h-screen bg-[#F9F9F7] dark:bg-black text-[#111111] dark:text-[#F5F5F3] px-4 pt-3 shadow-[0_0_40px_rgba(0,0,0,0.04)] dark:shadow-none transition-colors duration-300 ease-in-out">
          <main>
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2, ease: EASE_IN_OUT }}
              >
                {activeTab === 'home' && <HomePage />}
                {activeTab === 'workouts' && <WorkoutsPage />}
                {activeTab === 'plan' && <PlansPage />}
                {activeTab === 'progress' && <ProgressPage />}
                {activeTab === 'profile' && <ProfilePage />}
              </motion.div>
            </AnimatePresence>
          </main>

          <BottomNav
            activeTab={activeTab}
            onChange={setActiveTab}
            hasActiveWorkout={Boolean(state.activeWorkout)}
          />

          <ExerciseDetailSheet
            exerciseId={selectedExerciseId}
            onClose={() => setSelectedExerciseId(null)}
            onSelectExercise={(id) => setSelectedExerciseId(id)}
          />
        </div>
      </div>
    </MotionConfig>
  );
};

export default function App() {
  return (
    <AppProvider>
      <MusicProvider>
        <AppShell />
      </MusicProvider>
    </AppProvider>
  );
}
