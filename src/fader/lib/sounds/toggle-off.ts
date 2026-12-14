import { createSound, playNoiseBurst, playTone } from "@/lib/sounds/engine";

/** Relaxed downward mechanical return paired with toggle-on for turning settings off. */
export const toggleOffSound = createSound("fader-toggle-off", 0.38, (synth) => {
  playNoiseBurst(synth, {
    frequency: 1900,
    filterType: "bandpass",
    q: 2,
    decay: 0.01,
    gain: 0.3,
  });
  playTone(synth, {
    type: "sine",
    frequency: 540,
    endFrequency: 260,
    attack: 0.002,
    decay: 0.04,
    gain: 0.42,
    lowpass: 1800,
  });
});
