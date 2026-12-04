import React, { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { supabase } from "../../utils/supabase-client";
import {
  ORDER_STATUS_CUSTOMER_LABELS,
  buildOrderWhatsAppWebUrl,
  buildTrackingUrl,
  formatPhoneForDisplay,
  isOrderStatus,
  uploadPackingPhoto,
  type OrderStatus,
} from "../../ops";
import type { Tables } from "../../database.types";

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

/**
 * Seller order detail — packing photo, WA Web (text + tracking URL), stub sticker link.
 */
const OrderDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const locationState =
    location.state && typeof location.state === "object"
      ? (location.state as LocationState)
      : {};

  const [order, setOrder] = useState<OrderDetailRow | null>(null);
  const [events, setEvents] = useState<StatusEventRow[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState<boolean>(false);
  const [infoMessage, setInfoMessage] = useState<string | null>(
    locationState.justCreated === true
      ? "Order created. Status is Packing (photo does not mean Packed)."
      : null
  );

  const loadOrder = useCallback(async () => {
    if (!id || id.trim().length === 0) {
      setErrorMessage("Missing order id.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setErrorMessage(null);

    const { data, error } = await supabase
      .from("ops_orders")
      .select(
        "*, stores ( id, name, store_code, country ), monthly_batches ( id, monthly_batch_code, year_month )"
      )
      .eq("id", id)
      .maybeSingle();

    if (error) {
      setErrorMessage(error.message);
      setOrder(null);
      setLoading(false);
      return;
    }
    if (!data) {
      setErrorMessage("Order not found.");
      setOrder(null);
      setLoading(false);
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
      setEvents([]);
    } else {
      setEvents(eventRows ?? []);
    }

    setLoading(false);
  }, [id]);

  useEffect(() => {
    void loadOrder();
  }, [loadOrder]);

  const statusLabel = (status: string): string => {
    if (isOrderStatus(status)) {
      const key: OrderStatus = status;
      return ORDER_STATUS_CUSTOMER_LABELS[key];
    }
    return status;
  };

  const openWhatsApp = () => {
    if (!order) {
      return;
    }
    const url = buildOrderWhatsAppWebUrl(order.customer_phone, order.code);
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const onAttachPhoto = async (file: File | null) => {
    if (!order || file === null) {
      return;
    }
    setUploadingPhoto(true);
    setErrorMessage(null);
    try {
      const url = await uploadPackingPhoto(supabase, file, order.code);
      if (url === null) {
        setErrorMessage("Failed to upload packing photo.");
        setUploadingPhoto(false);
        return;
      }
      const { error } = await supabase
        .from("ops_orders")
        .update({
          packing_photo_ref: url,
          updated_at: new Date().toISOString(),
        })
        .eq("id", order.id);
      if (error) {
        setErrorMessage(error.message);
        setUploadingPhoto(false);
        return;
      }
      setInfoMessage(
        "Packing photo saved. Status unchanged (photo ≠ Packed)."
      );
      await loadOrder();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Photo upload failed."
      );
    }
    setUploadingPhoto(false);
  };

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#7D78A3]" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="space-y-4">
        <Link to="/admin/orders" className="text-sm text-[#7D78A3] hover:underline">
          ← Back to orders
        </Link>
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {errorMessage ?? "Order not found."}
        </div>
      </div>
    );
  }

  const trackingUrl = buildTrackingUrl(order.code);

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <Link to="/admin/orders" className="text-sm text-[#7D78A3] hover:underline">
          ← Back to orders
        </Link>
        <div className="mt-2 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 font-mono">
              {order.code}
            </h1>
            <p className="text-sm text-gray-600 mt-1">
              Batch{" "}
              <span className="font-mono font-medium text-gray-800">
                {order.monthly_batches?.monthly_batch_code ?? "—"}
              </span>
              {" · "}
              {statusLabel(order.status)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={openWhatsApp}
              className="inline-flex items-center px-4 py-2 rounded-lg text-sm font-medium text-white bg-[#25D366] hover:bg-[#1ebe57]"
            >
              WhatsApp Web
            </button>
            {order.monthly_batches !== null ? (
              <>
                <Link
                  to={[
                    "/admin/batches/",
                    order.monthly_batches.id,
                    "/stickers?orderId=",
                    order.id,
                  ].join("")}
                  className="inline-flex items-center px-4 py-2 rounded-lg text-sm font-medium text-white bg-[#7D78A3] hover:bg-[#5f5a86]"
                >
                  Print sticker
                </Link>
                <Link
                  to={[
                    "/admin/batches/",
                    order.monthly_batches.id,
                    "/packing",
                  ].join("")}
                  className="inline-flex items-center px-4 py-2 rounded-lg text-sm font-medium border border-[#7D78A3] text-[#5f5a86] hover:bg-[#A29CBB]/20"
                >
                  Packing page
                </Link>
                <Link
                  to={[
                    "/admin/batches/",
                    order.monthly_batches.id,
                    "/drop",
                  ].join("")}
                  className="inline-flex items-center px-4 py-2 rounded-lg text-sm font-medium border border-gray-300 text-gray-800 hover:bg-gray-50"
                >
                  Prepare drop / Share
                </Link>
              </>
            ) : null}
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

      <div className="bg-white border border-gray-200 rounded-lg shadow-sm p-6 space-y-4">
        <h2 className="text-lg font-semibold text-gray-900">Customer</h2>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div>
            <dt className="text-gray-500">Name</dt>
            <dd className="font-medium text-gray-900">{order.customer_name}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Phone</dt>
            <dd className="font-medium text-gray-900">
              {formatPhoneForDisplay(order.customer_phone)}
            </dd>
          </div>
          <div>
            <dt className="text-gray-500">Pickup store</dt>
            <dd className="font-medium text-gray-900">
              {order.stores
                ? [
                    order.stores.name,
                    " (",
                    order.stores.store_code,
                    ")",
                  ].join("")
                : "—"}
            </dd>
          </div>
          <div>
            <dt className="text-gray-500">Tracking URL</dt>
            <dd>
              <a
                href={trackingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#7D78A3] hover:underline break-all"
              >
                {trackingUrl}
              </a>
            </dd>
          </div>
        </dl>
        {order.notes !== null && order.notes.trim().length > 0 && (
          <div>
            <p className="text-sm text-gray-500">Notes</p>
            <p className="text-sm text-gray-800 whitespace-pre-wrap">{order.notes}</p>
          </div>
        )}
      </div>

      <div className="bg-white border border-gray-200 rounded-lg shadow-sm p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-gray-900">Packing photo</h2>
          <label className="inline-flex items-center px-3 py-1.5 rounded-lg text-sm font-medium bg-[#7D78A3] text-white hover:bg-[#5f5a86] cursor-pointer">
            {uploadingPhoto ? "Uploading…" : "Attach / replace"}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              disabled={uploadingPhoto}
              onChange={(event) => {
                const file =
                  event.target.files && event.target.files[0]
                    ? event.target.files[0]
                    : null;
                void onAttachPhoto(file);
              }}
            />
          </label>
        </div>
        <p className="text-xs text-gray-500">
          Sales/confirmation photo of cards ordered. Does not set status Packed.
        </p>
        {order.packing_photo_ref ? (
          <img
            src={order.packing_photo_ref}
            alt={`Packing photo for ${order.code}`}
            className="max-h-80 rounded-lg border border-gray-200 object-contain"
          />
        ) : (
          <p className="text-sm text-gray-600">No packing photo attached yet.</p>
        )}
      </div>

      <div className="bg-white border border-gray-200 rounded-lg shadow-sm p-6 space-y-3">
        <h2 className="text-lg font-semibold text-gray-900">Status history</h2>
        {events.length === 0 ? (
          <p className="text-sm text-gray-600">No status events.</p>
        ) : (
          <ul className="space-y-2">
            {events.map((event) => (
              <li
                key={event.id}
                className="text-sm text-gray-800 border-l-2 border-[#A29CBB] pl-3"
              >
                <span className="font-medium">
                  {event.from_status ?? "∅"} → {event.to_status}
                </span>
                <span className="text-gray-500">
                  {" "}
                  · {event.actor_type}
                  {event.note ? ` · ${event.note}` : ""}
                </span>
                <div className="text-xs text-gray-500">
                  {new Date(event.at).toLocaleString()}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export default OrderDetailPage;
