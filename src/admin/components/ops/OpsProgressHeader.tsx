import React from "react";
import {
  CheckDraw,
  CountTick,
  ProgressRing,
  SparkleBurst,
  clamp01,
} from "../../../components/motion";
import type { OneShotTrigger } from "../../../components/motion";

/** Props for OpsProgressHeader. Prop-driven, no packing business logic inside. */
export type OpsProgressHeaderProps = {
  /** Anchor text, usually the monthly batch code. Shown large and monospace. */
  title: string;
  /** Small line under the title, for example "2026-12 · Store name". */
  subtitle?: string;
  /** Done so far (numerator), shown as "N of M". */
  current: number;
  /** Total (denominator). */
  total: number;
  /** Words after "N of M", for example "so far", "packed" or "packed - nice". */
  countSuffix?: string;
  /** Ring shows a check instead of staying empty when true. */
  complete?: boolean;
  /**
   * One-shot sparkle trigger. Pass a counter that you increment when the
   * session completes; it plays once per change and never on mount.
   */
  sparkleTrigger?: OneShotTrigger;
  /** Accessible name of the progress ring, for example "Bags packed". */
  ringLabel: string;
  /** Override the default sticky bleed classes (use "" to make it plain). */
  className?: string;
};

/** Ring diameter in px. */
const RING_SIZE_PX = 52;

/**
 * Sticky header that is the emotional anchor of an ops screen: a progress
 * ring that fills from zero on entry, the batch code, and an "N of M" count
 * that ticks when it changes. Sticks to the top of the admin scroll area.
 *
 * Default classes bleed to the edges of the admin content padding below `lg`
 * and become a bordered card from `lg`. The caller owns what the numbers mean.
 * Reduced motion: the ring jumps, the count swaps, the sparkle is a still disc.
 */
export function OpsProgressHeader({
  title,
  subtitle,
  current,
  total,
  countSuffix,
  complete = false,
  sparkleTrigger,
  ringLabel,
  className = "-mx-3 px-3 sm:-mx-4 sm:px-4 lg:mx-0 lg:rounded-xl lg:border lg:px-4",
}: OpsProgressHeaderProps): React.ReactElement {
  const value = total > 0 ? clamp01(current / total) : 0;
  const valueText = [String(current), " of ", String(total)].join("");

  return (
    <div
      className={[
        "z-20 border-b border-cy-brand/15 bg-white/95 py-2.5 backdrop-blur lg:sticky lg:top-0",
        className,
      ].join(" ")}
    >
      <div className="flex items-center gap-3">
        <div className="relative shrink-0">
          <ProgressRing
            value={value}
            label={ringLabel}
            valueText={valueText}
            animateFromZero
            size={RING_SIZE_PX}
            strokeWidth={5}
          >
            {complete ? <CheckDraw size={22} strokeWidth={3} colorClassName="text-cy-brand" play /> : null}
          </ProgressRing>
          <SparkleBurst trigger={sparkleTrigger} radius={RING_SIZE_PX * 0.8} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-mono text-lg font-bold leading-tight text-cy-ink">{title}</p>
          {subtitle !== undefined && subtitle.length > 0 ? (
            <p className="truncate text-xs text-cy-muted">{subtitle}</p>
          ) : null}
        </div>
        <div className="shrink-0 text-right">
          <p className="text-base font-semibold leading-tight text-cy-ink">
            <CountTick value={current} format={(n) => [String(n), " of ", String(total)].join("")} />
          </p>
          {countSuffix !== undefined && countSuffix.length > 0 ? (
            <p className="text-xs text-cy-muted">{countSuffix}</p>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export default OpsProgressHeader;
