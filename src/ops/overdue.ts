/**
 * Overdue unfulfilled orders (AGENT-07).
 *
 * Query definition:
 * - Fulfilled = status `collected`
 * - Clock start = `ops_orders.ready_at_drop` (set when Ready via Prepare drop / Mark ready)
 * - NOT from create time; NOT from Ready without ready_at_drop; NOT from share-link alone
 * - Overdue when ready_at_drop is set, status ≠ collected, and whole days elapsed ≥ threshold
 * - Threshold from seller_settings.overdue_threshold_days (default 30)
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Tables } from "../database.types";
import {
  fetchSellerSettings,
  normalizeOverdueThresholdDays,
} from "./sellerSettings";
import { DEFAULT_OVERDUE_THRESHOLD_DAYS } from "./types";
import type { OrderStatus } from "./types";

type OpsSupabaseClient = SupabaseClient<Database>;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** Minimal order fields needed to evaluate overdue. */
export interface OverdueCandidateOrder {
  id: string;
  code: string;
  status: string;
  ready_at_drop: string | null;
  customer_name: string;
  customer_phone: string;
  created_at: string;
  monthly_batch_id: string;
}

export interface OverdueOrderSummary {
  id: string;
  code: string;
  status: OrderStatus | string;
  customerName: string;
  customerPhone: string;
  readyAtDrop: string;
  daysSinceDrop: number;
  monthlyBatchId: string;
  monthlyBatchCode: string | null;
  storeLabel: string | null;
}

export interface OverdueQueryResult {
  thresholdDays: number;
  orders: OverdueOrderSummary[];
  evaluatedAt: string;
}

/**
 * Whole days elapsed from ready_at_drop to `now` (day granularity).
 * Uses floor of millisecond delta — partial days do not count as a full day.
 */
export function daysSinceReadyAtDrop(
  readyAtDropIso: string,
  now: Date = new Date()
): number {
  const readyMs = Date.parse(readyAtDropIso);
  if (Number.isNaN(readyMs)) {
    return 0;
  }
  const delta = now.getTime() - readyMs;
  if (delta <= 0) {
    return 0;
  }
  return Math.floor(delta / MS_PER_DAY);
}

/**
 * Pure overdue check — source of truth is ready_at_drop, not created_at.
 *
 * @returns true when unfulfilled past threshold days since drop Ready
 */
export function isOrderOverdue(
  order: Pick<OverdueCandidateOrder, "status" | "ready_at_drop">,
  thresholdDays: number,
  now: Date = new Date()
): boolean {
  const threshold = normalizeOverdueThresholdDays(thresholdDays);
  if (order.status === "collected") {
    return false;
  }
  if (order.ready_at_drop === null || order.ready_at_drop.length === 0) {
    return false;
  }
  return daysSinceReadyAtDrop(order.ready_at_drop, now) >= threshold;
}

/**
 * Filters candidates to overdue summaries (pure; no I/O).
 */
export function filterOverdueOrders(
  orders: ReadonlyArray<OverdueCandidateOrder>,
  thresholdDays: number,
  now: Date = new Date()
): OverdueOrderSummary[] {
  const threshold = normalizeOverdueThresholdDays(thresholdDays);
  const overdue: OverdueOrderSummary[] = [];

  for (const order of orders) {
    if (!isOrderOverdue(order, threshold, now)) {
      continue;
    }
    if (order.ready_at_drop === null) {
      continue;
    }
    overdue.push({
      id: order.id,
      code: order.code,
      status: order.status,
      customerName: order.customer_name,
      customerPhone: order.customer_phone,
      readyAtDrop: order.ready_at_drop,
      daysSinceDrop: daysSinceReadyAtDrop(order.ready_at_drop, now),
      monthlyBatchId: order.monthly_batch_id,
      monthlyBatchCode: null,
      storeLabel: null,
    });
  }

  overdue.sort((a, b) => b.daysSinceDrop - a.daysSinceDrop);
  return overdue;
}

type OverdueOrderQueryRow = Tables<"ops_orders"> & {
  stores: Pick<Tables<"stores">, "name" | "store_code"> | null;
  monthly_batches: Pick<
    Tables<"monthly_batches">,
    "id" | "monthly_batch_code" | "year_month"
  > | null;
};

/**
 * Loads unfulfilled orders past overdue_threshold_days since ready_at_drop.
 *
 * SQL shape (conceptual):
 *   status <> 'collected'
 *   AND ready_at_drop IS NOT NULL
 *   AND ready_at_drop <= now() - threshold days
 */
export async function fetchOverdueOrders(
  client: OpsSupabaseClient,
  options?: {
    now?: Date;
    /** Override threshold; otherwise read seller_settings (default 30). */
    thresholdDays?: number;
  }
): Promise<OverdueQueryResult> {
  const now = options?.now ?? new Date();
  let thresholdDays = DEFAULT_OVERDUE_THRESHOLD_DAYS;

  if (typeof options?.thresholdDays === "number") {
    thresholdDays = normalizeOverdueThresholdDays(options.thresholdDays);
  } else {
    const settings = await fetchSellerSettings(client);
    thresholdDays = settings.overdueThresholdDays;
  }

  const cutoffIso = new Date(
    now.getTime() - thresholdDays * MS_PER_DAY
  ).toISOString();

  const { data, error } = await client
    .from("ops_orders")
    .select(
      "*, stores ( name, store_code ), monthly_batches ( id, monthly_batch_code, year_month )"
    )
    .neq("status", "collected")
    .not("ready_at_drop", "is", null)
    .lte("ready_at_drop", cutoffIso)
    .order("ready_at_drop", { ascending: true });

  if (error) {
    throw new Error(
      ["Failed to load overdue orders: ", error.message].join("")
    );
  }

  const rows: OverdueOrderQueryRow[] = Array.isArray(data)
    ? data.map((row) => row)
    : [];

  const orders: OverdueOrderSummary[] = [];
  for (const row of rows) {
    if (row.ready_at_drop === null) {
      continue;
    }
    if (!isOrderOverdue(row, thresholdDays, now)) {
      continue;
    }
    const storeLabel =
      row.stores !== null
        ? [row.stores.name, " (", row.stores.store_code, ")"].join("")
        : null;
    orders.push({
      id: row.id,
      code: row.code,
      status: row.status,
      customerName: row.customer_name,
      customerPhone: row.customer_phone,
      readyAtDrop: row.ready_at_drop,
      daysSinceDrop: daysSinceReadyAtDrop(row.ready_at_drop, now),
      monthlyBatchId: row.monthly_batch_id,
      monthlyBatchCode: row.monthly_batches?.monthly_batch_code ?? null,
      storeLabel,
    });
  }

  orders.sort((a, b) => b.daysSinceDrop - a.daysSinceDrop);

  return {
    thresholdDays,
    orders,
    evaluatedAt: now.toISOString(),
  };
}

/**
 * Short dashboard copy for the overdue notification banner.
 */
export function formatOverdueNotificationLabel(
  overdueCount: number,
  thresholdDays: number
): string {
  if (overdueCount <= 0) {
    return "";
  }
  const orderWord = overdueCount === 1 ? "order" : "orders";
  const dayWord = thresholdDays === 1 ? "day" : "days";
  return [
    String(overdueCount),
    " unfulfilled ",
    orderWord,
    " past the ",
    String(thresholdDays),
    "-",
    dayWord,
    " threshold (clock from drop).",
  ].join("");
}
