import { createSound, playNoiseBurst, playTone } from "@/lib/sounds/engine";

/** Fine mechanical detent tick for tabs, sliders, and stepped controls. */
export const tickSound = createSound("fader-tick", 0.38, (synth) => {
  playNoiseBurst(synth, {
    frequency: 3800,
    filterType: "bandpass",
    q: 3.4,
    decay: 0.008,
    gain: 0.42,
  });
  playTone(synth, {
    type: "sine",
    frequency: 1180,
    endFrequency: 720,
    attack: 0.001,
    decay: 0.016,
    gain: 0.22,
  });
});
