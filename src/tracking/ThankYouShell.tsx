/**
 * Customer branded thank-you after collected (plan section 2.5.1 / 2.8).
 * Store scanner must NOT reuse this component (simple success only).
 *
 * Peak sequence (AGENT-UX-04), once per mount, peak first and invite after:
 *   1. the final stepper step fills (first-load build-up),
 *   2. a short beat,
 *   3. the cursive “Thank you” headline writes on (left-to-right reveal),
 *   4. one foil sheen pass across the card,
 *   5. onPeakComplete fires about 600ms later so the signup card can slide up.
 * A tap anywhere on the card skips straight to the end state. Reduced motion
 * skips the sequence entirely (headline is static).
 */

import React, { useEffect, useState } from "react";
import { BrandLogo } from "../components/BrandLogo";
import { FoilSheen, useLatest, useMotionPreference } from "../components/motion";
import { CY_BRAND } from "./brand";
import { STEPPER_FIRST_LOAD_MS, StatusStepper } from "./StatusStepper";

/** Pause between the stepper finishing and the headline appearing. */
const BEAT_AFTER_STEPPER_MS = 400;
/** Time for the cursive headline write-on before the sheen. */
const HEADLINE_MS = 1100;
/** Gap between the headline finishing and the signup card arriving. */
const INVITE_DELAY_MS = 600;

/** Great Vibes — loaded via Google Fonts in public/index.html. */
const THANK_YOU_FONT_FAMILY = '"Great Vibes", cursive';

/** Where the peak sequence currently is. */
type PeakStage = "build" | "write" | "sheen" | "done";

export interface ThankYouShellProps {
  orderCode: string;
  monthlyBatchCode: string;
  /** Called once when the peak has finished (or was skipped), so the invite can appear. */
  onPeakComplete?: () => void;
}

/**
 * Branded thank-you shell shown only on the customer tracking view after collect.
 */
export function ThankYouShell(props: ThankYouShellProps): React.ReactElement {
  const { orderCode, monthlyBatchCode, onPeakComplete } = props;
  const { reduced } = useMotionPreference();
  const [stage, setStage] = useState<PeakStage>("build");
  const [skipped, setSkipped] = useState<boolean>(false);
  const [sheenCount, setSheenCount] = useState<number>(0);
  const onPeakCompleteRef = useLatest(onPeakComplete);

  // Timeline. Skipped or reduced motion: no timers, jump to the end state.
  useEffect(() => {
    if (reduced || skipped) {
      setStage("done");
      return undefined;
    }
    const writeAt = STEPPER_FIRST_LOAD_MS + BEAT_AFTER_STEPPER_MS;
    const sheenAt = writeAt + HEADLINE_MS;
    const doneAt = sheenAt + INVITE_DELAY_MS;
    const timers = [
      window.setTimeout(() => {
        setStage("write");
      }, writeAt),
      window.setTimeout(() => {
        setStage("sheen");
        setSheenCount((previous) => previous + 1);
      }, sheenAt),
      window.setTimeout(() => {
        setStage("done");
      }, doneAt),
    ];
    return () => {
      timers.forEach((timerId) => {
        window.clearTimeout(timerId);
      });
    };
  }, [reduced, skipped]);

  // Tell the page the peak is over so the signup invite can arrive.
  useEffect(() => {
    if (stage === "done") {
      onPeakCompleteRef.current?.();
    }
  }, [stage, onPeakCompleteRef]);

  const showHeadline = reduced || skipped || stage !== "build";
  const headlineStill = skipped || reduced;

  return (
    <FoilSheen trigger={sheenCount} durationMs={800} className="rounded-3xl">
      <section
        className="overflow-hidden rounded-3xl px-5 py-10 text-center sm:px-8"
        style={{
          background:
            "linear-gradient(160deg, #FFFFFF 0%, rgba(162,156,187,0.22) 45%, rgba(125,120,163,0.18) 100%)",
          border: "1px solid #D8D4E8",
          fontFamily: "\"Outfit\", sans-serif",
        }}
        aria-live="polite"
        // Any touch skips the sequence; it never blocks a tap on anything.
        onPointerDown={() => {
          if (stage !== "done") {
            setSkipped(true);
          }
        }}
      >
        <BrandLogo size="sm" surface="light" />

        <StatusStepper
          status="collected"
          showUpdated={false}
          className="-mx-2 mt-5 sm:mx-auto sm:max-w-sm"
        />

        {/* Reserved height so the card does not jump when the headline mounts. */}
        <div className="mx-auto mt-2 flex h-[3.25rem] max-w-md items-center justify-center sm:h-[3.75rem]">
          {showHeadline ? (
            <CursiveThankYou still={headlineStill} />
          ) : null}
        </div>

        <p className="mt-4 text-base sm:text-lg" style={{ color: CY_BRAND.ink }}>
          Thanks for collecting with CY Collects.
        </p>
        <p className="mt-2 text-sm" style={{ color: CY_BRAND.muted }}>
          Order{" "}
          <span className="font-mono font-semibold" style={{ color: CY_BRAND.brandDeep }}>
            {orderCode}
          </span>
          {" · "}
          Batch{" "}
          <span className="font-mono font-semibold" style={{ color: CY_BRAND.brandDeep }}>
            {monthlyBatchCode}
          </span>
        </p>
      </section>
    </FoilSheen>
  );
}

interface CursiveThankYouProps {
  /** When true the headline is shown at once (skip or reduced motion). */
  still: boolean;
}

/** “Thank you” as real cursive type, not SVG sketch paths. */
function CursiveThankYou(props: CursiveThankYouProps): React.ReactElement {
  const { still } = props;
  return (
    <p
      className={[
        "text-[2.75rem] leading-none sm:text-[3.25rem]",
        still ? "" : "cy-thankyou-cursive-write",
      ].join(" ")}
      style={{
        fontFamily: THANK_YOU_FONT_FAMILY,
        color: CY_BRAND.brandDeep,
      }}
    >
      Thank you
    </p>
  );
}