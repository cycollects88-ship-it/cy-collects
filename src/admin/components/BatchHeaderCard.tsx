import React from "react";
import { Link } from "react-router-dom";
import { CountTick, ProgressRing } from "../../components/motion";

/** Per-batch numbers and copy for one monthly batch card. */
export interface BatchSummary {
  batchId: string;
  monthlyBatchCode: string;
  yearMonth: string;
  storeLabel: string;
  packedCount: number;
  /** Orders still in the packing queue (the unpacked count). */
  packingCount: number;
  total: number;
  readyPendingLabel: string;
  readyCount: number;
  pendingCount: number;
}

/** The two jobs that matter most for a batch. */
export type BatchPrimaryJob = "packing" | "drop";

/**
 * Picks the one job to highlight: Packing while anything is unpacked,
 * otherwise Prepare drop.
 *
 * @param summary - The batch to look at.
 * @returns Which job carries the single highlight.
 */
export function pickPrimaryJob(summary: BatchSummary): BatchPrimaryJob {
  return summary.packingCount > 0 ? "packing" : "drop";
}

/**
 * Builds the packing route for a batch.
 */
function packingPath(batchId: string): string {
  return ["/admin/batches/", batchId, "/packing"].join("");
}

/**
 * Builds the Prepare drop route for a batch.
 */
function dropPath(batchId: string): string {
  return ["/admin/batches/", batchId, "/drop"].join("");
}

const JOB_BASE_CLASS =
  "cy-press flex min-h-[48px] items-center justify-center gap-2 rounded-lg px-3 text-sm font-semibold";
const JOB_PRIMARY_CLASS = `${JOB_BASE_CLASS} bg-[#7D78A3] text-white shadow-sm ring-2 ring-[#7D78A3]/30 ring-offset-1 hover:bg-[#5f5a86]`;
const JOB_SECONDARY_CLASS = `${JOB_BASE_CLASS} border border-[#7D78A3] bg-white text-[#5f5a86] hover:bg-[#A29CBB]/20`;

const BATCH_ICON_LINK =
  "cy-press flex min-h-touch min-w-touch shrink-0 items-center justify-center rounded-full border border-[#7D78A3]/35 bg-white text-[#5f5a86] hover:bg-[#A29CBB]/25 focus:outline-none focus:ring-2 focus:ring-[#7D78A3]/40 focus:ring-offset-1";

const BATCH_ICON_CLASS = "h-5 w-5 shrink-0";

function stickersPath(batchId: string): string {
  return ["/admin/batches/", batchId, "/stickers?scope=all"].join("");
}

/**
 * The two big jobs for a batch: Packing and Prepare drop, side by side, each
 * at least 48px tall. The primary job carries the one highlight; Packing also
 * carries a badge with the unpacked count, which ticks when it changes. Nothing
 * pulses. Rendered on the batch card while packing is incomplete.
 */
export function BatchJobButtons({
  summary,
}: {
  summary: BatchSummary;
}): React.ReactElement {
  const primary = pickPrimaryJob(summary);
  return (
    <div className="grid w-full grid-cols-2 gap-2">
      <Link
        to={packingPath(summary.batchId)}
        className={primary === "packing" ? JOB_PRIMARY_CLASS : JOB_SECONDARY_CLASS}
      >
        <span>Packing</span>
        {summary.packingCount > 0 && (
          <span className="inline-flex h-6 min-w-[1.5rem] items-center justify-center rounded-full bg-white px-1.5 text-xs font-bold text-[#5f5a86]">
            <CountTick value={summary.packingCount} />
            <span className="sr-only"> unpacked</span>
          </span>
        )}
      </Link>
      <Link
        to={dropPath(summary.batchId)}
        className={primary === "drop" ? JOB_PRIMARY_CLASS : JOB_SECONDARY_CLASS}
      >
        Prepare drop
      </Link>
    </div>
  );
}

/** Props for BatchHeaderCard. */
export interface BatchHeaderCardProps {
  summary: BatchSummary;
}

/**
 * Compact icon shortcuts: New order, Share store link (drop page), Print stickers.
 * Sits in the card header so Packing / Prepare drop stay the only large buttons.
 */
export function BatchSecondaryActions({
  summary,
}: {
  summary: BatchSummary;
}): React.ReactElement {
  return (
    <div className="flex shrink-0 items-center gap-1.5">
      <Link
        to="/admin/orders/new"
        className={BATCH_ICON_LINK}
        aria-label="New order"
        title="New order"
      >
        <svg
          className={BATCH_ICON_CLASS}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 4v16m8-8H4"
          />
        </svg>
      </Link>
      <Link
        to={dropPath(summary.batchId)}
        className={BATCH_ICON_LINK}
        aria-label="Share store link"
        title="Share store link"
      >
        <svg
          className={BATCH_ICON_CLASS}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"
          />
        </svg>
      </Link>
      <Link
        to={stickersPath(summary.batchId)}
        className={BATCH_ICON_LINK}
        aria-label="Print stickers"
        title="Print stickers"
      >
        <svg
          className={BATCH_ICON_CLASS}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"
          />
        </svg>
      </Link>
    </div>
  );
}

/**
 * Monthly batch card: code, progress ring that advances from its previous
 * value, an "N of M packed" count that ticks, header icon shortcuts, and the
 * two big jobs (Packing / Prepare drop).
 */
export function BatchHeaderCard({
  summary,
}: BatchHeaderCardProps): React.ReactElement {
  const ratio = summary.total > 0 ? summary.packedCount / summary.total : 0;
  const percent = Math.round(ratio * 100);
  const showJobs = summary.packedCount < summary.total;

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="flex items-start gap-3">
        <ProgressRing
          value={ratio}
          animateFromZero
          size={56}
          strokeWidth={6}
          label={["Packing progress for ", summary.monthlyBatchCode].join("")}
          valueText={[
            String(summary.packedCount),
            " of ",
            String(summary.total),
            " packed",
          ].join("")}
        >
          <span className="text-xs font-semibold text-[#5f5a86]">
            <CountTick value={percent} format={(n) => `${n}%`} />
          </span>
        </ProgressRing>
        <div className="min-w-0 flex-1">
          <p className="truncate font-mono text-lg font-bold text-gray-900">
            {summary.monthlyBatchCode}
          </p>
          <p className="text-sm font-medium text-[#5f5a86]">
            <CountTick
              value={summary.packedCount}
              format={(n) => `${n} of ${summary.total} packed`}
            />
          </p>
        </div>
        <BatchSecondaryActions summary={summary} />
      </div>
      <p className="text-sm text-gray-600">
        {[
          summary.storeLabel,
          " · ",
          summary.yearMonth,
          " · ",
          String(summary.total),
          " orders · ",
          summary.readyPendingLabel,
        ].join("")}
      </p>

      {showJobs && <BatchJobButtons summary={summary} />}
    </div>
  );
}
