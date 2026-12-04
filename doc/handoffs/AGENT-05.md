# AGENT-05 Handoff — Public tracking `/o/{code}`

**Date:** 2026-12-03  
**Status:** Complete (UI + RPCs + helpers; requires AGENT-01 tables + this migration applied remotely)  
**Prerequisites:** `doc/handoffs/AGENT-01.md`, `doc/handoffs/AGENT-02.md`  
**Next:** AGENT-06 store scanner (prefer after this); AGENT-08 phone attach + thank-you handwriting polish

---

## 1. Files touched

| Path | Purpose |
| --- | --- |
| `supabase/migrations/20261203000100_public_tracking_rpc.sql` | `get_order_by_tracking_code`, `record_customer_packing_photo_confirm` |
| `src/database.types.ts` | RPC function typings |
| `database.types.ts` | Synced RPC typings |
| `src/ops/publicTracking.ts` | Fetch / soft-confirm / soft-signup storage helpers |
| `src/ops/publicTracking.test.ts` | Pickup format + Packed label smoke |
| `src/ops/index.ts` | Re-exports (additive; kept AGENT-03 exports intact) |
| `src/tracking/brand.ts` | §2.8 brand tokens |
| `src/tracking/TrackingQrCode.tsx` | Large Ready QR (reuses `buildQrDataUrl`) |
| `src/tracking/StatusStepper.tsx` | Confirmed → Collected labels (honest Packed) |
| `src/tracking/SoftSignupCard.tsx` | Dismissible soft signup A → `/register` |
| `src/tracking/ThankYouShell.tsx` | Branded thank-you + handwriting **stub** |
| `src/pages/OrderTrackingPage.tsx` | Public `/o/:code` page (poll, QR, soft confirm) |
| `src/App.tsx` | Route `/o/:code` only (no change to AGENT-03 packing routes) |
| `public/index.html` | Outfit + Syne fonts; title/theme |
| `src/index.css` | Thank-you stroke write-on stub animation |
| `tailwind.config.js` | `cy.*` colors + Outfit/Syne font families |
| `package.json` / lock | `qrcode` + `@types/qrcode` (shared with AGENT-03 stickers) |

**Not touched intentionally:** seller packing pages, sticker print, admin order CRUD, status machine writer.

---

## 2. Schema / migrations

**File:** `supabase/migrations/20261203000100_public_tracking_rpc.sql`

| RPC | Audience | Behaviour |
| --- | --- | --- |
| `get_order_by_tracking_code(p_code text) → jsonb` | anon + authenticated | Exact code (case-insensitive); returns public-safe fields only (no phone / notes / name) |
| `record_customer_packing_photo_confirm(p_code text) → jsonb` | anon + authenticated | Sets `customer_confirm_at` when status is **`ready` only**; **does not** change status; **no `awaiting_confirm`** |

### How Stanley applies

1. Apply AGENT-01 migration first if not already.
2. Supabase SQL Editor → run `20261203000100_public_tracking_rpc.sql`.
3. Smoke:

```sql
SELECT public.get_order_by_tracking_code('A7K2'); -- null or payload
-- After a Ready order exists:
SELECT public.record_customer_packing_photo_confirm('A7K2');
```

---

## 3. Routes added

| Route | Gate | Purpose |
| --- | --- | --- |
| `/o/:code` | **None** (public) | Customer tracking — no storefront Layout chrome |

Production URL shape: `https://www.cycollects.com/o/{code}` (via `buildTrackingUrl`).

---

## 4. Helpers exported for AGENT-06 / AGENT-08

From `src/ops`:

| Export | Use |
| --- | --- |
| `fetchPublicTrackingOrder` | Load public payload via RPC |
| `recordCustomerPackingPhotoConfirm` | Soft packing-photo verify (status stays `ready`) |
| `formatPickupLocation` | Store name · location · country |
| `readSoftSignupDismissed` / `writeSoftSignupDismissed` | Soft signup A persistence |
| `TRACKING_POLL_INTERVAL_MS` | `5000` — live-ish poll |
| `PublicTrackingOrder` / `SoftConfirmResult` | Types |

**QR:** Tracking page uses existing AGENT-03 `buildQrDataUrl` — do not invent a second generator.

### Dual-confirm architecture (for AGENT-06)

- v1: **store Confirm** → `collected` is authoritative (`collect_confirm_mode = store_only`).
- Soft confirm only writes `customer_confirm_at`.
- Payload includes `collect_confirm_mode` so AGENT-06 can later require both without rewriting soft confirm.
- Optional future: store scanner may expose a UI “scanned” signal; customer page currently offers soft confirm as a Ready-state action (no scanned column in schema yet).

---

## 5. UX behaviour (locked)

- No login required.
- Shows: brand, order code, monthly batch id, status stepper (Confirmed · Packing · Packed · Ready for pickup · Collected), pickup store, packing photo.
- **No line items.**
- Honest **Packed** when status is `packed`.
- When **`ready`:** large QR + “Show this at the counter” + batch id; path to soft packing-photo confirm + **Show QR again**.
- Status stays **`ready`** until store Confirm → **`collected`**.
- When **`collected`:** branded thank-you shell + handwriting SVG stub (AGENT-08 polish OK).
- Soft signup card **A**: dismissible; links to `/register`; dismiss persists in `localStorage`.
- Poll every 5s until collected; Refresh button; silent poll keeps last good payload on transient errors.

---

## 6. Known gaps / blockers for Stanley

1. **RPC migration must be applied** remotely or `/o/{code}` will error / return empty.
2. **Thank-you handwriting** is a CSS/SVG text stroke stub — full path polish is AGENT-08.
3. **Soft signup → phone attach** not implemented (AGENT-08); card only deep-links Register.
4. **No server-side “scanned” flag** yet — soft confirm is customer-initiated while Ready (optional UI; status unchanged).
5. Shared `App.tsx` also has AGENT-03 packing routes — only `/o/:code` was added by this agent.

---

## 7. How to smoke-test

1. Apply AGENT-01 + AGENT-05 SQL migrations.
2. `./node_modules/.bin/tsc --noEmit -p tsconfig.json`
3. `CI=true npm test -- --watchAll=false --testPathPattern="statusMachine|phone|publicTracking"`
4. Create an order (admin) → open `/o/{code}` logged out → see packing / photo / batch id.
5. Advance order to `packed` (packing page) → refresh tracking → label **Packed**.
6. Mark ready (when AGENT-04 exists) or SQL-update to `ready` → large QR + batch id + soft confirm path → Show QR again.
7. Soft confirm → `customer_confirm_at` set; status still **Ready for pickup**.
8. Set status to `collected` (or store Confirm later) → branded thank-you shell appears on poll/refresh.
9. Dismiss soft signup → refresh → card stays hidden.

---

## 8. Acceptance checklist (AGENT-05)

- [x] `/o/:code` page with statuses + photo + Ready QR + batch id  
- [x] Soft confirm + show QR again path  
- [x] Thank-you shell (+ handwriting stub)  
- [x] Soft signup dismissible card A  
- [x] Works without login  
- [x] No item list  
- [x] Poll updates status  
- [x] No `awaiting_confirm`  
- [x] Strict TS  
- [x] Handoff written  

*End AGENT-05 · 2026-12-03*
