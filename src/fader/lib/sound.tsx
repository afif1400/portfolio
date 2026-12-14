"use client";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from "react";
import {
  registerSoundSettings,
  retainAudioContext,
  type SoundSettingsEntry,
} from "@/lib/audio-context";

/** Per-trigger playback overrides. */
export interface PlayOptions {
  /** Loudness multiplier in [0, 1], combined with SoundProvider volume. */
  volume?: number;
  /** Pitch multiplier; 1 plays at the preset's native pitch. */
  pitch?: number;
}

/** Minimal contract implemented by every synthesized Fader UI sound preset. */
export interface Sound {
  /** Synthesize and play the preset once if audio is enabled. */
  play(options?: PlayOptions): void;
}

/** Active sound configuration exposed by `SoundProvider`. */
export interface SoundSettings {
  /** When false, all Fader UI sounds under the provider are muted. */
  enabled: boolean;
  /** Master loudness multiplier in [0, 1]. */
  volume: number;
}

/** Options accepted by `useSound()`. */
export interface UseSoundOptions {
  /** Opt-in flag; when false, the returned callback no-ops. Default: true */
  enabled?: boolean;
  /** Preset-level loudness multiplier in [0, 1]. Default: 1 */
  volume?: number;
}

type SoundContextValue = SoundSettings & { depth: number };

const SoundContext = createContext<SoundContextValue>({
  enabled: true,
  volume: 1,
  depth: 0,
});

/**
 * Provides global mute and master volume for Fader UI's Web Audio presets.
 * Nested providers override outer ones, and imperative `sound.play()` calls
 * automatically follow the deepest mounted provider.
 */
export function SoundProvider({
  enabled = true,
  volume = 1,
  children,
}: Partial<SoundSettings> & { children: ReactNode }) {
  const parent = useContext(SoundContext);
  const depth = parent.depth + 1;
  const clampedVolume = Math.min(1, Math.max(0, volume));

  const contextValue = useMemo<SoundContextValue>(
    () => ({ enabled, volume: clampedVolume, depth }),
    [enabled, clampedVolume, depth],
  );

  const entryRef = useRef<SoundSettingsEntry>({ depth, enabled, volume: clampedVolume });
  const handleRef = useRef<ReturnType<typeof registerSoundSettings> | null>(null);

  useEffect(() => {
    const handle = registerSoundSettings(entryRef.current);
    handleRef.current = handle;
    return () => {
      handle.release();
      handleRef.current = null;
    };
  }, []);

  useEffect(() => {
    entryRef.current.depth = depth;
    entryRef.current.enabled = enabled;
    entryRef.current.volume = clampedVolume;
    handleRef.current?.update();
  }, [depth, enabled, clampedVolume]);

  return <SoundContext.Provider value={contextValue}>{children}</SoundContext.Provider>;
}

/** Reads the nearest `SoundProvider` settings. */
export function useSoundSettings(): SoundSettings {
  const { enabled, volume } = useContext(SoundContext);
  return { enabled, volume };
}

/**
 * Returns a stable `play(options?)` trigger for a synthesized Fader UI sound.
 * Retains the shared `AudioContext` only while playback is enabled and audible.
 */
export function useSound(sound: Sound, options: UseSoundOptions = {}) {
  const { enabled = true, volume = 1 } = options;
  const settings = useContext(SoundContext);
  const clampedVolume = Math.min(1, Math.max(0, volume));
  const audible = enabled && settings.enabled && settings.volume > 0 && clampedVolume > 0;

  const stateRef = useRef({ audible, volume: clampedVolume, sound });
  stateRef.current = { audible, volume: clampedVolume, sound };

  useEffect(() => {
    if (!audible) return;
    return retainAudioContext();
  }, [audible]);

  return useCallback((callOptions?: PlayOptions) => {
    const current = stateRef.current;
    if (!current.audible) return;
    const callVolume = callOptions?.volume ?? 1;
    current.sound.play({
      ...callOptions,
      volume: callVolume * current.volume,
    });
  }, []);
}
