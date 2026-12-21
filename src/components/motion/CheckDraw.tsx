import React from "react";
import { motion } from "framer-motion";
import { EASE_OUT, MOTION_DURATION_MS } from "./motionTokens";
import { useMotionPreference } from "./useMotionPreference";

/** Props for CheckDraw. */
export type CheckDrawProps = {
  /** Pixel size of the square icon. Default 24. */
  size?: number;
  /** Stroke width in the 24x24 viewBox. Default 2.5. */
  strokeWidth?: number;
  /** Tailwind text color class; the stroke uses currentColor. Default "text-current". */
  colorClassName?: string;
  /** When true the check draws (and stays drawn). When false it is hidden. Default true. */
  play?: boolean;
  /** Extra classes for the svg. */
  className?: string;
};

/**
 * The shared "mark made" gesture: an SVG check whose stroke draws in about
 * 300ms using pathLength. Decorative (aria-hidden); pair it with text.
 * Reduced motion: the check appears already drawn with no animation.
 */
export function CheckDraw({
  size = 24,
  strokeWidth = 2.5,
  colorClassName = "text-current",
  play = true,
  className = "",
}: CheckDrawProps): React.ReactElement {
  const { reduced } = useMotionPreference();

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={`shrink-0 ${colorClassName} ${className}`}
    >
      <motion.path
        d="M5 13l4 4L19 7"
        // Start undrawn so it draws on mount; opacity hides the round-cap dot
        // at pathLength 0. Reduced motion skips straight to the end state.
        initial={reduced ? false : { pathLength: 0, opacity: 0 }}
        animate={{ pathLength: play ? 1 : 0, opacity: play ? 1 : 0 }}
        transition={
          reduced
            ? { duration: 0 }
            : { duration: MOTION_DURATION_MS.checkDraw / 1000, ease: EASE_OUT }
        }
      />
    </svg>
  );
}

export default CheckDraw;
