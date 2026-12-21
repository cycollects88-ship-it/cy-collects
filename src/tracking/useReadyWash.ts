import { useEffect, useState } from "react";

/** Wait after Ready appears so the stepper connector reaches the step first. */
export const READY_WASH_DELAY_MS = 300;
/** How long the soft purple wash is on screen. */
export const READY_WASH_DURATION_MS = 800;

/**
 * Drives the one-time soft purple wash over the status card when an order is
 * Ready. Turns on shortly after `isReady` becomes true (on first load into
 * Ready, or when a poll advances to Ready) and turns itself off after the
 * wash window. Never loops.
 *
 * @param isReady - True while the order status is "ready".
 * @returns True while the wash overlay should be mounted.
 */
export function useReadyWash(isReady: boolean): boolean {
  const [active, setActive] = useState<boolean>(false);

  useEffect(() => {
    if (!isReady) {
      setActive(false);
      return undefined;
    }
    let offTimerId: number | null = null;
    const onTimerId = window.setTimeout(() => {
      setActive(true);
      offTimerId = window.setTimeout(() => {
        setActive(false);
      }, READY_WASH_DURATION_MS);
    }, READY_WASH_DELAY_MS);

    return () => {
      window.clearTimeout(onTimerId);
      if (offTimerId !== null) {
        window.clearTimeout(offTimerId);
      }
    };
  }, [isReady]);

  return active;
}
