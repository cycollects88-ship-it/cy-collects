import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "../../utils/supabase-client";
import { fetchOverdueOrders, type OverdueOrderSummary } from "../../ops";
import type { OrderListRow } from "../components/OrderCard";
import { computeBatchSummaries } from "./batchSummaries";
import type { BatchSummary } from "../components/BatchHeaderCard";

/** Human error copy. Raw errors are logged to the console only. */
export const OPS_ORDERS_LOAD_ERROR = "Couldn't load orders - retry";

/** Minimum gap between silent background refreshes when the tab regains focus. */
const SILENT_REFRESH_MIN_MS = 30000;

/**
 * How a load was started:
 * - initial: first load, show skeletons
 * - retry: from the error card, keep the card and spin the Retry icon
 * - silent: background refresh, never wipes the list or shows errors
 */
export type OpsOrderLoadMode = "initial" | "retry" | "silent";

export interface UseOpsOrderListResult {
  orders: OrderListRow[];
  batchSummaries: BatchSummary[];
  overdueOrders: OverdueOrderSummary[];
  overdueThresholdDays: number;
  loading: boolean;
  retrying: boolean;
  errorMessage: string | null;
  loadOrders: (mode: OpsOrderLoadMode) => Promise<void>;
}

/**
 * Shared seller order list data: ops_orders with store/batch joins, overdue
 * notification rows, and derived batch summaries for the Batches page.
 */
export function useOpsOrderList(): UseOpsOrderListResult {
  const [orders, setOrders] = useState<OrderListRow[]>([]);
  const [overdueOrders, setOverdueOrders] = useState<OverdueOrderSummary[]>([]);
  const [overdueThresholdDays, setOverdueThresholdDays] = useState<number>(30);
  const [loading, setLoading] = useState<boolean>(true);
  const [retrying, setRetrying] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const requestCounter = useRef<number>(0);
  const lastLoadStartedAt = useRef<number>(0);

  const loadOrders = useCallback(async (mode: OpsOrderLoadMode) => {
    requestCounter.current += 1;
    const requestId = requestCounter.current;
    lastLoadStartedAt.current = Date.now();
    if (mode === "initial") {
      setLoading(true);
    }
    if (mode === "retry") {
      setRetrying(true);
    }

    try {
      const { data, error } = await supabase
        .from("ops_orders")
        .select(
          "*, stores ( name, store_code ), monthly_batches ( id, monthly_batch_code, year_month )"
        )
        .order("created_at", { ascending: false });

      if (requestId !== requestCounter.current) {
        return;
      }

      if (error) {
        console.error("Orders load failed:", error);
        if (mode !== "silent") {
          setErrorMessage(OPS_ORDERS_LOAD_ERROR);
          setOrders([]);
          setOverdueOrders([]);
        }
        return;
      }

      const rows: OrderListRow[] = Array.isArray(data)
        ? data.map((row) => row)
        : [];
      setOrders(rows);
      setErrorMessage(null);

      try {
        const overdue = await fetchOverdueOrders(supabase);
        if (requestId === requestCounter.current) {
          setOverdueOrders(overdue.orders);
          setOverdueThresholdDays(overdue.thresholdDays);
        }
      } catch {
        if (requestId === requestCounter.current) {
          setOverdueOrders([]);
        }
      }
    } catch (err) {
      console.error("Orders load failed:", err);
      if (requestId === requestCounter.current && mode !== "silent") {
        setErrorMessage(OPS_ORDERS_LOAD_ERROR);
        setOrders([]);
        setOverdueOrders([]);
      }
    } finally {
      if (requestId === requestCounter.current) {
        setLoading(false);
        setRetrying(false);
      }
    }
  }, []);

  useEffect(() => {
    void loadOrders("initial");
  }, [loadOrders]);

  useEffect(() => {
    const handleVisibility = (): void => {
      if (document.visibilityState !== "visible") {
        return;
      }
      if (Date.now() - lastLoadStartedAt.current < SILENT_REFRESH_MIN_MS) {
        return;
      }
      void loadOrders("silent");
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [loadOrders]);

  const batchSummaries = useMemo(
    () => computeBatchSummaries(orders),
    [orders]
  );

  return {
    orders,
    batchSummaries,
    overdueOrders,
    overdueThresholdDays,
    loading,
    retrying,
    errorMessage,
    loadOrders,
  };
}