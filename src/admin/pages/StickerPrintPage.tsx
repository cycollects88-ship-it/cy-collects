import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { supabase } from "../../utils/supabase-client";
import {
  isStickerPrintScope,
  type StickerPrintScope,
} from "../../ops/sticker";
import { isStatusUnpackeds } from "../../ops/packingProgress";
import OrderSticker from "../components/OrderSticker";
import "../styles/sticker-print.css";

interface StickerOrderRow {
  id: string;
  code: string;
  status: string;
}

interface BatchHeader {
  id: string;
  monthly_batch_code: string;
  year_month: string;
}

/**
 * Batch or single-order sticker print view.
 * Query: scope=all|remaining (batch), or use orderId for one sticker.
 * Opens thermal-friendly layout; Print triggers window.print().
 */
const StickerPrintPage: React.FC = () => {
  const { batchId } = useParams<{ batchId: string }>();
  const [searchParams] = useSearchParams();
  const orderIdParam = searchParams.get("orderId");
  const scopeParam = searchParams.get("scope");

  const scope: StickerPrintScope = useMemo(() => {
    if (scopeParam !== null && isStickerPrintScope(scopeParam)) {
      return scopeParam;
    }
    return "all";
  }, [scopeParam]);

  const [batch, setBatch] = useState<BatchHeader | null>(null);
  const [orders, setOrders] = useState<StickerOrderRow[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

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
      .select("id, monthly_batch_code, year_month")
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

    setBatch({
      id: batchRow.id,
      monthly_batch_code: batchRow.monthly_batch_code,
      year_month: batchRow.year_month,
    });

    let query = supabase
      .from("ops_orders")
      .select("id, code, status")
      .eq("monthly_batch_id", batchId)
      .order("created_at", { ascending: true });

    if (orderIdParam !== null && orderIdParam.trim().length > 0) {
      query = query.eq("id", orderIdParam.trim());
    }

    const { data: orderRows, error: orderError } = await query;

    if (orderError) {
      setErrorMessage(orderError.message);
      setOrders([]);
      setLoading(false);
      return;
    }

    const allRows: StickerOrderRow[] = Array.isArray(orderRows)
      ? orderRows.map((row) => ({
          id: row.id,
          code: row.code,
          status: row.status,
        }))
      : [];

    const filtered =
      orderIdParam !== null && orderIdParam.trim().length > 0
        ? allRows
        : scope === "remaining"
          ? allRows.filter((row) => isStatusUnpackeds(row.status))
          : allRows;

    setOrders(filtered);
    setLoading(false);
  }, [batchId, orderIdParam, scope]);

  useEffect(() => {
    void load();
  }, [load]);

  const onPrint = () => {
    window.print();
  };

  const packingPath =
    batchId && batchId.trim().length > 0
      ? ["/admin/batches/", batchId, "/packing"].join("")
      : "/admin/orders";

  if (loading) {
    return (
      <div className="sticker-print-page flex justify-center py-16">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#7D78A3]" />
      </div>
    );
  }

  return (
    <div className="sticker-print-page space-y-4">
      <div className="sticker-print-toolbar sticker-print-no-print flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <Link
            to={packingPath}
            className="text-sm text-[#7D78A3] hover:underline"
          >
            ← Back to packing
          </Link>
          <h1 className="text-xl font-bold text-gray-900 mt-1">
            Print stickers
            {batch ? (
              <span className="font-mono text-base font-semibold text-gray-700">
                {" · "}
                {batch.monthly_batch_code}
              </span>
            ) : null}
          </h1>
          <p className="text-sm text-gray-600 mt-1">
            Brand + order ID + monthly batch id + QR. No name / items / store
            badge.
            {orderIdParam !== null
              ? " Single order."
              : scope === "remaining"
                ? " Remaining (still packing)."
                : " All orders in batch."}
          </p>
        </div>
        <button
          type="button"
          onClick={onPrint}
          disabled={orders.length === 0}
          className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-[#7D78A3] text-white text-sm font-medium hover:bg-[#5f5a86] disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Print
        </button>
      </div>

      {errorMessage !== null && (
        <div className="sticker-print-no-print rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {errorMessage}
        </div>
      )}

      {orders.length === 0 ? (
        <div className="sticker-print-no-print rounded-lg border border-dashed border-gray-300 bg-white px-6 py-12 text-center">
          <p className="text-gray-700 font-medium">No stickers to print</p>
          <p className="text-sm text-gray-500 mt-1">
            {scope === "remaining"
              ? "No remaining packing orders in this batch."
              : "This batch has no orders yet."}
          </p>
        </div>
      ) : (
        <div className="sticker-print-root">
          <div className="sticker-print-sheet">
            {orders.map((order) => (
              <OrderSticker
                key={order.id}
                orderCode={order.code}
                monthlyBatchCode={
                  batch !== null ? batch.monthly_batch_code : "—"
                }
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default StickerPrintPage;
