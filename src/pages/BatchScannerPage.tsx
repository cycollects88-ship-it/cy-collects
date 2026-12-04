/**
 * Public store scanner at /batch/:token — no login (AGENT-06).
 * Scan bag sticker → order detail + packing photo (status stays ready) →
 * Confirm button BELOW detail → collected → simple store success only.
 * Customer branded thank-you belongs on /o/{code} (AGENT-05/08).
 *
 * Dual-confirm: store_only authoritative now; RPC may require customer
 * packing-photo confirm later when collect_confirm_mode = both_required.
 */

import React, { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import {
  canConfirmStoreCollect,
  confirmBatchOrderCollected,
  describeBatchCollectError,
  describeBatchScanError,
  fetchBatchByScannerToken,
  formatYearMonthLabel,
  isScannerBatchClosed,
  lookupBatchOrderForScan,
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
import { QrCameraScanner } from "../scanner/QrCameraScanner";
import { supabase } from "../utils/supabase-client";

type BatchLoadState =
  | { kind: "loading" }
  | { kind: "missing" }
  | { kind: "error"; message: string }
  | { kind: "ready"; batch: BatchScannerBatch };

type ScanViewState =
  | { kind: "idle" }
  | { kind: "resolving" }
  | { kind: "fail"; message: string }
  | { kind: "detail"; order: BatchScannerOrder; batchClosed: boolean }
  | {
      kind: "success";
      message: string;
      code: string;
      batchClosed: boolean;
      collectedCount: number;
      totalCount: number;
    };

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

  const [batchState, setBatchState] = useState<BatchLoadState>({ kind: "loading" });
  const [scanState, setScanState] = useState<ScanViewState>({ kind: "idle" });
  const [manualCode, setManualCode] = useState("");
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);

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
      const message =
        err instanceof Error ? err.message : "Could not load this store link.";
      setBatchState({ kind: "error", message });
    }
  }, [routeToken]);

  useEffect(() => {
    setBatchState({ kind: "loading" });
    setScanState({ kind: "idle" });
    setConfirmError(null);
    void refreshBatch();
  }, [refreshBatch]);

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
        setScanState({
          kind: "fail",
          message: "This month's batch link is closed — all orders are collected.",
        });
        return;
      }

      setConfirmError(null);
      setScanState({ kind: "resolving" });

      try {
        const result = await lookupBatchOrderForScan(supabase, routeToken, raw);
        if (!result.ok) {
          setScanState({
            kind: "fail",
            message: describeBatchScanError(result.error),
          });
          return;
        }

        // Optional UI-only "scanned" presentation — status remains ready.
        setScanState({
          kind: "detail",
          order: result.order,
          batchClosed: result.batchClosed,
        });
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : "Could not resolve that scan.";
        setScanState({ kind: "fail", message });
      }
    },
    [batchState, routeToken]
  );

  const handleCameraScan = useCallback(
    (rawValue: string): void => {
      if (scanState.kind === "resolving" || confirmBusy) {
        return;
      }
      void resolveScan(rawValue);
    },
    [confirmBusy, resolveScan, scanState.kind]
  );

  const handleManualSubmit = (event: React.FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const trimmed = manualCode.trim();
    if (trimmed.length === 0) {
      return;
    }
    void resolveScan(trimmed);
  };

  /**
   * Confirm below order detail → ready→collected (actor_type=batch).
   * Simple store success only — no branded thank-you / handwriting.
   */
  const handleConfirmHandoff = async (): Promise<void> => {
    if (routeToken === null || scanState.kind !== "detail") {
      return;
    }
    if (!canConfirmStoreCollect(scanState.order, scanState.batchClosed)) {
      return;
    }

    setConfirmBusy(true);
    setConfirmError(null);

    try {
      const result = await confirmBatchOrderCollected(
        supabase,
        routeToken,
        scanState.order.code
      );

      if (!result.ok) {
        setConfirmError(describeBatchCollectError(result));
        if (result.error === "batch_closed") {
          await refreshBatch();
        }
        return;
      }

      setScanState({
        kind: "success",
        message: STORE_COLLECT_SUCCESS_MESSAGE,
        code: result.code,
        batchClosed: result.batchClosed,
        collectedCount: result.collectedCount,
        totalCount: result.totalCount,
      });
      setManualCode("");
      await refreshBatch();
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Could not record handoff.";
      setConfirmError(message);
    } finally {
      setConfirmBusy(false);
    }
  };

  const handleScanAnother = (): void => {
    setConfirmError(null);
    setScanState({ kind: "idle" });
  };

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
        <p className="text-sm text-slate-600">Loading this month&apos;s batch…</p>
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
          className="mt-4 rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white"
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
    confirmBusy ||
    scanState.kind === "resolving" ||
    scanState.kind === "detail" ||
    scanState.kind === "success";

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
          {[
            "Collected ",
            String(batch.collectedCount),
            " of ",
            String(batch.totalCount),
            " · Ready ",
            String(batch.readyCount),
          ].join("")}
        </p>
      </header>

      {closed ? (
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
            scanState.kind === "resolving") && (
            <section className="mt-6 space-y-4">
              <h2 className="text-base font-semibold text-slate-900">Scan bag sticker</h2>
              <QrCameraScanner paused={cameraPaused} onScan={handleCameraScan} />

              <form onSubmit={handleManualSubmit} className="space-y-2">
                <label
                  htmlFor="manual-order-code"
                  className="block text-sm font-medium text-slate-700"
                >
                  Or enter order code
                </label>
                <div className="flex gap-2">
                  <input
                    id="manual-order-code"
                    type="text"
                    autoComplete="off"
                    spellCheck={false}
                    value={manualCode}
                    onChange={(event) => {
                      setManualCode(event.target.value.toUpperCase());
                    }}
                    placeholder="e.g. A7K2M9"
                    className="min-w-0 flex-1 rounded-md border border-slate-300 px-3 py-2 font-mono text-sm uppercase tracking-wide text-slate-900"
                  />
                  <button
                    type="submit"
                    disabled={manualCode.trim().length < 4 || scanState.kind === "resolving"}
                    className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Look up
                  </button>
                </div>
              </form>

              {scanState.kind === "resolving" && (
                <p className="text-sm text-slate-600">Checking this batch…</p>
              )}
              {scanState.kind === "fail" && (
                <p
                  className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900"
                  role="alert"
                >
                  {scanState.message}
                </p>
              )}
            </section>
          )}

          {scanState.kind === "detail" && (
            <ScannedOrderDetail
              order={scanState.order}
              batchClosed={scanState.batchClosed}
              confirmBusy={confirmBusy}
              confirmError={confirmError}
              onConfirm={() => {
                void handleConfirmHandoff();
              }}
              onBack={handleScanAnother}
            />
          )}

          {scanState.kind === "success" && (
            <section className="mt-6 space-y-4">
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-5">
                <p className="text-base font-semibold text-emerald-900">
                  {scanState.message}
                </p>
                <p className="mt-1 font-mono text-sm text-emerald-800">
                  {scanState.code}
                </p>
                <p className="mt-2 text-sm text-emerald-800">
                  {[
                    "Collected ",
                    String(scanState.collectedCount),
                    " of ",
                    String(scanState.totalCount),
                  ].join("")}
                </p>
              </div>

              {scanState.batchClosed ? (
                <p className="text-sm text-slate-600">
                  All orders in this month&apos;s batch are collected. This link is now
                  closed.
                </p>
              ) : (
                <button
                  type="button"
                  onClick={handleScanAnother}
                  className="w-full rounded-md bg-slate-900 px-4 py-3 text-sm font-medium text-white"
                >
                  Scan next bag
                </button>
              )}
            </section>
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
 * Order detail + packing photo with Confirm BELOW the detail (Q24).
 * Scan does not collect — Confirm does.
 */
function ScannedOrderDetail(props: {
  order: BatchScannerOrder;
  batchClosed: boolean;
  confirmBusy: boolean;
  confirmError: string | null;
  onConfirm: () => void;
  onBack: () => void;
}): React.ReactElement {
  const { order, batchClosed, confirmBusy, confirmError, onConfirm, onBack } = props;
  const canConfirm = canConfirmStoreCollect(order, batchClosed);
  const statusLabel = ORDER_STATUS_CUSTOMER_LABELS[order.status];
  const phoneDisplay = formatPhoneForDisplay(order.customerPhone);

  return (
    <section className="mt-6 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-slate-900">Order detail</h2>
        <button
          type="button"
          onClick={onBack}
          className="text-sm font-medium text-slate-600 underline-offset-2 hover:underline"
        >
          Scan again
        </button>
      </div>

      {/* Optional UI-only scanned flag — status remains ready until Confirm. */}
      <p className="rounded-md border border-sky-200 bg-sky-50 px-3 py-2 text-sm text-sky-900">
        Scanned — confirm handoff below. Status stays Ready until you confirm.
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
            Packing photo
          </p>
          {order.packingPhotoRef !== null && order.packingPhotoRef.trim().length > 0 ? (
            <img
              src={order.packingPhotoRef}
              alt={["Packing photo for order ", order.code].join("")}
              className="mt-2 w-full rounded-md border border-slate-200 object-cover"
            />
          ) : (
            <p className="mt-2 rounded-md border border-dashed border-slate-300 px-3 py-6 text-center text-sm text-slate-500">
              No packing photo attached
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

        <button
          type="button"
          disabled={!canConfirm || confirmBusy}
          onClick={onConfirm}
          className="w-full rounded-md bg-emerald-700 px-4 py-3 text-base font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          {confirmBusy ? "Recording…" : "Confirm handoff"}
        </button>
        <p className="text-center text-xs text-slate-500">
          Marks this bag Collected for {order.monthlyBatchCode}
        </p>
      </div>
    </section>
  );
}
