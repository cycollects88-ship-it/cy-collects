import React, { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  MOTION_BRAND,
  MOTION_TIMING_MS,
  MOTION_Z_INDEX,
  TRANSITION_ENTER,
  pickTransition,
} from "./motionTokens";
import { useLatest } from "./motionUtils";
import { useMotionPreference } from "./useMotionPreference";

/** Props for UndoRibbon. Spread `useUndoWindow().ribbonProps` onto it. */
export type UndoRibbonProps = {
  /** Whether the ribbon is showing. */
  open: boolean;
  /** Short message, for example "Packed 3". */
  message: string;
  /** Countdown length in ms. Default 5000. */
  durationMs?: number;
  /**
   * Identifies the current action. When it changes while open, the countdown
   * bar restarts (a new action began). Optional for one-off use.
   */
  actionId?: number | string;
  /** Called when the user taps Undo. */
  onUndo: () => void;
  /** Called exactly once when the countdown ends, or when `open` flips false without an Undo. */
  onElapsed: () => void;
  /**
   * Extra distance in px to lift the ribbon, for example the height of a
   * StickyActionBar so the two do not overlap. Default 0.
   */
  offsetBottomPx?: number;
};

/**
 * Bottom ribbon above the thumb zone and safe area with a shrinking countdown
 * bar (default 5s) and a 44px Undo button. Forgiveness you can see.
 *
 * `onElapsed` fires exactly once per session: when the countdown ends, or when
 * `open` flips false without the user pressing Undo (for example a flush).
 * It does NOT fire when only `actionId` changes (a new action replaced the old
 * one; whoever started it already flushed the previous action).
 *
 * The bar animates transform only (scaleX). Reduced motion: the bar is hidden
 * and the ribbon fades without sliding; the Undo button still works.
 */
export function UndoRibbon({
  open,
  message,
  durationMs = MOTION_TIMING_MS.undoWindow,
  actionId,
  onUndo,
  onElapsed,
  offsetBottomPx = 0,
}: UndoRibbonProps): React.ReactElement {
  const { reduced } = useMotionPreference();
  const onElapsedRef = useLatest(onElapsed);
  // True when there is no outstanding session that still owes an onElapsed call.
  const settledRef = useRef<boolean>(true);
  const previousOpenRef = useRef<boolean>(open);

  // Session timer: starts when open (or the action) changes; ends in onElapsed.
  useEffect(() => {
    if (!open) {
      return undefined;
    }
    settledRef.current = false;
    const timer = setTimeout(() => {
      if (!settledRef.current) {
        settledRef.current = true;
        onElapsedRef.current?.();
      }
    }, durationMs);
    return () => clearTimeout(timer);
  }, [open, actionId, durationMs, onElapsedRef]);

  // Closing without Undo or countdown end (for example flushed): notify once.
  useEffect(() => {
    if (previousOpenRef.current && !open && !settledRef.current) {
      settledRef.current = true;
      onElapsedRef.current?.();
    }
    previousOpenRef.current = open;
  }, [open, onElapsedRef]);

  /** Undo is a user decision, so the session is settled and onElapsed stays silent. */
  const handleUndo = (): void => {
    settledRef.current = true;
    onUndo();
  };

  return (
    <div
      className="pointer-events-none fixed inset-x-0 flex justify-center"
      style={{
        zIndex: MOTION_Z_INDEX.undoRibbon,
        bottom: `calc(env(safe-area-inset-bottom, 0px) + 1rem + ${offsetBottomPx}px)`,
      }}
    >
      <AnimatePresence>
        {open ? (
          <motion.div
            key="undo-ribbon"
            role="status"
            aria-live="polite"
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: 24 }}
            transition={pickTransition(reduced, TRANSITION_ENTER)}
            className="pointer-events-auto relative max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl text-white shadow-lg"
            style={{ backgroundColor: MOTION_BRAND.ink }}
          >
            <div className="flex items-center gap-2 pl-4 pr-1">
              <p className="min-w-0 flex-1 break-words py-3 text-sm">{message}</p>
              <button
                type="button"
                onClick={handleUndo}
                className="cy-press min-h-touch min-w-touch rounded-lg px-4 text-sm font-semibold"
                style={{ color: MOTION_BRAND.soft }}
              >
                Undo
              </button>
            </div>
            {/* Countdown bar: scaleX from 1 to 0 over the window; restarts per action */}
            {reduced ? null : (
              <motion.div
                key={actionId ?? "single"}
                aria-hidden="true"
                className="h-1 origin-left"
                style={{ backgroundColor: MOTION_BRAND.soft }}
                initial={{ scaleX: 1 }}
                animate={{ scaleX: 0 }}
                transition={{ duration: durationMs / 1000, ease: "linear" }}
              />
            )}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

export default UndoRibbon;
