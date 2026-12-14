import { motion, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import type { PointerEvent, ReactNode } from "react";
import { SPRING_MOUSE } from "@/lib/ease";
import { useHoverCapable } from "@/lib/hooks/use-hover-capable";

/** Pulls a link's arrow a few pixels toward the cursor, on the spring Fader UI's MagneticButton uses. That component is a button, so links get this wrapper. */
export function Magnetic({
  children,
  strength = 6,
  className = "",
}: {
  children: ReactNode;
  strength?: number;
  className?: string;
}) {
  const hover = useHoverCapable();
  const reduced = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, SPRING_MOUSE);
  const springY = useSpring(y, SPRING_MOUSE);
  const active = hover && !reduced;

  function onMove(event: PointerEvent<HTMLSpanElement>) {
    if (!active) return;
    const rect = event.currentTarget.getBoundingClientRect();
    x.set(((event.clientX - (rect.left + rect.width / 2)) / (rect.width / 2)) * strength);
    y.set(((event.clientY - (rect.top + rect.height / 2)) / (rect.height / 2)) * strength);
  }

  function onLeave() {
    x.set(0);
    y.set(0);
  }

  return (
    <motion.span
      className={`inline-block ${className}`}
      style={{ x: springX, y: springY }}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
    >
      {children}
    </motion.span>
  );
}
