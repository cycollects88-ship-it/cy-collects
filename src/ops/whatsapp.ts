/**
 * WhatsApp Web deep-link helpers (text + tracking URL only — no QR image).
 * Copy contract: doc/SESSION_ORDER_TRACKING_PLAN.md §6
 */

import { buildTrackingUrl } from "./urls";

/**
 * Builds the locked post-create WA message body.
 */
export function buildOrderConfirmedWhatsAppText(orderCode: string): string {
  const url = buildTrackingUrl(orderCode);
  return [
    "Order confirmed ✅",
    "Track here:",
    url,
    "",
    "Show this when you collect.",
  ].join("\n");
}

/**
 * Opens WhatsApp Web compose for a normalized MY phone (digits, country code 60…).
 */
export function buildWhatsAppWebUrl(normalizedPhone: string, text: string): string {
  const phone = normalizedPhone.replace(/^\+/, "");
  const params = new URLSearchParams({
    phone,
    text,
  });
  return `https://web.whatsapp.com/send?${params.toString()}`;
}

/**
 * Convenience: tracking confirm message URL for an order.
 */
export function buildOrderWhatsAppWebUrl(
  normalizedPhone: string,
  orderCode: string
): string {
  return buildWhatsAppWebUrl(
    normalizedPhone,
    buildOrderConfirmedWhatsAppText(orderCode)
  );
}
