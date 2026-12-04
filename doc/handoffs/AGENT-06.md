# AGENT-06 Handoff — Store scanner `/batch/{token}`

**Date:** 2026-12-03  
**Status:** Complete (UI + RPCs + helpers; requires AGENT-01 tables + this migration applied remotely)  
**Prerequisites:** `doc/handoffs/AGENT-01.md`, `AGENT-04.md` (token + Ready path + close helpers), `AGENT-05.md` (customer thank-you lives on `/o/{code}`)  
**Next:** AGENT-07 Settings + overdue; AGENT-08 guest phone link + thank-you polish

---

## 1. Files touched

| Path | Purpose |
| --- | --- |
| `supabase/migrations/20261203000200_batch_scanner_rpc.sql` | `get_batch_by_scanner_token`, `get_batch_order_for_scan`, `confirm_batch_order_collected` |
| `src/database.types.ts` | RPC function typings |
| `database.types.ts` | Synced RPC typings |
| `src/ops/batchScanner.ts` | Fetch / scan lookup / confirm helpers + scan URL parse |
| `src/ops/batchScanner.test.ts` | Parse / gate / store-success copy unit tests |
| `src/ops/index.ts` | Re-exports (additive) |
| `src/scanner/QrCameraScanner.tsx` | Camera QR via BarcodeDetector + graceful fallback |
| `src/pages/BatchScannerPage.tsx` | Public `/batch/:token` — scan → detail+photo → Confirm below → simple success |
| `src/App.tsx` | Route `/batch/:token` (no login, no storefront Layout) |

**Not touched intentionally:** seller Prepare drop UI, customer thank-you / soft signup, overdue settings, status machine writer internals.

---

## 2. Schema / migrations

**File:** `supabase/migrations/20261203000200_batch_scanner_rpc.sql`

| RPC | Audience | Behaviour |
| --- | --- | --- |
| `get_batch_by_scanner_token(p_token text) → jsonb` | anon + authenticated | Exact token match; batch header + store + counts; returns closed batches for dead-link UI |
| `get_batch_order_for_scan(p_token, p_code) → jsonb` | anon + authenticated | Resolve order **only if** `monthly_batch_id` matches token batch; **no status change** |
| `confirm_batch_order_collected(p_token, p_code) → jsonb` | anon + authenticated | `ready`→`collected`; StatusEvent `actor_type=batch`, `actor_ref=batch id`; sets `store_confirm_at`; closes `monthly_batches.closed_at` when all collected |

### Dual-confirm architecture (Q27)

- Settings `collect_confirm_mode` is returned on payloads.
- v1 **`store_only`:** Confirm is authoritative for `collected`.
- When mode is **`both_required`**, Confirm RPC returns `customer_confirm_required` if `customer_confirm_at` is null — soft confirm (AGENT-05) stays unchanged.
- Do **not** hard-wire store-only forever in client code beyond reading the mode / RPC errors.

### Why RPC instead of calling `transitionOrderStatus` from the browser

Anon RLS cannot UPDATE `ops_orders` / INSERT `status_events`. Confirm is implemented as SECURITY DEFINER SQL that mirrors the AGENT-01 transition contract (`ready`→`collected` + StatusEvent + `store_confirm_at`). Seller paths still use `transitionOrderStatus`.

### How Stanley applies

1. Apply AGENT-01 (+ AGENT-05 if tracking smoke needed) first.
2. Supabase SQL Editor → run `20261203000200_batch_scanner_rpc.sql`.
3. Smoke:

```sql
SELECT public.get_batch_by_scanner_token('<token-from-monthly_batches>');
SELECT public.get_batch_order_for_scan('<token>', 'A7K2'); -- wrong_batch / not_found / ok
-- After a Ready order in that batch:
SELECT public.confirm_batch_order_collected('<token>', 'A7K2');
```

---

## 3. Routes added

| Route | Gate | Purpose |
| --- | --- | --- |
| `/batch/:token` | **None** (public) | Store / helper scanner — no account |

Production URL shape: `https://www.cycollects.com/batch/{token}` (via `buildBatchScannerUrl` / AGENT-04 Share).

---

## 4. UX behaviour (locked)

1. No login / no store account.
2. Header shows monthly batch id + month + store; Collected X of N / Ready Y.
3. Camera QR (BarcodeDetector) + manual order-code entry. Sticker QR = absolute `/o/{code}` URL — parsed by `extractOrderCodeFromScan`.
4. Wrong batch / unknown QR → graceful fail; no other months/stores exposed.
5. On scan: full order info (code, name, phone, status, batch, pickup) + packing photo. Status stays **`ready`**. Optional UI “Scanned — confirm handoff below”.
6. **Confirm handoff** button **below** order detail → `ready`→`collected`.
7. Store success: **`Handoff recorded — Collected.`** only — **no** branded thank-you, **no** handwriting anim.
8. When all collected: `closed_at` set; link shows closed / dead state; no further collects.
9. Customer thank-you remains on `/o/{code}` (AGENT-05/08).

---

## 5. Helpers exported (additive)

From `src/ops`:

| Export | Use |
| --- | --- |
| `fetchBatchByScannerToken` | Load batch header by token |
| `lookupBatchOrderForScan` | Resolve sticker / code within batch (no status change) |
| `confirmBatchOrderCollected` | Store Confirm → collected + close-if-done |
| `extractOrderCodeFromScan` | Parse tracking URL or raw code |
| `canConfirmStoreCollect` / `isScannerBatchClosed` | UI gates |
| `describeBatchScanError` / `describeBatchCollectError` | Graceful copy |
| `STORE_COLLECT_SUCCESS_MESSAGE` | Simple store success string |
| `formatYearMonthLabel` | `2026-12` → `December 2026` |

Still prefer AGENT-04 `closeMonthlyBatchIfAllCollected` for seller-side sync; Confirm RPC closes the batch itself after the last collect.

---

## 6. Known gaps / blockers for Stanley

1. **RPC migration must be applied** remotely or `/batch/{token}` will error / return empty.
2. **BarcodeDetector** is Chromium-oriented (typical Android store phones). Unsupported browsers get manual code entry — no extra npm scanner dependency.
3. Customer live-ish update after Confirm depends on AGENT-05 poll on `/o/{code}` — already shipped.
4. No server-side “scanned” column — UI-only scanned flag until Confirm (status stays ready).
5. AGENT-07/08 not started.

---

## 7. How to smoke-test

1. Apply AGENT-01 + AGENT-06 SQL (and AGENT-05 if checking customer thank-you).
2. `./node_modules/.bin/tsc --noEmit -p tsconfig.json`
3. `CI=true npm test -- --watchAll=false --testPathPattern="batchScanner|batchDrop|statusMachine|publicTracking"`
4. Create orders → Pack → Prepare drop → Share store link (AGENT-02…04).
5. Open `/batch/{token}` logged out → see month batch + store.
6. Scan sticker QR (or type code) for a **Ready** order in this batch → detail + packing photo; status still Ready.
7. Confirm **below** detail → simple “Handoff recorded — Collected.” (no handwriting).
8. Open `/o/{code}` → Collected + branded thank-you (AGENT-05).
9. Scan an order from **another** batch → graceful “not in this month's batch”.
10. Collect last order → link shows closed; further Confirm refused.

---

## 8. Acceptance checklist (AGENT-06)

- [x] Scanner page + confirm-below UX + simple success  
- [x] Batch membership checks + closed-link handling  
- [x] StatusEvent on collect (`actor_type=batch`) via Confirm RPC  
- [x] Scan alone does not change status  
- [x] Wrong-batch / unknown QR fails safely  
- [x] Store UI has no handwriting thank-you  
- [x] Closed batch cannot collect further  
- [x] Architecture allows future both-required  
- [x] Strict TS; double quotes; JSDoc  
- [x] Handoff written  

*End AGENT-06 · 2026-12-03*
