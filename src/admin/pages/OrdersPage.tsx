import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  ORDER_STATUS_CUSTOMER_LABELS,
  SELLER_ORDERS_EMPTY,
  formatOverdueNotificationLabel,
  isOrderStatus,
  type OrderStatus,
} from "../../ops";
import {
  FadeUp,
  SkeletonRow,
  Skeleton,
  Spinner,
  useMotionPreference,
} from "../../components/motion";
import {
  OrderCard,
  OrderTableRow,
  type OrderListRow,
} from "../components/OrderCard";
import { AdminListSearchField } from "../components/AdminListSearchField";
import {
  OPS_ORDERS_LOAD_ERROR,
  useOpsOrderList,
} from "../ops/useOpsOrderList";

/** Keeps only digits for loose phone matching (e.g. 012 vs stored 6012). */
function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

/**
 * Case-insensitive contains on code, tracking key, name, and phone.
 */
function orderMatchesSearch(order: OrderListRow, rawTerm: string): boolean {
  const term = rawTerm.trim();
  if (term === "") {
    return true;
  }
  const needle = term.toLowerCase();
  if (order.code.toLowerCase().includes(needle)) {
    return true;
  }
  if (order.tracking_key.toLowerCase().includes(needle)) {
    return true;
  }
  if (order.customer_name.toLowerCase().includes(needle)) {
    return true;
  }
  if (order.customer_phone.toLowerCase().includes(needle)) {
    return true;
  }
  const searchDigits = digitsOnly(term);
  if (
    searchDigits.length > 0 &&
    digitsOnly(order.customer_phone).includes(searchDigits)
  ) {
    return true;
  }
  return false;
}

/** Which of the four page states is on screen (drives the crossfade). */
type PageView = "loading" | "error" | "empty" | "list";

/**
 * Seller order list: search, phone cards, table from md up, and overdue
 * notifications. Batch fulfillment lives on Batches.
 */
const OrdersPage: React.FC = () => {
  const {
    orders,
    overdueOrders,
    overdueThresholdDays,
    loading,
    retrying,
    errorMessage,
    loadOrders,
  } = useOpsOrderList();
  const [searchTerm, setSearchTerm] = useState<string>("");
  const { reduced } = useMotionPreference();

  const overdueIdSet = useMemo(() => {
    return new Set(overdueOrders.map((order) => order.id));
  }, [overdueOrders]);

  const overdueBannerLabel = useMemo(() => {
    return formatOverdueNotificationLabel(
      overdueOrders.length,
      overdueThresholdDays
    );
  }, [overdueOrders.length, overdueThresholdDays]);

  const searchActive = searchTerm.trim() !== "";

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => orderMatchesSearch(order, searchTerm));
  }, [orders, searchTerm]);

  const statusLabel = (status: string): string => {
    if (isOrderStatus(status)) {
      const key: OrderStatus = status;
      return ORDER_STATUS_CUSTOMER_LABELS[key];
    }
    return status;
  };

  let view: PageView = "list";
  if (loading) {
    view = "loading";
  } else if (errorMessage !== null) {
    view = "error";
  } else if (orders.length === 0) {
    view = "empty";
  }

  const fadeTransition = { duration: reduced ? 0 : 0.12, ease: "easeOut" } as const;

  return (
    <div className="space-y-4 md:space-y-6">
      <div className="hidden items-center justify-between gap-3 lg:flex">
        <h1 className="text-2xl font-bold text-gray-900">Orders</h1>
        <div className="flex shrink-0 gap-2">
          <Link
            to="/admin/settings"
            className="cy-press inline-flex min-h-touch items-center justify-center rounded-lg border border-gray-300 px-4 text-sm font-medium text-gray-800 hover:bg-gray-50"
          >
            Settings
          </Link>
          <Link
            to="/admin/orders/new"
            className="cy-press inline-flex min-h-touch items-center justify-center rounded-lg bg-[#7D78A3] px-4 text-sm font-semibold text-white hover:bg-[#5f5a86]"
          >
            New order
          </Link>
        </div>
      </div>

      {!loading && overdueOrders.length > 0 && (
        <div className="space-y-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-amber-950">
                Overdue unfulfilled orders
              </p>
              <p className="mt-0.5 text-sm text-amber-900">
                {overdueBannerLabel}
              </p>
            </div>
            <Link
              to="/admin/settings"
              className="inline-flex min-h-touch shrink-0 items-center text-sm font-medium text-amber-950 underline hover:no-underline"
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

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={view}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={fadeTransition}
        >
          {view === "loading" && (
            <div
              aria-busy="true"
              aria-label="Loading orders"
              className="space-y-3"
            >
              {[0, 1, 2, 3].map((index) => (
                <div
                  key={index}
                  className="rounded-xl border border-gray-200 bg-white px-3 shadow-sm"
                >
                  <SkeletonRow />
                </div>
              ))}
            </div>
          )}

          {view === "error" && (
            <div
              role="alert"
              className="flex flex-col items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <p className="text-sm font-medium text-amber-950">
                {errorMessage ?? OPS_ORDERS_LOAD_ERROR}
              </p>
              <button
                type="button"
                onClick={() => {
                  void loadOrders("retry");
                }}
                aria-disabled={retrying}
                className="cy-press inline-flex min-h-touch items-center justify-center gap-2 rounded-lg bg-[#7D78A3] px-5 text-sm font-semibold text-white hover:bg-[#5f5a86]"
              >
                <Spinner visible={retrying} />
                <span>{retrying ? "Retrying" : "Retry"}</span>
              </button>
            </div>
          )}

          {view === "empty" && (
            <FadeUp>
              <div className="rounded-xl border border-dashed border-gray-300 bg-white px-6 py-12 text-center">
                <svg
                  className="mx-auto mb-3 h-10 w-10 text-[#A29CBB]"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                  />
                </svg>
                <p className="font-medium text-gray-700">
                  {SELLER_ORDERS_EMPTY.title}
                </p>
                <p className="mx-auto mt-1 max-w-sm text-sm text-gray-500">
                  {SELLER_ORDERS_EMPTY.body}
                </p>
                <Link
                  to="/admin/orders/new"
                  className="cy-press mt-4 inline-flex min-h-touch items-center justify-center rounded-lg bg-[#7D78A3] px-5 text-sm font-semibold text-white hover:bg-[#5f5a86]"
                >
                  {SELLER_ORDERS_EMPTY.cta}
                </Link>
              </div>
            </FadeUp>
          )}

          {view === "list" && (
            <div className="space-y-2">
              <AdminListSearchField
                placeholder="Search by code, name, or phone"
                value={searchTerm}
                onChange={(event) => {
                  setSearchTerm(event.target.value);
                }}
              />

              <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-700">
                All orders
                {searchActive ? ` (${filteredOrders.length})` : ""}
              </h2>

              {filteredOrders.length === 0 ? (
                <div className="rounded-xl border border-dashed border-gray-300 bg-white px-6 py-10 text-center">
                  <p className="font-medium text-gray-700">No matching orders</p>
                  <p className="mx-auto mt-1 max-w-sm text-sm text-gray-500">
                    Try another code, customer name, or phone number.
                  </p>
                </div>
              ) : (
                <>
                  <ul className="space-y-2 md:hidden">
                    {filteredOrders.map((order) => (
                      <li key={order.id}>
                        <OrderCard
                          order={order}
                          statusLabel={statusLabel(order.status)}
                          overdue={overdueIdSet.has(order.id)}
                        />
                      </li>
                    ))}
                  </ul>

                  <div className="hidden overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm md:block">
                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                          <tr>
                            {["Code", "Customer", "Batch", "Store", "Status", "Created"].map(
                              (heading) => (
                                <th
                                  key={heading}
                                  className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-600"
                                >
                                  {heading}
                                </th>
                              )
                            )}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {filteredOrders.map((order) => (
                            <OrderTableRow
                              key={order.id}
                              order={order}
                              statusLabel={statusLabel(order.status)}
                              overdue={overdueIdSet.has(order.id)}
                            />
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

export default OrdersPage;