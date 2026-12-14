"use client";

import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { escapeIsFor, inLayerAbove, type Layer, openLayer } from "@/lib/layers";
import { cn } from "@/lib/utils";

// What every popup built on UI SDK shares: the panel's arrival and departure
// in CSS on `data-starting-style` / `data-ending-style`, the rows that follow
// it in, the hook that keeps UI SDK's exit on time, and the bridge to the
// overlays still on Fader UI's own hooks. Values are the motion tokens from
// lib/ease.ts, as CSS variables.

/** A menu's panel. Other popups pass their own content part's selector. */
export const MENU_PANEL = '[data-slot="menu-content"]';

/** How a panel last opened or closed, from UI SDK's change details. */
export type OpenChange = { reason: string; source: string; event?: Event; cancel: () => void };

/** Keyboard users open and close menus far too often to wait on motion, so a key opens and closes at once. */
export const byKeyboard = ({ reason, source, event }: OpenChange) =>
  reason === "escape-key" || source === "keyboard" || event instanceof KeyboardEvent;

const HELD = ["opacity", "translate", "scale", "filter", "clip-path"] as const;

/**
 * A panel that reopens while leaving would take its starting style again and
 * replay the whole entrance, or snap to rest once UI SDK finishes what is left
 * of its transitions. Hold it where it is for a frame, with its transitions
 * off; letting go then starts the entrance's transitions from there.
 */
function holdForAFrame(node: HTMLElement) {
  // Parts inside that carry their own entrance, like a surface that grows
  // from a point, hold with the panel.
  const held = [node, ...node.querySelectorAll<HTMLElement>("[data-popup-part]")];
  for (const each of held) {
    const now = getComputedStyle(each);
    for (const property of HELD) each.style.setProperty(property, now.getPropertyValue(property));
    each.style.setProperty("transition", "none");
  }
  requestAnimationFrame(() => {
    for (const each of held) for (const property of [...HELD, "transition"]) each.style.removeProperty(property);
  });
}

/**
 * UI SDK waits for every animation inside a closing panel, so rows still
 * entering, the highlight's glide or a check mark would hold the menu open.
 * Finish them; the panels' own exits run as styled, and so do the parts
 * marked `data-popup-part`, whose exit is part of the panel's.
 */
function finishInside(node: HTMLElement, panel: string) {
  for (const animation of node.getAnimations?.({ subtree: true }) ?? []) {
    const target = (animation.effect as KeyframeEffect | null)?.target;
    if (target instanceof Element && target.matches(`${panel}, [data-popup-part]`)) continue;
    if (Number.isFinite(Number(animation.effect?.getComputedTiming().endTime))) animation.finish();
  }
}

export interface PanelMotionOptions {
  /** Selector of the popup's content part. Default: a menu's panel */
  panel?: string;
  /** Which changes skip the motion, given the change and whether it opens. Default: any change made with a key */
  instant?: (details: OpenChange, open: boolean) => boolean;
}

/**
 * What a popup keeps for the panel it opens. `ref` goes on the panel,
 * `change` runs in the open change callback: UI SDK reads the panel's
 * animations right after it, so everything here writes the DOM at once
 * instead of waiting for a render. `open` is the popup's resolved open state,
 * for a close the app makes itself without that callback.
 */
export function usePanelMotion(
  open?: boolean,
  { panel: selector = MENU_PANEL, instant: isInstant = byKeyboard }: PanelMotionOptions = {},
) {
  const panel = useRef<HTMLElement | null>(null);
  // True only between a key's open or close and the panel taking it, so it
  // never carries over to a later change that the app or a pointer makes.
  const instant = useRef(false);
  // The frame that takes off the last change's instant mark, if still to come.
  const unmark = useRef(0);

  const ref = useCallback((node: HTMLElement | null) => {
    panel.current = node;
    if (!node) {
      instant.current = false;
      return;
    }
    node.toggleAttribute("data-instant", instant.current);
    if (instant.current) {
      instant.current = false;
      // The entrance is skipped in the first frame; after that the mark would
      // only make a later close by the app instant too.
      requestAnimationFrame(() => requestAnimationFrame(() => node.removeAttribute("data-instant")));
    }
    // Rows enter one after another, in the order they sit in this panel.
    const rows = Array.from(node.querySelectorAll<HTMLElement>("[data-menu-row]")).filter(
      (row) => row.closest(selector) === node,
    );
    node.style.setProperty("--rows", String(rows.length));
    for (const [index, row] of rows.entries()) row.style.setProperty("--row", String(index));
  }, [selector]);

  const change = useCallback((open: boolean, details: OpenChange) => {
    // A submenu closing with its parent leaves the way its parent does.
    if (details.reason === "parent-close") return;
    instant.current = isInstant(details, open);
    // A newer change decides the mark; an older one's removal must not take it off.
    cancelAnimationFrame(unmark.current);
    const node = panel.current;
    if (!node) return;
    const marked = [node, ...node.querySelectorAll<HTMLElement>(selector)];
    for (const each of marked) each.toggleAttribute("data-instant", instant.current);
    // A panel already mounted, like a select's list that stays in the page
    // while closed, never passes through `ref` again, so the mark comes off
    // here, two frames on, as it does there.
    if (instant.current) {
      unmark.current = requestAnimationFrame(() => {
        unmark.current = requestAnimationFrame(() => {
          for (const each of marked) each.removeAttribute("data-instant");
        });
      });
    }
    if (open) {
      // Reopened while leaving: turn back from where it is. `data-reopen`
      // keeps the starting style off, which would replay the whole entrance.
      const leaving = node.hasAttribute("data-ending-style");
      node.toggleAttribute("data-reopen", leaving);
      if (leaving && !instant.current) holdForAFrame(node);
      return;
    }
    node.removeAttribute("data-reopen");
    finishInside(node, selector);
  }, [selector, isInstant]);

  // A close the app makes through the `open` prop never reaches `change`.
  // Finishing twice is harmless, so this runs for every close.
  useLayoutEffect(() => {
    if (open === false && panel.current) finishInside(panel.current, selector);
  }, [open, selector]);

  useEffect(() => () => cancelAnimationFrame(unmark.current), []);

  return { ref, change };
}

export interface LayerBridgeOptions {
  /**
   * Also refuse a close by a press inside an overlay on Fader UI's hooks
   * opened on top of the popup. UI SDK counts that press as outside, so a
   * dialog would close under the bottom sheet it opened. Default: false
   */
  pressAbove?: boolean;
}

/**
 * Drawers, dialogs and popovers on Fader UI's own hooks ask lib/layers.ts who
 * holds focus and Escape. UI SDK does not know that stack, so an open popup
 * joins it: otherwise a drawer under it pulls focus back out of the popup and
 * answers the popup's Escape by closing itself.
 *
 * The other way round, an overlay opened on top of the popup owns Escape, and
 * UI SDK would close the popup under it instead. Call the returned function
 * first in the open change callback: it refuses that close and returns true,
 * and the callback then stops there.
 */
export function useLayerBridge(open: boolean, panel = MENU_PANEL, { pressAbove = false }: LayerBridgeOptions = {}) {
  const layer = useRef<Layer | null>(null);
  useEffect(() => {
    if (!open) return;
    const own: Layer = { contains: (target) => target instanceof Element && target.closest(panel) !== null };
    layer.current = own;
    const close = openLayer(own);
    return () => {
      layer.current = null;
      close();
    };
  }, [open, panel]);

  return useCallback((next: boolean, details: OpenChange) => {
    const own = layer.current;
    if (next || !own) return false;
    const pressed = details.event?.composedPath()[0] ?? details.event?.target;
    const refuse =
      (details.reason === "escape-key" && details.event instanceof KeyboardEvent && !escapeIsFor(own, details.event)) ||
      (pressAbove && details.reason === "outside-press" && pressed instanceof Node && inLayerAbove(own, pressed));
    if (refuse) details.cancel();
    return refuse;
  }, [pressAbove]);
}

/**
 * A popup's arrival and departure: it drops in from its trigger's side and
 * clears from a blur. Values are the motion tokens from lib/ease.ts, as CSS
 * variables. A popup that brings its own surface uses this alone.
 */
export const POPUP_MOTION_CLASS = cn(
  // Rest values written out, not `none`, so a token of 0 never starts a
  // transition from `none` that UI SDK would wait for.
  "origin-(--transform-origin) [translate:0_0] [scale:1] [filter:blur(0)]",
  "[transition-property:opacity,filter,translate,scale]",
  "[transition-duration:var(--popup-fade-ms),var(--popup-fade-ms),var(--popup-spring-duration),var(--popup-spring-duration)]",
  "[transition-timing-function:var(--ease-fader-out),var(--ease-fader-out),var(--popup-spring),var(--popup-spring)]",
  // Arrives from its trigger's side, clearing from a blur. Not when a key
  // opened it, and not when it turns back from leaving.
  "[--menu-from:0_calc(var(--popup-offset)*-1)] data-[side=top]:[--menu-from:0_var(--popup-offset)]",
  "data-[side=right]:[--menu-from:calc(var(--popup-offset)*-1)_0] data-[side=left]:[--menu-from:var(--popup-offset)_0]",
  "[&[data-starting-style]:not([data-instant],[data-reopen])]:opacity-0",
  "[&[data-starting-style]:not([data-instant],[data-reopen])]:[translate:var(--menu-from)]",
  "[&[data-starting-style]:not([data-instant],[data-reopen])]:[scale:var(--popup-scale)]",
  "[&[data-starting-style]:not([data-instant],[data-reopen])]:[filter:blur(var(--popup-blur))]",
  // Leaves in the exit time from wherever it is. The translate ends a hair off
  // rest on purpose: a close during the opening then starts its own
  // exit-length transition instead of waiting out the entrance.
  "data-ending-style:opacity-0 data-ending-style:[translate:0_0.01px] data-ending-style:[scale:var(--popup-scale)]",
  "data-ending-style:[filter:blur(calc(var(--popup-blur)/2))]",
  "data-ending-style:[transition-duration:var(--popup-exit-ms)] data-ending-style:[transition-timing-function:var(--ease-fader-out)]",
  "data-instant:transition-none",
  // Reduced motion: only opacity changes, and the exit is still seen. The
  // durations win over a page rule that zeroes every transition.
  "motion-reduce:[translate:0_0]! motion-reduce:[scale:1]! motion-reduce:[filter:none]!",
  "motion-reduce:[transition-duration:var(--popup-fade-ms)]!",
  "motion-reduce:data-ending-style:[transition-duration:var(--popup-exit-ms)]!",
);

/** A menu's panel, shared by the menu and its submenus: its surface, and the popup motion. */
export const PANEL_CLASS = cn(
  "min-w-48 max-h-(--available-height) overflow-y-auto overscroll-contain rounded-2xl border border-border bg-background p-2 text-foreground shadow-[0_8px_24px_-8px_rgb(0_0_0/0.16)] outline-none",
  POPUP_MOTION_CLASS,
);

/** A row drops in after the one above it while its panel arrives. */
export const ROW_CLASS = cn(
  "[translate:0_0] [filter:blur(0)] [transition-property:opacity,filter,translate]",
  "[transition-duration:var(--popup-fade-ms),var(--popup-fade-ms),var(--popup-spring-duration)]",
  "[transition-timing-function:var(--ease-fader-out),var(--ease-fader-out),var(--popup-spring)]",
  // One step per row, shortened in a long panel so the last row never waits past --stagger-max-ms.
  "[transition-delay:calc(var(--row,0)*min(var(--stagger-ms),var(--stagger-max-ms)/max(var(--rows,1)-1,1)))]",
  "motion-safe:[[data-starting-style]:not([data-instant],[data-reopen])_&]:opacity-0",
  "motion-safe:[[data-starting-style]:not([data-instant],[data-reopen])_&]:[translate:0_calc(var(--popup-offset)/-2)]",
  "motion-safe:[[data-starting-style]:not([data-instant],[data-reopen])_&]:[filter:blur(calc(var(--popup-blur)/2))]",
);
