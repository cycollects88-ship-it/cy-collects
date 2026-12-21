import React from "react";
import { motion } from "framer-motion";
import { TRANSITION_SPRING, pickTransition } from "./motionTokens";
import { clamp01 } from "./motionUtils";
import { useMotionPreference } from "./useMotionPreference";

/** Props for ProgressBar. */
export type ProgressBarProps = {
  /** Progress from 0 to 1 (clamped; NaN becomes 0). */
  value: number;
  /** Start from zero on first mount instead of already at `value`. Default false. */
  animateFromZero?: boolean;
  /** Accessible name, for example "Bags packed". */
  label: string;
  /** Optional human text for assistive tech, for example "7 of 12 packed". */
  valueText?: string;
  /** Classes for the track (height, radius, background). Default is a slim soft purple track. */
  trackClassName?: string;
  /** Classes for the filled bar (background). Default is the brand purple. */
  barClassName?: string;
};

/**
 * Progress bar that advances from its previous value with a short spring and
 * never snaps. It animates `scaleX` only (transform, no width), anchored at the
 * left. Exposes role="progressbar" with aria-valuenow (0 to 100).
 * Reduced motion: the bar jumps with no spring.
 */
export function ProgressBar({
  value,
  animateFromZero = false,
  label,
  valueText,
  trackClassName = "h-2 rounded-full bg-cy-brand/15",
  barClassName = "bg-cy-brand",
}: ProgressBarProps): React.ReactElement {
  const { reduced } = useMotionPreference();
  const progress = clamp01(value);

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress * 100)}
      aria-valuetext={valueText}
      className={`overflow-hidden ${trackClassName}`}
    >
      <motion.div
        className={`h-full w-full origin-left rounded-[inherit] ${barClassName}`}
        initial={{ scaleX: animateFromZero ? 0 : progress }}
        animate={{ scaleX: progress }}
        transition={pickTransition(reduced, TRANSITION_SPRING)}
      />
    </div>
  );
}

export default ProgressBar;
