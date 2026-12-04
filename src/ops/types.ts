/**
 * Shared domain types for CY Collects order-tracking ops (AGENT-01).
 * Contract: doc/SESSION_ORDER_TRACKING_PLAN.md §2.2 / §2.6
 */

/** Locked status machine — no awaiting_confirm. */
export const ORDER_STATUSES = [
  "confirmed",
  "packing",
  "packed",
  "ready",
  "collected",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

/** Customer-facing labels (honest Packed). */
export const ORDER_STATUS_CUSTOMER_LABELS: Record<OrderStatus, string> = {
  confirmed: "Confirmed",
  packing: "Packing",
  packed: "Packed",
  ready: "Ready for pickup",
  collected: "Collected",
};

/** Who performed a status transition. */
export const STATUS_ACTOR_TYPES = [
  "seller",
  "batch",
  "system",
  "customer",
] as const;

export type StatusActorType = (typeof STATUS_ACTOR_TYPES)[number];

/**
 * Dual-confirm architecture hook.
 * v1: store_only authoritative for collected; both_required possible later.
 */
export const COLLECT_CONFIRM_MODES = ["store_only", "both_required"] as const;

export type CollectConfirmMode = (typeof COLLECT_CONFIRM_MODES)[number];

/** Order intake source — manual only in v1. */
export const ORDER_SOURCES = ["manual"] as const;

export type OrderSource = (typeof ORDER_SOURCES)[number];

/** Legal single-step edges in the status machine. */
export const LEGAL_STATUS_TRANSITIONS: ReadonlyArray<readonly [OrderStatus, OrderStatus]> = [
  ["confirmed", "packing"],
  ["packing", "packed"],
  ["packed", "ready"],
  ["ready", "collected"],
];

/**
 * Actor payload for StatusEvent writer.
 * actor_ref examples: seller auth user id, monthly_batch id, "system:create".
 */
export interface StatusActor {
  actorType: StatusActorType;
  actorRef?: string | null;
}

/**
 * Options for a single status transition.
 * Unpackeds gate: call twice (packing→packed, then packed→ready) with separate notes.
 */
export interface TransitionOrderStatusOptions {
  orderId: string;
  toStatus: OrderStatus;
  actor: StatusActor;
  note?: string | null;
  /**
   * When true and toStatus is ready, sets ops_orders.ready_at_drop = now()
   * (overdue clock start — Prepare drop / Mark ready). AGENT-04 should pass this.
   */
  markReadyAtDrop?: boolean;
  /**
   * When true and toStatus is collected, sets ops_orders.store_confirm_at = now().
   * AGENT-06 store Confirm should pass this.
   */
  markStoreConfirm?: boolean;
  /**
   * Soft customer packing-photo confirm timestamp (does not change status alone).
   * Reserved for dual-confirm / AGENT-05 soft verify.
   */
  markCustomerConfirm?: boolean;
}

/** Result of a successful transition (order row + event row ids). */
export interface TransitionOrderStatusResult {
  orderId: string;
  fromStatus: OrderStatus;
  toStatus: OrderStatus;
  statusEventId: string;
  updatedAt: string;
}

/** Typed error for illegal or failed transitions. */
export class StatusTransitionError extends Error {
  readonly code: "ILLEGAL_TRANSITION" | "ORDER_NOT_FOUND" | "WRITE_FAILED" | "INVALID_INPUT";

  constructor(
    code: StatusTransitionError["code"],
    message: string
  ) {
    super(message);
    this.name = "StatusTransitionError";
    this.code = code;
  }
}

/** Production site base — tracking / sticker / WA URLs. */
export const PRODUCTION_SITE_ORIGIN = "https://www.cycollects.com";

/** Default overdue threshold (days) — SellerSettings seed. */
export const DEFAULT_OVERDUE_THRESHOLD_DAYS = 30;

/** Seed store code for Games & Latte, Brunei. */
export const SEED_STORE_CODE = "TAY";

/** Seed store display name. */
export const SEED_STORE_NAME = "Games & Latte";
