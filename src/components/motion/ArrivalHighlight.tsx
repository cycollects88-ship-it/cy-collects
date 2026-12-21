import React, { useEffect, useRef, useState } from "react";
import { MOTION_BRAND, MOTION_DURATION_MS } from "./motionTokens";

/** Value that identifies "the thing that changed". */
export type ArrivalChangeKey = string | number | boolean | null | undefined;

/** Options for useArrivalHighlight. */
export type UseArrivalHighlightOptions = {
  /** How long the wash is shown in ms. Default 1200. */
  durationMs?: number;
};

/** Result of useArrivalHighlight. */
export type ArrivalHighlightState = {
  /** True while the wash should be on screen. */
  active: boolean;
  /** Increments on each change; use as a React key to restart the animation. */
  pulse: number;
  /** Duration in ms, to hand to ArrivalWash. */
  durationMs: number;
};

/**
 * Detects that a row or chip changed and turns on a one-time highlight window.
 * Does NOT fire on first mount (nothing "arrived" yet), only when `changeKey`
 * differs from the previous render. Use with ArrivalWash for table rows or
 * with the ArrivalHighlight wrapper for blocks.
 *
 * @param changeKey - Changes when the row's meaningful state changes.
 * @param options - Optional duration.
 * @returns Active flag, pulse counter, and duration.
 */
export function useArrivalHighlight(
  changeKey: ArrivalChangeKey,
  options: UseArrivalHighlightOptions = {}
): ArrivalHighlightState {
  const durationMs = options.durationMs ?? MOTION_DURATION_MS.arrival;
  const [active, setActive] = useState<boolean>(false);
  const [pulse, setPulse] = useState<number>(0);
  const previousKey = useRef<ArrivalChangeKey>(changeKey);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    // Same key (or the mount run): nothing arrived.
    if (Object.is(previousKey.current, changeKey)) {
      return;
    }
    previousKey.current = changeKey;

    // Restart the window for the new arrival.
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
    }
    setPulse((previous) => previous + 1);
    setActive(true);
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      setActive(false);
    }, durationMs);
  }, [changeKey, durationMs]);

  // Clear the pending timer if the host unmounts.
  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, []);

  return { active, pulse, durationMs };
}

/** Props for ArrivalWash. */
export type ArrivalWashProps = {
  /** From useArrivalHighlight. */
  active: boolean;
  /** From useArrivalHighlight; restarts the CSS animation. */
  pulse: number;
  /** Fade duration in ms. Default 1200. */
  durationMs?: number;
};

/**
 * The soft brand-purple wash itself: an absolutely positioned overlay inside a
 * `relative` parent. It animates opacity only, so it never shifts layout.
 * Reduced motion (via CSS): the wash appears static for the same window and
 * then disappears, so the change is still noticeable without movement.
 */
export function ArrivalWash({
  active,
  pulse,
  durationMs = MOTION_DURATION_MS.arrival,
}: ArrivalWashProps): React.ReactElement | null {
  if (!active) {
    return null;
  }
  return (
    <span
      key={pulse}
      aria-hidden="true"
      className="cy-arrival-wash"
      style={{ backgroundColor: MOTION_BRAND.wash, animationDuration: `${durationMs}ms` }}
    />
  );
}

/** Props for ArrivalHighlight. */
export type ArrivalHighlightProps = {
  /** Changes when the wrapped content meaningfully changes. */
  changeKey: ArrivalChangeKey;
  /** The row, chip, or block to watch. */
  children: React.ReactNode;
  /** Extra classes; put border radius here so the wash matches it. */
  className?: string;
  /** Fade duration in ms. Default 1200. */
  durationMs?: number;
};

/**
 * Wraps content and washes it soft brand purple once when `changeKey` changes.
 * The wrapper is `relative`; the wash is an overlay, so no layout shift.
 * For `<tr>` rows use useArrivalHighlight + ArrivalWash inside a cell instead.
 */
export function ArrivalHighlight({
  changeKey,
  children,
  className = "",
  durationMs,
}: ArrivalHighlightProps): React.ReactElement {
  const state = useArrivalHighlight(changeKey, { durationMs });
  return (
    <div className={`relative ${className}`}>
      {children}
      <ArrivalWash active={state.active} pulse={state.pulse} durationMs={state.durationMs} />
    </div>
  );
}

export default ArrivalHighlight;
