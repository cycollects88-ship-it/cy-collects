/**
 * Shared empty-state / error copy for ops, tracking, and batch scanner (AGENT-08).
 * Keep functional and product-accurate — no invented features.
 */

/** Seller order list when there are no ops orders yet. */
export const SELLER_ORDERS_EMPTY = {
  title: "No orders yet",
  body: "Create a manual order for this month's batch. Weeks in the same month share one batch.",
  cta: "New order",
} as const;

/** Packing page when every packing-status order is already packed. */
export const PACKING_ALL_PACKED = {
  title: "All packing orders are packed",
  body: "Packed progress is saved. Next: Prepare drop / Mark ready, then Share store link.",
} as const;

/** Packing / drop when the monthly batch id is missing or inaccessible. */
export const BATCH_NOT_FOUND = {
  title: "Monthly batch not found",
  body: "Open Orders and pick this month's batch again, or create an order for that store and month.",
} as const;

/** Public tracking `/o/{code}` — unknown or malformed code. */
export const TRACKING_NOT_FOUND = {
  title: "Order not found",
  body: "Check the link from WhatsApp, or ask CY for a fresh tracking URL. Tracking works without an account.",
} as const;

/** Public tracking load failure (network / RPC). */
export const TRACKING_LOAD_ERROR = {
  title: "Could not load order",
} as const;

/** Store scanner `/batch/{token}` — missing or malformed token. */
export const BATCH_LINK_INVALID = {
  title: "Store link invalid",
  body: "This monthly batch link is missing or malformed. Ask CY for a fresh Share store link.",
} as const;

/** Store scanner — batch header failed to load. */
export const BATCH_LINK_LOAD_ERROR = {
  title: "Could not open link",
} as const;

/** Store scanner — all orders collected; link is fulfillment-closed. */
export const BATCH_LINK_CLOSED = {
  title: "Batch link closed",
  bodyPrefix: "All orders in",
  bodySuffix: "are collected. This store link can no longer record handoffs.",
} as const;

/**
 * Builds closed-batch body with the monthly batch code inline.
 */
export function formatBatchLinkClosedBody(monthlyBatchCode: string): string {
  return [
    BATCH_LINK_CLOSED.bodyPrefix,
    " ",
    monthlyBatchCode,
    " ",
    BATCH_LINK_CLOSED.bodySuffix,
  ].join("");
}
