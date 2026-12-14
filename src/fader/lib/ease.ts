// Shared motion tokens: the "Drift, tuned" motion language. Each token is
// defined once, here. Motion React reads these values as they are; the CSS
// custom properties in globals.css and the theme are derived from them by
// lib/motion-css.ts (springs become a `linear()` easing plus a duration).

export const EASE_OUT = [0.22, 1, 0.36, 1] as const;
/** Accelerating curve for things that fall (a dropped ball, a toppled block). Not for UI entrances. */
export const EASE_IN = [0.5, 0, 0.75, 0] as const;
export const EASE_IN_OUT = [0.45, 0, 0.2, 1] as const;
export const EASE_DRAWER = [0.25, 0.8, 0.25, 1] as const;

/** CSS string form of EASE_OUT for inline style transitions. */
export const EASE_OUT_CSS = `cubic-bezier(${EASE_OUT.join(", ")})`;

/** Press feedback on buttons and other tappable surfaces. */
export const SPRING_PRESS = {
  type: "spring",
  stiffness: 400,
  damping: 26,
  mass: 0.6,
} as const;

/** Content swaps - label/icon slots trading places inside a control. */
export const SPRING_SWAP = {
  type: "spring",
  stiffness: 300,
  damping: 25,
  mass: 0.7,
} as const;

/** Overlay panel entrances - modals and sheets summoned by pointer. */
export const SPRING_PANEL = {
  type: "spring",
  stiffness: 260,
  damping: 25,
  mass: 0.8,
} as const;

/** Shared-layout glides - pills, indicators and panels morphing between positions. */
export const SPRING_LAYOUT = {
  type: "spring",
  stiffness: 280,
  damping: 25,
  mass: 0.8,
} as const;

/** Cursor-follow physics for decorative mouse tracking (magnetic, tilt, dock). */
export const SPRING_MOUSE = {
  stiffness: 180,
  damping: 15,
  mass: 0.4,
} as const;

/** Dragged handles and fills (sliders) - critically damped `useSpring` config,
 * so the value follows the pointer butterily and never rebounds off an end. */
export const SPRING_GLIDE = {
  stiffness: 400,
  damping: 31,
  mass: 0.6,
} as const;

/** Shared-surface morphs: a trigger growing into its panel and back on one
 * weighted spring, so opening and closing travel the same path. */
export const SPRING_MORPH = {
  type: "spring",
  visualDuration: 0.3,
  bounce: 0.15,
} as const;

// Popups (menu, popover, select, toast): they drop POPUP_OFFSET px and clear
// from a POPUP_BLUR px blur on the way in.

/** Popup entrance travel and scale. */
export const POPUP_SPRING = { type: "spring", visualDuration: 0.3, bounce: 0.15 } as const;
/** Popup opacity and blur on the way in, on EASE_OUT. */
export const POPUP_FADE_MS = 260;
/** Popup exit. Exits never wait on anything still entering. */
export const POPUP_EXIT_MS = 140;
/** How far a popup travels from its trigger as it arrives, px. */
export const POPUP_OFFSET = 8;
/** A popup's scale at the start of its entrance. 1 is no growth. */
export const POPUP_SCALE = 1;
/** Blur a popup clears as it arrives, px. Exits use half. */
export const POPUP_BLUR = 6;
/** Delay between items as a menu enters, ms. Finished the moment the menu starts to close. */
export const STAGGER_MS = 30;
/** The longest the last item waits, ms. A long menu shortens the step so it does not arrive later than a short one. */
export const STAGGER_MAX_MS = 150;

/** How far a dialog rises as it arrives, px. It enters on POPUP_SPRING. */
export const DIALOG_OFFSET = 16;
/** Dialog backdrop fade in. */
export const BACKDROP_MS = 250;
/** Dialog backdrop fade out. */
export const BACKDROP_EXIT_MS = 160;

/** Tooltip entrance, and its glide between neighbouring triggers. */
export const TOOLTIP_SPRING = { type: "spring", visualDuration: 0.3, bounce: 0.15 } as const;
export const TOOLTIP_EXIT_MS = 120;
/** How far a tooltip travels from its trigger as it arrives, px. */
export const TOOLTIP_OFFSET = 4;
/** Blur a tooltip clears as it arrives, px. */
export const TOOLTIP_BLUR = 3;
/** Moving between neighbouring triggers: one tooltip glides on TOOLTIP_SPRING. */
export const TOOLTIP_HANDOFF = "glide" as const;

/** Accordion panel opening. */
export const ACCORDION_SPRING = { type: "spring", visualDuration: 0.35, bounce: 0.1 } as const;
export const ACCORDION_EXIT_MS = 180;
/** How far panel content rises as it opens, px. */
export const ACCORDION_RISE = 6;

/** Scale of a pressed control. */
export const PRESS_SCALE = 0.96;
/** Switch thumb stretch along its travel while it moves, as extra scaleX. */
export const SWITCH_STRETCH = 0.25;
/** Switch thumb squash across its travel while it moves, as less scaleY. 0 is off. */
export const SWITCH_SQUASH = 0;
