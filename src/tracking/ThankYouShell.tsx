/**
 * Customer branded thank-you after collected (plan §2.5.1 / §2.8).
 * Apple-style handwriting write-on via SVG stroke-dashoffset (customer view only).
 * Store scanner must NOT reuse this component (simple success only).
 */

import React from "react";
import { CY_BRAND } from "./brand";

export interface ThankYouShellProps {
  orderCode: string;
  monthlyBatchCode: string;
}

/**
 * Branded thank-you shell shown only on the customer tracking view after collect.
 */
export function ThankYouShell(props: ThankYouShellProps): React.ReactElement {
  const { orderCode, monthlyBatchCode } = props;

  return (
    <section
      className="overflow-hidden rounded-3xl px-5 py-10 text-center sm:px-8"
      style={{
        background:
          "linear-gradient(160deg, #FFFFFF 0%, rgba(162,156,187,0.22) 45%, rgba(125,120,163,0.18) 100%)",
        border: "1px solid #D8D4E8",
        fontFamily: "\"Outfit\", sans-serif",
      }}
      aria-live="polite"
    >
      <p
        className="text-xs font-semibold uppercase tracking-[0.2em]"
        style={{ color: CY_BRAND.brandDeep }}
      >
        CY Collects
      </p>

      <div className="mx-auto mt-6 max-w-md">
        <HandwritingThankYou />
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
  );
}

/**
 * SVG stroke write-on “Thank you” — staggered path animation (not static text).
 */
function HandwritingThankYou(): React.ReactElement {
  return (
    <svg
      viewBox="0 0 360 88"
      className="mx-auto h-16 w-full max-w-sm sm:h-20"
      role="img"
      aria-label="Thank you"
    >
      {/* Soft under-glow path that fills after the stroke writes on */}
      <g
        fill="none"
        stroke={CY_BRAND.brandDeep}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* T */}
        <path
          className="cy-thankyou-stroke cy-thankyou-stroke--1"
          pathLength={1}
          strokeWidth="3.2"
          d="M28 28 C42 22, 58 24, 72 26"
        />
        <path
          className="cy-thankyou-stroke cy-thankyou-stroke--2"
          pathLength={1}
          strokeWidth="3.2"
          d="M48 24 C46 38, 44 52, 42 68"
        />
        {/* h */}
        <path
          className="cy-thankyou-stroke cy-thankyou-stroke--3"
          pathLength={1}
          strokeWidth="3"
          d="M78 18 C76 36, 74 52, 78 68 C86 52, 98 46, 108 58 C112 64, 110 68, 106 70"
        />
        {/* a */}
        <path
          className="cy-thankyou-stroke cy-thankyou-stroke--4"
          pathLength={1}
          strokeWidth="3"
          d="M128 54 C132 42, 148 40, 154 52 C158 62, 148 72, 136 68 C128 64, 126 56, 132 50"
        />
        {/* n */}
        <path
          className="cy-thankyou-stroke cy-thankyou-stroke--5"
          pathLength={1}
          strokeWidth="3"
          d="M168 70 C170 56, 172 48, 174 42 C178 50, 190 48, 196 58 C198 64, 198 70, 198 70"
        />
        {/* k */}
        <path
          className="cy-thankyou-stroke cy-thankyou-stroke--6"
          pathLength={1}
          strokeWidth="3"
          d="M214 16 C212 36, 210 52, 212 70 M212 48 C220 42, 230 40, 236 48 C228 52, 220 58, 214 66"
        />
        {/* y */}
        <path
          className="cy-thankyou-stroke cy-thankyou-stroke--7"
          pathLength={1}
          strokeWidth="3"
          d="M258 44 C262 52, 268 62, 270 72 C272 82, 266 86, 260 84 M286 44 C278 54, 272 64, 270 72"
        />
        {/* o */}
        <path
          className="cy-thankyou-stroke cy-thankyou-stroke--8"
          pathLength={1}
          strokeWidth="3"
          d="M304 56 C308 44, 324 42, 328 54 C332 66, 318 74, 308 68 C302 64, 302 58, 304 56"
        />
        {/* u */}
        <path
          className="cy-thankyou-stroke cy-thankyou-stroke--9"
          pathLength={1}
          strokeWidth="3"
          d="M338 46 C336 56, 336 66, 344 70 C352 66, 354 56, 352 46 M352 46 C354 56, 356 66, 358 70"
        />
      </g>
      {/* Accessible fallback text for screen readers already via aria-label;
          visually hidden title for older AT */}
      <title>Thank you</title>
    </svg>
  );
}
