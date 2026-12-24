import React, { useEffect, useMemo, useState } from 'react';
import { Check, Plus, RotateCcw, Timer, Trash2, Trophy } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useApp } from '../../context/AppContext';
import {
  displayWeightUnit,
  formatDuration,
  formatWeight,
  toCanonicalKg,
  toDisplayWeightNumber,
} from '../../utils/format';
import { Card } from '../ui/Card';
import { Chip } from '../ui/Chip';
import { ModalSheet } from '../ui/ModalSheet';
import { EASE_IN_OUT, StaggerItem } from '../ui/MotionPrimitives';
import { PillButton } from '../ui/PillButton';
import { TimelineBar, TimelineSegment } from '../ui/TimelineBar';
import { ExerciseLibraryView } from './ExerciseLibraryView';
import { WorkoutMusicPlayer } from './WorkoutMusicPlayer';

interface ActiveSessionViewProps {
  onInspectExercise: (id: string) => void;
}

export const ActiveSessionView: React.FC<ActiveSessionViewProps> = ({ onInspectExercise }) => {
  const {
    state,
    exerciseMap,
    restTimer,
    startRestTimer,
    adjustRestTimer,
    stopRestTimer,
    addExerciseToActiveWorkout,
    removeExerciseFromActiveWorkout,
    addSetToActiveExercise,
    removeSetFromActiveExercise,
    updateSetInActiveWorkout,
    toggleSetComplete,
    finishActiveWorkout,
    discardActiveWorkout,
    updateActiveWorkoutName,
    getPreviousSetsForExercise,
  } = useApp();

  const active = state.activeWorkout;
  const unit = state.profile.unitSystem;
  const weightUnit = displayWeightUnit(unit);

  const [elapsedSec, setElapsedSec] = useState(() =>
    active ? Math.max(0, Math.floor((Date.now() - active.startedAt) / 1000)) : 0
  );
  const [pickerOpen, setPickerOpen] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [finishNotes, setFinishNotes] = useState('');
  const [finishSheetOpen, setFinishSheetOpen] = useState(false);

  useEffect(() => {
    if (!active) return;
    setElapsedSec(Math.max(0, Math.floor((Date.now() - active.startedAt) / 1000)));
    const id = window.setInterval(() => {
      setElapsedSec(Math.max(0, Math.floor((Date.now() - active.startedAt) / 1000)));
    }, 1000);
    return () => window.clearInterval(id);
  }, [active?.id, active?.startedAt]);

  const { segments, progressPct, dots, completedSetsCount, totalSetsCount, liveVolumeKg, prCount } =
    useMemo(() => {
      if (!active) {
        return {
          segments: [{ id: 'empty', type: 'remaining' as const, flex: 1 }],
          progressPct: 0,
          dots: [],
          completedSetsCount: 0,
          totalSetsCount: 0,
          liveVolumeKg: 0,
          prCount: 0,
        };
      }

      const allSets = active.exercises.flatMap((e) => e.sets);
      const total = allSets.length;
      const done = allSets.filter((s) => s.completed).length;
      const prs = allSets.filter((s) => s.completed && s.isPR).length;
      const vol = allSets.reduce(
        (acc, s) => (s.completed ? acc + s.weight * s.reps : acc),
        0
      );

      const segs: TimelineSegment[] = [];
      allSets.forEach((s, idx) => {
        segs.push({
          id: s.id,
          type: s.completed ? 'completed' : 'remaining',
          flex: 2,
        });
        if (idx < allSets.length - 1) {
          segs.push({
            id: `r_${s.id}`,
            type: s.completed ? 'rest' : 'remaining',
            flex: 1,
          });
        }
      });

      const dotPositions =
        total > 0 ? allSets.map((_, i) => ((i + 0.5) / total) * 100) : [25, 50, 75];

      return {
        segments: segs.length ? segs : [{ id: 'empty', type: 'remaining' as const, flex: 1 }],
        progressPct: total > 0 ? Math.round((done / total) * 100) : 8,
        dots: dotPositions,
        completedSetsCount: done,
        totalSetsCount: total,
        liveVolumeKg: vol,
        prCount: prs,
      };
    }, [active]);

  if (!active) return null;

  // Rest timer ring math
  const restPct =
    restTimer.totalSec > 0 ? (restTimer.remainingSec / restTimer.totalSec) * 100 : 0;
  const rSize = 44;
  const rStroke = 3.5;
  const rRadius = (rSize - rStroke) / 2;
  const rCirc = 2 * Math.PI * rRadius;
  const rOffset = rCirc - (restPct / 100) * rCirc;

  return (
    <div className="space-y-4 pb-6">
      {/* Session Header + Giant Elapsed Timer (Screenshot 2 inspired!) */}
      <StaggerItem>
        <Card>
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#E8603C]">
                ACTIVE SESSION
              </span>
              <input
                type="text"
                value={active.name}
                onChange={(e) => updateActiveWorkoutName(e.target.value)}
                aria-label="Workout session title"
                className="w-full bg-transparent text-[20px] font-bold tracking-tight text-[#111111] dark:text-[#F5F5F3] focus:outline-none truncate mt-0.5"
              />
            </div>
            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              whileHover={{ scale: 1.05 }}
              transition={{ duration: 0.16, ease: EASE_IN_OUT }}
              onClick={() =>
                restTimer.running ? stopRestTimer() : startRestTimer(state.profile.defaultRestSec)
              }
              aria-label="Toggle rest timer"
              className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                restTimer.running
                  ? 'bg-[#E8603C] text-white'
                  : 'bg-[#ECECE8] dark:bg-[#1C1C1C] text-[#111111] dark:text-[#F5F5F3]'
              }`}
            >
              <Timer className="w-4 h-4" strokeWidth={1.75} />
            </motion.button>
          </div>

          {/* Giant crisp elapsed numerals */}
          <div className="my-2 text-center">
            <p className="text-[48px] leading-none font-light tracking-tight tabular-nums text-[#111111] dark:text-[#F5F5F3]">
              {formatDuration(elapsedSec)}
            </p>
            <p className="text-[11px] font-semibold text-[#6B6B68] dark:text-[#9C9C97] mt-1.5 tabular-nums">
              {completedSetsCount}/{totalSetsCount} sets · {Math.round(toDisplayWeightNumber(liveVolumeKg, unit))}{' '}
              {weightUnit} volume
              {prCount > 0 && (
                <span className="text-[#E8603C] font-bold"> · {prCount} PR</span>
              )}
            </p>
          </div>

          <TimelineBar
            segments={segments}
            progressPercent={progressPct}
            dots={dots}
            showNowBadge
          />
        </Card>
      </StaggerItem>

      {/* Circular Rest Timer Banner */}
      <AnimatePresence>
        {restTimer.running && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ duration: 0.25, ease: EASE_IN_OUT }}
          >
            <Card padding="sm" variant="inverted">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="relative w-11 h-11 flex items-center justify-center">
                    <svg width={rSize} height={rSize} className="-rotate-90">
                      <circle
                        cx={rSize / 2}
                        cy={rSize / 2}
                        r={rRadius}
                        fill="none"
                        stroke="currentColor"
                        className="opacity-20"
                        strokeWidth={rStroke}
                      />
                      <motion.circle
                        cx={rSize / 2}
                        cy={rSize / 2}
                        r={rRadius}
                        fill="none"
                        stroke="#E8603C"
                        strokeWidth={rStroke}
                        strokeLinecap="round"
                        strokeDasharray={rCirc}
                        animate={{ strokeDashoffset: rOffset }}
                        transition={{ duration: 0.25, ease: EASE_IN_OUT }}
                      />
                    </svg>
                    <span className="absolute text-[11px] font-bold tabular-nums">
                      {restTimer.remainingSec}s
                    </span>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.12em] opacity-65">
                      REST TIMER
                    </p>
                    <p className="text-sm font-bold tabular-nums">
                      {formatDuration(restTimer.remainingSec)} remaining
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.92 }}
                    onClick={() => adjustRestTimer(-15)}
                    className="min-h-[36px] px-2.5 rounded-full bg-white/16 text-white dark:bg-black/10 dark:text-[#111111] text-xs font-bold cursor-pointer"
                  >
                    -15s
                  </motion.button>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.92 }}
                    onClick={() => adjustRestTimer(15)}
                    className="min-h-[36px] px-2.5 rounded-full bg-white/16 text-white dark:bg-black/10 dark:text-[#111111] text-xs font-bold cursor-pointer"
                  >
                    +15s
                  </motion.button>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.92 }}
                    onClick={stopRestTimer}
                    className="min-h-[36px] px-3 rounded-full bg-[#E8603C] text-white text-xs font-bold cursor-pointer"
                  >
                    Skip
                  </motion.button>
                </div>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Offline Workout Music Player */}
      <StaggerItem>
        <WorkoutMusicPlayer />
      </StaggerItem>

      {/* Exercises List */}
      {active.exercises.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: EASE_IN_OUT }}
        >
          <Card className="text-center py-8 space-y-3">
            <p className="text-base font-bold text-[#111111] dark:text-[#F5F5F3]">
              Empty session ready
            </p>
            <p className="text-xs text-[#6B6B68] dark:text-[#9C9C97]">
              Add exercises from the 430+ movement library to begin logging sets.
            </p>
            <PillButton onClick={() => setPickerOpen(true)}>
              <Plus className="w-4 h-4" />
              Add Exercise
            </PillButton>
          </Card>
        </motion.div>
      ) : (
        <div className="space-y-3.5">
          <AnimatePresence>
            {active.exercises.map((entry) => {
              const ex = exerciseMap.get(entry.exerciseId);
              if (!ex) return null;
              const prevSets = getPreviousSetsForExercise(entry.exerciseId);
              const isTime = ex.type === 'time';
              const isRepsOnly = ex.type === 'reps-only';

              return (
                <motion.div
                  key={entry.id}
                  initial={{ opacity: 0, y: 20, scale: 0.985 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.985 }}
                  transition={{ duration: 0.28, ease: EASE_IN_OUT }}
                >
                  <Card padding="sm">
                    {/* Exercise Header */}
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <button
                        type="button"
                        onClick={() => onInspectExercise(ex.id)}
                        className="text-left min-w-0 cursor-pointer group"
                      >
                        <h3 className="text-[16px] font-bold text-[#111111] dark:text-[#F5F5F3] truncate group-hover:text-[#E8603C] transition-colors">
                          {ex.name}
                        </h3>
                        <div className="flex items-center gap-1.5 mt-1">
                          <Chip>{ex.primaryMuscle}</Chip>
                          <Chip>{ex.equipment}</Chip>
                        </div>
                      </button>
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.88 }}
                        onClick={() => removeExerciseFromActiveWorkout(entry.id)}
                        aria-label={`Remove ${ex.name}`}
                        className="w-10 h-10 rounded-full flex items-center justify-center text-[#9A9A95] hover:text-[#E8603C] cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                      </motion.button>
                    </div>

                    {/* Column Labels */}
                    <div className="grid grid-cols-[32px_1fr_72px_68px_46px] gap-1.5 items-center px-1 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#9A9A95]">
                      <span>Set</span>
                      <span>Prev</span>
                      <span className="text-center">
                        {isTime ? 'Wt' : isRepsOnly ? '+Wt' : weightUnit}
                      </span>
                      <span className="text-center">{isTime ? 'Sec' : 'Reps'}</span>
                      <span className="text-center">Done</span>
                    </div>

                    {/* Set Rows */}
                    <div className="space-y-1.5">
                      <AnimatePresence initial={false}>
                        {entry.sets.map((s, idx) => {
                          const prev = prevSets[idx];
                          const prevLabel = prev
                            ? isTime
                              ? `${prev.durationSec ?? 0}s`
                              : prev.weight > 0
                              ? `${formatWeight(prev.weight, unit)}×${prev.reps}`
                              : `${prev.reps} reps`
                            : '—';

                          return (
                            <motion.div
                              key={s.id}
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -6 }}
                              transition={{ duration: 0.2, ease: EASE_IN_OUT }}
                              className={`grid grid-cols-[32px_1fr_72px_68px_46px] gap-1.5 items-center rounded-2xl px-1 py-1 transition-colors duration-200 ${
                                s.completed
                                  ? 'bg-[#111111]/5 dark:bg-white/6'
                                  : 'bg-transparent'
                              }`}
                            >
                              {/* Set Index */}
                              <div className="flex flex-col items-center">
                                <span className="text-xs font-bold tabular-nums text-[#6B6B68] dark:text-[#9C9C97]">
                                  {idx + 1}
                                </span>
                                {s.completed && s.isPR && (
                                  <motion.span
                                    initial={{ scale: 0.5, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                    transition={{ duration: 0.24, ease: EASE_IN_OUT }}
                                    className="inline-flex items-center gap-0.5 text-[9px] font-extrabold text-[#E8603C] uppercase tracking-wider"
                                  >
                                    PR
                                  </motion.span>
                                )}
                              </div>

                              {/* Previous Performance */}
                              <button
                                type="button"
                                onClick={() => {
                                  if (!prev) return;
                                  updateSetInActiveWorkout(entry.id, s.id, {
                                    weight: prev.weight,
                                    reps: prev.reps,
                                    durationSec: prev.durationSec,
                                  });
                                }}
                                className="text-left text-[11px] font-medium tabular-nums text-[#9A9A95] truncate cursor-pointer hover:text-[#111111] dark:hover:text-white"
                                title="Tap to copy previous set"
                              >
                                {prevLabel}
                              </button>

                              {/* Weight Input */}
                              <input
                                type="number"
                                step="0.5"
                                min="0"
                                aria-label={`Set ${idx + 1} weight`}
                                value={s.weight === 0 ? '' : toDisplayWeightNumber(s.weight, unit)}
                                placeholder="0"
                                onChange={(e) => {
                                  const val = parseFloat(e.target.value);
                                  updateSetInActiveWorkout(entry.id, s.id, {
                                    weight: Number.isFinite(val) ? toCanonicalKg(val, unit) : 0,
                                  });
                                }}
                                className="h-10 w-full rounded-xl bg-[#ECECE8] dark:bg-[#1C1C1C] text-center text-sm font-bold tabular-nums text-[#111111] dark:text-[#F5F5F3]"
                              />

                              {/* Reps or Time Input */}
                              {isTime ? (
                                <input
                                  type="number"
                                  min="1"
                                  aria-label={`Set ${idx + 1} seconds`}
                                  value={s.durationSec ?? ''}
                                  placeholder="30"
                                  onChange={(e) => {
                                    const val = parseInt(e.target.value, 10);
                                    updateSetInActiveWorkout(entry.id, s.id, {
                                      durationSec: Number.isFinite(val) ? val : 0,
                                    });
                                  }}
                                  className="h-10 w-full rounded-xl bg-[#ECECE8] dark:bg-[#1C1C1C] text-center text-sm font-bold tabular-nums text-[#111111] dark:text-[#F5F5F3]"
                                />
                              ) : (
                                <input
                                  type="number"
                                  min="0"
                                  aria-label={`Set ${idx + 1} reps`}
                                  value={s.reps === 0 ? '' : s.reps}
                                  placeholder="10"
                                  onChange={(e) => {
                                    const val = parseInt(e.target.value, 10);
                                    updateSetInActiveWorkout(entry.id, s.id, {
                                      reps: Number.isFinite(val) ? val : 0,
                                    });
                                  }}
                                  className="h-10 w-full rounded-xl bg-[#ECECE8] dark:bg-[#1C1C1C] text-center text-sm font-bold tabular-nums text-[#111111] dark:text-[#F5F5F3]"
                                />
                              )}

                              {/* Checkmark Button (44px tap target) */}
                              <motion.button
                                type="button"
                                whileTap={{ scale: 0.86 }}
                                animate={{ scale: s.completed ? [1, 1.08, 1] : 1 }}
                                transition={{ duration: 0.2, ease: EASE_IN_OUT }}
                                onClick={() => toggleSetComplete(entry.id, s.id)}
                                aria-label={`Complete set ${idx + 1}`}
                                className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-colors duration-200 cursor-pointer ${
                                  s.completed
                                    ? s.isPR
                                      ? 'bg-[#E8603C] text-white'
                                      : 'bg-[#111111] text-white dark:bg-[#F5F5F3] dark:text-[#111111]'
                                    : 'bg-[#ECECE8] text-[#6B6B68] dark:bg-[#1C1C1C] dark:text-[#9C9C97]'
                                }`}
                              >
                                <Check className="w-4 h-4" strokeWidth={2.5} />
                              </motion.button>
                            </motion.div>
                          );
                        })}
                      </AnimatePresence>
                    </div>

                    {/* Add/Remove Set Controls */}
                    <div className="flex items-center justify-between mt-3 pt-2 border-t border-[#111111]/6 dark:border-white/8">
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.94 }}
                        onClick={() => addSetToActiveExercise(entry.id)}
                        className="min-h-[36px] px-3 rounded-full text-xs font-semibold text-[#111111] dark:text-[#F5F5F3] hover:bg-black/5 dark:hover:bg-white/5 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add Set
                      </motion.button>
                      {entry.sets.length > 1 && (
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.94 }}
                          onClick={() =>
                            removeSetFromActiveExercise(
                              entry.id,
                              entry.sets[entry.sets.length - 1].id
                            )
                          }
                          className="min-h-[36px] px-3 rounded-full text-xs font-medium text-[#9A9A95] hover:text-[#E8603C] cursor-pointer"
                        >
                          Remove last
                        </motion.button>
                      )}
                    </div>
                  </Card>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {/* Bottom Action Bar */}
      <StaggerItem>
        <div className="space-y-2.5 pt-2">
          <PillButton
            variant="secondary"
            fullWidth
            size="md"
            onClick={() => setPickerOpen(true)}
          >
            <Plus className="w-4 h-4" />
            Add Exercise
          </PillButton>

          <div className="grid grid-cols-3 gap-2.5">
            <PillButton
              variant="ghost"
              size="lg"
              onClick={() => setConfirmDiscard(true)}
            >
              <RotateCcw className="w-4 h-4" />
              Discard
            </PillButton>
            <PillButton
              variant="primary"
              size="lg"
              className="col-span-2"
              disabled={completedSetsCount === 0}
              onClick={() => setFinishSheetOpen(true)}
            >
              <Check className="w-4 h-4" />
              Finish Workout
            </PillButton>
          </div>
        </div>
      </StaggerItem>

      {/* Add Exercise Picker Sheet */}
      <ModalSheet
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        title="Add Exercise"
      >
        <ExerciseLibraryView
          pickerMode
          onPickExercise={(id) => {
            addExerciseToActiveWorkout(id);
            setPickerOpen(false);
          }}
        />
      </ModalSheet>

      {/* Finish Workout Confirm Sheet */}
      <ModalSheet
        open={finishSheetOpen}
        onClose={() => setFinishSheetOpen(false)}
        title="Complete Session"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-2.5 text-center">
            <Card padding="sm">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#6B6B68]">
                Duration
              </span>
              <span className="text-lg font-extrabold tabular-nums">
                {formatDuration(elapsedSec)}
              </span>
            </Card>
            <Card padding="sm">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#6B6B68]">
                Sets
              </span>
              <span className="text-lg font-extrabold tabular-nums">
                {completedSetsCount}
              </span>
            </Card>
            <Card padding="sm">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#6B6B68]">
                PRs
              </span>
              <span className="text-lg font-extrabold tabular-nums text-[#E8603C] inline-flex items-center justify-center gap-1">
                <Trophy className="w-4 h-4" />
                {prCount}
              </span>
            </Card>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68] dark:text-[#9C9C97] mb-1.5">
              Session Notes (Optional)
            </label>
            <textarea
              rows={3}
              value={finishNotes}
              onChange={(e) => setFinishNotes(e.target.value)}
              placeholder="How did energy, form, and pump feel today?"
              className="w-full p-3.5 rounded-2xl bg-[#F7F7F5] dark:bg-[#0D0D0D] text-sm text-[#111111] dark:text-[#F5F5F3] border border-[#111111]/10 dark:border-white/10"
            />
          </div>

          <PillButton
            fullWidth
            size="lg"
            onClick={() => {
              finishActiveWorkout(finishNotes.trim() || undefined);
              setFinishSheetOpen(false);
            }}
          >
            Save & Finish Workout
          </PillButton>
        </div>
      </ModalSheet>

      {/* Discard Confirm Sheet */}
      <ModalSheet
        open={confirmDiscard}
        onClose={() => setConfirmDiscard(false)}
        title="Discard Workout?"
      >
        <div className="space-y-4">
          <p className="text-sm text-[#6B6B68] dark:text-[#9C9C97]">
            All sets logged in this active session will be lost. This cannot be undone.
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <PillButton variant="secondary" onClick={() => setConfirmDiscard(false)}>
              Keep Training
            </PillButton>
            <PillButton
              variant="accent"
              onClick={() => {
                discardActiveWorkout();
                setConfirmDiscard(false);
              }}
            >
              Discard Session
            </PillButton>
          </div>
        </div>
      </ModalSheet>
    </div>
  );
};
