import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { uid } from '../utils/format';
import {
  clearAllStoredTracks,
  deleteStoredTrack,
  getAllStoredTracks,
  saveStoredTrack,
  StoredAudioTrack,
} from '../utils/musicStorage';

export type RepeatMode = 'off' | 'all' | 'one';

export interface MusicTrack {
  id: string;
  title: string;
  artist: string;
  durationSec: number;
  mimeType: string;
  sizeBytes: number;
  addedAt: number;
  url: string;
}

interface MusicContextValue {
  tracks: MusicTrack[];
  currentTrack: MusicTrack | null;
  currentTrackId: string | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  shuffle: boolean;
  repeat: RepeatMode;
  isImporting: boolean;
  importError: string | null;
  importFiles: (files: FileList | File[]) => Promise<number>;
  selectTrack: (id: string, autoPlay?: boolean) => void;
  togglePlay: () => void;
  play: () => void;
  pause: () => void;
  nextTrack: () => void;
  prevTrack: () => void;
  seekTo: (sec: number) => void;
  setVolume: (vol: number) => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  removeTrack: (id: string) => Promise<void>;
  clearAllTracks: () => Promise<void>;
  clearImportError: () => void;
}

const MusicContext = createContext<MusicContextValue | null>(null);

function parseTrackMetadata(filename: string): { title: string; artist: string } {
  const withoutExt = filename.replace(/\.[^/.]+$/, '').trim();
  const normalized = withoutExt.replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
  const dashSplit = normalized.split(' - ');
  if (dashSplit.length >= 2 && dashSplit[0].trim() && dashSplit.slice(1).join(' - ').trim()) {
    return {
      artist: dashSplit[0].trim(),
      title: dashSplit.slice(1).join(' - ').trim(),
    };
  }
  return {
    title: normalized || 'Untitled Track',
    artist: 'Offline Audio',
  };
}

function readAudioDuration(url: string): Promise<number> {
  return new Promise((resolve) => {
    const probe = new Audio();
    const cleanup = () => {
      probe.removeEventListener('loadedmetadata', onLoaded);
      probe.removeEventListener('error', onErr);
      probe.src = '';
    };
    const onLoaded = () => {
      const d = Number.isFinite(probe.duration) ? Math.round(probe.duration) : 0;
      cleanup();
      resolve(d);
    };
    const onErr = () => {
      cleanup();
      resolve(0);
    };
    probe.addEventListener('loadedmetadata', onLoaded);
    probe.addEventListener('error', onErr);
    probe.src = url;
  });
}

export const MusicProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [tracks, setTracks] = useState<MusicTrack[]>([]);
  const [currentTrackId, setCurrentTrackId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(0.85);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<RepeatMode>('all');
  const [isImporting, setIsImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const urlsRef = useRef<string[]>([]);
  const tracksRef = useRef<MusicTrack[]>([]);
  const currentIdRef = useRef<string | null>(null);
  const shuffleRef = useRef(false);
  const repeatRef = useRef<RepeatMode>('all');
  const shouldAutoPlayRef = useRef(false);

  tracksRef.current = tracks;
  currentIdRef.current = currentTrackId;
  shuffleRef.current = shuffle;
  repeatRef.current = repeat;

  const currentTrack = useMemo(
    () => tracks.find((t) => t.id === currentTrackId) ?? null,
    [tracks, currentTrackId]
  );

  // Initialize single audio element once
  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.volume = 0.85;
    audioRef.current = audio;

    const onTimeUpdate = () => setCurrentTime(audio.currentTime || 0);
    const onDurationChange = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
    };
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onEnded = () => {
      const list = tracksRef.current;
      const curId = currentIdRef.current;
      const rep = repeatRef.current;
      const shuf = shuffleRef.current;

      if (list.length === 0) {
        setIsPlaying(false);
        return;
      }

      if (rep === 'one') {
        audio.currentTime = 0;
        audio.play().catch(() => setIsPlaying(false));
        return;
      }

      const idx = list.findIndex((t) => t.id === curId);
      let nextIdx = -1;

      if (shuf && list.length > 1) {
        const candidates = list.map((_, i) => i).filter((i) => i !== idx);
        nextIdx = candidates[Math.floor(Math.random() * candidates.length)];
      } else if (idx >= 0 && idx < list.length - 1) {
        nextIdx = idx + 1;
      } else if (rep === 'all') {
        nextIdx = 0;
      }

      if (nextIdx >= 0 && list[nextIdx]) {
        shouldAutoPlayRef.current = true;
        setCurrentTrackId(list[nextIdx].id);
      } else {
        setIsPlaying(false);
        setCurrentTime(0);
      }
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('durationchange', onDurationChange);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('ended', onEnded);

    return () => {
      audio.pause();
      audio.src = '';
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('durationchange', onDurationChange);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('ended', onEnded);
      urlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  // Load persisted offline tracks from IndexedDB on mount
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const stored = await getAllStoredTracks();
      if (cancelled || stored.length === 0) return;
      const hydrated: MusicTrack[] = stored.map((row) => {
        const url = URL.createObjectURL(row.blob);
        urlsRef.current.push(url);
        return {
          id: row.id,
          title: row.title,
          artist: row.artist,
          durationSec: row.durationSec,
          mimeType: row.mimeType,
          sizeBytes: row.sizeBytes,
          addedAt: row.addedAt,
          url,
        };
      });
      setTracks(hydrated);
      setCurrentTrackId((prev) => prev ?? hydrated[0]?.id ?? null);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Sync audio element source when currentTrack changes
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!currentTrack) {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      setCurrentTime(0);
      setDuration(0);
      setIsPlaying(false);
      return;
    }

    if (audio.src !== currentTrack.url) {
      audio.src = currentTrack.url;
      setCurrentTime(0);
      setDuration(currentTrack.durationSec || 0);
      if (shouldAutoPlayRef.current) {
        shouldAutoPlayRef.current = false;
        audio.play().catch(() => setIsPlaying(false));
      }
    }

    if ('mediaSession' in navigator) {
      try {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: currentTrack.title,
          artist: currentTrack.artist,
          album: 'Forma Workout Audio',
        });
      } catch {
        // ignore if unsupported
      }
    }
  }, [currentTrack]);

  const play = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!currentIdRef.current && tracksRef.current.length > 0) {
      shouldAutoPlayRef.current = true;
      setCurrentTrackId(tracksRef.current[0].id);
      return;
    }
    audio.play().catch(() => setIsPlaying(false));
  }, []);

  const pause = useCallback(() => {
    audioRef.current?.pause();
  }, []);

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (tracksRef.current.length === 0) return;
    if (!audio.paused) {
      audio.pause();
    } else {
      play();
    }
  }, [play]);

  const selectTrack = useCallback((id: string, autoPlay = true) => {
    const audio = audioRef.current;
    if (id === currentIdRef.current && audio) {
      if (autoPlay) {
        audio.currentTime = 0;
        audio.play().catch(() => setIsPlaying(false));
      }
      return;
    }
    shouldAutoPlayRef.current = autoPlay;
    setCurrentTrackId(id);
  }, []);

  const nextTrack = useCallback(() => {
    const list = tracksRef.current;
    if (list.length === 0) return;
    const idx = list.findIndex((t) => t.id === currentIdRef.current);
    let nextIdx = 0;
    if (shuffleRef.current && list.length > 1) {
      const candidates = list.map((_, i) => i).filter((i) => i !== idx);
      nextIdx = candidates[Math.floor(Math.random() * candidates.length)];
    } else if (idx >= 0) {
      nextIdx = (idx + 1) % list.length;
    }
    shouldAutoPlayRef.current = true;
    setCurrentTrackId(list[nextIdx].id);
  }, []);

  const prevTrack = useCallback(() => {
    const audio = audioRef.current;
    const list = tracksRef.current;
    if (list.length === 0) return;
    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0;
      return;
    }
    const idx = list.findIndex((t) => t.id === currentIdRef.current);
    const prevIdx = idx <= 0 ? list.length - 1 : idx - 1;
    shouldAutoPlayRef.current = true;
    setCurrentTrackId(list[prevIdx].id);
  }, []);

  const seekTo = useCallback((sec: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    const clamped = Math.max(0, Math.min(sec, audio.duration || sec));
    audio.currentTime = clamped;
    setCurrentTime(clamped);
  }, []);

  const setVolume = useCallback((vol: number) => {
    const clamped = Math.max(0, Math.min(1, vol));
    setVolumeState(clamped);
    if (audioRef.current) {
      audioRef.current.volume = clamped;
    }
  }, []);

  const toggleShuffle = useCallback(() => setShuffle((s) => !s), []);

  const cycleRepeat = useCallback(() => {
    setRepeat((r) => (r === 'all' ? 'one' : r === 'one' ? 'off' : 'all'));
  }, []);

  const importFiles = useCallback(async (files: FileList | File[]): Promise<number> => {
    const list = Array.from(files);
    if (list.length === 0) return 0;

    setIsImporting(true);
    setImportError(null);

    const audioExts = /\.(mp3|m4a|wav|ogg|aac|flac|opus|webm|mp4)$/i;
    const valid = list.filter(
      (f) => f.type.startsWith('audio/') || audioExts.test(f.name)
    );

    if (valid.length === 0) {
      setIsImporting(false);
      setImportError('Please select audio files (MP3, M4A, WAV, OGG, FLAC).');
      return 0;
    }

    const imported: MusicTrack[] = [];
    for (const file of valid) {
      const id = uid('trk');
      const { title, artist } = parseTrackMetadata(file.name);
      const url = URL.createObjectURL(file);
      urlsRef.current.push(url);
      const durationSec = await readAudioDuration(url);
      const addedAt = Date.now();

      const storedRow: StoredAudioTrack = {
        id,
        title,
        artist,
        durationSec,
        mimeType: file.type || 'audio/mpeg',
        sizeBytes: file.size,
        addedAt,
        blob: file,
      };
      await saveStoredTrack(storedRow);

      imported.push({
        id,
        title,
        artist,
        durationSec,
        mimeType: storedRow.mimeType,
        sizeBytes: file.size,
        addedAt,
        url,
      });
    }

    setTracks((prev) => [...prev, ...imported]);
    if (!currentIdRef.current && imported[0]) {
      shouldAutoPlayRef.current = true;
      setCurrentTrackId(imported[0].id);
    }

    setIsImporting(false);
    return imported.length;
  }, []);

  const removeTrack = useCallback(async (id: string) => {
    await deleteStoredTrack(id);
    setTracks((prev) => {
      const target = prev.find((t) => t.id === id);
      if (target) {
        URL.revokeObjectURL(target.url);
      }
      const next = prev.filter((t) => t.id !== id);
      if (currentIdRef.current === id) {
        const wasPlaying = audioRef.current ? !audioRef.current.paused : false;
        shouldAutoPlayRef.current = wasPlaying && next.length > 0;
        setCurrentTrackId(next[0]?.id ?? null);
      }
      return next;
    });
  }, []);

  const clearAllTracks = useCallback(async () => {
    await clearAllStoredTracks();
    tracksRef.current.forEach((t) => URL.revokeObjectURL(t.url));
    urlsRef.current = [];
    setTracks([]);
    setCurrentTrackId(null);
  }, []);

  const clearImportError = useCallback(() => setImportError(null), []);

  return (
    <MusicContext.Provider
      value={{
        tracks,
        currentTrack,
        currentTrackId,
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
        play,
        pause,
        nextTrack,
        prevTrack,
        seekTo,
        setVolume,
        toggleShuffle,
        cycleRepeat,
        removeTrack,
        clearAllTracks,
        clearImportError,
      }}
    >
      {children}
    </MusicContext.Provider>
  );
};

export function useMusic(): MusicContextValue {
  const ctx = useContext(MusicContext);
  if (!ctx) throw new Error('useMusic must be used inside MusicProvider');
  return ctx;
}
