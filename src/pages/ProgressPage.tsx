import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Trash2, Trophy } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { BarChart, BarChartDatum } from '../components/ui/BarChart';
import { Card } from '../components/ui/Card';
import { Chip } from '../components/ui/Chip';
import { LineChart, LineChartPoint } from '../components/ui/LineChart';
import { ModalSheet } from '../components/ui/ModalSheet';
import { EASE_IN_OUT, StaggerItem, StaggerPage } from '../components/ui/MotionPrimitives';
import { PillButton } from '../components/ui/PillButton';
import { useApp } from '../context/AppContext';
import { WorkoutSession } from '../types/workout';
import {
  addDays,
  displayLengthUnit,
  displayWeightUnit,
  estimate1RM,
  formatLength,
  formatShortDuration,
  formatVolume,
  formatWeight,
  getMondayIndex,
  toCanonicalCm,
  toCanonicalKg,
  toISODate,
} from '../utils/format';

type ProgressSubTab = 'overview' | 'history' | 'strength' | 'body';
type RangeOption = '1W' | '1M' | '3M' | '6M' | 'All';

export const ProgressPage: React.FC = () => {
  const {
    state,
    exerciseMap,
    addBodyweightEntry,
    deleteBodyweightEntry,
    addMeasurementEntry,
    deleteMeasurementEntry,
    setSelectedExerciseId,
  } = useApp();

  const unit = state.profile.unitSystem;
  const weightUnit = displayWeightUnit(unit);
  const lengthUnit = displayLengthUnit(unit);

  const [subTab, setSubTab] = useState<ProgressSubTab>('overview');
  const [bwRange, setBwRange] = useState<RangeOption>('3M');

  // Calendar state
  const [calMonth, setCalMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [selectedSession, setSelectedSession] = useState<WorkoutSession | null>(null);

  // Bodyweight modal
  const [bwModalOpen, setBwModalOpen] = useState(false);
  const [bwDate, setBwDate] = useState(() => toISODate(new Date()));
  const [bwValue, setBwValue] = useState(() => {
    const last = state.bodyweightLog[state.bodyweightLog.length - 1];
    return last ? formatWeight(last.weightKg, unit) : '';
  });
  const [bwNote, setBwNote] = useState('');

  // Measurements modal
  const [measModalOpen, setMeasModalOpen] = useState(false);
  const [measDate, setMeasDate] = useState(() => toISODate(new Date()));
  const [measChest, setMeasChest] = useState('');
  const [measWaist, setMeasWaist] = useState('');
  const [measArms, setMeasArms] = useState('');
  const [measThighs, setMeasThighs] = useState('');
  const [measShoulders, setMeasShoulders] = useState('');
  const [measBf, setMeasBf] = useState('');
  const [measNotes, setMeasNotes] = useState('');

  // Logged exercises list for Strength chart
  const loggedExerciseIds = useMemo(() => {
    const counts = new Map<string, number>();
    state.workouts.forEach((w) => {
      w.exercises.forEach((ex) => {
        counts.set(ex.exerciseId, (counts.get(ex.exerciseId) ?? 0) + 1);
      });
    });
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([id]) => id);
  }, [state.workouts]);

  const [strengthExId, setStrengthExId] = useState<string>(
    () => loggedExerciseIds[0] ?? ''
  );
  const effectiveStrengthExId =
    strengthExId && loggedExerciseIds.includes(strengthExId)
      ? strengthExId
      : loggedExerciseIds[0] ?? '';
  const [strengthMetric, setStrengthMetric] = useState<'1rm' | 'max' | 'volume'>('1rm');

  // Overview: Weekly volume bars (last 6 weeks)
  const weeklyVolumeBars: BarChartDatum[] = useMemo(() => {
    const today = new Date();
    const monIdx = getMondayIndex(today);
    const thisMonday = new Date(today);
    thisMonday.setDate(today.getDate() - monIdx);
    thisMonday.setHours(0, 0, 0, 0);

    const bars: BarChartDatum[] = [];
    for (let w = 5; w >= 0; w--) {
      const start = new Date(thisMonday);
      start.setDate(thisMonday.getDate() - w * 7);
      const startIso = toISODate(start);
      const endIso = addDays(startIso, 6);

      const volKg = state.workouts
        .filter((s) => s.date >= startIso && s.date <= endIso)
        .reduce((acc, s) => acc + s.totalVolumeKg, 0);

      bars.push({
        label: w === 0 ? 'Now' : `W-${w}`,
        value: volKg,
        active: w === 0,
        subLabel: formatVolume(volKg, unit),
      });
    }
    return bars;
  }, [state.workouts, unit]);

  // Overview: Muscle distribution
  const muscleDistribution = useMemo(() => {
    const counts = new Map<string, number>();
    let total = 0;
    state.workouts.forEach((w) => {
      w.exercises.forEach((entry) => {
        const ex = exerciseMap.get(entry.exerciseId);
        if (!ex) return;
        const doneSets = entry.sets.filter((s) => s.completed).length;
        if (doneSets === 0) return;
        counts.set(ex.primaryMuscle, (counts.get(ex.primaryMuscle) ?? 0) + doneSets);
        total += doneSets;
      });
    });
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([muscle, sets]) => ({
        muscle,
        sets,
        pct: total > 0 ? Math.round((sets / total) * 100) : 0,
      }));
  }, [state.workouts, exerciseMap]);

  // History Calendar grid
  const calendarDays = useMemo(() => {
    const year = calMonth.getFullYear();
    const month = calMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const leadEmpty = getMondayIndex(firstDay);

    const workoutsByDate = new Map<string, WorkoutSession[]>();
    state.workouts.forEach((w) => {
      const list = workoutsByDate.get(w.date) ?? [];
      list.push(w);
      workoutsByDate.set(w.date, list);
    });

    const cells: {
      dayNum: number | null;
      iso?: string;
      sessions: WorkoutSession[];
    }[] = [];

    for (let i = 0; i < leadEmpty; i++) {
      cells.push({ dayNum: null, sessions: [] });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = toISODate(new Date(year, month, d));
      cells.push({
        dayNum: d,
        iso,
        sessions: workoutsByDate.get(iso) ?? [],
      });
    }
    return cells;
  }, [calMonth, state.workouts]);

  // Strength chart points
  const strengthPoints: LineChartPoint[] = useMemo(() => {
    const chrono = [...state.workouts].sort((a, b) => a.startedAt - b.startedAt);
    const pts: LineChartPoint[] = [];

    chrono.forEach((session) => {
      const entry = session.exercises.find((e) => e.exerciseId === effectiveStrengthExId);
      if (!entry) return;
      const done = entry.sets.filter((s) => s.completed);
      if (done.length === 0) return;

      let valKg = 0;
      if (strengthMetric === '1rm') {
        valKg = Math.max(...done.map((s) => estimate1RM(s.weight, s.reps)));
      } else if (strengthMetric === 'max') {
        valKg = Math.max(...done.map((s) => s.weight));
      } else {
        valKg = done.reduce((acc, s) => acc + s.weight * s.reps, 0);
      }

      if (valKg > 0) {
        pts.push({
          label: session.date.slice(5),
          value: Number(formatWeight(valKg, unit)),
        });
      }
    });

    return pts;
  }, [state.workouts, effectiveStrengthExId, strengthMetric, unit]);

  // Filtered bodyweight log
  const filteredBodyweight = useMemo(() => {
    const todayIso = toISODate(new Date());
    const cutoffDays: Record<RangeOption, number | null> = {
      '1W': 7,
      '1M': 30,
      '3M': 90,
      '6M': 180,
      All: null,
    };
    const days = cutoffDays[bwRange];
    const cutoffIso = days ? addDays(todayIso, -days) : null;

    return state.bodyweightLog.filter((b) => (!cutoffIso ? true : b.date >= cutoffIso));
  }, [state.bodyweightLog, bwRange]);

  const bwChartPoints: LineChartPoint[] = useMemo(
    () =>
      filteredBodyweight.map((b) => ({
        label: b.date.slice(5),
        value: Number(formatWeight(b.weightKg, unit)),
      })),
    [filteredBodyweight, unit]
  );

  const latestBw = state.bodyweightLog[state.bodyweightLog.length - 1];
  const firstBw = state.bodyweightLog[0];
  const goalProgressPct = useMemo(() => {
    const goal = state.profile.goalWeightKg;
    if (!latestBw || !firstBw || !goal || goal <= 0) return 0;
    const totalNeeded = Math.abs(goal - firstBw.weightKg);
    if (totalNeeded < 0.1) return 100;
    const remaining = Math.abs(goal - latestBw.weightKg);
    return Math.max(0, Math.min(100, Math.round(((totalNeeded - remaining) / totalNeeded) * 100)));
  }, [latestBw, firstBw, state.profile.goalWeightKg]);

  const handleSaveBW = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(bwValue);
    if (!Number.isFinite(val) || val <= 0) return;
    addBodyweightEntry(toCanonicalKg(val, unit), bwDate, bwNote.trim() || undefined);
    setBwNote('');
    setBwModalOpen(false);
  };

  const handleSaveMeasurements = (e: React.FormEvent) => {
    e.preventDefault();
    const parseLen = (v: string) => {
      const n = parseFloat(v);
      return Number.isFinite(n) && n > 0 ? toCanonicalCm(n, unit) : undefined;
    };
    const bf = parseFloat(measBf);
    addMeasurementEntry({
      date: measDate,
      chestCm: parseLen(measChest),
      waistCm: parseLen(measWaist),
      armsCm: parseLen(measArms),
      thighsCm: parseLen(measThighs),
      shouldersCm: parseLen(measShoulders),
      bodyFatPct: Number.isFinite(bf) && bf > 0 ? bf : undefined,
      notes: measNotes.trim() || undefined,
    });
    setMeasChest('');
    setMeasWaist('');
    setMeasArms('');
    setMeasThighs('');
    setMeasShoulders('');
    setMeasBf('');
    setMeasNotes('');
    setMeasModalOpen(false);
  };

  const todayIso = toISODate(new Date());

  return (
    <StaggerPage className="space-y-4 pb-28">
      <StaggerItem>
        <header className="pt-2 space-y-3">
          <h1 className="text-[28px] leading-tight font-extrabold tracking-tight text-[#111111] dark:text-[#F5F5F3]">
            Progress
          </h1>

          <div className="grid grid-cols-4 p-1 rounded-full bg-[#E8E8E4] dark:bg-[#141414]">
            {(
              [
                ['overview', 'Overview'],
                ['history', 'History'],
                ['strength', 'Strength'],
                ['body', 'Body'],
              ] as [ProgressSubTab, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setSubTab(id)}
                className={`relative min-h-[38px] rounded-full text-xs font-bold transition-colors cursor-pointer ${
                  subTab === id
                    ? 'text-white dark:text-[#111111]'
                    : 'text-[#6B6B68] dark:text-[#9C9C97]'
                }`}
              >
                {subTab === id && (
                  <motion.span
                    layoutId="progress-subtab-pill"
                    transition={{ duration: 0.25, ease: EASE_IN_OUT }}
                    className="absolute inset-0 rounded-full bg-[#111111] dark:bg-[#F5F5F3] shadow-sm"
                  />
                )}
                <span className="relative z-10">{label}</span>
              </button>
            ))}
          </div>
        </header>
      </StaggerItem>

      <AnimatePresence mode="wait">
        {/* OVERVIEW TAB */}
        {subTab === 'overview' && (
          <StaggerPage key="overview" className="space-y-4">
            <StaggerItem>
              <Card>
                <div className="flex items-baseline justify-between mb-4">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68] dark:text-[#9C9C97]">
                      WEEKLY VOLUME
                    </span>
                    <p className="text-2xl font-extrabold tracking-tight tabular-nums mt-0.5">
                      {weeklyVolumeBars[weeklyVolumeBars.length - 1]?.subLabel}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-[#E8603C]">This week</span>
                </div>
                <BarChart data={weeklyVolumeBars} height={110} barWidth={16} />
              </Card>
            </StaggerItem>

            <StaggerItem>
              <Card>
                <span className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68] dark:text-[#9C9C97] mb-3.5">
                  MUSCLE DISTRIBUTION (ALL-TIME SETS)
                </span>
                {muscleDistribution.length === 0 ? (
                  <p className="text-xs text-[#6B6B68] dark:text-[#9C9C97]">
                    Complete your first workout to see muscle balance across sets.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {muscleDistribution.map((row, idx) => (
                      <div key={row.muscle}>
                        <div className="flex items-baseline justify-between text-xs font-semibold mb-1">
                          <span className="text-[#111111] dark:text-[#F5F5F3]">{row.muscle}</span>
                          <span className="tabular-nums text-[#6B6B68] dark:text-[#9C9C97]">
                            {row.sets} sets · {row.pct}%
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-[#E8E8E4] dark:bg-[#1C1C1C] overflow-hidden">
                          <motion.div
                            className="h-full rounded-full bg-[#111111] dark:bg-[#F5F5F3]"
                            initial={{ width: '0%' }}
                            animate={{ width: `${Math.max(8, row.pct)}%` }}
                            transition={{
                              duration: 0.55,
                              delay: 0.1 + idx * 0.05,
                              ease: EASE_IN_OUT,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </StaggerItem>
          </StaggerPage>
        )}

        {/* HISTORY TAB (Calendar + Sessions) */}
        {subTab === 'history' && (
          <StaggerPage key="history" className="space-y-4">
            <StaggerItem>
              <Card>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-[16px] font-bold tracking-tight">
                    {calMonth.toLocaleDateString('en-US', {
                      month: 'long',
                      year: 'numeric',
                    })}
                  </h2>
                  <div className="flex items-center gap-1">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.88 }}
                      onClick={() =>
                        setCalMonth(new Date(calMonth.getFullYear(), calMonth.getMonth() - 1, 1))
                      }
                      aria-label="Previous month"
                      className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </motion.button>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.88 }}
                      onClick={() =>
                        setCalMonth(new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 1))
                      }
                      aria-label="Next month"
                      className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </motion.button>
                  </div>
                </div>

                <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold text-[#6B6B68] mb-2">
                  {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((l, i) => (
                    <span key={i}>{l}</span>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-1.5">
                  {calendarDays.map((cell, idx) => {
                    if (cell.dayNum === null) {
                      return <div key={`empty_${idx}`} className="h-10" />;
                    }
                    const hasWorkout = cell.sessions.length > 0;
                    const isToday = cell.iso === todayIso;
                    return (
                      <motion.button
                        key={cell.iso}
                        type="button"
                        disabled={!hasWorkout}
                        whileTap={hasWorkout ? { scale: 0.9 } : undefined}
                        onClick={() => hasWorkout && setSelectedSession(cell.sessions[0])}
                        className={`h-10 rounded-full text-xs font-bold tabular-nums flex items-center justify-center transition-colors ${
                          isToday
                            ? 'bg-[#E8603C] text-white cursor-pointer'
                            : hasWorkout
                            ? 'bg-[#111111] text-white dark:bg-[#F5F5F3] dark:text-[#111111] cursor-pointer'
                            : 'text-[#6B6B68] dark:text-[#686863] cursor-default'
                        }`}
                      >
                        {cell.dayNum}
                      </motion.button>
                    );
                  })}
                </div>
              </Card>
            </StaggerItem>

            <div className="space-y-2.5">
              <StaggerItem>
                <span className="block px-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68] dark:text-[#9C9C97]">
                  ALL WORKOUTS ({state.workouts.length})
                </span>
              </StaggerItem>
              {state.workouts.length === 0 ? (
                <StaggerItem>
                  <Card padding="sm" className="text-center py-6">
                    <p className="text-sm font-bold text-[#111111] dark:text-[#F5F5F3]">
                      No workouts recorded yet
                    </p>
                    <p className="text-xs text-[#6B6B68] dark:text-[#9C9C97] mt-1">
                      Completed sessions will appear on your calendar and list here.
                    </p>
                  </Card>
                </StaggerItem>
              ) : (
                state.workouts.map((session) => (
                  <StaggerItem key={session.id}>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.985 }}
                      onClick={() => setSelectedSession(session)}
                      className="w-full text-left cursor-pointer"
                    >
                      <Card padding="sm" className="hover:opacity-90 transition-opacity">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[15px] font-bold text-[#111111] dark:text-[#F5F5F3] truncate">
                            {session.name}
                          </p>
                          <span className="text-[11px] font-semibold tabular-nums text-[#6B6B68] dark:text-[#9C9C97] shrink-0">
                            {session.date}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 mt-2">
                          <Chip>{formatShortDuration(session.durationSec)}</Chip>
                          <Chip>{session.totalSets} sets</Chip>
                          <Chip>{formatVolume(session.totalVolumeKg, unit)}</Chip>
                          {session.prCount > 0 && (
                            <Chip variant="coral">{session.prCount} PR</Chip>
                          )}
                        </div>
                      </Card>
                    </motion.button>
                  </StaggerItem>
                ))
              )}
            </div>
          </StaggerPage>
        )}

        {/* STRENGTH TAB */}
        {subTab === 'strength' && (
          <StaggerPage key="strength" className="space-y-4">
            <StaggerItem>
              {loggedExerciseIds.length === 0 ? (
                <Card className="text-center py-8 space-y-2">
                  <p className="text-sm font-bold text-[#111111] dark:text-[#F5F5F3]">
                    No strength data yet
                  </p>
                  <p className="text-xs text-[#6B6B68] dark:text-[#9C9C97]">
                    Log exercises in a workout to track estimated 1RM, max weight, and volume curves.
                  </p>
                </Card>
              ) : (
                <Card className="space-y-3">
                  <div>
                    <label className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68] dark:text-[#9C9C97] mb-1.5">
                      SELECT EXERCISE
                    </label>
                    <select
                      value={effectiveStrengthExId}
                      onChange={(e) => setStrengthExId(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-2xl bg-[#ECECE8] dark:bg-[#1C1C1C] text-sm font-bold text-[#111111] dark:text-[#F5F5F3]"
                    >
                      {loggedExerciseIds.map((id) => {
                        const ex = exerciseMap.get(id);
                        if (!ex) return null;
                        return (
                          <option key={id} value={id}>
                            {ex.name}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div className="flex gap-1.5">
                    {(
                      [
                        ['1rm', 'Est. 1RM'],
                        ['max', 'Max Weight'],
                        ['volume', 'Session Volume'],
                      ] as const
                    ).map(([key, lbl]) => (
                      <Chip
                        key={key}
                        active={strengthMetric === key}
                        onClick={() => setStrengthMetric(key)}
                      >
                        {lbl}
                      </Chip>
                    ))}
                  </div>

                  <div className="pt-2">
                    <LineChart data={strengthPoints} height={150} unit={weightUnit} />
                  </div>

                  {effectiveStrengthExId && (
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={() => setSelectedExerciseId(effectiveStrengthExId)}
                      className="text-xs font-bold text-[#E8603C] cursor-pointer"
                    >
                      View exercise instructions & PRs →
                    </motion.button>
                  )}
                </Card>
              )}
            </StaggerItem>
          </StaggerPage>
        )}

        {/* BODY TAB (Weight + Measurements) */}
        {subTab === 'body' && (
          <StaggerPage key="body" className="space-y-4">
            <StaggerItem>
              <Card className="space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68] dark:text-[#9C9C97]">
                      BODYWEIGHT TREND
                    </span>
                    <div className="flex items-baseline gap-1.5 mt-1">
                      <span className="text-[32px] leading-none font-extrabold tabular-nums">
                        {latestBw ? formatWeight(latestBw.weightKg, unit) : '—'}
                      </span>
                      <span className="text-sm font-semibold text-[#6B6B68]">{weightUnit}</span>
                    </div>
                  </div>
                  <PillButton
                    size="sm"
                    onClick={() => {
                      setBwValue(latestBw ? formatWeight(latestBw.weightKg, unit) : '');
                      setBwModalOpen(true);
                    }}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Log
                  </PillButton>
                </div>

                {/* Goal Weight Progress Bar */}
                <div className="pt-1">
                  <div className="flex items-center justify-between text-[11px] font-semibold mb-1.5">
                    <span className="text-[#6B6B68] dark:text-[#9C9C97]">
                      {state.profile.goalWeightKg > 0
                        ? `Goal: ${formatWeight(state.profile.goalWeightKg, unit)} ${weightUnit}`
                        : 'Set goal weight in Profile'}
                    </span>
                    <span className="text-[#E8603C] tabular-nums">{goalProgressPct}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#E8E8E4] dark:bg-[#1C1C1C] overflow-hidden">
                    <motion.div
                      className="h-full rounded-full bg-[#E8603C]"
                      initial={{ width: '0%' }}
                      animate={{ width: `${goalProgressPct}%` }}
                      transition={{ duration: 0.65, delay: 0.14, ease: EASE_IN_OUT }}
                    />
                  </div>
                </div>

                {/* Range Toggle */}
                <div className="flex items-center gap-1.5 pt-1">
                  {(['1W', '1M', '3M', '6M', 'All'] as RangeOption[]).map((r) => (
                    <Chip key={r} active={bwRange === r} onClick={() => setBwRange(r)}>
                      {r}
                    </Chip>
                  ))}
                </div>

                <LineChart data={bwChartPoints} height={140} unit={weightUnit} />
              </Card>
            </StaggerItem>

            {/* Weight History List */}
            <StaggerItem>
              <Card padding="sm" className="divide-y divide-[#111111]/6 dark:divide-white/8">
                <div className="pb-2 px-1">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68] dark:text-[#9C9C97]">
                    WEIGHT ENTRIES
                  </span>
                </div>
                {state.bodyweightLog.length === 0 ? (
                  <p className="text-xs text-[#6B6B68] dark:text-[#9C9C97] py-3 px-1">
                    No weigh-ins logged yet.
                  </p>
                ) : (
                  [...state.bodyweightLog].reverse().slice(0, 8).map((entry) => (
                    <div key={entry.id} className="flex items-center justify-between py-2.5 px-1">
                      <div>
                        <p className="text-sm font-bold tabular-nums">
                          {formatWeight(entry.weightKg, unit)} {weightUnit}
                        </p>
                        <p className="text-[11px] text-[#6B6B68] dark:text-[#9C9C97]">
                          {entry.date}
                          {entry.note ? ` · ${entry.note}` : ''}
                        </p>
                      </div>
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.88 }}
                        onClick={() => deleteBodyweightEntry(entry.id)}
                        aria-label="Delete weight entry"
                        className="w-9 h-9 rounded-full flex items-center justify-center text-[#9A9A95] hover:text-[#E8603C] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </motion.button>
                    </div>
                  ))
                )}
              </Card>
            </StaggerItem>

            {/* Body Measurements */}
            <StaggerItem>
              <Card className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68] dark:text-[#9C9C97]">
                    BODY MEASUREMENTS
                  </span>
                  <PillButton size="sm" variant="secondary" onClick={() => setMeasModalOpen(true)}>
                    <Plus className="w-3.5 h-3.5" />
                    Add
                  </PillButton>
                </div>

                {state.measurementsLog.length === 0 ? (
                  <p className="text-xs text-[#6B6B68] dark:text-[#9C9C97]">
                    Track chest, waist, arms, thighs, shoulders, and body fat percentage.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {[...state.measurementsLog].reverse().map((m) => (
                      <div
                        key={m.id}
                        className="p-3.5 rounded-2xl bg-[#ECECE8]/70 dark:bg-[#161616] space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold tabular-nums">{m.date}</span>
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.88 }}
                            onClick={() => deleteMeasurementEntry(m.id)}
                            aria-label="Delete measurement"
                            className="text-[#9A9A95] hover:text-[#E8603C] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </motion.button>
                        </div>
                        <div className="grid grid-cols-3 gap-2 text-xs">
                          {m.chestCm && (
                            <div>
                              <span className="text-[#6B6B68]">Chest: </span>
                              <span className="font-bold tabular-nums">
                                {formatLength(m.chestCm, unit)} {lengthUnit}
                              </span>
                            </div>
                          )}
                          {m.waistCm && (
                            <div>
                              <span className="text-[#6B6B68]">Waist: </span>
                              <span className="font-bold tabular-nums">
                                {formatLength(m.waistCm, unit)} {lengthUnit}
                              </span>
                            </div>
                          )}
                          {m.armsCm && (
                            <div>
                              <span className="text-[#6B6B68]">Arms: </span>
                              <span className="font-bold tabular-nums">
                                {formatLength(m.armsCm, unit)} {lengthUnit}
                              </span>
                            </div>
                          )}
                          {m.thighsCm && (
                            <div>
                              <span className="text-[#6B6B68]">Thighs: </span>
                              <span className="font-bold tabular-nums">
                                {formatLength(m.thighsCm, unit)} {lengthUnit}
                              </span>
                            </div>
                          )}
                          {m.shouldersCm && (
                            <div>
                              <span className="text-[#6B6B68]">Shoulders: </span>
                              <span className="font-bold tabular-nums">
                                {formatLength(m.shouldersCm, unit)} {lengthUnit}
                              </span>
                            </div>
                          )}
                          {m.bodyFatPct && (
                            <div>
                              <span className="text-[#6B6B68]">Body Fat: </span>
                              <span className="font-bold tabular-nums text-[#E8603C]">
                                {m.bodyFatPct}%
                              </span>
                            </div>
                          )}
                        </div>
                        {m.notes && (
                          <p className="text-[11px] text-[#6B6B68] dark:text-[#9C9C97]">{m.notes}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </StaggerItem>
          </StaggerPage>
        )}
      </AnimatePresence>

      {/* Workout Session Inspection Modal */}
      <ModalSheet
        open={Boolean(selectedSession)}
        onClose={() => setSelectedSession(null)}
        title={selectedSession?.name ?? 'Workout'}
      >
        {selectedSession && (
          <div className="space-y-4 pb-4">
            <div className="flex flex-wrap gap-1.5">
              <Chip>{selectedSession.date}</Chip>
              <Chip>{formatShortDuration(selectedSession.durationSec)}</Chip>
              <Chip>{selectedSession.totalSets} sets</Chip>
              <Chip>{formatVolume(selectedSession.totalVolumeKg, unit)}</Chip>
              {selectedSession.prCount > 0 && (
                <Chip variant="coral">{selectedSession.prCount} PR</Chip>
              )}
            </div>

            {selectedSession.exercises.map((entry) => {
              const ex = exerciseMap.get(entry.exerciseId);
              if (!ex) return null;
              return (
                <Card key={entry.id} padding="sm">
                  <p className="text-sm font-bold text-[#111111] dark:text-[#F5F5F3] mb-2">
                    {ex.name}
                  </p>
                  <div className="space-y-1">
                    {entry.sets.map((s, idx) => (
                      <div
                        key={s.id}
                        className="flex items-center justify-between text-xs tabular-nums py-1 border-b border-[#111111]/5 dark:border-white/5 last:border-b-0"
                      >
                        <span className="text-[#6B6B68]">Set {idx + 1}</span>
                        <div className="flex items-center gap-2 font-bold">
                          {s.isPR && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] text-[#E8603C]">
                              <Trophy className="w-3 h-3" /> PR
                            </span>
                          )}
                          <span>
                            {ex.type === 'time'
                              ? `${s.durationSec ?? 0}s`
                              : s.weight > 0
                              ? `${formatWeight(s.weight, unit)} ${weightUnit} × ${s.reps}`
                              : `${s.reps} reps`}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </ModalSheet>

      {/* Log Bodyweight Modal */}
      <ModalSheet
        open={bwModalOpen}
        onClose={() => setBwModalOpen(false)}
        title="Log Bodyweight"
      >
        <form onSubmit={handleSaveBW} className="space-y-4">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68] mb-1.5">
              Date
            </label>
            <input
              type="date"
              required
              value={bwDate}
              onChange={(e) => setBwDate(e.target.value)}
              className="w-full h-11 px-4 rounded-2xl bg-white dark:bg-[#0D0D0D] text-sm font-semibold border border-[#111111]/10 dark:border-white/10"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68] mb-1.5">
              Weight ({weightUnit})
            </label>
            <input
              type="number"
              step="0.1"
              required
              value={bwValue}
              onChange={(e) => setBwValue(e.target.value)}
              placeholder="0.0"
              className="w-full h-12 px-4 rounded-2xl bg-white dark:bg-[#0D0D0D] text-xl font-bold tabular-nums border border-[#111111]/10 dark:border-white/10"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68] mb-1.5">
              Note (Optional)
            </label>
            <input
              type="text"
              value={bwNote}
              onChange={(e) => setBwNote(e.target.value)}
              placeholder="e.g., Morning fasted"
              className="w-full h-11 px-4 rounded-2xl bg-white dark:bg-[#0D0D0D] text-sm border border-[#111111]/10 dark:border-white/10"
            />
          </div>
          <PillButton type="submit" fullWidth size="lg">
            Save Weigh-In
          </PillButton>
        </form>
      </ModalSheet>

      {/* Log Measurements Modal */}
      <ModalSheet
        open={measModalOpen}
        onClose={() => setMeasModalOpen(false)}
        title="Add Measurements"
      >
        <form onSubmit={handleSaveMeasurements} className="space-y-3.5 pb-4">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68] mb-1">
              Date
            </label>
            <input
              type="date"
              required
              value={measDate}
              onChange={(e) => setMeasDate(e.target.value)}
              className="w-full h-11 px-3 rounded-2xl bg-white dark:bg-[#0D0D0D] text-sm font-semibold border border-[#111111]/10 dark:border-white/10"
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {[
              ['Chest', measChest, setMeasChest],
              ['Waist', measWaist, setMeasWaist],
              ['Arms', measArms, setMeasArms],
              ['Thighs', measThighs, setMeasThighs],
              ['Shoulders', measShoulders, setMeasShoulders],
            ].map(([label, val, setter]) => (
              <div key={label as string}>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#6B6B68] mb-1">
                  {label as string} ({lengthUnit})
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={val as string}
                  onChange={(e) => (setter as (v: string) => void)(e.target.value)}
                  className="w-full h-11 px-3 rounded-2xl bg-white dark:bg-[#0D0D0D] text-sm font-bold tabular-nums border border-[#111111]/10 dark:border-white/10"
                />
              </div>
            ))}
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#6B6B68] mb-1">
                Body Fat (%)
              </label>
              <input
                type="number"
                step="0.1"
                value={measBf}
                onChange={(e) => setMeasBf(e.target.value)}
                className="w-full h-11 px-3 rounded-2xl bg-white dark:bg-[#0D0D0D] text-sm font-bold tabular-nums border border-[#111111]/10 dark:border-white/10"
              />
            </div>
          </div>
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#6B6B68] mb-1">
              Notes
            </label>
            <input
              type="text"
              value={measNotes}
              onChange={(e) => setMeasNotes(e.target.value)}
              placeholder="Optional notes"
              className="w-full h-11 px-3 rounded-2xl bg-white dark:bg-[#0D0D0D] text-sm border border-[#111111]/10 dark:border-white/10"
            />
          </div>
          <PillButton type="submit" fullWidth size="lg">
            Save Measurements
          </PillButton>
        </form>
      </ModalSheet>
    </StaggerPage>
  );
};
