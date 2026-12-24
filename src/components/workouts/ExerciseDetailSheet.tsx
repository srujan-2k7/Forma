import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, Dumbbell, Plus, Trophy } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useApp } from '../../context/AppContext';
import { displayWeightUnit, estimate1RM, formatWeight } from '../../utils/format';
import { Card } from '../ui/Card';
import { Chip } from '../ui/Chip';
import { LineChart, LineChartPoint } from '../ui/LineChart';
import { ModalSheet } from '../ui/ModalSheet';
import { EASE_IN_OUT, StaggerItem, StaggerPage } from '../ui/MotionPrimitives';
import { PillButton } from '../ui/PillButton';

interface ExerciseDetailSheetProps {
  exerciseId: string | null;
  onClose: () => void;
  onSelectExercise?: (id: string) => void;
}

export const ExerciseDetailSheet: React.FC<ExerciseDetailSheetProps> = ({
  exerciseId,
  onClose,
  onSelectExercise,
}) => {
  const {
    state,
    exerciseMap,
    getExercisePR,
    addExerciseToActiveWorkout,
    addExerciseToPlanDay,
    activePlan,
    setActiveTab,
    setWorkoutsSubTab,
  } = useApp();

  const [planPickerOpen, setPlanPickerOpen] = useState(false);
  const [addedBanner, setAddedBanner] = useState<string | null>(null);

  const exercise = exerciseId ? exerciseMap.get(exerciseId) : undefined;
  const unit = state.profile.unitSystem;
  const weightUnit = displayWeightUnit(unit);

  const pr = useMemo(
    () => (exercise ? getExercisePR(exercise.id) : null),
    [exercise, state.workouts]
  );

  // Build historical performance chart for this exercise
  const historyPoints: LineChartPoint[] = useMemo(() => {
    if (!exercise) return [];
    const points: LineChartPoint[] = [];
    const chronological = [...state.workouts].sort((a, b) => a.startedAt - b.startedAt);
    chronological.forEach((session) => {
      const entry = session.exercises.find((e) => e.exerciseId === exercise.id);
      if (!entry) return;
      const completed = entry.sets.filter((s) => s.completed);
      if (completed.length === 0) return;

      let metric = 0;
      if (exercise.type === 'time') {
        metric = Math.max(...completed.map((s) => s.durationSec ?? 0));
      } else if (exercise.type === 'reps-only') {
        metric = Math.max(...completed.map((s) => s.reps));
      } else {
        const best1rm = Math.max(...completed.map((s) => estimate1RM(s.weight, s.reps)));
        metric = Number(formatWeight(best1rm, unit));
      }

      if (metric > 0) {
        points.push({
          label: session.date.slice(5),
          value: metric,
        });
      }
    });
    return points;
  }, [exercise, state.workouts, unit]);

  const handleAddToWorkout = () => {
    if (!exercise) return;
    addExerciseToActiveWorkout(exercise.id);
    setAddedBanner('Added to active workout');
    setTimeout(() => {
      setAddedBanner(null);
      onClose();
      setWorkoutsSubTab('train');
      setActiveTab('workouts');
    }, 500);
  };

  const handleAddToPlanDay = (dayIndex: number) => {
    if (!exercise || !activePlan) return;
    addExerciseToPlanDay(activePlan.id, dayIndex, exercise.id);
    setPlanPickerOpen(false);
    setAddedBanner(`Added to ${activePlan.name}`);
    setTimeout(() => setAddedBanner(null), 1800);
  };

  const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  return (
    <ModalSheet open={Boolean(exercise)} onClose={onClose} title={exercise?.name ?? ''}>
      {exercise && (
        <StaggerPage key={exercise.id} className="space-y-5 pb-4">
          {/* Outlined Tags */}
          <StaggerItem>
            <div className="flex flex-wrap gap-1.5">
              <Chip variant="coral">{exercise.category}</Chip>
              <Chip>{exercise.primaryMuscle}</Chip>
              <Chip>{exercise.equipment}</Chip>
              <Chip>{exercise.difficulty}</Chip>
              {exercise.isCustom && <Chip>Custom</Chip>}
            </div>
          </StaggerItem>

          <StaggerItem>
            <p className="text-[14px] leading-relaxed text-[#6B6B68] dark:text-[#9C9C97]">
              {exercise.description}
            </p>
          </StaggerItem>

          {/* Action Buttons */}
          <StaggerItem>
            <div className="grid grid-cols-2 gap-2.5">
              <PillButton onClick={handleAddToWorkout} fullWidth size="md">
                <Plus className="w-4 h-4" />
                Add to workout
              </PillButton>
              <PillButton
                variant="secondary"
                onClick={() => setPlanPickerOpen((v) => !v)}
                fullWidth
                size="md"
              >
                <Dumbbell className="w-4 h-4" />
                Add to plan
              </PillButton>
            </div>
          </StaggerItem>

          <AnimatePresence>
            {addedBanner && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.97 }}
                transition={{ duration: 0.2, ease: EASE_IN_OUT }}
                className="flex items-center justify-center gap-1.5 py-2 rounded-2xl bg-[#E8603C]/12 text-[#E8603C] text-xs font-semibold"
              >
                <Check className="w-4 h-4" />
                {addedBanner}
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {planPickerOpen && activePlan && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.98 }}
                transition={{ duration: 0.22, ease: EASE_IN_OUT }}
              >
                <Card padding="sm" className="border border-[#111111]/10 dark:border-white/10">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68] dark:text-[#9C9C97] mb-2.5">
                    Select day in {activePlan.name}
                  </p>
                  <div className="grid grid-cols-4 gap-1.5">
                    {activePlan.days.map((day) => (
                      <motion.button
                        key={day.dayIndex}
                        type="button"
                        whileTap={{ scale: 0.92 }}
                        onClick={() => handleAddToPlanDay(day.dayIndex)}
                        className="min-h-[40px] rounded-xl bg-[#ECECE8] dark:bg-[#1C1C1C] text-xs font-semibold text-[#111111] dark:text-[#F5F5F3] hover:bg-[#111111] hover:text-white dark:hover:bg-[#F5F5F3] dark:hover:text-[#111111] transition-colors cursor-pointer"
                      >
                        {dayNames[day.dayIndex]}
                      </motion.button>
                    ))}
                  </div>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Calisthenics Progression Path Ladder */}
          {exercise.progressionPath && exercise.progressionPath.length > 1 && (
            <StaggerItem>
              <Card padding="sm">
                <span className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68] dark:text-[#9C9C97] mb-3">
                  CALISTHENICS PROGRESSION PATH
                </span>
                <div className="space-y-1.5">
                  {exercise.progressionPath.map((stepId, idx) => {
                    const stepEx = exerciseMap.get(stepId);
                    if (!stepEx) return null;
                    const isCurrent = stepEx.id === exercise.id;
                    return (
                      <motion.button
                        key={stepId}
                        type="button"
                        whileTap={{ scale: 0.98 }}
                        onClick={() => onSelectExercise?.(stepId)}
                        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-2xl text-left transition-colors cursor-pointer min-h-[44px] ${
                          isCurrent
                            ? 'bg-[#111111] text-white dark:bg-[#F5F5F3] dark:text-[#111111]'
                            : 'bg-[#ECECE8]/70 dark:bg-[#161616] text-[#111111] dark:text-[#F5F5F3] hover:bg-[#E2E2DD] dark:hover:bg-[#2E2E2B]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center tabular-nums ${
                              isCurrent
                                ? 'bg-[#E8603C] text-white'
                                : 'bg-[#F7F7F5] dark:bg-[#0D0D0D] text-[#6B6B68]'
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <span className="text-[13px] font-semibold">{stepEx.name}</span>
                        </div>
                        {!isCurrent && <ArrowRight className="w-3.5 h-3.5 opacity-50" />}
                      </motion.button>
                    );
                  })}
                </div>
              </Card>
            </StaggerItem>
          )}

          {/* Personal Record & History Chart */}
          <StaggerItem>
            <Card padding="sm">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68] dark:text-[#9C9C97]">
                  PERSONAL RECORD & HISTORY
                </span>
                <Trophy className="w-4 h-4 text-[#E8603C]" strokeWidth={1.75} />
              </div>

          {pr && (pr.maxWeightKg > 0 || pr.maxReps > 0 || pr.maxDurationSec > 0) ? (
            <>
              <div className="grid grid-cols-3 gap-2 mb-4">
                {exercise.type === 'strength' && (
                  <>
                    <div className="p-2.5 rounded-2xl bg-[#ECECE8]/70 dark:bg-[#161616]">
                      <span className="block text-[10px] uppercase tracking-wider text-[#6B6B68] dark:text-[#9C9C97]">
                        Max Weight
                      </span>
                      <span className="text-base font-extrabold tabular-nums text-[#111111] dark:text-[#F5F5F3]">
                        {formatWeight(pr.maxWeightKg, unit)} {weightUnit}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-2xl bg-[#ECECE8]/70 dark:bg-[#161616]">
                      <span className="block text-[10px] uppercase tracking-wider text-[#6B6B68] dark:text-[#9C9C97]">
                        Est. 1RM
                      </span>
                      <span className="text-base font-extrabold tabular-nums text-[#E8603C]">
                        {formatWeight(pr.max1RMKg, unit)} {weightUnit}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-2xl bg-[#ECECE8]/70 dark:bg-[#161616]">
                      <span className="block text-[10px] uppercase tracking-wider text-[#6B6B68] dark:text-[#9C9C97]">
                        Best Reps
                      </span>
                      <span className="text-base font-extrabold tabular-nums text-[#111111] dark:text-[#F5F5F3]">
                        {pr.maxReps}
                      </span>
                    </div>
                  </>
                )}
                {exercise.type === 'reps-only' && (
                  <div className="col-span-3 p-2.5 rounded-2xl bg-[#ECECE8]/70 dark:bg-[#161616]">
                    <span className="block text-[10px] uppercase tracking-wider text-[#6B6B68] dark:text-[#9C9C97]">
                      Max Unbroken Reps
                    </span>
                    <span className="text-lg font-extrabold tabular-nums text-[#E8603C]">
                      {pr.maxReps} reps
                    </span>
                  </div>
                )}
                {exercise.type === 'time' && (
                  <div className="col-span-3 p-2.5 rounded-2xl bg-[#ECECE8]/70 dark:bg-[#161616]">
                    <span className="block text-[10px] uppercase tracking-wider text-[#6B6B68] dark:text-[#9C9C97]">
                      Best Hold / Duration
                    </span>
                    <span className="text-lg font-extrabold tabular-nums text-[#E8603C]">
                      {pr.maxDurationSec}s
                    </span>
                  </div>
                )}
              </div>
              <LineChart
                data={historyPoints}
                height={110}
                unit={
                  exercise.type === 'time'
                    ? 's'
                    : exercise.type === 'reps-only'
                    ? 'reps'
                    : weightUnit
                }
              />
            </>
          ) : (
            <p className="text-xs text-[#6B6B68] dark:text-[#9C9C97]">
              No logged sets yet. Complete this movement in a workout to unlock your PR curve.
            </p>
          )}
            </Card>
          </StaggerItem>

          {/* Muscles Worked */}
          <StaggerItem>
            <Card padding="sm">
              <span className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68] dark:text-[#9C9C97] mb-2">
                MUSCLES WORKED
              </span>
              <p className="text-sm font-semibold text-[#111111] dark:text-[#F5F5F3]">
                Primary: {exercise.primaryMuscle}
              </p>
              {exercise.secondaryMuscles.length > 0 && (
                <p className="text-xs text-[#6B6B68] dark:text-[#9C9C97] mt-1">
                  Secondary: {exercise.secondaryMuscles.join(' · ')}
                </p>
              )}
            </Card>
          </StaggerItem>

          {/* Step-by-step Instructions */}
          <StaggerItem>
            <div>
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68] dark:text-[#9C9C97] mb-2.5">
                HOW TO PERFORM
              </h3>
              <ol className="space-y-2.5">
                {exercise.instructions.map((step, i) => (
                  <li key={i} className="flex gap-3 text-[13px] leading-relaxed text-[#111111] dark:text-[#F5F5F3]">
                    <span className="w-5 h-5 rounded-full bg-[#E8E8E4] dark:bg-[#1C1C1C] text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                      {i + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          </StaggerItem>

          {/* Common Mistakes & Tips */}
          {exercise.tips.length > 0 && (
            <StaggerItem>
              <div>
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68] dark:text-[#9C9C97] mb-2">
                  FORM CUES & MISTAKES TO AVOID
                </h3>
                <ul className="space-y-2">
                  {exercise.tips.map((tip, i) => (
                    <li
                      key={i}
                      className="flex gap-2.5 text-[13px] text-[#6B6B68] dark:text-[#9C9C97]"
                    >
                      <span className="text-[#E8603C] font-bold shrink-0">–</span>
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </StaggerItem>
          )}
        </StaggerPage>
      )}
    </ModalSheet>
  );
};
