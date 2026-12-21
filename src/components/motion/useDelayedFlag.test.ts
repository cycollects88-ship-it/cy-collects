import { act, renderHook } from "@testing-library/react";
import { useDelayedFlag } from "./useDelayedFlag";

describe("useDelayedFlag", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("stays false while inactive", () => {
    const { result } = renderHook(() => useDelayedFlag(false, 400));
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    expect(result.current).toBe(false);
  });

  it("turns true only after the delay has fully elapsed", () => {
    const { result } = renderHook(() => useDelayedFlag(true, 400));
    expect(result.current).toBe(false);

    act(() => {
      jest.advanceTimersByTime(399);
    });
    expect(result.current).toBe(false);

    act(() => {
      jest.advanceTimersByTime(1);
    });
    expect(result.current).toBe(true);
  });

  it("never turns on when active ends before the delay (fast load shows no spinner)", () => {
    const { result, rerender } = renderHook(({ active }) => useDelayedFlag(active, 400), {
      initialProps: { active: true },
    });
    act(() => {
      jest.advanceTimersByTime(200);
    });
    rerender({ active: false });
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    expect(result.current).toBe(false);
  });

  it("goes false immediately when active ends, and restarts the delay next time", () => {
    const { result, rerender } = renderHook(({ active }) => useDelayedFlag(active, 400), {
      initialProps: { active: true },
    });
    act(() => {
      jest.advanceTimersByTime(400);
    });
    expect(result.current).toBe(true);

    rerender({ active: false });
    expect(result.current).toBe(false);

    rerender({ active: true });
    expect(result.current).toBe(false);
    act(() => {
      jest.advanceTimersByTime(400);
    });
    expect(result.current).toBe(true);
  });
});
