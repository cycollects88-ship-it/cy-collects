/**
 * Customer-facing status stepper. Honest Packed label when status is packed.
 *
 * Motion (AGENT-UX-04):
 * - First load: reached steps fill in sequence once (about 60ms per step).
 * - Status advance while the page is open: only the changed connector fills,
 *   the new step pops once, its label crossfades, and "Updated" fades in and out.
 * - Reduced motion: nothing moves. Reached steps carry a check icon and the
 *   "Updated" text still appears, so the change is noticeable without motion.
 * Everything animates transform or opacity only.
 */

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { Transition } from "framer-motion";
import {
  EASE_OUT,
  TRANSITION_INSTANT,
  useMotionPreference,
} from "../components/motion";
import {
  ORDER_STATUSES,
  ORDER_STATUS_CUSTOMER_LABELS,
  type OrderStatus,
} from "../ops/types";
import { CY_BRAND } from "./brand";
import { useAfterMount } from "./useAfterMount";

export interface StatusStepperProps {
  status: OrderStatus;
  /** Extra classes for the wrapper. */
  className?: string;
  /** Reserve and use the small "Updated" line under the steps. Default true. */
  showUpdated?: boolean;
}

/** Seconds between steps when building up on first load. */
const INITIAL_STEP_STAGGER_S = 0.06;
/** Seconds each first-load fill or pop lasts. */
const INITIAL_STEP_DURATION_S = 0.12;
/** Seconds between newly reached steps when several are crossed at once. */
const ADVANCE_STEP_STAGGER_S = 0.22;
/** How long the "Updated" line stays visible after an advance, in ms. */
const UPDATED_VISIBLE_MS = 2400;

/**
 * Total time the first-load build-up takes in ms (last step delay plus its fill).
 * The thank-you sequence waits this long, plus a beat, before the headline.
 */
export const STEPPER_FIRST_LOAD_MS = Math.round(
  ((ORDER_STATUSES.length - 1) * INITIAL_STEP_STAGGER_S + INITIAL_STEP_DURATION_S) * 1000
);

/** How the stepper is currently animating. */
type StepperPhase = "initial" | "advance" | "still";

interface TrackedStatus {
  status: OrderStatus;
  /** Index of the status before an advance, or null on first load or a backward change. */
  fromIndex: number | null;
  /** Increments on every status change; restarts the "Updated" line. */
  runKey: number;
}

/** Visual state of one label, used as the crossfade key. */
type LabelState = "current" | "reached" | "pending";

/**
 * Small static check used inside reached steps (the non-motion twin).
 */
function StepCheckIcon(): React.ReactElement {
  return (
    <svg
      viewBox="0 0 24 24"
      width="14"
      height="14"
      fill="none"
      stroke="#FFFFFF"
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 12.5 L10 17.5 L19 7" />
    </svg>
  );
}

/**
 * Horizontal five-step progress rail for Confirmed to Collected.
 */
export function StatusStepper(props: StatusStepperProps): React.ReactElement {
  const { status, className = "", showUpdated = true } = props;
  const { reduced } = useMotionPreference();
  const afterMount = useAfterMount();
  const statusIndex = ORDER_STATUSES.indexOf(status);

  const [tracked, setTracked] = useState<TrackedStatus>({
    status,
    fromIndex: null,
    runKey: 0,
  });
  const [updatedVisible, setUpdatedVisible] = useState<boolean>(false);

  // Derive the advance info during render so the very first frame of a change
  // already knows which steps are new (no one-frame flash of the old state).
  if (tracked.status !== status) {
    const previousIndex = ORDER_STATUSES.indexOf(tracked.status);
    setTracked({
      status,
      fromIndex: statusIndex > previousIndex ? previousIndex : null,
      runKey: tracked.runKey + 1,
    });
  }

  const phase: StepperPhase =
    tracked.runKey === 0 ? "initial" : tracked.fromIndex !== null ? "advance" : "still";
  const fromIndex = tracked.fromIndex;

  // "Updated" appears after an advance and clears itself.
  useEffect(() => {
    if (tracked.runKey === 0 || tracked.fromIndex === null) {
      return undefined;
    }
    setUpdatedVisible(true);
    const timerId = window.setTimeout(() => {
      setUpdatedVisible(false);
    }, UPDATED_VISIBLE_MS);
    return () => {
      window.clearTimeout(timerId);
    };
  }, [tracked.runKey, tracked.fromIndex]);

  /**
   * Builds the transition for a connector fill or step pop at a given index.
   */
  const buildTransition = (index: number, kind: "fill" | "pop"): Transition => {
    if (reduced || phase === "still") {
      return TRANSITION_INSTANT;
    }
    if (phase === "initial") {
      return {
        delay: index * INITIAL_STEP_STAGGER_S,
        duration: INITIAL_STEP_DURATION_S,
        ease: EASE_OUT,
      };
    }
    // Advance: the connector travels first, then the step pops where it lands.
    const base = Math.max(0, index - (fromIndex ?? index) - 1) * ADVANCE_STEP_STAGGER_S;
    if (kind === "fill") {
      return { delay: base, duration: 0.3, ease: EASE_OUT };
    }
    return { delay: base + 0.22, duration: 0.35, ease: EASE_OUT };
  };

  return (
    <div className={className}>
      <ol className="grid grid-cols-5" aria-label="Order status">
        {ORDER_STATUSES.map((step, index) => {
          const reached = index <= statusIndex;
          const isCurrent = step === status;
          const isNew =
            phase === "advance" && fromIndex !== null && index > fromIndex && reached;
          const label = ORDER_STATUS_CUSTOMER_LABELS[step];
          const labelState: LabelState = isCurrent ? "current" : reached ? "reached" : "pending";

          return (
            <li key={step} className="relative flex min-w-0 flex-col items-center">
              {index > 0 ? (
                <span
                  className="absolute top-[11px] h-0.5 -translate-y-1/2 overflow-hidden rounded-full"
                  style={{ left: "-50%", width: "100%", backgroundColor: "#E3E0EE" }}
                  aria-hidden="true"
                >
                  <motion.span
                    className="block h-full w-full origin-left"
                    style={{ backgroundColor: CY_BRAND.brand }}
                    initial={reduced ? false : { scaleX: 0 }}
                    animate={{ scaleX: reached ? 1 : 0 }}
                    transition={buildTransition(index, "fill")}
                  />
                </span>
              ) : null}

              <span
                className="relative z-10 flex h-6 w-6 items-center justify-center rounded-full"
                style={{ backgroundColor: "#E8E6F0" }}
              >
                <motion.span
                  className="absolute inset-0 flex items-center justify-center rounded-full"
                  style={{ backgroundColor: CY_BRAND.brand }}
                  initial={reduced ? false : { scale: 0.6, opacity: 0 }}
                  animate={
                    reached
                      ? { scale: isNew ? [0.6, 1.2, 1] : 1, opacity: 1 }
                      : { scale: 0.6, opacity: 0 }
                  }
                  transition={buildTransition(index, "pop")}
                >
                  <StepCheckIcon />
                </motion.span>
                <motion.span
                  className="pointer-events-none absolute -inset-1 rounded-full border-2"
                  style={{ borderColor: "rgba(162,156,187,0.65)" }}
                  initial={reduced ? false : { opacity: 0 }}
                  animate={{ opacity: isCurrent ? 1 : 0 }}
                  transition={buildTransition(index, "pop")}
                  aria-hidden="true"
                />
              </span>

              <motion.span
                // A new key remounts the label so it crossfades; only steps whose state changed remount.
                key={labelState}
                className="mt-1.5 block w-full px-0.5 text-center text-[10.5px] leading-tight min-[360px]:text-[11px] sm:text-sm"
                style={{
                  color: isCurrent
                    ? CY_BRAND.ink
                    : reached
                      ? CY_BRAND.brandDeep
                      : CY_BRAND.muted,
                  fontWeight: isCurrent ? 600 : 500,
                  fontFamily: "\"Outfit\", sans-serif",
                }}
                initial={afterMount && !reduced ? { opacity: 0 } : false}
                animate={{ opacity: 1 }}
                transition={buildTransition(index, "pop")}
                aria-current={isCurrent ? "step" : undefined}
              >
                {label}
                <span className="sr-only">
                  {isCurrent ? ", current step" : reached ? ", done" : ", not yet"}
                </span>
              </motion.span>
            </li>
          );
        })}
      </ol>

      {showUpdated ? (
        <div
          className="mt-2 flex h-4 items-center justify-center text-xs"
          style={{ color: CY_BRAND.brandDeep }}
          role="status"
          aria-live="polite"
        >
          <AnimatePresence>
            {updatedVisible ? (
              <motion.span
                key={tracked.runKey}
                className="inline-flex items-center gap-1 font-medium"
                initial={reduced ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={reduced ? TRANSITION_INSTANT : { duration: 0.2, ease: EASE_OUT }}
              >
                <svg
                  viewBox="0 0 24 24"
                  width="12"
                  height="12"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M5 12.5 L10 17.5 L19 7" />
                </svg>
                Updated
              </motion.span>
            ) : null}
          </AnimatePresence>
        </div>
      ) : null}
    </div>
  );
}
