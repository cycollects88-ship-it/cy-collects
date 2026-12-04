/**
 * Unit smoke for batch scanner parse / confirm helpers (AGENT-06).
 */

import {
  canConfirmStoreCollect,
  describeBatchCollectError,
  describeBatchScanError,
  extractOrderCodeFromScan,
  formatYearMonthLabel,
  isScannerBatchClosed,
  STORE_COLLECT_SUCCESS_MESSAGE,
  type BatchScannerBatch,
  type BatchScannerOrder,
} from "./batchScanner";
import { PRODUCTION_SITE_ORIGIN } from "./types";

function sampleOrder(
  overrides: Partial<BatchScannerOrder> = {}
): BatchScannerOrder {
  return {
    orderId: "ord-1",
    code: "A7K2M9",
    status: "ready",
    customerName: "Ahmad",
    customerPhone: "60123456789",
    packingPhotoRef: "https://example.com/photo.jpg",
    monthlyBatchCode: "DEC26TAY",
    yearMonth: "2026-12",
    storeName: "Games & Latte",
    storeLocation: "Bandar Seri Begawan",
    storeCountry: "Brunei",
    customerConfirmAt: null,
    storeConfirmAt: null,
    updatedAt: "2026-12-03T00:00:00.000Z",
    collectConfirmMode: "store_only",
    ...overrides,
  };
}

function sampleBatch(
  overrides: Partial<BatchScannerBatch> = {}
): BatchScannerBatch {
  return {
    batchId: "batch-1",
    monthlyBatchCode: "DEC26TAY",
    yearMonth: "2026-12",
    closedAt: null,
    isClosed: false,
    allCollected: false,
    storeName: "Games & Latte",
    storeCode: "TAY",
    storeLocation: "Bandar Seri Begawan",
    storeCountry: "Brunei",
    totalCount: 3,
    readyCount: 2,
    collectedCount: 1,
    collectConfirmMode: "store_only",
    ...overrides,
  };
}

describe("extractOrderCodeFromScan", () => {
  it("parses absolute tracking URL from sticker QR", () => {
    expect(
      extractOrderCodeFromScan(`${PRODUCTION_SITE_ORIGIN}/o/A7K2M9`)
    ).toBe("A7K2M9");
  });

  it("parses relative /o/{code} paths", () => {
    expect(extractOrderCodeFromScan("/o/xyz123")).toBe("XYZ123");
  });

  it("accepts raw order codes", () => {
    expect(extractOrderCodeFromScan("abcDEF")).toBe("ABCDEF");
  });

  it("rejects empty / short / junk", () => {
    expect(extractOrderCodeFromScan("")).toBeNull();
    expect(extractOrderCodeFromScan("ab")).toBeNull();
    expect(extractOrderCodeFromScan("not a code!!")).toBeNull();
  });
});

describe("formatYearMonthLabel", () => {
  it("formats YYYY-MM as month year", () => {
    expect(formatYearMonthLabel("2026-12")).toBe("December 2026");
  });

  it("returns raw string when malformed", () => {
    expect(formatYearMonthLabel("not-a-month")).toBe("not-a-month");
  });
});

describe("store confirm gates + copy", () => {
  it("allows Confirm only when ready and batch open", () => {
    expect(canConfirmStoreCollect(sampleOrder(), false)).toBe(true);
    expect(canConfirmStoreCollect(sampleOrder({ status: "packed" }), false)).toBe(
      false
    );
    expect(canConfirmStoreCollect(sampleOrder(), true)).toBe(false);
  });

  it("detects closed batch via closed_at or allCollected", () => {
    expect(isScannerBatchClosed(sampleBatch())).toBe(false);
    expect(
      isScannerBatchClosed(sampleBatch({ closedAt: "2026-12-03T12:00:00.000Z" }))
    ).toBe(true);
    expect(isScannerBatchClosed(sampleBatch({ allCollected: true, isClosed: true }))).toBe(
      true
    );
  });

  it("keeps store success simple (no branded thank-you)", () => {
    expect(STORE_COLLECT_SUCCESS_MESSAGE).toBe("Handoff recorded — Collected.");
    expect(STORE_COLLECT_SUCCESS_MESSAGE.toLowerCase()).not.toContain("thank you");
  });

  it("describes wrong-batch and closed errors gracefully", () => {
    expect(describeBatchScanError("wrong_batch")).toContain("not in this month");
    expect(describeBatchCollectError({ ok: false, error: "batch_closed" })).toContain(
      "closed"
    );
  });
});
