import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import { useAuthContext } from "../../contexts/AuthContext";
import { supabase } from "../../utils/supabase-client";
import {
  BATCH_NOT_FOUND,
  ORDER_STATUS_CUSTOMER_LABELS,
  buildMonthlyBatchCode,
  computeBatchFulfillmentProgress,
  computePackingProgress,
  copyTextToClipboard,
  fetchBatchShareInfo,
  formatPackedProgressLabel,
  formatUnpackedRolloverNotice,
  getNextYearMonth,
  isOrderStatus,
  prepareDropForOrders,
  type BatchShareInfo,
  type DropOrderRow,
  type OrderStatus,
  type PrepareDropResult,
} from "../../ops";
import { computeDropStage } from "../../ops/batchDrop";
import {
  ArrivalHighlight,
  ButtonMorph,
  FadeUp,
  SkeletonRow,
  StickyActionBar,
} from "../../components/motion";
import type { ButtonMorphState } from "../../components/motion";
import { ADMIN_BATCHES_PATH } from "../adminRoutes";
import { useMediaQuery } from "../components/adminHooks";
import {
  ADMIN_DESKTOP_BACK_LINK_CLASS,
  useAdminChromeBack,
} from "../components/AdminChromeContext";
import {
  OpsProgressHeader,
  PackingBagCard,
  buildCascadeDelays,
  NO_EXIT_CASCADE,
  type OpsExitCustom,
} from "../components/ops";
import { CopyLinkButton, type CopyLinkState } from "../components/ops/CopyLinkButton";
import { DropShareStoreLinkCard } from "../components/ops/DropShareStoreLinkCard";
import { DropStageStepper } from "../components/ops/DropStageStepper";
import { ReadyBeat } from "../components/ops/ReadyBeat";

const SECTION_CLASS =
  "rounded-xl border border-gray-200 bg-white p-4 shadow-sm";

interface BatchHeader {
  id: string;
  monthly_batch_code: string;
  year_month: string;
  store_id: string;
  scanner_token: string;
  closed_at: string | null;
  stores: { name: string; store_code: string } | null;
}

/** What the seller just did, shown as a short log under the header. */
interface DropActivity {
  /** Increments per action; drives the arrival highlight. */
  id: number;
  /** Short log lines, newest action only. */
  lines: string[];
  /** True when at least one bag became Ready (shows "Customers can see Ready"). */
  customersCanSeeReady: boolean;
  /** Next batch link when unpacked orders rolled over. */
  nextBatchLink: { id: string; code: string } | null;
}

/** md breakpoint: below it the primary actions live in the sticky thumb bar. */
const TABLET_UP_QUERY = "(min-width: 768px)";
/** How long the copy control shows "Copied" before it returns to idle. */
const COPIED_RESET_MS = 1500;
/** Stepper stop labels, in order. */
const STAGE_STOPS: ReadonlyArray<string> = ["Packing", "Packed", "Ready"];
/**
 * Batches whose Mark ready beat already played in this browser session.
 * Keeps the T3 moment to once per batch. Reloading the page resets it.
 */
const READY_BEAT_PLAYED_BATCHES: Set<string> = new Set<string>();

const primaryButtonClass =
  "inline-flex flex-1 items-center justify-center rounded-lg bg-cy-brand px-4 text-base font-semibold text-white hover:bg-cy-deep disabled:cursor-not-allowed disabled:opacity-50";
const secondaryButtonClass =
  "inline-flex items-center justify-center rounded-lg border border-cy-brand bg-white px-4 text-sm font-medium text-cy-deep hover:bg-cy-soft/20 disabled:cursor-not-allowed disabled:opacity-50";
const chipButtonClass =
  "cy-press inline-flex min-h-touch items-center rounded-lg bg-gray-100 px-4 text-sm font-medium text-gray-700 hover:bg-gray-200";

/**
 * Seller Prepare drop / Mark ready + Share store link for one monthly batch.
 * Packed bags are marked Ready for pickup; any unpacked bags (confirmed / packing)
 * automatically move to next month's batch.
 */
const BatchDropPage: React.FC = () => {
  const { batchId } = useParams<{ batchId: string }>();
  const { user } = useAuthContext();
  const isTabletUp = useMediaQuery(TABLET_UP_QUERY);
  useAdminChromeBack({ backTo: ADMIN_BATCHES_PATH, backLabel: "Batches" });

  const [batch, setBatch] = useState<BatchHeader | null>(null);
  const [orders, setOrders] = useState<DropOrderRow[]>([]);
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(
    () => new Set()
  );
  const [shareInfo, setShareInfo] = useState<BatchShareInfo | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [busy, setBusy] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  /** Only used for the "could not copy automatically" fallback that shows the link. */
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  // Alive layer state
  const [copyState, setCopyState] = useState<CopyLinkState>("idle");
  const [copyCount, setCopyCount] = useState<number>(0);
  const [readyBtn, setReadyBtn] = useState<ButtonMorphState>("idle");
  const [activity, setActivity] = useState<DropActivity | null>(null);
  const [beatActive, setBeatActive] = useState<boolean>(false);
  const [exitCascade, setExitCascade] =
    useState<OpsExitCustom>(NO_EXIT_CASCADE);

  const fulfillment = useMemo(
    () =>
      computeBatchFulfillmentProgress(
        batchId ?? "",
        orders.map((o) => ({ status: o.status }))
      ),
    [batchId, orders]
  );

  const packing = useMemo(
    () =>
      computePackingProgress(
        batchId ?? "",
        orders.map((o) => ({ status: o.status }))
      ),
    [batchId, orders]
  );

  const stage = useMemo(() => computeDropStage(fulfillment), [fulfillment]);

  const packedOrders = useMemo(
    () => orders.filter((order) => order.status === "packed"),
    [orders]
  );

  const unpackedOrders = useMemo(
    () =>
      orders.filter(
        (order) => order.status === "packing" || order.status === "confirmed"
      ),
    [orders]
  );

  const selectedPackedOrders = useMemo(
    () => packedOrders.filter((order) => selectedIds.has(order.id)),
    [packedOrders, selectedIds]
  );

  const nextBatchCode = useMemo(() => {
    if (!batch || !batch.stores) {
      return "next month's batch";
    }
    try {
      const nextYm = getNextYearMonth(batch.year_month);
      return buildMonthlyBatchCode(nextYm, batch.stores.store_code);
    } catch {
      return "next month's batch";
    }
  }, [batch]);

  /**
   * Loads the batch, its orders and the share link.
   * `silent` refreshes without the page skeleton so animations and the
   * Mark ready beat are not torn down by a reload, and keeps the current error.
   */
  const load = useCallback(
    async (options?: { silent?: boolean }): Promise<void> => {
      const silent = options?.silent === true;
      if (!batchId || batchId.trim().length === 0) {
        setErrorMessage("Missing batch id.");
        setLoading(false);
        return;
      }

      if (!silent) {
        setLoading(true);
        setErrorMessage(null);
      }

      const { data: batchRow, error: batchError } = await supabase
        .from("monthly_batches")
        .select(
          "id, monthly_batch_code, year_month, store_id, scanner_token, closed_at, stores ( name, store_code )"
        )
        .eq("id", batchId)
        .maybeSingle();

      if (batchError) {
        setErrorMessage(batchError.message);
        setBatch(null);
        setOrders([]);
        setShareInfo(null);
        setLoading(false);
        return;
      }
      if (!batchRow) {
        setErrorMessage("Monthly batch not found.");
        setBatch(null);
        setOrders([]);
        setShareInfo(null);
        setLoading(false);
        return;
      }

      const storesRaw = batchRow.stores;
      const storesValue: BatchHeader["stores"] =
        storesRaw !== null &&
        typeof storesRaw === "object" &&
        "name" in storesRaw &&
        "store_code" in storesRaw
          ? {
              name: String(storesRaw.name),
              store_code: String(storesRaw.store_code),
            }
          : null;

      setBatch({
        id: batchRow.id,
        monthly_batch_code: batchRow.monthly_batch_code,
        year_month: batchRow.year_month,
        store_id: batchRow.store_id,
        scanner_token: batchRow.scanner_token,
        closed_at: batchRow.closed_at,
        stores: storesValue,
      });

      const { data: orderRows, error: orderError } = await supabase
        .from("ops_orders")
        .select("id, code, status, customer_name, created_at, monthly_batch_id")
        .eq("monthly_batch_id", batchId)
        .order("created_at", { ascending: true });

      if (orderError) {
        setErrorMessage(orderError.message);
        setOrders([]);
        setLoading(false);
        return;
      }

      const mapped: DropOrderRow[] = Array.isArray(orderRows)
        ? orderRows.map((row) => ({
            id: row.id,
            code: row.code,
            status: row.status,
            customer_name: row.customer_name,
            created_at: row.created_at,
            monthly_batch_id: row.monthly_batch_id,
          }))
        : [];
      setOrders(mapped);

      const defaultSelected = new Set(
        mapped
          .filter((order) => order.status === "packed")
          .map((order) => order.id)
      );
      setSelectedIds(defaultSelected);

      try {
        const share = await fetchBatchShareInfo(supabase, batchId);
        setShareInfo(share);
      } catch (err) {
        console.error("Share link load failed:", err);
        setErrorMessage("Could not load the store link. Try again.");
        setShareInfo(null);
      }

      setLoading(false);
    },
    [batchId]
  );

  useEffect(() => {
    void load();
  }, [load]);

  // "Copied" returns to idle after about 1.5s (T1).
  useEffect(() => {
    if (copyState !== "copied") {
      return undefined;
    }
    const timer = setTimeout(() => setCopyState("idle"), COPIED_RESET_MS);
    return () => clearTimeout(timer);
  }, [copyState]);

  const statusLabel = (status: string): string => {
    if (isOrderStatus(status)) {
      const key: OrderStatus = status;
      return ORDER_STATUS_CUSTOMER_LABELS[key];
    }
    return status;
  };

  const toggleOrder = (orderId: string): void => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(orderId)) {
        next.delete(orderId);
      } else {
        next.add(orderId);
      }
      return next;
    });
  };

  const selectAllPacked = (): void => {
    setSelectedIds(new Set(packedOrders.map((order) => order.id)));
  };

  const clearSelection = (): void => {
    setSelectedIds(new Set());
  };

  /**
   * Records the outcome of a drop run: the log line, the button state, the
   * once-per-batch Mark ready beat and any failure message. Call it after the
   * refresh so the chip and stepper have already moved.
   */
  const announceDrop = (result: PrepareDropResult): void => {
    const rolledCount = result.unpackedsMovedToNextBatch.length;
    const readyCount = result.packedMarkedReady.length;
    const failCount = result.failed.length;
    const totalAffected = rolledCount + readyCount;

    const lines: string[] = [];
    if (readyCount > 0) {
      lines.push(
        [
          "Marked ",
          String(readyCount),
          readyCount === 1 ? " packed bag" : " packed bags",
          " Ready",
        ].join("")
      );
    }
    if (rolledCount > 0) {
      const targetCode = result.nextBatch?.monthlyBatchCode ?? nextBatchCode;
      lines.push(
        [
          "Moved ",
          String(rolledCount),
          rolledCount === 1 ? " unpacked bag" : " unpacked bags",
          " to ",
          targetCode,
        ].join("")
      );
    }
    if (lines.length === 0 && failCount === 0) {
      lines.push("Selected bags were already ready for pickup.");
    }

    setActivity((previous) => ({
      id: (previous === null ? 0 : previous.id) + 1,
      lines,
      customersCanSeeReady: readyCount > 0,
      nextBatchLink:
        rolledCount > 0 && result.nextBatch !== null
          ? {
              id: result.nextBatch.id,
              code: result.nextBatch.monthlyBatchCode,
            }
          : null,
    }));

    if (failCount > 0) {
      console.error("Prepare drop failures:", result.failed);
      setErrorMessage(
        [
          String(failCount),
          failCount === 1 ? " bag did not move." : " bags did not move.",
          " Try again for those.",
        ].join("")
      );
    }

    const clean = totalAffected > 0 && failCount === 0;
    setReadyBtn(clean ? "success" : "idle");

    // The T3 beat: once per batch, only when packed bags moved cleanly to Ready.
    if (
      clean &&
      readyCount > 0 &&
      typeof batchId === "string" &&
      !READY_BEAT_PLAYED_BATCHES.has(batchId)
    ) {
      READY_BEAT_PLAYED_BATCHES.add(batchId);
      setBeatActive(true);
    }
  };

  /**
   * Runs Prepare drop: marks selected packed orders Ready and automatically
   * moves any unpacked orders in this batch to next month's batch.
   */
  const runPrepareDrop = async (): Promise<void> => {
    const ordersToProcess = [...selectedPackedOrders, ...unpackedOrders];
    if (ordersToProcess.length === 0) {
      setErrorMessage("No packed or unpacked orders left to process.");
      return;
    }
    if (unpackedOrders.length > 0 && (!batch || !batch.stores)) {
      setErrorMessage("Store info missing; cannot roll unpacked orders to next batch.");
      return;
    }

    setBusy(true);
    setReadyBtn("busy");
    setErrorMessage(null);
    setInfoMessage(null);

    try {
      const result = await prepareDropForOrders(supabase, {
        orders: ordersToProcess,
        actorRef: user?.id ?? null,
        nextBatchContext:
          batch && batch.stores
            ? {
                storeId: batch.store_id,
                storeCode: batch.stores.store_code,
                currentYearMonth: batch.year_month,
              }
            : undefined,
      });

      setExitCascade(buildCascadeDelays(ordersToProcess.map((o) => o.id)));
      await load({ silent: true });
      announceDrop(result);
    } catch (err) {
      console.error("Prepare drop failed:", err);
      setErrorMessage("Could not finish prepare drop. Refresh and try again.");
      setReadyBtn("idle");
    } finally {
      setBusy(false);
    }
  };

  /** Copies the monthly batch scanner URL only. Never changes order status. */
  const runShareLink = async (): Promise<void> => {
    setBusy(true);
    setCopyState("busy");
    setErrorMessage(null);
    setInfoMessage(null);
    let copiedOk = false;

    try {
      const share =
        shareInfo ??
        (batchId ? await fetchBatchShareInfo(supabase, batchId) : null);

      if (share === null) {
        setErrorMessage("Share link unavailable for this batch.");
        return;
      }

      setShareInfo(share);

      const copied = await copyTextToClipboard(share.scannerUrl);
      if (copied) {
        copiedOk = true;
        setCopyCount((count) => count + 1);
      } else {
        const closedNote = share.isClosed
          ? " (batch closed - link is for reference only)"
          : "";
        setInfoMessage(
          [
            "Could not copy automatically. Store link: ",
            share.scannerUrl,
            closedNote,
          ].join("")
        );
      }
    } catch (err) {
      console.error("Share store link failed:", err);
      setErrorMessage("Could not copy the store link. Try again.");
    } finally {
      setCopyState(copiedOk ? "copied" : "idle");
      setBusy(false);
    }
  };

  const requestPrepareDrop = (): void => {
    setInfoMessage(null);
    setErrorMessage(null);
    void runPrepareDrop();
  };

  const requestShareLink = (): void => {
    setErrorMessage(null);
    void runShareLink();
  };

  if (loading) {
    return (
      <div className="max-w-4xl space-y-3" aria-busy="true">
        <SkeletonRow />
        <SkeletonRow />
        <SkeletonRow />
      </div>
    );
  }

  if (batch === null) {
    return (
      <div className="space-y-4">
        <Link to={ADMIN_BATCHES_PATH} className={ADMIN_DESKTOP_BACK_LINK_CLASS}>
          ← Back to batches
        </Link>
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <p className="font-medium">{errorMessage ?? BATCH_NOT_FOUND.title}</p>
          {errorMessage === null ? (
            <p className="mt-1 text-red-700">{BATCH_NOT_FOUND.body}</p>
          ) : null}
        </div>
      </div>
    );
  }

  const storeLabel = batch.stores
    ? [batch.stores.name, " (", batch.stores.store_code, ")"].join("")
    : "-";

  const headerSubtitle = [
    batch.year_month,
    batch.stores ? batch.stores.name : "",
  ]
    .filter((part) => part.length > 0)
    .join(" · ");

  const readyTotal = fulfillment.readyCount + fulfillment.collectedCount;
  const canSubmitDrop =
    selectedPackedOrders.length > 0 || unpackedOrders.length > 0;
  const primaryIdleLabel =
    selectedPackedOrders.length === 0 && unpackedOrders.length > 0
      ? `Move unpacked to ${nextBatchCode}`
      : "Mark ready";

  const markReadyButton = (
    <ButtonMorph
      state={readyBtn}
      idleLabel={primaryIdleLabel}
      busyLabel="Working"
      successLabel={selectedPackedOrders.length > 0 ? "Ready" : "Moved"}
      onClick={requestPrepareDrop}
      onSettled={() => setReadyBtn("idle")}
      disabled={busy || !canSubmitDrop}
      className={primaryButtonClass}
    />
  );

  return (
    <div className="max-w-4xl space-y-4">
      <div>
        <Link to={ADMIN_BATCHES_PATH} className={ADMIN_DESKTOP_BACK_LINK_CLASS}>
          ← Back to batches
        </Link>
        {/* The title lives in the top bar below lg (see UX-06 handoff). */}
        <h1 className="hidden text-2xl font-bold text-gray-900 lg:block">
          Prepare drop
        </h1>
      </div>

      <OpsProgressHeader
        title={batch.monthly_batch_code}
        subtitle={headerSubtitle}
        current={readyTotal}
        total={fulfillment.total}
        countSuffix="ready"
        complete={fulfillment.total > 0 && readyTotal === fulfillment.total}
        ringLabel="Bags ready"
      />

      <section
        aria-label="Batch status"
        className="space-y-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
      >
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-semibold text-gray-800">
            {storeLabel} · {fulfillment.total}{" "}
            {fulfillment.total === 1 ? "order" : "orders"}
          </p>
          <ArrivalHighlight changeKey={stage.label} className="rounded-full">
            <span className="inline-flex whitespace-nowrap rounded-full bg-cy-brand/10 px-3 py-1 text-sm font-semibold text-cy-deep">
              {stage.label}
            </span>
          </ArrivalHighlight>
        </div>
        <DropStageStepper
          stops={STAGE_STOPS}
          index={stage.index}
          label="Batch progress"
        />
        <p className="text-xs text-cy-muted">
          {formatPackedProgressLabel(packing.packedCount, packing.total)} ·{" "}
          {fulfillment.readyPendingLabel}
        </p>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/admin/orders/new"
            className="cy-press inline-flex min-h-touch items-center rounded-lg border border-gray-300 px-4 text-sm font-medium text-gray-800 hover:bg-gray-50"
          >
            Create order
          </Link>
          <Link
            to={["/admin/batches/", batch.id, "/packing"].join("")}
            className="cy-press inline-flex min-h-touch items-center rounded-lg border border-cy-brand px-4 text-sm font-medium text-cy-deep hover:bg-cy-soft/20"
          >
            Packing
          </Link>
        </div>
      </section>

      <DropShareStoreLinkCard
        shareInfo={shareInfo}
        copyState={copyState}
        onCopy={requestShareLink}
        copyCount={copyCount}
        busy={busy}
        infoMessage={infoMessage}
        prominent
      />

      {errorMessage !== null && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {errorMessage}
        </div>
      )}

      {/* Latest action log. The wash fires when a new action arrives. */}
      <ArrivalHighlight
        changeKey={activity === null ? 0 : activity.id}
        className="rounded-lg empty:hidden"
      >
        {activity !== null ? (
          <div
            role="status"
            className="rounded-lg border border-cy-brand/20 bg-cy-brand/5 px-4 py-3 text-sm text-cy-ink"
          >
            <ul className="space-y-1">
              {activity.lines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            {activity.nextBatchLink !== null ? (
              <p className="mt-2">
                <Link
                  to={`/admin/batches/${activity.nextBatchLink.id}/packing`}
                  className="font-semibold text-cy-brand hover:underline"
                >
                  Open {activity.nextBatchLink.code} packing →
                </Link>
              </p>
            ) : null}
            {/* Aftermath waits for the beat (or its skip), then fades in. */}
            {activity.customersCanSeeReady && !beatActive ? (
              <FadeUp>
                <p className="mt-2 font-semibold text-cy-deep">
                  Customers can see Ready
                </p>
              </FadeUp>
            ) : null}
          </div>
        ) : null}
      </ArrivalHighlight>

      {unpackedOrders.length > 0 ? (
        <section
          aria-label="Unpacked orders auto-rollover"
          className={`${SECTION_CLASS} border-amber-200/80 bg-amber-50/40 space-y-3`}
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-amber-800/90">
                Auto-move to next batch
              </p>
              <p className="mt-0.5 text-sm font-medium text-gray-900">
                {formatUnpackedRolloverNotice(unpackedOrders.length, nextBatchCode)}
              </p>
            </div>
            <span className="inline-flex shrink-0 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-900">
              {unpackedOrders.length} unpacked
            </span>
          </div>
          <ul className="divide-y divide-amber-200/60 overflow-hidden rounded-lg border border-amber-200/80 bg-white">
            {unpackedOrders.map((order) => (
              <li
                key={order.id}
                className="flex min-h-touch items-center justify-between gap-3 px-3 py-2"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <Link
                    to={`/admin/orders/${order.id}`}
                    className="font-mono text-sm font-bold text-cy-brand hover:underline"
                  >
                    {order.code}
                  </Link>
                  <span className="truncate text-sm font-medium text-gray-800">
                    {order.customer_name}
                  </span>
                </div>
                <span className="shrink-0 rounded-full bg-amber-100/80 px-2 py-0.5 text-xs font-medium text-amber-900">
                  → {nextBatchCode}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className={`${SECTION_CLASS} space-y-4`}>
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Mark ready</h2>
          <p className="mt-1 text-sm text-gray-600">
            Moves selected packed bags to Ready for pickup and starts the
            overdue clock from this drop. Any unpacked bags automatically roll
            over to {nextBatchCode}.
          </p>
        </div>

        {packedOrders.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={selectAllPacked}
              className={chipButtonClass}
            >
              Select all packed
            </button>
            <button
              type="button"
              onClick={clearSelection}
              className={chipButtonClass}
            >
              Clear
            </button>
          </div>
        ) : null}

        {packedOrders.length === 0 ? (
          <p className="text-sm text-gray-500">
            {unpackedOrders.length > 0
              ? `No packed bags ready to drop. Use the button below to move unpacked bags to ${nextBatchCode}.`
              : "No packed orders left to mark ready."}
          </p>
        ) : (
          <ul className="relative space-y-2">
            <AnimatePresence
              initial={false}
              mode="popLayout"
              custom={exitCascade}
            >
              {packedOrders.map((order) => (
                <PackingBagCard
                  key={order.id}
                  itemId={order.id}
                  code={order.code}
                  subtitle={order.customer_name}
                  statusLabel={statusLabel(order.status)}
                  selectable
                  selected={selectedIds.has(order.id)}
                  onToggleSelect={toggleOrder}
                />
              ))}
            </AnimatePresence>
          </ul>
        )}

        {/* Inline from md up; below md Mark ready lives in the thumb bar. */}
        {isTabletUp ? (
          <div className="flex items-center gap-3">{markReadyButton}</div>
        ) : null}
      </section>

      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-100 px-4 py-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-800">
            Sales this month
          </h2>
        </div>

        {/* Phone: cards, no horizontal scroll. */}
        <ul className="space-y-2 p-3 md:hidden">
          {orders.map((order) => (
            <PackingBagCard
              key={order.id}
              itemId={order.id}
              code={order.code}
              subtitle={order.customer_name}
              statusLabel={statusLabel(order.status)}
              href={["/admin/orders/", order.id].join("")}
              animateIn={false}
            />
          ))}
        </ul>

        {/* md and up: the table. */}
        <div className="hidden overflow-x-auto md:block">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-2 text-left text-xs font-semibold uppercase text-gray-600">
                  Code
                </th>
                <th className="px-4 py-2 text-left text-xs font-semibold uppercase text-gray-600">
                  Customer
                </th>
                <th className="px-4 py-2 text-left text-xs font-semibold uppercase text-gray-600">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {orders.map((order) => (
                <tr key={order.id}>
                  <td className="px-4 py-2 text-sm">
                    <Link
                      to={`/admin/orders/${order.id}`}
                      className="font-mono font-semibold text-cy-brand hover:underline"
                    >
                      {order.code}
                    </Link>
                  </td>
                  <td className="px-4 py-2 text-sm text-gray-800">
                    {order.customer_name}
                  </td>
                  <td className="px-4 py-2 text-sm">
                    <span className="inline-flex rounded-full bg-cy-brand/10 px-2 py-0.5 text-xs font-medium text-cy-deep">
                      {statusLabel(order.status)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <ReadyBeat
        active={beatActive}
        onDone={() => setBeatActive(false)}
        message="Ready for the store"
      />

      {/* Thumb zone: Copy store link (secondary) and Mark ready (primary). */}
      {!isTabletUp ? (
        <StickyActionBar>
          <CopyLinkButton
            state={copyState}
            onClick={requestShareLink}
            disabled={busy || shareInfo === null}
            className={`px-3 ${secondaryButtonClass}`}
          />
          {markReadyButton}
        </StickyActionBar>
      ) : null}
    </div>
  );
};

export default BatchDropPage;
