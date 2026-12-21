/**
 * Pure smoke tests for status machine + batch code helpers (AGENT-01).
 * Run: npx react-scripts test --watchAll=false --testPathPattern=statusMachine
 */

import {
  buildMonthlyBatchCode,
  getNextYearMonth,
  toYearMonth,
} from "./batchCode";
import {
  buildOrderCodePrefix,
  computeNextIncrementalOrderCode,
  formatIncrementalOrderCode,
} from "./orderCode";
import {
  describeIllegalTransition,
  getNextStatus,
  isLegalTransition,
} from "./statusMachine";
import { buildTrackingUrl } from "./urls";

describe("ops status machine", () => {
  it("allows only legal single-step edges", () => {
    expect(isLegalTransition("confirmed", "packing")).toBe(true);
    expect(isLegalTransition("packing", "packed")).toBe(true);
    expect(isLegalTransition("packed", "ready")).toBe(true);
    expect(isLegalTransition("ready", "collected")).toBe(true);
  });

  it("rejects illegal jumps including awaiting_confirm-shaped skips", () => {
    expect(isLegalTransition("confirmed", "ready")).toBe(false);
    expect(isLegalTransition("packing", "ready")).toBe(false);
    expect(isLegalTransition("packing", "collected")).toBe(false);
    expect(isLegalTransition("ready", "packing")).toBe(false);
    expect(getNextStatus("collected")).toBeNull();
  });

  it("describes illegal jumps clearly", () => {
    const message = describeIllegalTransition("packing", "ready");
    expect(message).toContain("packing");
    expect(message).toContain("ready");
    expect(message).toContain("packed");
  });
});

describe("monthly batch code", () => {
  it("builds DEC26GAL-style codes", () => {
    expect(buildMonthlyBatchCode("2026-12", "GAL")).toBe("DEC26GAL");
    expect(buildMonthlyBatchCode("2026-01", "GAL")).toBe("JAN26GAL");
  });

  it("builds year_month from Date (UTC)", () => {
    expect(toYearMonth(new Date(Date.UTC(2026, 11, 15)))).toBe("2026-12");
  });

  it("advances year_month across normal and year-end boundaries", () => {
    expect(getNextYearMonth("2026-01")).toBe("2026-02");
    expect(getNextYearMonth("2026-11")).toBe("2026-12");
    expect(getNextYearMonth("2026-12")).toBe("2027-01");
  });
});

describe("incremental order codes", () => {
  it("builds YYYYMM prefix and zero-padded 4-digit codes", () => {
    expect(buildOrderCodePrefix("2026-12")).toBe("202612");
    expect(formatIncrementalOrderCode("2026-12", 1)).toBe("2026120001");
    expect(formatIncrementalOrderCode("2026-12", 2)).toBe("2026120002");
    expect(formatIncrementalOrderCode("2026-12", 42)).toBe("2026120042");
  });

  it("computes the next incremental code from existing month codes", () => {
    expect(computeNextIncrementalOrderCode("2026-12", [])).toBe("2026120001");
    expect(
      computeNextIncrementalOrderCode("2026-12", ["2026120001", "2026120002"])
    ).toBe("2026120003");
    expect(
      computeNextIncrementalOrderCode("2026-12", [
        "CYDEMO01",
        "2026120009",
        "2026120002",
        "2026110099",
      ])
    ).toBe("2026120010");
  });
});

describe("tracking URL", () => {
  it("builds absolute /o/{code} URLs", () => {
    expect(buildTrackingUrl("A7K2")).toBe("https://www.cycollects.com/o/A7K2");
  });
});
