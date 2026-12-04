/**
 * Packing page Mark packed helpers (AGENT-03).
 * Only legal edge: packing → packed via transitionOrderStatus + StatusEvent.
 * Packing photo is unrelated — never called here.
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../database.types";
import {
  StatusTransitionError,
  type TransitionOrderStatusResult,
} from "./types";
import { transitionOrderStatus } from "./transitionOrderStatus";

type OpsSupabaseClient = SupabaseClient<Database>;

export interface MarkPackedParams {
  orderId: string;
  /** Seller auth user id for StatusEvent.actor_ref */
  actorRef: string | null;
  note?: string | null;
}

export interface MarkPackedManyResult {
  succeeded: TransitionOrderStatusResult[];
  failed: Array<{ orderId: string; message: string }>;
}

/**
 * Marks a single order packed: packing → packed (one StatusEvent).
 */
export async function markOrderPacked(
  client: OpsSupabaseClient,
  params: MarkPackedParams
): Promise<TransitionOrderStatusResult> {
  if (params.orderId.trim().length === 0) {
    throw new StatusTransitionError("INVALID_INPUT", "orderId is required.");
  }

  return transitionOrderStatus(client, {
    orderId: params.orderId,
    toStatus: "packed",
    actor: {
      actorType: "seller",
      actorRef: params.actorRef,
    },
    note: params.note ?? "Mark packed (Packing page)",
  });
}

/**
 * Marks many orders packed sequentially (bulk / partial bulk).
 * Continues after individual failures so partial success is visible.
 */
export async function markOrdersPacked(
  client: OpsSupabaseClient,
  params: {
    orderIds: ReadonlyArray<string>;
    actorRef: string | null;
    note?: string | null;
  }
): Promise<MarkPackedManyResult> {
  const succeeded: TransitionOrderStatusResult[] = [];
  const failed: Array<{ orderId: string; message: string }> = [];

  for (const orderId of params.orderIds) {
    try {
      const result = await markOrderPacked(client, {
        orderId,
        actorRef: params.actorRef,
        note: params.note,
      });
      succeeded.push(result);
    } catch (err) {
      const message =
        err instanceof StatusTransitionError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Mark packed failed.";
      failed.push({ orderId, message });
    }
  }

  return { succeeded, failed };
}
