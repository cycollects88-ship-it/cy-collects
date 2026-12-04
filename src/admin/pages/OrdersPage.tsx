import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../../utils/supabase-client";
import {
  ORDER_STATUS_CUSTOMER_LABELS,
  SELLER_ORDERS_EMPTY,
  computeBatchFulfillmentProgress,
  computePackingProgress,
  fetchOverdueOrders,
  formatOverdueNotificationLabel,
  formatPhoneForDisplay,
  isOrderStatus,
  type OrderStatus,
  type OverdueOrderSummary,
} from "../../ops";
import type { Tables } from "../../database.types";

type OrderListRow = Tables<"ops_orders"> & {
  stores: Pick<Tables<"stores">, "name" | "store_code"> | null;
  monthly_batches: Pick<
    Tables<"monthly_batches">,
    "id" | "monthly_batch_code" | "year_month"
  > | null;
};

interface BatchSummary {
  batchId: string;
  monthlyBatchCode: string;
  yearMonth: string;
  storeLabel: string;
  packedCount: number;
  total: number;
  label: string;
  readyPendingLabel: string;
  readyCount: number;
  pendingCount: number;
}

/**
 * Seller order list — this month’s batch cards + Packing / Prepare drop / Share (AGENT-04).
 * Overdue notifications from ready_at_drop (AGENT-07).
 * Admin-gated via ProtectedRoute + AdminLayout.
 */
const OrdersPage: React.FC = () => {
  const [orders, setOrders] = useState<OrderListRow[]>([]);
  const [overdueOrders, setOverdueOrders] = useState<OverdueOrderSummary[]>(
    []
  );
  const [overdueThresholdDays, setOverdueThresholdDays] =
    useState<number>(30);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    const { data, error } = await supabase
      .from("ops_orders")
      .select(
        "*, stores ( name, store_code ), monthly_batches ( id, monthly_batch_code, year_month )"
      )
      .order("created_at", { ascending: false });

    if (error) {
      setErrorMessage(error.message);
      setOrders([]);
      setOverdueOrders([]);
      setLoading(false);
      return;
    }

    const rows: OrderListRow[] = Array.isArray(data)
      ? data.map((row) => row)
      : [];
    setOrders(rows);

    try {
      const overdue = await fetchOverdueOrders(supabase);
      setOverdueOrders(overdue.orders);
      setOverdueThresholdDays(overdue.thresholdDays);
    } catch {
      setOverdueOrders([]);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const overdueIdSet = useMemo(() => {
    return new Set(overdueOrders.map((order) => order.id));
  }, [overdueOrders]);

  const overdueBannerLabel = useMemo(() => {
    return formatOverdueNotificationLabel(
      overdueOrders.length,
      overdueThresholdDays
    );
  }, [overdueOrders.length, overdueThresholdDays]);

  const batchSummaries: BatchSummary[] = useMemo(() => {
    const byBatch = new Map<
      string,
      {
        monthlyBatchCode: string;
        yearMonth: string;
        storeLabel: string;
        statuses: string[];
      }
    >();

    for (const order of orders) {
      const batch = order.monthly_batches;
      if (batch === null) {
        continue;
      }
      const existing = byBatch.get(batch.id);
      const storeLabel = order.stores
        ? [order.stores.name, " (", order.stores.store_code, ")"].join("")
        : "—";
      if (existing) {
        existing.statuses.push(order.status);
      } else {
        byBatch.set(batch.id, {
          monthlyBatchCode: batch.monthly_batch_code,
          yearMonth: batch.year_month,
          storeLabel,
          statuses: [order.status],
        });
      }
    }

    const summaries: BatchSummary[] = [];
    byBatch.forEach((value, batchId) => {
      const statusRows = value.statuses.map((status) => ({ status }));
      const progress = computePackingProgress(batchId, statusRows);
      const fulfillment = computeBatchFulfillmentProgress(batchId, statusRows);
      summaries.push({
        batchId,
        monthlyBatchCode: value.monthlyBatchCode,
        yearMonth: value.yearMonth,
        storeLabel: value.storeLabel,
        packedCount: progress.packedCount,
        total: progress.total,
        label: progress.label,
        readyPendingLabel: fulfillment.readyPendingLabel,
        readyCount: fulfillment.readyCount,
        pendingCount: fulfillment.pendingCount,
      });
    });

    summaries.sort((a, b) => b.yearMonth.localeCompare(a.yearMonth));
    return summaries;
  }, [orders]);

  const statusLabel = (status: string): string => {
    if (isOrderStatus(status)) {
      const key: OrderStatus = status;
      return ORDER_STATUS_CUSTOMER_LABELS[key];
    }
    return status;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Orders</h1>
          <p className="text-sm text-gray-600 mt-1">
            This month’s batch — Create, Packing, Prepare drop, and Share store
            link are separate actions.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/admin/settings"
            className="inline-flex items-center justify-center px-4 py-2 rounded-lg border border-gray-300 text-gray-800 text-sm font-medium hover:bg-gray-50 transition-colors"
          >
            Settings
          </Link>
          <Link
            to="/admin/orders/new"
            className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-[#7D78A3] text-white text-sm font-medium hover:bg-[#5f5a86] transition-colors"
          >
            New order
          </Link>
        </div>
      </div>

      {!loading && overdueOrders.length > 0 && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-amber-950">
                Overdue unfulfilled orders
              </p>
              <p className="text-sm text-amber-900 mt-0.5">
                {overdueBannerLabel}
              </p>
            </div>
            <Link
              to="/admin/settings"
              className="text-sm font-medium text-amber-950 underline hover:no-underline shrink-0"
            >
              Adjust threshold
            </Link>
          </div>
          <ul className="space-y-1.5">
            {overdueOrders.map((order) => (
              <li
                key={order.id}
                className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm text-amber-950"
              >
                <Link
                  to={`/admin/orders/${order.id}`}
                  className="font-mono font-semibold underline hover:no-underline"
                >
                  {order.code}
                </Link>
                <span>{order.customerName}</span>
                <span className="text-amber-800">
                  {order.daysSinceDrop} days since drop
                  {order.monthlyBatchCode !== null
                    ? [" · ", order.monthlyBatchCode].join("")
                    : ""}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {errorMessage !== null && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {errorMessage}
          <p className="mt-1 text-red-700">
            If tables are missing, apply{" "}
            <code className="text-xs">
              supabase/migrations/20261203000000_order_tracking_ops.sql
            </code>{" "}
            in the Supabase SQL Editor.
          </p>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#7D78A3]" />
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-300 bg-white px-6 py-12 text-center">
          <p className="text-gray-700 font-medium">{SELLER_ORDERS_EMPTY.title}</p>
          <p className="text-sm text-gray-500 mt-1">{SELLER_ORDERS_EMPTY.body}</p>
          <Link
            to="/admin/orders/new"
            className="inline-flex mt-4 px-4 py-2 rounded-lg bg-[#7D78A3] text-white text-sm font-medium hover:bg-[#5f5a86]"
          >
            {SELLER_ORDERS_EMPTY.cta}
          </Link>
        </div>
      ) : (
        <>
          {batchSummaries.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
                Monthly batches
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {batchSummaries.map((summary) => (
                  <div
                    key={summary.batchId}
                    className="bg-white border border-gray-200 rounded-lg shadow-sm p-4 flex flex-col gap-3"
                  >
                    <div>
                      <p className="font-mono text-lg font-bold text-gray-900">
                        {summary.monthlyBatchCode}
                      </p>
                      <p className="text-sm text-gray-600">
                        This month’s batch — {summary.storeLabel} —{" "}
                        {summary.total} orders · {summary.readyPendingLabel}
                      </p>
                      <p className="text-sm text-gray-500">
                        {summary.yearMonth}
                      </p>
                      <p className="text-sm font-medium text-[#5f5a86] mt-1">
                        {summary.label}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Link
                        to="/admin/orders/new"
                        className="inline-flex items-center px-3 py-1.5 rounded-lg border border-gray-300 text-gray-800 text-sm font-medium hover:bg-gray-50"
                      >
                        Create
                      </Link>
                      <Link
                        to={[
                          "/admin/batches/",
                          summary.batchId,
                          "/packing",
                        ].join("")}
                        className="inline-flex items-center px-3 py-1.5 rounded-lg bg-[#7D78A3] text-white text-sm font-medium hover:bg-[#5f5a86]"
                      >
                        Packing
                      </Link>
                      <Link
                        to={[
                          "/admin/batches/",
                          summary.batchId,
                          "/drop",
                        ].join("")}
                        className="inline-flex items-center px-3 py-1.5 rounded-lg border border-[#7D78A3] text-[#5f5a86] text-sm font-medium hover:bg-[#A29CBB]/20"
                      >
                        Prepare drop
                      </Link>
                      <Link
                        to={[
                          "/admin/batches/",
                          summary.batchId,
                          "/drop",
                        ].join("")}
                        className="inline-flex items-center px-3 py-1.5 rounded-lg border border-gray-300 text-gray-700 text-sm font-medium hover:bg-gray-50"
                      >
                        Share store link
                      </Link>
                      <Link
                        to={[
                          "/admin/batches/",
                          summary.batchId,
                          "/stickers?scope=all",
                        ].join("")}
                        className="inline-flex items-center px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 text-sm font-medium hover:bg-gray-50"
                      >
                        Print stickers
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="bg-white shadow-sm rounded-lg overflow-hidden border border-gray-200">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                      Code
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                      Customer
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                      Batch
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                      Store
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                      Created
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {orders.map((order) => (
                    <tr key={order.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm">
                        <Link
                          to={`/admin/orders/${order.id}`}
                          className="font-mono font-semibold text-[#7D78A3] hover:underline"
                        >
                          {order.code}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-800">
                        <div>{order.customer_name}</div>
                        <div className="text-xs text-gray-500">
                          {formatPhoneForDisplay(order.customer_phone)}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm font-mono text-gray-800">
                        {order.monthly_batches?.monthly_batch_code ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-800">
                        {order.stores?.name ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-medium bg-[#A29CBB]/30 text-[#5f5a86]">
                            {statusLabel(order.status)}
                          </span>
                          {overdueIdSet.has(order.id) && (
                            <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-900">
                              Overdue
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-500">
                        {new Date(order.created_at).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default OrdersPage;
