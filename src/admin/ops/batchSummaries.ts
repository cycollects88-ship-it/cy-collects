import {
  computeBatchFulfillmentProgress,
  computePackingProgress,
} from "../../ops";
import type { BatchSummary } from "../components/BatchHeaderCard";
import type { OrderListRow } from "../components/OrderCard";

/**
 * Aggregates order rows into per-monthly-batch summaries for batch cards.
 */
export function computeBatchSummaries(orders: OrderListRow[]): BatchSummary[] {
  const byBatch = new Map<
    string,
    {
      monthlyBatchCode: string;
      yearMonth: string;
      storeLabel: string;
      statuses: string[];
    }
  >();

  for (const order of orders) {
    const batch = order.monthly_batches;
    if (batch === null) {
      continue;
    }
    const existing = byBatch.get(batch.id);
    const storeLabel = order.stores
      ? [order.stores.name, " (", order.stores.store_code, ")"].join("")
      : "-";
    if (existing) {
      existing.statuses.push(order.status);
    } else {
      byBatch.set(batch.id, {
        monthlyBatchCode: batch.monthly_batch_code,
        yearMonth: batch.year_month,
        storeLabel,
        statuses: [order.status],
      });
    }
  }

  const summaries: BatchSummary[] = [];
  byBatch.forEach((value, batchId) => {
    const statusRows = value.statuses.map((status) => ({ status }));
    const progress = computePackingProgress(batchId, statusRows);
    const fulfillment = computeBatchFulfillmentProgress(batchId, statusRows);
    summaries.push({
      batchId,
      monthlyBatchCode: value.monthlyBatchCode,
      yearMonth: value.yearMonth,
      storeLabel: value.storeLabel,
      packedCount: progress.packedCount,
      packingCount: progress.packingCount,
      total: progress.total,
      readyPendingLabel: fulfillment.readyPendingLabel,
      readyCount: fulfillment.readyCount,
      pendingCount: fulfillment.pendingCount,
    });
  });

  summaries.sort((a, b) => b.yearMonth.localeCompare(a.yearMonth));
  return summaries;
}