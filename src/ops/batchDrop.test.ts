/**
 * Prepare drop / batch fulfillment helper smoke tests (AGENT-04).
 */

import {
  computeBatchFulfillmentProgress,
  computeDropStage,
  formatReadyPendingLabel,
  formatUnpackedRolloverNotice,
  isBatchClosedByTimestamp,
  isBatchDerivedClosed,
  partitionOrdersForPrepareDrop,
  type DropOrderRow,
} from "./batchDrop";

function row(
  id: string,
  status: DropOrderRow["status"],
  code = id
): DropOrderRow {
  return {
    id,
    code,
    status,
    customer_name: "Test",
    created_at: "2026-12-01T00:00:00.000Z",
    monthly_batch_id: "batch-1",
  };
}

describe("batch fulfillment progress", () => {
  it("counts ready / pending and allCollected", () => {
    const progress = computeBatchFulfillmentProgress("batch-1", [
      { status: "packing" },
      { status: "packed" },
      { status: "ready" },
      { status: "ready" },
      { status: "collected" },
    ]);
    expect(progress.total).toBe(5);
    expect(progress.packingCount).toBe(1);
    expect(progress.packedCount).toBe(1);
    expect(progress.readyCount).toBe(2);
    expect(progress.collectedCount).toBe(1);
    expect(progress.pendingCount).toBe(2);
    expect(progress.readyPendingLabel).toBe("Ready 2 / Pending 2");
    expect(progress.allCollected).toBe(false);
  });

  it("marks allCollected when every order is collected", () => {
    const progress = computeBatchFulfillmentProgress("batch-1", [
      { status: "collected" },
      { status: "collected" },
    ]);
    expect(progress.allCollected).toBe(true);
    expect(progress.pendingCount).toBe(0);
    expect(isBatchDerivedClosed(progress)).toBe(true);
  });

  it("formats Ready / Pending label", () => {
    expect(formatReadyPendingLabel(12, 4)).toBe("Ready 12 / Pending 4");
  });
});

describe("unpackeds rollover copy", () => {
  it("pluralizes and names the next monthly batch without em dashes", () => {
    expect(formatUnpackedRolloverNotice(3, "JAN27GAL")).toBe(
      "3 unpacked bags will automatically move to JAN27GAL when you mark ready."
    );
    expect(formatUnpackedRolloverNotice(1, "JAN27GAL")).toBe(
      "1 unpacked bag will automatically move to JAN27GAL when you mark ready."
    );
    expect(formatUnpackedRolloverNotice(1, "JAN27GAL")).not.toContain("\u2014");
  });
});

describe("drop stage (chip + stepper position)", () => {
  const stage = (statuses: string[]) =>
    computeDropStage(
      computeBatchFulfillmentProgress(
        "batch-1",
        statuses.map((status) => ({ status }))
      )
    );

  it("is Packing while any bag is still packing", () => {
    expect(stage(["packing", "packed"])).toEqual({ index: 0, label: "Packing" });
  });

  it("is Packed when only packed bags wait", () => {
    expect(stage(["packed", "packed"])).toEqual({ index: 1, label: "Packed" });
  });

  it("is Partly ready when some are ready and others wait", () => {
    expect(stage(["ready", "packed"])).toEqual({ index: 1, label: "Partly ready" });
  });

  it("is Ready when nothing waits", () => {
    expect(stage(["ready", "collected"])).toEqual({ index: 2, label: "Ready" });
  });

  it("is Packing for an empty batch", () => {
    expect(stage([])).toEqual({ index: 0, label: "Packing" });
  });
});

describe("prepare drop partition (unpacked auto-rollover)", () => {
  it("places both confirmed and packing in unpackeds, packed in packedAwaitingReady", () => {
    const partition = partitionOrdersForPrepareDrop([
      row("a", "packing"),
      row("b", "packed"),
      row("c", "ready"),
      row("d", "collected"),
      row("e", "confirmed"),
    ]);
    expect(partition.unpackeds.map((o) => o.id)).toEqual(["a", "e"]);
    expect(partition.packedAwaitingReady.map((o) => o.id)).toEqual(["b"]);
    expect(partition.alreadyReadyOrBeyond.map((o) => o.id)).toEqual(["c", "d"]);
    expect(partition.skipped).toEqual([]);
  });
});

describe("batch closed helpers", () => {
  it("treats non-empty closed_at as closed", () => {
    expect(isBatchClosedByTimestamp(null)).toBe(false);
    expect(isBatchClosedByTimestamp("")).toBe(false);
    expect(isBatchClosedByTimestamp("2026-12-20T00:00:00.000Z")).toBe(true);
  });
});
