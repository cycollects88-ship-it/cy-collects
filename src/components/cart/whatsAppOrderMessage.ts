import type { CartViewItem } from "./cartTypes";

/**
 * Builds the plain-text WhatsApp order message. The wording and layout are the
 * same as the original cart page (before the URL encoding step), so what the
 * seller receives does not change.
 *
 * @param items - The visible cart lines.
 * @param total - The cart total in BND.
 * @returns The unencoded message text.
 */
export function buildWhatsAppOrderMessage(items: CartViewItem[], total: number): string {
  const orderable = items.filter((item) => !item.unavailable);
  const parts: string[] = ["Hello! I would like to order the following items:\n\n"];

  // Products
  const productItems = orderable.filter((item) => item.type === "product");
  if (productItems.length > 0) {
    parts.push("*Products:*\n");
    productItems.forEach((item, index) => {
      parts.push(`${index + 1}. ${item.name}\n`);
      parts.push(`   Quantity: ${item.amount || 1}\n`);
      parts.push(`   Price: BND $${item.price.toLocaleString()} each\n`);
      parts.push(`   Subtotal: BND $${(item.price * (item.amount || 1)).toLocaleString()}\n\n`);
    });
  }

  // Services
  const serviceItems = orderable.filter((item) => item.type === "service");
  if (serviceItems.length > 0) {
    parts.push("*Services:*\n");
    serviceItems.forEach((item, index) => {
      parts.push(`${index + 1}. ${item.name}\n`);
      parts.push(`   Price: BND $${item.price.toLocaleString()}\n\n`);
    });
  }

  // Total and closing line
  parts.push(`*Total Amount: BND $${total.toLocaleString()}*\n\n`);
  parts.push("Please let me know the next steps. Thank you!");

  return parts.join("");
}
