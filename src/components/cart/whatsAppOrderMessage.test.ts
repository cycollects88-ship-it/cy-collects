import { buildWhatsAppOrderMessage } from "./whatsAppOrderMessage";
import type { CartViewItem } from "./cartTypes";

const product: CartViewItem = {
  id: "c1",
  type: "product",
  productId: "p1",
  serviceId: null,
  name: "Charizard",
  price: 1200,
  amount: 2,
  image: undefined,
};

const service: CartViewItem = {
  id: "c2",
  type: "service",
  productId: null,
  serviceId: "s1",
  name: "Grading",
  price: 50,
  amount: 1,
  image: undefined,
};

describe("buildWhatsAppOrderMessage", () => {
  it("keeps the original message layout for products and services", () => {
    const message = buildWhatsAppOrderMessage([product, service], 2450);
    expect(message).toBe(
      [
        "Hello! I would like to order the following items:",
        "",
        "*Products:*",
        "1. Charizard",
        "   Quantity: 2",
        "   Price: BND $1,200 each",
        "   Subtotal: BND $2,400",
        "",
        "*Services:*",
        "1. Grading",
        "   Price: BND $50",
        "",
        "*Total Amount: BND $2,450*",
        "",
        "Please let me know the next steps. Thank you!",
      ].join("\n")
    );
  });

  it("omits sections that have no lines", () => {
    const message = buildWhatsAppOrderMessage([service], 50);
    expect(message).not.toContain("*Products:*");
    expect(message).toContain("*Services:*");
  });
});
