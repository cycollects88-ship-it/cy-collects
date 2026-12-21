/**
 * Packing progress helpers for a monthly batch (AGENT-03).
 * "Packed X of N" counts orders at status ≥ packed (packed | ready | collected).
 * Unpackeds = still status packing (Mark packed target set).
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Tables } from "../database.types";
import { isOrderStatus } from "./statusMachine";
import type { OrderStatus } from "./types";

type OpsSupabaseClient = SupabaseClient<Database>;

/** Statuses that count as packed (or further along) for progress UX. */
const PACKED_OR_BEYOND: ReadonlyArray<OrderStatus> = [
  "packed",
  "ready",
  "collected",
];

export type PackingOrderRow = Pick<
  Tables<"ops_orders">,
  "id" | "code" | "status" | "customer_name" | "created_at" | "monthly_batch_id"
>;

export interface BatchPackingProgress {
  batchId: string;
  total: number;
  packedCount: number;
  packingCount: number;
  /** Human copy e.g. "Packed 8 of 12 — 4 left" */
  label: string;
}

/**
 * True when status is packed, ready, or collected (progress numerator).
 */
export function isStatusPackedOrBeyond(status: string): boolean {
  if (!isOrderStatus(status)) {
    return false;
  }
  return PACKED_OR_BEYOND.includes(status);
}

/**
 * True when order is still in packing queue (Mark packed eligible).
 */
export function isStatusUnpackeds(status: string): boolean {
  return status === "packing";
}

/**
 * Builds "Packed X of N — Y left" copy for seller surfaces.
 */
export function formatPackedProgressLabel(
  packedCount: number,
  total: number
): string {
  const safePacked = Math.max(0, packedCount);
  const safeTotal = Math.max(0, total);
  const left = Math.max(0, safeTotal - safePacked);
  if (safeTotal === 0) {
    return "Packed 0 of 0";
  }
  if (left === 0) {
    return ["Packed ", String(safePacked), " of ", String(safeTotal)].join("");
  }
  return [
    "Packed ",
    String(safePacked),
    " of ",
    String(safeTotal),
    " - ",
    String(left),
    " left",
  ].join("");
}

/**
 * Computes packing progress from an in-memory order list for one batch.
 */
export function computePackingProgress(
  batchId: string,
  orders: ReadonlyArray<{ status: string }>
): BatchPackingProgress {
  const total = orders.length;
  let packedCount = 0;
  let packingCount = 0;
  for (const order of orders) {
    if (isStatusPackedOrBeyond(order.status)) {
      packedCount += 1;
    }
    if (isStatusUnpackeds(order.status)) {
      packingCount += 1;
    }
  }
  return {
    batchId,
    total,
    packedCount,
    packingCount,
    label: formatPackedProgressLabel(packedCount, total),
  };
}

/**
 * Loads packing progress for a monthly batch from Supabase.
 */
export async function fetchBatchPackingProgress(
  client: OpsSupabaseClient,
  batchId: string
): Promise<BatchPackingProgress> {
  if (batchId.trim().length === 0) {
    throw new Error("batchId is required for packing progress.");
  }

  const { data, error } = await client
    .from("ops_orders")
    .select("status")
    .eq("monthly_batch_id", batchId);

  if (error) {
    throw new Error(
      ["Failed to load packing progress: ", error.message].join("")
    );
  }

  const rows = Array.isArray(data) ? data : [];
  return computePackingProgress(batchId, rows);
}

/**
 * Lists orders still in packing for a batch (AGENT-04 unpackeds gate input).
 */
export async function listUnpackedsInBatch(
  client: OpsSupabaseClient,
  batchId: string
): Promise<PackingOrderRow[]> {
  if (batchId.trim().length === 0) {
    throw new Error("batchId is required to list unpackeds.");
  }

  const { data, error } = await client
    .from("ops_orders")
    .select("id, code, status, customer_name, created_at, monthly_batch_id")
    .eq("monthly_batch_id", batchId)
    .eq("status", "packing")
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error(
      ["Failed to list unpackeds: ", error.message].join("")
    );
  }

  if (!Array.isArray(data)) {
    return [];
  }

  return data.map((row) => ({
    id: row.id,
    code: row.code,
    status: row.status,
    customer_name: row.customer_name,
    created_at: row.created_at,
    monthly_batch_id: row.monthly_batch_id,
  }));
}
