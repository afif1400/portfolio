import { createSound, playTone } from "@/lib/sounds/engine";

/** Luminous three-note major triad arpeggio for milestones and completed flows. */
export const successChimeSound = createSound("fader-success-chime", 0.34, (synth) => {
  playTone(synth, {
    type: "sine",
    frequency: 523.25,
    attack: 0.004,
    decay: 0.095,
    gain: 0.34,
  });
  playTone(synth, {
    type: "sine",
    frequency: 659.25,
    delay: 0.055,
    attack: 0.004,
    decay: 0.11,
    gain: 0.34,
  });
  playTone(synth, {
    type: "triangle",
    frequency: 783.99,
    delay: 0.11,
    attack: 0.005,
    decay: 0.16,
    gain: 0.34,
    lowpass: 2800,
  });
  playTone(synth, {
    type: "sine",
    frequency: 1046.5,
    delay: 0.115,
    attack: 0.006,
    decay: 0.18,
    gain: 0.18,
  });
});
