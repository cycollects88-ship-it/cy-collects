/**
 * Status machine validators for CY Collects ops orders.
 * Legal path: confirmed → packing → packed → ready → collected
 * Unpackeds gate uses sequential legal steps (packing→packed, packed→ready) —
 * not a silent illegal jump. No force-override for illegal jumps in v1.
 */

import {
  LEGAL_STATUS_TRANSITIONS,
  ORDER_STATUSES,
  type OrderStatus,
} from "./types";

/**
 * Type guard for OrderStatus string values.
 */
export function isOrderStatus(value: string): value is OrderStatus {
  return (ORDER_STATUSES as ReadonlyArray<string>).includes(value);
}

/**
 * Returns true when from→to is a single legal edge.
 */
export function isLegalTransition(from: OrderStatus, to: OrderStatus): boolean {
  return LEGAL_STATUS_TRANSITIONS.some(
    ([edgeFrom, edgeTo]) => edgeFrom === from && edgeTo === to
  );
}

/**
 * Returns the single next status after `from`, or null at terminal collected.
 */
export function getNextStatus(from: OrderStatus): OrderStatus | null {
  const edge = LEGAL_STATUS_TRANSITIONS.find(([edgeFrom]) => edgeFrom === from);
  if (!edge) {
    return null;
  }
  return edge[1];
}

/**
 * Builds a clear error message for an illegal jump (no force-override in v1).
 */
export function describeIllegalTransition(from: OrderStatus, to: OrderStatus): string {
  const next = getNextStatus(from);
  if (next === null) {
    return [
      "Illegal status transition: \"",
      from,
      "\" → \"",
      to,
      "\". Status \"",
      from,
      "\" is terminal; no further transitions are allowed in v1.",
    ].join("");
  }
  return [
    "Illegal status transition: \"",
    from,
    "\" → \"",
    to,
    "\". Only \"",
    from,
    "\" → \"",
    next,
    "\" is allowed. Unpackeds must advance as separate legal steps ",
    "(packing→packed, then packed→ready), not as a single illegal jump. ",
    "Seller force-override is not available in v1.",
  ].join("");
}

/**
 * Asserts a transition is legal; throws Error with a clear message otherwise.
 */
export function assertLegalTransition(from: OrderStatus, to: OrderStatus): void {
  if (!isLegalTransition(from, to)) {
    throw new Error(describeIllegalTransition(from, to));
  }
}
