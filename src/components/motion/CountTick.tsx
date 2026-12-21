import React, { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { Variants } from "framer-motion";
import { EASE_OUT, MOTION_DURATION_MS } from "./motionTokens";
import { useMotionPreference } from "./useMotionPreference";

/** Formats a number into display text. */
export type CountTickFormatter = (value: number) => string;

/**
 * Pure formatter used by CountTick. Non-finite values render as a hyphen so a
 * bad number never shows "NaN" to a customer. Exported for tests and callers.
 *
 * @param value - The number to display.
 * @param format - Optional custom formatter (for example "7 of 12").
 * @returns The text to display.
 */
export function formatTickValue(value: number, format?: CountTickFormatter): string {
  // Guard against NaN/Infinity before any formatting.
  if (!Number.isFinite(value)) {
    return "-";
  }
  return format ? format(value) : String(value);
}

/** Props for CountTick. */
export type CountTickProps = {
  /** The number to show. When it changes it rolls to the new value. */
  value: number;
  /** Optional formatter, for example `(n) => \`${n} of ${total}\``. */
  format?: CountTickFormatter;
  /** Extra classes for the wrapper (font size, color). */
  className?: string;
};

/** Roll direction: 1 when the number went up, -1 when it went down. */
type Direction = 1 | -1;

/** Variants for the rolling text; `custom` carries the direction. */
const rollVariants: Variants = {
  enter: (direction: Direction) => ({ y: direction > 0 ? "60%" : "-60%", opacity: 0 }),
  center: { y: "0%", opacity: 1 },
  exit: (direction: Direction) => ({ y: direction > 0 ? "-60%" : "60%", opacity: 0 }),
};

/**
 * A number that rolls when its value changes (about 200ms): the old value
 * slides out and the new one slides in from the matching direction. Old and
 * new share one grid cell so the layout never jumps. Uses tabular numerals.
 * Reduced motion: the text swaps instantly.
 */
export function CountTick({ value, format, className = "" }: CountTickProps): React.ReactElement {
  const { reduced } = useMotionPreference();
  const text = formatTickValue(value, format);

  // Remember the previous value to decide the roll direction.
  const previousValue = useRef<number>(value);
  const direction: Direction = value >= previousValue.current ? 1 : -1;
  useEffect(() => {
    previousValue.current = value;
  }, [value]);

  // Reduced motion: no roll, just text.
  if (reduced) {
    return <span className={`tabular-nums ${className}`}>{text}</span>;
  }

  return (
    <span className={`inline-grid overflow-hidden align-bottom tabular-nums ${className}`}>
      <AnimatePresence initial={false} custom={direction}>
        <motion.span
          key={text}
          custom={direction}
          variants={rollVariants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: MOTION_DURATION_MS.micro / 1000, ease: EASE_OUT }}
          className="col-start-1 row-start-1"
        >
          {text}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export default CountTick;
