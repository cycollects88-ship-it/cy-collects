import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuthContext } from "../../contexts/AuthContext";
import { supabase } from "../../utils/supabase-client";
import {
  BATCH_NOT_FOUND,
  ORDER_STATUS_CUSTOMER_LABELS,
  StatusTransitionError,
  computeBatchFulfillmentProgress,
  computePackingProgress,
  copyTextToClipboard,
  fetchBatchShareInfo,
  formatPackedProgressLabel,
  isOrderStatus,
  needsUnpackedsWarnGate,
  partitionOrdersForPrepareDrop,
  prepareDropForOrders,
  type BatchShareInfo,
  type DropOrderRow,
  type OrderStatus,
} from "../../ops";

type DropStep = "main" | "unpackeds_warn";
type PendingAction = "prepare_drop" | "share_link";

interface BatchHeader {
  id: string;
  monthly_batch_code: string;
  year_month: string;
  store_id: string;
  scanner_token: string;
  closed_at: string | null;
  stores: { name: string; store_code: string } | null;
}

/**
 * Seller Prepare drop / Mark ready + Share store link for one monthly batch (AGENT-04).
 * Unpackeds gate: warn → Go back / Confirm → packing→packed→ready as separate StatusEvents.
 * Does not implement /batch/{token} scanner UI (AGENT-06).
 */
const BatchDropPage: React.FC = () => {
  const { batchId } = useParams<{ batchId: string }>();
  const { user } = useAuthContext();

  const [step, setStep] = useState<DropStep>("main");
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(
    null
  );
  const [batch, setBatch] = useState<BatchHeader | null>(null);
  const [orders, setOrders] = useState<DropOrderRow[]>([]);
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(
    () => new Set()
  );
  const [shareInfo, setShareInfo] = useState<BatchShareInfo | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [busy, setBusy] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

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

  const includedOrders = useMemo(() => {
    return orders.filter((order) => selectedIds.has(order.id));
  }, [orders, selectedIds]);

  const partition = useMemo(
    () => partitionOrdersForPrepareDrop(includedOrders),
    [includedOrders]
  );

  const selectableOrders = useMemo(() => {
    return orders.filter(
      (order) => order.status === "packing" || order.status === "packed"
    );
  }, [orders]);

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
        .filter(
          (order) => order.status === "packing" || order.status === "packed"
        )
        .map((order) => order.id)
    );
    setSelectedIds(defaultSelected);

    try {
      const share = await fetchBatchShareInfo(supabase, batchId);
      setShareInfo(share);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to load share link.";
      setErrorMessage(message);
      setShareInfo(null);
    }

    setLoading(false);
  }, [batchId]);

  useEffect(() => {
    void load();
  }, [load]);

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

  const selectAllDroppable = (): void => {
    setSelectedIds(new Set(selectableOrders.map((order) => order.id)));
  };

  const clearSelection = (): void => {
    setSelectedIds(new Set());
  };

  /**
   * Runs Prepare drop after optional unpackeds confirm.
   */
  const runPrepareDrop = async (unpackedsConfirmed: boolean): Promise<void> => {
    if (includedOrders.length === 0) {
      setErrorMessage("Select at least one packing or packed order.");
      return;
    }

    setBusy(true);
    setErrorMessage(null);
    setInfoMessage(null);

    try {
      const result = await prepareDropForOrders(supabase, {
        orders: includedOrders,
        actorRef: user?.id ?? null,
        unpackedsConfirmed,
      });

      const advancedCount = result.unpackedsAdvanced.length;
      const readyCount = result.packedMarkedReady.length;
      const failCount = result.failed.length;

      const parts: string[] = [];
      if (advancedCount > 0) {
        parts.push(
          [
            "Force-advanced ",
            String(advancedCount),
            " unpackeds (packing→packed→ready)",
          ].join("")
        );
      }
      if (readyCount > 0) {
        parts.push(
          ["Marked ", String(readyCount), " packed → ready"].join("")
        );
      }
      if (failCount > 0) {
        parts.push([String(failCount), " failed"].join(" "));
      }

      setInfoMessage(
        parts.length > 0
          ? parts.join(". ")
          : "No status changes — selected orders were already ready or beyond."
      );
      setStep("main");
      setPendingAction(null);
      await load();
    } catch (err) {
      const message =
        err instanceof StatusTransitionError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Prepare drop failed.";
      setErrorMessage(message);
    } finally {
      setBusy(false);
    }
  };

  /**
   * Copies the monthly batch scanner URL.
   * When unpackeds were confirmed via the warn gate, force-advances them
   * (and marks included packed → ready) before copy — Q18 locked path.
   * Without unpackeds, Share only copies (Prepare drop stays a separate action).
   */
  const runShareLink = async (unpackedsConfirmed: boolean): Promise<void> => {
    setBusy(true);
    setErrorMessage(null);
    setInfoMessage(null);

    try {
      if (unpackedsConfirmed === true) {
        const droppableIncluded = includedOrders.filter(
          (order) => order.status === "packing" || order.status === "packed"
        );
        if (droppableIncluded.length > 0) {
          const dropResult = await prepareDropForOrders(supabase, {
            orders: droppableIncluded,
            actorRef: user?.id ?? null,
            unpackedsConfirmed: true,
          });
          if (dropResult.failed.length > 0) {
            setErrorMessage(
              [
                "Share aborted — ",
                String(dropResult.failed.length),
                " order(s) failed drop advance first.",
              ].join("")
            );
            setBusy(false);
            return;
          }
          await load();
        }
      }

      const share =
        shareInfo ??
        (batchId ? await fetchBatchShareInfo(supabase, batchId) : null);

      if (share === null) {
        setErrorMessage("Share link unavailable for this batch.");
        setBusy(false);
        return;
      }

      setShareInfo(share);

      const copied = await copyTextToClipboard(share.scannerUrl);
      const closedNote = share.isClosed
        ? " (batch closed — all collected; scanner is dead for new collects)"
        : "";
      setInfoMessage(
        copied
          ? ["Store link copied: ", share.scannerUrl, closedNote].join("")
          : [
              "Could not copy automatically. Store link: ",
              share.scannerUrl,
              closedNote,
            ].join("")
      );
      setStep("main");
      setPendingAction(null);
    } catch (err) {
      const message =
        err instanceof StatusTransitionError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Share store link failed.";
      setErrorMessage(message);
    } finally {
      setBusy(false);
    }
  };

  const requestPrepareDrop = (): void => {
    setInfoMessage(null);
    setErrorMessage(null);
    if (includedOrders.length === 0) {
      setErrorMessage("Select at least one packing or packed order.");
      return;
    }
    if (needsUnpackedsWarnGate(partition)) {
      setPendingAction("prepare_drop");
      setStep("unpackeds_warn");
      return;
    }
    void runPrepareDrop(false);
  };

  const requestShareLink = (): void => {
    setInfoMessage(null);
    setErrorMessage(null);
    // Share warn gate: any unpackeds still in this month’s batch (Q18 / §2.3.6).
    const batchDroppable = orders.filter(
      (order) => order.status === "packing" || order.status === "packed"
    );
    const sharePartition = partitionOrdersForPrepareDrop(batchDroppable);
    if (needsUnpackedsWarnGate(sharePartition)) {
      // Include all unpackeds + packed so Confirm can advance them (locked path).
      setSelectedIds(new Set(batchDroppable.map((order) => order.id)));
      setPendingAction("share_link");
      setStep("unpackeds_warn");
      return;
    }
    void runShareLink(false);
  };

  const confirmUnpackedsProceed = (): void => {
    if (pendingAction === "prepare_drop") {
      void runPrepareDrop(true);
      return;
    }
    if (pendingAction === "share_link") {
      void runShareLink(true);
    }
  };

  const goBackFromWarn = (): void => {
    setStep("main");
    setPendingAction(null);
    setInfoMessage(null);
  };

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#7D78A3]" />
      </div>
    );
  }

  if (batch === null) {
    return (
      <div className="space-y-4">
        <Link
          to="/admin/orders"
          className="text-sm text-[#7D78A3] hover:underline"
        >
          ← Orders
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
    : "—";

  if (step === "unpackeds_warn") {
    return (
      <div className="space-y-6 max-w-2xl">
        <div>
          <p className="text-sm text-gray-500">
            {batch.year_month} · {batch.monthly_batch_code}
          </p>
          <h1 className="text-2xl font-bold text-gray-900 mt-1">
            Unpackeds still included
          </h1>
          <p className="text-sm text-gray-600 mt-2">
            Are you sure? These orders might not be packed yet. Confirming will
            mark them packed, then ready for pickup (separate status events).
          </p>
        </div>

        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3">
          <p className="text-sm font-semibold text-amber-900">
            {partition.unpackeds.length} unpackeds
          </p>
          <ul className="mt-2 space-y-1">
            {partition.unpackeds.map((order) => (
              <li
                key={order.id}
                className="text-sm text-amber-900 font-mono"
              >
                {order.code}
                <span className="text-amber-800 font-sans ml-2">
                  {order.customer_name}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {errorMessage !== null && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {errorMessage}
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={goBackFromWarn}
            disabled={busy}
            className="inline-flex items-center px-4 py-2 rounded-lg border border-gray-300 text-gray-800 text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
          >
            Go back
          </button>
          <button
            type="button"
            onClick={confirmUnpackedsProceed}
            disabled={busy}
            className="inline-flex items-center px-4 py-2 rounded-lg bg-[#7D78A3] text-white text-sm font-medium hover:bg-[#5f5a86] disabled:opacity-50"
          >
            {busy ? "Working…" : "Confirm proceed"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link
            to="/admin/orders"
            className="text-sm text-[#7D78A3] hover:underline"
          >
            ← Orders
          </Link>
          <h1 className="text-2xl font-bold text-gray-900 mt-2">
            This month’s batch
          </h1>
          <p className="font-mono text-lg font-semibold text-gray-800 mt-1">
            {batch.monthly_batch_code}
          </p>
          <p className="text-sm text-gray-600">
            {batch.year_month} · {storeLabel} · {fulfillment.total} orders
          </p>
          <p className="text-sm font-medium text-[#5f5a86] mt-1">
            {formatPackedProgressLabel(packing.packedCount, packing.total)}
          </p>
          <p className="text-sm font-medium text-gray-700">
            {fulfillment.readyPendingLabel}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/admin/orders/new"
            className="inline-flex items-center px-3 py-1.5 rounded-lg border border-gray-300 text-gray-800 text-sm font-medium hover:bg-gray-50"
          >
            Create order
          </Link>
          <Link
            to={["/admin/batches/", batch.id, "/packing"].join("")}
            className="inline-flex items-center px-3 py-1.5 rounded-lg border border-[#7D78A3] text-[#5f5a86] text-sm font-medium hover:bg-[#A29CBB]/20"
          >
            Packing
          </Link>
        </div>
      </div>

      {errorMessage !== null && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {errorMessage}
        </div>
      )}
      {infoMessage !== null && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 break-all">
          {infoMessage}
        </div>
      )}

      {shareInfo !== null && shareInfo.isClosed && (
        <div className="rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-700">
          Batch closed — all orders collected. Store scanner link is dead for
          new collects (AGENT-06).
        </div>
      )}

      <section className="bg-white border border-gray-200 rounded-lg shadow-sm p-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-gray-800 uppercase tracking-wide">
              Prepare drop / Mark ready
            </h2>
            <p className="text-sm text-gray-600 mt-1">
              Advances selected packed orders to ready for pickup. Sets the
              overdue clock from this drop. Unpackeds require confirm.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={selectAllDroppable}
              className="text-sm text-[#7D78A3] hover:underline"
            >
              Select all droppable
            </button>
            <button
              type="button"
              onClick={clearSelection}
              className="text-sm text-gray-500 hover:underline"
            >
              Clear
            </button>
          </div>
        </div>

        {selectableOrders.length === 0 ? (
          <p className="text-sm text-gray-500">
            No packing or packed orders left to mark ready.
          </p>
        ) : (
          <ul className="divide-y divide-gray-100 border border-gray-100 rounded-lg">
            {selectableOrders.map((order) => (
              <li
                key={order.id}
                className="flex items-center gap-3 px-3 py-2 text-sm"
              >
                <input
                  type="checkbox"
                  checked={selectedIds.has(order.id)}
                  onChange={() => toggleOrder(order.id)}
                  className="h-4 w-4 rounded border-gray-300 text-[#7D78A3] focus:ring-[#7D78A3]"
                  aria-label={["Include ", order.code].join("")}
                />
                <span className="font-mono font-semibold text-gray-900">
                  {order.code}
                </span>
                <span className="text-gray-600 flex-1 truncate">
                  {order.customer_name}
                </span>
                <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-medium bg-[#A29CBB]/30 text-[#5f5a86]">
                  {statusLabel(order.status)}
                </span>
              </li>
            ))}
          </ul>
        )}

        <button
          type="button"
          onClick={requestPrepareDrop}
          disabled={busy || selectableOrders.length === 0}
          className="inline-flex items-center px-4 py-2 rounded-lg bg-[#7D78A3] text-white text-sm font-medium hover:bg-[#5f5a86] disabled:opacity-50"
        >
          {busy && pendingAction === "prepare_drop"
            ? "Working…"
            : "Prepare drop / Mark ready"}
        </button>
      </section>

      <section className="bg-white border border-gray-200 rounded-lg shadow-sm p-4 space-y-3">
        <div>
          <h2 className="text-sm font-semibold text-gray-800 uppercase tracking-wide">
            Share store link
          </h2>
          <p className="text-sm text-gray-600 mt-1">
            Monthly batch scanner URL — batch-scoped, lives until all orders
            collected (not 48h). Store helpers need no account. Scanner UI is
            AGENT-06.
          </p>
        </div>
        {shareInfo !== null && (
          <p className="text-sm font-mono break-all text-gray-800 bg-gray-50 border border-gray-100 rounded-lg px-3 py-2">
            {shareInfo.scannerUrl}
          </p>
        )}
        <button
          type="button"
          onClick={requestShareLink}
          disabled={busy || shareInfo === null}
          className="inline-flex items-center px-4 py-2 rounded-lg border border-[#7D78A3] text-[#5f5a86] text-sm font-medium hover:bg-[#A29CBB]/20 disabled:opacity-50"
        >
          {busy && pendingAction === "share_link"
            ? "Working…"
            : "Copy store link"}
        </button>
      </section>

      <section className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-100">
          <h2 className="text-sm font-semibold text-gray-800 uppercase tracking-wide">
            Sales this month
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600 uppercase">
                  Code
                </th>
                <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600 uppercase">
                  Customer
                </th>
                <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600 uppercase">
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
                      className="font-mono font-semibold text-[#7D78A3] hover:underline"
                    >
                      {order.code}
                    </Link>
                  </td>
                  <td className="px-4 py-2 text-sm text-gray-800">
                    {order.customer_name}
                  </td>
                  <td className="px-4 py-2 text-sm">
                    <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-medium bg-[#A29CBB]/30 text-[#5f5a86]">
                      {statusLabel(order.status)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

export default BatchDropPage;
