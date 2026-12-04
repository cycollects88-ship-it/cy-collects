# QC Report — Order Tracking Ops (AGENT-01…08)

**Date:** 2026-12-03  
**Workspace:** `/Users/stanleyng/Documents/GitHub/cy-collects`  
**Contract:** `doc/SESSION_ORDER_TRACKING_PLAN.md`  
**Agents reviewed:** `doc/handoffs/AGENT-01.md` … `AGENT-08.md`  
**Verdict:** **PASS with warnings** — code + unit tests align with locked plan; live E2E blocked until Stanley applies migrations and Supabase is reachable.

---

## Summary

| # | Checklist item | Result | Severity |
| --- | --- | --- | --- |
| 1 | Status machine + StatusEvent + unpackeds | **PASS** | — |
| 2 | No line items / no AI intake | **PASS** | — |
| 3 | Sticker fields; packing photo ≠ packed | **PASS** | — |
| 4 | Routes (admin ops + `/o/:code` + `/batch/:token`) | **PASS** | low warn |
| 5 | Dual confirm + thank-you placement | **PASS** | — |
| 6 | Overdue from `ready_at_drop` + settings | **PASS** | — |
| 7 | Guest attach by phone only | **PASS** | — |
| 8 | Strict TS (`any` / `!` / `as unknown as T`) | **PASS** | — |
| 9 | `tsc` + unit tests | **PASS** | — |
| 10 | Migrations Stanley must apply | **PASS** (listed) | blocker for live |
| 11 | Contradictions / handoff gaps | **WARN** | low–med |

**Overall QC:** PASS (implementation contract fidelity)  
**Live smoke:** BLOCKED (migrations unapplied / Supabase host unreachable from QC host — see `SMOKE_REPORT.md`)

---

## 1. Status machine — **PASS**

**Expected:** `confirmed` → `packing` → `packed` → `ready` → `collected`; no `awaiting_confirm`; StatusEvent on every transition; unpackeds `packing`→`packed`→`ready` as separate events.

| Check | Evidence |
| --- | --- |
| Enum / legal edges | `src/ops/types.ts` `ORDER_STATUSES` + `LEGAL_STATUS_TRANSITIONS` — five statuses only |
| No `awaiting_confirm` | Present only as “removed / reject” comments + illegal-jump tests (`statusMachine.test.ts`) |
| Sole seller mutation path | `transitionOrderStatus` always inserts `status_events` |
| Create bootstrap | `createOrder.ts` inserts `∅`→`confirmed` StatusEvent, then `advanceNewOrderIntoPackingQueue` → `packing` |
| Unpackeds | `forceAdvanceUnpackedsToReady` = two `transitionOrderStatus` calls; UI warn on `BatchDropPage` (Go back / Confirm proceed) |
| Store collect | Scan stays `ready`; Confirm RPC writes `ready`→`collected` + StatusEvent `actor_type=batch` |

**Severity if fail:** Critical — **not failed**.

---

## 2. No line items / no AI intake — **PASS**

| Check | Evidence |
| --- | --- |
| Schema | `ops_orders` comment + columns: no items array / product FKs (`20261203000000_*.sql`) |
| Create UI | `OrderCreatePage` — name, phone, store, month, photo, notes only |
| Tracking | Explicit “not a product list”; no item list rendering |
| Intake | `source: "manual"` only; no screenshot / AI draft paths |

Storefront cart `product_id` remains unrelated e-commerce — out of ops scope.

---

## 3. Stickers + packing photo ≠ packed — **PASS**

| Check | Evidence |
| --- | --- |
| Sticker identity | `buildStickerIdentity` / `OrderSticker`: brand · large order code · monthly batch code · QR → absolute `/o/{code}` |
| Omitted | No customer name, line items, or store badge in sticker component |
| Photo ≠ packed | `packingPhoto.ts` + create path never call `transitionOrderStatus` to `packed`; Mark packed is Packing page only (`markPacked.ts`) |

---

## 4. Routes — **PASS** (low warn on plan naming)

| Plan intent | Implemented |
| --- | --- |
| Admin orders | `/admin/orders`, `/admin/orders/new`, `/admin/orders/:id` |
| Packing | `/admin/batches/:batchId/packing` |
| Stickers | `/admin/batches/:batchId/stickers` |
| Drop / share | `/admin/batches/:batchId/drop` |
| Settings | `/admin/settings` |
| Customer | `/o/:code` |
| Store | `/batch/:token` |

**WARN (low):** Plan §2.7 lists bare `/orders`, `/settings`, `/batches` — agents correctly nested under existing `/admin/*` + `ProtectedRoute`. No standalone `/admin/batches` index; month-batch cards live on Orders home. Functionally meets checklist “admin orders/packing/stickers/drop/settings”.

---

## 5. Dual confirm + thank-you — **PASS**

| Check | Evidence |
| --- | --- |
| Store-only v1 | `collect_confirm_mode` default `store_only`; Confirm → `collected` |
| Extensible | Enum includes `both_required`; Confirm RPC refuses when mode=`both_required` and `customer_confirm_at` null |
| Customer soft confirm | `record_customer_packing_photo_confirm` sets timestamp only; status stays `ready` |
| Customer thank-you | `ThankYouShell` + handwriting SVG on `/o/:code` when collected |
| Store success | `STORE_COLLECT_SUCCESS_MESSAGE` = “Handoff recorded — Collected.” — no thank-you / handwriting on scanner |

---

## 6. Overdue from `ready_at_drop` + settings — **PASS**

| Check | Evidence |
| --- | --- |
| Settings | `/admin/settings` → `overdue_threshold_days` (default 30, day granularity) |
| Clock | `isOrderOverdue` / `fetchOverdueOrders` require `ready_at_drop`; ignore create age |
| Drop writes clock | Prepare drop / unpackeds force-advance pass `markReadyAtDrop: true` |
| Dashboard | Orders page overdue banner + badges |

---

## 7. Guest attach by phone only — **PASS**

| Check | Evidence |
| --- | --- |
| Match key | `attach_guest_customer_by_phone` + `guestAttach.ts` normalize MY phone only |
| Soft signup A | Dismissible card → `/register?from=tracking&code=` |
| No steal | `phone_owned` error path |
| Profile | Linked orders via `list_linked_customer_orders` |

---

## 8. Strict TypeScript — **PASS**

Scanned `src/ops`, `src/admin/pages` (ops pages), `src/pages/OrderTrackingPage.tsx`, `src/pages/BatchScannerPage.tsx`, `src/tracking`, `src/scanner`:

- No `: any` / `as any`
- No `as unknown as T`
- No non-null assertion `!.` / `![` patterns in those surfaces

(Comment text containing the word “any” on unpackeds warn is not a TS violation.)

---

## 9. `tsc` / unit tests — **PASS**

| Command | Result |
| --- | --- |
| `./node_modules/.bin/tsc --noEmit -p tsconfig.json` | exit 0 |
| `CI=true npm test -- --watchAll=false --testPathPattern="statusMachine\|phone\|packingProgress\|batchDrop\|publicTracking\|batchScanner\|overdue\|guestAttach"` | **8 suites / 49 tests passed** |
| `npm run build` (CRA) | exit 0 (2 eslint a11y warnings on packing-photo `alt` text — non-blocking) |

---

## 10. Migrations Stanley must apply (in order) — **PASS (inventory)**

Apply in Supabase SQL Editor for project `qftqfsyhawydbfhjlqce` **exactly in this order**:

| # | File | What it adds |
| --- | --- | --- |
| 1 | `supabase/migrations/20261203000000_order_tracking_ops.sql` | Tables: `stores`, `monthly_batches`, `ops_customers`, `ops_orders`, `status_events`, `seller_settings`; enums; seed Games & Latte (`TAY`); RLS sketch |
| 2 | `supabase/migrations/20261203000100_public_tracking_rpc.sql` | `get_order_by_tracking_code`, `record_customer_packing_photo_confirm` |
| 3 | `supabase/migrations/20261203000200_batch_scanner_rpc.sql` | `get_batch_by_scanner_token`, `get_batch_order_for_scan`, `confirm_batch_order_collected` |
| 4 | `supabase/migrations/20261203000300_guest_phone_attach.sql` | `attach_guest_customer_by_phone`, `list_linked_customer_orders`, self-read RLS |

**Also confirm (not a new migration):** Supabase Storage bucket `media` allows authenticated uploads under `ops/packing-photos/` (AGENT-02).

**After apply (optional):** `npm run supabase-sync` then keep `database.types.ts` and `src/database.types.ts` aligned.

**Severity:** **Critical blocker for live smoke** until #1–#4 are applied.

---

## 11. Contradictions vs plan / handoff gaps — **WARN**

| Item | Severity | Notes |
| --- | --- | --- |
| Plan doc status still “implementation waits for go” | low | `SESSION_ORDER_TRACKING_PLAN.md` header/§4 not updated after AGENT-01…08 shipped — docs drift only |
| Plan route names vs `/admin/*` | low | See §4 — intentional CRA admin nesting |
| No server “scanned” column | low | Soft confirm is Ready-state customer action; scan flag is UI-only (documented AGENT-05/06) — matches locked “optional UI flag OK” |
| Default sale month uses UTC | low | `toYearMonth(..., useUtc=true)` — near midnight MY could assign wrong calendar month if seller leaves month picker at default; form allows explicit month |
| Admin role = login gate only | low | AGENT-02: mirrors existing inventory pattern; not separate ops role check |
| Confirm collect via SECURITY DEFINER SQL | info | Browser cannot call `transitionOrderStatus` under anon RLS; RPC mirrors contract — correct architecture, not a contradiction |
| Logo assets | info | Still open / later per plan Q16 |
| Dual-confirm CY revisit | info | Meeting agenda only — store-only locked for now |
| Live DB / DNS from QC host | med | `qftqfsyhawydbfhjlqce.supabase.co` → `ENOTFOUND` on QC machine — cannot verify remote schema applied |

**No product contradictions found** between AGENT handoffs and locked status / unpackeds / sticker / dual-confirm / overdue / phone-attach rules.

---

## Top blockers for Stanley

1. **Apply migrations 1→4** (order above) in Supabase SQL Editor.  
2. Confirm **`media`** bucket upload path for packing photos.  
3. Re-run vertical-slice smoke on a host that can reach Supabase (see `SMOKE_REPORT.md`).  
4. Optional: refresh plan doc status line so it no longer says “no implementation yet.”

---

*QC · 2026-12-03 · AGENT-01…08 · PASS with warnings · live smoke blocked*
