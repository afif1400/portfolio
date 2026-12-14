import { createSound, playNoiseBurst, playTone } from "@/lib/sounds/engine";

/** Bright upward mechanical throw for switching a setting or mode on. */
export const toggleOnSound = createSound("fader-toggle-on", 0.4, (synth) => {
  playNoiseBurst(synth, {
    frequency: 3000,
    filterType: "bandpass",
    q: 2.2,
    decay: 0.01,
    gain: 0.34,
  });
  playTone(synth, {
    type: "sine",
    frequency: 340,
    endFrequency: 680,
    attack: 0.002,
    decay: 0.038,
    gain: 0.42,
  });
  playTone(synth, {
    type: "sine",
    frequency: 1020,
    delay: 0.012,
    attack: 0.002,
    decay: 0.032,
    gain: 0.16,
  });
});
