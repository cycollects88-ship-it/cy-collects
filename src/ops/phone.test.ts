/**
 * Phone normalization smoke tests (AGENT-02).
 */

import { normalizeMalaysiaPhone, formatPhoneForDisplay } from "./phone";
import { buildOrderConfirmedWhatsAppText } from "./whatsapp";

describe("normalizeMalaysiaPhone", () => {
  it("normalizes local and +60 forms", () => {
    expect(normalizeMalaysiaPhone("012-3456789")).toBe("60123456789");
    expect(normalizeMalaysiaPhone("+60123456789")).toBe("60123456789");
    expect(normalizeMalaysiaPhone("60 12 345 6789")).toBe("60123456789");
  });

  it("rejects empty / garbage", () => {
    expect(normalizeMalaysiaPhone("")).toBeNull();
    expect(normalizeMalaysiaPhone("abc")).toBeNull();
  });
});

describe("formatPhoneForDisplay", () => {
  it("shows local dashed form", () => {
    expect(formatPhoneForDisplay("60123456789")).toBe("012-3456789");
  });
});

describe("WA copy", () => {
  it("includes tracking URL and no QR talk", () => {
    const text = buildOrderConfirmedWhatsAppText("A7K2");
    expect(text).toContain("https://www.cycollects.com/o/A7K2");
    expect(text).toContain("Order confirmed");
    expect(text.toLowerCase()).not.toContain("qr image");
  });
});
