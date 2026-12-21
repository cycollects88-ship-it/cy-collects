import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { supabase } from "../../utils/supabase-client";
import {
  ORDER_STATUS_CUSTOMER_LABELS,
  buildOrderWhatsAppWebUrl,
  buildTrackingUrl,
  copyTextToClipboard,
  formatPhoneForDisplay,
  isOrderStatus,
  type OrderStatus,
} from "../../ops";
import type { Tables } from "../../database.types";
import {
  ArrivalWash,
  ButtonMorph,
  EASE_OUT,
  MOTION_DURATION_MS,
  Skeleton,
  SkeletonText,
  StickyActionBar,
  useMotionPreference,
  type ButtonMorphState,
} from "../../components/motion";
import { useMediaQuery } from "../components/adminHooks";
import {
  ADMIN_DESKTOP_BACK_LINK_CLASS,
  useAdminChromeBack,
} from "../components/AdminChromeContext";
import { CopyLinkButton, type CopyLinkState } from "../components/ops/CopyLinkButton";
import { OrderDetailOpsActions } from "../components/orderDetail/OrderDetailOpsActions";
import PackingPhotoPanel from "../components/orderDetail/PackingPhotoPanel";
import PhotoAttachButton from "../components/orderDetail/PhotoAttachButton";
import { usePackingPhotoUpload } from "../components/orderDetail/usePackingPhotoUpload";

type OrderDetailRow = Tables<"ops_orders"> & {
  stores: Pick<Tables<"stores">, "id" | "name" | "store_code" | "country"> | null;
  monthly_batches: Pick<
    Tables<"monthly_batches">,
    "id" | "monthly_batch_code" | "year_month"
  > | null;
};

type StatusEventRow = Tables<"status_events">;

interface LocationState {
  justCreated?: boolean;
}

/** "failed": the query broke (Retry helps). "missing": no such order. */
type LoadProblem = "failed" | "missing";

/** The beat between tapping WhatsApp and the app opening. */
const WHATSAPP_PENDING_MS = 300;

const LOAD_FAILED_MESSAGE = "Couldn't load this order - try again.";

const STATUS_ACTOR_LABELS: Record<string, string> = {
  seller: "CY",
  batch: "Store",
  customer: "Customer",
  system: "System",
};

/**
 * Human label for a status event actor (hides raw enum strings).
 */
function formatStatusActorLabel(actorType: string): string {
  return STATUS_ACTOR_LABELS[actorType] ?? actorType;
}

/**
 * Rewrites known internal status notes into seller-facing copy.
 */
function formatStatusEventNote(note: string): string {
  if (note === "Order created (manual)") {
    return "Order created";
  }
  if (note === "bulk drop with unpackeds confirmed") {
    return "Marked ready during Prepare drop";
  }
  if (note === "Store Confirm handoff") {
    return "Collected at store";
  }
  return note;
}

const COPIED_RESET_MS = 1500;

const SECTION_CLASS =
  "rounded-xl border border-gray-200 bg-white shadow-sm";

const TRACKING_COPY_BUTTON_CLASS =
  "shrink-0 rounded-lg border border-cy-brand bg-white px-3 text-sm font-semibold text-cy-deep hover:bg-cy-soft/20";

interface EventRowProps {
  event: StatusEventRow;
  /** True for a row that just arrived after a refetch. */
  fresh: boolean;
  statusLabel: (status: string) => string;
}

/**
 * One status history entry. A fresh row slides in at the top and gets the
 * arrival wash; rows that were already there appear plainly.
 */
const EventRow: React.FC<EventRowProps> = ({ event, fresh, statusLabel }) => {
  const { reduced } = useMotionPreference();
  const [washOn, setWashOn] = useState<boolean>(fresh);

  useEffect(() => {
    if (!fresh) {
      return undefined;
    }
    const timer = window.setTimeout(() => {
      setWashOn(false);
    }, MOTION_DURATION_MS.arrival);
    return () => window.clearTimeout(timer);
  }, [fresh]);

  return (
    <motion.li
      initial={fresh && !reduced ? { opacity: 0, y: -8 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: EASE_OUT }}
      className="relative border-l-2 border-[#A29CBB] py-1 pl-3 text-sm text-gray-800"
    >
      <span className="font-medium">
        {event.from_status !== null ? statusLabel(event.from_status) : "Start"}
        {" → "}
        {statusLabel(event.to_status)}
      </span>
      <span className="text-gray-500">
        {" · "}
        {formatStatusActorLabel(event.actor_type)}
        {event.note !== null && event.note.length > 0
          ? [" · ", formatStatusEventNote(event.note)].join("")
          : ""}
      </span>
      <div className="text-xs text-gray-500">
        {new Date(event.at).toLocaleString()}
      </div>
      <ArrivalWash active={washOn} pulse={1} />
    </motion.li>
  );
};

/**
 * Seller order detail: scannable hero (code, status, batch), status-weighted
 * batch actions, customer + copyable tracking, wide packing proof, and history.
 * Phones keep photo + WhatsApp in the sticky thumb bar.
 */
const OrderDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const { reduced } = useMotionPreference();
  const isPhone = useMediaQuery("(max-width: 767px)");
  useAdminChromeBack({ backTo: "/admin/orders", backLabel: "Orders" });
  const locationState =
    location.state && typeof location.state === "object"
      ? (location.state as LocationState)
      : {};

  const [order, setOrder] = useState<OrderDetailRow | null>(null);
  const [events, setEvents] = useState<StatusEventRow[]>([]);
  const [freshEventIds, setFreshEventIds] = useState<ReadonlySet<string>>(
    () => new Set<string>()
  );
  const [loading, setLoading] = useState<boolean>(true);
  const [loadProblem, setLoadProblem] = useState<LoadProblem | null>(null);
  const [whatsAppState, setWhatsAppState] = useState<ButtonMorphState>("idle");
  const [trackingCopyState, setTrackingCopyState] =
    useState<CopyLinkState>("idle");
  const trackingCopyTimerRef = useRef<number | null>(null);
  const [infoMessage] = useState<string | null>(
    locationState.justCreated === true
      ? "Order created. It is in the packing queue."
      : null
  );
  /** Ids of events already shown, to spot ones that arrive after a refetch. */
  const seenEventIdsRef = useRef<Set<string> | null>(null);
  const whatsAppTimerRef = useRef<number | null>(null);

  /**
   * Loads the order and its history. `silent` refetches (after a photo save)
   * keep the page on screen and never wipe it if the refetch fails.
   */
  const loadOrder = useCallback(
    async (silent: boolean) => {
      if (!id || id.trim().length === 0) {
        setLoadProblem("missing");
        setLoading(false);
        return;
      }

      if (!silent) {
        setLoading(true);
        setLoadProblem(null);
      }

      const { data, error } = await supabase
        .from("ops_orders")
        .select(
          "*, stores ( id, name, store_code, country ), monthly_batches ( id, monthly_batch_code, year_month )"
        )
        .eq("id", id)
        .maybeSingle();

      if (error) {
        console.error("Order detail load failed:", error);
        if (!silent) {
          setLoadProblem("failed");
          setOrder(null);
          setLoading(false);
        }
        return;
      }
      if (!data) {
        if (!silent) {
          setLoadProblem("missing");
          setOrder(null);
          setLoading(false);
        }
        return;
      }

      const detail = data as OrderDetailRow;
      setOrder(detail);

      const { data: eventRows, error: eventError } = await supabase
        .from("status_events")
        .select("*")
        .eq("order_id", id)
        .order("at", { ascending: true });

      if (eventError) {
        console.error("Order history load failed:", eventError);
        if (!silent) {
          setEvents([]);
        }
      } else {
        const rows = eventRows ?? [];
        const seen = seenEventIdsRef.current;
        // After the first load, any id we have not shown yet just arrived.
        if (seen !== null) {
          setFreshEventIds(
            new Set(rows.filter((row) => !seen.has(row.id)).map((row) => row.id))
          );
        }
        seenEventIdsRef.current = new Set(rows.map((row) => row.id));
        setEvents(rows);
      }

      setLoading(false);
    },
    [id]
  );

  useEffect(() => {
    void loadOrder(false);
  }, [loadOrder]);

  // Photo flow: preview, ring, retry. Saving refetches quietly.
  const photo = usePackingPhotoUpload({
    orderId: order !== null ? order.id : "",
    orderCode: order !== null ? order.code : "",
    onSaved: () => {
      void loadOrder(true);
    },
  });

  // A pending WhatsApp open must not fire after the page is gone.
  useEffect(() => {
    return () => {
      if (whatsAppTimerRef.current !== null) {
        window.clearTimeout(whatsAppTimerRef.current);
        whatsAppTimerRef.current = null;
      }
      if (trackingCopyTimerRef.current !== null) {
        window.clearTimeout(trackingCopyTimerRef.current);
        trackingCopyTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (trackingCopyState !== "copied") {
      return undefined;
    }
    const timer = window.setTimeout(() => {
      setTrackingCopyState("idle");
    }, COPIED_RESET_MS);
    return () => window.clearTimeout(timer);
  }, [trackingCopyState]);

  const statusLabel = (status: string): string => {
    if (isOrderStatus(status)) {
      const key: OrderStatus = status;
      return ORDER_STATUS_CUSTOMER_LABELS[key];
    }
    return status;
  };

  /** Shows "Opening WhatsApp" for a beat, then opens the same message as before. */
  const openWhatsApp = () => {
    if (!order || whatsAppTimerRef.current !== null) {
      return;
    }
    const url = buildOrderWhatsAppWebUrl(order.customer_phone, order.code);
    setWhatsAppState("busy");
    whatsAppTimerRef.current = window.setTimeout(() => {
      whatsAppTimerRef.current = null;
      window.open(url, "_blank", "noopener,noreferrer");
      setWhatsAppState("success");
    }, WHATSAPP_PENDING_MS);
  };

  if (loading) {
    return (
      <div aria-busy="true" className="max-w-3xl space-y-4">
        <Skeleton className="h-5 w-32" />
        <div
          aria-hidden="true"
          className="-mx-3 space-y-3 border-b border-gray-100 px-3 py-4 sm:-mx-4 sm:px-4"
        >
          <Skeleton className="h-7 w-40" />
          <Skeleton className="h-4 w-56" />
          <Skeleton className="h-12 w-full rounded-lg" />
          <div className="grid grid-cols-2 gap-2">
            <Skeleton className="h-12 rounded-lg" />
            <Skeleton className="h-12 rounded-lg" />
          </div>
        </div>
        {[0, 1].map((index) => (
          <div
            key={index}
            aria-hidden="true"
            className="space-y-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
          >
            <Skeleton className="h-4 w-24" />
            <SkeletonText lines={index === 0 ? 4 : 2} />
            {index === 1 ? <Skeleton className="h-44 w-full rounded-xl" /> : null}
          </div>
        ))}
      </div>
    );
  }

  if (!order) {
    return (
      <div className="space-y-4">
        <Link to="/admin/orders" className={ADMIN_DESKTOP_BACK_LINK_CLASS}>
          ← Back to orders
        </Link>
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between"
        >
          <span>
            {loadProblem === "failed" ? LOAD_FAILED_MESSAGE : "Order not found."}
          </span>
          {loadProblem === "failed" ? (
            <button
              type="button"
              onClick={() => {
                void loadOrder(false);
              }}
              className="cy-press inline-flex min-h-touch items-center justify-center rounded-lg border border-red-300 bg-white px-4 text-sm font-medium text-red-800 hover:bg-red-100"
            >
              Retry
            </button>
          ) : null}
        </div>
      </div>
    );
  }

  const trackingUrl = buildTrackingUrl(order.code);
  const photoUploading = photo.state === "uploading";
  const hasPhoto =
    photo.file !== null ||
    (order.packing_photo_ref !== null && order.packing_photo_ref.length > 0);
  const photoLabel = photoUploading
    ? "Uploading photo"
    : hasPhoto
      ? "Replace photo"
      : "Add photo";

  const photoButton = (
    <PhotoAttachButton
      label={photoLabel}
      disabled={photoUploading}
      onFile={photo.attach}
      className="flex-1 rounded-lg bg-[#7D78A3] text-white hover:bg-[#5f5a86] md:flex-none"
    />
  );

  const whatsAppButton = (
    <ButtonMorph
      state={whatsAppState}
      idleLabel="WhatsApp Web"
      busyLabel="Opening WhatsApp"
      successLabel="Opened"
      onClick={openWhatsApp}
      onSettled={() => setWhatsAppState("idle")}
      className="flex-1 rounded-lg bg-[#25D366] px-4 text-base font-medium text-white hover:bg-[#1ebe57] md:flex-none md:text-sm"
    />
  );

  const batch = order.monthly_batches;
  const orderStatus: OrderStatus = isOrderStatus(order.status)
    ? order.status
    : "confirmed";
  const storeLabel = order.stores
    ? [order.stores.name, " (", order.stores.store_code, ")"].join("")
    : "-";
  const trackingPathLabel = ["/o/", order.code].join("");
  const hasNotes =
    order.notes !== null && order.notes.trim().length > 0;

  const copyTrackingUrl = () => {
    if (trackingCopyState !== "idle") {
      return;
    }
    setTrackingCopyState("busy");
    void (async () => {
      const ok = await copyTextToClipboard(trackingUrl);
      setTrackingCopyState(ok ? "copied" : "idle");
    })();
  };

  // Newest first, so a status that just arrived is at the top.
  const eventsNewestFirst = [...events].reverse();

  return (
    <div
      className={[
        "max-w-3xl space-y-4",
        isPhone ? "pb-28" : "",
      ].join(" ")}
    >
      <Link to="/admin/orders" className={ADMIN_DESKTOP_BACK_LINK_CLASS}>
        ← Back to orders
      </Link>

      <header
        className={[
          "-mx-3 border-b border-cy-brand/15 bg-white/95 px-3 py-4 backdrop-blur sm:-mx-4 sm:px-4 lg:mx-0 lg:rounded-xl lg:border lg:border-gray-200 lg:shadow-sm",
        ].join(" ")}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate font-mono text-xl font-bold leading-tight text-cy-brand sm:text-2xl">
                {order.code}
              </h1>
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={order.status}
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: reduced ? 0 : 0.15 }}
                  className="inline-flex shrink-0 items-center rounded-full bg-cy-brand/10 px-2.5 py-0.5 text-xs font-semibold text-cy-deep"
                >
                  {statusLabel(order.status)}
                </motion.span>
              </AnimatePresence>
            </div>
            <p className="mt-1 truncate text-sm text-gray-600">
              Batch{" "}
              <span className="font-mono font-medium text-gray-800">
                {batch?.monthly_batch_code ?? "-"}
              </span>
              {order.stores !== null ? (
                <>
                  {" · "}
                  <span className="text-gray-700">{order.stores.store_code}</span>
                </>
              ) : null}
            </p>
          </div>
          {isPhone ? null : (
            <div className="flex shrink-0 flex-wrap justify-end gap-2">
              {photoButton}
              {whatsAppButton}
            </div>
          )}
        </div>
        {batch !== null ? (
          <div className="mt-4">
            <OrderDetailOpsActions
              batchId={batch.id}
              orderId={order.id}
              status={orderStatus}
            />
          </div>
        ) : null}
      </header>

      {infoMessage !== null && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          {infoMessage}
        </div>
      )}

      <section className={SECTION_CLASS}>
        <div className="flex items-center justify-between gap-2 border-b border-gray-100 px-4 py-2.5">
          <h2 className="text-sm font-semibold text-gray-900">Customer</h2>
          {isPhone ? null : (
            <span className="text-xs text-gray-500">Tap phone to call</span>
          )}
        </div>
        <div className="space-y-3 px-4 py-3">
          <p className="text-base font-semibold leading-snug text-gray-900">
            {order.customer_name}
          </p>
          <a
            href={["tel:", order.customer_phone].join("")}
            className="cy-press inline-flex min-h-touch items-center text-base font-medium text-cy-brand hover:underline md:min-h-0 md:text-sm"
          >
            {formatPhoneForDisplay(order.customer_phone)}
          </a>
          <p className="text-sm text-gray-600">{storeLabel}</p>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-stretch">
            <a
              href={trackingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="cy-press flex min-h-touch flex-1 items-center rounded-lg border border-gray-200 bg-gray-50 px-3 text-sm font-mono text-cy-deep hover:border-cy-brand/40 hover:bg-white md:min-h-0"
            >
              <span className="truncate">{trackingPathLabel}</span>
              <span className="sr-only"> Opens customer tracking in a new tab</span>
            </a>
            <CopyLinkButton
              state={trackingCopyState}
              onClick={copyTrackingUrl}
              idleLabel="Copy link"
              className={TRACKING_COPY_BUTTON_CLASS}
            />
          </div>
          {hasNotes ? (
            <div className="rounded-lg border border-amber-100 bg-amber-50/80 px-3 py-2">
              <p className="text-xs font-medium uppercase tracking-wide text-amber-900/80">
                Notes
              </p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-amber-950">
                {order.notes}
              </p>
            </div>
          ) : null}
        </div>
      </section>

      <section className={[SECTION_CLASS, "overflow-hidden"].join(" ")}>
        <div className="border-b border-gray-100 px-4 py-2.5">
          <h2 className="text-sm font-semibold text-gray-900">Order photo</h2>
          <p className="mt-0.5 text-xs text-gray-500">
            Proof of what&apos;s in this order, for your records and for the customer to check. Does not mark the bag Packed.
          </p>
        </div>
        <div className="px-4 py-3">
          <PackingPhotoPanel
            layout="wide"
            orderCode={order.code}
            savedPhotoUrl={
              order.packing_photo_ref !== null &&
              order.packing_photo_ref.length > 0
                ? order.packing_photo_ref
                : null
            }
            photo={photo}
          />
        </div>
      </section>

      <section className={[SECTION_CLASS, "px-4 py-3"].join(" ")}>
        <h2 className="text-sm font-semibold text-gray-900">Status updates</h2>
        {eventsNewestFirst.length === 0 ? (
          <p className="mt-2 text-sm text-gray-600">No updates yet.</p>
        ) : (
          <ul className="mt-2 space-y-1">
            {eventsNewestFirst.map((event) => (
              <EventRow
                key={event.id}
                event={event}
                fresh={freshEventIds.has(event.id)}
                statusLabel={statusLabel}
              />
            ))}
          </ul>
        )}
      </section>

      {isPhone ? (
        <StickyActionBar>
          {photoButton}
          {whatsAppButton}
        </StickyActionBar>
      ) : null}
    </div>
  );
};

export default OrderDetailPage;
