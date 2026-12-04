# AGENT-02 Handoff — Seller orders (create / list / detail)

**Date:** 2026-12-03  
**Status:** Complete (UI + create helpers; requires AGENT-01 migration applied + existing `media` storage bucket)  
**Prerequisites:** `doc/handoffs/AGENT-01.md`  
**Next:** AGENT-03 Packing + stickers (and/or AGENT-05 public tracking in parallel after orders exist)

---

## 1. Files touched

| Path | Purpose |
| --- | --- |
| `src/ops/createOrder.ts` | Manual create: customer reuse, find/create monthly batch, insert order, StatusEvents, packing queue |
| `src/ops/phone.ts` | MY phone normalize / display |
| `src/ops/whatsapp.ts` | WA Web URL + §6 confirm copy (text + tracking URL only) |
| `src/ops/packingPhoto.ts` | Upload to `media` / `ops/packing-photos/` — **does not** set packed |
| `src/ops/index.ts` | Re-exports for AGENT-02 helpers |
| `src/ops/phone.test.ts` | Phone + WA copy unit tests |
| `src/admin/pages/OrdersPage.tsx` | Seller order list |
| `src/admin/pages/OrderCreatePage.tsx` | Manual create form |
| `src/admin/pages/OrderDetailPage.tsx` | Detail + photo attach + WA Web + status history |
| `src/admin/components/AdminLayout.tsx` | Orders nav item |
| `src/App.tsx` | Routes under `/admin/orders*` |

---

## 2. Routes added

| Route | Gate | Purpose |
| --- | --- | --- |
| `/admin/orders` | `ProtectedRoute` + AdminLayout | List (this month’s batch framing; cards later in AGENT-04) |
| `/admin/orders/new` | same | Manual create |
| `/admin/orders/:id` | same | Detail, photo, WA Web, status history |

Unauthenticated users are redirected to `/login` (existing pattern). Seller = existing admin login.

**Sticker print:** stub button “Print sticker (soon)” on detail — full print is AGENT-03.

---

## 3. Schema / storage

- Uses AGENT-01 tables: `stores`, `monthly_batches`, `ops_customers`, `ops_orders`, `status_events`
- **No** line-item tables
- **Storage bucket:** existing Supabase bucket `media`
- **Path prefix:** `ops/packing-photos/{code}-{unique}.{ext}`
- Public URL stored on `ops_orders.packing_photo_ref`
- Photo attach/update **never** calls `transitionOrderStatus` to `packed`

If uploads fail for admin users, confirm the `media` bucket allows authenticated uploads (same as inventory cards).

---

## 4. Create behaviour (for downstream)

1. Normalize MY phone → find or create `ops_customers` (guest OK)
2. Resolve store (default last-used → seed `TAY` → first active)
3. `year_month` default current UTC month (`type="month"` on form)
4. `findOrCreateMonthlyBatch` → `monthly_batch_code` e.g. `DEC26TAY`; creates scanner token only when first sale that month
5. Insert `ops_orders` at `confirmed` + StatusEvent (`∅`→`confirmed`)
6. `advanceNewOrderIntoPackingQueue` → `packing` + StatusEvent
7. Optional packing photo at create or later on detail

**Fixture expectation:** two December creates (any weeks) → same `DEC26TAY` when store is TAY and sale month is `2026-12`.

---

## 5. Helpers exported (additive to AGENT-01)

From `src/ops`:

- `createManualOrder`, `findOrCreateCustomerByPhone`, `findOrCreateMonthlyBatch`
- `readLastUsedStoreId` / `writeLastUsedStoreId`
- `normalizeMalaysiaPhone`, `formatPhoneForDisplay`
- `buildOrderWhatsAppWebUrl`, `buildOrderConfirmedWhatsAppText`
- `uploadPackingPhoto`, `PACKING_PHOTO_BUCKET`, `PACKING_PHOTO_PATH_PREFIX`

Still **only** mutate status via `transitionOrderStatus` / wrappers from AGENT-01.

---

## 6. Known gaps / blockers

1. **Migration must be applied** (AGENT-01 SQL) or list/create will error — UI surfaces a hint.
2. **Admin role** not separately enforced beyond login (mirrors existing `/admin/*` inventory pattern). Tighten later if needed.
3. **Public `/o/{code}`** not built (AGENT-05) — tracking URL is absolute and works in WA; page may 404 until AGENT-05.
4. **Packing / Prepare drop / Share link** deferred (AGENT-03 / AGENT-04).
5. Phone blur is lookup-only (no orphan creates); create still upserts customer.

---

## 7. How to smoke-test

1. Apply AGENT-01 migration if not already; confirm `stores.store_code = 'TAY'`.
2. `npm install` → `./node_modules/.bin/tsc --noEmit -p tsconfig.json`
3. `CI=true npm test -- --watchAll=false --testPathPattern="statusMachine|phone"`
4. Admin login → **Orders** → **New order**
5. Create order A: name Ahmad, phone `012-3456789`, store Games & Latte, sale month current Dec, optional photo → lands in packing; batch e.g. `DEC26TAY`
6. Create order B: different week same month (same sale month field) → **same** `monthly_batch_code`
7. Detail: status history shows `confirmed` then `packing`; photo present does **not** show Packed
8. **WhatsApp Web** opens with text + `https://www.cycollects.com/o/{code}` (no QR image)
9. Logged-out visit to `/admin/orders/new` → redirect login

---

## 8. Acceptance checklist (AGENT-02)

- [x] Admin-gated create / list / detail UI  
- [x] Customer reuse-by-phone  
- [x] Packing photo upload + display  
- [x] WA Web text + tracking URL  
- [x] Same calendar month → same monthly batch  
- [x] Photo ≠ status packed  
- [x] Strict TS  
- [x] Handoff written  

*End AGENT-02 · 2026-12-03*
