import React, { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { EASE_OUT, MOTION_DURATION_MS, useMotionPreference } from "../motion";

/** Per-card delay in seconds (about 40ms, inside the 30 to 60ms stagger window). */
const ENTRANCE_STEP_SECONDS = 0.04;

/** Only the first few cards animate; the rest simply appear. */
export const ENTRANCE_CARD_CAP = 6;

/**
 * Tells a grid whether this render belongs to the FIRST reveal of its data.
 * It is true until `ready` has been true for one committed render, then false
 * forever, so cards that mount later (filter, sort, search, scroll) never
 * replay the entrance.
 *
 * @param ready - True once the list data has loaded.
 * @returns True while the first reveal is still in progress.
 */
export function useFirstReveal(ready: boolean): boolean {
  const revealedRef = useRef<boolean>(false);
  // Read during render so the very first ready render still animates.
  const isFirstReveal = !revealedRef.current;

  useEffect(() => {
    if (ready) {
      revealedRef.current = true;
    }
  }, [ready]);

  return isFirstReveal;
}

/** Props for CardEntrance. */
export type CardEntranceProps = {
  /** When false the card renders in place with no animation. Evaluated at mount. */
  enabled: boolean;
  /** Position in the grid; drives the ~40ms stagger. */
  index: number;
  /** Card content. */
  children: React.ReactNode;
  /** Classes for the card container itself (background, radius, shadow). */
  className?: string;
};

/**
 * Card container with a ~200ms fade-up entrance that is staggered by index.
 * The wrapper type never changes between enabled and disabled, so toggling
 * `enabled` later cannot remount a card. Transform and opacity only.
 * Reduced motion: renders in place instantly.
 */
export function CardEntrance({
  enabled,
  index,
  children,
  className = "",
}: CardEntranceProps): React.ReactElement {
  const { reduced } = useMotionPreference();
  const animate = enabled && !reduced;

  return (
    <motion.div
      className={className}
      // `false` means "start at the animate values", which is the no-motion path.
      initial={animate ? { opacity: 0, y: 8 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: MOTION_DURATION_MS.micro / 1000,
        ease: EASE_OUT,
        delay: animate ? Math.max(0, index) * ENTRANCE_STEP_SECONDS : 0,
      }}
    >
      {children}
    </motion.div>
  );
}

export default CardEntrance;
