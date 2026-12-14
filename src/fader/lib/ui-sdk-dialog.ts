"use client";

import { bindPersistentLayer } from "@ui-sdk/core";
import { useEffect, useSyncExternalStore } from "react";
import { keepLayersAbove } from "@/lib/layers";
import { cn } from "@/lib/utils";

// What every dialog built on UI SDK shares beside lib/ui-sdk-popup.ts: the
// backdrop's fade and the surface's arrival and departure, in CSS on UI SDK's
// `data-starting-style` / `data-ending-style`. Values are the motion tokens
// from lib/ease.ts, as CSS variables.
//
// The dialogs render their content `inline`, not in the browser's top layer,
// at the page's own z-index: overlays still on Fader UI's own hooks (a tooltip, a
// drawer, a bottom sheet) portal to the body and would otherwise paint under
// the dialog.

/** UI SDK's dialog content, for the panel motion and the layer bridge. */
export const DIALOG_CONTENT = '[data-slot="dialog-content"]';

/**
 * The dim behind a dialog: it fades in and out on the backdrop tokens. It sits
 * just before the content, so it can read the content's marks: a key opens
 * and closes both at once.
 */
export const BACKDROP_CLASS = cn(
  "[transition-property:opacity] [transition-duration:var(--backdrop-ms)] [transition-timing-function:var(--ease-fader-out)]",
  "data-starting-style:opacity-0 data-ending-style:opacity-0 data-ending-style:[transition-duration:var(--backdrop-exit-ms)]",
  "[&:has(~[data-instant])]:transition-none",
  // The durations win over a page rule that zeroes every transition under
  // reduced motion; a fade is all the backdrop does.
  "motion-reduce:[transition-duration:var(--backdrop-ms)]! motion-reduce:data-ending-style:[transition-duration:var(--backdrop-exit-ms)]!",
);

/**
 * A dialog's surface, inside UI SDK's content: it rises DIALOG_OFFSET px on
 * the popup spring and clears from a blur, and leaves in the popup exit time
 * from wherever it is. Mark it `data-popup-part`, so a reopen holds it and a
 * close does not finish it early.
 */
export const DIALOG_PART_CLASS = cn(
  // Rest values written out, not `none`, so a token of 0 never starts a
  // transition from `none` that UI SDK would wait for.
  "[translate:0_0] [filter:blur(0)]",
  "[transition-property:opacity,filter,translate]",
  "[transition-duration:var(--popup-fade-ms),var(--popup-fade-ms),var(--popup-spring-duration)]",
  "[transition-timing-function:var(--ease-fader-out),var(--ease-fader-out),var(--popup-spring)]",
  "[[data-starting-style]:not([data-instant],[data-reopen])_&]:opacity-0",
  "[[data-starting-style]:not([data-instant],[data-reopen])_&]:[translate:0_var(--dialog-offset)]",
  "[[data-starting-style]:not([data-instant],[data-reopen])_&]:[filter:blur(var(--popup-blur))]",
  // The translate ends a hair off rest on purpose: a close during the opening
  // then starts its own exit-length transition instead of waiting out the entrance.
  "[[data-ending-style]_&]:opacity-0 [[data-ending-style]_&]:[translate:0_0.01px]",
  "[[data-ending-style]_&]:[filter:blur(calc(var(--popup-blur)/2))]",
  "[[data-ending-style]_&]:[transition-duration:var(--popup-exit-ms)] [[data-ending-style]_&]:[transition-timing-function:var(--ease-fader-out)]",
  "[[data-instant]_&]:transition-none",
  // Reduced motion: only opacity changes, and the exit is still seen.
  "motion-reduce:[translate:0_0]! motion-reduce:[filter:none]!",
  "motion-reduce:[transition-duration:var(--popup-fade-ms)]!",
  "motion-reduce:[[data-ending-style]_&]:[transition-duration:var(--popup-exit-ms)]!",
);

const subscribe = () => () => {};

/** The page's body in the browser, null on the server: a dialog that renders on the body renders nothing there. */
export function useBody() {
  return useSyncExternalStore(subscribe, () => document.body, () => null);
}

/**
 * While the dialog is open, an overlay on Fader UI's own hooks that opens (a
 * drawer or bottom sheet already in the page) is bound as a UI SDK persistent
 * layer: it leaves the inert page, takes focus, and a press in it does not
 * close the dialog. It is bound as it opens, before it moves focus in.
 */
export function useKeepLayersAbove(open: boolean) {
  useEffect(() => {
    if (!open) return;
    return keepLayersAbove(bindPersistentLayer);
  }, [open]);
}
