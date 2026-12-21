import { formatUpdatedLabel } from "./updatedLabel";

describe("formatUpdatedLabel", () => {
  it("says just now for a fresh refresh", () => {
    expect(formatUpdatedLabel(0)).toBe("Updated just now");
    expect(formatUpdatedLabel(14999)).toBe("Updated just now");
  });

  it("treats negative and non-finite ages as just now", () => {
    expect(formatUpdatedLabel(-500)).toBe("Updated just now");
    expect(formatUpdatedLabel(Number.NaN)).toBe("Updated just now");
  });

  it("uses a soft phrase under a minute", () => {
    expect(formatUpdatedLabel(15000)).toBe("Updated under a minute ago");
    expect(formatUpdatedLabel(59999)).toBe("Updated under a minute ago");
  });

  it("counts whole minutes", () => {
    expect(formatUpdatedLabel(60000)).toBe("Updated 1 min ago");
    expect(formatUpdatedLabel(5 * 60000 + 1000)).toBe("Updated 5 min ago");
  });

  it("caps at over an hour", () => {
    expect(formatUpdatedLabel(60 * 60000)).toBe("Updated over an hour ago");
  });

  it("never contains an em dash", () => {
    expect(formatUpdatedLabel(0)).not.toContain("\u2014");
  });
});
