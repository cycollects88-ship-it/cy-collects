import { useCallback, useState } from "react";
import type { AnimationEvent, PointerEvent } from "react";

/** Result of useLiveCue. */
export type LiveCueControl = {
  /** True once the loop should stop (finished its cycles, or the user touched the host). */
  stopped: boolean;
  /** Attach to the host's onPointerDownCapture when stopOnTouch is wanted. */
  handlePointerDown: (event: PointerEvent<HTMLElement>) => void;
  /** Attach to the animated element's onAnimationEnd (fires after the last cycle). */
  handleAnimationEnd: (event: AnimationEvent<HTMLElement>) => void;
};

/**
 * Shared stop logic for the two looping "live cues" (BreathingRing, ScanSweep).
 * The CSS animation itself is capped at about 10 cycles via
 * animation-iteration-count; this hook adds the second stop condition, a touch
 * anywhere inside the host (capture phase, so children cannot swallow it).
 *
 * @param stopOnTouch - Whether a pointerdown inside the host stops the loop.
 * @returns The stopped flag and the two event handlers.
 */
export function useLiveCue(stopOnTouch: boolean): LiveCueControl {
  const [stopped, setStopped] = useState<boolean>(false);

  const handlePointerDown = useCallback(
    (): void => {
      if (stopOnTouch) {
        setStopped(true);
      }
    },
    [stopOnTouch]
  );

  const handleAnimationEnd = useCallback((event: AnimationEvent<HTMLElement>): void => {
    // Only react to the cue's own animation, not bubbled ones from children.
    if (event.target === event.currentTarget) {
      setStopped(true);
    }
  }, []);

  return { stopped, handlePointerDown, handleAnimationEnd };
}
