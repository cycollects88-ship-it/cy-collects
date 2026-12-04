/**
 * Sticker identity helpers (AGENT-03 / Q6).
 * Sticker shows: brand + large order ID + monthly batch id + QR(tracking URL).
 * Not on sticker: customer name, line items, store badge.
 */

import { buildTrackingUrl } from "./urls";

/** Brand name printed on stickers. */
export const STICKER_BRAND_NAME = "CY Collects";

export interface StickerIdentity {
  brandName: string;
  orderCode: string;
  monthlyBatchCode: string;
  /** Absolute tracking URL encoded in the QR */
  trackingUrl: string;
}

/**
 * Builds sticker identity fields for print (no PII / items / store badge).
 */
export function buildStickerIdentity(params: {
  orderCode: string;
  monthlyBatchCode: string;
}): StickerIdentity {
  const orderCode = params.orderCode.trim();
  const monthlyBatchCode = params.monthlyBatchCode.trim();
  if (orderCode.length === 0) {
    throw new Error("orderCode is required for sticker identity.");
  }
  if (monthlyBatchCode.length === 0) {
    throw new Error("monthlyBatchCode is required for sticker identity.");
  }
  return {
    brandName: STICKER_BRAND_NAME,
    orderCode,
    monthlyBatchCode,
    trackingUrl: buildTrackingUrl(orderCode),
  };
}

/** Print scope for batch sticker sheets. */
export type StickerPrintScope = "all" | "remaining";

/**
 * Type guard for sticker print scope query values.
 */
export function isStickerPrintScope(value: string): value is StickerPrintScope {
  return value === "all" || value === "remaining";
}
