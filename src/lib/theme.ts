import { EASE_OUT_CSS } from "@/lib/ease";
import { writeStored } from "./storage";

export type Theme = "bone" | "charcoal";

export function currentTheme(): Theme {
  const set = document.documentElement.dataset.theme;
  if (set === "bone" || set === "charcoal") return set;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "charcoal" : "bone";
}

type Transition = { ready: Promise<void> };
type TransitionDocument = Document & { startViewTransition?: (update: () => void) => Transition };

/**
 * Switches the palette. Where the browser supports view transitions, the new
 * palette grows as a circle from `origin`. Otherwise it just switches.
 */
export function setTheme(next: Theme, origin?: { x: number; y: number }) {
  const apply = () => {
    document.documentElement.dataset.theme = next;
    writeStored("afif.theme", next);
  };

  const doc = document as TransitionDocument;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!doc.startViewTransition || reduced) {
    apply();
    return;
  }

  const x = origin?.x ?? window.innerWidth / 2;
  const y = origin?.y ?? window.innerHeight / 2;
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

  try {
    const transition = doc.startViewTransition(apply);
    transition.ready
      .then(() => {
        document.documentElement.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          { duration: 620, easing: EASE_OUT_CSS, pseudoElement: "::view-transition-new(root)" },
        );
      })
      .catch(() => undefined);
  } catch {
    apply();
  }
}
