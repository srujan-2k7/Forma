import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { BUILT_IN_EXERCISES } from '../data/exercises';
import { createSeedData } from '../data/seed';
import {
  ActiveWorkout,
  AppDataState,
  AppTab,
  BodyMeasurementEntry,
  BodyweightEntry,
  Exercise,
  PlanDay,
  UserProfile,
  WorkoutExerciseEntry,
  WorkoutPlan,
  WorkoutSession,
  WorkoutSet,
} from '../types/workout';
import { addDays, estimate1RM, getMondayIndex, toISODate, uid } from '../utils/format';
import { hapticPR, hapticRestDone, hapticSetComplete, hapticSuccess, hapticTap } from '../utils/haptics';

const STORAGE_KEY = 'forma_workout_tracker_v2';

function playRestCompleteChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const playTone = (freq: number, startOffset: number, duration: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(0.0001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(0.14, now + startOffset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.02);
    };

    playTone(880, 0, 0.16);
    playTone(1174.66, 0.14, 0.24);
    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 600);
  } catch {
    // Ignore audio context restrictions
  }
}

interface RestTimerState {
  running: boolean;
  totalSec: number;
  remainingSec: number;
  endsAt: number;
}

interface ExercisePersonalRecord {
  maxWeightKg: number;
  max1RMKg: number;
  maxReps: number;
  maxDurationSec: number;
}

interface AppContextValue {
  state: AppDataState;
  allExercises: Exercise[];
  exerciseMap: Map<string, Exercise>;
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  workoutsSubTab: 'train' | 'library';
  setWorkoutsSubTab: (sub: 'train' | 'library') => void;
  selectedExerciseId: string | null;
  setSelectedExerciseId: (id: string | null) => void;
  restTimer: RestTimerState;
  startRestTimer: (seconds?: number) => void;
  adjustRestTimer: (deltaSec: number) => void;
  stopRestTimer: () => void;
  lastCompletedSummary: WorkoutSession | null;
  clearCompletedSummary: () => void;

  // Profile & Settings
  updateProfile: (patch: Partial<UserProfile>) => void;

  // Workouts
  startEmptyWorkout: (name?: string) => void;
  startWorkoutFromPlanDay: (plan: WorkoutPlan, day: PlanDay) => void;
  discardActiveWorkout: () => void;
  addExerciseToActiveWorkout: (exerciseId: string) => void;
  removeExerciseFromActiveWorkout: (entryId: string) => void;
  addSetToActiveExercise: (entryId: string) => void;
  removeSetFromActiveExercise: (entryId: string, setId: string) => void;
  updateSetInActiveWorkout: (entryId: string, setId: string, patch: Partial<WorkoutSet>) => void;
  toggleSetComplete: (entryId: string, setId: string) => void;
  finishActiveWorkout: (notes?: string) => WorkoutSession | null;
  updateActiveWorkoutName: (name: string) => void;

  // Custom Exercises
  createCustomExercise: (exercise: Omit<Exercise, 'id' | 'isCustom'>) => Exercise;

  // Plans
  setActivePlan: (planId: string) => void;
  savePlan: (plan: WorkoutPlan) => void;
  duplicatePlan: (planId: string) => void;
  deletePlan: (planId: string) => void;
  addExerciseToPlanDay: (planId: string, dayIndex: number, exerciseId: string) => void;

  // Bodyweight & Measurements
  addBodyweightEntry: (weightKg: number, date: string, note?: string) => void;
  deleteBodyweightEntry: (id: string) => void;
  addMeasurementEntry: (entry: Omit<BodyMeasurementEntry, 'id'>) => void;
  deleteMeasurementEntry: (id: string) => void;

  // Data Management
  exportDataJSON: () => string;
  importDataJSON: (jsonStr: string) => { ok: boolean; message: string };
  resetAllData: () => void;

  // Derived helpers
  getExercisePR: (exerciseId: string) => ExercisePersonalRecord;
  getPreviousSetsForExercise: (exerciseId: string) => WorkoutSet[];
  currentStreak: number;
  longestStreak: number;
  activePlan: WorkoutPlan | undefined;
  todaysPlanDay: PlanDay | undefined;
}

const AppContext = createContext<AppContextValue | null>(null);

function loadInitialState(): AppDataState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppDataState;
      if (parsed && parsed.profile && Array.isArray(parsed.workouts)) {
        return parsed;
      }
    }
  } catch {
    // fallback to seed
  }
  return createSeedData();
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppDataState>(loadInitialState);
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [workoutsSubTab, setWorkoutsSubTab] = useState<'train' | 'library'>('train');
  const [selectedExerciseId, setSelectedExerciseId] = useState<string | null>(null);
  const [lastCompletedSummary, setLastCompletedSummary] = useState<WorkoutSession | null>(null);
  const [restTimer, setRestTimer] = useState<RestTimerState>({
    running: false,
    totalSec: 90,
    remainingSec: 0,
    endsAt: 0,
  });

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota edge cases
    }
  }, [state]);

  // Sync dark mode class on <html> and browser theme-color
  useEffect(() => {
    const root = document.documentElement;
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (state.profile.darkMode) {
      root.classList.add('dark');
      themeMeta?.setAttribute('content', '#000000');
    } else {
      root.classList.remove('dark');
      themeMeta?.setAttribute('content', '#F9F9F7');
    }
    // Keep Android status/navigation bars in sync with the theme
    (window as any).FormaAndroid?.setDarkMode(state.profile.darkMode);
  }, [state.profile.darkMode]);

  // Timestamp-accurate rest timer countdown tick
  useEffect(() => {
    if (!restTimer.running || !restTimer.endsAt) return;
    const id = window.setInterval(() => {
      const msLeft = restTimer.endsAt - Date.now();
      if (msLeft <= 0) {
        playRestCompleteChime();
        hapticRestDone();
        setRestTimer((prev) => ({
          ...prev,
          running: false,
          remainingSec: 0,
          endsAt: 0,
        }));
      } else {
        const nextSec = Math.ceil(msLeft / 1000);
        setRestTimer((prev) =>
          prev.remainingSec === nextSec ? prev : { ...prev, remainingSec: nextSec }
        );
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [restTimer.running, restTimer.endsAt]);

  const allExercises = useMemo(
    () => [...state.customExercises, ...BUILT_IN_EXERCISES],
    [state.customExercises]
  );

  const exerciseMap = useMemo(() => {
    const map = new Map<string, Exercise>();
    allExercises.forEach((ex) => map.set(ex.id, ex));
    return map;
  }, [allExercises]);

  const startRestTimer = (seconds?: number) => {
    const sec = Math.max(5, seconds ?? state.profile.defaultRestSec);
    setRestTimer({
      running: true,
      totalSec: sec,
      remainingSec: sec,
      endsAt: Date.now() + sec * 1000,
    });
  };

  const adjustRestTimer = (deltaSec: number) => {
    setRestTimer((prev) => {
      if (!prev.running) return prev;
      const currentLeft = Math.max(0, Math.ceil((prev.endsAt - Date.now()) / 1000));
      const next = Math.max(0, currentLeft + deltaSec);
      if (next <= 0) {
        return { ...prev, running: false, remainingSec: 0, endsAt: 0 };
      }
      const nextTotal = Math.max(prev.totalSec, next);
      return {
        running: true,
        totalSec: nextTotal || state.profile.defaultRestSec,
        remainingSec: next,
        endsAt: Date.now() + next * 1000,
      };
    });
  };

  const stopRestTimer = () => {
    setRestTimer((prev) => ({ ...prev, running: false, remainingSec: 0, endsAt: 0 }));
  };

  const getExercisePR = (exerciseId: string): ExercisePersonalRecord => {
    let maxWeightKg = 0;
    let max1RMKg = 0;
    let maxReps = 0;
    let maxDurationSec = 0;

    state.workouts.forEach((w) => {
      w.exercises.forEach((ex) => {
        if (ex.exerciseId !== exerciseId) return;
        ex.sets.forEach((s) => {
          if (!s.completed) return;
          if (s.weight > maxWeightKg) maxWeightKg = s.weight;
          if (s.reps > maxReps) maxReps = s.reps;
          if ((s.durationSec ?? 0) > maxDurationSec) maxDurationSec = s.durationSec ?? 0;
          const est = estimate1RM(s.weight, s.reps);
          if (est > max1RMKg) max1RMKg = est;
        });
      });
    });

    return { maxWeightKg, max1RMKg, maxReps, maxDurationSec };
  };

  const getPreviousSetsForExercise = (exerciseId: string): WorkoutSet[] => {
    for (const w of state.workouts) {
      const found = w.exercises.find((e) => e.exerciseId === exerciseId);
      if (found && found.sets.length > 0) {
        return found.sets;
      }
    }
    return [];
  };

  const updateProfile = (patch: Partial<UserProfile>) => {
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, ...patch },
    }));
  };

  const buildStarterSets = (exerciseId: string, count = 3): WorkoutSet[] => {
    const ex = exerciseMap.get(exerciseId);
    const prevSets = getPreviousSetsForExercise(exerciseId);
    return Array.from({ length: count }).map((_, idx) => {
      const prev = prevSets[idx] ?? prevSets[prevSets.length - 1];
      if (ex?.type === 'time') {
        return {
          id: uid('set'),
          weight: prev?.weight ?? 0,
          reps: 1,
          durationSec: prev?.durationSec ?? 30,
          completed: false,
        };
      }
      if (ex?.type === 'reps-only') {
        return {
          id: uid('set'),
          weight: prev?.weight ?? 0,
          reps: prev?.reps ?? 10,
          completed: false,
        };
      }
      return {
        id: uid('set'),
        weight: prev?.weight ?? 20,
        reps: prev?.reps ?? 10,
        completed: false,
      };
    });
  };

  const startEmptyWorkout = (name = 'Freestyle Session') => {
    const workout: ActiveWorkout = {
      id: uid('act'),
      name,
      startedAt: Date.now(),
      exercises: [],
    };
    setState((prev) => ({ ...prev, activeWorkout: workout }));
    setWorkoutsSubTab('train');
    setActiveTab('workouts');
  };

  const startWorkoutFromPlanDay = (plan: WorkoutPlan, day: PlanDay) => {
    const entries: WorkoutExerciseEntry[] = day.exercises.map((target) => ({
      id: uid('we'),
      exerciseId: target.exerciseId,
      sets: buildStarterSets(target.exerciseId, target.targetSets),
    }));

    const workout: ActiveWorkout = {
      id: uid('act'),
      name: day.label || plan.name,
      planId: plan.id,
      planDayIndex: day.dayIndex,
      startedAt: Date.now(),
      exercises: entries,
    };
    setState((prev) => ({ ...prev, activeWorkout: workout }));
    setWorkoutsSubTab('train');
    setActiveTab('workouts');
  };

  const discardActiveWorkout = () => {
    stopRestTimer();
    setState((prev) => ({ ...prev, activeWorkout: null }));
  };

  const updateActiveWorkoutName = (name: string) => {
    setState((prev) =>
      prev.activeWorkout ? { ...prev, activeWorkout: { ...prev.activeWorkout, name } } : prev
    );
  };

  const addExerciseToActiveWorkout = (exerciseId: string) => {
    const newEntry: WorkoutExerciseEntry = {
      id: uid('we'),
      exerciseId,
      sets: buildStarterSets(exerciseId, 3),
    };
    setState((prev) => {
      if (!prev.activeWorkout) {
        const ex = exerciseMap.get(exerciseId);
        return {
          ...prev,
          activeWorkout: {
            id: uid('act'),
            name: ex ? `${ex.primaryMuscle} Session` : 'Workout Session',
            startedAt: Date.now(),
            exercises: [newEntry],
          },
        };
      }
      return {
        ...prev,
        activeWorkout: {
          ...prev.activeWorkout,
          exercises: [...prev.activeWorkout.exercises, newEntry],
        },
      };
    });
  };

  const removeExerciseFromActiveWorkout = (entryId: string) => {
    setState((prev) => {
      if (!prev.activeWorkout) return prev;
      return {
        ...prev,
        activeWorkout: {
          ...prev.activeWorkout,
          exercises: prev.activeWorkout.exercises.filter((e) => e.id !== entryId),
        },
      };
    });
  };

  const addSetToActiveExercise = (entryId: string) => {
    setState((prev) => {
      if (!prev.activeWorkout) return prev;
      return {
        ...prev,
        activeWorkout: {
          ...prev.activeWorkout,
          exercises: prev.activeWorkout.exercises.map((entry) => {
            if (entry.id !== entryId) return entry;
            const last = entry.sets[entry.sets.length - 1];
            const nextSet: WorkoutSet = {
              id: uid('set'),
              weight: last?.weight ?? 0,
              reps: last?.reps ?? 10,
              durationSec: last?.durationSec,
              rpe: last?.rpe,
              completed: false,
            };
            return { ...entry, sets: [...entry.sets, nextSet] };
          }),
        },
      };
    });
  };

  const removeSetFromActiveExercise = (entryId: string, setId: string) => {
    setState((prev) => {
      if (!prev.activeWorkout) return prev;
      return {
        ...prev,
        activeWorkout: {
          ...prev.activeWorkout,
          exercises: prev.activeWorkout.exercises.map((entry) =>
            entry.id === entryId
              ? { ...entry, sets: entry.sets.filter((s) => s.id !== setId) }
              : entry
          ),
        },
      };
    });
  };

  const updateSetInActiveWorkout = (entryId: string, setId: string, patch: Partial<WorkoutSet>) => {
    setState((prev) => {
      if (!prev.activeWorkout) return prev;
      return {
        ...prev,
        activeWorkout: {
          ...prev.activeWorkout,
          exercises: prev.activeWorkout.exercises.map((entry) => {
            if (entry.id !== entryId) return entry;
            return {
              ...entry,
              sets: entry.sets.map((s) => (s.id === setId ? { ...s, ...patch } : s)),
            };
          }),
        },
      };
    });
  };

  const toggleSetComplete = (entryId: string, setId: string) => {
    let shouldStartRest = false;

    // Tactile feedback: small tick per set, bigger pattern for a PR
    const entry0 = state.activeWorkout?.exercises.find((e) => e.id === entryId);
    const set0 = entry0?.sets.find((x) => x.id === setId);
    if (entry0 && set0) {
      if (set0.completed) {
        hapticTap();
      } else {
        const hist = getExercisePR(entry0.exerciseId);
        const hasHist = state.workouts.some((w) =>
          w.exercises.some(
            (ex) => ex.exerciseId === entry0.exerciseId && ex.sets.some((x) => x.completed)
          )
        );
        const earlierBest = Math.max(
          0,
          ...entry0.sets
            .filter((x) => x.completed && x.id !== set0.id)
            .map((x) => estimate1RM(x.weight, x.reps))
        );
        const willPR =
          hasHist &&
          estimate1RM(set0.weight, set0.reps) > hist.max1RMKg &&
          estimate1RM(set0.weight, set0.reps) > earlierBest &&
          set0.weight > 0 &&
          set0.reps > 0;
        if (willPR) hapticPR();
        else hapticSetComplete();
      }
    }

    setState((prev) => {
      if (!prev.activeWorkout) return prev;
      const exercises = prev.activeWorkout.exercises.map((entry) => {
        if (entry.id !== entryId) return entry;
        const exMeta = exerciseMap.get(entry.exerciseId);
        const histPR = getExercisePR(entry.exerciseId);

        const sets = entry.sets.map((s) => {
          if (s.id !== setId) return s;
          const nextCompleted = !s.completed;
          if (nextCompleted) shouldStartRest = true;

          let isPR = false;
          if (nextCompleted) {
            // PR only counts when beating a previous saved session.
            // First-ever sets (no history) are never PRs, and a set must
            // also beat every earlier completed set in this session.
            const hasHistory = prev.workouts.some((w) =>
              w.exercises.some(
                (ex) => ex.exerciseId === entry.exerciseId && ex.sets.some((x) => x.completed)
              )
            );
            const earlier = entry.sets.filter((x) => x.completed && x.id !== s.id);
            if (hasHistory && exMeta?.type === 'time') {
              const sessionBest = Math.max(0, ...earlier.map((x) => x.durationSec ?? 0));
              isPR =
                (s.durationSec ?? 0) > histPR.maxDurationSec &&
                (s.durationSec ?? 0) > sessionBest &&
                (s.durationSec ?? 0) > 0;
            } else if (hasHistory && exMeta?.type === 'reps-only' && s.weight === 0) {
              const sessionBest = Math.max(0, ...earlier.map((x) => x.reps));
              isPR = s.reps > histPR.maxReps && s.reps > sessionBest && s.reps > 0;
            } else if (hasHistory) {
              const est = estimate1RM(s.weight, s.reps);
              const sessionBest1RM = Math.max(
                0,
                ...earlier.map((x) => estimate1RM(x.weight, x.reps))
              );
              isPR =
                est > histPR.max1RMKg &&
                est > sessionBest1RM &&
                s.weight > 0 &&
                s.reps > 0;
            }
          }

          return { ...s, completed: nextCompleted, isPR };
        });

        return { ...entry, sets };
      });

      return {
        ...prev,
        activeWorkout: { ...prev.activeWorkout, exercises },
      };
    });

    if (shouldStartRest) {
      startRestTimer(state.profile.defaultRestSec);
    }
  };

  const finishActiveWorkout = (notes?: string): WorkoutSession | null => {
    hapticSuccess();
    if (!state.activeWorkout) return null;
    const finishedAt = Date.now();
    const durationSec = Math.max(60, Math.round((finishedAt - state.activeWorkout.startedAt) / 1000));

    let totalVolumeKg = 0;
    let totalSets = 0;
    let prCount = 0;

    const cleanedExercises: WorkoutExerciseEntry[] = state.activeWorkout.exercises
      .map((ex) => {
        const completedSets = ex.sets.filter((s) => s.completed);
        completedSets.forEach((s) => {
          totalSets += 1;
          totalVolumeKg += s.weight * s.reps;
          if (s.isPR) prCount += 1;
        });
        return { ...ex, sets: completedSets };
      })
      .filter((ex) => ex.sets.length > 0);

    const session: WorkoutSession = {
      id: uid('ws'),
      name: state.activeWorkout.name || 'Workout Session',
      date: toISODate(new Date()),
      startedAt: state.activeWorkout.startedAt,
      finishedAt,
      durationSec,
      exercises: cleanedExercises,
      totalVolumeKg: Math.round(totalVolumeKg),
      totalSets,
      prCount,
      notes,
    };

    stopRestTimer();
    setState((prev) => ({
      ...prev,
      activeWorkout: null,
      workouts: [session, ...prev.workouts],
    }));
    setLastCompletedSummary(session);
    return session;
  };

  const clearCompletedSummary = () => setLastCompletedSummary(null);

  const createCustomExercise = (exercise: Omit<Exercise, 'id' | 'isCustom'>): Exercise => {
    const created: Exercise = {
      ...exercise,
      id: uid('custom_ex'),
      isCustom: true,
    };
    setState((prev) => ({
      ...prev,
      customExercises: [created, ...prev.customExercises],
    }));
    return created;
  };

  const setActivePlan = (planId: string) => {
    setState((prev) => ({ ...prev, activePlanId: planId }));
  };

  const savePlan = (plan: WorkoutPlan) => {
    setState((prev) => {
      const exists = prev.plans.some((p) => p.id === plan.id);
      const plans = exists
        ? prev.plans.map((p) => (p.id === plan.id ? plan : p))
        : [plan, ...prev.plans];
      return { ...prev, plans };
    });
  };

  const duplicatePlan = (planId: string) => {
    setState((prev) => {
      const orig = prev.plans.find((p) => p.id === planId);
      if (!orig) return prev;
      const copy: WorkoutPlan = {
        ...orig,
        id: uid('plan'),
        name: `${orig.name} (Copy)`,
        isBuiltIn: false,
        days: orig.days.map((d) => ({
          ...d,
          exercises: d.exercises.map((e) => ({ ...e, id: uid('pe') })),
        })),
      };
      return { ...prev, plans: [copy, ...prev.plans] };
    });
  };

  const deletePlan = (planId: string) => {
    setState((prev) => {
      const remaining = prev.plans.filter((p) => p.id !== planId);
      const nextActive =
        prev.activePlanId === planId ? remaining[0]?.id ?? '' : prev.activePlanId;
      return { ...prev, plans: remaining, activePlanId: nextActive };
    });
  };

  const addExerciseToPlanDay = (planId: string, dayIndex: number, exerciseId: string) => {
    const ex = exerciseMap.get(exerciseId);
    setState((prev) => ({
      ...prev,
      plans: prev.plans.map((plan) => {
        if (plan.id !== planId) return plan;
        return {
          ...plan,
          days: plan.days.map((d) => {
            if (d.dayIndex !== dayIndex) return d;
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
        };
      }),
    }));
  };

  const addBodyweightEntry = (weightKg: number, date: string, note?: string) => {
    setState((prev) => {
      const filtered = prev.bodyweightLog.filter((b) => b.date !== date);
      const updated: BodyweightEntry[] = [
        ...filtered,
        { id: uid('bw'), date, weightKg: Number(weightKg.toFixed(1)), note },
      ].sort((a, b) => a.date.localeCompare(b.date));
      return { ...prev, bodyweightLog: updated };
    });
  };

  const deleteBodyweightEntry = (id: string) => {
    setState((prev) => ({
      ...prev,
      bodyweightLog: prev.bodyweightLog.filter((b) => b.id !== id),
    }));
  };

  const addMeasurementEntry = (entry: Omit<BodyMeasurementEntry, 'id'>) => {
    setState((prev) => ({
      ...prev,
      measurementsLog: [...prev.measurementsLog, { ...entry, id: uid('meas') }].sort((a, b) =>
        a.date.localeCompare(b.date)
      ),
    }));
  };

  const deleteMeasurementEntry = (id: string) => {
    setState((prev) => ({
      ...prev,
      measurementsLog: prev.measurementsLog.filter((m) => m.id !== id),
    }));
  };

  const exportDataJSON = () => JSON.stringify(state, null, 2);

  const importDataJSON = (jsonStr: string): { ok: boolean; message: string } => {
    try {
      const parsed = JSON.parse(jsonStr) as AppDataState;
      if (!parsed.profile || !Array.isArray(parsed.workouts) || !Array.isArray(parsed.plans)) {
        return { ok: false, message: 'Invalid backup file structure.' };
      }
      setState(parsed);
      return { ok: true, message: 'Data imported successfully.' };
    } catch {
      return { ok: false, message: 'Could not parse JSON file.' };
    }
  };

  const resetAllData = () => {
    const fresh = createSeedData();
    setState(fresh);
    setLastCompletedSummary(null);
    stopRestTimer();
  };

  // Streak calculations (workout days consecutive or allowing 1 rest day? Standard consecutive workout days or weekly streaks; let's compute consecutive days with workouts up to today/yesterday!)
  const { currentStreak, longestStreak } = useMemo(() => {
    const dateSet = new Set(state.workouts.map((w) => w.date));
    const sorted = Array.from(dateSet).sort();
    if (sorted.length === 0) return { currentStreak: 0, longestStreak: 0 };

    // Longest streak (allowing at most 1 rest day gap? No, consecutive training days OR active streak counting rest-tolerant? Let's compute exact consecutive training days + check if today/yesterday is logged)
    let longest = 1;
    let run = 1;
    for (let i = 1; i < sorted.length; i++) {
      const expectedNext = addDays(sorted[i - 1], 1);
      if (sorted[i] === expectedNext) {
        run += 1;
        if (run > longest) longest = run;
      } else {
        run = 1;
      }
    }

    const todayIso = toISODate(new Date());
    const yesterdayIso = addDays(todayIso, -1);
    let current = 0;
    let cursor = dateSet.has(todayIso) ? todayIso : dateSet.has(yesterdayIso) ? yesterdayIso : '';
    while (cursor && dateSet.has(cursor)) {
      current += 1;
      cursor = addDays(cursor, -1);
    }

    return { currentStreak: current, longestStreak: longest };
  }, [state.workouts]);

  const activePlan = useMemo(
    () => (state.activePlanId ? state.plans.find((p) => p.id === state.activePlanId) : undefined),
    [state.plans, state.activePlanId]
  );

  const todaysPlanDay = useMemo(() => {
    if (!activePlan) return undefined;
    const todayIdx = getMondayIndex(new Date());
    return activePlan.days.find((d) => d.dayIndex === todayIdx);
  }, [activePlan]);

  return (
    <AppContext.Provider
      value={{
        state,
        allExercises,
        exerciseMap,
        activeTab,
        setActiveTab,
        workoutsSubTab,
        setWorkoutsSubTab,
        selectedExerciseId,
        setSelectedExerciseId,
        restTimer,
        startRestTimer,
        adjustRestTimer,
        stopRestTimer,
        lastCompletedSummary,
        clearCompletedSummary,
        updateProfile,
        startEmptyWorkout,
        startWorkoutFromPlanDay,
        discardActiveWorkout,
        addExerciseToActiveWorkout,
        removeExerciseFromActiveWorkout,
        addSetToActiveExercise,
        removeSetFromActiveExercise,
        updateSetInActiveWorkout,
        toggleSetComplete,
        finishActiveWorkout,
        updateActiveWorkoutName,
        createCustomExercise,
        setActivePlan,
        savePlan,
        duplicatePlan,
        deletePlan,
        addExerciseToPlanDay,
        addBodyweightEntry,
        deleteBodyweightEntry,
        addMeasurementEntry,
        deleteMeasurementEntry,
        exportDataJSON,
        importDataJSON,
        resetAllData,
        getExercisePR,
        getPreviousSetsForExercise,
        currentStreak,
        longestStreak,
        activePlan,
        todaysPlanDay,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
