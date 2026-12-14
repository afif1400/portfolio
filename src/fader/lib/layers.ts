/**
 * Every open overlay on the page, innermost last: focus traps, dismissable
 * menus and UI SDK popups all register here. Overlays have no shared z-order to
 * consult, and a menu inside a drawer portals out of it, so this stack is how
 * they agree on who answers Escape and where focus may go.
 */

export interface Layer {
  /** Whether `target` belongs to this layer for outside presses and focus. */
  contains: (target: Node) => boolean;
  /** True for focus traps, which pull stray focus back. */
  traps?: boolean;
  /** False for a layer that ignores Escape, so the key reaches the one below. */
  escape?: boolean;
  /** The overlay's own element, kept usable when it opens over a modal that makes the page inert. */
  element?: HTMLElement | null;
}

/** Keeps `element` usable above an open modal; call the returned function to stop. */
export type LayerKeeper = (element: HTMLElement) => () => void;

const stack: Layer[] = [];
// The innermost layer when each Escape began, read before any handler runs,
// so a layer that closes itself mid-event can't hand the key to the one below.
const escapeOwners = new WeakMap<Event, Layer | undefined>();
// Escapes that a layer under the owner claimed by mistake; see `escapeIsFor`.
const released = new WeakSet<Event>();
let listening = false;
// Modals built on UI SDK make the rest of the page inert, and UI SDK does not
// know this stack. While one is open it registers a keeper here (see
// lib/ui-sdk-dialog.ts), and a layer opened then is kept usable above it.
// With none open, opening a layer does nothing more than before.
const keepers: LayerKeeper[] = [];

function innermostEscapeLayer() {
  for (let index = stack.length - 1; index >= 0; index--) {
    if (stack[index].escape !== false) return stack[index];
  }
  return undefined;
}

function recordEscapeOwner(event: KeyboardEvent) {
  if (event.key === "Escape") escapeOwners.set(event, innermostEscapeLayer());
}

/** Registers an open layer. Call the returned function when it closes. */
export function openLayer(layer: Layer) {
  if (!listening) {
    document.addEventListener("keydown", recordEscapeOwner, true);
    listening = true;
  }
  stack.push(layer);
  const keeper = keepers.at(-1);
  const release = keeper && layer.element ? keeper(layer.element) : undefined;
  return () => {
    release?.();
    const index = stack.indexOf(layer);
    if (index !== -1) stack.splice(index, 1);
  };
}

/**
 * For a modal whose inert page lives outside this stack: while it is open,
 * layers that open keep their `element` usable through `keep`. Call the
 * returned function when the modal closes.
 */
export function keepLayersAbove(keep: LayerKeeper) {
  keepers.push(keep);
  return () => {
    const index = keepers.indexOf(keep);
    if (index !== -1) keepers.splice(index, 1);
  };
}

/** Whether this Escape is `layer`'s to answer: it was innermost when the key went down. */
export function ownsEscape(layer: Layer, event: KeyboardEvent) {
  if (event.defaultPrevented && !released.has(event)) return false;
  return escapeOwner(event) === layer;
}

function escapeOwner(event: KeyboardEvent) {
  return escapeOwners.has(event) ? escapeOwners.get(event) : innermostEscapeLayer();
}

/**
 * For a layer whose Escape handling lives outside this stack: UI SDK claims
 * the key (`preventDefault`) before it asks its popup to close. True when
 * `layer` was innermost when the key went down. When it was not, the claim is
 * dropped, so the layer that does own the key still answers it; the caller
 * must then leave its popup open.
 */
export function escapeIsFor(layer: Layer, event: KeyboardEvent) {
  if (escapeOwner(event) === layer) return true;
  released.add(event);
  return false;
}

/** Whether `target` sits in a layer opened on top of `layer`. */
export function inLayerAbove(layer: Layer, target: Node) {
  const index = stack.indexOf(layer);
  return stack.slice(index + 1).some((above) => above.contains(target));
}

/** Whether a focus trap is open on top of `layer`; stray focus is that one's to pull back. */
export function trapAbove(layer: Layer) {
  const index = stack.indexOf(layer);
  return stack.slice(index + 1).some((above) => above.traps);
}

/**
 * Whether `target` belongs to any open layer other than `layer`. Pass
 * `traps: false` to count only dismissable overlays, not the traps under them.
 */
export function inOtherLayer(layer: Layer, target: Node, { traps = true } = {}) {
  return stack.some(
    (other) => other !== layer && (traps || !other.traps) && other.contains(target),
  );
}
