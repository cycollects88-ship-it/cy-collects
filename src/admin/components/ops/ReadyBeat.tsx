import React, { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { EASE_OUT, MOTION_Z_INDEX, useLatest, useMotionPreference } from "../../../components/motion";
import { ReadyBeatMark } from "./ReadyBeatMark";

/** Props for ReadyBeat. */
export type ReadyBeatProps = {
  /** True while the beat should be on screen. The parent flips it on once per batch. */
  active: boolean;
  /** Called once when the beat ends: after the hold, on tap anywhere, or on Escape. */
  onDone: () => void;
  /** Words under the badge. */
  message: string;
};

/** How long the beat stays up before it ends by itself (T3 peak, kept short). */
const BEAT_HOLD_MS = 700;

/**
 * The seller's one T3 moment: a small branded badge pops in near the top of
 * the screen, holds about 700ms, then fades. It never blocks: the wrapper has
 * `pointer-events: none`, there is no backdrop, and any tap or Escape skips it
 * (the tap still reaches whatever was under it). No confetti, no sound.
 * Reduced motion: opacity only, the check is already drawn.
 * The badge itself is the swappable `ReadyBeatMark` slot.
 */
export function ReadyBeat({ active, onDone, message }: ReadyBeatProps): React.ReactElement {
  const { reduced } = useMotionPreference();
  const onDoneRef = useLatest(onDone);

  // Auto end after the hold; tap or Escape skips earlier. Listeners never preventDefault.
  useEffect(() => {
    if (!active) {
      return undefined;
    }
    const finish = (): void => {
      onDoneRef.current?.();
    };
    const timer = setTimeout(finish, BEAT_HOLD_MS);
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        finish();
      }
    };
    window.addEventListener("pointerdown", finish, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pointerdown", finish);
      window.removeEventListener("keydown", onKey);
    };
  }, [active, onDoneRef]);

  return (
    <AnimatePresence>
      {active ? (
        <div
          className="pointer-events-none fixed inset-x-0 top-24 flex justify-center px-4"
          style={{ zIndex: MOTION_Z_INDEX.undoRibbon }}
        >
          <motion.div
            role="status"
            initial={{ opacity: 0, scale: reduced ? 1 : 0.8, y: reduced ? 0 : 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: reduced ? 1 : 0.96 }}
            transition={{ duration: reduced ? 0.12 : 0.2, ease: EASE_OUT }}
            className="flex flex-col items-center gap-2 rounded-2xl border border-cy-brand/20 bg-white/95 px-6 py-4 shadow-xl backdrop-blur"
          >
            <ReadyBeatMark />
            <p className="text-base font-semibold text-cy-ink">{message}</p>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}

export default ReadyBeat;
