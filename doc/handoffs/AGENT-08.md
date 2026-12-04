# AGENT-08 Handoff — Guest→account phone link + polish

**Date:** 2026-12-03  
**Status:** Complete (UI + RPCs + helpers; requires AGENT-01 tables + this migration applied remotely)  
**Prerequisites:** `doc/handoffs/AGENT-05.md` (tracking + soft signup A); AGENT-01 customer model; AGENT-06 store scanner for batch closed copy  
**Parallel note:** Did **not** rewrite AGENT-07 settings / overdue modules — only consumed existing ops barrel exports where present

---

## 1. Files touched

| Path | Purpose |
| --- | --- |
| `supabase/migrations/20261203000300_guest_phone_attach.sql` | `attach_guest_customer_by_phone`, `list_linked_customer_orders`, self-read RLS |
| `src/database.types.ts` / `database.types.ts` | RPC typings |
| `src/ops/guestAttach.ts` | Client attach + linked-order list + soft-signup register path |
| `src/ops/guestAttach.test.ts` | Path / copy unit smoke |
| `src/ops/emptyCopy.ts` | Shared empty / error copy (seller, packing, tracking, batch) |
| `src/ops/index.ts` | Additive re-exports (kept AGENT-07 overdue/settings exports) |
| `src/tracking/ThankYouShell.tsx` | SVG stroke write-on “Thank you” (customer only) |
| `src/tracking/SoftSignupCard.tsx` | Register deep-link with `?from=tracking&code=` |
| `src/index.css` | Staggered stroke-dashoffset + reduced-motion |
| `src/pages/RegisterPage.tsx` | Required MY phone; soft-signup banner; post-signup attach |
| `src/pages/ProfilePage.tsx` | Phone normalize + attach; **Saved pickup orders** list |
| `src/contexts/AuthContext.tsx` | Auto attach when session user has `phone_number` metadata |
| `src/pages/OrderTrackingPage.tsx` | Soft signup passes order code; tracking empty copy |
| `src/pages/BatchScannerPage.tsx` | Invalid / load / closed link copy |
| `src/admin/pages/OrdersPage.tsx` | Seller empty-state copy |
| `src/admin/pages/BatchPackingPage.tsx` | All-packed + batch-not-found copy (removed stale AGENT-04 note) |
| `src/admin/pages/BatchDropPage.tsx` | Batch-not-found copy |
| `src/admin/pages/OrderCreatePage.tsx` | Phone blur hint shows guest vs account-linked |
| `doc/handoffs/AGENT-08.md` | This handoff |

**Not touched intentionally:** AGENT-07 settings/overdue implementation files; store scanner success (stays simple — no handwriting); status machine writer.

---

## 2. Schema / migrations

**File:** `supabase/migrations/20261203000300_guest_phone_attach.sql`

| RPC | Audience | Behaviour |
| --- | --- | --- |
| `attach_guest_customer_by_phone(p_phone text) → jsonb` | authenticated | Phone-only match. Links guest `ops_customers.auth_user_id` to `auth.uid()`. Creates linked customer row if none. Relinks orders with same `customer_phone`. **Refuses** if phone already owned by another auth user (`phone_owned`). |
| `list_linked_customer_orders() → jsonb` | authenticated | Orders where customer `auth_user_id = auth.uid()` (code, status, batch, store, tracking path) |

**RLS:** `ops_customers_self_read` + `ops_orders_self_read` for linked customer SELECT (profile list; RPCs remain the primary path).

### How Stanley applies

1. Apply AGENT-01 (+ AGENT-05/06 as needed) first.
2. Supabase SQL Editor → run `20261203000300_guest_phone_attach.sql`.
3. Smoke:

```sql
-- As an authenticated user (SQL editor service role can call with set request.jwt… or test via app):
SELECT public.attach_guest_customer_by_phone('60123456789');
SELECT public.list_linked_customer_orders();
```

---

## 3. Routes added

None new. Hardened existing:

| Route | Change |
| --- | --- |
| `/register` | Required Malaysian phone; soft-signup query `?from=tracking&code=` |
| `/o/:code` | Soft signup → register with code; thank-you handwriting complete |
| `/profile` | Saved pickup orders after phone attach |
| `/batch/:token` | Polished invalid / closed copy only |

---

## 4. Helpers exported

From `src/ops`:

| Export | Use |
| --- | --- |
| `attachGuestOrdersByPhone` | Link guest history by phone (idempotent for self) |
| `listLinkedCustomerOrders` | Account order list |
| `describeGuestAttachError` | Register / profile copy |
| `buildSoftSignupRegisterPath` | Soft signup A → `/register?from=tracking…` |
| `SELLER_ORDERS_EMPTY` / `PACKING_ALL_PACKED` / `BATCH_NOT_FOUND` / `TRACKING_*` / `BATCH_LINK_*` | Shared empty/error copy |
| `formatBatchLinkClosedBody` | Closed scanner body with batch code |

**Match key (LOCKED):** phone only (normalized MY via `normalizeMalaysiaPhone`).

---

## 5. UX behaviour (locked)

1. Soft signup card A still dismissible; tracking works without account.
2. Create account deep-links register with tracking context; phone required on signup.
3. On signup/login/profile phone save: attach guest `ops_customers` (+ matching orders) by phone.
4. Mismatched / other-owned phone → **does not steal** (`phone_owned`).
5. Profile **Saved pickup orders** lists linked ops orders (Track → `/o/{code}`).
6. Customer collected view: branded thank-you + SVG handwriting write-on (prefers-reduced-motion respected).
7. Store scanner success unchanged — **no** branded thank-you / **no** handwriting.

---

## 6. Known gaps / blockers for Stanley

1. **RPC migration must be applied** remotely or attach / linked list will fail.
2. Email-confirm flows: attach runs when a session exists (immediate signup) and again when the user signs in with `phone_number` metadata.
3. Logo generation still open / later (out of scope).
4. Dual-confirm revisit with CY remains meeting-only — not reopened.

---

## 7. How to smoke-test

1. Apply AGENT-01 + AGENT-08 SQL (and AGENT-05/06 for full E2E).
2. `./node_modules/.bin/tsc --noEmit -p tsconfig.json`
3. `CI=true npm test -- --watchAll=false --testPathPattern="guestAttach|phone|publicTracking|batchScanner|statusMachine"`
4. Create guest order (admin) with phone `012-3456789` → open `/o/{code}` logged out → dismiss soft signup → tracking still works.
5. Soft signup → Create account → register with **same** phone → verify/sign in → Profile shows that order under Saved pickup orders.
6. Register / profile with a **different** phone that another account already owns → `phone_owned` / no steal.
7. Advance order to collected (store Confirm) → `/o/{code}` shows branded thank-you with stroke write-on (not on `/batch/{token}`).
8. Open invalid `/o/xxxx` and `/batch/bad` → polished empty/error copy; closed batch → closed copy.

---

## 8. Vertical-slice smoke (AGENT-01…08)

1. Admin create two same-month orders → one monthly batch id  
2. Packing photo (≠ packed) → Packing Mark packed → Prepare drop → Share store link  
3. `/batch/{token}` scan → Confirm below → simple store success  
4. `/o/{code}` → Collected + branded thank-you handwriting  
5. Soft signup / register with guest phone → orders appear on Profile  
6. StatusEvent history intact for each transition  

---

## 9. Acceptance checklist (AGENT-08)

- [x] Phone attach on signup / session / profile path  
- [x] Soft signup → register wiring (dismissible still)  
- [x] Empty/error states: seller list, packing, batch closed, invalid `/o`, invalid `/batch`  
- [x] Thank-you handwriting complete (customer only)  
- [x] Guest order later signup with same phone appears under account  
- [x] Mismatched / owned phone does not steal orders  
- [x] Strict TS; double quotes; JSDoc  
- [x] Handoff written  

*End AGENT-08 · 2026-12-03*
