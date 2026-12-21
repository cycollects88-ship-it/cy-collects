import React from "react";
import { MOTION_DURATION_MS } from "./motionTokens";
import { useMotionPreference } from "./useMotionPreference";
import { useOneShot } from "./useOneShot";
import type { OneShotTrigger } from "./useOneShot";

/** Props for FoilSheen. */
export type FoilSheenProps = {
  /**
   * Plays one sweep when this value changes to something other than false,
   * null, undefined or "". Use a counter or `true` flip. Not played on mount.
   */
  trigger: OneShotTrigger;
  /** The content to sweep across (a card, a QR frame, a button). */
  children: React.ReactNode;
  /** Sweep length in ms. Default 700. */
  durationMs?: number;
  /** Classes for the host; put border radius here so the sheen is clipped to it. */
  className?: string;
};

/**
 * Hobby-native flourish: a single diagonal highlight sweep, like tilting a holo
 * card. One pass, never loops, never blocks taps (pointer-events none).
 * Use rarely: peak moments and product-card press. Transform only.
 * Reduced motion: renders nothing extra.
 */
export function FoilSheen({
  trigger,
  children,
  durationMs = MOTION_DURATION_MS.foil,
  className = "",
}: FoilSheenProps): React.ReactElement {
  const { reduced } = useMotionPreference();
  const { runKey, playing } = useOneShot(trigger, durationMs);

  return (
    <div className={`relative overflow-hidden ${className}`}>
      {children}
      {playing && !reduced ? (
        <span
          // New key restarts the CSS animation on every run.
          key={runKey}
          aria-hidden="true"
          className="cy-foil-sheen"
          style={{ animationDuration: `${durationMs}ms` }}
        />
      ) : null}
    </div>
  );
}

export default FoilSheen;
