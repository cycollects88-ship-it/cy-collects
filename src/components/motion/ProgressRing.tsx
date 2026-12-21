import React from "react";
import { motion } from "framer-motion";
import { TRANSITION_SPRING, pickTransition } from "./motionTokens";
import { clamp01 } from "./motionUtils";
import { useMotionPreference } from "./useMotionPreference";

/** Props for ProgressRing. */
export type ProgressRingProps = {
  /** Progress from 0 to 1 (clamped; NaN becomes 0). */
  value: number;
  /** Start from zero on first mount instead of already at `value`. Default false. */
  animateFromZero?: boolean;
  /** Accessible name, for example "Order progress". */
  label: string;
  /** Optional human text for assistive tech. */
  valueText?: string;
  /** Pixel size of the square ring. Default 64. */
  size?: number;
  /** Stroke width in pixels. Default 6. */
  strokeWidth?: number;
  /** Tailwind text color class for the track (uses currentColor). Default soft purple. */
  trackClassName?: string;
  /** Tailwind text color class for the bar (uses currentColor). Default brand purple. */
  barClassName?: string;
  /** Content centered inside the ring (for example a CountTick). */
  children?: React.ReactNode;
  /** Extra classes for the wrapper. */
  className?: string;
};

/**
 * Circular progress that advances from its previous value with a short spring
 * (never snaps) by animating SVG pathLength. Has a centered children slot and
 * role="progressbar" with aria-valuenow (0 to 100).
 * Reduced motion: the arc jumps with no spring.
 */
export function ProgressRing({
  value,
  animateFromZero = false,
  label,
  valueText,
  size = 64,
  strokeWidth = 6,
  trackClassName = "text-cy-brand/20",
  barClassName = "text-cy-brand",
  children,
  className = "",
}: ProgressRingProps): React.ReactElement {
  const { reduced } = useMotionPreference();
  const progress = clamp01(value);
  // Circle geometry: radius leaves room for the stroke inside the viewBox.
  const radius = (size - strokeWidth) / 2;
  const center = size / 2;

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress * 100)}
      aria-valuetext={valueText}
      className={`relative inline-flex items-center justify-center ${className}`}
      style={{ width: size, height: size }}
    >
      {/* Rotate so progress starts at 12 o'clock */}
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        fill="none"
        aria-hidden="true"
        focusable="false"
        className="-rotate-90"
      >
        <circle
          cx={center}
          cy={center}
          r={radius}
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className={trackClassName}
        />
        <motion.circle
          cx={center}
          cy={center}
          r={radius}
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          className={barClassName}
          initial={{
            pathLength: animateFromZero ? 0 : progress,
            opacity: animateFromZero || progress === 0 ? 0 : 1,
          }}
          // Opacity hides the round-cap dot when the value is exactly 0.
          animate={{ pathLength: progress, opacity: progress > 0 ? 1 : 0 }}
          transition={pickTransition(reduced, TRANSITION_SPRING)}
        />
      </svg>
      {children !== undefined && children !== null ? (
        <div className="absolute inset-0 flex items-center justify-center">{children}</div>
      ) : null}
    </div>
  );
}

export default ProgressRing;
