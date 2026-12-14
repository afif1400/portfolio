import { createSound, playNoiseBurst, playTone } from "@/lib/sounds/engine";

/** Crisp tactile click for primary buttons and toolbar triggers. */
export const clickSound = createSound("fader-click", 0.45, (synth) => {
  playNoiseBurst(synth, {
    frequency: 2400,
    filterType: "bandpass",
    q: 2.2,
    decay: 0.014,
    gain: 0.55,
  });
  playTone(synth, {
    type: "sine",
    frequency: 340,
    endFrequency: 145,
    attack: 0.001,
    decay: 0.028,
    gain: 0.45,
  });
});
