import React from "react";
import { MOTION_LOOP_MAX_CYCLES } from "./motionTokens";
import { useLiveCue } from "./useLiveCue";

/** Props for ScanSweep. */
export type ScanSweepProps = {
  /** The area being "scanned" (for example the camera view). */
  children?: React.ReactNode;
  /** Number of down-and-up sweeps before it stops. Default 10 (the noise-budget cap). */
  cycles?: number;
  /** Length of one pass (down OR up) in ms. Default 1400. */
  passMs?: number;
  /** Stop immediately on pointerdown anywhere inside. Default true. */
  stopOnTouch?: boolean;
  /** Classes for the host (size, radius). The host clips the sweep line. */
  className?: string;
};

/**
 * Live cue: a thin brand-purple line that sweeps over its host to say "the
 * scanner is live". Loops at most `cycles` times (max 10, each cycle is one
 * pass down and one up), then stops; also stops on touch inside the host.
 * When stopped it rests as a faint static line. Transform only.
 * Reduced motion (via CSS): the static line only, no sweeping.
 * The host is `relative overflow-hidden` so the line never escapes.
 */
export function ScanSweep({
  children,
  cycles = MOTION_LOOP_MAX_CYCLES,
  passMs = 1400,
  stopOnTouch = true,
  className = "",
}: ScanSweepProps): React.ReactElement {
  const { stopped, handlePointerDown, handleAnimationEnd } = useLiveCue(stopOnTouch);
  // Never exceed the shared loop cap, never go below one cycle.
  const safeCycles = Math.min(MOTION_LOOP_MAX_CYCLES, Math.max(1, Math.floor(cycles)));

  return (
    <div className={`relative overflow-hidden ${className}`} onPointerDownCapture={handlePointerDown}>
      {children}
      <span
        aria-hidden="true"
        className={`cy-scan-sweep ${stopped ? "cy-scan-sweep--still" : ""}`}
        // Alternate direction: each cycle is two passes (down, then up).
        style={{ animationDuration: `${passMs}ms`, animationIterationCount: safeCycles * 2 }}
        onAnimationEnd={handleAnimationEnd}
      />
    </div>
  );
}

export default ScanSweep;
