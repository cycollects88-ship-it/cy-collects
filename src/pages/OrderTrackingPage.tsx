/**
 * Public customer tracking at /o/:code, no login required (AGENT-05).
 * Shows brand, order code, monthly batch id, status labels, pickup store,
 * packing photo, Ready QR, soft packing-photo confirm + show QR again,
 * soft signup card A, and branded thank-you after collected.
 *
 * Status stays ready until store Confirm, then collected. No awaiting_confirm.
 *
 * AGENT-UX-04 adds the alive layer: stepper fills, Ready moment (purple wash,
 * QR unfold, one breathing ring), refresh feedback, packing photo framing, and
 * the collected thank-you sequence. Polling, RPCs and status logic are unchanged.
 */

import React, { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Link, useParams } from "react-router-dom";
import {
  ArrivalWash,
  BreathingRing,
  ButtonMorph,
  EASE_OUT,
  Skeleton,
  TRANSITION_INSTANT,
  useMotionPreference,
  type ButtonMorphState,
} from "../components/motion";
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
import { BrandLogo } from "../components/BrandLogo";
import { CY_BRAND } from "../tracking/brand";
import { PackingPhoto } from "../tracking/PackingPhoto";
import { SoftSignupCard } from "../tracking/SoftSignupCard";
import { StatusStepper } from "../tracking/StatusStepper";
import { ThankYouShell } from "../tracking/ThankYouShell";
import { TrackingQrCode } from "../tracking/TrackingQrCode";
import { useAfterMount } from "../tracking/useAfterMount";
import { READY_WASH_DURATION_MS, useReadyWash } from "../tracking/useReadyWash";
import { useUpdatedLabel } from "../tracking/updatedLabel";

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
 * Public /o/{code} tracking page. Poll updates status without remount chaos.
 */
export default function OrderTrackingPage(): React.ReactElement {
  const params = useParams<{ code: string }>();
  const routeCode = normalizeRouteCode(params.code);
  const { reduced } = useMotionPreference();
  const afterMount = useAfterMount();

  const [loadState, setLoadState] = useState<LoadState>({ kind: "loading" });
  const [readyViewMode, setReadyViewMode] = useState<ReadyViewMode>("qr");
  const [softConfirmState, setSoftConfirmState] = useState<ButtonMorphState>("idle");
  const [softConfirmMessage, setSoftConfirmMessage] = useState<string | null>(null);
  const [showSoftSignup, setShowSoftSignup] = useState(() => !readSoftSignupDismissed());
  const [refreshState, setRefreshState] = useState<ButtonMorphState>("idle");
  const [lastUpdatedAt, setLastUpdatedAt] = useState<number | null>(null);
  /** Counts manual refreshes so the "Updated" text re-fades even if its words match. */
  const [manualRefreshCount, setManualRefreshCount] = useState(0);

  const updatedLabel = useUpdatedLabel(lastUpdatedAt);

  /**
   * Fetches tracking payload; preserves prior order on soft poll failures.
   * Resolves true when the order loaded, false otherwise.
   */
  const refreshOrder = useCallback(
    async (options: { silent: boolean }): Promise<boolean> => {
      if (routeCode === null) {
        setLoadState({ kind: "missing" });
        return false;
      }

      try {
        const order = await fetchPublicTrackingOrder(supabase, routeCode);
        if (order === null) {
          setLoadState({ kind: "missing" });
          return false;
        }
        setLastUpdatedAt(Date.now());
        setLoadState({ kind: "ready", order });
        return true;
      } catch (err: unknown) {
        console.error("Tracking load failed:", err);
        const message = TRACKING_LOAD_ERROR.title;
        if (!options.silent) {
          setLoadState({ kind: "error", message });
          return false;
        }
        setLoadState((prev) => {
          if (prev.kind === "ready") {
            return prev;
          }
          return { kind: "error", message };
        });
        return false;
      }
    },
    [routeCode]
  );

  useEffect(() => {
    setLoadState({ kind: "loading" });
    setReadyViewMode("qr");
    setSoftConfirmMessage(null);
    setSoftConfirmState("idle");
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

  /** Manual refresh: busy, then a check and "Updated" before settling back. */
  const handleRefreshClick = async (): Promise<void> => {
    setRefreshState("busy");
    const ok = await refreshOrder({ silent: false });
    if (ok) {
      setManualRefreshCount((previous) => previous + 1);
      setRefreshState("success");
    } else {
      setRefreshState("idle");
    }
  };

  const handleSoftConfirm = async (): Promise<void> => {
    if (loadState.kind !== "ready") {
      return;
    }
    setSoftConfirmState("busy");
    setSoftConfirmMessage(null);
    try {
      const result = await recordCustomerPackingPhotoConfirm(
        supabase,
        loadState.order.code
      );
      if (result.ok) {
        setSoftConfirmMessage("Contents confirmed, thanks. Show your QR at the counter when ready.");
        setLoadState({
          kind: "ready",
          order: {
            ...loadState.order,
            customerConfirmAt: result.customerConfirmAt,
          },
        });
        // The check beat plays first; onSettled then returns to the QR view.
        setSoftConfirmState("success");
      } else if (result.error === "not_ready") {
        setSoftConfirmMessage("This order is no longer waiting for pickup. Refreshing now.");
        setSoftConfirmState("idle");
        void refreshOrder({ silent: false });
      } else {
        setSoftConfirmMessage("Could not save confirmation. You can still show the QR.");
        setSoftConfirmState("idle");
      }
    } catch (err: unknown) {
      console.error("Packing photo confirm failed:", err);
      setSoftConfirmMessage("Could not save confirmation. You can still show the QR.");
      setSoftConfirmState("idle");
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
        <div className="mx-auto flex max-w-lg items-center justify-between gap-3 px-4 py-3">
          <div className="min-w-0">
            <BrandLogo size="sm" surface="light" />
            <p className="mt-1 text-xs" style={{ color: CY_BRAND.muted }}>
              Order tracking
            </p>
            {/* Reserved line: the "Updated" text changes after every refresh. */}
            <p
              className="h-4 text-xs"
              style={{ color: CY_BRAND.brandDeep }}
              role="status"
              aria-live="polite"
            >
              {updatedLabel !== null ? (
                <motion.span
                  key={[updatedLabel, String(manualRefreshCount)].join(":")}
                  className="inline-block"
                  initial={afterMount && !reduced ? { opacity: 0 } : false}
                  animate={{ opacity: 1 }}
                  transition={reduced ? TRANSITION_INSTANT : { duration: 0.25, ease: EASE_OUT }}
                >
                  {updatedLabel}
                </motion.span>
              ) : null}
            </p>
          </div>
          <ButtonMorph
            state={refreshState}
            idleLabel="Refresh"
            busyLabel="Refreshing"
            successLabel="Updated"
            onClick={() => {
              void handleRefreshClick();
            }}
            onSettled={() => {
              setRefreshState("idle");
            }}
            className="shrink-0 rounded-lg bg-cy-brand/10 px-4 text-sm font-medium text-cy-deep"
          />
        </div>
      </header>

      <main className="mx-auto max-w-lg px-4 py-6 sm:py-8">
        {loadState.kind === "loading" ? <TrackingSkeleton /> : null}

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
            softConfirmState={softConfirmState}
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
            onSoftConfirmSettled={() => {
              setSoftConfirmState("idle");
              setReadyViewMode("qr");
            }}
          />
        ) : null}
      </main>
    </div>
  );
}

/**
 * Loading placeholder shaped like the status card (no lone spinner).
 */
function TrackingSkeleton(): React.ReactElement {
  return (
    <div className="space-y-5" aria-busy="true">
      <span className="sr-only">Loading your order</span>
      <section
        className="rounded-2xl border bg-white px-5 py-6 shadow-sm"
        style={{ borderColor: "#E4E0F0" }}
      >
        <Skeleton className="h-3 w-24" />
        <Skeleton className="mt-3 h-8 w-40" />
        <Skeleton className="mt-3 h-3 w-44" />
        <Skeleton className="mt-2 h-3 w-56 max-w-full" />
        <Skeleton className="mt-4 h-7 w-36 rounded-full" />
        <div className="mt-5 grid grid-cols-5">
          {[0, 1, 2, 3, 4].map((index) => (
            <div key={index} className="flex flex-col items-center">
              <Skeleton className="h-6 w-6 rounded-full" />
              <Skeleton className="mt-2 h-2.5 w-10 max-w-full" />
            </div>
          ))}
        </div>
        <div className="mt-2 h-4" />
      </section>
      <Skeleton className="h-12 w-full rounded-xl" />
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
        className="cy-press mt-6 inline-flex min-h-touch items-center text-sm font-medium"
        style={{ color: CY_BRAND.brand }}
      >
        Back to CY Collects
      </Link>
    </div>
  );
}

interface StatusChipProps {
  status: OrderStatus;
  label: string;
}

/**
 * Current-status chip. It pops once when a later poll changes the status, never
 * on first paint. Ready is filled in brand purple; other states are soft.
 */
function StatusChip(props: StatusChipProps): React.ReactElement {
  const { status, label } = props;
  const { reduced } = useMotionPreference();
  const afterMount = useAfterMount();
  const isReady = status === "ready";

  return (
    <motion.span
      // New key per status so the chip remounts and pops only when it changes.
      key={status}
      className="inline-flex items-center rounded-full px-3 py-1 text-sm font-medium"
      style={{
        backgroundColor: isReady ? CY_BRAND.brand : "rgba(125,120,163,0.14)",
        color: isReady ? "#FFFFFF" : CY_BRAND.brandDeep,
      }}
      initial={afterMount && !reduced ? { scale: 0.85, opacity: 0 } : false}
      animate={{ scale: 1, opacity: 1 }}
      transition={
        reduced
          ? TRANSITION_INSTANT
          : { type: "spring", stiffness: 380, damping: 18, delay: 0.4 }
      }
    >
      {label}
    </motion.span>
  );
}

interface TrackingContentProps {
  order: PublicTrackingOrder;
  readyViewMode: ReadyViewMode;
  softConfirmState: ButtonMorphState;
  softConfirmMessage: string | null;
  showSoftSignup: boolean;
  onDismissSoftSignup: () => void;
  onShowSoftConfirm: () => void;
  onShowQrAgain: () => void;
  onSoftConfirm: () => void;
  onSoftConfirmSettled: () => void;
}

/**
 * Renders the loaded tracking order body (status / QR / thank-you / soft signup).
 */
function TrackingContent(props: TrackingContentProps): React.ReactElement {
  const {
    order,
    readyViewMode,
    softConfirmState,
    softConfirmMessage,
    showSoftSignup,
    onDismissSoftSignup,
    onShowSoftConfirm,
    onShowQrAgain,
    onSoftConfirm,
    onSoftConfirmSettled,
  } = props;

  const statusLabel = ORDER_STATUS_CUSTOMER_LABELS[order.status];
  const pickup = formatPickupLocation(
    order.storeName,
    order.storeLocation,
    order.storeCountry
  );
  const isCollected = order.status === "collected";
  const isReady = order.status === "ready";
  const washActive = useReadyWash(isReady);
  // The signup invite waits for the thank-you peak to finish (or be skipped).
  const [peakDone, setPeakDone] = useState(false);
  const signupVisible = showSoftSignup && (!isCollected || peakDone);

  return (
    <div className="space-y-5">
      {isCollected ? (
        <ThankYouShell
          orderCode={order.code}
          monthlyBatchCode={order.monthlyBatchCode}
          onPeakComplete={() => {
            setPeakDone(true);
          }}
        />
      ) : (
        <section
          className="relative rounded-2xl border bg-white px-5 py-6 shadow-sm"
          style={{ borderColor: "#E4E0F0" }}
        >
          <BrandLogo size="xs" surface="light" />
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
          <div className="mt-4 flex items-center gap-2">
            <span className="text-sm font-medium" style={{ color: CY_BRAND.brandDeep }}>
              Status:
            </span>
            <StatusChip status={order.status} label={statusLabel} />
          </div>
          <StatusStepper status={order.status} className="-mx-2 mt-5 sm:mx-0" />
          {/* Soft purple wash over the card, once, when the order is Ready. */}
          <ArrivalWash active={washActive} pulse={1} durationMs={READY_WASH_DURATION_MS} />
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
              Order photo
            </h2>
            <p className="text-xs" style={{ color: CY_BRAND.muted }}>
              What&apos;s in your order. Tap to enlarge if you want to double-check.
            </p>
          </div>
          <PackingPhoto
            src={order.packingPhotoRef}
            alt={["Order photo for order ", order.code].join("")}
          />
        </section>
      ) : null}

      {!isCollected && order.packingPhotoRef === null ? (
        <p
          className="rounded-xl border border-dashed px-4 py-3 text-center text-sm"
          style={{ borderColor: "#D8D4E8", color: CY_BRAND.muted }}
        >
          Order photo will appear here once CY adds it.
        </p>
      ) : null}

      {isReady ? (
        <ReadyPickupPanel
          order={order}
          viewMode={readyViewMode}
          softConfirmState={softConfirmState}
          softConfirmMessage={softConfirmMessage}
          onShowSoftConfirm={onShowSoftConfirm}
          onShowQrAgain={onShowQrAgain}
          onSoftConfirm={onSoftConfirm}
          onSoftConfirmSettled={onSoftConfirmSettled}
        />
      ) : null}

      {!isCollected && !isReady && isEarlyOrderStatus(order.status) ? (
        <StatusHint status={order.status} />
      ) : null}

      {signupVisible ? (
        <SoftSignupCard onDismiss={onDismissSoftSignup} orderCode={order.code} />
      ) : null}
    </div>
  );
}

interface ReadyPickupPanelProps {
  order: PublicTrackingOrder;
  viewMode: ReadyViewMode;
  softConfirmState: ButtonMorphState;
  softConfirmMessage: string | null;
  onShowSoftConfirm: () => void;
  onShowQrAgain: () => void;
  onSoftConfirm: () => void;
  onSoftConfirmSettled: () => void;
}

/**
 * Ready-for-pickup panel: large QR + soft packing-photo confirm with show-QR-again.
 * Status remains ready until store Confirm (AGENT-06). No awaiting_confirm.
 *
 * The card is one persistent element, so the unfold plays once when Ready
 * arrives and not again when switching between the QR and the confirm views.
 * The breathing ring is the only loop on the page; it starts after the
 * unfold has settled and is retired once the customer opens the confirm view.
 */
function ReadyPickupPanel(props: ReadyPickupPanelProps): React.ReactElement {
  const {
    order,
    viewMode,
    softConfirmState,
    softConfirmMessage,
    onShowSoftConfirm,
    onShowQrAgain,
    onSoftConfirm,
    onSoftConfirmSettled,
  } = props;
  const { reduced } = useMotionPreference();
  const [ringRetired, setRingRetired] = useState(false);
  const softConfirmBusy = softConfirmState !== "idle";

  // The QR frame, with the live cue unless it has been retired.
  const qr = (
    <TrackingQrCode trackingUrl={order.trackingUrl} orderCode={order.code} />
  );

  return (
    <motion.section
      className="rounded-2xl border bg-white px-5 py-6 shadow-sm"
      style={{ borderColor: "#E4E0F0", transformOrigin: "50% 100%" }}
      // Unfolds upward once, after the connector and wash have started.
      initial={reduced ? false : { opacity: 0, y: 24, scaleY: 0.9 }}
      animate={{ opacity: 1, y: 0, scaleY: 1 }}
      transition={reduced ? TRANSITION_INSTANT : { duration: 0.5, ease: EASE_OUT, delay: 0.3 }}
    >
      {viewMode === "soft_confirm" ? (
        <div>
          <h2
            className="text-lg font-semibold"
            style={{ fontFamily: "\"Syne\", sans-serif", color: CY_BRAND.ink }}
          >
            Confirm your order contents
          </h2>
          <p className="mt-1 text-sm" style={{ color: CY_BRAND.muted }}>
            Optional before pickup. The store will still scan your QR when you collect.
          </p>

          {order.packingPhotoRef !== null ? (
            <PackingPhoto
              src={order.packingPhotoRef}
              alt={["Order photo for ", order.code].join("")}
              className="mt-4 rounded-xl"
            />
          ) : (
            <p className="mt-4 text-sm" style={{ color: CY_BRAND.muted }}>
              No order photo yet. You can still show the QR at the counter.
            </p>
          )}

          {softConfirmMessage !== null ? (
            <p className="mt-3 text-sm" style={{ color: CY_BRAND.brandDeep }} role="status">
              {softConfirmMessage}
            </p>
          ) : null}

          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            <ButtonMorph
              state={softConfirmState}
              idleLabel="Yes, these are my cards"
              busyLabel="Saving"
              successLabel="Confirmed"
              disabled={order.packingPhotoRef === null}
              onClick={onSoftConfirm}
              onSettled={onSoftConfirmSettled}
              className="w-full rounded-lg bg-cy-brand px-4 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50 sm:flex-1"
            />
            <button
              type="button"
              onClick={onShowQrAgain}
              disabled={softConfirmBusy}
              className="cy-press inline-flex min-h-touch flex-1 items-center justify-center rounded-lg px-4 text-sm font-medium disabled:opacity-60"
              style={{
                color: CY_BRAND.brandDeep,
                backgroundColor: "rgba(125,120,163,0.12)",
              }}
            >
              Show QR again
            </button>
          </div>
        </div>
      ) : (
        <div className="text-center">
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
            Show this at pickup
          </h2>
          <p className="mt-1 text-sm" style={{ color: CY_BRAND.muted }}>
            Batch{" "}
            <span className="font-mono font-semibold" style={{ color: CY_BRAND.brandDeep }}>
              {order.monthlyBatchCode}
            </span>
          </p>

          <div className="mt-5">
            {ringRetired ? (
              <div className="inline-block max-w-full rounded-xl">{qr}</div>
            ) : (
              <BreathingRing
                // About 3s per breath; the ring waits out the unfold, then breathes up to 10 times.
                cycleMs={3000}
                className="max-w-full rounded-xl [&>.cy-breathe]:[animation-delay:1400ms]"
              >
                {qr}
              </BreathingRing>
            )}
          </div>

          {order.customerConfirmAt !== null ? (
            <p className="mt-3 text-xs" style={{ color: CY_BRAND.muted }}>
              Thanks for confirming. Show your QR when you pick up.
            </p>
          ) : null}

          {softConfirmMessage !== null ? (
            <p className="mt-3 text-sm" style={{ color: CY_BRAND.brandDeep }} role="status">
              {softConfirmMessage}
            </p>
          ) : null}

          <button
            type="button"
            onClick={() => {
              setRingRetired(true);
              onShowSoftConfirm();
            }}
            className="cy-press mt-5 inline-flex min-h-touch items-center justify-center rounded-lg px-4 text-sm font-medium"
            style={{
              color: CY_BRAND.brandDeep,
              backgroundColor: "rgba(125,120,163,0.12)",
            }}
          >
            Confirm contents with photo
          </button>
        </div>
      )}
    </motion.section>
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
