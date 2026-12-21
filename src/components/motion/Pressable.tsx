import React, { forwardRef } from "react";
import { motion } from "framer-motion";
import type { HTMLMotionProps } from "framer-motion";
import { MOTION_DURATION_MS, MOTION_PRESS_SCALE } from "./motionTokens";
import { useMotionPreference } from "./useMotionPreference";

/** Props for Pressable: every motion.button prop except the ref. */
export type PressableProps = Omit<HTMLMotionProps<"button">, "ref">;

/**
 * A button with the shared press response: on touch-down it scales to about
 * 0.97 and darkens slightly within about 80ms. Use this when the `cy-press`
 * CSS class is not enough (for example when you already animate the element).
 * Do not combine it with `cy-press` (double scaling). Defaults to type="button".
 * Reduced motion: no scale, only the slight darkening remains.
 */
export const Pressable = forwardRef<HTMLButtonElement, PressableProps>(function Pressable(
  { type = "button", whileTap, transition, ...rest },
  ref
) {
  const { reduced } = useMotionPreference();

  // Caller-supplied whileTap wins; otherwise use the shared press response.
  const tapState = whileTap ?? {
    scale: reduced ? 1 : MOTION_PRESS_SCALE,
    filter: "brightness(0.94)",
  };

  return (
    <motion.button
      ref={ref}
      type={type}
      whileTap={tapState}
      transition={transition ?? { duration: MOTION_DURATION_MS.press / 1000, ease: "easeOut" }}
      {...rest}
    />
  );
});

export default Pressable;
