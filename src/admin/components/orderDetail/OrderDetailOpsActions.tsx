import React from "react";
import { Link } from "react-router-dom";
import type { OrderStatus } from "../../../ops";

export type OrderOpsJob = "packing" | "sticker" | "drop";

/**
 * Which batch route should read as the primary thumb action for this status.
 */
export function pickPrimaryOpsJob(status: OrderStatus): OrderOpsJob {
  if (status === "confirmed" || status === "packing") {
    return "packing";
  }
  if (status === "packed" || status === "ready") {
    return "drop";
  }
  return "sticker";
}

const JOB_PRIMARY_CLASS =
  "cy-press flex min-h-[48px] w-full items-center justify-center rounded-lg bg-[#7D78A3] px-4 text-sm font-semibold text-white shadow-sm ring-2 ring-[#7D78A3]/30 ring-offset-1 hover:bg-[#5f5a86]";
const JOB_SECONDARY_CLASS =
  "cy-press flex min-h-[48px] items-center justify-center rounded-lg border border-[#7D78A3] bg-white px-3 text-sm font-semibold text-[#5f5a86] hover:bg-[#A29CBB]/20";

export interface OrderDetailOpsActionsProps {
  batchId: string;
  orderId: string;
  status: OrderStatus;
}

/**
 * Batch jumps from order detail: one primary control and two secondary,
 * ordered by how often CY needs each job at the current status.
 */
export function OrderDetailOpsActions({
  batchId,
  orderId,
  status,
}: OrderDetailOpsActionsProps): React.ReactElement {
  const primary = pickPrimaryOpsJob(status);
  const packingPath = ["/admin/batches/", batchId, "/packing"].join("");
  const stickerPath = [
    "/admin/batches/",
    batchId,
    "/stickers?orderId=",
    orderId,
  ].join("");
  const dropPath = ["/admin/batches/", batchId, "/drop"].join("");

  const jobs: ReadonlyArray<{
    key: OrderOpsJob;
    label: string;
    to: string;
  }> = [
    { key: "packing", label: "Packing", to: packingPath },
    { key: "sticker", label: "Print sticker", to: stickerPath },
    { key: "drop", label: "Prepare drop", to: dropPath },
  ];

  const primaryJob = jobs.find((job) => job.key === primary) ?? jobs[0];
  const secondaryJobs = jobs.filter((job) => job.key !== primaryJob.key);

  return (
    <nav aria-label="Order actions" className="space-y-2">
      <Link to={primaryJob.to} className={JOB_PRIMARY_CLASS}>
        {primaryJob.label}
      </Link>
      <div className="grid grid-cols-2 gap-2">
        {secondaryJobs.map((job) => (
          <Link key={job.key} to={job.to} className={JOB_SECONDARY_CLASS}>
            {job.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}

export default OrderDetailOpsActions;