# AGENT-04 Handoff — Drop / monthly batch (Prepare drop + Share link)

**Date:** 2026-12-03  
**Status:** Complete (Prepare drop + unpackeds warn + Share store link; no scanner UI)  
**Prerequisites:** `doc/handoffs/AGENT-01.md`, `AGENT-02.md`, `AGENT-03.md`  
**Next:** AGENT-06 Store scanner `/batch/{token}` (needs token + Ready path); AGENT-07 overdue (needs `ready_at_drop`)

---

## 1. Files touched

| Path | Purpose |
| --- | --- |
| `src/ops/batchDrop.ts` | Prepare drop, unpackeds partition, share info, batch close helpers |
| `src/ops/batchDrop.test.ts` | Fulfillment progress + unpackeds gate unit tests |
| `src/ops/index.ts` | Re-exports for AGENT-04 helpers |
| `src/admin/pages/BatchDropPage.tsx` | Seller Prepare drop / Share + unpackeds warn screen |
| `src/admin/pages/OrdersPage.tsx` | Month-batch cards: Ready/Pending + Prepare drop / Share actions |
| `src/admin/pages/OrderDetailPage.tsx` | Link to Prepare drop / Share |
| `src/App.tsx` | Route `/admin/batches/:batchId/drop` |

**Schema / migrations:** none (uses AGENT-01 `monthly_batches.scanner_token`, `closed_at`, `ops_orders.ready_at_drop`).

---

## 2. Routes added

| Route | Gate | Purpose |
| --- | --- | --- |
| `/admin/batches/:batchId/drop` | `ProtectedRoute` + AdminLayout | Prepare drop / Mark ready, Share store link, unpackeds warn |

Entry points:

- Orders → monthly batch card → **Prepare drop** / **Share store link**
- Order detail → **Prepare drop / Share**
- Create / Packing remain separate actions on the same card / page

**Not built:** `/batch/{token}` scanner UI (AGENT-06).

---

## 3. Behaviour (product rules obeyed)

1. **Prepare drop / Mark ready:** selected `packed` → `ready` via `transitionOrderStatus` with `markReadyAtDrop: true` (sets `ops_orders.ready_at_drop` for overdue clock).
2. **Unpackeds gate (Q18 LOCKED):** if included orders still `packing` → full warn screen (“are you sure?”) with **Go back** / **Confirm proceed**. Go back does not advance. On Confirm: `forceAdvanceUnpackedsToReady` → `packing`→`packed` then `packed`→`ready` as **separate StatusEvents** (note `"bulk drop with unpackeds confirmed"`). Already-packed → one `packed`→`ready`.
3. **Share store link:** copies absolute `https://www.cycollects.com/batch/{token}`. Token is unguessable (generated on first sale that month — AGENT-02). Batch-scoped. Lifetime = until all orders collected (`closed_at` / derived closed) — **not 48h**.
4. **Share + unpackeds:** if any unpackeds remain in the batch → same warn screen; Confirm advances them (and included packed → ready) then copies the link. Without unpackeds, Share only copies (Prepare drop stays separate).
5. **Month framing:** “This month’s batch”, Packed X of N, Ready X / Pending Y — no “today’s drop” primary copy.
6. **Batch close helper:** `closeMonthlyBatchIfAllCollected` sets `monthly_batches.closed_at` when every order is `collected`. AGENT-06 should call this after store Confirm.

---

## 4. Token format + scanner validation (for AGENT-06)

| Topic | Contract |
| --- | --- |
| Token | URL-safe base64 from ≥16 secure random bytes (`generateScannerToken`) — opaque, unguessable |
| URL | `https://www.cycollects.com/batch/{token}` via `buildBatchScannerUrl` / `fetchBatchShareInfo` |
| Scope | Resolve batch by `scanner_token` only; expose **only** that monthly batch’s orders |
| Open | `closed_at IS NULL` **and** not all orders collected |
| Closed | `closed_at` set **or** all orders `collected` → read-only / dead for new collects |
| Membership | Scanned order must have `monthly_batch_id` matching the token’s batch — graceful fail otherwise |
| Status on scan | Stay `ready` until Confirm → `collected` (`actor_type = batch`) |

Prefer SECURITY DEFINER RPC `get_batch_by_scanner_token` (sketched in AGENT-01 migration comments) — do not open anon SELECT on all tokens.

---

## 5. Helpers exported (additive)

From `src/ops`:

| Export | Use |
| --- | --- |
| `prepareDropForOrders` / `prepareDropForBatch` | Seller Prepare drop after warn confirm |
| `markOrderReadyAtDrop` | Single packed → ready + `ready_at_drop` |
| `partitionOrdersForPrepareDrop` / `needsUnpackedsWarnGate` | Warn gate inputs |
| `listOrdersInBatchForDrop` / `loadUnpackedsForDropGate` | Drop UI lists (`listUnpackedsInBatch` from AGENT-03) |
| `computeBatchFulfillmentProgress` / `formatReadyPendingLabel` | Ready X / Pending Y |
| `fetchBatchShareInfo` / `copyTextToClipboard` | Share store link |
| `closeMonthlyBatchIfAllCollected` / `isBatchClosedByTimestamp` / `isBatchDerivedClosed` | Link lifetime / AGENT-06 close |
| `UNPACKEDS_DROP_NOTE` / `PREPARE_DROP_READY_NOTE` | StatusEvent notes |

Still **only** mutate status via `transitionOrderStatus` / `forceAdvanceUnpackedsToReady`.

**Overdue (AGENT-07):** query orders where `ready_at_drop` is set, status ≠ `collected`, and age ≥ `overdue_threshold_days`. Do **not** use create time.

---

## 6. Known gaps / blockers

1. **Migration must be applied** (AGENT-01) or drop/share queries fail.
2. **`/batch/{token}` scanner** not built (AGENT-06) — copied URL may 404 until then.
3. **`closeMonthlyBatchIfAllCollected`** is exported but not auto-called from seller UI (no collect path here) — AGENT-06 must invoke after last Confirm.
4. Public tracking thank-you / soft signup remain AGENT-05 / AGENT-08.
5. Overdue settings UI is AGENT-07.

---

## 7. How to smoke-test

1. Apply AGENT-01 migration; create ≥3 packing orders in same month/store.
2. `./node_modules/.bin/tsc --noEmit -p tsconfig.json`
3. `CI=true npm test -- --watchAll=false --testPathPattern="batchDrop|packingProgress|statusMachine|phone"`
4. Packing page: Mark packed **subset** only (leave ≥1 unpackeds).
5. Orders → batch card shows **Ready X / Pending Y** + **Packed X of N** → **Prepare drop**
6. Select all droppable → Prepare drop → **warn screen** listing unpackeds → **Go back** → statuses unchanged
7. Prepare drop again → **Confirm proceed** → unpackeds get two StatusEvents (packing→packed, packed→ready); packed get one; `ready_at_drop` set
8. **Copy store link** → clipboard has `https://www.cycollects.com/batch/{token}`
9. With all ready and no unpackeds, Share copies without warn
10. Confirm no `/batch/:token` scanner route was added in this slice

---

## 8. Acceptance checklist (AGENT-04)

- [x] Batch home/detail + Prepare drop + Share link  
- [x] Unpackeds warn UX with separate StatusEvents on confirm  
- [x] Go back does not advance  
- [x] Token + `closed_at` / derived closed helpers  
- [x] Month-framed copy only  
- [x] No store scanner UI  
- [x] Strict TS; double quotes; JSDoc  
- [x] Handoff written  

*End AGENT-04 · 2026-12-03*
