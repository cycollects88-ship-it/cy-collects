# Demo mock data — Games & Latte (GAL) / DEC26GAL

**Seeded:** 2026-12-10  
**Store:** Games & Latte (`GAL`, Brunei)  
**SQL source:** `supabase/migrations/20261210000000_dec26gal_demo_seed.sql`  
**Remote:** Applied via Supabase migration `dec26gal_demo_seed` on project `qftqfsyhawydbfhjlqce`.

Legacy smoke data (`SMOKE01`, closed batch `MAR26TAY`) is **unchanged**.

---

## Batch and scanner

| Field | Value |
| --- | --- |
| Batch code (stickers) | `DEC26GAL` |
| Sale month | `2026-12` |
| Batch UUID (admin URLs) | `aae0e16a-1221-490e-8757-25372a7d9695` |
| Scanner token | `demo_dec26gal_scanner_cy2026` |
| Batch link state | **Open** (`closed_at` null; 8 orders still not collected) |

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

## Re-run seed

From repo root (linked Supabase CLI):

```bash
supabase db push
```

Or paste **`supabase/migrations/20261210000000_dec26gal_demo_seed.sql`** into the SQL Editor. The script deletes prior `CYDEMO*` orders and demo customers, then re-inserts. Safe to run multiple times.

---

## Quick verification SQL

```sql
SELECT status::text, code FROM ops_orders WHERE code LIKE 'CYDEMO%' ORDER BY status, code;
SELECT code, packing_photo_ref IS NOT NULL AND length(packing_photo_ref) > 0 AS has_packing_photo
  FROM ops_orders WHERE code LIKE 'CYDEMO%' ORDER BY code;
SELECT monthly_batch_code, scanner_token, closed_at FROM monthly_batches WHERE monthly_batch_code = 'DEC26GAL';
SELECT public.get_batch_by_scanner_token('demo_dec26gal_scanner_cy2026');
```