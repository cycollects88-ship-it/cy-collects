import { useEffect, useRef, useState } from "react";

/** Anything a caller can use to say "play it now". */
export type OneShotTrigger = boolean | number | string | null | undefined;

/** Result of useOneShot. */
export type OneShotState = {
  /** Increments on every run; use as a React key to restart CSS animations. */
  runKey: number;
  /** True while the one-shot is playing. */
  playing: boolean;
};

/**
 * Turns a changing trigger value into a one-pass "playing" window.
 * Plays when the trigger CHANGES to a value that is not false, null,
 * undefined or "". Never plays just because the component mounted.
 *
 * @param trigger - Value that changes when the effect should fire.
 * @param durationMs - How long `playing` stays true.
 * @returns Run key and playing flag.
 */
export function useOneShot(trigger: OneShotTrigger, durationMs: number): OneShotState {
  const [runKey, setRunKey] = useState<number>(0);
  const [playing, setPlaying] = useState<boolean>(false);
  // Last trigger we reacted to. Comparing (not a "first run" flag) keeps this
  // correct under React StrictMode, which runs effects twice on mount.
  const previousTrigger = useRef<OneShotTrigger>(trigger);
  // The end-of-play timer lives in a ref so a later trigger change (for
  // example true -> false) does not cancel the run that is still playing.
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    // Same value as last time (including the mount run): nothing to do.
    if (Object.is(previousTrigger.current, trigger)) {
      return;
    }
    previousTrigger.current = trigger;

    // Resetting to a falsy-ish value never plays.
    if (trigger === false || trigger === null || trigger === undefined || trigger === "") {
      return;
    }

    // Restart: drop any pending end timer, bump the key, start playing.
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
    }
    setRunKey((previous) => previous + 1);
    setPlaying(true);
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      setPlaying(false);
    }, durationMs);
  }, [trigger, durationMs]);

  // Clear the timer when the host unmounts.
  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, []);

  return { runKey, playing };
}
