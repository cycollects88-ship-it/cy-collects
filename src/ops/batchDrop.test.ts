/**
 * Prepare drop / batch fulfillment helper smoke tests (AGENT-04).
 */

import {
  computeBatchFulfillmentProgress,
  formatReadyPendingLabel,
  isBatchClosedByTimestamp,
  isBatchDerivedClosed,
  needsUnpackedsWarnGate,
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

describe("prepare drop partition + unpackeds gate", () => {
  it("splits unpackeds, packed, and already ready", () => {
    const partition = partitionOrdersForPrepareDrop([
      row("a", "packing"),
      row("b", "packed"),
      row("c", "ready"),
      row("d", "collected"),
      row("e", "confirmed"),
    ]);
    expect(partition.unpackeds.map((o) => o.id)).toEqual(["a"]);
    expect(partition.packedAwaitingReady.map((o) => o.id)).toEqual(["b"]);
    expect(partition.alreadyReadyOrBeyond.map((o) => o.id)).toEqual(["c", "d"]);
    expect(partition.skipped.map((o) => o.id)).toEqual(["e"]);
    expect(needsUnpackedsWarnGate(partition)).toBe(true);
  });

  it("does not need warn when no unpackeds", () => {
    const partition = partitionOrdersForPrepareDrop([
      row("b", "packed"),
      row("c", "ready"),
    ]);
    expect(needsUnpackedsWarnGate(partition)).toBe(false);
  });
});

describe("batch closed helpers", () => {
  it("treats non-empty closed_at as closed", () => {
    expect(isBatchClosedByTimestamp(null)).toBe(false);
    expect(isBatchClosedByTimestamp("")).toBe(false);
    expect(isBatchClosedByTimestamp("2026-12-20T00:00:00.000Z")).toBe(true);
  });
});
