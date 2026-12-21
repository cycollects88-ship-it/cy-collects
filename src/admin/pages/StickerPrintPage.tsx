import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { supabase } from "../../utils/supabase-client";
import {
  isStickerPrintScope,
  type StickerPrintScope,
} from "../../ops/sticker";
import { isStatusUnpackeds } from "../../ops/packingProgress";
import OrderSticker, { OrderStickerSkeleton } from "../components/OrderSticker";
import { OpsProgressHeader } from "../components/ops";
import { ADMIN_BATCHES_PATH } from "../adminRoutes";
import { useMediaQuery } from "../components/adminHooks";
import {
  ADMIN_DESKTOP_BACK_LINK_CLASS,
  useAdminChromeBack,
} from "../components/AdminChromeContext";
import {
  CheckDraw,
  CountTick,
  StickyActionBar,
} from "../../components/motion";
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

/** How long the quiet "Sheet sent" line stays before the ready line returns. */
const SHEET_SENT_VISIBLE_MS = 4000;

/** Placeholder tiles shown while the order list loads. */
const SKELETON_TILE_COUNT = 4;

const LOAD_ERROR_MESSAGE = "Couldn't load the stickers - try again.";

const SECTION_CLASS =
  "rounded-xl border border-gray-200 bg-white shadow-sm";

const PRIMARY_PRINT_BUTTON_CLASS =
  "cy-press inline-flex min-h-touch flex-1 items-center justify-center rounded-lg bg-cy-brand px-6 text-base font-semibold text-white hover:bg-cy-deep disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none sm:px-8 sm:text-sm";

function resolveScopeMeta(
  orderIdParam: string | null,
  scope: StickerPrintScope,
): { pill: string; detail: string } {
  if (orderIdParam !== null && orderIdParam.trim().length > 0) {
    return { pill: "Single order", detail: "One bag sticker" };
  }
  if (scope === "remaining") {
    return { pill: "Remaining", detail: "Orders still in packing" };
  }
  return { pill: "Full batch", detail: "Every order in this batch" };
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

  const scopeMeta = useMemo(
    () => resolveScopeMeta(orderIdParam, scope),
    [orderIdParam, scope],
  );

  const packingBackPath = useMemo(() => {
    if (batchId !== undefined && batchId.trim().length > 0) {
      return ["/admin/batches/", batchId, "/packing"].join("");
    }
    return ADMIN_BATCHES_PATH;
  }, [batchId]);

  useAdminChromeBack({ backTo: packingBackPath, backLabel: "Packing" });

  const [batch, setBatch] = useState<BatchHeader | null>(null);
  const [orders, setOrders] = useState<StickerOrderRow[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [builtCount, setBuiltCount] = useState<number>(0);
  const [failedCount, setFailedCount] = useState<number>(0);
  const builtOrderIdsRef = useRef<Set<string>>(new Set());
  const failedOrderIdsRef = useRef<Set<string>>(new Set());
  const [sheetKey, setSheetKey] = useState<number>(0);
  const [sheetSent, setSheetSent] = useState<boolean>(false);
  const isPhone = useMediaQuery("(max-width: 767px)");

  const load = useCallback(async () => {
    if (!batchId || batchId.trim().length === 0) {
      setErrorMessage("Missing batch id.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setErrorMessage(null);
    builtOrderIdsRef.current.clear();
    failedOrderIdsRef.current.clear();
    setBuiltCount(0);
    setFailedCount(0);

    const { data: batchRow, error: batchError } = await supabase
      .from("monthly_batches")
      .select("id, monthly_batch_code, year_month")
      .eq("id", batchId)
      .maybeSingle();

    if (batchError) {
      console.error("Sticker batch load failed:", batchError);
      setErrorMessage(LOAD_ERROR_MESSAGE);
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
      console.error("Sticker orders load failed:", orderError);
      setErrorMessage(LOAD_ERROR_MESSAGE);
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
    setSheetKey((key) => key + 1);
    setLoading(false);
  }, [batchId, orderIdParam, scope]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleStickerBuilt = useCallback((orderId: string, ok: boolean) => {
    if (builtOrderIdsRef.current.has(orderId)) {
      return;
    }
    builtOrderIdsRef.current.add(orderId);
    setBuiltCount(builtOrderIdsRef.current.size);
    if (!ok) {
      failedOrderIdsRef.current.add(orderId);
      setFailedCount(failedOrderIdsRef.current.size);
    }
  }, []);

  useEffect(() => {
    const onAfterPrint = (): void => {
      setSheetSent(true);
    };
    window.addEventListener("afterprint", onAfterPrint);
    return () => {
      window.removeEventListener("afterprint", onAfterPrint);
    };
  }, []);

  useEffect(() => {
    if (!sheetSent) {
      return undefined;
    }
    const timer = window.setTimeout(() => {
      setSheetSent(false);
    }, SHEET_SENT_VISIBLE_MS);
    return () => window.clearTimeout(timer);
  }, [sheetSent]);

  const onPrint = () => {
    setSheetSent(false);
    window.print();
  };

  const totalStickers = orders.length;
  const builtCountClamped =
    totalStickers > 0 ? Math.min(builtCount, totalStickers) : builtCount;
  const sheetBuilt = totalStickers > 0 && builtCountClamped >= totalStickers;
  const canPrint = !loading && sheetBuilt;

  const printButton = (
    <button
      type="button"
      onClick={onPrint}
      disabled={!canPrint}
      className={PRIMARY_PRINT_BUTTON_CLASS}
    >
      Print sheet
    </button>
  );

  const buildStatusLine = (): React.ReactNode => {
    if (loading || errorMessage !== null || totalStickers === 0) {
      return null;
    }
    if (sheetSent) {
      return (
        <span className="inline-flex items-center gap-2 text-cy-deep">
          <CheckDraw size={18} colorClassName="text-cy-deep" />
          Sheet sent to printer
        </span>
      );
    }
    if (sheetBuilt) {
      return (
        <span className="inline-flex items-center gap-2 text-cy-deep">
          <CheckDraw size={18} colorClassName="text-cy-deep" />
          {failedCount > 0
            ? `Ready to print · ${failedCount} could not be built`
            : "Ready to print"}
        </span>
      );
    }
    return (
      <span className="text-gray-600">
        Building QRs,{" "}
        <CountTick
          value={builtCountClamped}
          format={(n) => `${n} of ${totalStickers}`}
        />
      </span>
    );
  };

  const batchCode = batch?.monthly_batch_code ?? "-";
  const batchSubtitle =
    batch !== null
      ? [batch.year_month, scopeMeta.detail].join(" · ")
      : scopeMeta.detail;

  return (
    <div className="sticker-print-page mx-auto max-w-4xl space-y-4">
      <div className="sticker-print-no-print">
        <Link to={packingBackPath} className={ADMIN_DESKTOP_BACK_LINK_CLASS}>
          ← Back to packing
        </Link>
        <h1 className="hidden text-2xl font-bold text-gray-900 lg:block">
          Print stickers
        </h1>
      </div>

      {!loading && batch !== null && totalStickers > 0 ? (
        <OpsProgressHeader
          title={batchCode}
          subtitle={batchSubtitle}
          current={builtCountClamped}
          total={totalStickers}
          countSuffix="built"
          complete={sheetBuilt}
          ringLabel="Stickers built"
        />
      ) : null}

      <section
        aria-label="Print controls"
        className={`sticker-print-toolbar sticker-print-no-print ${SECTION_CLASS} space-y-3 p-4 sm:p-5`}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-mono text-lg font-bold text-cy-ink">{batchCode}</p>
              <span className="inline-flex rounded-full bg-cy-brand/10 px-2.5 py-0.5 text-xs font-semibold text-cy-deep">
                {scopeMeta.pill}
              </span>
            </div>
            <p className="text-sm text-gray-600">{scopeMeta.detail}</p>
            {totalStickers > 0 ? (
              <p className="text-xs text-cy-muted">
                {totalStickers === 1 ? "1 sticker" : `${totalStickers} stickers`}{" "}
                · thermal-friendly layout · QR scans to tracking
              </p>
            ) : null}
          </div>
          {isPhone ? null : printButton}
        </div>

        <div
          className="min-h-[1.25rem] border-t border-gray-100 pt-3 text-sm"
          role="status"
          aria-live="polite"
        >
          {buildStatusLine()}
        </div>
      </section>

      {errorMessage !== null && (
        <div
          role="alert"
          className="sticker-print-no-print flex flex-col gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between"
        >
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={() => {
              void load();
            }}
            className="cy-press inline-flex min-h-touch items-center justify-center rounded-lg border border-red-300 bg-white px-4 text-sm font-medium text-red-800 hover:bg-red-100"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <section
          aria-busy="true"
          aria-label="Sticker preview"
          className={`sticker-print-no-print ${SECTION_CLASS} p-4 sm:p-5`}
        >
          <p className="mb-3 text-sm font-semibold text-gray-800">Preview</p>
          <div className="sticker-print-root">
            <div className="sticker-print-sheet">
              {Array.from({ length: SKELETON_TILE_COUNT }, (_, index) => (
                <OrderStickerSkeleton key={index} />
              ))}
            </div>
          </div>
        </section>
      ) : orders.length === 0 ? (
        errorMessage !== null ? null : (
          <div className="sticker-print-no-print rounded-xl border border-dashed border-gray-300 bg-white px-6 py-12 text-center shadow-sm">
            <p className="font-medium text-gray-800">No stickers to print</p>
            <p className="mt-1 text-sm text-gray-500">
              {scope === "remaining"
                ? "No remaining packing orders in this batch."
                : "This batch has no orders yet."}
            </p>
            <Link
              to={packingBackPath}
              className="cy-press mt-4 inline-flex min-h-touch items-center justify-center rounded-lg border border-cy-brand px-4 text-sm font-semibold text-cy-deep hover:bg-cy-soft/20"
            >
              Back to packing
            </Link>
          </div>
        )
      ) : (
        <section aria-label="Sticker preview" className={`${SECTION_CLASS} p-4 sm:p-5`}>
          <div className="sticker-print-no-print mb-3 flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-gray-800">Preview</p>
            <p className="text-xs text-cy-muted">Matches print output</p>
          </div>
          <p className="sticker-print-no-print mb-4 text-xs text-gray-500 sm:hidden">
            Pinch to zoom if you need a closer look before printing.
          </p>
          <div className="sticker-print-root">
            <div key={sheetKey} className="sticker-print-sheet">
              {orders.map((order) => (
                <OrderSticker
                  key={order.id}
                  reportId={order.id}
                  orderCode={order.code}
                  monthlyBatchCode={
                    batch !== null ? batch.monthly_batch_code : "-"
                  }
                  onBuilt={handleStickerBuilt}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {isPhone ? (
        <div className="sticker-print-no-print">
          <StickyActionBar>{printButton}</StickyActionBar>
        </div>
      ) : null}
    </div>
  );
};

export default StickerPrintPage;