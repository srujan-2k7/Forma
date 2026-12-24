export type ExerciseCategory = 'Gym' | 'Calisthenics' | 'Cardio' | 'Mobility';

export type MuscleGroup =
  | 'Chest'
  | 'Back'
  | 'Shoulders'
  | 'Quads'
  | 'Hamstrings'
  | 'Glutes'
  | 'Calves'
  | 'Biceps'
  | 'Triceps'
  | 'Forearms'
  | 'Core'
  | 'Full Body';

export type EquipmentType =
  | 'Barbell'
  | 'Dumbbell'
  | 'Machine'
  | 'Cable'
  | 'Kettlebell'
  | 'EZ-Bar'
  | 'Smith Machine'
  | 'Bodyweight'
  | 'Pull-up Bar'
  | 'Parallel Bars'
  | 'Gymnastics Rings'
  | 'Cardio Machine'
  | 'Bands & Mobility';

export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type ExerciseLogType = 'strength' | 'time' | 'reps-only';

export interface Exercise {
  id: string;
  name: string;
  category: ExerciseCategory;
  primaryMuscle: MuscleGroup;
  secondaryMuscles: MuscleGroup[];
  equipment: EquipmentType;
  difficulty: DifficultyLevel;
  type: ExerciseLogType;
  description: string;
  instructions: string[];
  tips: string[];
  progressionPath?: string[]; // Array of exercise IDs in order
  isCustom?: boolean;
}

export interface WorkoutSet {
  id: string;
  weight: number; // stored canonically in kg
  reps: number;
  durationSec?: number; // for time-based exercises
  rpe?: number;
  completed: boolean;
  isPR?: boolean;
}

export interface WorkoutExerciseEntry {
  id: string;
  exerciseId: string;
  sets: WorkoutSet[];
  notes?: string;
}

export interface ActiveWorkout {
  id: string;
  name: string;
  planId?: string;
  planDayIndex?: number;
  startedAt: number; // timestamp ms
  exercises: WorkoutExerciseEntry[];
}

export interface WorkoutSession {
  id: string;
  name: string;
  date: string; // YYYY-MM-DD
  startedAt: number;
  finishedAt: number;
  durationSec: number;
  exercises: WorkoutExerciseEntry[];
  totalVolumeKg: number;
  totalSets: number;
  prCount: number;
  notes?: string;
}

export interface PlanExerciseTarget {
  id: string;
  exerciseId: string;
  targetSets: number;
  targetReps: string; // e.g., "8-10" or "30s"
}

export interface PlanDay {
  dayIndex: number; // 0 = Mon .. 6 = Sun
  label: string; // e.g., "Push Day", "Rest"
  isRest: boolean;
  exercises: PlanExerciseTarget[];
}

export interface WorkoutPlan {
  id: string;
  name: string;
  description: string;
  level: DifficultyLevel;
  daysPerWeek: number;
  isBuiltIn?: boolean;
  days: PlanDay[];
}

export interface BodyweightEntry {
  id: string;
  date: string; // YYYY-MM-DD
  weightKg: number;
  note?: string;
}

export interface BodyMeasurementEntry {
  id: string;
  date: string; // YYYY-MM-DD
  chestCm?: number;
  waistCm?: number;
  armsCm?: number;
  thighsCm?: number;
  shouldersCm?: number;
  bodyFatPct?: number;
  notes?: string;
}

export type FitnessGoal = 'lose_fat' | 'build_muscle' | 'maintain' | 'strength';

export interface UserProfile {
  name: string;
  age: number;
  heightCm: number;
  goalWeightKg: number;
  goal: FitnessGoal;
  experience: DifficultyLevel;
  unitSystem: 'metric' | 'imperial';
  weeklyTarget: number;
  defaultRestSec: number;
  darkMode: boolean;
}

export type AppTab = 'home' | 'workouts' | 'plan' | 'progress' | 'profile';

export interface AppDataState {
  profile: UserProfile;
  customExercises: Exercise[];
  workouts: WorkoutSession[];
  activeWorkout: ActiveWorkout | null;
  plans: WorkoutPlan[];
  activePlanId: string;
  bodyweightLog: BodyweightEntry[];
  measurementsLog: BodyMeasurementEntry[];
}
