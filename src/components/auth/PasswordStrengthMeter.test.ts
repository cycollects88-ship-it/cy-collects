import { scorePassword } from "./PasswordStrengthMeter";

describe("scorePassword", () => {
  it("scores an empty password as 0", () => {
    expect(scorePassword("")).toBe(0);
  });

  it("keeps short passwords at 1 even with mixed characters", () => {
    expect(scorePassword("a1!")).toBe(1);
  });

  it("scores the 6 character minimum as 1", () => {
    expect(scorePassword("abcdef")).toBe(1);
  });

  it("rises with length, mixed letters and digits, and symbols", () => {
    expect(scorePassword("abcdefghij")).toBe(2);
    expect(scorePassword("abcdefghi1")).toBe(3);
    expect(scorePassword("abcdefghi1!")).toBe(4);
  });
});
