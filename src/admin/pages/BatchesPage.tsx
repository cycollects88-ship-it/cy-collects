import React from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  FadeUp,
  Skeleton,
  Spinner,
  Stagger,
  useMotionPreference,
} from "../../components/motion";
import { BatchHeaderCard } from "../components/BatchHeaderCard";
import {
  OPS_ORDERS_LOAD_ERROR,
  useOpsOrderList,
} from "../ops/useOpsOrderList";

type PageView = "loading" | "error" | "empty" | "list";

/**
 * Monthly fulfillment batches: progress cards, packing / prepare drop, and
 * icon shortcuts on each card until the batch is fully packed.
 */
const BatchesPage: React.FC = () => {
  const {
    batchSummaries,
    loading,
    retrying,
    errorMessage,
    loadOrders,
  } = useOpsOrderList();
  const { reduced } = useMotionPreference();

  let view: PageView = "list";
  if (loading) {
    view = "loading";
  } else if (errorMessage !== null) {
    view = "error";
  } else if (batchSummaries.length === 0) {
    view = "empty";
  }

  const fadeTransition = { duration: reduced ? 0 : 0.12, ease: "easeOut" } as const;

  return (
    <div className="space-y-4 md:space-y-6">
      <div className="hidden items-center justify-between gap-3 lg:flex">
        <h1 className="text-2xl font-bold text-gray-900">Batches</h1>
        <Link
          to="/admin/orders/new"
          className="cy-press inline-flex min-h-touch items-center justify-center rounded-lg bg-[#7D78A3] px-4 text-sm font-semibold text-white hover:bg-[#5f5a86]"
        >
          New order
        </Link>
      </div>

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
              aria-label="Loading batches"
              className="space-y-3"
            >
              <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-14 w-14 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-5 w-32" />
                    <Skeleton className="h-4 w-44" />
                  </div>
                </div>
                <Skeleton className="mt-4 h-12 w-full rounded-lg" />
              </div>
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
                <p className="font-medium text-gray-700">No batches yet</p>
                <p className="mx-auto mt-1 max-w-sm text-sm text-gray-500">
                  Monthly batches appear when you create orders. Add your first
                  order to start packing.
                </p>
                <Link
                  to="/admin/orders/new"
                  className="cy-press mt-4 inline-flex min-h-touch items-center justify-center rounded-lg bg-[#7D78A3] px-5 text-sm font-semibold text-white hover:bg-[#5f5a86]"
                >
                  New order
                </Link>
              </div>
            </FadeUp>
          )}

          {view === "list" && (
            <div className="space-y-3">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-700 lg:sr-only">
                Monthly batches
              </h2>
              <Stagger className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {batchSummaries.map((summary) => (
                  <FadeUp key={summary.batchId}>
                    <BatchHeaderCard summary={summary} />
                  </FadeUp>
                ))}
              </Stagger>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

export default BatchesPage;