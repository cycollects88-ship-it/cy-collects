import React, { createContext, useContext } from "react";
import { motion } from "framer-motion";
import type { Variants } from "framer-motion";
import { EASE_OUT, MOTION_DURATION_MS, MOTION_TIMING_MS } from "./motionTokens";
import { useMotionPreference } from "./useMotionPreference";

/** True for FadeUp children rendered inside a Stagger (they inherit its timing). */
const StaggerContext = createContext<boolean>(false);

/** Variants shared by FadeUp and Stagger children. */
const fadeUpVariants: Variants = {
  hidden: { opacity: 0, y: 8 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: MOTION_DURATION_MS.micro / 1000, ease: EASE_OUT },
  },
};

/** Props for FadeUp. */
export type FadeUpProps = {
  /** Content to fade up. */
  children: React.ReactNode;
  /** Delay before this item enters, in ms. Ignored inside a Stagger. Default 0. */
  delayMs?: number;
  /** Play when scrolled into view (once) instead of on mount. Default false. */
  whenInView?: boolean;
  /** Extra classes. */
  className?: string;
};

/**
 * About 200ms fade-up enter (8px rise). Plays once on first mount only, never
 * on re-render. Inside a <Stagger> it inherits the stagger timing. Wrap a
 * list item's content, not the `<li>` itself. Transform and opacity only.
 * Reduced motion: renders a plain div, no animation.
 */
export function FadeUp({
  children,
  delayMs = 0,
  whenInView = false,
  className = "",
}: FadeUpProps): React.ReactElement {
  const { reduced } = useMotionPreference();
  const insideStagger = useContext(StaggerContext);

  // Reduced motion: no animation at all.
  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  // Inside a Stagger: the parent drives hidden -> show for us.
  if (insideStagger) {
    return (
      <motion.div className={className} variants={fadeUpVariants}>
        {children}
      </motion.div>
    );
  }

  // Standalone: own variants so the delay lives inside the "show" transition
  // (a variant's transition would otherwise override a component-level delay).
  const standaloneVariants: Variants = {
    hidden: fadeUpVariants.hidden,
    show: {
      opacity: 1,
      y: 0,
      transition: {
        duration: MOTION_DURATION_MS.micro / 1000,
        ease: EASE_OUT,
        delay: Math.max(0, delayMs) / 1000,
      },
    },
  };

  // Drive our own enter, on mount or on first scroll into view.
  return (
    <motion.div
      className={className}
      variants={standaloneVariants}
      initial="hidden"
      animate={whenInView ? undefined : "show"}
      whileInView={whenInView ? "show" : undefined}
      viewport={whenInView ? { once: true, amount: 0.2 } : undefined}
    >
      {children}
    </motion.div>
  );
}

/** Props for Stagger. */
export type StaggerProps = {
  /** FadeUp children (or any content containing FadeUp). */
  children: React.ReactNode;
  /** Gap between children in ms (30 to 60 recommended). Default 45. */
  staggerMs?: number;
  /** Delay before the first child, in ms. Default 0. */
  delayMs?: number;
  /** Extra classes for the wrapper. */
  className?: string;
};

/**
 * Wrapper that staggers the entrance of its FadeUp children by 30 to 60ms each,
 * first mount only. Reduced motion: plain div, children render instantly.
 */
export function Stagger({
  children,
  staggerMs = MOTION_TIMING_MS.stagger,
  delayMs = 0,
  className = "",
}: StaggerProps): React.ReactElement {
  const { reduced } = useMotionPreference();

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <StaggerContext.Provider value={true}>
      <motion.div
        className={className}
        initial="hidden"
        animate="show"
        variants={{
          hidden: {},
          show: {
            transition: {
              staggerChildren: Math.max(0, staggerMs) / 1000,
              delayChildren: Math.max(0, delayMs) / 1000,
            },
          },
        }}
      >
        {children}
      </motion.div>
    </StaggerContext.Provider>
  );
}

export default FadeUp;
