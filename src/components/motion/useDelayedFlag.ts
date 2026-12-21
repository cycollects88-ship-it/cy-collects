import { useEffect, useState } from "react";
import { MOTION_TIMING_MS } from "./motionTokens";

/**
 * Returns true only after `active` has been continuously true for `delayMs`.
 * Goes false immediately when `active` goes false. Use it so spinners appear
 * only for waits that are actually noticeable (loading policy: skeleton first,
 * spinner after about 400ms).
 *
 * @param active - Whether the slow thing is currently happening.
 * @param delayMs - How long to wait before the flag turns on (default 400).
 * @returns The delayed flag.
 */
export function useDelayedFlag(
  active: boolean,
  delayMs: number = MOTION_TIMING_MS.spinnerDelay
): boolean {
  const [elapsed, setElapsed] = useState<boolean>(false);

  useEffect(() => {
    // Not active: make sure the next activation starts from false again.
    if (!active) {
      setElapsed(false);
      return undefined;
    }
    // Active: flip on once the delay has passed without interruption.
    const timer = setTimeout(() => {
      setElapsed(true);
    }, Math.max(0, delayMs));
    return () => clearTimeout(timer);
  }, [active, delayMs]);

  // Deriving with `active` avoids one stale true frame when active turns off.
  return active && elapsed;
}
