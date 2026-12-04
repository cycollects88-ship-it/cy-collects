# AGENT-01 Handoff — Foundation (schema, types, status core)

**Date:** 2026-12-03  
**Status:** Complete (local types + helpers + migration SQL shipped; remote migration apply is Stanley’s step)  
**Contract:** `doc/SESSION_ORDER_TRACKING_PLAN.md`  
**Next:** AGENT-02 Seller orders — read this handoff before inventing duplicate helpers

---

## 1. Files touched

| Path | Purpose |
| --- | --- |
| `supabase/migrations/20261203000000_order_tracking_ops.sql` | Ops schema + seed + RLS sketch |
| `src/database.types.ts` | Extended with ops tables + enums (app import path) |
| `database.types.ts` | Synced copy (matches `npm run supabase-sync` output path; keep both aligned until script writes to `src/`) |
| `src/ops/types.ts` | Status / actor / confirm-mode enums + `StatusTransitionError` |
| `src/ops/statusMachine.ts` | Legal edges, illegal-jump messages |
| `src/ops/transitionOrderStatus.ts` | **Only** status mutation path + StatusEvent writer |
| `src/ops/batchCode.ts` | `{MON}{YY}{STORECODE}` e.g. `DEC26TAY` |
| `src/ops/orderCode.ts` | Public order code + unguessable scanner token |
| `src/ops/urls.ts` | Absolute `/o/{code}` and `/batch/{token}` URLs |
| `src/ops/index.ts` | Barrel exports for downstream agents |
| `src/ops/statusMachine.test.ts` | Pure unit smoke for machine + batch code + URL |

**Routes added:** none (foundation only; UI starts in AGENT-02).

---

## 2. Schema / migrations

**File:** `supabase/migrations/20261203000000_order_tracking_ops.sql`

| Logical model | Postgres table | Notes |
| --- | --- | --- |
| Store | `stores` | Seed: Games & Latte, Brunei, `store_code = TAY` |
| MonthlyBatch | `monthly_batches` | `monthly_batch_code`, `year_month` (`YYYY-MM`), `scanner_token`, `closed_at` (fulfillment-lived; not 48h) |
| Customer | `ops_customers` | Guest-capable; `phone` unique; optional `auth_user_id` |
| Order | `ops_orders` | **No line items**; `packing_photo_ref`; `monthly_batch_id`; dual-confirm timestamp hooks |
| StatusEvent | `status_events` | `from_status`, `to_status`, `actor_type`, `actor_ref`, `at`, `note` |
| SellerSettings | `seller_settings` | `overdue_threshold_days` default **30**; `collect_confirm_mode` (`store_only` \| `both_required`) |

**Enums:** `ops_order_status`, `ops_status_actor_type`, `ops_collect_confirm_mode`, `ops_order_source`

**Status machine (locked):** `confirmed` → `packing` → `packed` → `ready` → `collected` — **no `awaiting_confirm`**

### How Stanley applies the migration

1. Open Supabase Dashboard → SQL Editor for project `qftqfsyhawydbfhjlqce` (same as `package.json` `supabase-sync`).
2. Paste / run the full contents of `supabase/migrations/20261203000000_order_tracking_ops.sql`.
3. Smoke SQL:

```sql
SELECT id, name, store_code, country, active FROM public.stores WHERE store_code = 'TAY';
SELECT overdue_threshold_days, collect_confirm_mode FROM public.seller_settings;
```

4. After apply, regenerate types when convenient:

```bash
npm run supabase-sync
# then copy into src until the script is updated:
# cp database.types.ts src/database.types.ts
```

**Env (existing — no new keys required for AGENT-01):**

- `REACT_APP_SUPABASE_URL`
- `REACT_APP_SUPABASE_ANON_KEY`
- `REACT_APP_SUPABASE_SERVICE_ROLE_KEY` (admin client; existing pattern)

### RLS sketch

- Seller = existing admin (`user_details.role = 'admin'`) via `public.is_ops_seller()`.
- Authenticated seller: full CRUD on ops tables.
- Anon: **no** open SELECT on orders/batches/events (prevents listing). Public tracking + batch scanner must use SECURITY DEFINER RPCs in AGENT-05 / AGENT-06 (`get_order_by_tracking_code`, `get_batch_by_scanner_token`).
- Active `stores` readable for pickup display.
- Service role (`supabaseAdmin`) bypasses RLS for tooling when needed.

---

## 3. Helpers exported for next agents

Import from `src/ops` (or `src/ops/index.ts`):

| Export | Use |
| --- | --- |
| `transitionOrderStatus` | **Only** path to change `ops_orders.status` — always inserts `status_events` |
| `advanceNewOrderIntoPackingQueue` | After insert at `confirmed` → advance to `packing` (create path) |
| `forceAdvanceUnpackedsToReady` | Q18 unpackeds: `packing`→`packed` then `packed`→`ready` as **separate** events; sets `ready_at_drop` |
| `isLegalTransition` / `assertLegalTransition` / `describeIllegalTransition` | Validate edges; clear illegal-jump errors |
| `buildMonthlyBatchCode` / `toYearMonth` | e.g. `buildMonthlyBatchCode("2026-12", "TAY")` → `DEC26TAY` |
| `generateOrderCode` / `generateScannerToken` | Public code + batch scanner token |
| `buildTrackingUrl` / `buildBatchScannerUrl` | Production absolute URLs on `https://www.cycollects.com` |
| `ORDER_STATUS_CUSTOMER_LABELS` | Confirmed · Packing · Packed · Ready for pickup · Collected |
| `StatusTransitionError` | Typed errors: `ILLEGAL_TRANSITION`, `ORDER_NOT_FOUND`, etc. |
| `SEED_STORE_CODE` (`TAY`), `DEFAULT_OVERDUE_THRESHOLD_DAYS` (`30`) | Constants |

**Transition flags for later agents:**

- `markReadyAtDrop: true` when Prepare drop sets `ready` (AGENT-04) — writes `ready_at_drop`
- `markStoreConfirm: true` when store Confirm → `collected` (AGENT-06)
- `markCustomerConfirm: true` reserved for soft / both-required later

**Unpackeds:** never jump `packing`→`ready` in one call — use `forceAdvanceUnpackedsToReady` or two `transitionOrderStatus` calls.

---

## 4. Known gaps / blockers for Stanley

1. **Migration not applied remotely** until Stanley runs the SQL (or links Supabase CLI and pushes). Local helpers/types work either way; live create/list needs the tables.
2. **Public tracking / scanner RPCs** not created yet (intentional — AGENT-05/06).
3. **Storage bucket** for packing photos not created (AGENT-02).
4. **`npm run supabase-sync`** writes root `database.types.ts`; app imports `src/database.types.ts` — keep synced after remote regen.
5. No ops UI routes yet (AGENT-02+).

---

## 5. How to smoke-test this slice

1. `npm install` (use project `node_modules`, not a broken npx cache).
2. `./node_modules/.bin/tsc --noEmit -p tsconfig.json` — must exit 0.
3. `CI=true npm test -- --watchAll=false --testPathPattern=statusMachine` — 6 tests pass.
4. Apply migration SQL in Supabase; run seed queries above → Games & Latte / TAY + settings row with 30.
5. In browser console or a scratch script (after migration): insert a throwaway order at `confirmed`, call `transitionOrderStatus(..., { toStatus: "packing" })` → row in `status_events`; attempt `packing`→`ready` → `StatusTransitionError` / `ILLEGAL_TRANSITION`.
6. `buildMonthlyBatchCode("2026-12", "TAY") === "DEC26TAY"`.
7. Confirm **no** line-item / product FK tables were added for ops.

---

## 6. Acceptance checklist (AGENT-01)

- [x] Migration SQL for Store, MonthlyBatch, Customer, Order, StatusEvent, SellerSettings  
- [x] RLS sketch documented + in SQL  
- [x] Seed Games & Latte (`TAY`)  
- [x] TS types + shared status enums  
- [x] `transitionOrderStatus` + StatusEvent writer  
- [x] Legal edge works (helper + unit coverage of edges)  
- [x] Illegal jump rejected with clear error  
- [x] Batch code helper produces `DEC26TAY`-style codes  
- [x] No line-item tables  
- [x] Strict TS; double quotes; JSDoc on helpers  
- [x] Handoff written  

*End AGENT-01 · 2026-12-03*
