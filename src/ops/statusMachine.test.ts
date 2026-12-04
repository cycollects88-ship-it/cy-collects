/**
 * Pure smoke tests for status machine + batch code helpers (AGENT-01).
 * Run: npx react-scripts test --watchAll=false --testPathPattern=statusMachine
 */

import { buildMonthlyBatchCode, toYearMonth } from "./batchCode";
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
  it("builds DEC26TAY-style codes", () => {
    expect(buildMonthlyBatchCode("2026-12", "TAY")).toBe("DEC26TAY");
    expect(buildMonthlyBatchCode("2026-01", "TAY")).toBe("JAN26TAY");
  });

  it("builds year_month from Date (UTC)", () => {
    expect(toYearMonth(new Date(Date.UTC(2026, 11, 15)))).toBe("2026-12");
  });
});

describe("tracking URL", () => {
  it("builds absolute /o/{code} URLs", () => {
    expect(buildTrackingUrl("A7K2")).toBe("https://www.cycollects.com/o/A7K2");
  });
});
