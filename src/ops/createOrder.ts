/**
 * Manual order create for seller (AGENT-02).
 * - Reuses ops_customers by normalized phone
 * - Finds or creates MonthlyBatch for store + sale calendar month (skip empty months = create only when needed)
 * - Inserts ops_orders at confirmed, logs StatusEvent, advances into packing queue
 * - Packing photo optional; never sets status packed
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../database.types";
import {
  buildMonthlyBatchCode,
  toYearMonth,
} from "./batchCode";
import {
  buildOrderCodePrefix,
  computeNextIncrementalOrderCode,
  generateScannerToken,
} from "./orderCode";
import { normalizeMalaysiaPhone } from "./phone";
import { advanceNewOrderIntoPackingQueue } from "./transitionOrderStatus";
import { buildTrackingUrl } from "./urls";
import type { Tables } from "../database.types";

type OpsSupabaseClient = SupabaseClient<Database>;

export type OpsOrderRow = Tables<"ops_orders">;
export type OpsStoreRow = Tables<"stores">;
export type MonthlyBatchRow = Tables<"monthly_batches">;
export type OpsCustomerRow = Tables<"ops_customers">;

export interface CreateManualOrderInput {
  customerName: string;
  customerPhone: string;
  storeId: string;
  /** Sale calendar month YYYY-MM; defaults to current UTC month */
  yearMonth?: string;
  notes?: string | null;
  packingPhotoRef?: string | null;
  createdBy: string;
}

export interface CreateManualOrderResult {
  order: OpsOrderRow;
  batch: MonthlyBatchRow;
  customer: OpsCustomerRow;
  trackingUrl: string;
}

/**
 * Finds an existing guest/linked customer by phone, or creates a guest row.
 */
export async function findOrCreateCustomerByPhone(
  client: OpsSupabaseClient,
  params: { name: string; phoneNormalized: string }
): Promise<OpsCustomerRow> {
  const { data: existing, error: lookupError } = await client
    .from("ops_customers")
    .select("*")
    .eq("phone", params.phoneNormalized)
    .maybeSingle();

  if (lookupError) {
    throw new Error(["Customer lookup failed: ", lookupError.message].join(""));
  }

  if (existing) {
    const nameNeedsUpdate =
      existing.name.trim().length === 0 ||
      (params.name.trim().length > 0 && existing.name !== params.name.trim());
    if (nameNeedsUpdate && params.name.trim().length > 0) {
      const { data: updated, error: updateError } = await client
        .from("ops_customers")
        .update({
          name: params.name.trim(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", existing.id)
        .select("*")
        .maybeSingle();
      if (updateError) {
        throw new Error(["Customer update failed: ", updateError.message].join(""));
      }
      if (updated) {
        return updated;
      }
    }
    return existing;
  }

  const nowIso = new Date().toISOString();
  const { data: created, error: insertError } = await client
    .from("ops_customers")
    .insert({
      name: params.name.trim(),
      phone: params.phoneNormalized,
      created_at: nowIso,
      updated_at: nowIso,
    })
    .select("*")
    .maybeSingle();

  if (insertError || !created) {
    throw new Error(
      [
        "Customer create failed: ",
        insertError ? insertError.message : "no row returned",
      ].join("")
    );
  }
  return created;
}

/**
 * Finds the monthly batch for store + year_month, or creates one (first sale that month).
 */
export async function findOrCreateMonthlyBatch(
  client: OpsSupabaseClient,
  params: {
    storeId: string;
    storeCode: string;
    yearMonth: string;
    createdBy: string | null;
  }
): Promise<MonthlyBatchRow> {
  const { data: existing, error: lookupError } = await client
    .from("monthly_batches")
    .select("*")
    .eq("store_id", params.storeId)
    .eq("year_month", params.yearMonth)
    .maybeSingle();

  if (lookupError) {
    throw new Error(["Monthly batch lookup failed: ", lookupError.message].join(""));
  }
  if (existing) {
    return existing;
  }

  const monthlyBatchCode = buildMonthlyBatchCode(params.yearMonth, params.storeCode);
  const scannerToken = generateScannerToken();

  const { data: created, error: insertError } = await client
    .from("monthly_batches")
    .insert({
      monthly_batch_code: monthlyBatchCode,
      store_id: params.storeId,
      year_month: params.yearMonth,
      scanner_token: scannerToken,
      scanner_mode: "collected_confirm",
      created_by: params.createdBy,
    })
    .select("*")
    .maybeSingle();

  if (insertError || !created) {
    // Race: another create may have won the unique (store_id, year_month)
    const { data: raced, error: raceError } = await client
      .from("monthly_batches")
      .select("*")
      .eq("store_id", params.storeId)
      .eq("year_month", params.yearMonth)
      .maybeSingle();
    if (raceError || !raced) {
      throw new Error(
        [
          "Monthly batch create failed: ",
          insertError ? insertError.message : "no row returned",
        ].join("")
      );
    }
    return raced;
  }
  return created;
}

/**
 * Looks up existing incremental order codes for `yearMonth` and returns the next
 * sequential code (e.g. 2026120001, 2026120002, ...).
 */
async function nextIncrementalOrderCodeForMonth(
  client: OpsSupabaseClient,
  yearMonth: string
): Promise<string> {
  const prefix = buildOrderCodePrefix(yearMonth);
  const { data, error } = await client
    .from("ops_orders")
    .select("code")
    .like("code", `${prefix}%`)
    .order("code", { ascending: false })
    .limit(50);

  if (error) {
    throw new Error(["Order code sequence lookup failed: ", error.message].join(""));
  }

  const existingCodes = Array.isArray(data) ? data.map((row) => row.code) : [];
  return computeNextIncrementalOrderCode(yearMonth, existingCodes);
}

/**
 * Creates a manual ops order: confirmed → packing (via status helper), no line items.
 */
export async function createManualOrder(
  client: OpsSupabaseClient,
  input: CreateManualOrderInput
): Promise<CreateManualOrderResult> {
  const name = input.customerName.trim();
  if (name.length === 0) {
    throw new Error("Customer name is required.");
  }

  const phoneNormalized = normalizeMalaysiaPhone(input.customerPhone);
  if (!phoneNormalized) {
    throw new Error(
      "Customer phone must be a valid Malaysian mobile (e.g. 012-3456789 or +60123456789)."
    );
  }

  const { data: store, error: storeError } = await client
    .from("stores")
    .select("*")
    .eq("id", input.storeId)
    .eq("active", true)
    .maybeSingle();

  if (storeError) {
    throw new Error(["Store lookup failed: ", storeError.message].join(""));
  }
  if (!store) {
    throw new Error("Pickup store not found or inactive.");
  }

  const yearMonth =
    input.yearMonth && input.yearMonth.trim().length > 0
      ? input.yearMonth.trim()
      : toYearMonth(new Date());

  const customer = await findOrCreateCustomerByPhone(client, {
    name,
    phoneNormalized,
  });

  const batch = await findOrCreateMonthlyBatch(client, {
    storeId: store.id,
    storeCode: store.store_code,
    yearMonth,
    createdBy: input.createdBy,
  });

  const nowIso = new Date().toISOString();
  let order: OpsOrderRow | null = null;
  let lastOrderErrorMessage = "no row returned";

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const code = await nextIncrementalOrderCodeForMonth(client, yearMonth);
    const { data: inserted, error: orderError } = await client
      .from("ops_orders")
      .insert({
        code,
        tracking_key: code,
        customer_id: customer.id,
        customer_name: name,
        customer_phone: phoneNormalized,
        store_id: store.id,
        monthly_batch_id: batch.id,
        status: "confirmed",
        packing_photo_ref: input.packingPhotoRef ?? null,
        notes: input.notes && input.notes.trim().length > 0 ? input.notes.trim() : null,
        source: "manual",
        created_by: input.createdBy,
        created_at: nowIso,
        updated_at: nowIso,
      })
      .select("*")
      .maybeSingle();

    if (!orderError && inserted) {
      order = inserted;
      break;
    }

    lastOrderErrorMessage = orderError ? orderError.message : "no row returned";
    const isUniqueClash =
      orderError !== null &&
      (orderError.code === "23505" ||
        orderError.message.toLowerCase().includes("duplicate key"));
    if (!isUniqueClash) {
      break;
    }
  }

  if (!order) {
    throw new Error(["Order create failed: ", lastOrderErrorMessage].join(""));
  }

  const { error: bootstrapEventError } = await client.from("status_events").insert({
    order_id: order.id,
    from_status: null,
    to_status: "confirmed",
    actor_type: "system",
    actor_ref: input.createdBy,
    note: "Order created (manual)",
    at: nowIso,
  });

  if (bootstrapEventError) {
    throw new Error(
      [
        "Order created but confirmed StatusEvent failed: ",
        bootstrapEventError.message,
      ].join("")
    );
  }

  await advanceNewOrderIntoPackingQueue(client, {
    orderId: order.id,
    actorRef: input.createdBy,
  });

  const { data: refreshed, error: refreshError } = await client
    .from("ops_orders")
    .select("*")
    .eq("id", order.id)
    .maybeSingle();

  if (refreshError || !refreshed) {
    throw new Error(
      [
        "Order created but reload failed: ",
        refreshError ? refreshError.message : "missing row",
      ].join("")
    );
  }

  return {
    order: refreshed,
    batch,
    customer,
    trackingUrl: buildTrackingUrl(refreshed.code),
  };
}

export const LAST_USED_STORE_STORAGE_KEY = "cy-ops-last-store-id";

/**
 * Reads last-used store id from localStorage (seller create default).
 */
export function readLastUsedStoreId(): string | null {
  try {
    const value = localStorage.getItem(LAST_USED_STORE_STORAGE_KEY);
    if (!value || value.trim().length === 0) {
      return null;
    }
    return value;
  } catch {
    return null;
  }
}

/**
 * Persists last-used store id for next create default.
 */
export function writeLastUsedStoreId(storeId: string): void {
  try {
    localStorage.setItem(LAST_USED_STORE_STORAGE_KEY, storeId);
  } catch {
    // ignore quota / private mode
  }
}
