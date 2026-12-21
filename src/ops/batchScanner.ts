/**
 * Public batch scanner helpers for /batch/{token} (AGENT-06).
 * Uses SECURITY DEFINER RPCs — anon cannot SELECT monthly_batches / ops_orders.
 *
 * Flow: open link → scan sticker QR → show order + packing photo (status stays
 * ready) → Confirm below detail → ready→collected (actor_type=batch) → simple
 * store success. Customer branded thank-you lives on /o/{code} (AGENT-05/08).
 *
 * Dual-confirm architecture:
 * - v1 store_only: Confirm is authoritative for collected.
 * - both_required later: RPC refuses when customer_confirm_at is null.
 * - Soft confirm path (AGENT-05) is unchanged.
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "../database.types";
import {
  isBatchClosedByTimestamp,
  type BatchFulfillmentProgress,
} from "./batchDrop";
import { isOrderStatus } from "./statusMachine";
import {
  COLLECT_CONFIRM_MODES,
  PRODUCTION_SITE_ORIGIN,
  type CollectConfirmMode,
  type OrderStatus,
} from "./types";

type OpsSupabaseClient = SupabaseClient<Database>;

/** Simple store success copy — NOT branded thank-you / no handwriting. */
export const STORE_COLLECT_SUCCESS_MESSAGE = "Collected - done";

/** Length of the "Next scan" auto-return countdown after a collect (ms). */
export const STORE_AUTO_RETURN_MS = 3000;

/**
 * Ignore a camera re-detect of the same payload that just failed for this long
 * (ms), so a code left in view does not re-buzz or flicker the message.
 */
export const STORE_REPEAT_FAIL_SUPPRESS_MS = 6000;

/**
 * Computes the auto-return countdown state from elapsed time.
 * Pure so it can be unit tested without timers.
 *
 * @param elapsedMs - Milliseconds since the countdown started (negative or NaN clamps to 0).
 * @param totalMs - Total countdown length in ms (non-positive means already finished).
 * @returns Fraction elapsed 0..1, whole seconds left (rounded up), and a done flag.
 */
export function computeAutoReturnState(
  elapsedMs: number,
  totalMs: number
): { fraction: number; secondsLeft: number; done: boolean } {
  // Guard against bad input: a non-positive total is treated as instantly done.
  if (!Number.isFinite(totalMs) || totalMs <= 0) {
    return { fraction: 1, secondsLeft: 0, done: true };
  }
  const safeElapsed = Number.isFinite(elapsedMs) ? Math.max(0, elapsedMs) : 0;
  const fraction = Math.min(1, safeElapsed / totalMs);
  const remainingMs = Math.max(0, totalMs - safeElapsed);
  return {
    fraction,
    secondsLeft: Math.ceil(remainingMs / 1000),
    done: fraction >= 1,
  };
}

/**
 * True when a camera re-detect should be skipped because the very same payload
 * failed a moment ago (code still in front of the lens).
 *
 * @param lastFail - The last failed payload and its timestamp, or null.
 * @param raw - The newly detected payload.
 * @param nowMs - Current time in ms.
 */
export function shouldSuppressRepeatFailure(
  lastFail: { raw: string; at: number } | null,
  raw: string,
  nowMs: number
): boolean {
  if (lastFail === null) {
    return false;
  }
  return lastFail.raw === raw && nowMs - lastFail.at < STORE_REPEAT_FAIL_SUPPRESS_MS;
}

/** Shown when the monthly link is closed (scan or confirm refused). */
export const BATCH_CLOSED_SCAN_MESSAGE =
  "This month's link is closed - ask CY for a new one";

/** Note written on StatusEvent by confirm RPC (mirrored for tests / docs). */
export const STORE_CONFIRM_NOTE = "Store Confirm handoff";

/**
 * Batch header returned by get_batch_by_scanner_token.
 */
export interface BatchScannerBatch {
  batchId: string;
  monthlyBatchCode: string;
  yearMonth: string;
  closedAt: string | null;
  isClosed: boolean;
  allCollected: boolean;
  storeName: string;
  storeCode: string;
  storeLocation: string | null;
  storeCountry: string | null;
  totalCount: number;
  readyCount: number;
  collectedCount: number;
  collectConfirmMode: CollectConfirmMode;
}

/**
 * Order detail shown after a successful scan (batch-scoped).
 * Includes counter handoff fields; omits seller notes / line items.
 */
export interface BatchScannerOrder {
  orderId: string;
  code: string;
  status: OrderStatus;
  customerName: string;
  customerPhone: string;
  packingPhotoRef: string | null;
  monthlyBatchCode: string;
  yearMonth: string;
  storeName: string;
  storeLocation: string | null;
  storeCountry: string | null;
  customerConfirmAt: string | null;
  storeConfirmAt: string | null;
  updatedAt: string;
  collectConfirmMode: CollectConfirmMode;
}

/** Scan lookup failure codes (graceful fail — wrong batch / unknown). */
export type BatchScanLookupError =
  | "invalid_token"
  | "invalid_code"
  | "not_found"
  | "wrong_batch"
  | "unknown";

export type BatchScanLookupResult =
  | { ok: true; order: BatchScannerOrder; batchClosed: boolean }
  | { ok: false; error: BatchScanLookupError };

export type BatchCollectResult =
  | {
      ok: true;
      code: string;
      orderId: string;
      fromStatus: "ready";
      toStatus: "collected";
      statusEventId: string;
      storeConfirmAt: string;
      batchClosed: boolean;
      closedAt: string | null;
      collectedCount: number;
      totalCount: number;
      collectConfirmMode: CollectConfirmMode;
    }
  | {
      ok: false;
      error:
        | "invalid_token"
        | "invalid_code"
        | "not_found"
        | "wrong_batch"
        | "batch_closed"
        | "already_collected"
        | "not_ready"
        | "customer_confirm_required"
        | "write_failed"
        | "unknown";
      status?: OrderStatus;
      collectConfirmMode?: CollectConfirmMode;
    };

/**
 * Type guard for CollectConfirmMode string values.
 */
function isCollectConfirmMode(value: string): value is CollectConfirmMode {
  return (COLLECT_CONFIRM_MODES as ReadonlyArray<string>).includes(value);
}

/**
 * Narrows a Json object into a string field or null.
 */
function readJsonString(value: Json | undefined): string | null {
  if (typeof value === "string") {
    return value;
  }
  return null;
}

/**
 * Narrows a Json value into a finite number, else null.
 */
function readJsonNumber(value: Json | undefined): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  return null;
}

/**
 * Narrows a Json value into a boolean, else null.
 */
function readJsonBoolean(value: Json | undefined): boolean | null {
  if (typeof value === "boolean") {
    return value;
  }
  return null;
}

/**
 * Formats year_month (YYYY-MM) for store UI, e.g. "December 2026".
 */
export function formatYearMonthLabel(yearMonth: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(yearMonth.trim());
  if (match === null) {
    return yearMonth;
  }
  const yearRaw = match[1];
  const monthRaw = match[2];
  if (yearRaw === undefined || monthRaw === undefined) {
    return yearMonth;
  }
  const year = Number(yearRaw);
  const monthIndex = Number(monthRaw) - 1;
  if (!Number.isFinite(year) || monthIndex < 0 || monthIndex > 11) {
    return yearMonth;
  }
  const date = new Date(Date.UTC(year, monthIndex, 1));
  return new Intl.DateTimeFormat("en-GB", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

/**
 * Extracts a public order code from sticker QR text, tracking URL, or raw code.
 * Sticker QR encodes absolute https://www.cycollects.com/o/{code}.
 */
export function extractOrderCodeFromScan(raw: string): string | null {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return null;
  }

  // Absolute or relative tracking URL: .../o/{code}
  const urlMatch = /\/o\/([A-Za-z0-9_-]{4,32})(?:[/?#]|$)/i.exec(trimmed);
  if (urlMatch !== null) {
    const fromUrl = urlMatch[1];
    if (fromUrl !== undefined) {
      return fromUrl.toUpperCase();
    }
  }

  // Bare production origin + path without relying on URL constructor failures
  const originPrefix = `${PRODUCTION_SITE_ORIGIN}/o/`;
  if (trimmed.toLowerCase().startsWith(originPrefix.toLowerCase())) {
    const after = trimmed.slice(originPrefix.length).split(/[/?#]/)[0];
    if (after !== undefined && /^[A-Za-z0-9_-]{4,32}$/.test(after)) {
      return after.toUpperCase();
    }
  }

  // Raw order code typed / pasted
  if (/^[A-Za-z0-9_-]{4,32}$/.test(trimmed)) {
    return trimmed.toUpperCase();
  }

  return null;
}

/**
 * Human copy for scan membership / resolve failures.
 */
export function describeBatchScanError(error: BatchScanLookupError): string {
  switch (error) {
    case "wrong_batch":
      return "This order is not in this month's batch.";
    case "not_found":
      return "No order found for that QR / code.";
    case "invalid_code":
      return "That QR / code does not look like a CY Collects order.";
    case "invalid_token":
      return "This store link is invalid.";
    default:
      return "Could not resolve that scan. Try again or enter the order code.";
  }
}

/**
 * Human copy for Confirm failures (store UI — keep functional, not branded).
 */
export function describeBatchCollectError(result: Extract<BatchCollectResult, { ok: false }>): string {
  switch (result.error) {
    case "batch_closed":
      return BATCH_CLOSED_SCAN_MESSAGE;
    case "already_collected":
      return "This order is already collected.";
    case "not_ready":
      return "This order is not ready for pickup yet.";
    case "wrong_batch":
      return "This order is not in this month's batch.";
    case "customer_confirm_required":
      return "Ask the customer to confirm their order photo on the tracking link first.";
    case "not_found":
      return "Order not found.";
    case "invalid_token":
      return "This store link is invalid.";
    case "invalid_code":
      return "Invalid order code.";
    case "write_failed":
      return "Could not record handoff. Try again.";
    default:
      return "Could not record handoff. Try again.";
  }
}

/**
 * True when Confirm may run for the scanned order (status ready, batch open).
 * Does not hard-block future both_required — UI can still show Confirm; RPC enforces.
 */
export function canConfirmStoreCollect(
  order: BatchScannerOrder,
  batchClosed: boolean
): boolean {
  if (batchClosed) {
    return false;
  }
  return order.status === "ready";
}

/**
 * Parses get_batch_by_scanner_token jsonb into a typed batch header.
 */
function parseBatchPayload(raw: Json): BatchScannerBatch | null {
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
    return null;
  }

  const record = raw as { [key: string]: Json | undefined };
  const batchId = readJsonString(record.batch_id);
  const monthlyBatchCode = readJsonString(record.monthly_batch_code);
  const yearMonth = readJsonString(record.year_month);
  const storeName = readJsonString(record.store_name);
  const storeCode = readJsonString(record.store_code);
  const totalCount = readJsonNumber(record.total_count);
  const readyCount = readJsonNumber(record.ready_count);
  const collectedCount = readJsonNumber(record.collected_count);
  const isClosed = readJsonBoolean(record.is_closed);
  const allCollected = readJsonBoolean(record.all_collected);
  const modeRaw = readJsonString(record.collect_confirm_mode);

  if (
    batchId === null ||
    monthlyBatchCode === null ||
    yearMonth === null ||
    storeName === null ||
    storeCode === null ||
    totalCount === null ||
    readyCount === null ||
    collectedCount === null ||
    isClosed === null ||
    allCollected === null
  ) {
    return null;
  }

  const collectConfirmMode: CollectConfirmMode =
    modeRaw !== null && isCollectConfirmMode(modeRaw) ? modeRaw : "store_only";

  return {
    batchId,
    monthlyBatchCode,
    yearMonth,
    closedAt: readJsonString(record.closed_at),
    isClosed,
    allCollected,
    storeName,
    storeCode,
    storeLocation: readJsonString(record.store_location),
    storeCountry: readJsonString(record.store_country),
    totalCount,
    readyCount,
    collectedCount,
    collectConfirmMode,
  };
}

/**
 * Parses the nested order object from get_batch_order_for_scan.
 */
function parseScannerOrder(raw: Json): BatchScannerOrder | null {
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
    return null;
  }

  const record = raw as { [key: string]: Json | undefined };
  const orderId = readJsonString(record.order_id);
  const code = readJsonString(record.code);
  const statusRaw = readJsonString(record.status);
  const customerName = readJsonString(record.customer_name);
  const customerPhone = readJsonString(record.customer_phone);
  const monthlyBatchCode = readJsonString(record.monthly_batch_code);
  const yearMonth = readJsonString(record.year_month);
  const storeName = readJsonString(record.store_name);
  const updatedAt = readJsonString(record.updated_at);
  const modeRaw = readJsonString(record.collect_confirm_mode);

  if (
    orderId === null ||
    code === null ||
    statusRaw === null ||
    !isOrderStatus(statusRaw) ||
    customerName === null ||
    customerPhone === null ||
    monthlyBatchCode === null ||
    yearMonth === null ||
    storeName === null ||
    updatedAt === null
  ) {
    return null;
  }

  const collectConfirmMode: CollectConfirmMode =
    modeRaw !== null && isCollectConfirmMode(modeRaw) ? modeRaw : "store_only";

  return {
    orderId,
    code,
    status: statusRaw,
    customerName,
    customerPhone,
    packingPhotoRef: readJsonString(record.packing_photo_ref),
    monthlyBatchCode,
    yearMonth,
    storeName,
    storeLocation: readJsonString(record.store_location),
    storeCountry: readJsonString(record.store_country),
    customerConfirmAt: readJsonString(record.customer_confirm_at),
    storeConfirmAt: readJsonString(record.store_confirm_at),
    updatedAt,
    collectConfirmMode,
  };
}

/**
 * Loads the monthly batch for a public scanner token.
 * Returns null when the token is unknown / malformed.
 */
export async function fetchBatchByScannerToken(
  client: OpsSupabaseClient,
  token: string
): Promise<BatchScannerBatch | null> {
  const trimmed = token.trim();
  if (trimmed.length < 16) {
    return null;
  }

  const { data, error } = await client.rpc("get_batch_by_scanner_token", {
    p_token: trimmed,
  });

  if (error) {
    throw new Error(["Failed to load batch scanner link: ", error.message].join(""));
  }

  if (data === null || data === undefined) {
    return null;
  }

  return parseBatchPayload(data);
}

/**
 * Resolves a scanned sticker / typed code against THIS batch only.
 * Does not change order status (scan stays ready until Confirm).
 */
export async function lookupBatchOrderForScan(
  client: OpsSupabaseClient,
  token: string,
  scanText: string
): Promise<BatchScanLookupResult> {
  const tokenTrimmed = token.trim();
  const code = extractOrderCodeFromScan(scanText);

  if (tokenTrimmed.length < 16) {
    return { ok: false, error: "invalid_token" };
  }
  if (code === null) {
    return { ok: false, error: "invalid_code" };
  }

  const { data, error } = await client.rpc("get_batch_order_for_scan", {
    p_token: tokenTrimmed,
    p_code: code,
  });

  if (error) {
    throw new Error(["Failed to resolve scanned order: ", error.message].join(""));
  }

  if (data === null || typeof data !== "object" || Array.isArray(data)) {
    return { ok: false, error: "unknown" };
  }

  const record = data as { [key: string]: Json | undefined };
  if (record.ok === true) {
    const order = parseScannerOrder(record.order ?? null);
    const batchClosed = readJsonBoolean(record.batch_closed);
    if (order === null || batchClosed === null) {
      return { ok: false, error: "unknown" };
    }
    return { ok: true, order, batchClosed };
  }

  const errorCode = readJsonString(record.error);
  if (
    errorCode === "invalid_token" ||
    errorCode === "invalid_code" ||
    errorCode === "not_found" ||
    errorCode === "wrong_batch"
  ) {
    return { ok: false, error: errorCode };
  }

  return { ok: false, error: "unknown" };
}

/**
 * Store Confirm below order detail → ready→collected via RPC (actor_type=batch).
 * Also closes the monthly batch when every order is collected.
 */
export async function confirmBatchOrderCollected(
  client: OpsSupabaseClient,
  token: string,
  orderCode: string
): Promise<BatchCollectResult> {
  const tokenTrimmed = token.trim();
  const code = extractOrderCodeFromScan(orderCode);

  if (tokenTrimmed.length < 16) {
    return { ok: false, error: "invalid_token" };
  }
  if (code === null) {
    return { ok: false, error: "invalid_code" };
  }

  const { data, error } = await client.rpc("confirm_batch_order_collected", {
    p_token: tokenTrimmed,
    p_code: code,
  });

  if (error) {
    throw new Error(["Store confirm failed: ", error.message].join(""));
  }

  if (data === null || typeof data !== "object" || Array.isArray(data)) {
    return { ok: false, error: "unknown" };
  }

  const record = data as { [key: string]: Json | undefined };

  if (record.ok === true) {
    const confirmedCode = readJsonString(record.code);
    const orderId = readJsonString(record.order_id);
    const statusEventId = readJsonString(record.status_event_id);
    const storeConfirmAt = readJsonString(record.store_confirm_at);
    const batchClosed = readJsonBoolean(record.batch_closed);
    const collectedCount = readJsonNumber(record.collected_count);
    const totalCount = readJsonNumber(record.total_count);
    const modeRaw = readJsonString(record.collect_confirm_mode);

    if (
      confirmedCode === null ||
      orderId === null ||
      statusEventId === null ||
      storeConfirmAt === null ||
      batchClosed === null ||
      collectedCount === null ||
      totalCount === null
    ) {
      return { ok: false, error: "unknown" };
    }

    const collectConfirmMode: CollectConfirmMode =
      modeRaw !== null && isCollectConfirmMode(modeRaw) ? modeRaw : "store_only";

    return {
      ok: true,
      code: confirmedCode,
      orderId,
      fromStatus: "ready",
      toStatus: "collected",
      statusEventId,
      storeConfirmAt,
      batchClosed,
      closedAt: readJsonString(record.closed_at),
      collectedCount,
      totalCount,
      collectConfirmMode,
    };
  }

  const errorCode = readJsonString(record.error);
  const statusRaw = readJsonString(record.status);
  const modeRaw = readJsonString(record.collect_confirm_mode);
  const allowedErrors = [
    "invalid_token",
    "invalid_code",
    "not_found",
    "wrong_batch",
    "batch_closed",
    "already_collected",
    "not_ready",
    "customer_confirm_required",
    "write_failed",
  ] as const;

  type CollectError = (typeof allowedErrors)[number];
  const isAllowed = (value: string): value is CollectError =>
    (allowedErrors as ReadonlyArray<string>).includes(value);

  if (errorCode !== null && isAllowed(errorCode)) {
    return {
      ok: false,
      error: errorCode,
      status: statusRaw !== null && isOrderStatus(statusRaw) ? statusRaw : undefined,
      collectConfirmMode:
        modeRaw !== null && isCollectConfirmMode(modeRaw) ? modeRaw : undefined,
    };
  }

  return { ok: false, error: "unknown" };
}

/**
 * Convenience: whether a BatchScannerBatch should refuse further collects.
 * Combines closed_at + derived all-collected (AGENT-04 helpers).
 */
export function isScannerBatchClosed(batch: BatchScannerBatch): boolean {
  if (batch.isClosed || batch.allCollected) {
    return true;
  }
  return isBatchClosedByTimestamp(batch.closedAt);
}

/**
 * Builds a lightweight fulfillment snapshot from the batch header counts.
 * Useful for progress copy without listing every order id to anon.
 */
export function batchHeaderToProgress(
  batch: BatchScannerBatch
): Pick<
  BatchFulfillmentProgress,
  "total" | "readyCount" | "collectedCount" | "allCollected"
> {
  return {
    total: batch.totalCount,
    readyCount: batch.readyCount,
    collectedCount: batch.collectedCount,
    allCollected: batch.allCollected,
  };
}
