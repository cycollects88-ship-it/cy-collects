import React from "react";
import { render, screen } from "@testing-library/react";
import { CountTick, formatTickValue } from "./CountTick";

describe("formatTickValue", () => {
  it("renders plain numbers without a formatter", () => {
    expect(formatTickValue(7)).toBe("7");
    expect(formatTickValue(0)).toBe("0");
  });

  it("uses the custom formatter", () => {
    expect(formatTickValue(7, (n) => `${n} of 12`)).toBe("7 of 12");
  });

  it("never shows NaN or Infinity, even with a formatter", () => {
    const format = jest.fn((n: number) => `${n} of 12`);
    expect(formatTickValue(Number.NaN)).toBe("-");
    expect(formatTickValue(Number.POSITIVE_INFINITY, format)).toBe("-");
    expect(format).not.toHaveBeenCalled();
  });
});

describe("CountTick", () => {
  it("shows the formatted value", () => {
    render(<CountTick value={7} format={(n) => `${n} of 12`} />);
    expect(screen.getByText("7 of 12")).toBeInTheDocument();
  });

  it("shows the new value after it changes", () => {
    const { rerender } = render(<CountTick value={7} format={(n) => `${n} of 12`} />);
    rerender(<CountTick value={8} format={(n) => `${n} of 12`} />);
    expect(screen.getByText("8 of 12")).toBeInTheDocument();
  });
});
