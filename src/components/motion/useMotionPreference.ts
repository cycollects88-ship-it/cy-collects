import { useReducedMotion } from "framer-motion";

/** Result of useMotionPreference. */
export type MotionPreference = {
  /** True when the user asked the OS or browser for reduced motion. */
  reduced: boolean;
};

/**
 * Wraps framer-motion's useReducedMotion so every primitive reads the same
 * preference and always gets a plain boolean (framer returns boolean | null).
 *
 * @returns `{ reduced }` where reduced is true under prefers-reduced-motion.
 */
export function useMotionPreference(): MotionPreference {
  const prefersReduced = useReducedMotion();
  // null means "unknown yet"; treat it as full motion.
  return { reduced: prefersReduced === true };
}
