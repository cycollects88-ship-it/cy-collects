/**
 * Seller settings helpers (AGENT-07).
 * Singleton `seller_settings` row — overdue_threshold_days default 30 (day granularity).
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Tables } from "../database.types";
import { DEFAULT_OVERDUE_THRESHOLD_DAYS } from "./types";

type OpsSupabaseClient = SupabaseClient<Database>;

export type SellerSettingsRow = Tables<"seller_settings">;

export interface SellerSettingsSnapshot {
  id: string;
  overdueThresholdDays: number;
  collectConfirmMode: SellerSettingsRow["collect_confirm_mode"];
  updatedAt: string;
  updatedBy: string | null;
}

/**
 * Normalizes a raw threshold to a positive integer day count.
 * Falls back to DEFAULT_OVERDUE_THRESHOLD_DAYS (30) when unset / invalid.
 */
export function normalizeOverdueThresholdDays(
  raw: number | null | undefined
): number {
  if (typeof raw !== "number" || Number.isNaN(raw) || !Number.isFinite(raw)) {
    return DEFAULT_OVERDUE_THRESHOLD_DAYS;
  }
  const floored = Math.floor(raw);
  if (floored < 1) {
    return DEFAULT_OVERDUE_THRESHOLD_DAYS;
  }
  return floored;
}

/**
 * Validates a user-entered threshold (settings form).
 * Returns an error message or null when valid.
 */
export function validateOverdueThresholdDaysInput(
  raw: string
): string | null {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return "Enter a number of days.";
  }
  const parsed = Number(trimmed);
  if (!Number.isInteger(parsed)) {
    return "Use a whole number of days.";
  }
  if (parsed < 1) {
    return "Threshold must be at least 1 day.";
  }
  if (parsed > 3650) {
    return "Threshold must be 3650 days or fewer.";
  }
  return null;
}

/**
 * Maps a DB row to a typed snapshot, applying the 30-day default when needed.
 */
export function toSellerSettingsSnapshot(
  row: SellerSettingsRow
): SellerSettingsSnapshot {
  return {
    id: row.id,
    overdueThresholdDays: normalizeOverdueThresholdDays(
      row.overdue_threshold_days
    ),
    collectConfirmMode: row.collect_confirm_mode,
    updatedAt: row.updated_at,
    updatedBy: row.updated_by,
  };
}

/**
 * Loads the singleton seller settings row.
 * If no row exists, returns an in-memory default (threshold 30) without inventing product.
 */
export async function fetchSellerSettings(
  client: OpsSupabaseClient
): Promise<SellerSettingsSnapshot> {
  const { data, error } = await client
    .from("seller_settings")
    .select("*")
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new Error(
      ["Failed to load seller settings: ", error.message].join("")
    );
  }

  if (data === null) {
    return {
      id: "",
      overdueThresholdDays: DEFAULT_OVERDUE_THRESHOLD_DAYS,
      collectConfirmMode: "store_only",
      updatedAt: new Date(0).toISOString(),
      updatedBy: null,
    };
  }

  return toSellerSettingsSnapshot(data);
}

/**
 * Updates overdue_threshold_days on the singleton settings row.
 * Creates a seed row if none exists (migration not applied / empty).
 */
export async function updateOverdueThresholdDays(
  client: OpsSupabaseClient,
  params: {
    overdueThresholdDays: number;
    updatedBy: string | null;
  }
): Promise<SellerSettingsSnapshot> {
  if (
    !Number.isInteger(params.overdueThresholdDays) ||
    params.overdueThresholdDays < 1
  ) {
    throw new Error(
      "overdue_threshold_days must be an integer >= 1 (default 30)."
    );
  }
  const days = params.overdueThresholdDays;

  const existing = await fetchSellerSettings(client);
  const nowIso = new Date().toISOString();

  if (existing.id.length === 0) {
    const { data: inserted, error: insertError } = await client
      .from("seller_settings")
      .insert({
        overdue_threshold_days: days,
        collect_confirm_mode: "store_only",
        updated_at: nowIso,
        updated_by: params.updatedBy,
      })
      .select("*")
      .single();

    if (insertError || inserted === null) {
      throw new Error(
        [
          "Failed to create seller settings: ",
          insertError !== null ? insertError.message : "no row returned",
        ].join("")
      );
    }

    return toSellerSettingsSnapshot(inserted);
  }

  const { data: updated, error: updateError } = await client
    .from("seller_settings")
    .update({
      overdue_threshold_days: days,
      updated_at: nowIso,
      updated_by: params.updatedBy,
    })
    .eq("id", existing.id)
    .select("*")
    .single();

  if (updateError || updated === null) {
    throw new Error(
      [
        "Failed to update overdue threshold: ",
        updateError !== null ? updateError.message : "no row returned",
      ].join("")
    );
  }

  return toSellerSettingsSnapshot(updated);
}
