/**
 * Overdue clock + threshold helpers (AGENT-07).
 * Clock from ready_at_drop — not create time.
 */

import {
  daysSinceReadyAtDrop,
  filterOverdueOrders,
  formatOverdueNotificationLabel,
  isOrderOverdue,
  type OverdueCandidateOrder,
} from "./overdue";
import {
  normalizeOverdueThresholdDays,
  validateOverdueThresholdDaysInput,
} from "./sellerSettings";
import { DEFAULT_OVERDUE_THRESHOLD_DAYS } from "./types";

const NOW = new Date("2026-12-03T12:00:00.000Z");

function candidate(
  overrides: Partial<OverdueCandidateOrder> &
    Pick<OverdueCandidateOrder, "id" | "status" | "ready_at_drop">
): OverdueCandidateOrder {
  return {
    code: overrides.code ?? overrides.id,
    customer_name: overrides.customer_name ?? "Test",
    customer_phone: overrides.customer_phone ?? "60123456789",
    created_at: overrides.created_at ?? "2026-01-01T00:00:00.000Z",
    monthly_batch_id: overrides.monthly_batch_id ?? "batch-1",
    id: overrides.id,
    status: overrides.status,
    ready_at_drop: overrides.ready_at_drop,
  };
}

describe("normalizeOverdueThresholdDays", () => {
  it("defaults to 30 when unset or invalid", () => {
    expect(normalizeOverdueThresholdDays(undefined)).toBe(
      DEFAULT_OVERDUE_THRESHOLD_DAYS
    );
    expect(normalizeOverdueThresholdDays(null)).toBe(
      DEFAULT_OVERDUE_THRESHOLD_DAYS
    );
    expect(normalizeOverdueThresholdDays(Number.NaN)).toBe(30);
    expect(normalizeOverdueThresholdDays(0)).toBe(30);
    expect(normalizeOverdueThresholdDays(-3)).toBe(30);
  });

  it("floors positive day values", () => {
    expect(normalizeOverdueThresholdDays(30)).toBe(30);
    expect(normalizeOverdueThresholdDays(7.9)).toBe(7);
  });
});

describe("validateOverdueThresholdDaysInput", () => {
  it("accepts whole numbers >= 1", () => {
    expect(validateOverdueThresholdDaysInput("30")).toBeNull();
    expect(validateOverdueThresholdDaysInput("1")).toBeNull();
  });

  it("rejects empty, non-integer, and out-of-range", () => {
    expect(validateOverdueThresholdDaysInput("")).not.toBeNull();
    expect(validateOverdueThresholdDaysInput("1.5")).not.toBeNull();
    expect(validateOverdueThresholdDaysInput("0")).not.toBeNull();
  });
});

describe("daysSinceReadyAtDrop", () => {
  it("counts whole days only", () => {
    expect(
      daysSinceReadyAtDrop("2026-11-03T12:00:00.000Z", NOW)
    ).toBe(30);
    expect(
      daysSinceReadyAtDrop("2026-11-03T12:00:01.000Z", NOW)
    ).toBe(29);
    expect(daysSinceReadyAtDrop("2026-12-03T12:00:00.000Z", NOW)).toBe(0);
  });
});

describe("isOrderOverdue / filterOverdueOrders", () => {
  it("marks ready-via-drop past threshold as overdue", () => {
    const order = candidate({
      id: "o1",
      status: "ready",
      ready_at_drop: "2026-11-01T12:00:00.000Z",
    });
    expect(isOrderOverdue(order, 30, NOW)).toBe(true);
  });

  it("does not overdue from create age when never dropped", () => {
    const order = candidate({
      id: "o2",
      status: "packing",
      ready_at_drop: null,
      created_at: "2025-01-01T00:00:00.000Z",
    });
    expect(isOrderOverdue(order, 30, NOW)).toBe(false);
  });

  it("excludes collected orders", () => {
    const order = candidate({
      id: "o3",
      status: "collected",
      ready_at_drop: "2026-10-01T00:00:00.000Z",
    });
    expect(isOrderOverdue(order, 30, NOW)).toBe(false);
  });

  it("respects custom threshold day granularity", () => {
    const order = candidate({
      id: "o4",
      status: "ready",
      ready_at_drop: "2026-11-28T12:00:00.000Z",
    });
    expect(isOrderOverdue(order, 7, NOW)).toBe(false);
    expect(isOrderOverdue(order, 5, NOW)).toBe(true);
  });

  it("filters and sorts overdue candidates", () => {
    const filtered = filterOverdueOrders(
      [
        candidate({
          id: "fresh",
          status: "ready",
          ready_at_drop: "2026-12-01T12:00:00.000Z",
        }),
        candidate({
          id: "old",
          status: "ready",
          ready_at_drop: "2026-10-01T12:00:00.000Z",
        }),
        candidate({
          id: "never",
          status: "packing",
          ready_at_drop: null,
          created_at: "2020-01-01T00:00:00.000Z",
        }),
        candidate({
          id: "done",
          status: "collected",
          ready_at_drop: "2026-09-01T00:00:00.000Z",
        }),
      ],
      30,
      NOW
    );
    expect(filtered.map((o) => o.id)).toEqual(["old"]);
    expect(filtered[0]?.daysSinceDrop).toBeGreaterThanOrEqual(30);
  });
});

describe("formatOverdueNotificationLabel", () => {
  it("returns empty when none overdue", () => {
    expect(formatOverdueNotificationLabel(0, 30)).toBe("");
  });

  it("describes count and threshold", () => {
    expect(formatOverdueNotificationLabel(2, 30)).toContain("2 unfulfilled");
    expect(formatOverdueNotificationLabel(2, 30)).toContain("30-days");
    expect(formatOverdueNotificationLabel(1, 1)).toContain("1-day");
  });
});
