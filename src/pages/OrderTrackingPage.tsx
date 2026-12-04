/**
 * Public customer tracking at /o/:code — no login required (AGENT-05).
 * Shows brand, order code, monthly batch id, status labels, pickup store,
 * packing photo, Ready QR, soft packing-photo confirm + show QR again,
 * soft signup card A, and branded thank-you after collected.
 *
 * Status stays ready until store Confirm → collected. No awaiting_confirm.
 */

import React, { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ORDER_STATUS_CUSTOMER_LABELS,
  type OrderStatus,
} from "../ops/types";
import {
  fetchPublicTrackingOrder,
  formatPickupLocation,
  readSoftSignupDismissed,
  recordCustomerPackingPhotoConfirm,
  TRACKING_POLL_INTERVAL_MS,
  writeSoftSignupDismissed,
  type PublicTrackingOrder,
} from "../ops/publicTracking";
import { TRACKING_LOAD_ERROR, TRACKING_NOT_FOUND } from "../ops/emptyCopy";
import { supabase } from "../utils/supabase-client";
import { CY_BRAND } from "../tracking/brand";
import { SoftSignupCard } from "../tracking/SoftSignupCard";
import { StatusStepper } from "../tracking/StatusStepper";
import { ThankYouShell } from "../tracking/ThankYouShell";
import { TrackingQrCode } from "../tracking/TrackingQrCode";

/** Ready-state subview: counter QR vs packing-photo soft confirm. */
type ReadyViewMode = "qr" | "soft_confirm";

type LoadState =
  | { kind: "loading" }
  | { kind: "missing" }
  | { kind: "error"; message: string }
  | { kind: "ready"; order: PublicTrackingOrder };

/**
 * Validates route param shape before calling the RPC.
 */
function normalizeRouteCode(raw: string | undefined): string | null {
  if (raw === undefined) {
    return null;
  }
  const trimmed = raw.trim();
  if (trimmed.length < 4 || trimmed.length > 32) {
    return null;
  }
  if (!/^[A-Za-z0-9_-]+$/.test(trimmed)) {
    return null;
  }
  return trimmed;
}

/**
 * Public /o/{code} tracking page — poll updates status without remount chaos.
 */
export default function OrderTrackingPage(): React.ReactElement {
  const params = useParams<{ code: string }>();
  const routeCode = normalizeRouteCode(params.code);

  const [loadState, setLoadState] = useState<LoadState>({ kind: "loading" });
  const [readyViewMode, setReadyViewMode] = useState<ReadyViewMode>("qr");
  const [softConfirmBusy, setSoftConfirmBusy] = useState(false);
  const [softConfirmMessage, setSoftConfirmMessage] = useState<string | null>(null);
  const [showSoftSignup, setShowSoftSignup] = useState(() => !readSoftSignupDismissed());

  /**
   * Fetches tracking payload; preserves prior order on soft poll failures.
   */
  const refreshOrder = useCallback(
    async (options: { silent: boolean }): Promise<void> => {
      if (routeCode === null) {
        setLoadState({ kind: "missing" });
        return;
      }

      try {
        const order = await fetchPublicTrackingOrder(supabase, routeCode);
        if (order === null) {
          setLoadState({ kind: "missing" });
          return;
        }
        setLoadState({ kind: "ready", order });
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : "Could not load this order.";
        if (!options.silent) {
          setLoadState({ kind: "error", message });
          return;
        }
        setLoadState((prev) => {
          if (prev.kind === "ready") {
            return prev;
          }
          return { kind: "error", message };
        });
      }
    },
    [routeCode]
  );

  useEffect(() => {
    setLoadState({ kind: "loading" });
    setReadyViewMode("qr");
    setSoftConfirmMessage(null);
    void refreshOrder({ silent: false });
  }, [refreshOrder]);

  useEffect(() => {
    if (loadState.kind !== "ready") {
      return;
    }
    if (loadState.order.status === "collected") {
      return;
    }

    const timerId = window.setInterval(() => {
      void refreshOrder({ silent: true });
    }, TRACKING_POLL_INTERVAL_MS);

    return () => {
      window.clearInterval(timerId);
    };
  }, [loadState, refreshOrder]);

  const handleDismissSoftSignup = (): void => {
    writeSoftSignupDismissed();
    setShowSoftSignup(false);
  };

  const handleSoftConfirm = async (): Promise<void> => {
    if (loadState.kind !== "ready") {
      return;
    }
    setSoftConfirmBusy(true);
    setSoftConfirmMessage(null);
    try {
      const result = await recordCustomerPackingPhotoConfirm(
        supabase,
        loadState.order.code
      );
      if (result.ok) {
        setSoftConfirmMessage("Contents confirmed — thanks. Show your QR at the counter when ready.");
        setLoadState({
          kind: "ready",
          order: {
            ...loadState.order,
            customerConfirmAt: result.customerConfirmAt,
          },
        });
        setReadyViewMode("qr");
      } else if (result.error === "not_ready") {
        setSoftConfirmMessage("This order is no longer waiting for pickup. Refreshing…");
        void refreshOrder({ silent: false });
      } else {
        setSoftConfirmMessage("Could not save confirmation. You can still show the QR.");
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Could not save confirmation.";
      setSoftConfirmMessage(message);
    } finally {
      setSoftConfirmBusy(false);
    }
  };

  return (
    <div
      className="min-h-screen"
      style={{
        background:
          "radial-gradient(1200px 600px at 10% -10%, rgba(162,156,187,0.35), transparent 55%), radial-gradient(900px 500px at 100% 0%, rgba(125,120,163,0.18), transparent 50%), #F7F6FB",
        color: CY_BRAND.ink,
        fontFamily: "\"Outfit\", sans-serif",
      }}
    >
      <header className="border-b border-[#E4E0F0] bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-lg items-center justify-between px-4 py-4">
          <div>
            <p
              className="text-lg font-bold tracking-tight"
              style={{ fontFamily: "\"Syne\", sans-serif", color: CY_BRAND.brandDeep }}
            >
              CY Collects
            </p>
            <p className="text-xs" style={{ color: CY_BRAND.muted }}>
              Order tracking
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              void refreshOrder({ silent: false });
            }}
            className="rounded-lg px-3 py-1.5 text-sm font-medium"
            style={{ color: CY_BRAND.brandDeep, backgroundColor: "rgba(125,120,163,0.12)" }}
          >
            Refresh
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-lg px-4 py-6 sm:py-8">
        {loadState.kind === "loading" ? (
          <div className="flex justify-center py-20" aria-busy="true">
            <div
              className="h-10 w-10 animate-spin rounded-full border-2 border-b-transparent"
              style={{ borderColor: CY_BRAND.brand, borderBottomColor: "transparent" }}
            />
          </div>
        ) : null}

        {loadState.kind === "missing" ? (
          <EmptyTrackingState
            title={TRACKING_NOT_FOUND.title}
            body={TRACKING_NOT_FOUND.body}
          />
        ) : null}

        {loadState.kind === "error" ? (
          <EmptyTrackingState
            title={TRACKING_LOAD_ERROR.title}
            body={loadState.message}
          />
        ) : null}

        {loadState.kind === "ready" ? (
          <TrackingContent
            order={loadState.order}
            readyViewMode={readyViewMode}
            softConfirmBusy={softConfirmBusy}
            softConfirmMessage={softConfirmMessage}
            showSoftSignup={showSoftSignup}
            onDismissSoftSignup={handleDismissSoftSignup}
            onShowSoftConfirm={() => {
              setReadyViewMode("soft_confirm");
              setSoftConfirmMessage(null);
            }}
            onShowQrAgain={() => {
              setReadyViewMode("qr");
            }}
            onSoftConfirm={() => {
              void handleSoftConfirm();
            }}
          />
        ) : null}
      </main>
    </div>
  );
}

interface EmptyTrackingStateProps {
  title: string;
  body: string;
}

/**
 * Simple empty / error shell for invalid or failed tracking loads.
 */
function EmptyTrackingState(props: EmptyTrackingStateProps): React.ReactElement {
  const { title, body } = props;
  return (
    <div
      className="rounded-2xl border bg-white px-5 py-10 text-center"
      style={{ borderColor: "#E4E0F0" }}
    >
      <h1
        className="text-xl font-semibold"
        style={{ fontFamily: "\"Syne\", sans-serif", color: CY_BRAND.ink }}
      >
        {title}
      </h1>
      <p className="mt-2 text-sm" style={{ color: CY_BRAND.muted }}>
        {body}
      </p>
      <Link
        to="/"
        className="mt-6 inline-flex text-sm font-medium"
        style={{ color: CY_BRAND.brand }}
      >
        Back to CY Collects
      </Link>
    </div>
  );
}

interface TrackingContentProps {
  order: PublicTrackingOrder;
  readyViewMode: ReadyViewMode;
  softConfirmBusy: boolean;
  softConfirmMessage: string | null;
  showSoftSignup: boolean;
  onDismissSoftSignup: () => void;
  onShowSoftConfirm: () => void;
  onShowQrAgain: () => void;
  onSoftConfirm: () => void;
}

/**
 * Renders the loaded tracking order body (status / QR / thank-you / soft signup).
 */
function TrackingContent(props: TrackingContentProps): React.ReactElement {
  const {
    order,
    readyViewMode,
    softConfirmBusy,
    softConfirmMessage,
    showSoftSignup,
    onDismissSoftSignup,
    onShowSoftConfirm,
    onShowQrAgain,
    onSoftConfirm,
  } = props;

  const statusLabel = ORDER_STATUS_CUSTOMER_LABELS[order.status];
  const pickup = formatPickupLocation(
    order.storeName,
    order.storeLocation,
    order.storeCountry
  );
  const isCollected = order.status === "collected";
  const isReady = order.status === "ready";

  return (
    <div className="space-y-5">
      {isCollected ? (
        <ThankYouShell
          orderCode={order.code}
          monthlyBatchCode={order.monthlyBatchCode}
        />
      ) : (
        <section
          className="rounded-2xl border bg-white px-5 py-6 shadow-sm"
          style={{ borderColor: "#E4E0F0" }}
        >
          <p
            className="text-xs font-semibold uppercase tracking-[0.18em]"
            style={{ color: CY_BRAND.brandDeep }}
          >
            CY Collects
          </p>
          <h1
            className="mt-2 text-3xl font-bold tracking-tight"
            style={{ fontFamily: "\"Syne\", sans-serif", color: CY_BRAND.ink }}
          >
            <span className="font-mono">#{order.code}</span>
          </h1>
          <p className="mt-2 text-sm" style={{ color: CY_BRAND.muted }}>
            Monthly batch{" "}
            <span className="font-mono font-semibold" style={{ color: CY_BRAND.brandDeep }}>
              {order.monthlyBatchCode}
            </span>
          </p>
          <p className="mt-1 text-sm" style={{ color: CY_BRAND.muted }}>
            Pickup: <span style={{ color: CY_BRAND.ink }}>{pickup}</span>
          </p>
          <p className="mt-4 text-sm font-medium" style={{ color: CY_BRAND.brandDeep }}>
            Status: {statusLabel}
          </p>
          <div className="mt-4">
            <StatusStepper status={order.status} />
          </div>
        </section>
      )}

      {!isCollected && order.packingPhotoRef !== null ? (
        <section
          className="overflow-hidden rounded-2xl border bg-white shadow-sm"
          style={{ borderColor: "#E4E0F0" }}
        >
          <div className="border-b px-4 py-3" style={{ borderColor: "#E4E0F0" }}>
            <h2
              className="text-sm font-semibold"
              style={{ fontFamily: "\"Syne\", sans-serif", color: CY_BRAND.ink }}
            >
              Your cards (packing photo)
            </h2>
            <p className="text-xs" style={{ color: CY_BRAND.muted }}>
              Proof of what&apos;s in this order — not a product list.
            </p>
          </div>
          <img
            src={order.packingPhotoRef}
            alt={["Packing photo for order ", order.code].join("")}
            className="max-h-[28rem] w-full object-contain bg-[#F3F1F8]"
          />
        </section>
      ) : null}

      {!isCollected && order.packingPhotoRef === null ? (
        <p
          className="rounded-xl border border-dashed px-4 py-3 text-center text-sm"
          style={{ borderColor: "#D8D4E8", color: CY_BRAND.muted }}
        >
          Packing photo will appear here once CY attaches it.
        </p>
      ) : null}

      {isReady ? (
        <ReadyPickupPanel
          order={order}
          viewMode={readyViewMode}
          softConfirmBusy={softConfirmBusy}
          softConfirmMessage={softConfirmMessage}
          onShowSoftConfirm={onShowSoftConfirm}
          onShowQrAgain={onShowQrAgain}
          onSoftConfirm={onSoftConfirm}
        />
      ) : null}

      {!isCollected && !isReady && isEarlyOrderStatus(order.status) ? (
        <StatusHint status={order.status} />
      ) : null}

      {showSoftSignup && !isCollected ? (
        <SoftSignupCard onDismiss={onDismissSoftSignup} orderCode={order.code} />
      ) : null}

      {isCollected && showSoftSignup ? (
        <SoftSignupCard onDismiss={onDismissSoftSignup} orderCode={order.code} />
      ) : null}
    </div>
  );
}

interface ReadyPickupPanelProps {
  order: PublicTrackingOrder;
  viewMode: ReadyViewMode;
  softConfirmBusy: boolean;
  softConfirmMessage: string | null;
  onShowSoftConfirm: () => void;
  onShowQrAgain: () => void;
  onSoftConfirm: () => void;
}

/**
 * Ready-for-pickup panel: large QR + soft packing-photo confirm with show-QR-again.
 * Status remains ready until store Confirm (AGENT-06) — no awaiting_confirm.
 */
function ReadyPickupPanel(props: ReadyPickupPanelProps): React.ReactElement {
  const {
    order,
    viewMode,
    softConfirmBusy,
    softConfirmMessage,
    onShowSoftConfirm,
    onShowQrAgain,
    onSoftConfirm,
  } = props;

  if (viewMode === "soft_confirm") {
    return (
      <section
        className="rounded-2xl border bg-white px-5 py-6 shadow-sm"
        style={{ borderColor: "#E4E0F0" }}
      >
        <h2
          className="text-lg font-semibold"
          style={{ fontFamily: "\"Syne\", sans-serif", color: CY_BRAND.ink }}
        >
          Confirm your order contents
        </h2>
        <p className="mt-1 text-sm" style={{ color: CY_BRAND.muted }}>
          Soft check only — the store still confirms handoff. Status stays Ready for pickup.
        </p>

        {order.packingPhotoRef !== null ? (
          <img
            src={order.packingPhotoRef}
            alt={["Confirm packing photo for ", order.code].join("")}
            className="mt-4 max-h-80 w-full rounded-xl object-contain bg-[#F3F1F8]"
          />
        ) : (
          <p className="mt-4 text-sm" style={{ color: CY_BRAND.muted }}>
            No packing photo attached yet — you can still show the QR at the counter.
          </p>
        )}

        {softConfirmMessage !== null ? (
          <p className="mt-3 text-sm" style={{ color: CY_BRAND.brandDeep }}>
            {softConfirmMessage}
          </p>
        ) : null}

        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            disabled={softConfirmBusy || order.packingPhotoRef === null}
            onClick={onSoftConfirm}
            className="inline-flex flex-1 items-center justify-center rounded-lg px-4 py-3 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
            style={{ backgroundColor: CY_BRAND.brand }}
          >
            {softConfirmBusy ? "Saving…" : "Yes, these are my cards"}
          </button>
          <button
            type="button"
            onClick={onShowQrAgain}
            className="inline-flex flex-1 items-center justify-center rounded-lg px-4 py-3 text-sm font-medium"
            style={{
              color: CY_BRAND.brandDeep,
              backgroundColor: "rgba(125,120,163,0.12)",
            }}
          >
            Show QR again
          </button>
        </div>
      </section>
    );
  }

  return (
    <section
      className="rounded-2xl border bg-white px-5 py-6 text-center shadow-sm"
      style={{ borderColor: "#E4E0F0" }}
    >
      <p
        className="text-xs font-semibold uppercase tracking-[0.18em]"
        style={{ color: CY_BRAND.brandDeep }}
      >
        Ready for pickup
      </p>
      <h2
        className="mt-2 text-xl font-semibold"
        style={{ fontFamily: "\"Syne\", sans-serif", color: CY_BRAND.ink }}
      >
        Show this at the counter
      </h2>
      <p className="mt-1 text-sm" style={{ color: CY_BRAND.muted }}>
        Batch{" "}
        <span className="font-mono font-semibold" style={{ color: CY_BRAND.brandDeep }}>
          {order.monthlyBatchCode}
        </span>
      </p>

      <div className="mt-5">
        <TrackingQrCode trackingUrl={order.trackingUrl} orderCode={order.code} />
      </div>

      {order.customerConfirmAt !== null ? (
        <p className="mt-3 text-xs" style={{ color: CY_BRAND.muted }}>
          Contents confirmed on your side. Waiting for store handoff.
        </p>
      ) : null}

      {softConfirmMessage !== null ? (
        <p className="mt-3 text-sm" style={{ color: CY_BRAND.brandDeep }}>
          {softConfirmMessage}
        </p>
      ) : null}

      <button
        type="button"
        onClick={onShowSoftConfirm}
        className="mt-5 inline-flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-medium"
        style={{
          color: CY_BRAND.brandDeep,
          backgroundColor: "rgba(125,120,163,0.12)",
        }}
      >
        Confirm contents with photo
      </button>
    </section>
  );
}

type EarlyOrderStatus = Exclude<OrderStatus, "ready" | "collected">;

/**
 * Narrows status to early (pre-ready) statuses for StatusHint.
 */
function isEarlyOrderStatus(status: OrderStatus): status is EarlyOrderStatus {
  return status === "confirmed" || status === "packing" || status === "packed";
}

interface StatusHintProps {
  status: EarlyOrderStatus;
}

/**
 * Short copy for non-ready, non-collected statuses.
 */
function StatusHint(props: StatusHintProps): React.ReactElement {
  const { status } = props;
  const copyByStatus: Record<EarlyOrderStatus, string> = {
    confirmed: "Order confirmed. CY will start packing soon.",
    packing: "CY is preparing your bag. The QR appears when it is Ready for pickup.",
    packed: "Packed and waiting for drop at the store. QR unlocks at Ready for pickup.",
  };

  return (
    <p
      className="rounded-xl px-4 py-3 text-center text-sm"
      style={{ backgroundColor: "rgba(125,120,163,0.1)", color: CY_BRAND.brandDeep }}
    >
      {copyByStatus[status]}
    </p>
  );
}
