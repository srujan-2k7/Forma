import React, { useState } from 'react';
import { Check, Copy, Edit3, Play, Plus, Trash2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Card } from '../components/ui/Card';
import { Chip } from '../components/ui/Chip';
import { ModalSheet } from '../components/ui/ModalSheet';
import { EASE_IN_OUT, StaggerItem, StaggerPage } from '../components/ui/MotionPrimitives';
import { PillButton } from '../components/ui/PillButton';
import { ExerciseLibraryView } from '../components/workouts/ExerciseLibraryView';
import { useApp } from '../context/AppContext';
import { DifficultyLevel, PlanDay, WorkoutPlan } from '../types/workout';
import { uid } from '../utils/format';

const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function createEmptyPlan(): WorkoutPlan {
  return {
    id: uid('plan'),
    name: 'Custom Split',
    description: 'Personalized weekly training schedule.',
    level: 'Intermediate',
    daysPerWeek: 4,
    isBuiltIn: false,
    days: DAY_NAMES.map((_, i) => ({
      dayIndex: i,
      label: i % 2 === 0 ? `Training Day ${Math.floor(i / 2) + 1}` : 'Rest Day',
      isRest: i % 2 !== 0,
      exercises: [],
    })),
  };
}

export const PlansPage: React.FC = () => {
  const {
    state,
    exerciseMap,
    activePlan,
    setActivePlan,
    savePlan,
    duplicatePlan,
    deletePlan,
    startWorkoutFromPlanDay,
    setSelectedExerciseId,
  } = useApp();

  const [inspectedPlanId, setInspectedPlanId] = useState<string>(
    activePlan?.id ?? state.plans[0]?.id ?? ''
  );
  const [editingPlan, setEditingPlan] = useState<WorkoutPlan | null>(null);
  const [pickingForDayIdx, setPickingForDayIdx] = useState<number | null>(null);

  const selectedPlan =
    state.plans.find((p) => p.id === inspectedPlanId) ?? activePlan ?? state.plans[0];

  const handleOpenNewPlan = () => {
    setEditingPlan(createEmptyPlan());
  };

  const handleOpenEdit = (plan: WorkoutPlan) => {
    setEditingPlan(JSON.parse(JSON.stringify(plan)) as WorkoutPlan);
  };

  const updateEditingDay = (dayIdx: number, patch: Partial<PlanDay>) => {
    if (!editingPlan) return;
    setEditingPlan({
      ...editingPlan,
      days: editingPlan.days.map((d) => (d.dayIndex === dayIdx ? { ...d, ...patch } : d)),
    });
  };

  const handlePickExerciseForEditDay = (exerciseId: string) => {
    if (!editingPlan || pickingForDayIdx === null) return;
    const ex = exerciseMap.get(exerciseId);
    setEditingPlan({
      ...editingPlan,
      days: editingPlan.days.map((d) => {
        if (d.dayIndex !== pickingForDayIdx) return d;
        return {
          ...d,
          isRest: false,
          label: d.isRest ? `${ex?.primaryMuscle ?? 'Training'} Day` : d.label,
          exercises: [
            ...d.exercises,
            {
              id: uid('pe'),
              exerciseId,
              targetSets: 3,
              targetReps: ex?.type === 'time' ? '30s' : '8-12',
            },
          ],
        };
      }),
    });
    setPickingForDayIdx(null);
  };

  const handleSaveEditingPlan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPlan || !editingPlan.name.trim()) return;
    const activeDaysCount = editingPlan.days.filter((d) => !d.isRest).length;
    const finalized: WorkoutPlan = {
      ...editingPlan,
      name: editingPlan.name.trim(),
      daysPerWeek: activeDaysCount,
    };
    savePlan(finalized);
    setInspectedPlanId(finalized.id);
    setEditingPlan(null);
  };

  return (
    <StaggerPage className="space-y-4 pb-28">
      {/* Header */}
      <StaggerItem>
        <header className="flex items-center justify-between pt-2">
          <div>
            <h1 className="text-[28px] leading-tight font-extrabold tracking-tight text-[#111111] dark:text-[#F5F5F3]">
              Plans
            </h1>
            <p className="text-xs text-[#6B6B68] dark:text-[#9C9C97]">
              Weekly routines & calisthenics templates
            </p>
          </div>
          <PillButton size="sm" onClick={handleOpenNewPlan}>
            <Plus className="w-4 h-4" />
            New Plan
          </PillButton>
        </header>
      </StaggerItem>

      {/* Horizontal Plan Selector Strip */}
      <StaggerItem>
        <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
          {state.plans.map((plan) => {
            const isInspected = selectedPlan?.id === plan.id;
            const isActive = state.activePlanId === plan.id;
            return (
              <motion.button
                key={plan.id}
                type="button"
                onClick={() => setInspectedPlanId(plan.id)}
                whileTap={{ scale: 0.96 }}
                whileHover={{ scale: 1.015 }}
                transition={{ duration: 0.16, ease: EASE_IN_OUT }}
                className={`min-w-[205px] max-w-[225px] text-left p-4 rounded-[22px] shrink-0 transition-colors cursor-pointer border ${
                  isInspected
                    ? 'bg-[#111111] text-white border-[#111111] dark:bg-[#F5F5F3] dark:text-[#111111] dark:border-[#F5F5F3]'
                    : 'bg-white text-[#111111] border-[#111111]/6 dark:bg-[#0D0D0D] dark:border-transparent dark:text-[#F5F5F3]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span
                    className={`text-[10px] font-bold uppercase tracking-[0.12em] ${
                      isActive
                        ? 'text-[#E8603C]'
                        : isInspected
                        ? 'text-white/60 dark:text-black/60'
                        : 'text-[#6B6B68] dark:text-[#9C9C97]'
                    }`}
                  >
                    {isActive ? 'ACTIVE PLAN' : `${plan.daysPerWeek} DAYS / WK`}
                  </span>
                </div>
                <p className="text-[15px] font-bold tracking-tight truncate">{plan.name}</p>
                <p
                  className={`text-[11px] mt-1 ${
                    isInspected
                      ? 'text-white/70 dark:text-black/65'
                      : 'text-[#6B6B68] dark:text-[#9C9C97]'
                  }`}
                >
                  {plan.level} · {plan.daysPerWeek}d/wk
                </p>
              </motion.button>
            );
          })}
        </div>
      </StaggerItem>

      {/* Selected Plan Detail */}
      <AnimatePresence mode="wait">
        {selectedPlan && (
          <StaggerPage key={selectedPlan.id} className="space-y-3.5">
            <StaggerItem>
              <Card>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-[20px] font-extrabold tracking-tight text-[#111111] dark:text-[#F5F5F3]">
                        {selectedPlan.name}
                      </h2>
                    </div>
                    <p className="text-xs text-[#6B6B68] dark:text-[#9C9C97] mt-1 leading-relaxed">
                      {selectedPlan.description}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 mt-3">
                  <Chip>{selectedPlan.level}</Chip>
                  <Chip>{selectedPlan.daysPerWeek} days / week</Chip>
                  {selectedPlan.isBuiltIn && <Chip>Template</Chip>}
                </div>

                <div className="flex flex-wrap items-center gap-2 mt-4 pt-3 border-t border-[#111111]/6 dark:border-white/8">
                  {state.activePlanId !== selectedPlan.id ? (
                    <PillButton size="sm" onClick={() => setActivePlan(selectedPlan.id)}>
                      <Check className="w-3.5 h-3.5" />
                      Set Active
                    </PillButton>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#E8603C] px-2">
                      <Check className="w-4 h-4" />
                      Active Plan
                    </span>
                  )}

                  <PillButton
                    size="sm"
                    variant="secondary"
                    onClick={() => handleOpenEdit(selectedPlan)}
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Edit
                  </PillButton>

                  <PillButton
                    size="sm"
                    variant="secondary"
                    onClick={() => duplicatePlan(selectedPlan.id)}
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Duplicate
                  </PillButton>

                  {state.plans.length > 1 && (
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.9 }}
                      onClick={() => deletePlan(selectedPlan.id)}
                      aria-label={`Delete ${selectedPlan.name}`}
                      className="w-9 h-9 rounded-full flex items-center justify-center text-[#9A9A95] hover:text-[#E8603C] ml-auto cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </motion.button>
                  )}
                </div>
              </Card>
            </StaggerItem>

            {/* 7-Day Breakdown */}
            <div className="space-y-2.5">
              {selectedPlan.days.map((day) => (
                <StaggerItem key={day.dayIndex}>
                  <Card padding="sm">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-9 h-9 rounded-full bg-[#ECECE8] dark:bg-[#1C1C1C] text-xs font-bold flex items-center justify-center shrink-0 text-[#111111] dark:text-[#F5F5F3]">
                          {DAY_NAMES[day.dayIndex]}
                        </span>
                        <div className="min-w-0">
                          <p className="text-[15px] font-bold text-[#111111] dark:text-[#F5F5F3] truncate">
                            {day.label}
                          </p>
                          <p className="text-[11px] text-[#6B6B68] dark:text-[#9C9C97]">
                            {day.isRest
                              ? 'Recovery'
                              : `${day.exercises.length} exercises`}
                          </p>
                        </div>
                      </div>

                      {!day.isRest && day.exercises.length > 0 && (
                        <PillButton
                          size="sm"
                          onClick={() => startWorkoutFromPlanDay(selectedPlan, day)}
                        >
                          <Play className="w-3 h-3 fill-current" />
                          Start
                        </PillButton>
                      )}
                    </div>

                    {!day.isRest && day.exercises.length > 0 && (
                      <div className="divide-y divide-[#111111]/6 dark:divide-white/8 mt-2 pt-1 border-t border-[#111111]/6 dark:border-white/8">
                        {day.exercises.map((target) => {
                          const ex = exerciseMap.get(target.exerciseId);
                          if (!ex) return null;
                          return (
                            <motion.button
                              key={target.id}
                              type="button"
                              whileTap={{ scale: 0.985 }}
                              onClick={() => setSelectedExerciseId(ex.id)}
                              className="w-full flex items-center justify-between py-2 text-left cursor-pointer hover:text-[#E8603C] transition-colors"
                            >
                              <span className="text-[13px] font-medium truncate pr-2">
                                {ex.name}
                              </span>
                              <span className="text-xs font-bold tabular-nums text-[#6B6B68] dark:text-[#9C9C97] shrink-0">
                                {target.targetSets} × {target.targetReps}
                              </span>
                            </motion.button>
                          );
                        })}
                      </div>
                    )}
                  </Card>
                </StaggerItem>
              ))}
            </div>
          </StaggerPage>
        )}
      </AnimatePresence>

      {/* Plan Editor Modal */}
      <ModalSheet
        open={Boolean(editingPlan)}
        onClose={() => setEditingPlan(null)}
        title={editingPlan ? `Edit · ${editingPlan.name}` : 'Edit Plan'}
      >
        {editingPlan && (
          <form onSubmit={handleSaveEditingPlan} className="space-y-4 pb-4">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68] mb-1.5">
                Plan Name
              </label>
              <input
                type="text"
                required
                value={editingPlan.name}
                onChange={(e) =>
                  setEditingPlan({ ...editingPlan, name: e.target.value })
                }
                className="w-full h-11 px-4 rounded-2xl bg-white dark:bg-[#0D0D0D] text-sm font-semibold border border-[#111111]/10 dark:border-white/10"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68] mb-1.5">
                Description
              </label>
              <input
                type="text"
                value={editingPlan.description}
                onChange={(e) =>
                  setEditingPlan({ ...editingPlan, description: e.target.value })
                }
                className="w-full h-11 px-4 rounded-2xl bg-white dark:bg-[#0D0D0D] text-sm border border-[#111111]/10 dark:border-white/10"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68] mb-1.5">
                Difficulty Level
              </label>
              <div className="flex gap-2">
                {(['Beginner', 'Intermediate', 'Advanced'] as DifficultyLevel[]).map((lvl) => (
                  <Chip
                    key={lvl}
                    active={editingPlan.level === lvl}
                    onClick={() => setEditingPlan({ ...editingPlan, level: lvl })}
                  >
                    {lvl}
                  </Chip>
                ))}
              </div>
            </div>

            <div className="space-y-2.5 pt-2">
              <span className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68]">
                Weekly Days
              </span>
              {editingPlan.days.map((day) => (
                <Card key={day.dayIndex} padding="sm">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-[#E8603C]">
                      {DAY_NAMES[day.dayIndex]}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateEditingDay(day.dayIndex, {
                          isRest: !day.isRest,
                          label: !day.isRest ? 'Rest Day' : `Training Day`,
                        })
                      }
                      className="text-xs font-semibold text-[#6B6B68] cursor-pointer"
                    >
                      {day.isRest ? 'Make Training Day' : 'Mark Rest Day'}
                    </button>
                  </div>

                  {!day.isRest && (
                    <div className="space-y-2">
                      <input
                        type="text"
                        value={day.label}
                        onChange={(e) =>
                          updateEditingDay(day.dayIndex, { label: e.target.value })
                        }
                        className="w-full h-10 px-3 rounded-xl bg-[#ECECE8] dark:bg-[#1C1C1C] text-xs font-bold"
                        placeholder="Day focus (e.g., Push)"
                      />

                      {day.exercises.map((t, exIdx) => {
                        const ex = exerciseMap.get(t.exerciseId);
                        return (
                          <div
                            key={t.id}
                            className="flex items-center gap-2 text-xs bg-[#ECECE8]/60 dark:bg-[#1C1C1C]/60 p-2 rounded-xl"
                          >
                            <span className="flex-1 font-semibold truncate">
                              {ex?.name ?? t.exerciseId}
                            </span>
                            <input
                              type="number"
                              min="1"
                              max="12"
                              value={t.targetSets}
                              onChange={(e) => {
                                const val = parseInt(e.target.value, 10) || 1;
                                const nextEx = day.exercises.map((item, idx) =>
                                  idx === exIdx ? { ...item, targetSets: val } : item
                                );
                                updateEditingDay(day.dayIndex, { exercises: nextEx });
                              }}
                              aria-label="Target sets"
                              className="w-11 h-8 rounded-lg bg-white dark:bg-[#0D0D0D] text-center font-bold tabular-nums"
                            />
                            <span>×</span>
                            <input
                              type="text"
                              value={t.targetReps}
                              onChange={(e) => {
                                const nextEx = day.exercises.map((item, idx) =>
                                  idx === exIdx
                                    ? { ...item, targetReps: e.target.value }
                                    : item
                                );
                                updateEditingDay(day.dayIndex, { exercises: nextEx });
                              }}
                              aria-label="Target reps"
                              className="w-14 h-8 rounded-lg bg-white dark:bg-[#0D0D0D] text-center font-bold tabular-nums"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const nextEx = day.exercises.filter((_, idx) => idx !== exIdx);
                                updateEditingDay(day.dayIndex, { exercises: nextEx });
                              }}
                              aria-label="Remove exercise"
                              className="p-1 text-[#9A9A95] hover:text-[#E8603C] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        );
                      })}

                      <button
                        type="button"
                        onClick={() => setPickingForDayIdx(day.dayIndex)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#111111] dark:text-[#F5F5F3] py-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add exercise
                      </button>
                    </div>
                  )}
                </Card>
              ))}
            </div>

            <PillButton type="submit" fullWidth size="lg">
              Save Plan
            </PillButton>
          </form>
        )}
      </ModalSheet>

      {/* Exercise Picker for Plan Day */}
      <ModalSheet
        open={pickingForDayIdx !== null}
        onClose={() => setPickingForDayIdx(null)}
        title={
          pickingForDayIdx !== null
            ? `Add to ${DAY_NAMES[pickingForDayIdx]}`
            : 'Add Exercise'
        }
      >
        <ExerciseLibraryView
          pickerMode
          onPickExercise={handlePickExerciseForEditDay}
        />
      </ModalSheet>
    </StaggerPage>
  );
};
