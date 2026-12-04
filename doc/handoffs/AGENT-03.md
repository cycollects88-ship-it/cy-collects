# AGENT-03 Handoff — Packing page + stickers

**Date:** 2026-12-03  
**Status:** Complete (packing UI + sticker print; requires AGENT-01 migration + AGENT-02 orders)  
**Prerequisites:** `doc/handoffs/AGENT-01.md`, `doc/handoffs/AGENT-02.md`  
**Next:** AGENT-04 Drop / monthly batch (Prepare drop + Share link + unpackeds gate UI)

---

## 1. Files touched

| Path | Purpose |
| --- | --- |
| `src/ops/packingProgress.ts` | Packed X of N, unpackeds filter, `listUnpackedsInBatch` |
| `src/ops/packingProgress.test.ts` | Progress + sticker identity unit tests |
| `src/ops/markPacked.ts` | `markOrderPacked` / `markOrdersPacked` → `transitionOrderStatus` |
| `src/ops/sticker.ts` | Sticker identity (brand + code + batch + tracking URL) |
| `src/ops/qrDataUrl.ts` | QR PNG data URL via `qrcode` |
| `src/ops/index.ts` | Re-exports for AGENT-03 helpers |
| `src/admin/components/OrderSticker.tsx` | Thermal-friendly sticker cell |
| `src/admin/styles/sticker-print.css` | Print stylesheet + Outfit/Syne |
| `src/admin/pages/BatchPackingPage.tsx` | Print-first + one-by-one / bulk / partial bulk |
| `src/admin/pages/StickerPrintPage.tsx` | Print-all / remaining / single-order stickers |
| `src/admin/pages/OrdersPage.tsx` | Batch cards with Packed X of N + Packing / Print links |
| `src/admin/pages/OrderDetailPage.tsx` | Live Print sticker + Packing page links |
| `src/admin/components/AdminLayout.tsx` | `/admin/batches*` highlights Orders nav |
| `src/App.tsx` | Packing + stickers routes |
| `package.json` / `package-lock.json` | Dependency: `qrcode` (+ `@types/qrcode`) |

**Schema / migrations:** none (uses AGENT-01 tables only).

---

## 2. Routes added

| Route | Gate | Purpose |
| --- | --- | --- |
| `/admin/batches/:batchId/packing` | `ProtectedRoute` + AdminLayout | Packing page — print stickers step, then Mark packed modes |
| `/admin/batches/:batchId/stickers` | same | Sticker print sheet (`?scope=all\|remaining` or `?orderId=`) |

Entry points:

- Orders list → monthly batch card → **Packing** / **Print stickers**
- Order detail → **Print sticker** / **Packing page**

---

## 3. Behaviour (product rules obeyed)

1. **Print first:** Packing page step 1 offers **Print all** and **Print remaining** (remaining = status still `packing`). Seller can continue to Mark packed without finishing print.
2. **Mark packed:** `packing` → `packed` only via `transitionOrderStatus` (StatusEvent per order). Notes distinguish one-by-one / bulk / partial bulk.
3. **Modes:** one-by-one (single order focus + skip), bulk (all remaining), partial bulk (multi-select subset).
4. **Multi-session:** progress is order status in DB; reload resumes unpackeds; “Packed X of N — Y left” on packing page + orders batch cards.
5. **Sticker:** brand `CY Collects` + large order code + monthly batch code + QR encoding absolute `https://www.cycollects.com/o/{code}`. **No** customer name / items / store badge.
6. Packing photo never flips status to packed (unchanged from AGENT-02).

**Out of scope (AGENT-04):** Prepare drop / Mark ready, Share store link, unpackeds warn UI. Helper `listUnpackedsInBatch` is exported for that gate.

---

## 4. Helpers exported (additive)

From `src/ops`:

| Export | Use |
| --- | --- |
| `markOrderPacked` / `markOrdersPacked` | Packing page Mark packed |
| `computePackingProgress` / `fetchBatchPackingProgress` / `formatPackedProgressLabel` | Packed X of N |
| `isStatusPackedOrBeyond` / `isStatusUnpackeds` | Filters |
| `listUnpackedsInBatch` | AGENT-04 unpackeds gate input |
| `buildStickerIdentity` / `STICKER_BRAND_NAME` / `isStickerPrintScope` | Sticker fields |
| `buildQrDataUrl` | QR for stickers / Ready UI later |

Still **only** mutate status via `transitionOrderStatus` / wrappers.

---

## 5. Known gaps / blockers

1. **Migration must be applied** (AGENT-01) or packing/list queries fail.
2. **Prepare drop / Share link / unpackeds warn** not built (AGENT-04).
3. **Public `/o/{code}`** still AGENT-05 — QR targets production URL that may 404 until then.
4. Sticker print uses browser `window.print()` + CSS; thermal printer quirks may need CY device smoke.
5. Outfit/Syne loaded in sticker CSS import; rest of admin still uses existing stacks.

---

## 6. How to smoke-test

1. Apply AGENT-01 migration; create ≥3 orders in same month/store via `/admin/orders/new` (status packing).
2. `./node_modules/.bin/tsc --noEmit -p tsconfig.json`
3. `CI=true npm test -- --watchAll=false --testPathPattern="statusMachine|phone|packingProgress"`
4. Orders → batch card shows **Packed 0 of N** → **Packing**
5. Step 1: **Print all** / **Print remaining** → Print dialog; sticker shows brand, large code, batch id (e.g. `DEC26TAY`), QR only
6. Step 2 one-by-one: Mark packed one order → StatusEvent packing→packed; progress updates
7. Leave page, reopen same `/admin/batches/{id}/packing` → remaining unpackeds still listed (multi-session)
8. Partial bulk: select 2 → Mark packed; Bulk: Mark packed all remaining
9. Order detail **Print sticker** opens single-sticker sheet
10. Confirm sticker has **no** customer name / items / store badge

---

## 7. Acceptance checklist (AGENT-03)

- [x] Packing page with print-first step + three modes + multi-session  
- [x] Sticker print view / CSS suitable for phone/thermal  
- [x] Batch progress “Packed X of N” on packing + orders batch cards  
- [x] Print-all / print remaining before Mark packed flow  
- [x] One-by-one, bulk, and partial bulk all work  
- [x] Reload mid-batch resumes correctly  
- [x] Sticker omits name / items / store badge; includes batch id + QR URL  
- [x] Each Mark packed writes StatusEvent  
- [x] Strict TS; double quotes; JSDoc  
- [x] Handoff written  

*End AGENT-03 · 2026-12-03*
