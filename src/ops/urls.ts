/**
 * Production URL helpers for tracking, stickers, and WhatsApp deep links.
 */

import { PRODUCTION_SITE_ORIGIN } from "./types";

/**
 * Absolute customer tracking URL encoded in sticker QR and WA text.
 * Path locked: /o/{code} on https://www.cycollects.com
 */
export function buildTrackingUrl(
  orderCode: string,
  origin: string = PRODUCTION_SITE_ORIGIN
): string {
  const trimmed = orderCode.trim();
  if (trimmed.length === 0) {
    throw new Error("orderCode is required to build a tracking URL.");
  }
  const base = origin.replace(/\/+$/g, "");
  return `${base}/o/${encodeURIComponent(trimmed)}`;
}

/**
 * Absolute store scanner URL for a monthly batch token.
 * Path locked: /batch/{token}
 */
export function buildBatchScannerUrl(
  scannerToken: string,
  origin: string = PRODUCTION_SITE_ORIGIN
): string {
  const trimmed = scannerToken.trim();
  if (trimmed.length === 0) {
    throw new Error("scannerToken is required to build a batch scanner URL.");
  }
  const base = origin.replace(/\/+$/g, "");
  return `${base}/batch/${encodeURIComponent(trimmed)}`;
}
