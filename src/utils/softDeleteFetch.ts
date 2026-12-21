import type { PostgrestError } from "@supabase/supabase-js";

/** Postgres undefined_column when deleted_at has not been migrated yet. */
export function isMissingDeletedAtColumn(error: PostgrestError | null): boolean {
  return error?.code === "42703";
}

/**
 * Filters rows to those not soft-deleted. Rows without deleted_at count as visible.
 */
export function rowIsVisible<T extends { deleted_at?: string | null }>(row: T): boolean {
  return row.deleted_at === null || row.deleted_at === undefined;
}