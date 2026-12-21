import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { LabelStack } from "./LabelStack";
import type { LabelStackItem } from "./LabelStack";
import { vibrate } from "./haptics";
import { MOTION_TIMING_MS } from "./motionTokens";
import { useLatest } from "./motionUtils";
import { useMotionPreference } from "./useMotionPreference";

/** Props for HoldToConfirm. */
export type HoldToConfirmProps = {
  /** Idle label. Callers pass "Hold to proceed". */
  label: string;
  /** Called once when the hold completes (or the second confirm press lands). */
  onConfirm: () => void;
  /** Hold length in ms. Default 600. */
  holdMs?: number;
  /** Label while armed for the second press. Default "Press again to confirm". */
  armedLabel?: string;
  /** Label after confirming. Default "Done". */
  confirmedLabel?: string;
  /** Label while holding under reduced motion (no fill sweep). Default "Keep holding". */
  holdingLabel?: string;
  /** Disables the control. */
  disabled?: boolean;
  /** Visual classes (background, text, padding, radius). Structural classes are added for you. */
  className?: string;
};

/** Internal interaction phase. */
type HoldPhase = "idle" | "holding" | "armed" | "done";

/** How long the "Press again" state waits for the second press. */
const ARMED_TIMEOUT_MS = 4000;
/** How long the "Done" state shows before returning to idle. */
const DONE_RESET_MS = 900;
/** Window after a pointer release in which a synthesized click is ignored. */
const CLICK_SUPPRESS_MS = 50;

/** A ref holding a pending timer id (or null when idle). */
type TimerRef = React.RefObject<ReturnType<typeof setTimeout> | null>;

/** Clears one timer ref safely. */
function clearTimer(ref: TimerRef): void {
  if (ref.current !== null) {
    clearTimeout(ref.current);
    ref.current = null;
  }
}

/**
 * Hold-to-confirm for risky advances (for example force-advance).
 * A fill sweeps left to right under the thumb over about 600ms; releasing
 * early cancels, so a plain tap never triggers. Accessibility fallback: Enter
 * or Space can be held for 600ms, or tapped once to arm and pressed a second
 * time to confirm; a screen reader click arms, a second click confirms.
 * All labels are stacked so the width never changes.
 * Reduced motion: no fill sweep; the label changes to the holding label.
 */
export function HoldToConfirm({
  label,
  onConfirm,
  holdMs = MOTION_TIMING_MS.holdToConfirm,
  armedLabel = "Press again to confirm",
  confirmedLabel = "Done",
  holdingLabel = "Keep holding",
  disabled = false,
  className = "",
}: HoldToConfirmProps): React.ReactElement {
  const { reduced } = useMotionPreference();
  const [phase, setPhase] = useState<HoldPhase>("idle");
  const onConfirmRef = useLatest(onConfirm);

  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const armedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const doneTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // True right after a real pointer press so its click is not read as a 2nd press.
  const suppressClickRef = useRef<boolean>(false);
  // True while a keyboard hold is in progress (to arm on early release).
  const keyHoldRef = useRef<boolean>(false);

  /** Finishes the interaction: haptic, callback, then reset to idle shortly after. */
  const complete = useCallback((): void => {
    clearTimer(holdTimerRef);
    clearTimer(armedTimerRef);
    keyHoldRef.current = false;
    setPhase("done");
    vibrate(20);
    onConfirmRef.current?.();
    clearTimer(doneTimerRef);
    doneTimerRef.current = setTimeout(() => {
      doneTimerRef.current = null;
      setPhase("idle");
    }, DONE_RESET_MS);
  }, [onConfirmRef]);

  /** Begins a hold; the timer completes it if the finger stays down. */
  const startHold = useCallback((): void => {
    clearTimer(armedTimerRef);
    clearTimer(holdTimerRef);
    setPhase("holding");
    holdTimerRef.current = setTimeout(() => {
      holdTimerRef.current = null;
      complete();
    }, holdMs);
  }, [holdMs, complete]);

  /** Cancels a hold in progress; optionally arms the second-press fallback. */
  const cancelHold = useCallback((armAfter: boolean): void => {
    if (holdTimerRef.current === null) {
      return;
    }
    clearTimer(holdTimerRef);
    if (armAfter) {
      // Early keyboard release: allow a second press to confirm.
      setPhase("armed");
      clearTimer(armedTimerRef);
      armedTimerRef.current = setTimeout(() => {
        armedTimerRef.current = null;
        setPhase("idle");
      }, ARMED_TIMEOUT_MS);
    } else {
      setPhase("idle");
    }
  }, []);

  // Clear every timer if the control unmounts mid-hold.
  useEffect(() => {
    return () => {
      clearTimer(holdTimerRef);
      clearTimer(armedTimerRef);
      clearTimer(doneTimerRef);
    };
  }, []);

  /** Pointer or finger down starts the hold. */
  const handlePointerDown = (event: React.PointerEvent<HTMLButtonElement>): void => {
    if (disabled || phase === "done") {
      return;
    }
    // Ignore right and middle mouse buttons.
    if (event.pointerType === "mouse" && event.button !== 0) {
      return;
    }
    suppressClickRef.current = true;
    startHold();
  };

  /** Pointer up, cancel, or leave cancels an unfinished hold. */
  const handlePointerEnd = (): void => {
    cancelHold(false);
    // The click that follows a pointer release must not count as a second press.
    setTimeout(() => {
      suppressClickRef.current = false;
    }, CLICK_SUPPRESS_MS);
  };

  /** Click without a pointer press (screen reader, switch control): arm, then confirm. */
  const handleClick = (): void => {
    if (disabled || phase === "done") {
      return;
    }
    if (suppressClickRef.current) {
      return;
    }
    if (phase === "armed") {
      complete();
      return;
    }
    setPhase("armed");
    clearTimer(armedTimerRef);
    armedTimerRef.current = setTimeout(() => {
      armedTimerRef.current = null;
      setPhase("idle");
    }, ARMED_TIMEOUT_MS);
  };

  /** Enter or Space starts a hold; while armed it confirms immediately. */
  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>): void => {
    if (event.key !== "Enter" && event.key !== " ") {
      return;
    }
    // Stop the native click so only our logic decides.
    event.preventDefault();
    if (disabled || phase === "done" || event.repeat) {
      return;
    }
    if (phase === "armed") {
      complete();
      return;
    }
    keyHoldRef.current = true;
    startHold();
  };

  /** Releasing the key early arms the second-press fallback. */
  const handleKeyUp = (event: React.KeyboardEvent<HTMLButtonElement>): void => {
    if (event.key !== "Enter" && event.key !== " ") {
      return;
    }
    event.preventDefault();
    if (keyHoldRef.current) {
      keyHoldRef.current = false;
      cancelHold(true);
    }
  };

  /** Leaving the button mid key-hold cancels it without arming. */
  const handleBlur = (): void => {
    keyHoldRef.current = false;
    cancelHold(false);
  };

  // Which label is on screen.
  const activeKey = phase === "holding" ? (reduced ? "holding" : "idle") : phase;

  const items: LabelStackItem[] = [
    { key: "idle", node: label },
    { key: "holding", node: holdingLabel },
    { key: "armed", node: armedLabel },
    { key: "done", node: confirmedLabel },
  ];

  const filled = phase === "holding" || phase === "done";

  return (
    <>
      <button
        type="button"
        disabled={disabled}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onPointerLeave={handlePointerEnd}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        onKeyUp={handleKeyUp}
        onBlur={handleBlur}
        onContextMenu={(event) => event.preventDefault()}
        className={`cy-press relative inline-flex min-h-touch min-w-touch select-none items-center justify-center overflow-hidden [-webkit-touch-callout:none] ${className}`}
      >
        {/* Fill sweep: scaleX only, anchored left. Hidden under reduced motion. */}
        {reduced ? null : (
          <motion.span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 origin-left bg-white/25"
            initial={false}
            animate={{ scaleX: filled ? 1 : 0 }}
            transition={
              phase === "holding"
                ? { duration: holdMs / 1000, ease: "linear" }
                : { duration: 0.15, ease: "easeOut" }
            }
          />
        )}
        <span className="relative">
          <LabelStack items={items} activeKey={activeKey} />
        </span>
      </button>
      {/* Announces the fallback and result states to screen readers */}
      <span role="status" className="sr-only">
        {phase === "armed" ? armedLabel : phase === "done" ? confirmedLabel : ""}
      </span>
    </>
  );
}

export default HoldToConfirm;
