import React, { useMemo, useRef, useState } from 'react';
import { Download, Moon, RotateCcw, Sun, Upload } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Card } from '../components/ui/Card';
import { Chip } from '../components/ui/Chip';
import { ModalSheet } from '../components/ui/ModalSheet';
import { EASE_IN_OUT, StaggerItem, StaggerPage } from '../components/ui/MotionPrimitives';
import { PillButton } from '../components/ui/PillButton';
import { PWAInstallButton } from '../components/ui/PWAInstallUI';
import { useApp } from '../context/AppContext';
import { DifficultyLevel, FitnessGoal } from '../types/workout';
import {
  displayLengthUnit,
  displayWeightUnit,
  formatLength,
  formatVolume,
  formatWeight,
  toCanonicalCm,
  toCanonicalKg,
  toISODate,
} from '../utils/format';

export const ProfilePage: React.FC = () => {
  const {
    state,
    updateProfile,
    longestStreak,
    exportDataJSON,
    importDataJSON,
    resetAllData,
  } = useApp();

  const { profile } = state;
  const unit = profile.unitSystem;
  const weightUnit = displayWeightUnit(unit);
  const lengthUnit = displayLengthUnit(unit);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const initials = useMemo(() => {
    const parts = profile.name.trim().split(/\s+/);
    if (parts.length === 0 || !parts[0]) return 'F';
    return parts
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join('');
  }, [profile.name]);

  const lifetimeVolumeKg = useMemo(
    () => state.workouts.reduce((acc, w) => acc + w.totalVolumeKg, 0),
    [state.workouts]
  );

  const latestBw = state.bodyweightLog[state.bodyweightLog.length - 1];

  const handleExport = () => {
    const json = exportDataJSON();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `forma-backup-${toISODate(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMessage('Backup exported as JSON.');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const res = importDataJSON(text);
      setStatusMessage(res.message);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const goals: { id: FitnessGoal; label: string }[] = [
    { id: 'lose_fat', label: 'Lose Fat' },
    { id: 'build_muscle', label: 'Build Muscle' },
    { id: 'maintain', label: 'Maintain' },
    { id: 'strength', label: 'Strength' },
  ];

  return (
    <StaggerPage className="space-y-4 pb-28">
      <StaggerItem>
        <header className="pt-2">
          <h1 className="text-[28px] leading-tight font-extrabold tracking-tight text-[#111111] dark:text-[#F5F5F3]">
            Profile
          </h1>
        </header>
      </StaggerItem>

      {/* Athlete Card */}
      <StaggerItem>
        <Card>
          <div className="flex items-center gap-4">
            <motion.div
              whileHover={{ scale: 1.04 }}
              transition={{ duration: 0.2, ease: EASE_IN_OUT }}
              className="w-16 h-16 rounded-full bg-[#111111] text-white dark:bg-[#F5F5F3] dark:text-[#111111] flex items-center justify-center text-xl font-extrabold tracking-tight shrink-0"
            >
              {initials}
            </motion.div>
            <div className="flex-1 min-w-0">
              <input
                type="text"
                value={profile.name}
                onChange={(e) => updateProfile({ name: e.target.value })}
                placeholder="Your name"
                aria-label="Full name"
                className="w-full bg-transparent text-[20px] font-extrabold tracking-tight text-[#111111] dark:text-[#F5F5F3] placeholder:text-[#9A9A95] focus:outline-none truncate"
              />
              <p className="text-xs text-[#6B6B68] dark:text-[#9C9C97] mt-0.5">
                {profile.experience} ·{' '}
                {goals.find((g) => g.id === profile.goal)?.label ?? 'Training'}
              </p>
            </div>
          </div>

          {/* Quick Bio Metrics */}
          <div className="grid grid-cols-3 gap-2.5 mt-4 pt-4 border-t border-[#111111]/6 dark:border-white/8">
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68] mb-1">
                AGE
              </label>
              <input
                type="number"
                min="12"
                max="100"
                placeholder="—"
                value={profile.age > 0 ? profile.age : ''}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  updateProfile({ age: Number.isFinite(val) && val > 0 ? val : 0 });
                }}
                className="w-full h-10 px-2.5 rounded-xl bg-[#ECECE8] dark:bg-[#1C1C1C] text-sm font-bold tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68] mb-1">
                HEIGHT ({lengthUnit})
              </label>
              <input
                type="number"
                step="0.5"
                placeholder="—"
                value={profile.heightCm > 0 ? formatLength(profile.heightCm, unit) : ''}
                onChange={(e) => {
                  const v = parseFloat(e.target.value);
                  updateProfile({
                    heightCm: Number.isFinite(v) && v > 0 ? toCanonicalCm(v, unit) : 0,
                  });
                }}
                className="w-full h-10 px-2.5 rounded-xl bg-[#ECECE8] dark:bg-[#1C1C1C] text-sm font-bold tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68] mb-1">
                GOAL ({weightUnit})
              </label>
              <input
                type="number"
                step="0.5"
                placeholder="—"
                value={profile.goalWeightKg > 0 ? formatWeight(profile.goalWeightKg, unit) : ''}
                onChange={(e) => {
                  const v = parseFloat(e.target.value);
                  updateProfile({
                    goalWeightKg: Number.isFinite(v) && v > 0 ? toCanonicalKg(v, unit) : 0,
                  });
                }}
                className="w-full h-10 px-2.5 rounded-xl bg-[#ECECE8] dark:bg-[#1C1C1C] text-sm font-bold tabular-nums"
              />
            </div>
          </div>
        </Card>
      </StaggerItem>

      {/* Lifetime Stats */}
      <StaggerItem>
        <Card>
          <span className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68] dark:text-[#9C9C97] mb-3">
            LIFETIME STATS
          </span>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="p-3 rounded-2xl bg-[#ECECE8]/70 dark:bg-[#161616]">
              <span className="block text-xl font-extrabold tabular-nums">
                {state.workouts.length}
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6B6B68]">
                Workouts
              </span>
            </div>
            <div className="p-3 rounded-2xl bg-[#ECECE8]/70 dark:bg-[#161616]">
              <span className="block text-xl font-extrabold tabular-nums">
                {formatVolume(lifetimeVolumeKg, unit)}
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6B6B68]">
                Lifted
              </span>
            </div>
            <div className="p-3 rounded-2xl bg-[#ECECE8]/70 dark:bg-[#161616]">
              <span className="block text-xl font-extrabold tabular-nums text-[#E8603C]">
                {longestStreak}d
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6B6B68]">
                Best Streak
              </span>
            </div>
          </div>
          {latestBw && (
            <p className="text-[11px] text-[#6B6B68] dark:text-[#9C9C97] mt-3 text-center">
              Current weight: {formatWeight(latestBw.weightKg, unit)} {weightUnit}
            </p>
          )}
        </Card>
      </StaggerItem>

      {/* Training Preferences */}
      <StaggerItem>
        <Card className="space-y-4">
          <span className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68] dark:text-[#9C9C97]">
            TRAINING TARGETS
          </span>

          <div>
            <label className="block text-xs font-semibold mb-2">Primary Goal</label>
            <div className="flex flex-wrap gap-1.5">
              {goals.map((g) => (
                <Chip
                  key={g.id}
                  active={profile.goal === g.id}
                  onClick={() => updateProfile({ goal: g.id })}
                >
                  {g.label}
                </Chip>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-2">Experience Level</label>
            <div className="flex gap-1.5">
              {(['Beginner', 'Intermediate', 'Advanced'] as DifficultyLevel[]).map((lvl) => (
                <Chip
                  key={lvl}
                  active={profile.experience === lvl}
                  onClick={() => updateProfile({ experience: lvl })}
                >
                  {lvl}
                </Chip>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold">Weekly Workout Target</label>
              <span className="text-xs font-bold tabular-nums text-[#E8603C]">
                {profile.weeklyTarget} days / week
              </span>
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                <motion.button
                  key={n}
                  type="button"
                  whileTap={{ scale: 0.9 }}
                  transition={{ duration: 0.14, ease: EASE_IN_OUT }}
                  onClick={() => updateProfile({ weeklyTarget: n })}
                  className={`h-10 rounded-full text-xs font-bold tabular-nums transition-colors cursor-pointer ${
                    profile.weeklyTarget === n
                      ? 'bg-[#111111] text-white dark:bg-[#F5F5F3] dark:text-[#111111]'
                      : 'bg-[#ECECE8] text-[#6B6B68] dark:bg-[#1C1C1C] dark:text-[#9C9C97]'
                  }`}
                >
                  {n}
                </motion.button>
              ))}
            </div>
          </div>
        </Card>
      </StaggerItem>

      {/* App Settings */}
      <StaggerItem>
        <Card className="space-y-4">
          <span className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68] dark:text-[#9C9C97]">
            PREFERENCES & SETTINGS
          </span>

          {/* Units Toggle */}
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-bold">Units</p>
              <p className="text-[11px] text-[#6B6B68] dark:text-[#9C9C97]">
                Weight & measurement display
              </p>
            </div>
            <div className="flex p-1 rounded-full bg-[#ECECE8] dark:bg-[#1C1C1C]">
              <button
                type="button"
                onClick={() => updateProfile({ unitSystem: 'metric' })}
                className={`relative px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                  unit === 'metric'
                    ? 'text-white dark:text-[#111111]'
                    : 'text-[#6B6B68]'
                }`}
              >
                {unit === 'metric' && (
                  <motion.span
                    layoutId="profile-units-pill"
                    transition={{ duration: 0.22, ease: EASE_IN_OUT }}
                    className="absolute inset-0 rounded-full bg-[#111111] dark:bg-[#F5F5F3]"
                  />
                )}
                <span className="relative z-10">kg / cm</span>
              </button>
              <button
                type="button"
                onClick={() => updateProfile({ unitSystem: 'imperial' })}
                className={`relative px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                  unit === 'imperial'
                    ? 'text-white dark:text-[#111111]'
                    : 'text-[#6B6B68]'
                }`}
              >
                {unit === 'imperial' && (
                  <motion.span
                    layoutId="profile-units-pill"
                    transition={{ duration: 0.22, ease: EASE_IN_OUT }}
                    className="absolute inset-0 rounded-full bg-[#111111] dark:bg-[#F5F5F3]"
                  />
                )}
                <span className="relative z-10">lb / in</span>
              </button>
            </div>
          </div>

          {/* Default Rest Timer */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-bold">Default Rest Timer</p>
              <span className="text-xs font-bold tabular-nums text-[#E8603C]">
                {profile.defaultRestSec}s
              </span>
            </div>
            <div className="flex gap-1.5">
              {[30, 60, 90, 120, 180].map((sec) => (
                <Chip
                  key={sec}
                  active={profile.defaultRestSec === sec}
                  onClick={() => updateProfile({ defaultRestSec: sec })}
                >
                  {sec}s
                </Chip>
              ))}
            </div>
          </div>

          {/* Dark Mode Toggle */}
          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-2.5">
              {profile.darkMode ? (
                <Moon className="w-4 h-4 text-[#E8603C]" />
              ) : (
                <Sun className="w-4 h-4" />
              )}
              <div>
                <p className="text-sm font-bold">Appearance</p>
                <p className="text-[11px] text-[#6B6B68] dark:text-[#9C9C97]">
                  {profile.darkMode ? 'Dark mode enabled' : 'Light mode enabled'}
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={profile.darkMode}
              aria-label="Toggle dark mode"
              onClick={() => updateProfile({ darkMode: !profile.darkMode })}
              className={`w-13 h-8 rounded-full p-1 transition-colors duration-200 ease-in-out cursor-pointer ${
                profile.darkMode ? 'bg-[#E8603C]' : 'bg-[#D6D6D1]'
              }`}
            >
              <motion.span
                animate={{ x: profile.darkMode ? 20 : 0 }}
                transition={{ duration: 0.22, ease: EASE_IN_OUT }}
                className="block w-6 h-6 rounded-full bg-white shadow"
              />
            </button>
          </div>
        </Card>
      </StaggerItem>

      {/* Install App */}
      <StaggerItem>
        <PWAInstallButton variant="card" />
      </StaggerItem>

      {/* Offline Backup & Reset */}
      <StaggerItem>
        <Card className="space-y-3">
          <span className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68] dark:text-[#9C9C97]">
            OFFLINE DATA BACKUP
          </span>

          <AnimatePresence>
            {statusMessage && (
              <motion.p
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.2, ease: EASE_IN_OUT }}
                className="text-xs font-semibold text-[#E8603C] py-1"
              >
                {statusMessage}
              </motion.p>
            )}
          </AnimatePresence>

          <div className="grid grid-cols-2 gap-2.5">
            <PillButton variant="secondary" size="md" onClick={handleExport}>
              <Download className="w-4 h-4" />
              Export JSON
            </PillButton>
            <PillButton
              variant="secondary"
              size="md"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="w-4 h-4" />
              Import JSON
            </PillButton>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />

          <PillButton
            variant="ghost"
            fullWidth
            size="md"
            onClick={() => setResetConfirmOpen(true)}
            className="text-[#E8603C]"
          >
            <RotateCcw className="w-4 h-4" />
            Reset All Data
          </PillButton>
        </Card>
      </StaggerItem>

      {/* Reset Confirm Sheet */}
      <ModalSheet
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        title="Reset All Data?"
      >
        <div className="space-y-4">
          <p className="text-sm text-[#6B6B68] dark:text-[#9C9C97]">
            This clears all logged workouts, bodyweight entries, measurements, and profile details back to a fresh start.
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <PillButton variant="secondary" onClick={() => setResetConfirmOpen(false)}>
              Cancel
            </PillButton>
            <PillButton
              variant="accent"
              onClick={() => {
                resetAllData();
                setResetConfirmOpen(false);
                setStatusMessage('All data cleared.');
              }}
            >
              Reset Data
            </PillButton>
          </div>
        </div>
      </ModalSheet>
    </StaggerPage>
  );
};
