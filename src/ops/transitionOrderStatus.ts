/**
 * Sole mutation path for ops order status changes.
 * Every legal transition updates ops_orders.status and inserts a status_events row.
 * Illegal jumps are rejected — no force-override in v1.
 *
 * Unpackeds (Q18): call this twice in succession —
 *   packing → packed, then packed → ready —
 * each call writes its own StatusEvent (optional shared note).
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../database.types";
import {
  assertLegalTransition,
  describeIllegalTransition,
  isLegalTransition,
  isOrderStatus,
} from "./statusMachine";
import {
  StatusTransitionError,
  type OrderStatus,
  type TransitionOrderStatusOptions,
  type TransitionOrderStatusResult,
} from "./types";

type OpsSupabaseClient = SupabaseClient<Database>;

/**
 * Transitions an order along one legal status edge and always writes a StatusEvent.
 *
 * @param client - Typed Supabase client (seller session or supabaseAdmin)
 * @param options - Target status, actor, optional note / drop / confirm flags
 * @returns Updated order id, from/to statuses, and new status_event id
 */
export async function transitionOrderStatus(
  client: OpsSupabaseClient,
  options: TransitionOrderStatusOptions
): Promise<TransitionOrderStatusResult> {
  const { orderId, toStatus, actor, note } = options;

  if (orderId.trim().length === 0) {
    throw new StatusTransitionError("INVALID_INPUT", "orderId is required.");
  }
  if (!isOrderStatus(toStatus)) {
    throw new StatusTransitionError(
      "INVALID_INPUT",
      ["Invalid toStatus \"", String(toStatus), "\"."].join("")
    );
  }

  const { data: existing, error: fetchError } = await client
    .from("ops_orders")
    .select("id, status")
    .eq("id", orderId)
    .maybeSingle();

  if (fetchError) {
    throw new StatusTransitionError(
      "WRITE_FAILED",
      ["Failed to load order: ", fetchError.message].join("")
    );
  }

  if (!existing) {
    throw new StatusTransitionError(
      "ORDER_NOT_FOUND",
      ["Order not found: ", orderId].join("")
    );
  }

  if (!isOrderStatus(existing.status)) {
    throw new StatusTransitionError(
      "WRITE_FAILED",
      ["Order has unknown status \"", existing.status, "\"."].join("")
    );
  }

  const fromStatus: OrderStatus = existing.status;

  if (!isLegalTransition(fromStatus, toStatus)) {
    throw new StatusTransitionError(
      "ILLEGAL_TRANSITION",
      describeIllegalTransition(fromStatus, toStatus)
    );
  }

  // Re-assert for documentation / future refactors (same check as above).
  assertLegalTransition(fromStatus, toStatus);

  const nowIso = new Date().toISOString();

  const orderUpdate: {
    status: OrderStatus;
    updated_at: string;
    ready_at_drop?: string;
    store_confirm_at?: string;
    customer_confirm_at?: string;
  } = {
    status: toStatus,
    updated_at: nowIso,
  };

  if (options.markReadyAtDrop === true && toStatus === "ready") {
    orderUpdate.ready_at_drop = nowIso;
  }
  if (options.markStoreConfirm === true && toStatus === "collected") {
    orderUpdate.store_confirm_at = nowIso;
  }
  if (options.markCustomerConfirm === true) {
    orderUpdate.customer_confirm_at = nowIso;
  }

  const { error: updateError } = await client
    .from("ops_orders")
    .update(orderUpdate)
    .eq("id", orderId)
    .eq("status", fromStatus);

  if (updateError) {
    throw new StatusTransitionError(
      "WRITE_FAILED",
      ["Failed to update order status: ", updateError.message].join("")
    );
  }

  const eventInsert = {
    order_id: orderId,
    from_status: fromStatus,
    to_status: toStatus,
    actor_type: actor.actorType,
    actor_ref: actor.actorRef ?? null,
    note: note ?? null,
    at: nowIso,
  };

  const { data: eventRow, error: eventError } = await client
    .from("status_events")
    .insert(eventInsert)
    .select("id")
    .maybeSingle();

  if (eventError) {
    throw new StatusTransitionError(
      "WRITE_FAILED",
      [
        "Order status updated to \"",
        toStatus,
        "\" but StatusEvent insert failed: ",
        eventError.message,
        ". Investigate immediately - status and event log must stay in sync.",
      ].join("")
    );
  }

  if (!eventRow || typeof eventRow.id !== "string") {
    throw new StatusTransitionError(
      "WRITE_FAILED",
      "StatusEvent insert returned no id."
    );
  }

  return {
    orderId,
    fromStatus,
    toStatus,
    statusEventId: eventRow.id,
    updatedAt: nowIso,
  };
}

/**
 * After manual create: write confirmed → packing as two StatusEvents.
 * Use when the order row was inserted already at status "confirmed".
 * Leaves the order in "packing" (packing queue) per product create path.
 */
export async function advanceNewOrderIntoPackingQueue(
  client: OpsSupabaseClient,
  params: {
    orderId: string;
    actorRef?: string | null;
    note?: string | null;
  }
): Promise<{
  confirmedToPacking: TransitionOrderStatusResult;
}> {
  const confirmedToPacking = await transitionOrderStatus(client, {
    orderId: params.orderId,
    toStatus: "packing",
    actor: {
      actorType: "system",
      actorRef: params.actorRef ?? "system:create",
    },
    note: params.note ?? "Entered packing queue after create",
  });

  return { confirmedToPacking };
}

/**
 * Unpackeds gate force-advance for one order still on packing:
 * packing → packed, then packed → ready (separate StatusEvents).
 * Caller must have already shown warn → Confirm (AGENT-04).
 */
export async function forceAdvanceUnpackedsToReady(
  client: OpsSupabaseClient,
  params: {
    orderId: string;
    actorRef?: string | null;
    note?: string | null;
  }
): Promise<{
  packingToPacked: TransitionOrderStatusResult;
  packedToReady: TransitionOrderStatusResult;
}> {
  const note =
    params.note ?? "bulk drop with unpackeds confirmed";

  const packingToPacked = await transitionOrderStatus(client, {
    orderId: params.orderId,
    toStatus: "packed",
    actor: {
      actorType: "seller",
      actorRef: params.actorRef ?? null,
    },
    note,
  });

  const packedToReady = await transitionOrderStatus(client, {
    orderId: params.orderId,
    toStatus: "ready",
    actor: {
      actorType: "seller",
      actorRef: params.actorRef ?? null,
    },
    note,
    markReadyAtDrop: true,
  });

  return { packingToPacked, packedToReady };
}
