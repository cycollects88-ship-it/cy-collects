import React from "react";
import { motion } from "framer-motion";
import { EASE_OUT, useMotionPreference } from "../motion";

/**
 * Line-art card back that settles into place once (~400ms) and then stays
 * still. Generic card shape (rounded 5:7 frame, inner border, a ring and a
 * diamond), not tied to any franchise art. No loop.
 * Reduced motion: drawn in place with no animation.
 */
export function EmptyCartArt(): React.ReactElement {
  const { reduced } = useMotionPreference();

  return (
    <motion.svg
      width="96"
      height="134"
      viewBox="0 0 96 134"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className="mx-auto mb-6 text-cy-brand"
      initial={reduced ? false : { opacity: 0, y: -12, rotate: -5 }}
      animate={{ opacity: 1, y: 0, rotate: 0 }}
      transition={{ duration: 0.4, ease: EASE_OUT }}
    >
      {/* Outer card edge */}
      <rect x="4" y="4" width="88" height="126" rx="10" />
      {/* Inner border */}
      <rect x="12" y="12" width="72" height="110" rx="6" strokeOpacity="0.5" />
      {/* Center ring */}
      <circle cx="48" cy="67" r="20" />
      <circle cx="48" cy="67" r="7" />
      {/* Diamonds top and bottom */}
      <path d="M48 24l6 6-6 6-6-6z" strokeOpacity="0.7" />
      <path d="M48 98l6 6-6 6-6-6z" strokeOpacity="0.7" />
    </motion.svg>
  );
}

export default EmptyCartArt;
