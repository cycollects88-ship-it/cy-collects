/**
 * One cart line as the cart page shows it (a cart row joined with its product
 * or service details).
 */
export type CartViewItem = {
  /** The cart row id (stable key for rows and for the hidden-while-undoable set). */
  id: string;
  /** Whether this line is a product or a service. */
  type: "product" | "service";
  /** Product id when this is a product line, otherwise null. */
  productId: string | null;
  /** Service id when this is a service line, otherwise null. */
  serviceId: string | null;
  /** Display name. */
  name: string;
  /** Unit price in BND. */
  price: number;
  /** Quantity (at least 1). */
  amount: number;
  /** Image url, if any. */
  image: string | undefined;
  /** True when the catalog no longer offers this line (e.g. hidden service). */
  unavailable?: boolean;
};

/**
 * Formats a BND amount exactly like the original cart copy: "BND $1,200".
 *
 * @param value - Amount in BND.
 * @returns Display text.
 */
export function formatBnd(value: number): string {
  return `BND $${value.toLocaleString()}`;
}
