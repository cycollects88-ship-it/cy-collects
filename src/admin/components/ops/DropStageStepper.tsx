import React from "react";
import { motion } from "framer-motion";
import { CheckDraw, TRANSITION_SPRING, useMotionPreference } from "../../../components/motion";

/** Props for DropStageStepper. */
export type DropStageStepperProps = {
  /** Stop labels in order, for example Packing, Packed, Ready. */
  stops: ReadonlyArray<string>;
  /** Index of the current stop (0-based). Clamped into range. */
  index: number;
  /** Accessible name of the stepper. */
  label: string;
};

/**
 * Small stepper: dots joined by a track whose purple fill travels to the
 * current stop with a short spring (scaleX only, so nothing shifts layout).
 * Reached stops show a drawn check. Display only; it carries no business rules.
 * Reduced motion: the fill jumps and the checks are already drawn.
 */
export function DropStageStepper({ stops, index, label }: DropStageStepperProps): React.ReactElement {
  const { reduced } = useMotionPreference();
  const last = Math.max(0, stops.length - 1);
  const current = Math.min(Math.max(0, Math.round(index)), last);
  const fill = last === 0 ? 1 : current / last;

  return (
    <div role="group" aria-label={label} className="relative">
      {/* Track, inset so it runs from the first dot centre to the last dot centre. */}
      <div aria-hidden="true" className="absolute left-3 right-3 top-3 h-1 -translate-y-1/2 rounded-full bg-cy-brand/15">
        <motion.div
          className="h-full origin-left rounded-full bg-cy-brand"
          initial={false}
          animate={{ scaleX: fill }}
          transition={reduced ? { duration: 0 } : TRANSITION_SPRING}
        />
      </div>
      <ol className="relative flex items-start justify-between">
        {stops.map((stop, stopIndex) => {
          const reached = stopIndex <= current;
          const isCurrent = stopIndex === current;
          return (
            <li key={stop} className="flex w-16 flex-col items-center gap-1" aria-current={isCurrent ? "step" : undefined}>
              <span
                aria-hidden="true"
                className={[
                  "flex h-6 w-6 items-center justify-center rounded-full border-2 transition-colors duration-200",
                  reached ? "border-cy-brand bg-cy-brand" : "border-cy-brand/25 bg-white",
                ].join(" ")}
              >
                <CheckDraw size={14} strokeWidth={3} colorClassName="text-white" play={reached} />
              </span>
              <span className={["text-xs", isCurrent ? "font-semibold text-cy-ink" : "text-cy-muted"].join(" ")}>
                {stop}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export default DropStageStepper;
