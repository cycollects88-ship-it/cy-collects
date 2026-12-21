import React from "react";
import { Link } from "react-router-dom";
import {
  ArrivalHighlight,
  ArrivalWash,
  useArrivalHighlight,
} from "../../components/motion";
import { formatPhoneForDisplay } from "../../ops";
import type { Tables } from "../../database.types";

/** One row of the seller order list, joined with its store and monthly batch. */
export type OrderListRow = Tables<"ops_orders"> & {
  stores: Pick<Tables<"stores">, "name" | "store_code"> | null;
  monthly_batches: Pick<
    Tables<"monthly_batches">,
    "id" | "monthly_batch_code" | "year_month"
  > | null;
};

/** Props shared by the card and the table row. */
export interface OrderListItemProps {
  order: OrderListRow;
  /** Customer-facing status label (already mapped). */
  statusLabel: string;
  /** True when the order is on the overdue list. */
  overdue: boolean;
}

/**
 * Formats an ISO timestamp as a short date and time for list rows.
 *
 * @param iso - ISO timestamp from the database.
 * @returns For example "4 Dec, 7:23 PM", or "-" when the value is not a date.
 */
export function formatOrderCreatedAt(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "-";
  }
  return date.toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

/**
 * Status chip plus the optional Overdue chip, shared by card and table row.
 */
function StatusChips({
  statusLabel,
  overdue,
}: {
  statusLabel: string;
  overdue: boolean;
}): React.ReactElement {
  return (
    <div className="flex flex-wrap items-center justify-end gap-1.5">
      <span className="inline-flex rounded-full bg-[#A29CBB]/30 px-2 py-0.5 text-xs font-medium text-[#5f5a86]">
        {statusLabel}
      </span>
      {overdue && (
        <span className="inline-flex rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900">
          Overdue
        </span>
      )}
    </div>
  );
}

/**
 * Phone order card (shown below md): code, customer, status, batch and store.
 * The whole card is one tap target that opens the order detail. When the
 * status changes after a refresh, the card gets a one-time arrival wash.
 */
export function OrderCard({
  order,
  statusLabel,
  overdue,
}: OrderListItemProps): React.ReactElement {
  const batchCode = order.monthly_batches?.monthly_batch_code ?? "-";
  const storeName = order.stores?.name ?? "-";
  return (
    <ArrivalHighlight changeKey={order.status} className="rounded-xl">
      <Link
        to={`/admin/orders/${order.id}`}
        className="cy-press block min-h-touch rounded-xl border border-gray-200 bg-white p-3 shadow-sm"
      >
        <div className="flex items-start justify-between gap-3">
          <p className="font-mono text-base font-bold text-[#7D78A3]">
            {order.code}
          </p>
          <StatusChips statusLabel={statusLabel} overdue={overdue} />
        </div>
        <p className="mt-1 truncate text-sm font-medium text-gray-900">
          {order.customer_name}
        </p>
        <p className="text-xs text-gray-500">
          {formatPhoneForDisplay(order.customer_phone)}
        </p>
        <div className="mt-2 flex items-center justify-between gap-3 text-xs text-gray-500">
          <span className="min-w-0 truncate">
            <span className="font-mono text-gray-700">{batchCode}</span>
            {" · "}
            {storeName}
          </span>
          <span className="shrink-0">{formatOrderCreatedAt(order.created_at)}</span>
        </div>
      </Link>
    </ArrivalHighlight>
  );
}

/**
 * Desktop table row (md and up). Uses the arrival hook with a wash inside the
 * first cell, because a wrapper div cannot sit inside a table body.
 */
export function OrderTableRow({
  order,
  statusLabel,
  overdue,
}: OrderListItemProps): React.ReactElement {
  const arrival = useArrivalHighlight(order.status);
  return (
    <tr className="hover:bg-gray-50">
      <td className="relative px-4 py-3 text-sm">
        <ArrivalWash
          active={arrival.active}
          pulse={arrival.pulse}
          durationMs={arrival.durationMs}
        />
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
      <td className="px-4 py-3 font-mono text-sm text-gray-800">
        {order.monthly_batches?.monthly_batch_code ?? "-"}
      </td>
      <td className="px-4 py-3 text-sm text-gray-800">
        {order.stores?.name ?? "-"}
      </td>
      <td className="px-4 py-3 text-sm">
        <div className="[&>div]:justify-start">
          <StatusChips statusLabel={statusLabel} overdue={overdue} />
        </div>
      </td>
      <td className="px-4 py-3 text-sm text-gray-500">
        {formatOrderCreatedAt(order.created_at)}
      </td>
    </tr>
  );
}
