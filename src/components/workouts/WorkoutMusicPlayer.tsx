import React, { useRef, useState } from 'react';
import {
  Disc3,
  ListMusic,
  Pause,
  Play,
  Plus,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Trash2,
  Volume2,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useMusic } from '../../context/MusicContext';
import { formatDuration } from '../../utils/format';
import { Card } from '../ui/Card';
import { ModalSheet } from '../ui/ModalSheet';
import { EASE_IN_OUT } from '../ui/MotionPrimitives';
import { PillButton } from '../ui/PillButton';

interface RotatingDiscProps {
  spinning: boolean;
  size?: number;
}

export const RotatingDisc: React.FC<RotatingDiscProps> = ({ spinning, size = 52 }) => {
  return (
    <div
      className="relative rounded-full shrink-0 select-none flex items-center justify-center"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <div
        className="w-full h-full rounded-full disc-spin"
        style={{ animationPlayState: spinning ? 'running' : 'paused' }}
      >
        <svg viewBox="0 0 64 64" className="w-full h-full">
          {/* Outer vinyl body */}
          <circle
            cx="32"
            cy="32"
            r="30"
            className="fill-[#111111] dark:fill-[#F5F5F3]"
          />
          {/* Subtle hairline vinyl grooves */}
          <circle
            cx="32"
            cy="32"
            r="25"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.8"
            className="text-white/15 dark:text-black/15"
          />
          <circle
            cx="32"
            cy="32"
            r="20.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.8"
            className="text-white/15 dark:text-black/15"
          />
          <circle
            cx="32"
            cy="32"
            r="16"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.8"
            className="text-white/20 dark:text-black/20"
          />
          {/* Radial groove reflection arc so rotation reads effortlessly */}
          <path
            d="M 14 19 A 22 22 0 0 1 28 10"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            className="text-white/40 dark:text-black/35"
          />
          <path
            d="M 50 45 A 22 22 0 0 1 36 54"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            className="text-white/30 dark:text-black/25"
          />
          {/* Rotation marker dot */}
          <circle
            cx="32"
            cy="9.5"
            r="2.2"
            fill={spinning ? '#E8603C' : 'currentColor'}
            className={spinning ? '' : 'text-white/45 dark:text-black/40'}
          />
          {/* Inner coral label ring */}
          <circle
            cx="32"
            cy="32"
            r="10.5"
            fill="#E8603C"
          />
          {/* Center spindle hole */}
          <circle
            cx="32"
            cy="32"
            r="3.2"
            className="fill-[#FFFFFF] dark:fill-[#191918]"
          />
        </svg>
      </div>
    </div>
  );
};

interface WorkoutMusicPlayerProps {
  compact?: boolean;
}

export const WorkoutMusicPlayer: React.FC<WorkoutMusicPlayerProps> = ({ compact = false }) => {
  const {
    tracks,
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    volume,
    shuffle,
    repeat,
    isImporting,
    importError,
    importFiles,
    selectTrack,
    togglePlay,
    nextTrack,
    prevTrack,
    seekTo,
    setVolume,
    toggleShuffle,
    cycleRepeat,
    removeTrack,
    clearAllTracks,
    clearImportError,
  } = useMusic();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [queueOpen, setQueueOpen] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      await importFiles(e.target.files);
    }
    e.target.value = '';
  };

  const effectiveDuration = duration > 0 ? duration : currentTrack?.durationSec ?? 0;
  const progressPct =
    effectiveDuration > 0 ? Math.min(100, (currentTime / effectiveDuration) * 100) : 0;

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*,.mp3,.m4a,.wav,.ogg,.aac,.flac,.opus"
        multiple
        onChange={handleFileChange}
        className="hidden"
      />

      <Card padding="sm" className="space-y-3">
        {tracks.length === 0 ? (
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <RotatingDisc spinning={false} size={46} />
              <div className="min-w-0">
                <span className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68] dark:text-[#9C9C97]">
                  WORKOUT AUDIO
                </span>
                <p className="text-[14px] font-bold text-[#111111] dark:text-[#F5F5F3] truncate">
                  Offline Music Player
                </p>
                <p className="text-[11px] text-[#6B6B68] dark:text-[#9C9C97] truncate">
                  Import MP3, WAV, M4A, or FLAC files
                </p>
              </div>
            </div>
            <PillButton
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              disabled={isImporting}
            >
              <Plus className="w-3.5 h-3.5" />
              {isImporting ? 'Adding…' : 'Import'}
            </PillButton>
          </div>
        ) : (
          <div className="space-y-2.5">
            {/* Top row: Rotating round symbol + Track title + Queue/Import */}
            <div className="flex items-center gap-3">
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => setQueueOpen(true)}
                aria-label="Open music library"
                className="cursor-pointer rounded-full focus:outline-none"
              >
                <RotatingDisc spinning={isPlaying} size={compact ? 46 : 52} />
              </motion.button>

              <button
                type="button"
                onClick={() => setQueueOpen(true)}
                className="flex-1 min-w-0 text-left cursor-pointer"
              >
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#E8603C]">
                    {isPlaying ? 'NOW PLAYING' : 'PAUSED'}
                  </span>
                  <span className="text-[10px] font-medium text-[#9A9A95] tabular-nums">
                    · {tracks.length} {tracks.length === 1 ? 'track' : 'tracks'}
                  </span>
                </div>
                <p className="text-[14px] font-bold text-[#111111] dark:text-[#F5F5F3] truncate">
                  {currentTrack?.title ?? 'Select a track'}
                </p>
                <p className="text-[11px] text-[#6B6B68] dark:text-[#9C9C97] truncate">
                  {currentTrack?.artist ?? 'Offline Audio'}
                </p>
              </button>

              <div className="flex items-center gap-1 shrink-0">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.9 }}
                  onClick={() => fileInputRef.current?.click()}
                  aria-label="Import offline music"
                  className="w-9 h-9 rounded-full bg-[#F1F1ED] dark:bg-[#1C1C1C] flex items-center justify-center text-[#111111] dark:text-[#F5F5F3] hover:bg-[#E5E5DF] dark:hover:bg-[#32322F] cursor-pointer"
                >
                  <Plus className="w-4 h-4" strokeWidth={1.9} />
                </motion.button>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setQueueOpen(true)}
                  aria-label="Open track queue"
                  className="w-9 h-9 rounded-full bg-[#F1F1ED] dark:bg-[#1C1C1C] flex items-center justify-center text-[#111111] dark:text-[#F5F5F3] hover:bg-[#E5E5DF] dark:hover:bg-[#32322F] cursor-pointer"
                >
                  <ListMusic className="w-4 h-4" strokeWidth={1.9} />
                </motion.button>
              </div>
            </div>

            {/* Progress Scrubber */}
            <div className="space-y-1">
              <div className="relative h-4 flex items-center">
                <div className="w-full h-1 rounded-full bg-[#ECECE8] dark:bg-[#1E1E1E] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#E8603C] transition-[width] duration-150 ease-linear"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <input
                  type="range"
                  min={0}
                  max={Math.max(1, Math.floor(effectiveDuration))}
                  value={Math.floor(currentTime)}
                  onChange={(e) => seekTo(Number(e.target.value))}
                  aria-label="Seek track position"
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
              </div>
              <div className="flex justify-between text-[10px] font-semibold tabular-nums text-[#9A9A95]">
                <span>{formatDuration(Math.floor(currentTime))}</span>
                <span>{formatDuration(Math.floor(effectiveDuration))}</span>
              </div>
            </div>

            {/* Playback Controls */}
            <div className="flex items-center justify-between pt-0.5">
              <motion.button
                type="button"
                whileTap={{ scale: 0.88 }}
                onClick={toggleShuffle}
                aria-label="Toggle shuffle"
                className={`w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
                  shuffle
                    ? 'text-[#E8603C] bg-[#E8603C]/10'
                    : 'text-[#6B6B68] dark:text-[#9C9C97] hover:text-[#111111] dark:hover:text-white'
                }`}
              >
                <Shuffle className="w-4 h-4" strokeWidth={1.9} />
              </motion.button>

              <div className="flex items-center gap-2">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.88 }}
                  onClick={prevTrack}
                  aria-label="Previous track"
                  className="w-10 h-10 rounded-full flex items-center justify-center text-[#111111] dark:text-[#F5F5F3] hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                >
                  <SkipBack className="w-4 h-4 fill-current" />
                </motion.button>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.9 }}
                  whileHover={{ scale: 1.04 }}
                  transition={{ duration: 0.16, ease: EASE_IN_OUT }}
                  onClick={togglePlay}
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                  className="w-11 h-11 rounded-full bg-[#111111] text-white dark:bg-[#F5F5F3] dark:text-[#111111] flex items-center justify-center shadow-sm cursor-pointer"
                >
                  {isPlaying ? (
                    <Pause className="w-4 h-4 fill-current" />
                  ) : (
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                  )}
                </motion.button>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.88 }}
                  onClick={nextTrack}
                  aria-label="Next track"
                  className="w-10 h-10 rounded-full flex items-center justify-center text-[#111111] dark:text-[#F5F5F3] hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                >
                  <SkipForward className="w-4 h-4 fill-current" />
                </motion.button>
              </div>

              <motion.button
                type="button"
                whileTap={{ scale: 0.88 }}
                onClick={cycleRepeat}
                aria-label={`Repeat mode: ${repeat}`}
                className={`w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
                  repeat !== 'off'
                    ? 'text-[#E8603C] bg-[#E8603C]/10'
                    : 'text-[#6B6B68] dark:text-[#9C9C97] hover:text-[#111111] dark:hover:text-white'
                }`}
              >
                {repeat === 'one' ? (
                  <Repeat1 className="w-4 h-4" strokeWidth={1.9} />
                ) : (
                  <Repeat className="w-4 h-4" strokeWidth={1.9} />
                )}
              </motion.button>
            </div>
          </div>
        )}

        <AnimatePresence>
          {importError && (
            <motion.div
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex items-center justify-between text-[11px] font-medium text-[#E8603C] pt-1"
            >
              <span>{importError}</span>
              <button
                type="button"
                onClick={clearImportError}
                className="underline ml-2 cursor-pointer"
              >
                Dismiss
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </Card>

      {/* Offline Music Queue & Import Sheet */}
      <ModalSheet
        open={queueOpen}
        onClose={() => setQueueOpen(false)}
        title="Workout Soundtrack"
      >
        <div className="space-y-4 pb-4">
          {currentTrack ? (
            <Card className="space-y-4">
              <div className="flex flex-col items-center text-center gap-3 pt-1">
                <RotatingDisc spinning={isPlaying} size={86} />
                <div className="max-w-full">
                  <p className="text-[17px] font-extrabold tracking-tight text-[#111111] dark:text-[#F5F5F3] truncate px-2">
                    {currentTrack.title}
                  </p>
                  <p className="text-xs text-[#6B6B68] dark:text-[#9C9C97] mt-0.5">
                    {currentTrack.artist}
                  </p>
                </div>
              </div>

              <div className="space-y-1">
                <div className="relative h-4 flex items-center">
                  <div className="w-full h-1.5 rounded-full bg-[#ECECE8] dark:bg-[#1E1E1E] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#E8603C] transition-[width] duration-150 ease-linear"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(1, Math.floor(effectiveDuration))}
                    value={Math.floor(currentTime)}
                    onChange={(e) => seekTo(Number(e.target.value))}
                    aria-label="Seek track position"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                </div>
                <div className="flex justify-between text-[10px] font-semibold tabular-nums text-[#9A9A95]">
                  <span>{formatDuration(Math.floor(currentTime))}</span>
                  <span>{formatDuration(Math.floor(effectiveDuration))}</span>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.88 }}
                  onClick={toggleShuffle}
                  aria-label="Toggle shuffle"
                  className={`w-10 h-10 rounded-full flex items-center justify-center cursor-pointer ${
                    shuffle ? 'text-[#E8603C] bg-[#E8603C]/10' : 'text-[#6B6B68]'
                  }`}
                >
                  <Shuffle className="w-4 h-4" />
                </motion.button>

                <div className="flex items-center gap-3">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.88 }}
                    onClick={prevTrack}
                    aria-label="Previous track"
                    className="w-10 h-10 rounded-full flex items-center justify-center cursor-pointer"
                  >
                    <SkipBack className="w-5 h-5 fill-current" />
                  </motion.button>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.9 }}
                    onClick={togglePlay}
                    aria-label={isPlaying ? 'Pause' : 'Play'}
                    className="w-12 h-12 rounded-full bg-[#111111] text-white dark:bg-[#F5F5F3] dark:text-[#111111] flex items-center justify-center shadow-sm cursor-pointer"
                  >
                    {isPlaying ? (
                      <Pause className="w-5 h-5 fill-current" />
                    ) : (
                      <Play className="w-5 h-5 fill-current ml-0.5" />
                    )}
                  </motion.button>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.88 }}
                    onClick={nextTrack}
                    aria-label="Next track"
                    className="w-10 h-10 rounded-full flex items-center justify-center cursor-pointer"
                  >
                    <SkipForward className="w-5 h-5 fill-current" />
                  </motion.button>
                </div>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.88 }}
                  onClick={cycleRepeat}
                  aria-label={`Repeat mode: ${repeat}`}
                  className={`w-10 h-10 rounded-full flex items-center justify-center cursor-pointer ${
                    repeat !== 'off' ? 'text-[#E8603C] bg-[#E8603C]/10' : 'text-[#6B6B68]'
                  }`}
                >
                  {repeat === 'one' ? (
                    <Repeat1 className="w-4 h-4" />
                  ) : (
                    <Repeat className="w-4 h-4" />
                  )}
                </motion.button>
              </div>

              {/* Volume row */}
              <div className="flex items-center gap-3 pt-1 border-t border-[#111111]/6 dark:border-white/8">
                <Volume2 className="w-4 h-4 text-[#6B6B68] dark:text-[#9C9C97] shrink-0" />
                <div className="relative flex-1 h-4 flex items-center">
                  <div className="w-full h-1 rounded-full bg-[#ECECE8] dark:bg-[#1E1E1E] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#111111] dark:bg-[#F5F5F3]"
                      style={{ width: `${Math.round(volume * 100)}%` }}
                    />
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={volume}
                    onChange={(e) => setVolume(Number(e.target.value))}
                    aria-label="Volume"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                </div>
                <span className="text-[10px] font-bold tabular-nums text-[#6B6B68] w-8 text-right">
                  {Math.round(volume * 100)}%
                </span>
              </div>
            </Card>
          ) : null}

          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6B68] dark:text-[#9C9C97]">
              OFFLINE TRACKS ({tracks.length})
            </span>
            <div className="flex items-center gap-2">
              {tracks.length > 0 && (
                <PillButton variant="ghost" size="sm" onClick={clearAllTracks}>
                  Clear
                </PillButton>
              )}
              <PillButton
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={isImporting}
              >
                <Plus className="w-3.5 h-3.5" />
                {isImporting ? 'Importing…' : 'Import Audio'}
              </PillButton>
            </div>
          </div>

          {tracks.length === 0 ? (
            <Card className="text-center py-8 space-y-2">
              <Disc3 className="w-8 h-8 mx-auto text-[#9A9A95]" strokeWidth={1.5} />
              <p className="text-sm font-bold text-[#111111] dark:text-[#F5F5F3]">
                No offline tracks yet
              </p>
              <p className="text-xs text-[#6B6B68] dark:text-[#9C9C97]">
                Import audio files from your device to play music offline while you train.
              </p>
            </Card>
          ) : (
            <Card padding="sm" className="divide-y divide-[#111111]/6 dark:divide-white/8">
              {tracks.map((trk, idx) => {
                const isSelected = currentTrack?.id === trk.id;
                return (
                  <div
                    key={trk.id}
                    className="flex items-center justify-between gap-2 py-2.5 first:pt-1 last:pb-1"
                  >
                    <button
                      type="button"
                      onClick={() => selectTrack(trk.id, true)}
                      className="flex items-center gap-3 flex-1 min-w-0 text-left cursor-pointer"
                    >
                      <span
                        className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 tabular-nums ${
                          isSelected
                            ? 'bg-[#E8603C] text-white'
                            : 'bg-[#F1F1ED] dark:bg-[#1C1C1C] text-[#6B6B68] dark:text-[#9C9C97]'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p
                          className={`text-[13px] font-bold truncate ${
                            isSelected
                              ? 'text-[#E8603C]'
                              : 'text-[#111111] dark:text-[#F5F5F3]'
                          }`}
                        >
                          {trk.title}
                        </p>
                        <p className="text-[11px] text-[#6B6B68] dark:text-[#9C9C97] truncate">
                          {trk.artist}
                          {trk.durationSec > 0 ? ` · ${formatDuration(trk.durationSec)}` : ''}
                        </p>
                      </div>
                    </button>

                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.88 }}
                      onClick={() => removeTrack(trk.id)}
                      aria-label={`Remove ${trk.title}`}
                      className="w-8 h-8 rounded-full flex items-center justify-center text-[#9A9A95] hover:text-[#E8603C] cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </motion.button>
                  </div>
                );
              })}
            </Card>
          )}
        </div>
      </ModalSheet>
    </>
  );
};
