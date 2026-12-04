/**
 * Guest→account attach by phone only (AGENT-08 / plan §2.12 D1).
 * Historical guest ops_customers (+ matching orders) link to auth.uid() when the
 * signed-in user provides the same Malaysian phone. Mismatched / owned phones
 * never steal another account's history.
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "../database.types";
import { normalizeMalaysiaPhone } from "./phone";
import { isOrderStatus } from "./statusMachine";
import type { OrderStatus } from "./types";

type OpsSupabaseClient = SupabaseClient<Database>;

/** Failure codes from attach_guest_customer_by_phone. */
export type GuestAttachError =
  | "not_authenticated"
  | "invalid_phone"
  | "phone_owned"
  | "unknown";

export type GuestAttachResult =
  | {
      ok: true;
      customerId: string;
      phone: string;
      ordersRelinked: number;
      alreadyLinked: boolean;
    }
  | { ok: false; error: GuestAttachError };

/** One linked order for the signed-in customer account. */
export interface LinkedCustomerOrder {
  orderId: string;
  code: string;
  status: OrderStatus;
  customerName: string;
  customerPhone: string;
  monthlyBatchCode: string;
  yearMonth: string;
  storeName: string;
  createdAt: string;
  updatedAt: string;
  trackingUrlPath: string;
}

/**
 * Narrows Json to a string or null.
 */
function readJsonString(value: Json | undefined): string | null {
  if (typeof value === "string") {
    return value;
  }
  return null;
}

/**
 * Narrows Json to a finite number or null.
 */
function readJsonNumber(value: Json | undefined): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  return null;
}

/**
 * Human copy for attach failures (register / profile).
 */
export function describeGuestAttachError(error: GuestAttachError): string {
  switch (error) {
    case "not_authenticated":
      return "Sign in to save past orders to your account.";
    case "invalid_phone":
      return "Enter a valid Malaysian mobile (e.g. 012-3456789 or +60123456789).";
    case "phone_owned":
      return "That phone is already linked to another account. Use the phone from your guest orders.";
    default:
      return "Could not link past orders by phone. Try again.";
  }
}

/**
 * Attaches historical guest customer + orders to the current auth user by phone only.
 * Safe to call repeatedly (idempotent when already linked to self).
 */
export async function attachGuestOrdersByPhone(
  client: OpsSupabaseClient,
  phoneRaw: string
): Promise<GuestAttachResult> {
  const normalized = normalizeMalaysiaPhone(phoneRaw);
  if (normalized === null) {
    return { ok: false, error: "invalid_phone" };
  }

  const { data, error } = await client.rpc("attach_guest_customer_by_phone", {
    p_phone: normalized,
  });

  if (error) {
    return { ok: false, error: "unknown" };
  }

  if (data === null || typeof data !== "object" || Array.isArray(data)) {
    return { ok: false, error: "unknown" };
  }

  const record = data as { [key: string]: Json | undefined };
  const okFlag = record.ok === true;
  if (!okFlag) {
    const errCode = readJsonString(record.error);
    if (
      errCode === "not_authenticated" ||
      errCode === "invalid_phone" ||
      errCode === "phone_owned"
    ) {
      return { ok: false, error: errCode };
    }
    return { ok: false, error: "unknown" };
  }

  const customerId = readJsonString(record.customer_id);
  const phone = readJsonString(record.phone);
  const ordersRelinked = readJsonNumber(record.orders_relinked);
  if (customerId === null || phone === null || ordersRelinked === null) {
    return { ok: false, error: "unknown" };
  }

  return {
    ok: true,
    customerId,
    phone,
    ordersRelinked,
    alreadyLinked: record.already_linked === true,
  };
}

/**
 * Lists orders linked to the signed-in account (after phone attach).
 */
export async function listLinkedCustomerOrders(
  client: OpsSupabaseClient
): Promise<LinkedCustomerOrder[]> {
  const { data, error } = await client.rpc("list_linked_customer_orders");
  if (error || data === null || !Array.isArray(data)) {
    return [];
  }

  const orders: LinkedCustomerOrder[] = [];
  for (const entry of data) {
    if (entry === null || typeof entry !== "object" || Array.isArray(entry)) {
      continue;
    }
    const record = entry as { [key: string]: Json | undefined };
    const orderId = readJsonString(record.order_id);
    const code = readJsonString(record.code);
    const statusRaw = readJsonString(record.status);
    const customerName = readJsonString(record.customer_name);
    const customerPhone = readJsonString(record.customer_phone);
    const monthlyBatchCode = readJsonString(record.monthly_batch_code);
    const yearMonth = readJsonString(record.year_month);
    const storeName = readJsonString(record.store_name);
    const createdAt = readJsonString(record.created_at);
    const updatedAt = readJsonString(record.updated_at);
    const trackingUrlPath = readJsonString(record.tracking_url_path);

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
      createdAt === null ||
      updatedAt === null ||
      trackingUrlPath === null
    ) {
      continue;
    }

    orders.push({
      orderId,
      code,
      status: statusRaw,
      customerName,
      customerPhone,
      monthlyBatchCode,
      yearMonth,
      storeName,
      createdAt,
      updatedAt,
      trackingUrlPath,
    });
  }

  return orders;
}

/**
 * Builds the soft-signup register path with optional tracking return context.
 */
export function buildSoftSignupRegisterPath(orderCode: string | null): string {
  const params = new URLSearchParams();
  params.set("from", "tracking");
  if (orderCode !== null && orderCode.trim().length > 0) {
    params.set("code", orderCode.trim());
  }
  return ["/register?", params.toString()].join("");
}
