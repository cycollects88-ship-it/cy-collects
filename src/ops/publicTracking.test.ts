/**
 * Unit smoke for public tracking parsers / pickup formatting (AGENT-05).
 */

import { formatPickupLocation } from "./publicTracking";
import { isOrderStatus } from "./statusMachine";
import { ORDER_STATUS_CUSTOMER_LABELS } from "./types";

describe("public tracking helpers", () => {
  it("formats pickup location with store + place + country", () => {
    expect(
      formatPickupLocation("Games & Latte", "Bandar Seri Begawan", "Brunei")
    ).toBe("Games & Latte · Bandar Seri Begawan · Brunei");
  });

  it("omits empty location fragments", () => {
    expect(formatPickupLocation("Games & Latte", null, "Brunei")).toBe(
      "Games & Latte · Brunei"
    );
    expect(formatPickupLocation("Games & Latte", "  ", null)).toBe("Games & Latte");
  });

  it("exposes honest Packed customer label", () => {
    expect(isOrderStatus("packed")).toBe(true);
    expect(ORDER_STATUS_CUSTOMER_LABELS.packed).toBe("Packed");
    expect(ORDER_STATUS_CUSTOMER_LABELS.ready).toBe("Ready for pickup");
    expect(ORDER_STATUS_CUSTOMER_LABELS.collected).toBe("Collected");
  });
});
