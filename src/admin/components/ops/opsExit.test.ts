/**
 * Exit cascade helper tests (AGENT-UX-08).
 */

import { buildCascadeDelays, exitDelayFor, isOpsExitCustom } from "./opsExit";

describe("ops exit cascade", () => {
  it("steps delays and caps them", () => {
    const ids = ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j"];
    const custom = buildCascadeDelays(ids, { stepMs: 30, cap: 8 });
    expect(exitDelayFor(custom, "a")).toBe(0);
    expect(exitDelayFor(custom, "b")).toBe(30);
    expect(exitDelayFor(custom, "h")).toBe(210);
    // Rows past the cap share the last delay.
    expect(exitDelayFor(custom, "j")).toBe(210);
  });

  it("returns 0 for unknown ids and foreign values", () => {
    const custom = buildCascadeDelays(["a"]);
    expect(exitDelayFor(custom, "zzz")).toBe(0);
    expect(exitDelayFor(undefined, "a")).toBe(0);
    expect(exitDelayFor(42, "a")).toBe(0);
    expect(isOpsExitCustom({ delaysMs: [] })).toBe(false);
    expect(isOpsExitCustom(custom)).toBe(true);
  });
});
