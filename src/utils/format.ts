const KG_TO_LB = 2.20462262185;
const CM_TO_IN = 0.3937007874;

export function formatWeight(kg: number, unit: 'metric' | 'imperial', decimals = 1): string {
  const val = unit === 'imperial' ? kg * KG_TO_LB : kg;
  const rounded = Number(val.toFixed(decimals));
  return `${rounded}`;
}

export function displayWeightUnit(unit: 'metric' | 'imperial'): string {
  return unit === 'imperial' ? 'lb' : 'kg';
}

export function toCanonicalKg(inputValue: number, unit: 'metric' | 'imperial'): number {
  if (Number.isNaN(inputValue)) return 0;
  return unit === 'imperial' ? Number((inputValue / KG_TO_LB).toFixed(2)) : inputValue;
}

export function toDisplayWeightNumber(kg: number, unit: 'metric' | 'imperial'): number {
  const val = unit === 'imperial' ? kg * KG_TO_LB : kg;
  return Number(val.toFixed(1));
}

export function formatLength(cm: number, unit: 'metric' | 'imperial'): string {
  const val = unit === 'imperial' ? cm * CM_TO_IN : cm;
  return `${Number(val.toFixed(1))}`;
}

export function toCanonicalCm(inputValue: number, unit: 'metric' | 'imperial'): number {
  if (Number.isNaN(inputValue)) return 0;
  return unit === 'imperial' ? Number((inputValue / CM_TO_IN).toFixed(2)) : inputValue;
}

export function displayLengthUnit(unit: 'metric' | 'imperial'): string {
  return unit === 'imperial' ? 'in' : 'cm';
}

export function formatVolume(volumeKg: number, unit: 'metric' | 'imperial'): string {
  const val = unit === 'imperial' ? volumeKg * KG_TO_LB : volumeKg;
  if (val >= 1000) {
    return `${(val / 1000).toFixed(1)}k ${displayWeightUnit(unit)}`;
  }
  return `${Math.round(val)} ${displayWeightUnit(unit)}`;
}

export function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  if (hrs > 0) {
    return `${hrs}:${String(remMins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatShortDuration(seconds: number): string {
  const mins = Math.round(seconds / 60);
  if (mins >= 60) {
    const hrs = Math.floor(mins / 60);
    const rem = mins % 60;
    return rem > 0 ? `${hrs}h ${rem}m` : `${hrs}h`;
  }
  return `${mins}m`;
}

export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(dateStr: string, delta: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + delta);
  return toISODate(dt);
}

export function getMondayIndex(date: Date): number {
  const day = date.getDay(); // 0 = Sun .. 6 = Sat
  return day === 0 ? 6 : day - 1; // 0 = Mon .. 6 = Sun
}

export function getCurrentWeekDates(referenceDate: Date = new Date()): {
  iso: string;
  dayNum: number;
  letter: string;
  isToday: boolean;
  isFuture: boolean;
}[] {
  const letters = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  const todayIso = toISODate(referenceDate);
  const monIdx = getMondayIndex(referenceDate);
  const monday = new Date(referenceDate);
  monday.setHours(0, 0, 0, 0);
  monday.setDate(referenceDate.getDate() - monIdx);

  return letters.map((letter, idx) => {
    const dt = new Date(monday);
    dt.setDate(monday.getDate() + idx);
    const iso = toISODate(dt);
    return {
      iso,
      dayNum: dt.getDate(),
      letter,
      isToday: iso === todayIso,
      isFuture: iso > todayIso,
    };
  });
}

export function estimate1RM(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return weightKg;
  return Number((weightKg * (1 + reps / 30)).toFixed(1));
}

export function uid(prefix = 'id'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}_${Date.now().toString(36)}`;
}
