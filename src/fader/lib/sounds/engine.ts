import { getAudioContext, playerGain } from "@/lib/audio-context";
import type { PlayOptions, Sound } from "@/lib/sound";

export type { PlayOptions, Sound };

export interface ToneSpec {
  /** Oscillator waveform shape. */
  type: OscillatorType;
  /** Starting frequency in Hz (scaled by call pitch). */
  frequency: number;
  /** Optional target frequency in Hz for a pitch glide. */
  endFrequency?: number;
  /** Delay from `ctx.currentTime` in seconds. Default: 0. */
  delay?: number;
  /** Attack time in seconds. Default: 0.002. */
  attack?: number;
  /** Decay duration in seconds. */
  decay: number;
  /** Peak linear gain before per-call volume scaling. */
  gain: number;
  /** Optional low-pass cutoff frequency in Hz to soften harmonics. */
  lowpass?: number;
}

export interface NoiseBurstSpec {
  /** Center or cutoff frequency in Hz (scaled by call pitch). */
  frequency: number;
  /** Filter response shape. Default: "bandpass". */
  filterType?: BiquadFilterType;
  /** Filter Q factor. Default: 2. */
  q?: number;
  /** Delay from `ctx.currentTime` in seconds. Default: 0. */
  delay?: number;
  /** Decay duration in seconds. */
  decay: number;
  /** Peak linear gain before per-call volume scaling. */
  gain: number;
}

export interface SynthContext {
  ctx: AudioContext;
  output: AudioNode;
  now: number;
  volume: number;
  pitch: number;
}

const NOISE_FLOOR = 0.0001;
const noiseCache = new WeakMap<BaseAudioContext, AudioBuffer>();

function clamp(value: number | undefined, min: number, max: number, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  const cached = noiseCache.get(ctx);
  if (cached) return cached;
  const sampleRate = ctx.sampleRate || 44100;
  const length = Math.max(1, Math.floor(sampleRate * 0.15));
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  // Deterministic PRNG so synthesized transients stay consistent across runs.
  let seed = 0x5f3759df;
  for (let i = 0; i < length; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    data[i] = (seed / 0xffffffff) * 2 - 1;
  }
  noiseCache.set(ctx, buffer);
  return buffer;
}

/** Plays a shaped oscillator tone routed to `synth.output`. */
export function playTone(synth: SynthContext, spec: ToneSpec): void {
  const { ctx, output, now, volume, pitch } = synth;
  const start = now + (spec.delay ?? 0);
  const attack = Math.max(0.001, spec.attack ?? 0.002);
  const end = start + attack + spec.decay;
  const peak = Math.max(NOISE_FLOOR, spec.gain * volume);

  const osc = ctx.createOscillator();
  osc.type = spec.type;
  const startFreq = Math.max(20, spec.frequency * pitch);
  osc.frequency.setValueAtTime(startFreq, start);
  if (spec.endFrequency !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, spec.endFrequency * pitch), end);
  }

  const env = ctx.createGain();
  env.gain.setValueAtTime(NOISE_FLOOR, start);
  env.gain.linearRampToValueAtTime(peak, start + attack);
  env.gain.exponentialRampToValueAtTime(NOISE_FLOOR, end);

  if (spec.lowpass !== undefined) {
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(Math.max(80, spec.lowpass * pitch), start);
    osc.connect(filter);
    filter.connect(env);
  } else {
    osc.connect(env);
  }

  env.connect(output);
  osc.start(start);
  osc.stop(end + 0.005);
}

/** Plays a short filtered noise transient routed to `synth.output`. */
export function playNoiseBurst(synth: SynthContext, spec: NoiseBurstSpec): void {
  const { ctx, output, now, volume, pitch } = synth;
  const start = now + (spec.delay ?? 0);
  const end = start + spec.decay;
  const peak = Math.max(NOISE_FLOOR, spec.gain * volume);

  const source = ctx.createBufferSource();
  source.buffer = getNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  filter.type = spec.filterType ?? "bandpass";
  filter.frequency.setValueAtTime(Math.max(100, spec.frequency * pitch), start);
  filter.Q.setValueAtTime(spec.q ?? 2, start);

  const env = ctx.createGain();
  env.gain.setValueAtTime(peak, start);
  env.gain.exponentialRampToValueAtTime(NOISE_FLOOR, end);

  source.connect(filter);
  filter.connect(env);
  env.connect(output);

  source.start(start);
  source.stop(end + 0.005);
}

/**
 * Builds a zero-dependency Web Audio sound preset routed through the shared
 * AudioContext and `SoundProvider` master gain. Safe to call during SSR or in
 * environments without Web Audio.
 */
export function createSound(
  key: string,
  baseLevel: number,
  synthesize: (synth: SynthContext) => void,
): Sound {
  return {
    play(options?: PlayOptions) {
      const volume = clamp(options?.volume, 0, 1, 1);
      if (volume <= 0) return;
      const ctx = getAudioContext();
      if (!ctx) return;
      const pitch = clamp(options?.pitch, 0.25, 4, 1);
      const output = playerGain(ctx, key, baseLevel);
      synthesize({ ctx, output, now: ctx.currentTime, volume, pitch });
    },
  };
}
