import { useEffect, useState } from "react";

/** How often the relative "Updated ..." text re-evaluates, in ms. */
export const UPDATED_LABEL_TICK_MS = 15000;

/**
 * Turns the age of the last successful refresh into calm customer copy.
 *
 * @param ageMs - Milliseconds since the last successful refresh (negative is treated as 0).
 * @returns Text such as "Updated just now" or "Updated 3 min ago".
 */
export function formatUpdatedLabel(ageMs: number): string {
  const safeAge = Number.isFinite(ageMs) ? Math.max(0, ageMs) : 0;
  if (safeAge < 15000) {
    return "Updated just now";
  }
  if (safeAge < 60000) {
    return "Updated under a minute ago";
  }
  const minutes = Math.floor(safeAge / 60000);
  if (minutes < 60) {
    return ["Updated ", String(minutes), " min ago"].join("");
  }
  return "Updated over an hour ago";
}

/**
 * Live label for the last successful refresh. Re-evaluates on a slow timer so
 * the text drifts from "just now" to "1 min ago" without any network call.
 *
 * @param updatedAtMs - Epoch ms of the last successful refresh, or null before the first one.
 * @returns The label, or null when nothing has loaded yet.
 */
export function useUpdatedLabel(updatedAtMs: number | null): string | null {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    if (updatedAtMs === null) {
      return undefined;
    }
    // A fresh refresh should read "just now" immediately, not after the next tick.
    setNowMs(Date.now());
    const timerId = window.setInterval(() => {
      setNowMs(Date.now());
    }, UPDATED_LABEL_TICK_MS);
    return () => {
      window.clearInterval(timerId);
    };
  }, [updatedAtMs]);

  if (updatedAtMs === null) {
    return null;
  }
  return formatUpdatedLabel(nowMs - updatedAtMs);
}
