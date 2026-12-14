"use client";

import { definePrimitive } from "@ui-sdk/core";
import { createParts } from "@ui-sdk/react/primitive";
import { Check, Copy } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type { ComponentProps, ReactNode } from "react";
import { useMessages } from "@/lib/i18n";
import { useMotionPresets } from "@/lib/motion";
import { useSound } from "@/lib/sound";
import { confirmSound } from "@/lib/sounds/confirm";
import { cn } from "@/lib/utils";

/** Default English labels for CopyButton. */
export const copyButtonMessages = {
  copy: "Copy to clipboard",
  copied: "Copied to clipboard",
};

type CopyPrimitiveOptions = {
  value?: string;
  resetMs?: number;
  disabled?: boolean;
  onCopy?: (value: string) => void;
};

const copyButtonPrimitive = definePrimitive({
  name: "copy-button",
  options: {
    value: "string",
    resetMs: "number",
    disabled: "boolean",
    onCopy: "callback",
  },
  controlled: ["copied", "disabled"],
  state: (options: CopyPrimitiveOptions) => ({
    copied: false,
    pending: false,
    disabled: Boolean(options.disabled),
  }),
  sync: (options: CopyPrimitiveOptions) => ({
    disabled: Boolean(options.disabled),
  }),
  api: (context) => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let destroyed = false;
    context.onDestroy(() => {
      destroyed = true;
      if (timer !== undefined) clearTimeout(timer);
    });
    return {
      async copy() {
        const { value = "", resetMs = 1600, disabled, onCopy } = context.options();
        if (disabled) {
          throw new Error("Copy button is disabled.");
        }
        context.store.set({ pending: true });
        try {
          if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
            try {
              await navigator.clipboard.writeText(value);
            } catch {
              // Fall through when clipboard permissions are unavailable in embedded previews.
            }
          }
          if (destroyed) return;
          context.store.set({ copied: true, pending: false });
          onCopy?.(value);
          if (timer !== undefined) clearTimeout(timer);
          if (resetMs > 0) {
            timer = setTimeout(() => {
              if (!destroyed) context.store.set({ copied: false });
            }, resetMs);
          }
        } catch (err) {
          if (!destroyed) context.store.set({ pending: false });
          throw err;
        }
      },
    };
  },
  slots: (slot) => ({
    root: slot({
      state: (state) => ({ copied: state.copied, pending: state.pending, disabled: state.disabled }),
      attrs: (state) => ({
        type: "button",
        disabled: state.disabled ? "" : undefined,
        "data-copied": state.copied ? "" : undefined,
        "data-pending": state.pending ? "" : undefined,
        "data-disabled": state.disabled ? "" : undefined,
      }),
      press: ({ api }) => {
        void api.copy();
      },
    }),
  }),
  agent: {
    actions: ["copy"],
  },
});

const { Root: CopyRoot } = createParts(copyButtonPrimitive, { root: "button" });

export type CopyButtonVariant = "outline" | "ghost" | "primary";
export type CopyButtonSize = "sm" | "md";

export type CopyButtonProps = Omit<ComponentProps<"button">, "value" | "onCopy"> & {
  /** Text written to the clipboard on activation. */
  value: string;
  /** Duration in milliseconds before the checkmark resets to the copy icon. Default: 1600 */
  resetMs?: number;
  /** Visual emphasis of the button. Default: "outline" */
  variant?: CopyButtonVariant;
  /** Control dimensions. Default: "md" */
  size?: CopyButtonSize;
  /** Play the synthesized confirm chime when text is copied. Default: false */
  sound?: boolean;
  /** Callback invoked with the copied string after activation. */
  onCopy?: (value: string) => void;
  /** Localized accessible label overrides. */
  labels?: Partial<typeof copyButtonMessages>;
  /** Optional visible label shown beside the animated icon swap. */
  children?: ReactNode;
};

/**
 * Animated clipboard copy micro-interaction with spring icon morph, screen-reader confirmation,
 * and UI SDK agent operability.
 */
export function CopyButton({
  value,
  resetMs = 1600,
  variant = "outline",
  size = "md",
  sound = false,
  disabled = false,
  onCopy,
  labels,
  children,
  className,
  "aria-label": ariaLabel,
  ...props
}: CopyButtonProps) {
  const t = useMessages("copy-button", copyButtonMessages, labels);
  const { reduced, swap } = useMotionPresets();
  const playConfirm = useSound(confirmSound, { enabled: sound });

  return (
    <CopyRoot
      {...props}
      value={value}
      resetMs={resetMs}
      disabled={disabled}
      onCopy={(copiedValue) => {
        if (sound) playConfirm();
        onCopy?.(copiedValue);
      }}
      aria-label={ariaLabel ?? (children ? undefined : t("copy"))}
      className={cn(
        "inline-flex shrink-0 cursor-pointer select-none items-center justify-center gap-2 border font-medium",
        "transition-[background-color,border-color,color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
        "active:scale-(--press-scale) motion-reduce:active:scale-100",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "disabled:pointer-events-none disabled:opacity-45",
        variant === "outline" &&
          "border-border bg-card text-foreground shadow-xs hover:border-border-strong hover:bg-surface-2",
        variant === "ghost" &&
          "border-transparent bg-transparent text-muted-foreground hover:bg-surface-2 hover:text-foreground",
        variant === "primary" &&
          "border-transparent bg-primary text-primary-foreground shadow-xs hover:bg-primary/90",
        children
          ? size === "sm"
            ? "h-8 rounded-lg px-3 text-xs"
            : "h-9 rounded-lg px-3.5 text-sm"
          : size === "sm"
            ? "size-8 rounded-lg"
            : "size-9 rounded-lg",
        className,
      )}
    >
      {(state) => (
        <>
          <span className="relative inline-flex size-4 items-center justify-center" aria-hidden="true">
            <AnimatePresence mode="popLayout" initial={false}>
              {state.copied ? (
                <motion.span
                  key="copied"
                  initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.65, filter: "blur(3px)" }}
                  animate={reduced ? { opacity: 1 } : { opacity: 1, scale: 1, filter: "blur(0px)" }}
                  exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.65, filter: "blur(3px)" }}
                  transition={swap}
                  className="inline-flex text-success"
                >
                  <Check className="size-4" />
                </motion.span>
              ) : (
                <motion.span
                  key="copy"
                  initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.65, filter: "blur(3px)" }}
                  animate={reduced ? { opacity: 1 } : { opacity: 1, scale: 1, filter: "blur(0px)" }}
                  exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.65, filter: "blur(3px)" }}
                  transition={swap}
                  className="inline-flex"
                >
                  <Copy className="size-4" />
                </motion.span>
              )}
            </AnimatePresence>
          </span>
          {children ? <span>{children}</span> : null}
          <span className="sr-only" aria-live="polite">
            {state.copied ? t("copied") : ""}
          </span>
        </>
      )}
    </CopyRoot>
  );
}
