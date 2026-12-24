import React from 'react';
import { Calendar, CheckCircle2, Dumbbell, Play, Plus, Trophy } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Card } from '../components/ui/Card';
import { Chip } from '../components/ui/Chip';
import { ModalSheet } from '../components/ui/ModalSheet';
import { EASE_IN_OUT, StaggerItem, StaggerPage } from '../components/ui/MotionPrimitives';
import { PillButton } from '../components/ui/PillButton';
import { ActiveSessionView } from '../components/workouts/ActiveSessionView';
import { ExerciseLibraryView } from '../components/workouts/ExerciseLibraryView';
import { WorkoutMusicPlayer } from '../components/workouts/WorkoutMusicPlayer';
import { useApp } from '../context/AppContext';
import { formatShortDuration, formatVolume } from '../utils/format';

export const WorkoutsPage: React.FC = () => {
  const {
    state,
    exerciseMap,
    workoutsSubTab,
    setWorkoutsSubTab,
    setSelectedExerciseId,
    startEmptyWorkout,
    startWorkoutFromPlanDay,
    activePlan,
    todaysPlanDay,
    lastCompletedSummary,
    clearCompletedSummary,
  } = useApp();

  const unit = state.profile.unitSystem;
  const subViewKey =
    workoutsSubTab === 'library'
      ? 'library'
      : state.activeWorkout
      ? 'active'
      : 'hub';

  return (
    <StaggerPage className="space-y-4 pb-28">
      {/* Top Header + Segmented Pill Switcher */}
      <StaggerItem>
        <header className="pt-2 space-y-3">
          <div className="flex items-center justify-between">
            <h1 className="text-[28px] leading-tight font-extrabold tracking-tight text-[#111111] dark:text-[#F5F5F3]">
              Workouts
            </h1>
            {state.activeWorkout && (
              <motion.span
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#E8603C]"
              >
                Live session
              </motion.span>
            )}
          </div>

          <div className="grid grid-cols-2 p-1 rounded-full bg-[#EEEEEA] dark:bg-[#141414]">
            <button
              type="button"
              onClick={() => setWorkoutsSubTab('train')}
              className={`relative min-h-[40px] rounded-full text-xs font-bold transition-colors cursor-pointer ${
                workoutsSubTab === 'train'
                  ? 'text-white dark:text-[#111111]'
                  : 'text-[#6B6B68] dark:text-[#9C9C97]'
              }`}
            >
              {workoutsSubTab === 'train' && (
                <motion.span
                  layoutId="workouts-subtab-pill"
                  transition={{ duration: 0.25, ease: EASE_IN_OUT }}
                  className="absolute inset-0 rounded-full bg-[#111111] dark:bg-[#F5F5F3] shadow-sm"
                />
              )}
              <span className="relative z-10">
                {state.activeWorkout ? 'Active Session' : 'Train'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setWorkoutsSubTab('library')}
              className={`relative min-h-[40px] rounded-full text-xs font-bold transition-colors cursor-pointer ${
                workoutsSubTab === 'library'
                  ? 'text-white dark:text-[#111111]'
                  : 'text-[#6B6B68] dark:text-[#9C9C97]'
              }`}
            >
              {workoutsSubTab === 'library' && (
                <motion.span
                  layoutId="workouts-subtab-pill"
                  transition={{ duration: 0.25, ease: EASE_IN_OUT }}
                  className="absolute inset-0 rounded-full bg-[#111111] dark:bg-[#F5F5F3] shadow-sm"
                />
              )}
              <span className="relative z-10">Exercise Library</span>
            </button>
          </div>
        </header>
      </StaggerItem>

      <AnimatePresence mode="wait">
        {subViewKey === 'library' ? (
          <ExerciseLibraryView key="library" onInspectExercise={setSelectedExerciseId} />
        ) : subViewKey === 'active' ? (
          <StaggerPage key="active">
            <ActiveSessionView onInspectExercise={setSelectedExerciseId} />
          </StaggerPage>
        ) : (
          <StaggerPage key="hub" className="space-y-4">
            {/* Quick Start Hero Card */}
            <StaggerItem>
              <Card className="space-y-4">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68] dark:text-[#9C9C97]">
                    START TRAINING
                  </span>
                  <h2 className="text-[20px] font-bold tracking-tight text-[#111111] dark:text-[#F5F5F3] mt-0.5">
                    {todaysPlanDay && !todaysPlanDay.isRest
                      ? todaysPlanDay.label
                      : 'Empty Workout'}
                  </h2>
                  <p className="text-xs text-[#6B6B68] dark:text-[#9C9C97] mt-1">
                    {todaysPlanDay && !todaysPlanDay.isRest && activePlan
                      ? `From active plan: ${activePlan.name} · ${todaysPlanDay.exercises.length} exercises`
                      : 'Build a session on the fly from 430+ gym and calisthenics movements.'}
                  </p>
                </div>

                <div className="space-y-2">
                  {activePlan && todaysPlanDay && !todaysPlanDay.isRest && (
                    <PillButton
                      fullWidth
                      size="lg"
                      onClick={() => startWorkoutFromPlanDay(activePlan, todaysPlanDay)}
                    >
                      <Play className="w-4 h-4 fill-current" />
                      Start Today’s Routine
                    </PillButton>
                  )}
                  <PillButton
                    fullWidth
                    size="lg"
                    variant={
                      activePlan && todaysPlanDay && !todaysPlanDay.isRest
                        ? 'secondary'
                        : 'primary'
                    }
                    onClick={() => startEmptyWorkout('Freestyle Session')}
                  >
                    <Plus className="w-4 h-4" />
                    Start Empty Workout
                  </PillButton>
                </div>
              </Card>
            </StaggerItem>

            {/* Offline Workout Music Player */}
            <StaggerItem>
              <WorkoutMusicPlayer compact />
            </StaggerItem>

            {/* Plan Days Quick Launch */}
            {activePlan && (
              <div className="space-y-2.5">
                <StaggerItem>
                  <div className="flex items-center justify-between px-1">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68] dark:text-[#9C9C97]">
                      FROM {activePlan.name.toUpperCase()}
                    </span>
                  </div>
                </StaggerItem>
                <div className="space-y-2">
                  {activePlan.days
                    .filter((d) => !d.isRest && d.exercises.length > 0)
                    .map((day) => (
                      <StaggerItem key={day.dayIndex}>
                        <Card padding="sm">
                          <div className="flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-[15px] font-bold text-[#111111] dark:text-[#F5F5F3] truncate">
                                {day.label}
                              </p>
                              <p className="text-xs text-[#6B6B68] dark:text-[#9C9C97] mt-0.5 truncate">
                                {day.exercises
                                  .slice(0, 3)
                                  .map((t) => exerciseMap.get(t.exerciseId)?.name)
                                  .filter(Boolean)
                                  .join(' · ')}
                              </p>
                            </div>
                            <PillButton
                              size="sm"
                              onClick={() => startWorkoutFromPlanDay(activePlan, day)}
                            >
                              Start
                            </PillButton>
                          </div>
                        </Card>
                      </StaggerItem>
                    ))}
                </div>
              </div>
            )}

            {/* Recent Workouts */}
            <StaggerItem>
              <div className="space-y-2.5">
                <span className="block px-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68] dark:text-[#9C9C97]">
                  RECENT SESSIONS
                </span>
                {state.workouts.length === 0 ? (
                  <Card padding="sm" className="text-center py-6">
                    <p className="text-sm font-bold text-[#111111] dark:text-[#F5F5F3]">
                      No workouts logged yet
                    </p>
                    <p className="text-xs text-[#6B6B68] dark:text-[#9C9C97] mt-1">
                      Start a session above to record your first workout.
                    </p>
                  </Card>
                ) : (
                  <Card padding="sm" className="divide-y divide-[#111111]/6 dark:divide-white/8">
                    {state.workouts.slice(0, 5).map((session) => (
                      <div key={session.id} className="py-3 first:pt-1 last:pb-1 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[15px] font-bold text-[#111111] dark:text-[#F5F5F3] truncate">
                            {session.name}
                          </p>
                          <span className="text-[11px] font-semibold tabular-nums text-[#6B6B68] dark:text-[#9C9C97] shrink-0">
                            {session.date}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Chip>{formatShortDuration(session.durationSec)}</Chip>
                          <Chip>{session.totalSets} sets</Chip>
                          {session.totalVolumeKg > 0 && (
                            <Chip>{formatVolume(session.totalVolumeKg, unit)}</Chip>
                          )}
                          {session.prCount > 0 && (
                            <Chip variant="coral">{session.prCount} PR</Chip>
                          )}
                        </div>
                      </div>
                    ))}
                  </Card>
                )}
              </div>
            </StaggerItem>
          </StaggerPage>
        )}
      </AnimatePresence>

      {/* Completed Workout Summary Modal */}
      <ModalSheet
        open={Boolean(lastCompletedSummary)}
        onClose={clearCompletedSummary}
        title="Workout Complete"
      >
        {lastCompletedSummary && (
          <div className="space-y-5 pb-2">
            <div className="text-center space-y-2 pt-2">
              <div className="w-14 h-14 rounded-full bg-[#111111] text-white dark:bg-[#F5F5F3] dark:text-[#111111] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-7 h-7 text-[#E8603C]" strokeWidth={2} />
              </div>
              <h3 className="text-xl font-extrabold tracking-tight text-[#111111] dark:text-[#F5F5F3]">
                {lastCompletedSummary.name}
              </h3>
              <p className="text-xs text-[#6B6B68] dark:text-[#9C9C97]">
                Saved to your offline workout history
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <Card padding="sm">
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#6B6B68]">
                  Duration
                </span>
                <span className="text-xl font-extrabold tabular-nums">
                  {formatShortDuration(lastCompletedSummary.durationSec)}
                </span>
              </Card>
              <Card padding="sm">
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#6B6B68]">
                  Total Volume
                </span>
                <span className="text-xl font-extrabold tabular-nums">
                  {formatVolume(lastCompletedSummary.totalVolumeKg, unit)}
                </span>
              </Card>
              <Card padding="sm">
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#6B6B68]">
                  Completed Sets
                </span>
                <span className="text-xl font-extrabold tabular-nums inline-flex items-center gap-1.5">
                  <Dumbbell className="w-4 h-4 text-[#6B6B68]" />
                  {lastCompletedSummary.totalSets}
                </span>
              </Card>
              <Card padding="sm">
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#6B6B68]">
                  New PRs
                </span>
                <span className="text-xl font-extrabold tabular-nums text-[#E8603C] inline-flex items-center gap-1.5">
                  <Trophy className="w-4 h-4" />
                  {lastCompletedSummary.prCount}
                </span>
              </Card>
            </div>

            {lastCompletedSummary.notes && (
              <Card padding="sm">
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#6B6B68] mb-1">
                  Notes
                </span>
                <p className="text-xs text-[#111111] dark:text-[#F5F5F3]">
                  {lastCompletedSummary.notes}
                </p>
              </Card>
            )}

            <PillButton fullWidth size="lg" onClick={clearCompletedSummary}>
              <Calendar className="w-4 h-4" />
              Done
            </PillButton>
          </div>
        )}
      </ModalSheet>
    </StaggerPage>
  );
};
