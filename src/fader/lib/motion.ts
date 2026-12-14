"use client";

import { type TargetAndTransition, type Transition, useReducedMotion } from "motion/react";
import {
  EASE_OUT,
  PRESS_SCALE,
  SPRING_LAYOUT,
  SPRING_PANEL,
  SPRING_PRESS,
  SPRING_SWAP,
} from "@/lib/ease";

/** Spring transition for button and control press feedback, falling back to a quick opacity curve under reduced motion. */
export function pressTransition(reduced: boolean | null): Transition {
  return reduced ? { duration: 0.12, ease: EASE_OUT } : SPRING_PRESS;
}

/** Spring transition for label, icon, and badge swaps inside controls. */
export function swapTransition(reduced: boolean | null): Transition {
  return reduced ? { duration: 0.14, ease: EASE_OUT } : SPRING_SWAP;
}

/** Spring transition for shared-layout indicators (tabs, segmented controls, switch thumbs). */
export function layoutTransition(reduced: boolean | null): Transition {
  return reduced ? { duration: 0.14, ease: EASE_OUT } : SPRING_LAYOUT;
}

/** Spring transition for surface entrances and drawers. */
export function panelTransition(reduced: boolean | null): Transition {
  return reduced ? { duration: 0.16, ease: EASE_OUT } : SPRING_PANEL;
}

/** Tactile tap scale that strips spatial movement when reduced motion is active. */
export function pressTap(reduced: boolean | null): TargetAndTransition | undefined {
  return reduced ? undefined : { scale: PRESS_SCALE };
}

/**
 * Shared Motion language presets bound to the user's reduced-motion preference
 * and automatically scaled by the site Speed fader (`lib/motion-speed.ts`).
 */
export function useMotionPresets() {
  const reduced = Boolean(useReducedMotion());
  return {
    reduced,
    press: pressTransition(reduced),
    swap: swapTransition(reduced),
    layout: layoutTransition(reduced),
    panel: panelTransition(reduced),
    tap: pressTap(reduced),
  };
}
