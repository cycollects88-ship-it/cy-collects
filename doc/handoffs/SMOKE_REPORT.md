# Smoke Report — Order Tracking Ops (AGENT-01…08)

**Date:** 2026-12-04  
**Workspace:** `/Users/stanleyng/Documents/GitHub/cy-collects`  
**Project:** `qftqfsyhawydbfhjlqce` (CY Collects, `ap-southeast-1`)  
**Companion QC:** `doc/handoffs/QC_REPORT.md`  
**Verdict:** **API/SQL live smoke PASS** after restore + migrations. Full browser UI E2E not run — manual clicks listed below.

---

## Environment

| Check | Result |
| --- | --- |
| Supabase project status | Was **INACTIVE** → `restore_project` → **ACTIVE_HEALTHY** |
| `.env` `REACT_APP_SUPABASE_URL` | **present** (host `qftqfsyhawydbfhjlqce.supabase.co`) |
| `.env` `REACT_APP_SUPABASE_ANON_KEY` | **present** (not printed) |
| DNS / REST reachability | **PASS** |
| Browser UI (`npm start`) | **not run** this session |

---

## Part A — Migrations (Supabase MCP `apply_migration`)

Applied **in order** via `plugin-supabase-supabase`. Prior `list_migrations` was empty (fresh after restore).

| # | File | MCP name | Result |
| --- | --- | --- | --- |
| 1 | `supabase/migrations/20261203000000_order_tracking_ops.sql` | `order_tracking_ops` | **APPLIED** |
| 2 | `supabase/migrations/20261203000100_public_tracking_rpc.sql` | `public_tracking_rpc` | **APPLIED** |
| 3 | `supabase/migrations/20261203000200_batch_scanner_rpc.sql` | `batch_scanner_rpc` | **APPLIED** |
| 4 | `supabase/migrations/20261203000300_guest_phone_attach.sql` | `guest_phone_attach` | **APPLIED** |

`list_migrations` after apply:

- `20261204083518` — `order_tracking_ops`
- `20261204083525` — `public_tracking_rpc`
- `20261204083528` — `batch_scanner_rpc`
- `20261204083530` — `guest_phone_attach`

### Post-apply verification

| Check | Result |
| --- | --- |
| Tables `stores`, `monthly_batches`, `ops_customers`, `ops_orders`, `status_events`, `seller_settings` | **present**, RLS **enabled** |
| Seed store `TAY` / Games & Latte | **present** |
| `seller_settings.overdue_threshold_days = 30`, `collect_confirm_mode = store_only` | **PASS** |
| RPCs: `get_order_by_tracking_code`, `record_customer_packing_photo_confirm`, `get_batch_by_scanner_token`, `get_batch_order_for_scan`, `confirm_batch_order_collected`, `attach_guest_customer_by_phone`, `list_linked_customer_orders`, `is_ops_seller` | **all present** |

### Media storage (packing photos)

| Check | Result |
| --- | --- |
| Bucket `media` | **exists**, `public = true` |
| Policies on `storage.objects` | authenticated **SELECT / INSERT / UPDATE / DELETE** when `bucket_id = 'media'` |
| Path convention (app) | `ops/packing-photos/` (AGENT-02) — bucket + auth policies OK; no extra path ACL required for smoke |

**Note (pre-existing, not introduced by ops migrations):** legacy tables `categories`, `products`, `want_to_buy`, `user_details`, `services`, `carts` still have **RLS disabled**. Ops tables are fine. Do not blindly enable RLS on legacy tables without policies.

---

## Part B — E2E smoke (API/SQL path)

Seeded seller journey via SQL (service role), then exercised customer + store via **anon REST RPC** (`/rest/v1/rpc/...`).

### Retest identifiers

| Item | Value |
| --- | --- |
| Tracking code | `SMOKE01` |
| Public path | `/o/SMOKE01` |
| Batch code | `MAR26TAY` |
| Batch scanner token | `smoke_batch_token_mar26tay_e2e01` |
| Scanner path | `/batch/smoke_batch_token_mar26tay_e2e01` |
| Order id | `7f302ffd-c36c-4e84-9870-87d0204fede0` |
| Post-smoke state | **collected**; batch **closed** (`closed_at` set) |

> For another Confirm retest, seed a new Ready order on an open batch (or reopen batch + reset order). Current token returns closed after collect.

### Pass/fail table

| Step | Path | Result |
| --- | --- | --- |
| Env URL + anon key present | `.env` | **PASS** |
| A — create customer + order | SQL insert `ops_customers` + `monthly_batches` + `ops_orders` | **PASS** |
| A — packing photo | skipped (optional); bucket ready | **N/A** (infra OK) |
| A — confirmed → packing → packed → ready + `ready_at_drop` | SQL + `status_events` | **PASS** |
| A — batch token available | `smoke_batch_token_mar26tay_e2e01` | **PASS** |
| B — `get_order_by_tracking_code('SMOKE01')` | anon REST | **PASS** (`ready` → later `collected`) |
| B — soft packing-photo confirm | `record_customer_packing_photo_confirm` | **PASS** (`ok`, status stayed `ready`) |
| B — browser `/o/{code}` | UI | **SKIP** (manual) |
| C — `get_batch_by_scanner_token` | anon REST | **PASS** (`ready_count=1`) |
| C — `get_batch_order_for_scan` | anon REST | **PASS** (status still `ready`) |
| C — `confirm_batch_order_collected` | anon REST | **PASS** → `collected`, batch closed |
| C — StatusEvents | SQL | **PASS** — final row `ready→collected`, `actor_type=batch`, note `Store Confirm handoff` |
| Soft — overdue settings row | SQL | **PASS** (`30` / `store_only`) |
| Soft — `attach_guest_customer_by_phone` exists | anon call | **PASS** (returns `not_authenticated` as expected without session) |
| Soft — browser admin / scanner UI | UI | **SKIP** (manual) |

### StatusEvents chain for `SMOKE01`

| from | to | actor | note |
| --- | --- | --- | --- |
| (null) | confirmed | seller | seed confirmed |
| confirmed | packing | seller | start packing |
| packing | packed | seller | mark packed |
| packed | ready | seller | prepare drop |
| ready | collected | batch | Store Confirm handoff |

---

## Manual UI clicks (Stanley)

Migrations + RPCs are proven. Remaining browser-only checks:

1. `npm start` → login admin → `/admin/orders` → Create order (optional photo from `media`)  
2. Packing board → Mark packed → Prepare drop → copy batch link  
3. Incognito `/o/{code}` — status timeline, Ready QR, soft confirm, later thank-you when Collected  
4. Incognito `/batch/{token}` — scan/manual code → Confirm → “Handoff recorded — Collected.”  
5. Settings → overdue threshold; signup with same phone → Profile / guest attach

---

## Blockers / notes

1. **None for RPC smoke** — migrations applied; journeys A (SQL) / B / C (anon RPC) passed.  
2. **Browser UI E2E** not executed this session (no local CRA + browser run).  
3. Project had been **paused**; restore was required before migrate. Expect re-pause on free tier inactivity.  
4. Smoke order/batch already **collected/closed** — use fresh seed for Confirm retest.

---

*Smoke · 2026-12-04 · migrations APPLIED · API/SQL E2E PASS · UI manual*
