"use client";

import { motion, useMotionTemplate, useMotionValue } from "motion/react";
import { type ComponentProps, type PointerEvent, type ReactNode, useState } from "react";
import { EASE_OUT } from "@/lib/ease";
import { useHoverCapable } from "@/lib/hooks/use-hover-capable";
import { useMotionPresets } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type SpotlightCardTone = "accent" | "sky" | "neutral";

const TONE_COLOR: Record<SpotlightCardTone, string> = {
  accent: "var(--fader-accent)",
  sky: "var(--sky)",
  neutral: "var(--foreground)",
};

export type SpotlightCardProps = ComponentProps<"div"> & {
  /** Radius of the radial surface glow in pixels. Default: 260 */
  radius?: number;
  /** Peak spotlight opacity between 0 and 1. Default: 0.14 */
  intensity?: number;
  /** Registered theme token used to tint the highlight. Default: "accent" */
  tone?: SpotlightCardTone;
  /** Card content rendered above the pointer-tracked highlight layer. */
  children?: ReactNode;
};

/**
 * Subtle pointer-tracked surface highlight card guarded by hover-capability detection
 * and reduced-motion preferences.
 */
export function SpotlightCard({
  radius = 260,
  intensity = 0.14,
  tone = "accent",
  children,
  className,
  onPointerMove,
  onPointerEnter,
  onPointerLeave,
  ...props
}: SpotlightCardProps) {
  const hoverCapable = useHoverCapable();
  const { reduced } = useMotionPresets();
  const active = hoverCapable && !reduced;
  const [hovered, setHovered] = useState(false);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const clampedIntensity = Math.max(0, Math.min(1, intensity));
  const background = useMotionTemplate`radial-gradient(${radius}px circle at ${mouseX}px ${mouseY}px, ${TONE_COLOR[tone]}, transparent 75%)`;

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (active) {
      const rect = event.currentTarget.getBoundingClientRect();
      mouseX.set(event.clientX - rect.left);
      mouseY.set(event.clientY - rect.top);
    }
    onPointerMove?.(event);
  };

  const handlePointerEnter = (event: PointerEvent<HTMLDivElement>) => {
    if (active) setHovered(true);
    onPointerEnter?.(event);
  };

  const handlePointerLeave = (event: PointerEvent<HTMLDivElement>) => {
    setHovered(false);
    onPointerLeave?.(event);
  };

  return (
    <div
      {...props}
      onPointerMove={handlePointerMove}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      className={cn(
        "relative overflow-hidden rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-xs",
        "transition-[border-color] duration-200",
        active && "hover:border-border-strong",
        className,
      )}
    >
      {active ? (
        <motion.div
          aria-hidden="true"
          initial={false}
          animate={{ opacity: hovered ? clampedIntensity : 0 }}
          transition={{ duration: 0.22, ease: EASE_OUT }}
          style={{ background }}
          className="pointer-events-none absolute inset-0"
        />
      ) : null}
      <div className="relative z-10">{children}</div>
    </div>
  );
}
