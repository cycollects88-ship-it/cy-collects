/**
 * Unit smoke for public tracking parsers / pickup formatting (AGENT-05).
 */

import { formatPickupLocation } from "./publicTracking";
import { isOrderStatus } from "./statusMachine";
import { ORDER_STATUS_CUSTOMER_LABELS } from "./types";

describe("public tracking helpers", () => {
  it("formats pickup location as at event or [store name] (after event)", () => {
    expect(
      formatPickupLocation("Games & Latte", "Bandar Seri Begawan", "Brunei")
    ).toBe("At event or Games & Latte (after event)");
    expect(formatPickupLocation("Games & Latte", null, "Brunei")).toBe(
      "At event or Games & Latte (after event)"
    );
    expect(formatPickupLocation("  Games & Latte  ", "  ", null)).toBe(
      "At event or Games & Latte (after event)"
    );
  });

  it("falls back cleanly when store name is empty", () => {
    expect(formatPickupLocation("   ", null, null)).toBe("At event");
  });

  it("exposes honest Packed customer label", () => {
    expect(isOrderStatus("packed")).toBe(true);
    expect(ORDER_STATUS_CUSTOMER_LABELS.packed).toBe("Packed");
    expect(ORDER_STATUS_CUSTOMER_LABELS.ready).toBe("Ready for pickup");
    expect(ORDER_STATUS_CUSTOMER_LABELS.collected).toBe("Collected");
  });
});
