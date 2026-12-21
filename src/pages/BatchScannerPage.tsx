/**
 * Public store scanner at /batch/:token — no login (AGENT-06, alive layer AGENT-UX-05).
 * Scan bag sticker → order detail + packing photo (status stays ready) →
 * Confirm button BELOW detail → collected → simple store success only.
 * Customer branded thank-you belongs on /o/{code} (AGENT-05/08).
 *
 * Dual-confirm: store_only authoritative now; RPC may require customer
 * packing-photo confirm later when collect_confirm_mode = both_required.
 *
 * Loop rhythm: scan (lock snap or amber nudge) → detail slides up → Confirm
 * (ButtonMorph) → "Collected - done" + 3s "Next scan" ring → back to the camera.
 */

import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { useParams } from "react-router-dom";
import {
  ButtonMorph,
  CheckDraw,
  CountTick,
  EASE_OUT,
  FadeUp,
  ProgressRing,
  Skeleton,
  SkeletonText,
  useLatest,
  useMotionPreference,
  vibrate,
  type ButtonMorphState,
} from "../components/motion";
import {
  BATCH_CLOSED_SCAN_MESSAGE,
  canConfirmStoreCollect,
  computeAutoReturnState,
  confirmBatchOrderCollected,
  describeBatchCollectError,
  describeBatchScanError,
  fetchBatchByScannerToken,
  formatYearMonthLabel,
  isScannerBatchClosed,
  lookupBatchOrderForScan,
  shouldSuppressRepeatFailure,
  STORE_AUTO_RETURN_MS,
  STORE_COLLECT_SUCCESS_MESSAGE,
  type BatchScannerBatch,
  type BatchScannerOrder,
} from "../ops/batchScanner";
import {
  BATCH_LINK_CLOSED,
  BATCH_LINK_INVALID,
  BATCH_LINK_LOAD_ERROR,
  formatBatchLinkClosedBody,
} from "../ops/emptyCopy";
import { formatPhoneForDisplay } from "../ops/phone";
import { ORDER_STATUS_CUSTOMER_LABELS } from "../ops/types";
import {
  QrCameraScanner,
  type CameraFallback,
  type ScannerSignal,
} from "../scanner/QrCameraScanner";
import { supabase } from "../utils/supabase-client";

type BatchLoadState =
  | { kind: "loading" }
  | { kind: "missing" }
  | { kind: "error"; message: string }
  | { kind: "ready"; batch: BatchScannerBatch };

/** Success payload shown after a collect (also staged while the button morphs). */
interface CollectSuccess {
  kind: "success";
  message: string;
  code: string;
  batchClosed: boolean;
  collectedCount: number;
  totalCount: number;
}

type ScanViewState =
  | { kind: "idle" }
  | { kind: "resolving" }
  | { kind: "fail"; message: string }
  // Brief lock-snap beat (about 240ms) before the detail card slides up.
  | { kind: "locked"; order: BatchScannerOrder; batchClosed: boolean }
  | { kind: "detail"; order: BatchScannerOrder; batchClosed: boolean }
  | CollectSuccess;

/** How long the lock-snap shows before the detail card (ms). */
const LOCK_BEAT_MS = 240;

/** Haptic patterns (Android only; no-op on iOS). */
const HAPTIC_SUCCESS = 30;
const HAPTIC_FAIL = [60, 80, 60];

/**
 * Validates scanner token route shape (unguessable URL-safe base64).
 */
function normalizeRouteToken(raw: string | undefined): string | null {
  if (raw === undefined) {
    return null;
  }
  const trimmed = raw.trim();
  if (trimmed.length < 16 || trimmed.length > 128) {
    return null;
  }
  if (!/^[A-Za-z0-9_-]+$/.test(trimmed)) {
    return null;
  }
  return trimmed;
}

/**
 * Public /batch/{token} store helper page — batch-scoped only.
 */
export default function BatchScannerPage(): React.ReactElement {
  const params = useParams<{ token: string }>();
  const routeToken = normalizeRouteToken(params.token);
  const { reduced } = useMotionPreference();

  const [batchState, setBatchState] = useState<BatchLoadState>({ kind: "loading" });
  const [scanState, setScanState] = useState<ScanViewState>({ kind: "idle" });
  const [manualCode, setManualCode] = useState("");
  const [confirmMorph, setConfirmMorph] = useState<ButtonMorphState>("idle");
  const [confirmError, setConfirmError] = useState<string | null>(null);
  // Counter bumped on every lock or fail so the reticle replays its one-shot.
  const [outcomePulse, setOutcomePulse] = useState(0);
  const [cameraFallback, setCameraFallback] = useState<CameraFallback | null>(null);

  const manualInputRef = useRef<HTMLInputElement | null>(null);
  // Collect result staged while the button shows its check; applied on settle.
  const pendingSuccessRef = useRef<CollectSuccess | null>(null);
  const lastFailRef = useRef<{ raw: string; at: number } | null>(null);

  /**
   * Reloads batch header (progress + closed state) after collects.
   */
  const refreshBatch = useCallback(async (): Promise<void> => {
    if (routeToken === null) {
      setBatchState({ kind: "missing" });
      return;
    }

    try {
      const batch = await fetchBatchByScannerToken(supabase, routeToken);
      if (batch === null) {
        setBatchState({ kind: "missing" });
        return;
      }
      setBatchState({ kind: "ready", batch });
    } catch (err: unknown) {
      console.error("Store link load failed:", err);
      setBatchState({ kind: "error", message: BATCH_LINK_LOAD_ERROR.title });
    }
  }, [routeToken]);

  useEffect(() => {
    setBatchState({ kind: "loading" });
    setScanState({ kind: "idle" });
    setConfirmError(null);
    setConfirmMorph("idle");
    pendingSuccessRef.current = null;
    void refreshBatch();
  }, [refreshBatch]);

  /**
   * Shows an in-place scan failure: amber reticle nudge + message + double buzz.
   */
  const showFailure = useCallback((message: string, raw: string): void => {
    lastFailRef.current = { raw, at: Date.now() };
    setOutcomePulse((pulse) => pulse + 1);
    vibrate(HAPTIC_FAIL);
    setScanState({ kind: "fail", message });
  }, []);

  /**
   * Resolves a QR payload or typed code against this monthly batch only.
   * Scan does NOT change status — stays ready until Confirm.
   */
  const resolveScan = useCallback(
    async (raw: string): Promise<void> => {
      if (routeToken === null) {
        return;
      }
      if (batchState.kind === "ready" && isScannerBatchClosed(batchState.batch)) {
        showFailure(BATCH_CLOSED_SCAN_MESSAGE, raw);
        return;
      }

      setConfirmError(null);
      setScanState({ kind: "resolving" });

      try {
        const result = await lookupBatchOrderForScan(supabase, routeToken, raw);
        if (!result.ok) {
          showFailure(describeBatchScanError(result.error), raw);
          return;
        }

        lastFailRef.current = null;
        setOutcomePulse((pulse) => pulse + 1);
        vibrate(HAPTIC_SUCCESS);
        // Optional UI-only "scanned" presentation — status remains ready.
        // With the camera collapsed there is no reticle to snap, so skip the beat.
        setScanState({
          kind: cameraFallback === null ? "locked" : "detail",
          order: result.order,
          batchClosed: result.batchClosed,
        });
      } catch (err: unknown) {
        // Raw error text is for the console; the helper sees a human line.
        console.error("Store scan lookup failed", err);
        showFailure("Could not resolve that scan. Try again or enter the order code.", raw);
      }
    },
    [batchState, cameraFallback, routeToken, showFailure]
  );

  // Lock beat: reticle snaps and washes green, then the detail card slides up.
  const lockedOrder = scanState.kind === "locked" ? scanState : null;
  useEffect(() => {
    if (lockedOrder === null) {
      return undefined;
    }
    const timer = window.setTimeout(() => {
      setScanState({
        kind: "detail",
        order: lockedOrder.order,
        batchClosed: lockedOrder.batchClosed,
      });
    }, reduced ? 120 : LOCK_BEAT_MS);
    return () => window.clearTimeout(timer);
  }, [lockedOrder, reduced]);

  const handleCameraScan = useCallback(
    (rawValue: string): void => {
      if (scanState.kind === "resolving" || scanState.kind === "locked" || confirmMorph !== "idle") {
        return;
      }
      // A failed sticker left in view must not re-buzz or flicker the message.
      if (shouldSuppressRepeatFailure(lastFailRef.current, rawValue, Date.now())) {
        return;
      }
      void resolveScan(rawValue);
    },
    [confirmMorph, resolveScan, scanState.kind]
  );

  const handleManualSubmit = (event: React.FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const trimmed = manualCode.trim();
    if (trimmed.length === 0) {
      return;
    }
    void resolveScan(trimmed);
  };

  const handleCameraFallback = useCallback((fallback: CameraFallback): void => {
    setCameraFallback(fallback);
  }, []);

  const focusManualInput = useCallback((): void => {
    manualInputRef.current?.focus();
  }, []);

  // Camera unavailable: the manual field takes focus so the mode change is unmissable.
  const scanKind = scanState.kind;
  useEffect(() => {
    if (cameraFallback !== null && (scanKind === "idle" || scanKind === "fail")) {
      manualInputRef.current?.focus();
    }
  }, [cameraFallback, scanKind]);

  /**
   * Confirm below order detail → ready→collected (actor_type=batch).
   * Simple store success only — no branded thank-you / handwriting.
   * The result is staged; the button shows its check, then the card swaps.
   */
  const handleConfirmHandoff = async (): Promise<void> => {
    if (routeToken === null || scanState.kind !== "detail") {
      return;
    }
    if (!canConfirmStoreCollect(scanState.order, scanState.batchClosed)) {
      return;
    }

    setConfirmMorph("busy");
    setConfirmError(null);

    try {
      const result = await confirmBatchOrderCollected(
        supabase,
        routeToken,
        scanState.order.code
      );

      if (!result.ok) {
        setConfirmError(describeBatchCollectError(result));
        setConfirmMorph("idle");
        if (result.error === "batch_closed") {
          await refreshBatch();
        }
        return;
      }

      pendingSuccessRef.current = {
        kind: "success",
        message: STORE_COLLECT_SUCCESS_MESSAGE,
        code: result.code,
        batchClosed: result.batchClosed,
        collectedCount: result.collectedCount,
        totalCount: result.totalCount,
      };
      setConfirmMorph("success");
    } catch (err: unknown) {
      console.error("Store confirm failed", err);
      setConfirmError("Could not record handoff. Try again.");
      setConfirmMorph("idle");
    }
  };

  /**
   * Button check has shown: swap to the "Collected - done" card and refresh counts.
   */
  const handleConfirmSettled = (): void => {
    const pending = pendingSuccessRef.current;
    pendingSuccessRef.current = null;
    setConfirmMorph("idle");
    if (pending === null) {
      return;
    }
    setScanState(pending);
    setManualCode("");
    void refreshBatch();
  };

  const handleScanAnother = useCallback((): void => {
    setConfirmError(null);
    setConfirmMorph("idle");
    pendingSuccessRef.current = null;
    setScanState({ kind: "idle" });
  }, []);

  if (routeToken === null || batchState.kind === "missing") {
    return (
      <ScannerShell>
        <h1 className="text-xl font-semibold text-slate-900">
          {BATCH_LINK_INVALID.title}
        </h1>
        <p className="mt-2 text-sm text-slate-600">{BATCH_LINK_INVALID.body}</p>
      </ScannerShell>
    );
  }

  if (batchState.kind === "loading") {
    return (
      <ScannerShell>
        <div aria-busy="true" className="space-y-4">
          <p className="sr-only">Loading this month&apos;s batch</p>
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-8 w-2/3" />
          <SkeletonText lines={2} />
          <Skeleton className="aspect-[3/4] w-full rounded-lg sm:aspect-video" />
        </div>
      </ScannerShell>
    );
  }

  if (batchState.kind === "error") {
    return (
      <ScannerShell>
        <h1 className="text-xl font-semibold text-slate-900">
          {BATCH_LINK_LOAD_ERROR.title}
        </h1>
        <p className="mt-2 text-sm text-slate-600">{batchState.message}</p>
        <button
          type="button"
          className="cy-press mt-4 min-h-touch rounded-md bg-slate-900 px-4 text-sm font-medium text-white"
          onClick={() => {
            void refreshBatch();
          }}
        >
          Try again
        </button>
      </ScannerShell>
    );
  }

  const batch = batchState.batch;
  const closed = isScannerBatchClosed(batch);
  const monthLabel = formatYearMonthLabel(batch.yearMonth);
  const cameraPaused =
    closed ||
    confirmMorph !== "idle" ||
    scanState.kind === "resolving" ||
    scanState.kind === "locked" ||
    scanState.kind === "detail" ||
    scanState.kind === "success";

  // Reticle state mirrors the scan result: searching, reading, locked, or fail.
  const scannerSignal: ScannerSignal =
    scanState.kind === "resolving"
      ? { kind: "reading", pulse: outcomePulse }
      : scanState.kind === "locked"
        ? { kind: "locked", pulse: outcomePulse }
        : scanState.kind === "fail"
          ? { kind: "fail", pulse: outcomePulse }
          : { kind: "searching", pulse: outcomePulse };

  const inFallback = cameraFallback !== null;
  // The success card stays up even if that collect just closed the batch.
  const showClosedCard = closed && scanState.kind !== "success";

  return (
    <ScannerShell>
      <header className="border-b border-slate-200 pb-4">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
          Store pickup · no login
        </p>
        <h1 className="mt-1 text-2xl font-semibold text-slate-900">
          {batch.monthlyBatchCode}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {[monthLabel, batch.storeName].join(" · ")}
        </p>
        <p className="mt-2 text-sm text-slate-700">
          Collected <CountTick value={batch.collectedCount} /> of{" "}
          <CountTick value={batch.totalCount} /> · Ready{" "}
          <CountTick value={batch.readyCount} />
        </p>
      </header>

      {showClosedCard ? (
        <section className="mt-6 rounded-lg border border-slate-200 bg-slate-50 px-4 py-5">
          <h2 className="text-lg font-semibold text-slate-900">
            {BATCH_LINK_CLOSED.title}
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            {formatBatchLinkClosedBody(batch.monthlyBatchCode)}
          </p>
        </section>
      ) : (
        <>
          {(scanState.kind === "idle" ||
            scanState.kind === "fail" ||
            scanState.kind === "resolving" ||
            scanState.kind === "locked") && (
            <section className="mt-6 space-y-4">
              {!inFallback && (
                <h2 className="text-base font-semibold text-slate-900">Scan bag sticker</h2>
              )}
              <QrCameraScanner
                paused={cameraPaused}
                onScan={handleCameraScan}
                signal={scannerSignal}
                onFallback={handleCameraFallback}
                onUseCodeEntry={focusManualInput}
              />

              {/* Failure: amber + warning-triangle shape, appears in place under the camera. */}
              {scanState.kind === "fail" && (
                <motion.div
                  key={`fail-${outcomePulse}`}
                  role="alert"
                  className="flex items-start gap-3 rounded-md border-l-4 border-amber-500 bg-amber-50 px-3 py-3 text-base text-amber-950"
                  initial={reduced ? false : { opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: reduced ? 0 : 0.2, ease: EASE_OUT }}
                >
                  <svg
                    width="22"
                    height="22"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    focusable="false"
                    className="mt-0.5 shrink-0"
                  >
                    <path d="M12 3.5L2.8 19.5h18.4L12 3.5z" />
                    <path d="M12 10v4.5" />
                    <path d="M12 17.2v.1" />
                  </svg>
                  <span className="font-medium">{scanState.message}</span>
                </motion.div>
              )}

              {/* Manual entry: expands and gets focus when the camera cannot run. */}
              <motion.div
                layout={reduced ? false : "position"}
                className={
                  inFallback
                    ? "rounded-lg border-2 border-slate-900 bg-white p-4 shadow-md"
                    : ""
                }
              >
                <form onSubmit={handleManualSubmit} className="space-y-2">
                  <label
                    htmlFor="manual-order-code"
                    className={
                      inFallback
                        ? "block text-lg font-bold text-slate-900"
                        : "block text-sm font-medium text-slate-700"
                    }
                  >
                    {inFallback ? "Enter order code from the sticker" : "Or enter order code"}
                  </label>
                  <div className="flex gap-2">
                    <input
                      ref={manualInputRef}
                      id="manual-order-code"
                      type="text"
                      autoComplete="off"
                      autoCapitalize="characters"
                      spellCheck={false}
                      value={manualCode}
                      onChange={(event) => {
                        setManualCode(event.target.value.toUpperCase());
                      }}
                      placeholder="e.g. A7K2M9"
                      className={`min-h-touch min-w-0 flex-1 rounded-md border border-slate-300 px-3 py-2 font-mono uppercase tracking-wide text-slate-900 ${
                        inFallback ? "text-xl" : "text-base"
                      }`}
                    />
                    <button
                      type="submit"
                      disabled={manualCode.trim().length < 4 || scanState.kind === "resolving"}
                      className="cy-press min-h-touch rounded-md bg-slate-900 px-5 text-base font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Look up
                    </button>
                  </div>
                </form>
              </motion.div>

              {scanState.kind === "resolving" && (
                <p className="text-sm text-slate-600" role="status">
                  Checking this batch...
                </p>
              )}
            </section>
          )}

          {scanState.kind === "detail" && (
            <ScannedOrderDetail
              order={scanState.order}
              batchClosed={scanState.batchClosed}
              confirmMorph={confirmMorph}
              confirmError={confirmError}
              onConfirm={() => {
                void handleConfirmHandoff();
              }}
              onConfirmSettled={handleConfirmSettled}
              onBack={handleScanAnother}
            />
          )}

          {scanState.kind === "success" && (
            <CollectedCard
              code={scanState.code}
              message={scanState.message}
              collectedCount={scanState.collectedCount}
              totalCount={scanState.totalCount}
              batchClosed={scanState.batchClosed}
              onScanNow={handleScanAnother}
            />
          )}
        </>
      )}
    </ScannerShell>
  );
}

/**
 * Minimal chrome for store helpers — functional, not customer thank-you branding.
 */
function ScannerShell(props: {
  children: React.ReactNode;
}): React.ReactElement {
  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <main className="mx-auto max-w-lg px-4 py-6 sm:py-10">{props.children}</main>
    </div>
  );
}

/**
 * Calm "Collected - done" card with a 3 second "Next scan" ring.
 * Auto-return is cancelled by any tap on the card (the helper is reading it)
 * and never runs when the batch just closed. "Scan now" is always one tap.
 */
function CollectedCard(props: {
  code: string;
  message: string;
  collectedCount: number;
  totalCount: number;
  batchClosed: boolean;
  onScanNow: () => void;
}): React.ReactElement {
  const { code, message, collectedCount, totalCount, batchClosed, onScanNow } = props;
  const onScanNowRef = useLatest(onScanNow);
  const [stopped, setStopped] = useState(false);
  const [countdown, setCountdown] = useState(() => computeAutoReturnState(0, STORE_AUTO_RETURN_MS));

  const autoReturnActive = !batchClosed && !stopped;

  useEffect(() => {
    if (!autoReturnActive) {
      return undefined;
    }
    const startedAt = Date.now();
    const timer = window.setInterval(() => {
      const next = computeAutoReturnState(Date.now() - startedAt, STORE_AUTO_RETURN_MS);
      setCountdown(next);
      if (next.done) {
        window.clearInterval(timer);
        onScanNowRef.current();
      }
    }, 200);
    return () => window.clearInterval(timer);
  }, [autoReturnActive, onScanNowRef]);

  return (
    <FadeUp>
      <section
        className="mt-6 space-y-4"
        // Any touch means the helper is reading: stop the auto-return.
        onPointerDownCapture={() => setStopped(true)}
      >
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-5">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-white">
              <CheckDraw size={24} strokeWidth={3} />
            </span>
            <p className="text-lg font-semibold text-emerald-900">{message}</p>
          </div>
          <p className="mt-3 font-mono text-sm text-emerald-800">{code}</p>
          <p className="mt-1 text-sm text-emerald-800">
            Collected <CountTick value={collectedCount} /> of{" "}
            <CountTick value={totalCount} />
          </p>
        </div>

        {batchClosed ? (
          <p className="text-sm text-slate-600">
            All orders in this month&apos;s batch are collected. This link is now
            closed.
          </p>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <ProgressRing
                value={1 - countdown.fraction}
                label="Next scan countdown"
                valueText={
                  stopped
                    ? "Auto-return stopped"
                    : ["Next scan in ", String(countdown.secondsLeft), " seconds"].join("")
                }
                size={56}
                strokeWidth={5}
                trackClassName="text-slate-300"
                barClassName={stopped ? "text-slate-400" : "text-slate-900"}
              >
                <CountTick value={countdown.secondsLeft} className="text-base font-semibold" />
              </ProgressRing>
              <p className="text-sm text-slate-700" aria-live="polite">
                {stopped ? "Auto-return stopped" : "Next scan - tap to stay here"}
              </p>
            </div>
            <button
              type="button"
              onClick={onScanNow}
              className="cy-press min-h-[56px] w-full rounded-md bg-slate-900 px-4 text-lg font-semibold text-white"
            >
              Scan now
            </button>
          </div>
        )}
      </section>
    </FadeUp>
  );
}

/**
 * Order detail + packing photo with Confirm BELOW the detail (Q24).
 * Scan does not collect — Confirm does. Slides up from the bottom on arrival.
 */
function ScannedOrderDetail(props: {
  order: BatchScannerOrder;
  batchClosed: boolean;
  confirmMorph: ButtonMorphState;
  confirmError: string | null;
  onConfirm: () => void;
  onConfirmSettled: () => void;
  onBack: () => void;
}): React.ReactElement {
  const { order, batchClosed, confirmMorph, confirmError, onConfirm, onConfirmSettled, onBack } =
    props;
  const { reduced } = useMotionPreference();
  const canConfirm = canConfirmStoreCollect(order, batchClosed);
  const statusLabel = ORDER_STATUS_CUSTOMER_LABELS[order.status];
  const phoneDisplay = formatPhoneForDisplay(order.customerPhone);
  const backBlocked = confirmMorph !== "idle";

  return (
    <motion.section
      className="mt-6 space-y-4"
      initial={reduced ? { opacity: 0 } : { opacity: 0, y: 28 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduced ? 0 : 0.24, ease: EASE_OUT }}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-slate-900">Order detail</h2>
        <button
          type="button"
          onClick={onBack}
          disabled={backBlocked}
          className="cy-press min-h-touch rounded-md border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Scan again
        </button>
      </div>

      {/* Optional UI-only scanned flag — status remains ready until Confirm. */}
      <p className="rounded-md border border-sky-200 bg-sky-50 px-3 py-2 text-sm text-sky-900">
        Scanned. Hand bag to customer, then confirm. Status stays Ready until you
        confirm.
      </p>

      <div className="space-y-3 rounded-lg border border-slate-200 bg-white px-4 py-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Order code
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold tracking-wide text-slate-900">
            {order.code}
          </p>
        </div>

        <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-slate-500">Customer</dt>
            <dd className="font-medium text-slate-900">{order.customerName}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Phone</dt>
            <dd className="font-medium text-slate-900">{phoneDisplay}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Status</dt>
            <dd className="font-medium text-slate-900">{statusLabel}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Monthly batch</dt>
            <dd className="font-medium text-slate-900">{order.monthlyBatchCode}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-slate-500">Pickup</dt>
            <dd className="font-medium text-slate-900">
              {[order.storeName, order.storeLocation, order.storeCountry]
                .filter((part) => typeof part === "string" && part.trim().length > 0)
                .join(" · ")}
            </dd>
          </div>
        </dl>

        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Order photo
          </p>
          {order.packingPhotoRef !== null && order.packingPhotoRef.trim().length > 0 ? (
            <img
              src={order.packingPhotoRef}
              alt={["Order photo for order ", order.code].join("")}
              className="mt-2 w-full rounded-md border border-slate-200 object-cover"
            />
          ) : (
            <p className="mt-2 rounded-md border border-dashed border-slate-300 px-3 py-6 text-center text-sm text-slate-500">
              No order photo yet
            </p>
          )}
        </div>
      </div>

      {/* Confirm BELOW order detail (locked Q24) — not scan-only. */}
      <div className="space-y-2 border-t border-slate-200 pt-4">
        {!canConfirm && (
          <p className="text-sm text-amber-800">
            {batchClosed
              ? "This batch link is closed."
              : order.status === "collected"
                ? "Already collected."
                : "Order must be Ready before you can confirm handoff."}
          </p>
        )}

        {confirmError !== null && (
          <p
            className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-900"
            role="alert"
          >
            {confirmError}
          </p>
        )}

        <ButtonMorph
          state={confirmMorph}
          idleLabel="Confirm handoff"
          busyLabel="Recording"
          successLabel="Collected"
          settleMs={700}
          disabled={!canConfirm}
          onClick={onConfirm}
          onSettled={onConfirmSettled}
          className="min-h-[56px] w-full rounded-md bg-emerald-700 px-4 py-3 text-base font-semibold text-white disabled:opacity-50"
        />
        <p className="text-center text-xs text-slate-500">
          Marks this bag Collected for {order.monthlyBatchCode}
        </p>
      </div>
    </motion.section>
  );
}
