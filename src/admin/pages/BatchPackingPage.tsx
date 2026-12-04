import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuthContext } from "../../contexts/AuthContext";
import { supabase } from "../../utils/supabase-client";
import {
  computePackingProgress,
  isStatusUnpackeds,
  type BatchPackingProgress,
} from "../../ops/packingProgress";
import { markOrderPacked, markOrdersPacked } from "../../ops/markPacked";
import {
  BATCH_NOT_FOUND,
  ORDER_STATUS_CUSTOMER_LABELS,
  PACKING_ALL_PACKED,
  StatusTransitionError,
  isOrderStatus,
  type OrderStatus,
} from "../../ops";

type PackingStep = "print" | "pack";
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
}

/**
 * Seller Packing page for one monthly batch (AGENT-03).
 * 1) Print stickers first (print-all / print remaining)
 * 2) Mark packed packing→packed — one-by-one, bulk, or partial bulk
 * Multi-session: progress is status in DB; reload resumes unpackeds.
 */
const BatchPackingPage: React.FC = () => {
  const { batchId } = useParams<{ batchId: string }>();
  const { user } = useAuthContext();

  const [step, setStep] = useState<PackingStep>("print");
  const [mode, setMode] = useState<PackingMode>("one_by_one");
  const [batch, setBatch] = useState<BatchHeader | null>(null);
  const [orders, setOrders] = useState<PackingOrderRow[]>([]);
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(
    () => new Set()
  );
  const [oneByOneIndex, setOneByOneIndex] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [busy, setBusy] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const progress: BatchPackingProgress = useMemo(
    () =>
      computePackingProgress(batchId ?? "", orders.map((o) => ({ status: o.status }))),
    [batchId, orders]
  );

  const unpackeds = useMemo(
    () => orders.filter((order) => isStatusUnpackeds(order.status)),
    [orders]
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
      .select("id, code, status, customer_name, created_at")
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
        }))
      : [];

    setOrders(mapped);
    setSelectedIds(new Set());
    setOneByOneIndex(0);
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

  const actorRef: string | null = user !== null ? user.id : null;

  const stickersPath = (scope: "all" | "remaining"): string => {
    if (!batchId) {
      return "/admin/orders";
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

  /**
   * After mark packed, refresh list and keep one-by-one on next unpacked.
   */
  const afterPackSuccess = async (packedCount: number) => {
    setInfoMessage(
      packedCount === 1
        ? "Marked 1 order packed."
        : ["Marked ", String(packedCount), " orders packed."].join("")
    );
    await load();
  };

  const onMarkOnePacked = async (orderId: string) => {
    setBusy(true);
    setErrorMessage(null);
    try {
      await markOrderPacked(supabase, {
        orderId,
        actorRef,
        note: "Mark packed (one-by-one)",
      });
      await afterPackSuccess(1);
    } catch (err) {
      setErrorMessage(
        err instanceof StatusTransitionError || err instanceof Error
          ? err.message
          : "Mark packed failed."
      );
    }
    setBusy(false);
  };

  const onMarkBulkPacked = async (orderIds: ReadonlyArray<string>, note: string) => {
    if (orderIds.length === 0) {
      setErrorMessage("Select at least one packing order.");
      return;
    }
    setBusy(true);
    setErrorMessage(null);
    try {
      const result = await markOrdersPacked(supabase, {
        orderIds,
        actorRef,
        note,
      });
      if (result.failed.length > 0) {
        const first = result.failed[0];
        setErrorMessage(
          first
            ? [
                "Packed ",
                String(result.succeeded.length),
                "; ",
                String(result.failed.length),
                " failed. First error: ",
                first.message,
              ].join("")
            : "Some mark-packed calls failed."
        );
      }
      await afterPackSuccess(result.succeeded.length);
      setSelectedIds(new Set());
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Bulk mark packed failed."
      );
    }
    setBusy(false);
  };

  const currentOneByOne: PackingOrderRow | null =
    unpackeds.length === 0
      ? null
      : unpackeds[
          Math.min(oneByOneIndex, Math.max(0, unpackeds.length - 1))
        ] ?? null;

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#7D78A3]" />
      </div>
    );
  }

  if (!batch) {
    return (
      <div className="space-y-4">
        <Link to="/admin/orders" className="text-sm text-[#7D78A3] hover:underline">
          ← Back to orders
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

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <Link to="/admin/orders" className="text-sm text-[#7D78A3] hover:underline">
          ← Back to orders
        </Link>
        <div className="mt-2 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Packing</h1>
            <p className="text-sm text-gray-600 mt-1">
              <span className="font-mono font-semibold text-gray-800">
                {batch.monthly_batch_code}
              </span>
              {" · "}
              {batch.year_month}
              {batch.stores
                ? [" · ", batch.stores.name].join("")
                : ""}
            </p>
            <p className="text-sm font-medium text-[#5f5a86] mt-2">
              {progress.label}
            </p>
          </div>
        </div>
      </div>

      {infoMessage !== null && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          {infoMessage}
        </div>
      )}
      {errorMessage !== null && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {errorMessage}
        </div>
      )}

      {/* Step tabs — print first, then pack; multi-session can jump to pack */}
      <div className="flex flex-wrap gap-2 border-b border-gray-200 pb-2">
        <button
          type="button"
          onClick={() => setStep("print")}
          className={[
            "px-3 py-1.5 rounded-lg text-sm font-medium",
            step === "print"
              ? "bg-[#7D78A3] text-white"
              : "bg-gray-100 text-gray-700 hover:bg-gray-200",
          ].join(" ")}
        >
          1. Print stickers
        </button>
        <button
          type="button"
          onClick={() => setStep("pack")}
          className={[
            "px-3 py-1.5 rounded-lg text-sm font-medium",
            step === "pack"
              ? "bg-[#7D78A3] text-white"
              : "bg-gray-100 text-gray-700 hover:bg-gray-200",
          ].join(" ")}
        >
          2. Mark packed
        </button>
      </div>

      {step === "print" && (
        <div className="bg-white border border-gray-200 rounded-lg shadow-sm p-6 space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">
            Print stickers before packing
          </h2>
          <p className="text-sm text-gray-600">
            Print all stickers for this monthly batch, or only remaining orders
            still in packing. Stickers: brand + large order ID + batch id + QR.
          </p>
          <div className="flex flex-wrap gap-2">
            <Link
              to={stickersPath("all")}
              className="inline-flex items-center px-4 py-2 rounded-lg bg-[#7D78A3] text-white text-sm font-medium hover:bg-[#5f5a86]"
            >
              Print all ({orders.length})
            </Link>
            <Link
              to={stickersPath("remaining")}
              className="inline-flex items-center px-4 py-2 rounded-lg border border-[#7D78A3] text-[#5f5a86] text-sm font-medium hover:bg-[#A29CBB]/20"
            >
              Print remaining ({unpackeds.length})
            </Link>
            <button
              type="button"
              onClick={() => setStep("pack")}
              className="inline-flex items-center px-4 py-2 rounded-lg bg-gray-800 text-white text-sm font-medium hover:bg-gray-700"
            >
              Continue to Mark packed
            </button>
          </div>
        </div>
      )}

      {step === "pack" && (
        <div className="space-y-4">
          <div className="bg-white border border-gray-200 rounded-lg shadow-sm p-6 space-y-4">
            <h2 className="text-lg font-semibold text-gray-900">Mark packed</h2>
            <p className="text-sm text-gray-600">
              Advances status packing → packed (StatusEvent). Packing photo is
              unrelated. Leave anytime — progress persists ({progress.label}).
            </p>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["one_by_one", "One-by-one"],
                  ["bulk", "Bulk"],
                  ["partial_bulk", "Partial bulk"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setMode(value)}
                  className={[
                    "px-3 py-1.5 rounded-lg text-sm font-medium",
                    mode === value
                      ? "bg-[#7D78A3] text-white"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200",
                  ].join(" ")}
                >
                  {label}
                </button>
              ))}
            </div>

            {unpackeds.length === 0 ? (
              <div className="rounded-lg border border-dashed border-gray-300 px-4 py-8 text-center">
                <p className="text-gray-800 font-medium">{PACKING_ALL_PACKED.title}</p>
                <p className="text-sm text-gray-500 mt-1">{progress.label}</p>
                <p className="text-xs text-gray-500 mt-2">{PACKING_ALL_PACKED.body}</p>
              </div>
            ) : null}

            {mode === "one_by_one" && currentOneByOne !== null && (
              <div className="rounded-lg border border-[#A29CBB] bg-[#A29CBB]/10 p-5 space-y-3">
                <p className="text-xs uppercase tracking-wide text-[#5f5a86] font-semibold">
                  One-by-one · {oneByOneIndex + 1} of {unpackeds.length} unpackeds
                </p>
                <p className="font-mono text-2xl font-bold text-gray-900">
                  {currentOneByOne.code}
                </p>
                <p className="text-sm text-gray-600">
                  {currentOneByOne.customer_name} · {statusLabel(currentOneByOne.status)}
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void onMarkOnePacked(currentOneByOne.id)}
                    className="inline-flex items-center px-4 py-2 rounded-lg bg-[#7D78A3] text-white text-sm font-medium hover:bg-[#5f5a86] disabled:opacity-50"
                  >
                    {busy ? "Saving…" : "Mark packed"}
                  </button>
                  <button
                    type="button"
                    disabled={busy || unpackeds.length < 2}
                    onClick={() =>
                      setOneByOneIndex((prev) => (prev + 1) % unpackeds.length)
                    }
                    className="inline-flex items-center px-4 py-2 rounded-lg border border-gray-300 text-gray-700 text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
                  >
                    Skip for now
                  </button>
                </div>
              </div>
            )}

            {mode === "bulk" && unpackeds.length > 0 && (
              <div className="space-y-3">
                <p className="text-sm text-gray-700">
                  Mark packed on all {unpackeds.length} remaining packing
                  orders in this batch.
                </p>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void onMarkBulkPacked(
                      unpackeds.map((order) => order.id),
                      "Mark packed (bulk)"
                    )
                  }
                  className="inline-flex items-center px-4 py-2 rounded-lg bg-[#7D78A3] text-white text-sm font-medium hover:bg-[#5f5a86] disabled:opacity-50"
                >
                  {busy
                    ? "Saving…"
                    : ["Mark packed — all remaining (", String(unpackeds.length), ")"].join(
                        ""
                      )}
                </button>
              </div>
            )}

            {mode === "partial_bulk" && unpackeds.length > 0 && (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={selectAllUnpackeds}
                    className="text-sm text-[#7D78A3] hover:underline"
                  >
                    Select all unpackeds
                  </button>
                  <button
                    type="button"
                    onClick={clearSelection}
                    className="text-sm text-gray-600 hover:underline"
                  >
                    Clear
                  </button>
                </div>
                <ul className="divide-y divide-gray-100 border border-gray-200 rounded-lg overflow-hidden">
                  {unpackeds.map((order) => {
                    const checked = selectedIds.has(order.id);
                    return (
                      <li key={order.id} className="flex items-center gap-3 px-4 py-3 bg-white">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleSelected(order.id)}
                          className="h-4 w-4 rounded border-gray-300 text-[#7D78A3] focus:ring-[#7D78A3]"
                          id={["sel-", order.id].join("")}
                        />
                        <label
                          htmlFor={["sel-", order.id].join("")}
                          className="flex-1 cursor-pointer"
                        >
                          <span className="font-mono font-semibold text-gray-900">
                            {order.code}
                          </span>
                          <span className="text-sm text-gray-500 ml-2">
                            {order.customer_name}
                          </span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
                <button
                  type="button"
                  disabled={busy || selectedIds.size === 0}
                  onClick={() =>
                    void onMarkBulkPacked(
                      Array.from(selectedIds),
                      "Mark packed (partial bulk)"
                    )
                  }
                  className="inline-flex items-center px-4 py-2 rounded-lg bg-[#7D78A3] text-white text-sm font-medium hover:bg-[#5f5a86] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {busy
                    ? "Saving…"
                    : [
                        "Mark packed — selected (",
                        String(selectedIds.size),
                        ")",
                      ].join("")}
                </button>
              </div>
            )}
          </div>

          {/* Batch order list for multi-session awareness */}
          <div className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-100">
              <h3 className="text-sm font-semibold text-gray-900">
                Batch orders · focus unpackeds
              </h3>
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
                  {orders.map((order) => {
                    const isUnpackeds = isStatusUnpackeds(order.status);
                    return (
                      <tr
                        key={order.id}
                        className={isUnpackeds ? "bg-[#A29CBB]/10" : ""}
                      >
                        <td className="px-4 py-2 text-sm">
                          <Link
                            to={["/admin/orders/", order.id].join("")}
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
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BatchPackingPage;
