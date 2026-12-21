/**
 * Packing progress helper smoke tests (AGENT-03).
 */

import {
  computePackingProgress,
  formatPackedProgressLabel,
  isStatusPackedOrBeyond,
  isStatusUnpackeds,
} from "./packingProgress";
import { buildStickerIdentity } from "./sticker";

describe("packing progress", () => {
  it("counts packed-or-beyond for Packed X of N", () => {
    const progress = computePackingProgress("batch-1", [
      { status: "packing" },
      { status: "packing" },
      { status: "packed" },
      { status: "ready" },
      { status: "collected" },
    ]);
    expect(progress.total).toBe(5);
    expect(progress.packedCount).toBe(3);
    expect(progress.packingCount).toBe(2);
    expect(progress.label).toBe("Packed 3 of 5 - 2 left");
  });

  it("formats complete batch without left clause", () => {
    expect(formatPackedProgressLabel(4, 4)).toBe("Packed 4 of 4");
  });

  it("recognizes unpackeds vs packed-or-beyond", () => {
    expect(isStatusUnpackeds("packing")).toBe(true);
    expect(isStatusUnpackeds("packed")).toBe(false);
    expect(isStatusPackedOrBeyond("packed")).toBe(true);
    expect(isStatusPackedOrBeyond("ready")).toBe(true);
    expect(isStatusPackedOrBeyond("packing")).toBe(false);
  });
});

describe("sticker identity", () => {
  it("includes brand, order code, batch id, and tracking URL only", () => {
    const sticker = buildStickerIdentity({
      orderCode: "ABC123",
      monthlyBatchCode: "DEC26GAL",
    });
    expect(sticker.brandName).toBe("CY Collects");
    expect(sticker.orderCode).toBe("ABC123");
    expect(sticker.monthlyBatchCode).toBe("DEC26GAL");
    expect(sticker.trackingUrl).toBe("https://www.cycollects.com/o/ABC123");
    expect(Object.keys(sticker).sort()).toEqual(
      ["brandName", "monthlyBatchCode", "orderCode", "trackingUrl"].sort()
    );
  });
});
