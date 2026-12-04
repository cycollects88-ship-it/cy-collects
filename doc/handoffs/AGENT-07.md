# AGENT-07 Handoff — Settings + overdue dashboard

**Date:** 2026-12-03  
**Status:** Complete (settings UI + overdue notifications; clock from `ready_at_drop`)  
**Prerequisites:** `doc/handoffs/AGENT-01.md` (SellerSettings + types), `AGENT-04.md` (`ready_at_drop` via Prepare drop)  
**Next:** AGENT-08 Guest→account + polish (optional empty-state consistency)

---

## 1. Files touched

| Path | Purpose |
| --- | --- |
| `src/ops/sellerSettings.ts` | Fetch/update singleton `seller_settings`; normalize/validate threshold |
| `src/ops/overdue.ts` | Overdue definition + pure helpers + `fetchOverdueOrders` |
| `src/ops/overdue.test.ts` | Unit tests for clock / threshold / filter |
| `src/ops/index.ts` | Re-exports AGENT-07 helpers |
| `src/admin/pages/SellerSettingsPage.tsx` | Admin-gated settings UI for `overdue_threshold_days` |
| `src/admin/pages/OrdersPage.tsx` | Dashboard overdue banner + row badges (additive) |
| `src/admin/components/AdminLayout.tsx` | Settings nav item |
| `src/App.tsx` | Route `/admin/settings` |

**Schema / migrations:** none (uses AGENT-01 `seller_settings`, `ops_orders.ready_at_drop`).

**Avoided AGENT-08 surface:** no tracking / soft signup / guest attach edits.

---

## 2. Routes added

| Route | Gate | Purpose |
| --- | --- | --- |
| `/admin/settings` | `ProtectedRoute` + AdminLayout | Edit `overdue_threshold_days` (default 30; day granularity) |

Entry points:

- Admin sidebar → **Settings**
- Orders → **Settings** button / overdue banner → **Adjust threshold**

---

## 3. Overdue query definition (source of truth)

An order is **overdue** when all of the following hold:

1. `ops_orders.ready_at_drop IS NOT NULL` — clock started by Prepare drop / Mark ready (`markReadyAtDrop: true` / unpackeds force-advance) — **AGENT-04**
2. `ops_orders.status <> 'collected'` — fulfilled = collected
3. Whole days since `ready_at_drop` ≥ `seller_settings.overdue_threshold_days` (default **30** if unset)

**Not overdue from:**

- Create age alone (`created_at`)
- Status `ready` without `ready_at_drop`
- Share store link alone

**Helpers:**

| Export | Use |
| --- | --- |
| `fetchSellerSettings` / `updateOverdueThresholdDays` | Settings page |
| `normalizeOverdueThresholdDays` / `validateOverdueThresholdDaysInput` | Default 30; integer ≥ 1 |
| `isOrderOverdue` / `daysSinceReadyAtDrop` / `filterOverdueOrders` | Pure evaluation |
| `fetchOverdueOrders` | Dashboard list (`thresholdDays` + summaries) |
| `formatOverdueNotificationLabel` | Banner copy |

Conceptual filter:

```text
status <> 'collected'
AND ready_at_drop IS NOT NULL
AND ready_at_drop <= now() - interval '{threshold} days'
```

---

## 4. Behaviour

1. Settings form edits `overdue_threshold_days` (label explains ~1 month default). Constraint: integer ≥ 1 (DB check + UI validation).
2. Orders home shows amber notification when any overdue orders exist; lists code, customer, days since drop, batch code; links to detail + settings.
3. Order table status cell shows **Overdue** badge when id is in the overdue set.
4. Collected orders leave the overdue list on next load.

---

## 5. Known gaps / blockers

1. **Migration must be applied** (AGENT-01) or settings/overdue queries fail.
2. **In-app only** — no email/SMS (MVP per contract).
3. Parallel **AGENT-08** `guestAttach.ts` may fail `tsc` until its RPCs are in `database.types.ts` — unrelated to this slice.
4. No fancy analytics.

---

## 6. How to smoke-test

1. Apply AGENT-01 migration; confirm `seller_settings.overdue_threshold_days = 30`.
2. `./node_modules/.bin/tsc --noEmit -p tsconfig.json` (ignore unrelated AGENT-08 RPC typing if present).
3. `CI=true npm test -- --watchAll=false --testPathPattern=overdue` — tests pass.
4. Admin login → `/admin/settings` → set threshold to e.g. `7` → Save → reload shows 7.
5. Create-old packing order with **no** Prepare drop → does **not** appear overdue.
6. Prepare drop an order → set `ready_at_drop` in past (or temporarily threshold `1` and wait / SQL-backdate `ready_at_drop`) → appears on Orders banner + Overdue badge.
7. Collect that order (store Confirm or status → collected) → leaves overdue list.
8. Confirm Settings route is admin-gated (logged-out → login).

---

## 7. Acceptance checklist (AGENT-07)

- [x] `/admin/settings` for `overdue_threshold_days` (default 30; day granularity)  
- [x] Overdue list / badges on seller home (Orders)  
- [x] Clock from `ready_at_drop` (drop Ready), not create  
- [x] Collected orders leave overdue list  
- [x] Admin gate via existing ProtectedRoute  
- [x] Strict TS on AGENT-07 files; double quotes; JSDoc  
- [x] Handoff written  

*End AGENT-07 · 2026-12-03*
