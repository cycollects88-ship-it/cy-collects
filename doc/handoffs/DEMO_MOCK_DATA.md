# Demo mock data — Games & Latte (GAL) / DEC26GAL

**Seeded:** 2026-12-10  
**Store:** Games & Latte (`GAL`, Brunei)  
**SQL source:** `supabase/migrations/20261210000000_dec26gal_demo_seed.sql`  
**Remote:** Applied via Supabase migration `dec26gal_demo_seed` on project `qftqfsyhawydbfhjlqce`.

Public tracking on localhost (2026-12-23): `CYDEMO01`–`CYDEMO10` already return **Order not found**. `SMOKE01` is still **collected** on batch `MAR26TAY`. Scanner `/batch/smoke_batch_token_mar26tay_e2e01` shows **1 of 1** collected. Scanner `/batch/demo_dec26gal_scanner_cy2026` is still open with **2** orders (`R86Y5J` collected, `L44S5W` ready).

---

## Remove all mock / demo ops data

Paste **`supabase/scripts/delete_demo_ops_data.sql`** into the Supabase SQL Editor and Run.

1. Open [Supabase Dashboard](https://supabase.com/dashboard) → project `qftqfsyhawydbfhjlqce`.
2. **SQL Editor** → New query.
3. Paste the full contents of `supabase/scripts/delete_demo_ops_data.sql`.
4. Run. Read the verification `SELECT`s at the bottom of the result.

The script is idempotent. It deletes:

- `CYDEMO01`–`CYDEMO10` (if any remain), their `status_events`, and the ten demo customer phones from the seed
- `SMOKE01` and its `status_events`, plus **Smoke Test Customer** when that customer has no remaining orders
- demo packing-photo files under `media/ops/packing-photos/` whose names start with `cydemo` or `smoke01`
- batch `MAR26TAY` when it has no remaining orders and still uses scanner token `smoke_batch_token_mar26tay_e2e01`
- batch `DEC26GAL` only when it has **no remaining orders** and still uses scanner token `demo_dec26gal_scanner_cy2026`

It leaves:

- store **Games & Latte** (`GAL`) and `seller_settings`
- any order that is not `CYDEMO*` or clearly-smoke `SMOKE01`
- batch `DEC26GAL` and `/batch/demo_dec26gal_scanner_cy2026` while `R86Y5J` or `L44S5W` (or any other real order) still belong to that batch
- the **Stanley ng** / `013-9968817` customer row

Older scripts `delete_cydemo_orders.sql` and `delete_dec26gal_demo_orders.sql` only remove the CYDEMO seed. Use `delete_demo_ops_data.sql` for the full mock cleanup.

Re-seed later with `supabase/migrations/20261210000000_dec26gal_demo_seed.sql` if you need the walkthrough data again.

---

## Batch and scanner

| Field | Value |
| --- | --- |
| Batch code (stickers) | `DEC26GAL` |
| Sale month | `2026-12` |
| Batch UUID (admin URLs) | `aae0e16a-1221-490e-8757-25372a7d9695` |
| Scanner token | `demo_dec26gal_scanner_cy2026` |
| Batch link state | **Open** as of 2026-12-23 (`closed_at` null; scanner showed 1 collected + 1 ready) |

**Scanner (store helper, no login)**

- Local: `http://localhost:3000/batch/demo_dec26gal_scanner_cy2026`
- Production: `https://www.cycollects.com/batch/demo_dec26gal_scanner_cy2026`

Use **Ready** orders `CYDEMO07` or `CYDEMO08` for a live Confirm handoff during the demo.

---

## Orders by status (10 total)

| Status | Codes | Example customer |
| --- | --- | --- |
| confirmed | `CYDEMO01`, `CYDEMO02` | Haji Ahmad; Siti Aminah |
| packing | `CYDEMO03`, `CYDEMO04` | Mohammad Firdaus; Dayang Nurul |
| packed | `CYDEMO05`, `CYDEMO06` | Pengiran Wafi; Norazizah |
| ready | `CYDEMO07`, `CYDEMO08` | Abdul Aziz; Khairunnisa |
| collected | `CYDEMO09`, `CYDEMO10` | Daniel Chong; Grace Lim |

Each order has a full `status_events` chain (30 events total). Collected rows include `store_confirm_at` and a final `ready → collected` event with `actor_type = batch`.

**Order photo:** All `CYDEMO01` through `CYDEMO10` have `packing_photo_ref` set (same stock image per order). Bucket `media`, path prefix `ops/packing-photos/{code}-{timestamp}-{random}.jpg` (matches `src/ops/packingPhoto.ts`). Local source copy: `doc/assets/demo-packing-photo.jpg`. Re-upload helper: `node tmp/upload-demo-packing-photos.mjs` (after re-seed clears refs).

---

## Customer tracking URLs

Pattern: `/o/{code}` (tracking key equals code).

| Code | Local | Production |
| --- | --- | --- |
| confirmed | `http://localhost:3000/o/CYDEMO01` | `https://www.cycollects.com/o/CYDEMO01` |
| packing | `http://localhost:3000/o/CYDEMO03` | `https://www.cycollects.com/o/CYDEMO03` |
| packed | `http://localhost:3000/o/CYDEMO05` | `https://www.cycollects.com/o/CYDEMO05` |
| ready (QR + soft confirm) | `http://localhost:3000/o/CYDEMO07` | `https://www.cycollects.com/o/CYDEMO07` |
| collected (thank-you) | `http://localhost:3000/o/CYDEMO09` | `https://www.cycollects.com/o/CYDEMO09` |

---

## Suggested demo walkthrough (Chong Yao)

1. **Login** — Use your existing **admin** account (same as today). No new passwords in this doc.

2. **Admin orders list** — `/admin/orders`  
   Filter or scan for `CYDEMO*`; show several statuses in one batch.

3. **Confirmed → packing** — Open `CYDEMO01`, start packing (or show `CYDEMO03` already in packing).

4. **Packing board** — `/admin/batches/aae0e16a-1221-490e-8757-25372a7d9695/packing`  
   Progress counts, mark packed, stickers link. Batch subtitle should read **`DEC26GAL`**.

5. **Stickers** — `/admin/batches/aae0e16a-1221-490e-8757-25372a7d9695/stickers`  
   Preview sticker: brand, order code, **`DEC26GAL`**, QR to `/o/{code}`.

6. **Order photo on tracking** — Customer `/o/CYDEMO07` (or any `CYDEMO*`) shows the attached order photo; admin order detail shows the same URL.

7. **Prepare drop** — `/admin/batches/.../drop`  
   Show packed → ready; point at `CYDEMO07` / `CYDEMO08` already ready.

8. **Share store link** — Copy batch URL from drop/share UI, or use scanner path above.

9. **Customer phone** — Incognito `/o/CYDEMO07`: timeline, Ready state, QR. `/o/CYDEMO09`: collected thank-you.

10. **Store scanner** — Incognito `/batch/demo_dec26gal_scanner_cy2026`  
    Enter `CYDEMO07` or scan QR → Confirm → Collected message.

---

## Remove leftover non-demo test orders

`R86Y5J` and `L44S5W` are **not** part of the CYDEMO / SMOKE seed. `delete_demo_ops_data.sql` leaves them, and therefore also leaves batch `DEC26GAL` while they remain.

If those two orders should go as well, run **`supabase/scripts/delete_remaining_test_orders.sql`** after (or before) the mock cleanup. After `DEC26GAL` has no remaining orders, re-run **`delete_demo_ops_data.sql`** to drop the empty demo batch and its scanner token.

## Re-run seed

From repo root (linked Supabase CLI):

```bash
supabase db push
```

Or paste **`supabase/migrations/20261210000000_dec26gal_demo_seed.sql`** into the SQL Editor. The script deletes prior `CYDEMO*` orders and demo customers, then re-inserts. Safe to run multiple times.

---

## Quick verification SQL

```sql
SELECT status::text, code FROM ops_orders WHERE code LIKE 'CYDEMO%' OR code = 'SMOKE01' ORDER BY status, code;
SELECT monthly_batch_code, scanner_token, closed_at FROM monthly_batches WHERE monthly_batch_code IN ('DEC26GAL', 'MAR26TAY');
SELECT public.get_batch_by_scanner_token('demo_dec26gal_scanner_cy2026');
SELECT public.get_batch_by_scanner_token('smoke_batch_token_mar26tay_e2e01');
SELECT public.get_order_by_tracking_code('SMOKE01');
SELECT public.get_order_by_tracking_code('CYDEMO01');
```