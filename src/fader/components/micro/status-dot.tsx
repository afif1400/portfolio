"use client";

import { AnimatePresence, motion } from "motion/react";
import type { ComponentProps } from "react";
import { EASE_IN_OUT, EASE_OUT } from "@/lib/ease";
import { useMessages } from "@/lib/i18n";
import { useMotionPresets } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** Default English labels for StatusDot. */
export const statusDotMessages = {
  online: "Online",
  busy: "Busy",
  away: "Away",
  offline: "Offline",
  syncing: "Syncing",
  statusLabel: "Status: {status}",
};

export type StatusDotState = "online" | "busy" | "away" | "offline" | "syncing";
export type StatusDotSize = "sm" | "md";

const DOT_CLASSES: Record<StatusDotState, string> = {
  online: "bg-success",
  busy: "bg-destructive",
  away: "bg-warning",
  offline: "bg-muted-foreground/50",
  syncing: "bg-sky",
};

const HALO_CLASSES: Record<StatusDotState, string> = {
  online: "bg-success/45",
  busy: "bg-destructive/35",
  away: "bg-warning/35",
  offline: "bg-transparent",
  syncing: "bg-sky/45",
};

export type StatusDotProps = Omit<ComponentProps<"span">, "children"> & {
  /** Live presence or connectivity state shown by the pill. */
  status: StatusDotState;
  /** Optional custom visible text overriding the default localized status name. */
  label?: string;
  /** Render the status text alongside the indicator dot. Default: true */
  showLabel?: boolean;
  /** Enable the ambient pulse halo for active states. Default: true */
  pulse?: boolean;
  /** Pill height and text scale. Default: "md" */
  size?: StatusDotSize;
  /** Localized status name overrides. */
  labels?: Partial<typeof statusDotMessages>;
};

/**
 * Animated live-status indicator pill supporting online, busy, away, offline, and syncing
 * states with reduced-motion-safe pulse and crisp label swaps.
 */
export function StatusDot({
  status,
  label,
  showLabel = true,
  pulse = true,
  size = "md",
  labels,
  className,
  "aria-label": ariaLabel,
  ...props
}: StatusDotProps) {
  const t = useMessages("status-dot", statusDotMessages, labels);
  const { reduced, swap } = useMotionPresets();
  const resolvedLabel = label ?? t(status);
  const shouldPulse = pulse && !reduced && (status === "online" || status === "syncing");

  return (
    <span
      {...props}
      role="status"
      aria-label={ariaLabel ?? (showLabel ? undefined : t("statusLabel", { status: resolvedLabel }))}
      data-status={status}
      className={cn(
        "inline-flex shrink-0 items-center gap-2 rounded-full border border-border bg-card font-medium text-foreground shadow-xs",
        size === "sm" ? "h-6 px-2.5 text-xs" : "h-7 px-3 text-xs",
        !showLabel && (size === "sm" ? "size-6 justify-center px-0" : "size-7 justify-center px-0"),
        className,
      )}
    >
      <span className="relative inline-flex size-2.5 shrink-0 items-center justify-center" aria-hidden="true">
        {shouldPulse ? (
          <motion.span
            key={status}
            initial={{ scale: 0.9, opacity: 0.7 }}
            animate={
              status === "syncing"
                ? { scale: [0.9, 1.9, 0.9], opacity: [0.65, 0.15, 0.65] }
                : { scale: [1, 2.2], opacity: [0.65, 0] }
            }
            transition={
              status === "syncing"
                ? { duration: 1.4, repeat: Number.POSITIVE_INFINITY, ease: EASE_IN_OUT }
                : { duration: 1.8, repeat: Number.POSITIVE_INFINITY, ease: EASE_OUT }
            }
            className={cn("absolute inset-0 rounded-full", HALO_CLASSES[status])}
          />
        ) : null}
        <span
          className={cn(
            "relative size-2 rounded-full transition-colors duration-200",
            DOT_CLASSES[status],
          )}
        />
      </span>
      {showLabel ? (
        <span className="relative inline-flex overflow-hidden">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={resolvedLabel}
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
              transition={swap}
              className="whitespace-nowrap"
            >
              {resolvedLabel}
            </motion.span>
          </AnimatePresence>
        </span>
      ) : null}
    </span>
  );
}
