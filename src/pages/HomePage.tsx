import React, { useMemo, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Calendar, Check, Play, Plus } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { BarChart, BarChartDatum } from '../components/ui/BarChart';
import { Card } from '../components/ui/Card';
import { Chip } from '../components/ui/Chip';
import { DonutRing } from '../components/ui/DonutRing';
import { ModalSheet } from '../components/ui/ModalSheet';
import { EASE_IN_OUT, StaggerItem, StaggerPage } from '../components/ui/MotionPrimitives';
import { PillButton } from '../components/ui/PillButton';
import { PWAInstallButton } from '../components/ui/PWAInstallUI';
import { TimelineBar, TimelineSegment } from '../components/ui/TimelineBar';
import { WeekStrip } from '../components/ui/WeekStrip';
import { useApp } from '../context/AppContext';
import {
  displayWeightUnit,
  formatShortDuration,
  formatVolume,
  formatWeight,
  getCurrentWeekDates,
  toCanonicalKg,
  toDisplayWeightNumber,
  toISODate,
} from '../utils/format';

export const HomePage: React.FC = () => {
  const {
    state,
    exerciseMap,
    setActiveTab,
    setWorkoutsSubTab,
    activePlan,
    todaysPlanDay,
    startWorkoutFromPlanDay,
    startEmptyWorkout,
    currentStreak,
    addBodyweightEntry,
  } = useApp();

  const unit = state.profile.unitSystem;
  const weightUnit = displayWeightUnit(unit);
  const today = new Date();
  const todayIso = toISODate(today);

  const [selectedDate, setSelectedDate] = useState<string>(todayIso);
  const [weightModalOpen, setWeightModalOpen] = useState(false);
  const [weightInput, setWeightInput] = useState<string>(() => {
    const latest = state.bodyweightLog[state.bodyweightLog.length - 1];
    return latest ? formatWeight(latest.weightKg, unit) : '';
  });

  const completedDates = useMemo(
    () => new Set(state.workouts.map((w) => w.date)),
    [state.workouts]
  );

  const weekDates = useMemo(() => getCurrentWeekDates(today), [todayIso]);

  // Greeting based on time of day
  const greeting = useMemo(() => {
    const h = today.getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  }, []);

  const dateDisplay = useMemo(() => {
    return today.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
    });
  }, [todayIso]);

  // Bodyweight stats + 7-day bar chart
  const latestBW = state.bodyweightLog[state.bodyweightLog.length - 1];
  const weekAgoIso = weekDates[0]?.iso ?? todayIso;
  const baselineBW = useMemo(() => {
    const beforeOrStart = state.bodyweightLog.filter((b) => b.date <= weekAgoIso);
    return beforeOrStart[beforeOrStart.length - 1] ?? state.bodyweightLog[0];
  }, [state.bodyweightLog, weekAgoIso]);

  const weeklyBwDeltaKg = latestBW && baselineBW ? latestBW.weightKg - baselineBW.weightKg : 0;

  const bwBars: BarChartDatum[] = useMemo(() => {
    const map = new Map(state.bodyweightLog.map((b) => [b.date, b.weightKg]));
    // Normalize relative heights smoothly so differences show clearly
    const weekEntries = weekDates.map((d) => map.get(d.iso));
    const validVals = weekEntries.filter((v): v is number => typeof v === 'number');
    const minVal = validVals.length ? Math.min(...validVals) - 2.5 : 70;

    return weekDates.map((d) => {
      const w = map.get(d.iso);
      const val = w ? Math.max(0.4, toDisplayWeightNumber(w, unit) - toDisplayWeightNumber(minVal, unit)) : 0;
      return {
        label: d.letter,
        value: val,
        active: d.isToday && val > 0 ? true : Boolean(w && d.iso === latestBW?.date),
        subLabel: w ? `${formatWeight(w, unit)} ${weightUnit}` : 'No log',
      };
    });
  }, [state.bodyweightLog, weekDates, unit, latestBW?.date, weightUnit]);

  // Weekly stats
  const weekStartIso = weekDates[0]?.iso ?? todayIso;
  const weekEndIso = weekDates[6]?.iso ?? todayIso;

  const weeklyWorkouts = useMemo(
    () => state.workouts.filter((w) => w.date >= weekStartIso && w.date <= weekEndIso),
    [state.workouts, weekStartIso, weekEndIso]
  );

  const weeklyVolumeKg = useMemo(
    () => weeklyWorkouts.reduce((acc, w) => acc + w.totalVolumeKg, 0),
    [weeklyWorkouts]
  );

  const weeklyGoalPct = Math.min(
    100,
    Math.round((weeklyWorkouts.length / Math.max(1, state.profile.weeklyTarget)) * 100)
  );

  // Timeline segments for Today's Plan card (reflects active workout if running, or today's plan preview!)
  const { timelineSegments, timelineProgress, timelineDots, todayCompletedCount, todayTotalCount } =
    useMemo(() => {
      if (state.activeWorkout) {
        const allSets = state.activeWorkout.exercises.flatMap((e) => e.sets);
        const total = Math.max(1, allSets.length);
        const done = allSets.filter((s) => s.completed).length;
        const pct = Math.round((done / total) * 100);

        const segs: TimelineSegment[] = [];
        allSets.forEach((s, i) => {
          segs.push({
            id: s.id,
            type: s.completed ? 'completed' : 'remaining',
            flex: 2,
          });
          if (i < allSets.length - 1) {
            segs.push({
              id: `rest_${s.id}`,
              type: s.completed ? 'rest' : 'remaining',
              flex: 1,
            });
          }
        });

        const dots = allSets.map((_, i) => ((i + 0.5) / total) * 100);
        return {
          timelineSegments: segs.length ? segs : [{ id: 'empty', type: 'remaining' as const, flex: 1 }],
          timelineProgress: pct,
          timelineDots: dots,
          todayCompletedCount: done,
          todayTotalCount: allSets.length,
        };
      }

      // Check if today already has a completed workout
      const todaySession = state.workouts.find((w) => w.date === todayIso);
      if (todaySession) {
        return {
          timelineSegments: [
            { id: 'c1', type: 'completed' as const, flex: 3 },
            { id: 'r1', type: 'rest' as const, flex: 1 },
            { id: 'c2', type: 'completed' as const, flex: 4 },
            { id: 'r2', type: 'rest' as const, flex: 1 },
            { id: 'c3', type: 'completed' as const, flex: 3 },
          ],
          timelineProgress: 96,
          timelineDots: [12, 24, 48, 62, 78, 90],
          todayCompletedCount: todaySession.totalSets,
          todayTotalCount: todaySession.totalSets,
        };
      }

      // Preview planned exercises for today
      const plannedCount = todaysPlanDay?.exercises.length ?? 0;
      if (plannedCount === 0) {
        return {
          timelineSegments: [
            { id: 'rest-day-1', type: 'remaining' as const, flex: 1 },
          ],
          timelineProgress: 0,
          timelineDots: [],
          todayCompletedCount: 0,
          todayTotalCount: 0,
        };
      }

      const segs: TimelineSegment[] = [];
      const dots: number[] = [];
      for (let i = 0; i < plannedCount; i++) {
        segs.push({ id: `p_${i}`, type: 'remaining', flex: 3 });
        dots.push(((i + 0.5) / plannedCount) * 100);
        if (i < plannedCount - 1) {
          segs.push({ id: `pr_${i}`, type: 'rest', flex: 1 });
        }
      }
      return {
        timelineSegments: segs,
        timelineProgress: 8,
        timelineDots: dots,
        todayCompletedCount: 0,
        todayTotalCount: plannedCount,
      };
    }, [state.activeWorkout, state.workouts, todayIso, todaysPlanDay]);

  const selectedDayWorkouts = useMemo(
    () => state.workouts.filter((w) => w.date === selectedDate),
    [state.workouts, selectedDate]
  );

  const handleSaveWeight = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(weightInput);
    if (!Number.isFinite(num) || num <= 0) return;
    addBodyweightEntry(toCanonicalKg(num, unit), todayIso);
    setWeightModalOpen(false);
  };

  const handleStartToday = () => {
    if (state.activeWorkout) {
      setWorkoutsSubTab('train');
      setActiveTab('workouts');
      return;
    }
    if (activePlan && todaysPlanDay && !todaysPlanDay.isRest && todaysPlanDay.exercises.length > 0) {
      startWorkoutFromPlanDay(activePlan, todaysPlanDay);
    } else {
      startEmptyWorkout('Freestyle Session');
    }
  };

  const firstName = state.profile.name.trim().split(/\s+/)[0] ?? '';

  return (
    <StaggerPage className="space-y-4 pb-28">
      {/* Top Header */}
      <StaggerItem>
        <header className="flex items-center justify-between pt-2">
          <div>
            <p className="text-[12px] font-medium text-[#6B6B68] dark:text-[#9C9C97]">
              {dateDisplay}
            </p>
            <h1 className="text-[28px] leading-tight font-extrabold tracking-tight text-[#111111] dark:text-[#F5F5F3]">
              {firstName ? `${greeting}, ${firstName}` : greeting}
            </h1>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton variant="compact" />
            <motion.button
              type="button"
              onClick={() => setActiveTab('progress')}
              aria-label="Open workout calendar"
              whileTap={{ scale: 0.9 }}
              whileHover={{ scale: 1.05 }}
              transition={{ duration: 0.16, ease: EASE_IN_OUT }}
              className="w-11 h-11 rounded-full bg-white dark:bg-[#141414] shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex items-center justify-center text-[#111111] dark:text-[#F5F5F3] hover:bg-[#F3F3EF] dark:hover:bg-[#2E2E2B] transition-colors cursor-pointer"
            >
              <Calendar className="w-[19px] h-[19px]" strokeWidth={1.75} />
            </motion.button>
          </div>
        </header>
      </StaggerItem>

      {/* Week Strip */}
      <StaggerItem>
        <WeekStrip
          completedDates={completedDates}
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
        />
      </StaggerItem>

      {/* Selected Day Snapshot (only shown when tapping a past/completed day) */}
      <AnimatePresence>
        {selectedDate !== todayIso && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.24, ease: EASE_IN_OUT }}
          >
            <Card padding="sm" className="border border-[#111111]/6 dark:border-white/8">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68] dark:text-[#9C9C97]">
                    {selectedDate}
                  </span>
                  {selectedDayWorkouts.length > 0 ? (
                    <p className="text-sm font-bold text-[#111111] dark:text-[#F5F5F3] mt-0.5">
                      {selectedDayWorkouts[0].name} · {formatShortDuration(selectedDayWorkouts[0].durationSec)} ·{' '}
                      {formatVolume(selectedDayWorkouts[0].totalVolumeKg, unit)}
                    </p>
                  ) : (
                    <p className="text-sm font-medium text-[#6B6B68] dark:text-[#9C9C97] mt-0.5">
                      Rest day — no workout logged
                    </p>
                  )}
                </div>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={() => setSelectedDate(todayIso)}
                  className="text-xs font-semibold text-[#E8603C] min-h-[44px] px-2 cursor-pointer"
                >
                  Today
                </motion.button>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bodyweight Card (mirrors Screenshot 1 closely) */}
      <StaggerItem>
        <Card>
          <div className="flex items-stretch justify-between gap-4">
            <div className="flex flex-col justify-between min-w-[140px]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68] dark:text-[#9C9C97]">
                  BODYWEIGHT
                </span>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.88 }}
                  whileHover={{ scale: 1.08 }}
                  transition={{ duration: 0.16, ease: EASE_IN_OUT }}
                  onClick={() => {
                    setWeightInput(latestBW ? formatWeight(latestBW.weightKg, unit) : '');
                    setWeightModalOpen(true);
                  }}
                  aria-label="Log bodyweight"
                  className="w-7 h-7 rounded-full bg-[#F1F1ED] dark:bg-[#1C1C1C] flex items-center justify-center text-[#111111] dark:text-[#F5F5F3] hover:bg-[#E6E6E1] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" strokeWidth={2} />
                </motion.button>
              </div>

            <div className="my-2 flex items-baseline gap-1.5">
              <span className="text-[36px] leading-none font-extrabold tracking-tight tabular-nums text-[#111111] dark:text-[#F5F5F3]">
                {latestBW ? formatWeight(latestBW.weightKg, unit) : '—'}
              </span>
              <span className="text-[15px] font-semibold text-[#6B6B68] dark:text-[#9C9C97]">
                {weightUnit}
              </span>
            </div>

            {latestBW ? (
              <div className="flex items-center gap-1 text-[12px] font-medium text-[#6B6B68] dark:text-[#9C9C97]">
                <span>This week</span>
                <span className="inline-flex items-center gap-0.5 font-semibold text-[#E8603C] tabular-nums">
                  {weeklyBwDeltaKg >= 0 ? '+' : ''}
                  {formatWeight(weeklyBwDeltaKg, unit)} {weightUnit}
                  {weeklyBwDeltaKg >= 0 ? (
                    <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2} />
                  ) : (
                    <ArrowDownRight className="w-3.5 h-3.5" strokeWidth={2} />
                  )}
                </span>
              </div>
            ) : (
              <p className="text-[12px] font-medium text-[#6B6B68] dark:text-[#9C9C97]">
                Tap + to log weight
              </p>
            )}
          </div>

            <div className="flex-1 flex items-end pt-1">
              <BarChart data={bwBars} height={76} barWidth={8} />
            </div>
          </div>
        </Card>
      </StaggerItem>

      {/* Two-Column Stats Row (mirrors Screenshot 1 middle row) */}
      <div className="grid grid-cols-2 gap-3.5">
        <StaggerItem className="flex">
          <Card className="flex-1 flex flex-col items-center justify-between text-center">
            <div className="w-full flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68] dark:text-[#9C9C97]">
                WEEK GOAL
              </span>
            </div>
            <div className="my-3">
              <DonutRing percent={weeklyGoalPct} size={86} strokeWidth={9} />
            </div>
            <p className="text-[13px] font-semibold tabular-nums text-[#111111] dark:text-[#F5F5F3]">
              <span className="text-[#E8603C]">{weeklyWorkouts.length}</span> /{' '}
              {state.profile.weeklyTarget}{' '}
              <span className="font-medium text-[#6B6B68] dark:text-[#9C9C97]">sessions</span>
            </p>
          </Card>
        </StaggerItem>

        <StaggerItem className="flex">
          <Card className="flex-1 flex flex-col justify-between gap-3">
            {/* Stat 1: Weekly Volume */}
            <div>
              <div className="flex items-baseline justify-between mb-1.5">
                <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68] dark:text-[#9C9C97]">
                  VOLUME
                </span>
                <span className="text-[12px] font-bold tabular-nums text-[#111111] dark:text-[#F5F5F3]">
                  {formatVolume(weeklyVolumeKg, unit)}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[#E8E8E4] dark:bg-[#1E1E1E] overflow-hidden">
                <motion.div
                  className="h-full rounded-full bg-[#111111] dark:bg-[#F5F5F3]"
                  initial={{ width: '0%' }}
                  animate={{ width: `${Math.min(100, Math.round((weeklyVolumeKg / 25000) * 100))}%` }}
                  transition={{ duration: 0.65, delay: 0.16, ease: EASE_IN_OUT }}
                />
              </div>
            </div>

            {/* Stat 2: Streak */}
            <div>
              <div className="flex items-baseline justify-between mb-1.5">
                <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68] dark:text-[#9C9C97]">
                  STREAK
                </span>
                <span className="text-[12px] font-bold tabular-nums text-[#E8603C]">
                  {currentStreak} {currentStreak === 1 ? 'day' : 'days'}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[#E8E8E4] dark:bg-[#1E1E1E] overflow-hidden">
                <motion.div
                  className="h-full rounded-full bg-[#E8603C]"
                  initial={{ width: '0%' }}
                  animate={{
                    width: `${
                      currentStreak === 0 ? 0 : Math.min(100, Math.max(12, currentStreak * 15))
                    }%`,
                  }}
                  transition={{ duration: 0.65, delay: 0.24, ease: EASE_IN_OUT }}
                />
              </div>
            </div>

            {/* Stat 3: Weekly Sets */}
            <div>
              <div className="flex items-baseline justify-between mb-1.5">
                <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68] dark:text-[#9C9C97]">
                  TOTAL SETS
                </span>
                <span className="text-[12px] font-bold tabular-nums text-[#111111] dark:text-[#F5F5F3]">
                  {weeklyWorkouts.reduce((acc, w) => acc + w.totalSets, 0)} sets
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[#E8E8E4] dark:bg-[#1E1E1E] overflow-hidden">
                <motion.div
                  className="h-full rounded-full bg-[#111111] dark:bg-[#F5F5F3]"
                  initial={{ width: '0%' }}
                  animate={{
                    width: `${Math.min(
                      100,
                      Math.round(
                        (weeklyWorkouts.reduce((acc, w) => acc + w.totalSets, 0) / 80) * 100
                      )
                    )}%`,
                  }}
                  transition={{ duration: 0.65, delay: 0.32, ease: EASE_IN_OUT }}
                />
              </div>
            </div>
          </Card>
        </StaggerItem>
      </div>

      {/* Today's Plan + Timeline Card (mirrors Screenshot 2 TimelineBar) */}
      <StaggerItem>
        <Card>
          <div className="flex items-start justify-between gap-2 mb-1">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68] dark:text-[#9C9C97]">
                {state.activeWorkout ? 'IN PROGRESS' : "TODAY'S PLAN"}
              </span>
              <h2 className="text-[19px] font-bold tracking-tight text-[#111111] dark:text-[#F5F5F3] mt-0.5">
                {state.activeWorkout
                  ? state.activeWorkout.name
                  : todaysPlanDay?.label ?? 'Freestyle Training'}
              </h2>
            </div>

            {completedDates.has(todayIso) && !state.activeWorkout ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#111111] dark:text-[#F5F5F3]">
                <Check className="w-3.5 h-3.5 text-[#E8603C]" strokeWidth={2.5} />
                Done
              </span>
            ) : (
              <span className="text-[12px] font-semibold tabular-nums text-[#6B6B68] dark:text-[#9C9C97]">
                {state.activeWorkout
                  ? `${todayCompletedCount}/${todayTotalCount} sets`
                  : todaysPlanDay && !todaysPlanDay.isRest
                  ? `${todaysPlanDay.exercises.length} exercises`
                  : todaysPlanDay?.isRest
                  ? 'Recovery'
                  : 'Freestyle'}
              </span>
            )}
          </div>

          {/* Preview exercise chips */}
          {todaysPlanDay && !todaysPlanDay.isRest && todaysPlanDay.exercises.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-2">
              {todaysPlanDay.exercises.slice(0, 4).map((t) => {
                const ex = exerciseMap.get(t.exerciseId);
                if (!ex) return null;
                return <Chip key={t.id}>{ex.primaryMuscle}</Chip>;
              })}
            </div>
          )}

          <TimelineBar
            segments={timelineSegments}
            progressPercent={timelineProgress}
            dots={timelineDots}
            showNowBadge
          />

          <div className="mt-3">
            <PillButton fullWidth size="lg" onClick={handleStartToday}>
              <Play className="w-4 h-4 fill-current" />
              {state.activeWorkout
                ? 'Resume workout'
                : todaysPlanDay?.isRest
                ? 'Start freestyle workout'
                : 'Start workout'}
            </PillButton>
          </div>
        </Card>
      </StaggerItem>

      {/* Bottom Quick Cards (exact match to Screenshot 1 bottom cards) */}
      <div className="grid grid-cols-2 gap-3.5">
        <StaggerItem className="flex">
          <Card className="flex-1 flex flex-col justify-between">
            <div>
              <h3 className="text-[17px] font-bold tracking-tight text-[#111111] dark:text-[#F5F5F3]">
                Workouts
              </h3>
              <p className="text-[12px] text-[#6B6B68] dark:text-[#9C9C97] mt-0.5 leading-snug">
                Track and improve
              </p>
            </div>
            <div className="mt-4">
              <PillButton
                fullWidth
                size="md"
                onClick={() => {
                  setWorkoutsSubTab('library');
                  setActiveTab('workouts');
                }}
              >
                Start
              </PillButton>
            </div>
          </Card>
        </StaggerItem>

        <StaggerItem className="flex">
          <Card className="flex-1 flex flex-col justify-between">
            <div>
              <h3 className="text-[17px] font-bold tracking-tight text-[#111111] dark:text-[#F5F5F3]">
                Plan
              </h3>
              <p className="text-[12px] text-[#6B6B68] dark:text-[#9C9C97] mt-0.5 leading-snug">
                Today’s routine
              </p>
            </div>
            <div className="mt-4">
              <PillButton fullWidth size="md" onClick={() => setActiveTab('plan')}>
                View
              </PillButton>
            </div>
          </Card>
        </StaggerItem>
      </div>

      {/* Quick Bodyweight Modal */}
      <ModalSheet
        open={weightModalOpen}
        onClose={() => setWeightModalOpen(false)}
        title="Log Bodyweight"
      >
        <form onSubmit={handleSaveWeight} className="space-y-4">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68] dark:text-[#9C9C97] mb-2">
              Weight ({weightUnit})
            </label>
            <input
              type="number"
              step="0.1"
              min="20"
              max="500"
              value={weightInput}
              onChange={(e) => setWeightInput(e.target.value)}
              placeholder="0.0"
              className="w-full h-14 px-4 rounded-2xl bg-white dark:bg-[#0D0D0D] text-2xl font-bold tabular-nums text-[#111111] dark:text-[#F5F5F3] border border-[#111111]/10 dark:border-white/10"
              autoFocus
            />
          </div>
          <PillButton type="submit" fullWidth size="lg">
            Save entry
          </PillButton>
        </form>
      </ModalSheet>
    </StaggerPage>
  );
};
