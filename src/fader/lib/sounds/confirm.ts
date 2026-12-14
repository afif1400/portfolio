import { createSound, playTone } from "@/lib/sounds/engine";

/** Warm two-note ascending confirmation chime for completed actions. */
export const confirmSound = createSound("fader-confirm", 0.36, (synth) => {
  playTone(synth, {
    type: "sine",
    frequency: 784,
    attack: 0.004,
    decay: 0.095,
    gain: 0.42,
  });
  playTone(synth, {
    type: "triangle",
    frequency: 1046.5,
    delay: 0.048,
    attack: 0.004,
    decay: 0.14,
    gain: 0.38,
    lowpass: 3200,
  });
});
