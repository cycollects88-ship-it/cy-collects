/**
 * Prepare drop / Mark ready + Share store link helpers (AGENT-04).
 * Ready-at-drop timestamps start the overdue clock (AGENT-07).
 * Unpacked goods rule (CY decision): any unpacked orders (confirmed / packing)
 * remaining during Prepare drop are automatically moved to the next month's batch.
 * Batch scanner token lives until all orders collected (not 48h).
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Tables } from "../database.types";
import { getNextYearMonth } from "./batchCode";
import { findOrCreateMonthlyBatch } from "./createOrder";
import { listUnpackedsInBatch, type PackingOrderRow } from "./packingProgress";
import { isOrderStatus } from "./statusMachine";
import { transitionOrderStatus } from "./transitionOrderStatus";
import {
  StatusTransitionError,
  type OrderStatus,
  type TransitionOrderStatusResult,
} from "./types";
import { buildBatchScannerUrl } from "./urls";

type OpsSupabaseClient = SupabaseClient<Database>;

/** Note written on StatusEvents when unpacked orders auto-move to the next batch. */
export const UNPACKEDS_MOVED_NEXT_BATCH_NOTE =
  "Auto-moved unpacked order to next batch";

/** Note for packed → ready during Prepare drop. */
export const PREPARE_DROP_READY_NOTE = "Prepare drop / Mark ready";

export type DropOrderRow = Pick<
  Tables<"ops_orders">,
  "id" | "code" | "status" | "customer_name" | "created_at" | "monthly_batch_id"
>;

export interface NextBatchContext {
  storeId: string;
  storeCode: string;
  currentYearMonth: string;
}

export interface MovedUnpackedOrder {
  orderId: string;
  code: string;
  nextBatchId: string;
  nextBatchCode: string;
}

export interface BatchFulfillmentProgress {
  batchId: string;
  total: number;
  packingCount: number;
  packedCount: number;
  readyCount: number;
  collectedCount: number;
  /** Orders not yet ready or collected (still in seller handoff path). */
  pendingCount: number;
  /** Human copy e.g. "Ready 8 / Pending 4" */
  readyPendingLabel: string;
  /** True when every order is collected (link should close). */
  allCollected: boolean;
}

export interface PrepareDropPartition {
  unpackeds: DropOrderRow[];
  packedAwaitingReady: DropOrderRow[];
  alreadyReadyOrBeyond: DropOrderRow[];
  skipped: DropOrderRow[];
}

export interface PrepareDropResult {
  unpackedsMovedToNextBatch: MovedUnpackedOrder[];
  nextBatch: { id: string; monthlyBatchCode: string; yearMonth: string } | null;
  packedMarkedReady: TransitionOrderStatusResult[];
  failed: Array<{ orderId: string; message: string }>;
}

export interface BatchShareInfo {
  batchId: string;
  monthlyBatchCode: string;
  yearMonth: string;
  scannerToken: string;
  scannerUrl: string;
  closedAt: string | null;
  /** closed_at set OR all orders collected (derived). */
  isClosed: boolean;
  allCollected: boolean;
}

/**
 * Counts ready / pending / collected for seller month-batch cards.
 */
export function computeBatchFulfillmentProgress(
  batchId: string,
  orders: ReadonlyArray<{ status: string }>
): BatchFulfillmentProgress {
  let packingCount = 0;
  let packedCount = 0;
  let readyCount = 0;
  let collectedCount = 0;

  for (const order of orders) {
    if (!isOrderStatus(order.status)) {
      continue;
    }
    const status: OrderStatus = order.status;
    if (status === "packing" || status === "confirmed") {
      packingCount += 1;
    } else if (status === "packed") {
      packedCount += 1;
    } else if (status === "ready") {
      readyCount += 1;
    } else if (status === "collected") {
      collectedCount += 1;
    }
  }

  const total = orders.length;
  const pendingCount = Math.max(0, total - readyCount - collectedCount);
  const allCollected = total > 0 && collectedCount === total;

  return {
    batchId,
    total,
    packingCount,
    packedCount,
    readyCount,
    collectedCount,
    pendingCount,
    readyPendingLabel: formatReadyPendingLabel(readyCount, pendingCount),
    allCollected,
  };
}

/** Where a batch sits on the seller's Packing > Packed > Ready path. */
export interface DropStage {
  /** 0 = Packing, 1 = Packed (or partly ready), 2 = Ready. Drives the stepper fill. */
  index: 0 | 1 | 2;
  /** Short chip text for the stage. */
  label: string;
}

/**
 * Derives the batch stage chip and stepper position from fulfillment counts.
 * Display only: it never gates a transition.
 * - 2 Ready: at least one order and nothing left packing or packed.
 * - 1 Packed: nothing is still packing but packed orders wait, or some orders
 *   are already ready while others remain ("Partly ready").
 * - 0 Packing: orders are still being packed.
 */
export function computeDropStage(progress: BatchFulfillmentProgress): DropStage {
  const waiting = progress.packingCount + progress.packedCount;
  if (progress.total > 0 && waiting === 0) {
    return { index: 2, label: "Ready" };
  }
  if (progress.readyCount > 0 || progress.collectedCount > 0) {
    return { index: 1, label: "Partly ready" };
  }
  if (progress.packingCount === 0 && progress.packedCount > 0) {
    return { index: 1, label: "Packed" };
  }
  return { index: 0, label: "Packing" };
}

/**
 * Calm notice for unpacked orders that will auto-move to the next monthly batch.
 */
export function formatUnpackedRolloverNotice(
  count: number,
  nextBatchCode: string
): string {
  const safe = Math.max(0, Math.floor(count));
  return [
    String(safe),
    safe === 1 ? " unpacked bag" : " unpacked bags",
    " will automatically move to ",
    nextBatchCode,
    " when you mark ready.",
  ].join("");
}

/**
 * Builds "Ready X / Pending Y" seller copy (month framing, not "today's drop").
 */
export function formatReadyPendingLabel(
  readyCount: number,
  pendingCount: number
): string {
  return [
    "Ready ",
    String(Math.max(0, readyCount)),
    " / Pending ",
    String(Math.max(0, pendingCount)),
  ].join("");
}

/**
 * Partitions orders for Prepare drop:
 * - unpackeds = confirmed or packing (will auto-move to next monthly batch)
 * - packedAwaitingReady = packed (will be marked ready)
 * - alreadyReadyOrBeyond = ready or collected
 */
export function partitionOrdersForPrepareDrop(
  orders: ReadonlyArray<DropOrderRow>
): PrepareDropPartition {
  const unpackeds: DropOrderRow[] = [];
  const packedAwaitingReady: DropOrderRow[] = [];
  const alreadyReadyOrBeyond: DropOrderRow[] = [];
  const skipped: DropOrderRow[] = [];

  for (const order of orders) {
    if (!isOrderStatus(order.status)) {
      skipped.push(order);
      continue;
    }
    if (order.status === "packing" || order.status === "confirmed") {
      unpackeds.push(order);
    } else if (order.status === "packed") {
      packedAwaitingReady.push(order);
    } else if (order.status === "ready" || order.status === "collected") {
      alreadyReadyOrBeyond.push(order);
    } else {
      skipped.push(order);
    }
  }

  return {
    unpackeds,
    packedAwaitingReady,
    alreadyReadyOrBeyond,
    skipped,
  };
}

/**
 * Loads all orders in a monthly batch for drop UI.
 */
export async function listOrdersInBatchForDrop(
  client: OpsSupabaseClient,
  batchId: string
): Promise<DropOrderRow[]> {
  if (batchId.trim().length === 0) {
    throw new Error("batchId is required to list drop orders.");
  }

  const { data, error } = await client
    .from("ops_orders")
    .select("id, code, status, customer_name, created_at, monthly_batch_id")
    .eq("monthly_batch_id", batchId)
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error(
      ["Failed to list batch orders for drop: ", error.message].join("")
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

/**
 * Marks one packed order ready with ready_at_drop (overdue clock).
 */
export async function markOrderReadyAtDrop(
  client: OpsSupabaseClient,
  params: {
    orderId: string;
    actorRef: string | null;
    note?: string | null;
  }
): Promise<TransitionOrderStatusResult> {
  if (params.orderId.trim().length === 0) {
    throw new StatusTransitionError("INVALID_INPUT", "orderId is required.");
  }

  return transitionOrderStatus(client, {
    orderId: params.orderId,
    toStatus: "ready",
    actor: {
      actorType: "seller",
      actorRef: params.actorRef,
    },
    note: params.note ?? PREPARE_DROP_READY_NOTE,
    markReadyAtDrop: true,
  });
}

/**
 * Moves unpacked orders to the next calendar month's batch for the same store,
 * keeping their current unpacked status and logging an audit StatusEvent.
 */
export async function moveUnpackedOrdersToNextBatch(
  client: OpsSupabaseClient,
  params: {
    orders: ReadonlyArray<DropOrderRow>;
    nextBatchContext: NextBatchContext;
    actorRef: string | null;
  }
): Promise<{
  moved: MovedUnpackedOrder[];
  nextBatch: { id: string; monthlyBatchCode: string; yearMonth: string } | null;
  failed: Array<{ orderId: string; message: string }>;
}> {
  if (params.orders.length === 0) {
    return { moved: [], nextBatch: null, failed: [] };
  }

  const nextYearMonth = getNextYearMonth(params.nextBatchContext.currentYearMonth);
  const nextBatchRow = await findOrCreateMonthlyBatch(client, {
    storeId: params.nextBatchContext.storeId,
    storeCode: params.nextBatchContext.storeCode,
    yearMonth: nextYearMonth,
    createdBy: params.actorRef,
  });

  const nextBatch = {
    id: nextBatchRow.id,
    monthlyBatchCode: nextBatchRow.monthly_batch_code,
    yearMonth: nextBatchRow.year_month,
  };

  const moved: MovedUnpackedOrder[] = [];
  const failed: Array<{ orderId: string; message: string }> = [];

  for (const order of params.orders) {
    try {
      const nowIso = new Date().toISOString();
      const { error: updateError } = await client
        .from("ops_orders")
        .update({
          monthly_batch_id: nextBatch.id,
          updated_at: nowIso,
        })
        .eq("id", order.id);

      if (updateError) {
        failed.push({
          orderId: order.id,
          message: updateError.message,
        });
        continue;
      }

      if (isOrderStatus(order.status)) {
        await client.from("status_events").insert({
          order_id: order.id,
          from_status: order.status,
          to_status: order.status,
          actor_type: "seller",
          actor_ref: params.actorRef,
          note: `${UNPACKEDS_MOVED_NEXT_BATCH_NOTE} (${nextBatch.monthlyBatchCode})`,
          at: nowIso,
        });
      }

      moved.push({
        orderId: order.id,
        code: order.code,
        nextBatchId: nextBatch.id,
        nextBatchCode: nextBatch.monthlyBatchCode,
      });
    } catch (err) {
      failed.push({
        orderId: order.id,
        message: formatDropError(err),
      });
    }
  }

  return { moved, nextBatch, failed };
}

/**
 * Runs Prepare drop:
 * - packed → ready (StatusEvent + ready_at_drop)
 * - unpacked (confirmed / packing) → automatically moved to next month's batch
 * Does not change already ready / collected.
 */
export async function prepareDropForOrders(
  client: OpsSupabaseClient,
  params: {
    orders: ReadonlyArray<DropOrderRow>;
    actorRef: string | null;
    nextBatchContext?: NextBatchContext;
  }
): Promise<PrepareDropResult> {
  const partition = partitionOrdersForPrepareDrop(params.orders);

  const unpackedsMovedToNextBatch: MovedUnpackedOrder[] = [];
  let nextBatch: PrepareDropResult["nextBatch"] = null;
  const packedMarkedReady: TransitionOrderStatusResult[] = [];
  const failed: PrepareDropResult["failed"] = [];

  if (partition.unpackeds.length > 0) {
    if (!params.nextBatchContext) {
      throw new StatusTransitionError(
        "INVALID_INPUT",
        "nextBatchContext is required to auto-move unpacked orders to the next batch."
      );
    }
    const rollover = await moveUnpackedOrdersToNextBatch(client, {
      orders: partition.unpackeds,
      nextBatchContext: params.nextBatchContext,
      actorRef: params.actorRef,
    });
    unpackedsMovedToNextBatch.push(...rollover.moved);
    nextBatch = rollover.nextBatch;
    failed.push(...rollover.failed);
  }

  for (const order of partition.packedAwaitingReady) {
    try {
      const result = await markOrderReadyAtDrop(client, {
        orderId: order.id,
        actorRef: params.actorRef,
        note: PREPARE_DROP_READY_NOTE,
      });
      packedMarkedReady.push(result);
    } catch (err) {
      failed.push({
        orderId: order.id,
        message: formatDropError(err),
      });
    }
  }

  return { unpackedsMovedToNextBatch, nextBatch, packedMarkedReady, failed };
}

/**
 * Prepare drop for an entire monthly batch (marks packed orders ready and
 * auto-moves any unpacked orders to the next month's batch).
 */
export async function prepareDropForBatch(
  client: OpsSupabaseClient,
  params: {
    batchId: string;
    actorRef: string | null;
    /** When set, only these packed order ids are marked ready; unpackeds still roll over if included. */
    includeOrderIds?: ReadonlyArray<string>;
  }
): Promise<PrepareDropResult> {
  const { data: batchRow, error: batchError } = await client
    .from("monthly_batches")
    .select("id, store_id, year_month, stores ( store_code )")
    .eq("id", params.batchId)
    .maybeSingle();

  if (batchError || !batchRow) {
    throw new Error(
      batchError
        ? ["Failed to load batch for drop: ", batchError.message].join("")
        : ["Monthly batch not found: ", params.batchId].join("")
    );
  }

  const storesRaw = batchRow.stores;
  const storeCode =
    storesRaw !== null &&
    typeof storesRaw === "object" &&
    "store_code" in storesRaw
      ? String(storesRaw.store_code)
      : "";

  const allOrders = await listOrdersInBatchForDrop(client, params.batchId);
  const includeSet =
    params.includeOrderIds === undefined
      ? null
      : new Set(params.includeOrderIds);

  const included = allOrders.filter((order) => {
    if (includeSet !== null && !includeSet.has(order.id)) {
      return false;
    }
    return (
      order.status === "confirmed" ||
      order.status === "packing" ||
      order.status === "packed"
    );
  });

  return prepareDropForOrders(client, {
    orders: included,
    actorRef: params.actorRef,
    nextBatchContext:
      storeCode.length > 0
        ? {
            storeId: batchRow.store_id,
            storeCode,
            currentYearMonth: batchRow.year_month,
          }
        : undefined,
  });
}

/**
 * Re-exports unpackeds list for drop gate (AGENT-03 helper).
 */
export async function loadUnpackedsForDropGate(
  client: OpsSupabaseClient,
  batchId: string
): Promise<PackingOrderRow[]> {
  return listUnpackedsInBatch(client, batchId);
}

/**
 * True when closed_at is set (scanner must refuse further collects).
 */
export function isBatchClosedByTimestamp(
  closedAt: string | null | undefined
): boolean {
  return typeof closedAt === "string" && closedAt.trim().length > 0;
}

/**
 * Derived closed: all orders collected (even if closed_at not yet written).
 */
export function isBatchDerivedClosed(
  progress: BatchFulfillmentProgress
): boolean {
  return progress.allCollected;
}

/**
 * Sets monthly_batches.closed_at when every order is collected.
 * Idempotent if already closed. Call after store Confirm (AGENT-06) or seller sync.
 * Link lifetime = fulfillment-based, not 48h.
 */
export async function closeMonthlyBatchIfAllCollected(
  client: OpsSupabaseClient,
  batchId: string
): Promise<{ closed: boolean; closedAt: string | null; alreadyClosed: boolean }> {
  if (batchId.trim().length === 0) {
    throw new Error("batchId is required to close a monthly batch.");
  }

  const { data: batch, error: batchError } = await client
    .from("monthly_batches")
    .select("id, closed_at")
    .eq("id", batchId)
    .maybeSingle();

  if (batchError) {
    throw new Error(
      ["Failed to load monthly batch: ", batchError.message].join("")
    );
  }
  if (!batch) {
    throw new Error(["Monthly batch not found: ", batchId].join(""));
  }

  if (isBatchClosedByTimestamp(batch.closed_at)) {
    return {
      closed: true,
      closedAt: batch.closed_at,
      alreadyClosed: true,
    };
  }

  const orders = await listOrdersInBatchForDrop(client, batchId);
  const progress = computeBatchFulfillmentProgress(batchId, orders);

  if (!progress.allCollected) {
    return { closed: false, closedAt: null, alreadyClosed: false };
  }

  const nowIso = new Date().toISOString();
  const { error: updateError } = await client
    .from("monthly_batches")
    .update({ closed_at: nowIso })
    .eq("id", batchId)
    .is("closed_at", null);

  if (updateError) {
    throw new Error(
      ["Failed to close monthly batch: ", updateError.message].join("")
    );
  }

  return { closed: true, closedAt: nowIso, alreadyClosed: false };
}

/**
 * Loads share-link info for a monthly batch (unguessable token → /batch/{token}).
 * Does not create tokens — token is set on first sale that month (AGENT-02).
 */
export async function fetchBatchShareInfo(
  client: OpsSupabaseClient,
  batchId: string
): Promise<BatchShareInfo> {
  if (batchId.trim().length === 0) {
    throw new Error("batchId is required for share info.");
  }

  const { data: batch, error: batchError } = await client
    .from("monthly_batches")
    .select("id, monthly_batch_code, year_month, scanner_token, closed_at")
    .eq("id", batchId)
    .maybeSingle();

  if (batchError) {
    throw new Error(
      ["Failed to load batch share info: ", batchError.message].join("")
    );
  }
  if (!batch) {
    throw new Error(["Monthly batch not found: ", batchId].join(""));
  }

  const orders = await listOrdersInBatchForDrop(client, batchId);
  const progress = computeBatchFulfillmentProgress(batchId, orders);
  const closedByTs = isBatchClosedByTimestamp(batch.closed_at);
  const derivedClosed = isBatchDerivedClosed(progress);

  return {
    batchId: batch.id,
    monthlyBatchCode: batch.monthly_batch_code,
    yearMonth: batch.year_month,
    scannerToken: batch.scanner_token,
    scannerUrl: buildBatchScannerUrl(batch.scanner_token),
    closedAt: batch.closed_at,
    isClosed: closedByTs || derivedClosed,
    allCollected: progress.allCollected,
  };
}

/**
 * Copies text to clipboard when available (seller Share store link).
 */
export async function copyTextToClipboard(text: string): Promise<boolean> {
  const trimmed = text.trim();
  if (trimmed.length === 0) {
    return false;
  }

  if (
    typeof navigator !== "undefined" &&
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === "function"
  ) {
    try {
      await navigator.clipboard.writeText(trimmed);
      return true;
    } catch {
      return fallbackCopyText(trimmed);
    }
  }

  return fallbackCopyText(trimmed);
}

/**
 * Formats StatusTransitionError / Error for prepare-drop failure rows.
 */
function formatDropError(err: unknown): string {
  if (err instanceof StatusTransitionError) {
    return err.message;
  }
  if (err instanceof Error) {
    return err.message;
  }
  return "Prepare drop failed.";
}

/**
 * Legacy execCommand fallback when Clipboard API is unavailable.
 */
function fallbackCopyText(text: string): boolean {
  if (typeof document === "undefined") {
    return false;
  }

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "true");
  textarea.style.position = "fixed";
  textarea.style.left = "-9999px";
  document.body.appendChild(textarea);
  textarea.select();

  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }

  document.body.removeChild(textarea);
  return ok;
}
