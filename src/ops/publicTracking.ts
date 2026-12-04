/**
 * Public order tracking helpers (AGENT-05).
 * Uses SECURITY DEFINER RPCs — anon cannot SELECT ops_orders directly.
 *
 * Dual-confirm architecture note:
 * - Soft packing-photo confirm only sets customer_confirm_at.
 * - Store Confirm (AGENT-06) remains authoritative for collected while
 *   collect_confirm_mode = store_only.
 * - When mode switches to both_required later, AGENT-06 can require
 *   customer_confirm_at without rewriting this soft-confirm path.
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "../database.types";
import { isOrderStatus } from "./statusMachine";
import {
  COLLECT_CONFIRM_MODES,
  type CollectConfirmMode,
  type OrderStatus,
} from "./types";
import { buildTrackingUrl } from "./urls";

type OpsSupabaseClient = SupabaseClient<Database>;

/** Poll interval for live-ish tracking updates (ms). */
export const TRACKING_POLL_INTERVAL_MS = 5000;

/** localStorage key for dismissible soft signup card (A). */
export const SOFT_SIGNUP_DISMISS_STORAGE_KEY = "cy-tracking-soft-signup-dismissed";

/**
 * Public-safe tracking payload returned by get_order_by_tracking_code.
 * Intentionally omits phone, notes, customer name, and line items.
 */
export interface PublicTrackingOrder {
  orderId: string;
  code: string;
  status: OrderStatus;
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
  /** Absolute tracking URL for QR encoding. */
  trackingUrl: string;
}

export type SoftConfirmResult =
  | { ok: true; code: string; status: "ready"; customerConfirmAt: string }
  | { ok: false; error: "invalid_code" | "not_found" | "not_ready" | "unknown"; status?: OrderStatus };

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
 * Parses the SECURITY DEFINER RPC jsonb into a typed public tracking model.
 */
function parsePublicTrackingPayload(raw: Json): PublicTrackingOrder | null {
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
    return null;
  }

  const record = raw as { [key: string]: Json | undefined };
  const code = readJsonString(record.code);
  const statusRaw = readJsonString(record.status);
  const monthlyBatchCode = readJsonString(record.monthly_batch_code);
  const yearMonth = readJsonString(record.year_month);
  const storeName = readJsonString(record.store_name);
  const orderId = readJsonString(record.order_id);
  const updatedAt = readJsonString(record.updated_at);
  const modeRaw = readJsonString(record.collect_confirm_mode);

  if (
    code === null ||
    statusRaw === null ||
    !isOrderStatus(statusRaw) ||
    monthlyBatchCode === null ||
    yearMonth === null ||
    storeName === null ||
    orderId === null ||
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
    trackingUrl: buildTrackingUrl(code),
  };
}

/**
 * Fetches one order for the public tracking page by exact code.
 * Returns null when the code is unknown or the RPC returns empty.
 */
export async function fetchPublicTrackingOrder(
  client: OpsSupabaseClient,
  code: string
): Promise<PublicTrackingOrder | null> {
  const trimmed = code.trim();
  if (trimmed.length === 0) {
    return null;
  }

  const { data, error } = await client.rpc("get_order_by_tracking_code", {
    p_code: trimmed,
  });

  if (error) {
    throw new Error(["Failed to load tracking order: ", error.message].join(""));
  }

  if (data === null || data === undefined) {
    return null;
  }

  return parsePublicTrackingPayload(data);
}

/**
 * Soft packing-photo confirm for a Ready order.
 * Sets customer_confirm_at only — never advances status to collected.
 */
export async function recordCustomerPackingPhotoConfirm(
  client: OpsSupabaseClient,
  code: string
): Promise<SoftConfirmResult> {
  const trimmed = code.trim();
  if (trimmed.length === 0) {
    return { ok: false, error: "invalid_code" };
  }

  const { data, error } = await client.rpc("record_customer_packing_photo_confirm", {
    p_code: trimmed,
  });

  if (error) {
    throw new Error(["Soft confirm failed: ", error.message].join(""));
  }

  if (data === null || typeof data !== "object" || Array.isArray(data)) {
    return { ok: false, error: "unknown" };
  }

  const record = data as { [key: string]: Json | undefined };
  const okValue = record.ok;

  if (okValue === true) {
    const confirmedAt = readJsonString(record.customer_confirm_at);
    const confirmedCode = readJsonString(record.code);
    if (confirmedAt === null || confirmedCode === null) {
      return { ok: false, error: "unknown" };
    }
    return {
      ok: true,
      code: confirmedCode,
      status: "ready",
      customerConfirmAt: confirmedAt,
    };
  }

  const errorCode = readJsonString(record.error);
  if (errorCode === "invalid_code" || errorCode === "not_found" || errorCode === "not_ready") {
    const statusRaw = readJsonString(record.status);
    return {
      ok: false,
      error: errorCode,
      status: statusRaw !== null && isOrderStatus(statusRaw) ? statusRaw : undefined,
    };
  }

  return { ok: false, error: "unknown" };
}

/**
 * Formats pickup location for customer display (store name + optional place).
 */
export function formatPickupLocation(
  storeName: string,
  storeLocation: string | null,
  storeCountry: string | null
): string {
  const parts: string[] = [storeName];
  if (storeLocation !== null && storeLocation.trim().length > 0) {
    parts.push(storeLocation.trim());
  }
  if (storeCountry !== null && storeCountry.trim().length > 0) {
    parts.push(storeCountry.trim());
  }
  return parts.join(" · ");
}

/**
 * Reads whether the soft signup card was dismissed (session-global for v1).
 */
export function readSoftSignupDismissed(): boolean {
  if (typeof window === "undefined") {
    return false;
  }
  try {
    return window.localStorage.getItem(SOFT_SIGNUP_DISMISS_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

/**
 * Persists soft signup dismiss so the card stays hidden on refresh.
 */
export function writeSoftSignupDismissed(): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(SOFT_SIGNUP_DISMISS_STORAGE_KEY, "1");
  } catch {
    // Ignore quota / private-mode failures — card can reappear.
  }
}
