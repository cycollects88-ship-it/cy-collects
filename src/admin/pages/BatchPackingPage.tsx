import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { useAuthContext } from "../../contexts/AuthContext";
import { supabase } from "../../utils/supabase-client";
import {
  computePackingProgress,
  isStatusPackedOrBeyond,
  isStatusUnpackeds,
  type BatchPackingProgress,
} from "../../ops/packingProgress";
import { markOrderPacked, markOrdersPacked } from "../../ops/markPacked";
import {
  BATCH_NOT_FOUND,
  ORDER_STATUS_CUSTOMER_LABELS,
  PACKING_ALL_PACKED,
  isOrderStatus,
  type OrderStatus,
} from "../../ops";
import {
  CountTick,
  EASE_OUT,
  SkeletonRow,
  StickyActionBar,
  UndoRibbon,
  useLatest,
  useMotionPreference,
  useUndoWindow,
  vibrate,
} from "../../components/motion";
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
import { PackingPhoto } from "../../tracking/PackingPhoto";

type PackingMode = "one_by_one" | "bulk" | "partial_bulk";

interface BatchHeader {
  id: string;
  monthly_batch_code: string;
  year_month: string;
  store_id: string;
  stores: { name: string; store_code: string } | null;
}

interface PackingOrderRow {
  id: string;
  code: string;
  status: string;
  customer_name: string;
  created_at: string;
  packing_photo_ref: string | null;
}

function packingPhotoSrc(ref: string | null): string | null {
  if (ref === null || ref.trim().length === 0) {
    return null;
  }
  return ref;
}

function orderDetailPath(orderId: string): string {
  return ["/admin/orders/", orderId].join("");
}

/** md breakpoint: below it the primary actions live in the sticky thumb bar. */
const TABLET_UP_QUERY = "(min-width: 768px)";
/** How long a just-marked row stays visible with its check drawing before it collapses. */
const LEAVE_DWELL_MS = 180;
/** Ignore a second Mark packed tap this soon after the first (a double-tap would skip a bag). */
const DOUBLE_TAP_GUARD_MS = 200;
/** Lift for the undo ribbon so it floats above the StickyActionBar. */
const STICKY_BAR_OFFSET_PX = 72;
/** Vibration for Android after a one-by-one mark. iPhone has none. */
const MARK_HAPTIC_MS = 12;

/** Mode toggle options. one_by_one stays the default. */
const MODE_OPTIONS: ReadonlyArray<{ value: PackingMode; label: string }> = [
  { value: "one_by_one", label: "One-by-one" },
  { value: "bulk", label: "Bulk" },
  { value: "partial_bulk", label: "Partial bulk" },
];

/**
 * Seller Packing page for one monthly batch (AGENT-03, reworked by AGENT-UX-08).
 * Lands on mark packed (one-by-one, bulk, or partial bulk). Stickers are a
 * secondary link to the print page (all / remaining scopes).
 *
 * Marking is optimistic with a deferred commit: the UI changes at once, an
 * undo ribbon stays open for 5s, and only then does the status write fire
 * (the status machine is forward-only, so there is no "unpack"). A new mark,
 * leaving the page, or hiding the tab flushes the pending write immediately.
 * Multi-session: progress is status in the DB; reload resumes unpacked bags.
 */
const BatchPackingPage: React.FC = () => {
  const { batchId } = useParams<{ batchId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuthContext();
  const { reduced } = useMotionPreference();
  const isTabletUp = useMediaQuery(TABLET_UP_QUERY);
  useAdminChromeBack({ backTo: ADMIN_BATCHES_PATH, backLabel: "Batches" });

  const [mode, setMode] = useState<PackingMode>("one_by_one");
  const [batch, setBatch] = useState<BatchHeader | null>(null);
  const [orders, setOrders] = useState<PackingOrderRow[]>([]);
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(
    () => new Set()
  );
  const [oneByOneIndex, setOneByOneIndex] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  /** Rows just marked: they keep their check visible for a moment, then collapse. */
  const [leavingIds, setLeavingIds] = useState<ReadonlySet<string>>(() => new Set());
  /** Per-row exit delays for the bulk cascade (read by leaving cards). */
  const [exitCascade, setExitCascade] = useState<OpsExitCustom>(NO_EXIT_CASCADE);
  /** Incremented once when a session completes; drives the ring sparkle. */
  const [sparkleCount, setSparkleCount] = useState<number>(0);
  const [showPacked, setShowPacked] = useState<boolean>(false);

  /** Packed-or-beyond count when the page loaded, for the "so far" label. */
  const startPackedRef = useRef<number>(0);
  /** Monotonic id of the latest mark, so only the latest commit can celebrate. */
  const markTokenRef = useRef<number>(0);
  const lastMarkAtRef = useRef<number>(0);
  const leaveTimersRef = useRef<number[]>([]);
  const ordersRef = useLatest(orders);

  const progress: BatchPackingProgress = useMemo(
    () =>
      computePackingProgress(batchId ?? "", orders.map((o) => ({ status: o.status }))),
    [batchId, orders]
  );

  const unpackeds = useMemo(
    () => orders.filter((order) => isStatusUnpackeds(order.status)),
    [orders]
  );

  /** Rows shown in the "to pack" list: still packing, or just marked and about to collapse. */
  const pendingRows = useMemo(
    () =>
      orders.filter(
        (order) => isStatusUnpackeds(order.status) || leavingIds.has(order.id)
      ),
    [orders, leavingIds]
  );

  /** Rows shown in the Packed group (the ones that already collapsed). */
  const packedRows = useMemo(
    () =>
      orders.filter(
        (order) => isStatusPackedOrBeyond(order.status) && !leavingIds.has(order.id)
      ),
    [orders, leavingIds]
  );

  const load = useCallback(async () => {
    if (!batchId || batchId.trim().length === 0) {
      setErrorMessage("Missing batch id.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setErrorMessage(null);

    const { data: batchRow, error: batchError } = await supabase
      .from("monthly_batches")
      .select(
        "id, monthly_batch_code, year_month, store_id, stores ( name, store_code )"
      )
      .eq("id", batchId)
      .maybeSingle();

    if (batchError) {
      setErrorMessage(batchError.message);
      setBatch(null);
      setOrders([]);
      setLoading(false);
      return;
    }
    if (!batchRow) {
      setErrorMessage("Monthly batch not found.");
      setBatch(null);
      setOrders([]);
      setLoading(false);
      return;
    }

    const storeJoin = batchRow.stores;
    let storeInfo: { name: string; store_code: string } | null = null;
    if (
      storeJoin !== null &&
      typeof storeJoin === "object" &&
      !Array.isArray(storeJoin) &&
      "name" in storeJoin &&
      "store_code" in storeJoin &&
      typeof storeJoin.name === "string" &&
      typeof storeJoin.store_code === "string"
    ) {
      storeInfo = {
        name: storeJoin.name,
        store_code: storeJoin.store_code,
      };
    }

    setBatch({
      id: batchRow.id,
      monthly_batch_code: batchRow.monthly_batch_code,
      year_month: batchRow.year_month,
      store_id: batchRow.store_id,
      stores: storeInfo,
    });

    const { data: orderRows, error: orderError } = await supabase
      .from("ops_orders")
      .select("id, code, status, customer_name, created_at, packing_photo_ref")
      .eq("monthly_batch_id", batchId)
      .order("created_at", { ascending: true });

    if (orderError) {
      setErrorMessage(orderError.message);
      setOrders([]);
      setLoading(false);
      return;
    }

    const mapped: PackingOrderRow[] = Array.isArray(orderRows)
      ? orderRows.map((row) => ({
          id: row.id,
          code: row.code,
          status: row.status,
          customer_name: row.customer_name,
          created_at: row.created_at,
          packing_photo_ref: row.packing_photo_ref,
        }))
      : [];

    startPackedRef.current = mapped.filter((row) =>
      isStatusPackedOrBeyond(row.status)
    ).length;
    setOrders(mapped);
    setSelectedIds(new Set());
    setOneByOneIndex(0);
    setLoading(false);
  }, [batchId]);

  useEffect(() => {
    void load();
  }, [load]);

  // Legacy URLs that pointed at a print-stickers step open packing instead.
  useEffect(() => {
    const stepParam = searchParams.get("step");
    if (stepParam !== "stickers" && stepParam !== "print") {
      return;
    }
    const next = new URLSearchParams(searchParams);
    next.delete("step");
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams]);

  // Clear any pending collapse timers when leaving the page.
  useEffect(() => {
    const timers = leaveTimersRef.current;
    return () => {
      timers.forEach((timerId) => window.clearTimeout(timerId));
    };
  }, []);

  const statusLabel = (status: string): string => {
    if (isOrderStatus(status)) {
      const key: OrderStatus = status;
      return ORDER_STATUS_CUSTOMER_LABELS[key];
    }
    return status;
  };

  const actorRef: string | null = user !== null ? user.id : null;

  const stickersPath = (scope: "all" | "remaining"): string => {
    if (!batchId) {
      return ADMIN_BATCHES_PATH;
    }
    return ["/admin/batches/", batchId, "/stickers?scope=", scope].join("");
  };

  const toggleSelected = (orderId: string) => {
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

  const selectAllUnpackeds = () => {
    setSelectedIds(new Set(unpackeds.map((order) => order.id)));
  };

  const clearSelection = () => {
    setSelectedIds(new Set());
  };

  /** Puts rows back to "packing" in the UI (undo, or a failed write). */
  const revertIds = useCallback((ids: ReadonlyArray<string>) => {
    const idSet = new Set(ids);
    setOrders((prev) =>
      prev.map((order) =>
        idSet.has(order.id) && order.status === "packed"
          ? { ...order, status: "packing" }
          : order
      )
    );
    setLeavingIds((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => next.delete(id));
      return next;
    });
    // The restored bag is the next one to pack again.
    setOneByOneIndex(0);
  }, []);

  const undo = useUndoWindow({
    onCommitError: (error: Error) => {
      // Raw error stays in the console; the seller sees a calm line.
      console.error("Mark packed failed", error);
      setErrorMessage(
        "That did not save, so the bag was put back. Try marking it again."
      );
    },
  });

  /** Fires the sparkle once when nothing is left to pack. */
  const celebrateIfComplete = useCallback(() => {
    const rows = ordersRef.current;
    if (rows === null || rows.length === 0) {
      return;
    }
    if (rows.some((order) => isStatusUnpackeds(order.status))) {
      return;
    }
    setSparkleCount((count) => count + 1);
  }, [ordersRef]);

  /** The real write. Runs only after the undo window ends (or a flush). */
  const commitPacked = async (ids: ReadonlyArray<string>, note: string) => {
    if (ids.length === 1) {
      const [onlyId] = ids;
      // A throw here makes the undo hook revert the row and call onCommitError.
      await markOrderPacked(supabase, { orderId: onlyId, actorRef, note });
      return;
    }
    const result = await markOrdersPacked(supabase, {
      orderIds: ids,
      actorRef,
      note,
    });
    if (result.failed.length > 0) {
      // Only the failed bags go back; the ones that saved stay packed.
      revertIds(result.failed.map((failure) => failure.orderId));
      console.error("Some bags did not save", result.failed);
      setErrorMessage(
        [
          String(result.failed.length),
          result.failed.length === 1 ? " bag" : " bags",
          " did not save and ",
          result.failed.length === 1 ? "was" : "were",
          " put back. Try again.",
        ].join("")
      );
    }
  };

  /**
   * Optimistic mark: the UI shows the bags packed now, the ribbon opens, and
   * the write is deferred until the window ends. Only the latest mark is undoable.
   */
  const startMark = (ids: ReadonlyArray<string>, note: string) => {
    if (ids.length === 0) {
      return;
    }
    const idSet = new Set(ids);
    setErrorMessage(null);
    setOrders((prev) =>
      prev.map((order) =>
        idSet.has(order.id) && isStatusUnpackeds(order.status)
          ? { ...order, status: "packed" }
          : order
      )
    );
    setSelectedIds(new Set());

    // Keep the rows on screen for a beat so the check draws, then collapse them.
    setLeavingIds((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => next.add(id));
      return next;
    });
    const timerId = window.setTimeout(() => {
      setExitCascade(buildCascadeDelays(ids));
      setLeavingIds((prev) => {
        const next = new Set(prev);
        ids.forEach((id) => next.delete(id));
        return next;
      });
    }, LEAVE_DWELL_MS);
    leaveTimersRef.current.push(timerId);

    markTokenRef.current += 1;
    const token = markTokenRef.current;
    undo.begin(
      ["Packed ", String(ids.length)].join(""),
      async () => {
        await commitPacked(ids, note);
        // Only the most recent mark may celebrate (an older one was flushed by a newer one).
        if (markTokenRef.current === token) {
          celebrateIfComplete();
        }
      },
      () => revertIds(ids)
    );
  };

  const onMarkCurrent = (orderId: string) => {
    const now = Date.now();
    if (now - lastMarkAtRef.current < DOUBLE_TAP_GUARD_MS) {
      return;
    }
    lastMarkAtRef.current = now;
    vibrate(MARK_HAPTIC_MS);
    startMark([orderId], "Mark packed (one-by-one)");
  };

  const clampedIndex =
    unpackeds.length === 0
      ? 0
      : Math.min(oneByOneIndex, Math.max(0, unpackeds.length - 1));
  const currentOneByOne: PackingOrderRow | null = unpackeds[clampedIndex] ?? null;
  const currentPackingPhotoSrc =
    currentOneByOne !== null
      ? packingPhotoSrc(currentOneByOne.packing_photo_ref)
      : null;

  // Header numbers come from the optimistic list, so the ring moves at once.
  const complete = progress.total > 0 && progress.packedCount === progress.total;
  const countSuffix = complete
    ? "packed - nice"
    : startPackedRef.current > 0
      ? "so far"
      : "packed";

  /** True when the thumb bar (below md) or the inline actions should show. */
  const showMarkActions = unpackeds.length > 0;
  const thumbBarVisible = showMarkActions && !isTabletUp;

  const primaryButtonClass =
    "cy-press inline-flex min-h-touch flex-1 items-center justify-center rounded-lg bg-cy-brand px-4 text-base font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50";
  const secondaryButtonClass =
    "cy-press inline-flex min-h-touch items-center justify-center rounded-lg border border-gray-300 bg-white px-4 text-base font-medium text-gray-700 disabled:opacity-50";

  /** The mark controls, shared by the sticky bar (phone) and the inline row (md+). */
  const markActions: React.ReactNode = (() => {
    if (!showMarkActions) {
      return null;
    }
    if (mode === "one_by_one") {
      if (currentOneByOne === null) {
        return null;
      }
      return (
        <>
          <button
            type="button"
            disabled={unpackeds.length < 2}
            onClick={() => setOneByOneIndex((prev) => (prev + 1) % unpackeds.length)}
            className={secondaryButtonClass}
          >
            Skip
          </button>
          <button
            type="button"
            onClick={() => onMarkCurrent(currentOneByOne.id)}
            className={primaryButtonClass}
          >
            Mark packed
          </button>
        </>
      );
    }
    if (mode === "bulk") {
      return (
        <button
          type="button"
          onClick={() => startMark(unpackeds.map((order) => order.id), "Mark packed (bulk)")}
          className={primaryButtonClass}
        >
          <span>
            {"Mark all packed ("}
            <CountTick value={unpackeds.length} />
            {")"}
          </span>
        </button>
      );
    }
    return (
      <button
        type="button"
        disabled={selectedIds.size === 0}
        onClick={() => startMark(Array.from(selectedIds), "Mark packed (partial bulk)")}
        className={primaryButtonClass}
      >
        <span>
          {"Mark packed ("}
          <CountTick value={selectedIds.size} />
          {")"}
        </span>
      </button>
    );
  })();

  if (loading) {
    return (
      <div className="max-w-4xl space-y-3" aria-busy="true">
        <SkeletonRow />
        <SkeletonRow />
        <SkeletonRow />
      </div>
    );
  }

  if (!batch) {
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

  const headerSubtitle = [
    batch.year_month,
    batch.stores ? batch.stores.name : "",
  ]
    .filter((part) => part.length > 0)
    .join(" · ");

  const slideX = reduced ? 0 : 48;

  return (
    <div className="max-w-4xl space-y-4">
      <div>
        <Link to={ADMIN_BATCHES_PATH} className={ADMIN_DESKTOP_BACK_LINK_CLASS}>
          ← Back to batches
        </Link>
        {/* The title lives in the top bar below lg (see UX-06 handoff). */}
        <h1 className="hidden text-2xl font-bold text-gray-900 lg:block">Packing</h1>
      </div>

      <OpsProgressHeader
        title={batch.monthly_batch_code}
        subtitle={headerSubtitle}
        current={progress.packedCount}
        total={progress.total}
        countSuffix={countSuffix}
        complete={complete}
        sparkleTrigger={sparkleCount}
        ringLabel="Bags packed"
      />

      {errorMessage !== null && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {errorMessage}
        </div>
      )}

      <div className="space-y-4">
          <div className="space-y-4 rounded-lg border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h2 className="text-lg font-semibold text-gray-900">Mark packed</h2>
              <details className="group relative text-sm">
                <summary className="cy-press cursor-pointer list-none font-medium text-cy-brand hover:text-cy-deep [&::-webkit-details-marker]:hidden">
                  Print stickers
                </summary>
                <div
                  className="absolute right-0 z-10 mt-1 min-w-[11rem] rounded-lg border border-gray-200 bg-white py-1 shadow-md sm:left-auto"
                  role="menu"
                >
                  <Link
                    to={stickersPath("all")}
                    role="menuitem"
                    className="cy-press block px-4 py-2.5 text-gray-800 hover:bg-gray-50"
                  >
                    All orders ({orders.length})
                  </Link>
                  <Link
                    to={stickersPath("remaining")}
                    role="menuitem"
                    className="cy-press block px-4 py-2.5 text-gray-800 hover:bg-gray-50"
                  >
                    Remaining ({unpackeds.length})
                  </Link>
                </div>
              </details>
            </div>
            <p className="text-sm text-gray-600">
              Check each bag against its order photo, then tap Mark packed.
              You can undo the latest mark for 5 seconds. Leave anytime, your
              progress is saved.
            </p>
            <div className="flex flex-wrap gap-2">
              {MODE_OPTIONS.map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setMode(value)}
                  aria-pressed={mode === value}
                  className={[
                    "cy-press min-h-touch rounded-lg px-4 text-sm font-medium",
                    mode === value
                      ? "bg-cy-brand text-white"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200",
                  ].join(" ")}
                >
                  {label}
                </button>
              ))}
            </div>

            {unpackeds.length === 0 ? (
              <div className="rounded-lg border border-dashed border-gray-300 px-4 py-8 text-center">
                <p className="font-medium text-gray-800">{PACKING_ALL_PACKED.title}</p>
                <p className="mt-1 text-sm text-gray-500">{progress.label}</p>
                <p className="mt-2 text-xs text-gray-500">{PACKING_ALL_PACKED.body}</p>
                <Link
                  to={["/admin/batches/", batch.id, "/drop"].join("")}
                  className="cy-press mt-4 inline-flex min-h-touch items-center justify-center rounded-lg bg-cy-brand px-5 text-sm font-semibold text-white hover:bg-cy-deep"
                >
                  Prepare drop
                </Link>
              </div>
            ) : null}

            {mode === "one_by_one" && (
              <div className="relative">
                <AnimatePresence initial={false} mode="popLayout">
                  {currentOneByOne !== null ? (
                    <motion.div
                      key={currentOneByOne.id}
                      initial={{ opacity: 0, x: slideX }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -slideX }}
                      transition={{ duration: 0.16, ease: EASE_OUT }}
                      className="space-y-2 rounded-2xl border border-cy-soft bg-cy-brand/5 p-5"
                    >
                      <p className="text-xs font-semibold uppercase tracking-wide text-cy-deep">
                        <CountTick value={unpackeds.length} /> left to pack
                      </p>
                      <p className="break-all font-mono text-3xl font-bold text-gray-900">
                        {currentOneByOne.code}
                      </p>
                      <p className="text-sm text-gray-600">
                        {currentOneByOne.customer_name} · {statusLabel(currentOneByOne.status)}
                      </p>
                      <div className="space-y-2 border-t border-cy-brand/15 pt-4">
                        <p className="text-sm font-medium text-gray-900">Order photo</p>
                        {currentPackingPhotoSrc !== null ? (
                          <PackingPhoto
                            src={currentPackingPhotoSrc}
                            alt={[
                              "Order photo for order ",
                              currentOneByOne.code,
                            ].join("")}
                            className="rounded-xl"
                          />
                        ) : (
                          <div className="rounded-xl border border-dashed border-gray-300 bg-white px-4 py-5 text-center text-sm text-gray-600">
                            <p>No order photo yet.</p>
                            <Link
                              to={orderDetailPath(currentOneByOne.id)}
                              className="cy-press mt-3 inline-flex min-h-touch items-center justify-center rounded-lg px-4 font-medium text-cy-brand hover:bg-cy-soft/20"
                            >
                              Open order
                            </Link>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>
            )}

            {mode === "bulk" && unpackeds.length > 0 && (
              <p className="text-sm text-gray-700">
                Mark all {unpackeds.length} remaining bags in this batch as
                packed in one go.
              </p>
            )}

            {mode === "partial_bulk" && unpackeds.length > 0 && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={selectAllUnpackeds}
                  className="cy-press min-h-touch rounded-lg px-3 text-sm font-medium text-cy-brand hover:bg-cy-soft/20"
                >
                  Select all
                </button>
                <button
                  type="button"
                  onClick={clearSelection}
                  className="cy-press min-h-touch rounded-lg px-3 text-sm text-gray-600 hover:bg-gray-100"
                >
                  Clear
                </button>
              </div>
            )}

            {/* Inline actions from md up; below md they live in the sticky thumb bar. */}
            {isTabletUp && markActions !== null ? (
              <div className="flex items-center gap-3">{markActions}</div>
            ) : null}
          </div>

          {/* Bags still to pack: read-only in bulk, selectable in partial bulk. */}
          {mode !== "one_by_one" && pendingRows.length > 0 && (
            <section aria-label="Bags to pack" className="space-y-2">
              <h3 className="px-1 text-sm font-semibold text-gray-900">
                To pack (<CountTick value={unpackeds.length} />)
              </h3>
              <ul className="relative space-y-2">
                <AnimatePresence initial={false} mode="popLayout" custom={exitCascade}>
                  {pendingRows.map((order) => {
                    const leaving = leavingIds.has(order.id);
                    return (
                      <PackingBagCard
                        key={order.id}
                        itemId={order.id}
                        code={order.code}
                        subtitle={order.customer_name}
                        done={leaving}
                        selectable={mode === "partial_bulk" && !leaving}
                        selected={selectedIds.has(order.id)}
                        onToggleSelect={toggleSelected}
                        packingPhotoRef={order.packing_photo_ref}
                        orderDetailHref={orderDetailPath(order.id)}
                      />
                    );
                  })}
                </AnimatePresence>
              </ul>
            </section>
          )}

          {/* Packed group: collapsed by default, rows land here after they collapse. */}
          {orders.length > 0 && (
            <section aria-label="Packed bags" className="space-y-2">
              <button
                type="button"
                onClick={() => setShowPacked((open) => !open)}
                aria-expanded={showPacked}
                className="cy-press flex min-h-touch w-full items-center justify-between rounded-lg bg-gray-100 px-4 text-sm font-semibold text-gray-800"
              >
                <span>
                  Packed (<CountTick value={packedRows.length} />)
                </span>
                <span aria-hidden="true" className="text-gray-500">
                  {showPacked ? "Hide" : "Show"}
                </span>
              </button>
              {showPacked && (
                <ul className="space-y-2">
                  {packedRows.map((order) => (
                    <PackingBagCard
                      key={order.id}
                      itemId={order.id}
                      code={order.code}
                      subtitle={order.customer_name}
                      statusLabel={statusLabel(order.status)}
                      href={orderDetailPath(order.id)}
                      packingPhotoRef={order.packing_photo_ref}
                      orderDetailHref={orderDetailPath(order.id)}
                      animateIn={false}
                      className="bg-white"
                    />
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>

      <UndoRibbon
        {...undo.ribbonProps}
        offsetBottomPx={thumbBarVisible ? STICKY_BAR_OFFSET_PX : 0}
      />

      {thumbBarVisible && markActions !== null ? (
        <StickyActionBar>{markActions}</StickyActionBar>
      ) : null}
    </div>
  );
};

export default BatchPackingPage;
