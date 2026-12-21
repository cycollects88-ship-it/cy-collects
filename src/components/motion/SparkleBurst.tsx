import React from "react";
import { motion } from "framer-motion";
import { EASE_OUT, MOTION_BRAND, MOTION_DURATION_MS } from "./motionTokens";
import { useMotionPreference } from "./useMotionPreference";
import { useOneShot } from "./useOneShot";
import type { OneShotTrigger } from "./useOneShot";

/** Props for SparkleBurst. */
export type SparkleBurstProps = {
  /**
   * Plays once when this value changes to something other than false, null,
   * undefined or "". Not played on mount.
   */
  trigger: OneShotTrigger;
  /** Burst radius in px. Default 40. */
  radius?: number;
  /** Number of dots, clamped to 8..10. Default 9. */
  dotCount?: number;
  /** Classes for the positioning box (it fills its relative parent, centered). */
  className?: string;
};

/** Dot colors cycle through the brand purples only. */
const DOT_COLORS: readonly string[] = [MOTION_BRAND.accent, MOTION_BRAND.soft, MOTION_BRAND.deep];

/**
 * 8 to 10 small brand-purple dots that fly outward and fade in about 600ms,
 * once (used by Packing complete). Place it inside a `relative` parent; it
 * centers itself and never intercepts taps. Transform and opacity only.
 * Reduced motion: a static soft purple disc shows for the same window instead.
 */
export function SparkleBurst({
  trigger,
  radius = 40,
  dotCount = 9,
  className = "",
}: SparkleBurstProps): React.ReactElement | null {
  const { reduced } = useMotionPreference();
  const { runKey, playing } = useOneShot(trigger, MOTION_DURATION_MS.sparkle);

  if (!playing) {
    return null;
  }

  // Static twin: a filled soft disc, no movement.
  if (reduced) {
    return (
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full ${className}`}
        style={{ width: radius * 1.6, height: radius * 1.6, backgroundColor: MOTION_BRAND.wash }}
      />
    );
  }

  // Keep the count inside the 8..10 spec, whole numbers only.
  const count = Math.min(10, Math.max(8, Math.floor(dotCount)));

  return (
    <span
      key={runKey}
      aria-hidden="true"
      className={`pointer-events-none absolute left-1/2 top-1/2 h-0 w-0 ${className}`}
    >
      {Array.from({ length: count }, (_, index) => {
        // Spread dots evenly around the circle; vary distance and size a bit.
        const angle = (index / count) * Math.PI * 2;
        const distance = radius * (0.75 + 0.25 * (index % 3));
        const dotSize = index % 2 === 0 ? 6 : 4;
        return (
          <motion.span
            key={index}
            className="absolute rounded-full"
            style={{
              width: dotSize,
              height: dotSize,
              left: -dotSize / 2,
              top: -dotSize / 2,
              backgroundColor: DOT_COLORS[index % DOT_COLORS.length],
            }}
            initial={{ x: 0, y: 0, scale: 0.4, opacity: 1 }}
            animate={{
              x: Math.cos(angle) * distance,
              y: Math.sin(angle) * distance,
              scale: 1,
              opacity: 0,
            }}
            transition={{ duration: MOTION_DURATION_MS.sparkle / 1000, ease: EASE_OUT }}
          />
        );
      })}
    </span>
  );
}

export default SparkleBurst;
