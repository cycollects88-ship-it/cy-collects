import { act, renderHook } from "@testing-library/react";
import { useUndoWindow } from "./useUndoWindow";

describe("useUndoWindow (deferred commit)", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("commits once after the window and never reverts", () => {
    const commit = jest.fn();
    const revert = jest.fn();
    const { result } = renderHook(() => useUndoWindow({ durationMs: 5000 }));

    act(() => {
      result.current.begin("Packed 3", commit, revert);
    });
    expect(result.current.open).toBe(true);
    expect(result.current.message).toBe("Packed 3");

    // Just before the window ends: nothing has been written yet.
    act(() => {
      jest.advanceTimersByTime(4999);
    });
    expect(commit).not.toHaveBeenCalled();

    act(() => {
      jest.advanceTimersByTime(1);
    });
    expect(commit).toHaveBeenCalledTimes(1);
    expect(revert).not.toHaveBeenCalled();
    expect(result.current.open).toBe(false);

    // Waiting longer must not commit a second time.
    act(() => {
      jest.advanceTimersByTime(10000);
    });
    expect(commit).toHaveBeenCalledTimes(1);
  });

  it("undo reverts and the commit never runs", () => {
    const commit = jest.fn();
    const revert = jest.fn();
    const { result } = renderHook(() => useUndoWindow({ durationMs: 5000 }));

    act(() => {
      result.current.begin("Removed", commit, revert);
    });
    act(() => {
      result.current.undo();
    });
    expect(revert).toHaveBeenCalledTimes(1);
    expect(result.current.open).toBe(false);

    act(() => {
      jest.advanceTimersByTime(10000);
    });
    expect(commit).not.toHaveBeenCalled();

    // Undo is idempotent: a second call does nothing.
    act(() => {
      result.current.undo();
    });
    expect(revert).toHaveBeenCalledTimes(1);
  });

  it("a new begin flushes the previous action immediately (only the latest is undoable)", () => {
    const commitA = jest.fn();
    const revertA = jest.fn();
    const commitB = jest.fn();
    const revertB = jest.fn();
    const { result } = renderHook(() => useUndoWindow({ durationMs: 5000 }));

    act(() => {
      result.current.begin("A", commitA, revertA);
    });
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    act(() => {
      result.current.begin("B", commitB, revertB);
    });

    // A is committed right away; B is still pending.
    expect(commitA).toHaveBeenCalledTimes(1);
    expect(commitB).not.toHaveBeenCalled();
    expect(result.current.message).toBe("B");
    expect(result.current.open).toBe(true);

    // Undo now only affects B; A is already final.
    act(() => {
      result.current.undo();
    });
    expect(revertB).toHaveBeenCalledTimes(1);
    expect(revertA).not.toHaveBeenCalled();
    act(() => {
      jest.advanceTimersByTime(10000);
    });
    expect(commitA).toHaveBeenCalledTimes(1);
    expect(commitB).not.toHaveBeenCalled();
  });

  it("restarts the window for the newer action", () => {
    const commitB = jest.fn();
    const { result } = renderHook(() => useUndoWindow({ durationMs: 5000 }));

    act(() => {
      result.current.begin("A", jest.fn(), jest.fn());
    });
    act(() => {
      jest.advanceTimersByTime(4000);
    });
    act(() => {
      result.current.begin("B", commitB, jest.fn());
    });
    // 4s into B's own 5s window: not committed even though A started 8s ago.
    act(() => {
      jest.advanceTimersByTime(4000);
    });
    expect(commitB).not.toHaveBeenCalled();
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    expect(commitB).toHaveBeenCalledTimes(1);
  });

  it("flush commits immediately and is idempotent", async () => {
    const commit = jest.fn();
    const { result } = renderHook(() => useUndoWindow({ durationMs: 5000 }));

    act(() => {
      result.current.begin("Packed", commit, jest.fn());
    });
    await act(async () => {
      await result.current.flush();
    });
    expect(commit).toHaveBeenCalledTimes(1);
    expect(result.current.open).toBe(false);

    await act(async () => {
      await result.current.flush();
    });
    act(() => {
      jest.advanceTimersByTime(10000);
    });
    expect(commit).toHaveBeenCalledTimes(1);
  });

  it("flushes pending work on unmount", () => {
    const commit = jest.fn();
    const { result, unmount } = renderHook(() => useUndoWindow({ durationMs: 5000 }));

    act(() => {
      result.current.begin("Packed", commit, jest.fn());
    });
    expect(commit).not.toHaveBeenCalled();

    unmount();
    expect(commit).toHaveBeenCalledTimes(1);

    // The cancelled timer must not commit again.
    jest.advanceTimersByTime(10000);
    expect(commit).toHaveBeenCalledTimes(1);
  });

  it("flushes pending work when the page is hidden", () => {
    const commit = jest.fn();
    const { result } = renderHook(() => useUndoWindow({ durationMs: 5000 }));

    act(() => {
      result.current.begin("Packed", commit, jest.fn());
    });

    // Simulate the tab going to the background.
    const spy = jest.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    spy.mockRestore();
    expect(commit).toHaveBeenCalledTimes(1);
  });

  it("flushes pending work on pagehide", () => {
    const commit = jest.fn();
    const { result } = renderHook(() => useUndoWindow({ durationMs: 5000 }));

    act(() => {
      result.current.begin("Packed", commit, jest.fn());
    });
    act(() => {
      window.dispatchEvent(new Event("pagehide"));
    });
    expect(commit).toHaveBeenCalledTimes(1);
  });

  it("reverts the UI and reports when the commit fails", async () => {
    const error = new Error("write failed");
    const commit = jest.fn().mockRejectedValue(error);
    const revert = jest.fn();
    const onCommitError = jest.fn();
    const { result } = renderHook(() => useUndoWindow({ durationMs: 5000, onCommitError }));

    act(() => {
      result.current.begin("Packed", commit, revert);
    });
    await act(async () => {
      await result.current.flush();
    });

    expect(revert).toHaveBeenCalledTimes(1);
    expect(onCommitError).toHaveBeenCalledWith(error);
  });
});
