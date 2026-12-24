import { AppDataState } from '../types/workout';
import { BUILT_IN_PLANS } from './plans';

export function createSeedData(): AppDataState {
  return {
    profile: {
      name: '',
      age: 0,
      heightCm: 0,
      goalWeightKg: 0,
      goal: 'build_muscle',
      experience: 'Beginner',
      unitSystem: 'metric',
      weeklyTarget: 3,
      defaultRestSec: 90,
      darkMode: false,
    },
    customExercises: [],
    workouts: [],
    activeWorkout: null,
    plans: BUILT_IN_PLANS,
    activePlanId: '',
    bodyweightLog: [],
    measurementsLog: [],
  };
}
