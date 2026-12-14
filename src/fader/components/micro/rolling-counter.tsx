"use client";

import { motion } from "motion/react";
import type { ComponentProps } from "react";
import { formatNumber, useLocale, useMessages } from "@/lib/i18n";
import { useMotionPresets } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** Default English labels for RollingCounter. */
export const rollingCounterMessages = {
  valueLabel: "{value}",
};

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

export type RollingCounterSize = "sm" | "md" | "lg";

const SIZE_CLASSES: Record<RollingCounterSize, string> = {
  sm: "text-sm",
  md: "text-xl",
  lg: "text-3xl",
};

export type RollingCounterProps = Omit<ComponentProps<"span">, "children"> & {
  /** Numeric value rendered across rolling odometer digit columns. */
  value: number;
  /** Optional prefix text placed before the formatted value. */
  prefix?: string;
  /** Optional suffix text placed after the formatted value. */
  suffix?: string;
  /** Custom formatter turning the numeric value into a display string. */
  format?: (value: number) => string;
  /** Typography scale preset. Default: "md" */
  size?: RollingCounterSize;
  /** Localized accessible label overrides. */
  labels?: Partial<typeof rollingCounterMessages>;
};

/**
 * Spring-driven odometer digit ticker with per-column vertical transform rolls
 * and a clean reduced-motion fallback.
 */
export function RollingCounter({
  value,
  prefix,
  suffix,
  format,
  size = "md",
  labels,
  className,
  "aria-label": ariaLabel,
  ...props
}: RollingCounterProps) {
  const { locale } = useLocale();
  const t = useMessages("rolling-counter", rollingCounterMessages, labels);
  const { reduced, swap } = useMotionPresets();
  const formatted = format ? format(value) : formatNumber(value, locale);
  const fullText = `${prefix ?? ""}${formatted}${suffix ?? ""}`;
  const chars = Array.from(formatted);

  return (
    <span
      {...props}
      className={cn(
        "inline-flex items-center font-semibold leading-[1.2em] tracking-tight text-foreground tabular-nums",
        SIZE_CLASSES[size],
        className,
      )}
    >
      <span className="sr-only">{ariaLabel ?? t("valueLabel", { value: fullText })}</span>
      <span aria-hidden="true" className="inline-flex items-center leading-[1.2em]">
        {prefix ? <span className="mr-0.5 text-muted-foreground">{prefix}</span> : null}
        {reduced ? (
          <span>{formatted}</span>
        ) : (
          chars.map((char, index) => {
            const placeKey = `${chars.length - index}`;
            if (char >= "0" && char <= "9") {
              const digit = Number(char);
              return (
                <span
                  key={`d-${placeKey}`}
                  className="relative inline-flex h-[1.2em] w-[0.65em] items-start justify-center overflow-hidden leading-[1.2em]"
                >
                  <motion.span
                    initial={false}
                    animate={{ y: `-${digit * 10}%` }}
                    transition={swap}
                    className="flex h-max flex-col items-center will-change-transform"
                  >
                    {DIGITS.map((d) => (
                      <span
                        key={d}
                        className="inline-flex h-[1.2em] shrink-0 items-center justify-center leading-[1.2em]"
                      >
                        {d}
                      </span>
                    ))}
                  </motion.span>
                </span>
              );
            }
            return (
              <span key={`c-${placeKey}-${char}`} className="inline-flex h-[1.2em] items-center leading-[1.2em]">
                {char}
              </span>
            );
          })
        )}
        {suffix ? <span className="ml-0.5 text-muted-foreground">{suffix}</span> : null}
      </span>
    </span>
  );
}
