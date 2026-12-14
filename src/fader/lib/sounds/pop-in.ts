import { createSound, playNoiseBurst, playTone } from "@/lib/sounds/engine";

/** Elastic upward bubble pop for emerging popovers, menus, and floating cards. */
export const popInSound = createSound("fader-pop-in", 0.38, (synth) => {
  playTone(synth, {
    type: "sine",
    frequency: 260,
    endFrequency: 620,
    attack: 0.002,
    decay: 0.048,
    gain: 0.42,
  });
  playNoiseBurst(synth, {
    frequency: 2200,
    filterType: "bandpass",
    q: 2.4,
    delay: 0.01,
    decay: 0.012,
    gain: 0.22,
  });
});
