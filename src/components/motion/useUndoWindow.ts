import { useCallback, useEffect, useRef, useState } from "react";
import { MOTION_TIMING_MS } from "./motionTokens";
import { useLatest } from "./motionUtils";

/** Work to run when the undo window closes without an undo (the real write). */
export type UndoCommit = () => Promise<void> | void;

/** Work to run on undo (restore the optimistic UI). */
export type UndoRevert = () => void;

/** Options for useUndoWindow. */
export type UseUndoWindowOptions = {
  /** Window length in ms. Default 5000. */
  durationMs?: number;
  /** Called when a commit throws or rejects. The UI is reverted before this runs. */
  onCommitError?: (error: Error) => void;
};

/** Props you can spread straight onto <UndoRibbon />. */
export type UndoRibbonBinding = {
  open: boolean;
  message: string;
  durationMs: number;
  actionId: number;
  onUndo: () => void;
  onElapsed: () => void;
};

/** Result of useUndoWindow. */
export type UseUndoWindowResult = {
  /** True while an undoable action is pending. */
  open: boolean;
  /** Message of the latest action (kept while the ribbon animates out). */
  message: string;
  /** Window length in ms. */
  durationMs: number;
  /** Increments for every begin(); restarts the ribbon countdown. */
  actionId: number;
  /**
   * Start an undoable action. The caller has ALREADY applied the optimistic UI.
   * Flushes any previous pending action first (only the latest is undoable),
   * then waits the window before running `commit`.
   */
  begin: (message: string, commit: UndoCommit, revert: UndoRevert) => void;
  /** Run the pending commit right now (idempotent). Resolves when the commit settles. */
  flush: () => Promise<void>;
  /** Cancel the pending commit and run its revert (idempotent). */
  undo: () => void;
  /** Convenience props for <UndoRibbon {...ribbonProps} />. */
  ribbonProps: UndoRibbonBinding;
};

/** One pending, not yet committed action. */
type PendingAction = {
  commit: UndoCommit;
  revert: UndoRevert;
  timer: ReturnType<typeof setTimeout>;
};

/** UI-facing snapshot. */
type UndoView = {
  open: boolean;
  message: string;
  actionId: number;
};

/** Normalizes any thrown value into an Error. */
function toError(value: unknown): Error {
  return value instanceof Error ? value : new Error(String(value));
}

/**
 * The ONLY undo mechanism in the app. There is no backend undo, so this uses
 * a deferred commit: the caller changes the UI optimistically, then
 * `begin()` holds the real write for the window (default 5s).
 *
 * Rules:
 * - Undo inside the window runs `revert` and the commit NEVER runs.
 * - When the window elapses, `commit` runs once.
 * - Only the most recent action is undoable: `begin()` flushes the previous
 *   pending action immediately.
 * - Pending work is flushed on unmount and when the page is hidden
 *   (pagehide / visibilitychange to hidden). Best effort for async writes.
 * - If a commit fails, `revert` runs and `onCommitError` is notified.
 *
 * @param options - Window length and error callback.
 * @returns State, begin/flush/undo, and ready-made ribbon props.
 */
export function useUndoWindow(options: UseUndoWindowOptions = {}): UseUndoWindowResult {
  const durationMs = options.durationMs ?? MOTION_TIMING_MS.undoWindow;
  const durationRef = useLatest(durationMs);
  const onCommitErrorRef = useLatest(options.onCommitError);

  const [view, setView] = useState<UndoView>({ open: false, message: "", actionId: 0 });
  const pendingRef = useRef<PendingAction | null>(null);
  const actionIdRef = useRef<number>(0);
  // Avoid setState after unmount (the unmount flush closes the view silently).
  const mountedRef = useRef<boolean>(true);

  /** Closes the ribbon while keeping its message for the exit animation. */
  const closeView = useCallback(() => {
    if (!mountedRef.current) {
      return;
    }
    setView((previous) => (previous.open ? { ...previous, open: false } : previous));
  }, []);

  /** Runs one commit, reverting the UI and reporting if it fails. */
  const runCommit = useCallback(
    async (action: PendingAction): Promise<void> => {
      try {
        await action.commit();
      } catch (error) {
        // The write failed, so the optimistic UI is a lie: put it back.
        try {
          action.revert();
        } catch (revertError) {
          // Reverting must never mask the original failure.
        }
        onCommitErrorRef.current?.(toError(error));
      }
    },
    [onCommitErrorRef]
  );

  const flush = useCallback((): Promise<void> => {
    const action = pendingRef.current;
    // Nothing pending: flush is a safe no-op.
    if (action === null) {
      return Promise.resolve();
    }
    // Detach first so a re-entrant call cannot commit twice.
    clearTimeout(action.timer);
    pendingRef.current = null;
    closeView();
    return runCommit(action);
  }, [closeView, runCommit]);

  const undo = useCallback((): void => {
    const action = pendingRef.current;
    if (action === null) {
      return;
    }
    // Cancel the write and restore the UI; commit never runs.
    clearTimeout(action.timer);
    pendingRef.current = null;
    closeView();
    action.revert();
  }, [closeView]);

  const begin = useCallback(
    (message: string, commit: UndoCommit, revert: UndoRevert): void => {
      // Only the latest action is undoable: commit the previous one now.
      void flush();

      actionIdRef.current += 1;
      const actionId = actionIdRef.current;
      // The window timer commits via flush so every path shares one code route.
      const timer = setTimeout(() => {
        void flush();
      }, durationRef.current);
      pendingRef.current = { commit, revert, timer };

      if (mountedRef.current) {
        setView({ open: true, message, actionId });
      }
    },
    [flush, durationRef]
  );

  // Flush on unmount and when the page is leaving or hidden.
  useEffect(() => {
    mountedRef.current = true;

    const handlePageHide = (): void => {
      void flush();
    };
    const handleVisibility = (): void => {
      if (document.visibilityState === "hidden") {
        void flush();
      }
    };

    window.addEventListener("pagehide", handlePageHide);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.removeEventListener("pagehide", handlePageHide);
      document.removeEventListener("visibilitychange", handleVisibility);
      // Leaving the page must not drop the write.
      mountedRef.current = false;
      void flush();
    };
  }, [flush]);

  const ribbonProps: UndoRibbonBinding = {
    open: view.open,
    message: view.message,
    durationMs,
    actionId: view.actionId,
    onUndo: undo,
    onElapsed: () => {
      void flush();
    },
  };

  return {
    open: view.open,
    message: view.message,
    durationMs,
    actionId: view.actionId,
    begin,
    flush,
    undo,
    ribbonProps,
  };
}
