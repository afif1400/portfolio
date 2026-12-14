// Fader UI shared Web Audio host: lazily creates one AudioContext per page,
// maintains a reference-counted lifecycle so it closes cleanly when no sound
// consumers remain mounted, and applies global mute/volume from SoundProvider.

type WebkitWindow = Window & { webkitAudioContext?: typeof AudioContext };

/** Settings registered by a mounted `SoundProvider`. */
export interface SoundSettingsEntry {
  /** Nesting level; deeper providers override outer ones. */
  depth: number;
  /** False mutes every Fader UI sound globally. */
  enabled: boolean;
  /** Master gain multiplier in [0, 1]. */
  volume: number;
}

const activeProviders: SoundSettingsEntry[] = [];
const channelGains = new WeakMap<BaseAudioContext, Map<string, GainNode>>();

let sharedContext: AudioContext | null = null;
let masterBus: GainNode | null = null;
let retainCount = 0;
let globalEnabled = true;
let globalVolume = 1;

function clampGain(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.min(1, Math.max(0, value));
}

function resolveGlobalSettings() {
  let active: SoundSettingsEntry | undefined;
  for (const candidate of activeProviders) {
    if (!active || candidate.depth >= active.depth) {
      active = candidate;
    }
  }
  globalEnabled = active ? active.enabled : true;
  globalVolume = active ? clampGain(active.volume) : 1;
  if (masterBus) {
    masterBus.gain.value = globalEnabled ? globalVolume : 0;
  }
}

/**
 * Registers a `SoundProvider` instance into the module-level sound bus so both
 * `useSound()` hooks and imperative `sound.play()` calls obey global mute/volume.
 */
export function registerSoundSettings(entry: SoundSettingsEntry) {
  activeProviders.push(entry);
  resolveGlobalSettings();
  return {
    update: resolveGlobalSettings,
    release() {
      const idx = activeProviders.indexOf(entry);
      if (idx !== -1) activeProviders.splice(idx, 1);
      resolveGlobalSettings();
    },
  };
}

/**
 * Increments the active audio consumer count. The returned disposer decrements
 * it and closes the shared `AudioContext` once the final consumer unmounts.
 */
export function retainAudioContext(): () => void {
  retainCount += 1;
  let disposed = false;
  return () => {
    if (disposed) return;
    disposed = true;
    retainCount = Math.max(0, retainCount - 1);
    if (retainCount === 0 && sharedContext) {
      const closing = sharedContext;
      sharedContext = null;
      masterBus = null;
      void closing.close().catch(() => undefined);
    }
  };
}

/**
 * Returns the shared `AudioContext`, creating and resuming it lazily on demand.
 * Returns `null` during SSR, when Web Audio is unavailable, or while muted.
 */
export function getAudioContext(): AudioContext | null {
  if (!globalEnabled || globalVolume <= 0) return null;
  if (typeof window === "undefined") return null;

  if (!sharedContext) {
    const AudioCtor = window.AudioContext ?? (window as WebkitWindow).webkitAudioContext;
    if (!AudioCtor) return null;
    sharedContext = new AudioCtor();
  }

  if (sharedContext.state === "suspended") {
    void sharedContext.resume().catch(() => undefined);
  }
  return sharedContext;
}

/** Master output node routed into `ctx.destination` with global volume applied. */
export function audioOutput(ctx: AudioContext): AudioNode {
  if (!masterBus || masterBus.context !== ctx) {
    masterBus = ctx.createGain();
    masterBus.gain.value = globalEnabled ? globalVolume : 0;
    masterBus.connect(ctx.destination);
  }
  return masterBus;
}

/** Per-preset gain node cached per AudioContext and routed into `audioOutput`. */
export function playerGain(ctx: AudioContext, key: string, level: number): GainNode {
  let table = channelGains.get(ctx);
  if (!table) {
    table = new Map<string, GainNode>();
    channelGains.set(ctx, table);
  }
  let node = table.get(key);
  if (!node) {
    node = ctx.createGain();
    node.gain.value = clampGain(level);
    node.connect(audioOutput(ctx));
    table.set(key, node);
  }
  return node;
}
