import React, { useEffect, useMemo, useState } from 'react';
import { ChevronRight, Plus, Search, SlidersHorizontal, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useApp } from '../../context/AppContext';
import {
  DifficultyLevel,
  EquipmentType,
  Exercise,
  ExerciseCategory,
  ExerciseLogType,
  MuscleGroup,
} from '../../types/workout';
import { Card } from '../ui/Card';
import { Chip } from '../ui/Chip';
import { ModalSheet } from '../ui/ModalSheet';
import { EASE_IN_OUT, StaggerItem, StaggerPage } from '../ui/MotionPrimitives';
import { PillButton } from '../ui/PillButton';

interface ExerciseLibraryViewProps {
  pickerMode?: boolean;
  onPickExercise?: (exerciseId: string) => void;
  onInspectExercise?: (exerciseId: string) => void;
}

const CATEGORIES: ('All' | ExerciseCategory)[] = [
  'All',
  'Gym',
  'Calisthenics',
  'Cardio',
  'Mobility',
];

const MUSCLES: ('All' | MuscleGroup)[] = [
  'All',
  'Chest',
  'Back',
  'Shoulders',
  'Quads',
  'Hamstrings',
  'Glutes',
  'Calves',
  'Biceps',
  'Triceps',
  'Forearms',
  'Core',
  'Full Body',
];

const EQUIPMENTS: ('All' | EquipmentType)[] = [
  'All',
  'Barbell',
  'Dumbbell',
  'Cable',
  'Machine',
  'Kettlebell',
  'EZ-Bar',
  'Smith Machine',
  'Bodyweight',
  'Pull-up Bar',
  'Parallel Bars',
  'Gymnastics Rings',
  'Cardio Machine',
  'Bands & Mobility',
];

const DIFFICULTIES: ('All' | DifficultyLevel)[] = [
  'All',
  'Beginner',
  'Intermediate',
  'Advanced',
];

type SortMode = 'name' | 'difficulty' | 'recent';

export const ExerciseLibraryView: React.FC<ExerciseLibraryViewProps> = ({
  pickerMode = false,
  onPickExercise,
  onInspectExercise,
}) => {
  const { allExercises, state, createCustomExercise } = useApp();

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'All' | ExerciseCategory>('All');
  const [muscle, setMuscle] = useState<'All' | MuscleGroup>('All');
  const [equipment, setEquipment] = useState<'All' | EquipmentType>('All');
  const [difficulty, setDifficulty] = useState<'All' | DifficultyLevel>('All');
  const [sortBy, setSortBy] = useState<SortMode>('name');
  const [filtersExpanded, setFiltersExpanded] = useState(false);
  // Render rows in pages: mounting all 439 animated rows at once
  // caused a visible lag when opening the picker.
  const PAGE_SIZE = 40;
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // Create custom exercise modal
  const [createOpen, setCreateOpen] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customCat, setCustomCat] = useState<ExerciseCategory>('Gym');
  const [customMuscle, setCustomMuscle] = useState<MuscleGroup>('Chest');
  const [customEquip, setCustomEquip] = useState<EquipmentType>('Dumbbell');
  const [customDiff, setCustomDiff] = useState<DifficultyLevel>('Intermediate');
  const [customType, setCustomType] = useState<ExerciseLogType>('strength');
  const [customDesc, setCustomDesc] = useState('');

  // Track recent exercise usage timestamps
  const recentOrder = useMemo(() => {
    const map = new Map<string, number>();
    state.workouts.forEach((w) => {
      w.exercises.forEach((ex) => {
        const prev = map.get(ex.exerciseId) ?? 0;
        if (w.startedAt > prev) map.set(ex.exerciseId, w.startedAt);
      });
    });
    return map;
  }, [state.workouts]);

  const normalizeSearch = (str: string) =>
    str
      .toLowerCase()
      .replace(/[-–—'’/]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

  const filtered = useMemo(() => {
    const q = normalizeSearch(query);
    const words = q ? q.split(' ') : [];
    const diffRank: Record<DifficultyLevel, number> = {
      Beginner: 1,
      Intermediate: 2,
      Advanced: 3,
    };

    const list = allExercises.filter((ex) => {
      if (category !== 'All' && ex.category !== category) return false;
      if (
        muscle !== 'All' &&
        ex.primaryMuscle !== muscle &&
        !ex.secondaryMuscles.includes(muscle)
      ) {
        return false;
      }
      if (equipment !== 'All' && ex.equipment !== equipment) return false;
      if (difficulty !== 'All' && ex.difficulty !== difficulty) return false;
      if (words.length > 0) {
        const hay = normalizeSearch(
          `${ex.name} ${ex.primaryMuscle} ${ex.secondaryMuscles.join(' ')} ${ex.equipment} ${ex.category}`
        );
        const condensedHay = hay.replace(/\s+/g, '');
        if (!words.every((w) => hay.includes(w) || condensedHay.includes(w))) {
          return false;
        }
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === 'difficulty') {
        return diffRank[a.difficulty] - diffRank[b.difficulty] || a.name.localeCompare(b.name);
      }
      if (sortBy === 'recent') {
        const ra = recentOrder.get(a.id) ?? 0;
        const rb = recentOrder.get(b.id) ?? 0;
        if (rb !== ra) return rb - ra;
      }
      return a.name.localeCompare(b.name);
    });

    return list;
  }, [allExercises, query, category, muscle, equipment, difficulty, sortBy, recentOrder]);

  const activeFilterCount =
    (muscle !== 'All' ? 1 : 0) +
    (equipment !== 'All' ? 1 : 0) +
    (difficulty !== 'All' ? 1 : 0);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [query, category, muscle, equipment, difficulty, sortBy]);

  const resetFilters = () => {
    setCategory('All');
    setMuscle('All');
    setEquipment('All');
    setDifficulty('All');
    setQuery('');
  };

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;
    const created: Exercise = createCustomExercise({
      name: customName.trim(),
      category: customCat,
      primaryMuscle: customMuscle,
      secondaryMuscles: [],
      equipment: customEquip,
      difficulty: customDiff,
      type: customType,
      description:
        customDesc.trim() || `Custom ${customCat.toLowerCase()} exercise targeting ${customMuscle.toLowerCase()}.`,
      instructions: [
        'Set up with stable posture and controlled breathing.',
        'Perform each repetition through a full, controlled range of motion.',
      ],
      tips: ['Prioritize clean technique before adding load.'],
    });
    setCustomName('');
    setCustomDesc('');
    setCreateOpen(false);
    if (pickerMode && onPickExercise) {
      onPickExercise(created.id);
    } else if (onInspectExercise) {
      onInspectExercise(created.id);
    }
  };

  return (
    <StaggerPage className="space-y-3">
      {/* Search + Filter Toggle + New Custom */}
      <StaggerItem>
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-[#6B6B68] dark:text-[#9C9C97] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              strokeWidth={1.75}
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${allExercises.length} exercises...`}
              aria-label="Search exercises"
              className="w-full h-11 pl-10 pr-9 rounded-full bg-white dark:bg-[#0D0D0D] text-sm text-[#111111] dark:text-[#F5F5F3] placeholder:text-[#9A9A95] border border-[#111111]/8 dark:border-white/10"
            />
            <AnimatePresence>
              {query && (
                <motion.button
                  initial={{ opacity: 0, scale: 0.75 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.75 }}
                  transition={{ duration: 0.14, ease: EASE_IN_OUT }}
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center text-[#6B6B68] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </motion.button>
              )}
            </AnimatePresence>
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.9 }}
            whileHover={{ scale: 1.05 }}
            transition={{ duration: 0.16, ease: EASE_IN_OUT }}
            onClick={() => setFiltersExpanded((v) => !v)}
            aria-label="Toggle filters"
            className={`relative w-11 h-11 rounded-full flex items-center justify-center border transition-colors cursor-pointer shrink-0 ${
              filtersExpanded || activeFilterCount > 0
                ? 'bg-[#111111] text-white border-[#111111] dark:bg-[#F5F5F3] dark:text-[#111111]'
                : 'bg-white text-[#111111] border-[#111111]/10 dark:bg-[#0D0D0D] dark:text-[#F5F5F3] dark:border-white/10'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" strokeWidth={1.75} />
            {activeFilterCount > 0 && (
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#E8603C] text-white text-[10px] font-bold flex items-center justify-center"
              >
                {activeFilterCount}
              </motion.span>
            )}
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.9 }}
            whileHover={{ scale: 1.05 }}
            transition={{ duration: 0.16, ease: EASE_IN_OUT }}
            onClick={() => setCreateOpen(true)}
            aria-label="Create custom exercise"
            className="w-11 h-11 rounded-full bg-[#E8603C] text-white flex items-center justify-center hover:bg-[#d85330] transition-colors cursor-pointer shrink-0"
          >
            <Plus className="w-5 h-5" strokeWidth={2} />
          </motion.button>
        </div>
      </StaggerItem>

      {/* Category Chips */}
      <StaggerItem>
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
          {CATEGORIES.map((cat) => (
            <Chip
              key={cat}
              active={category === cat}
              onClick={() => setCategory(cat)}
            >
              {cat}
            </Chip>
          ))}
        </div>
      </StaggerItem>

      {/* Expanded Filters & Sort */}
      <AnimatePresence>
        {filtersExpanded && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.985 }}
            transition={{ duration: 0.24, ease: EASE_IN_OUT }}
          >
            <Card padding="sm" className="space-y-3 border border-[#111111]/6 dark:border-white/8">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68] dark:text-[#9C9C97] mb-1">
                    Muscle Group
                  </label>
                  <select
                    value={muscle}
                    onChange={(e) => setMuscle(e.target.value as 'All' | MuscleGroup)}
                    className="w-full h-10 px-3 rounded-xl bg-[#ECECE8] dark:bg-[#1C1C1C] text-xs font-semibold text-[#111111] dark:text-[#F5F5F3]"
                  >
                    {MUSCLES.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68] dark:text-[#9C9C97] mb-1">
                    Equipment
                  </label>
                  <select
                    value={equipment}
                    onChange={(e) => setEquipment(e.target.value as 'All' | EquipmentType)}
                    className="w-full h-10 px-3 rounded-xl bg-[#ECECE8] dark:bg-[#1C1C1C] text-xs font-semibold text-[#111111] dark:text-[#F5F5F3]"
                  >
                    {EQUIPMENTS.map((eq) => (
                      <option key={eq} value={eq}>
                        {eq}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68] dark:text-[#9C9C97] mb-1">
                    Difficulty
                  </label>
                  <select
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value as 'All' | DifficultyLevel)}
                    className="w-full h-10 px-3 rounded-xl bg-[#ECECE8] dark:bg-[#1C1C1C] text-xs font-semibold text-[#111111] dark:text-[#F5F5F3]"
                  >
                    {DIFFICULTIES.map((df) => (
                      <option key={df} value={df}>
                        {df}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68] dark:text-[#9C9C97] mb-1">
                    Sort By
                  </label>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortMode)}
                    className="w-full h-10 px-3 rounded-xl bg-[#ECECE8] dark:bg-[#1C1C1C] text-xs font-semibold text-[#111111] dark:text-[#F5F5F3]"
                  >
                    <option value="name">Name (A–Z)</option>
                    <option value="difficulty">Difficulty</option>
                    <option value="recent">Recently Logged</option>
                  </select>
                </div>
              </div>

              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-xs font-semibold text-[#E8603C] cursor-pointer"
                >
                  Reset all filters
                </button>
              )}
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Results Count */}
      <StaggerItem>
        <div className="flex items-center justify-between px-1">
          <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68] dark:text-[#9C9C97]">
            {filtered.length} {filtered.length === 1 ? 'EXERCISE' : 'EXERCISES'}
          </span>
          {!pickerMode && (
            <span className="text-[11px] text-[#9A9A95]">Tap for details & PRs</span>
          )}
        </div>
      </StaggerItem>

      {/* Exercise List */}
      <StaggerItem>
        <Card padding="sm" className="divide-y divide-[#111111]/6 dark:divide-white/8">
          {filtered.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <p className="text-sm font-semibold text-[#111111] dark:text-[#F5F5F3]">
                No matching exercises
              </p>
              <p className="text-xs text-[#6B6B68] dark:text-[#9C9C97]">
                Try clearing a filter or create a custom exercise.
              </p>
              <div className="pt-2">
                <PillButton size="sm" variant="secondary" onClick={resetFilters}>
                  Clear filters
                </PillButton>
              </div>
            </div>
          ) : (
            filtered.slice(0, visibleCount).map((ex, idx) => (
              <motion.div
                key={ex.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.28,
                  delay: Math.min(idx, 10) * 0.024,
                  ease: EASE_IN_OUT,
                }}
                className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
              >
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.985 }}
                  onClick={() =>
                    pickerMode ? onPickExercise?.(ex.id) : onInspectExercise?.(ex.id)
                  }
                  className="flex-1 min-w-0 text-left cursor-pointer group"
                >
                  <div className="flex items-center gap-2">
                    <p className="text-[15px] font-semibold text-[#111111] dark:text-[#F5F5F3] truncate group-hover:text-[#E8603C] transition-colors">
                      {ex.name}
                    </p>
                    {ex.progressionPath && (
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#E8603C] shrink-0">
                        Skill
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                    <Chip>{ex.primaryMuscle}</Chip>
                    <Chip>{ex.equipment}</Chip>
                    <Chip>{ex.difficulty}</Chip>
                  </div>
                </motion.button>

                {pickerMode ? (
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.88 }}
                    onClick={() => onPickExercise?.(ex.id)}
                    aria-label={`Add ${ex.name}`}
                    className="w-11 h-11 rounded-full bg-[#111111] text-white dark:bg-[#F5F5F3] dark:text-[#111111] flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" strokeWidth={2.2} />
                  </motion.button>
                ) : (
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.88 }}
                    onClick={() => onInspectExercise?.(ex.id)}
                    aria-label={`View ${ex.name}`}
                    className="w-11 h-11 rounded-full flex items-center justify-center text-[#6B6B68] dark:text-[#9C9C97] shrink-0 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </motion.button>
                )}
              </motion.div>
            ))
          )}
        </Card>
      </StaggerItem>

      {filtered.length > visibleCount && (
        <div className="flex justify-center pt-1">
          <PillButton
            size="sm"
            variant="secondary"
            onClick={() => setVisibleCount((c) => c + 60)}
          >
            Show more ({filtered.length - visibleCount} remaining)
          </PillButton>
        </div>
      )}

      {/* Create Custom Exercise Modal */}
      <ModalSheet
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Custom Exercise"
      >
        <form onSubmit={handleCreateCustom} className="space-y-4">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68] dark:text-[#9C9C97] mb-1.5">
              Exercise Name
            </label>
            <input
              type="text"
              required
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder="e.g., Weighted Ring Archer Row"
              className="w-full h-12 px-4 rounded-2xl bg-white dark:bg-[#0D0D0D] text-sm font-medium text-[#111111] dark:text-[#F5F5F3] border border-[#111111]/10 dark:border-white/10"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68] dark:text-[#9C9C97] mb-1.5">
                Category
              </label>
              <select
                value={customCat}
                onChange={(e) => setCustomCat(e.target.value as ExerciseCategory)}
                className="w-full h-11 px-3 rounded-2xl bg-white dark:bg-[#0D0D0D] text-sm font-medium text-[#111111] dark:text-[#F5F5F3] border border-[#111111]/10 dark:border-white/10"
              >
                {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68] dark:text-[#9C9C97] mb-1.5">
                Primary Muscle
              </label>
              <select
                value={customMuscle}
                onChange={(e) => setCustomMuscle(e.target.value as MuscleGroup)}
                className="w-full h-11 px-3 rounded-2xl bg-white dark:bg-[#0D0D0D] text-sm font-medium text-[#111111] dark:text-[#F5F5F3] border border-[#111111]/10 dark:border-white/10"
              >
                {MUSCLES.filter((m) => m !== 'All').map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68] dark:text-[#9C9C97] mb-1.5">
                Equipment
              </label>
              <select
                value={customEquip}
                onChange={(e) => setCustomEquip(e.target.value as EquipmentType)}
                className="w-full h-11 px-3 rounded-2xl bg-white dark:bg-[#0D0D0D] text-sm font-medium text-[#111111] dark:text-[#F5F5F3] border border-[#111111]/10 dark:border-white/10"
              >
                {EQUIPMENTS.filter((eq) => eq !== 'All').map((eq) => (
                  <option key={eq} value={eq}>
                    {eq}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68] dark:text-[#9C9C97] mb-1.5">
                Tracking Type
              </label>
              <select
                value={customType}
                onChange={(e) => setCustomType(e.target.value as ExerciseLogType)}
                className="w-full h-11 px-3 rounded-2xl bg-white dark:bg-[#0D0D0D] text-sm font-medium text-[#111111] dark:text-[#F5F5F3] border border-[#111111]/10 dark:border-white/10"
              >
                <option value="strength">Weight × Reps</option>
                <option value="reps-only">Reps (Bodyweight)</option>
                <option value="time">Timed Hold (Seconds)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68] dark:text-[#9C9C97] mb-1.5">
              Difficulty
            </label>
            <div className="flex gap-2">
              {(['Beginner', 'Intermediate', 'Advanced'] as DifficultyLevel[]).map((lvl) => (
                <Chip
                  key={lvl}
                  active={customDiff === lvl}
                  onClick={() => setCustomDiff(lvl)}
                >
                  {lvl}
                </Chip>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68] dark:text-[#9C9C97] mb-1.5">
              Description (Optional)
            </label>
            <textarea
              rows={2}
              value={customDesc}
              onChange={(e) => setCustomDesc(e.target.value)}
              placeholder="Movement cues or target focus..."
              className="w-full p-3 rounded-2xl bg-white dark:bg-[#0D0D0D] text-sm text-[#111111] dark:text-[#F5F5F3] border border-[#111111]/10 dark:border-white/10"
            />
          </div>

          <PillButton type="submit" fullWidth size="lg">
            Save exercise
          </PillButton>
        </form>
      </ModalSheet>
    </StaggerPage>
  );
};
