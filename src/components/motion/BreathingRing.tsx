import React from "react";
import { MOTION_LOOP_MAX_CYCLES } from "./motionTokens";
import { useLiveCue } from "./useLiveCue";

/** Props for BreathingRing. */
export type BreathingRingProps = {
  /** What the ring surrounds (for example the Ready QR code). */
  children: React.ReactNode;
  /** Number of breaths before it stops. Default 10 (the noise-budget cap). */
  cycles?: number;
  /** Length of one breath in ms. Default 2400. */
  cycleMs?: number;
  /** Stop immediately on pointerdown anywhere inside. Default true. */
  stopOnTouch?: boolean;
  /** Classes for the host; put border radius here (the ring inherits it). */
  className?: string;
};

/**
 * Live cue: a soft ring that breathes around its children to say "this is
 * live" (for example the Ready QR). Loops at most `cycles` times (max 10), then
 * stops; also stops the moment the user touches inside the host. When stopped
 * it leaves a faint static ring. Animates transform and opacity only.
 * Reduced motion (via CSS): the faint static ring only, no breathing.
 * Rule: never combine with a T3 peak on the same screen.
 */
export function BreathingRing({
  children,
  cycles = MOTION_LOOP_MAX_CYCLES,
  cycleMs = 2400,
  stopOnTouch = true,
  className = "",
}: BreathingRingProps): React.ReactElement {
  const { stopped, handlePointerDown, handleAnimationEnd } = useLiveCue(stopOnTouch);
  // Never exceed the shared loop cap, never go below one cycle.
  const safeCycles = Math.min(MOTION_LOOP_MAX_CYCLES, Math.max(1, Math.floor(cycles)));

  return (
    <div className={`relative inline-block ${className}`} onPointerDownCapture={handlePointerDown}>
      {children}
      <span
        aria-hidden="true"
        className={`cy-breathe ${stopped ? "cy-breathe--still" : ""}`}
        style={{ animationDuration: `${cycleMs}ms`, animationIterationCount: safeCycles }}
        onAnimationEnd={handleAnimationEnd}
      />
    </div>
  );
}

export default BreathingRing;
