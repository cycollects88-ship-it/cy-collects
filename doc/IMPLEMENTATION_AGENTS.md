# CY Collects — Implementation Agent Prompts

**Session / context date:** 2026-12-03  
**Contract (source of truth):** [`doc/SESSION_ORDER_TRACKING_PLAN.md`](./SESSION_ORDER_TRACKING_PLAN.md)  
**Meeting checklist (CY revisit items):** [`doc/MEETING_AGENDA.md`](./MEETING_AGENDA.md)  
**Purpose:** Paste-ready prompts for other agents to implement order-tracking ops in vertical slices. Do **not** invent product beyond the contract. If blocked, ask Stanley.

**Repo reality:** CRA + TypeScript + Tailwind + React Router + Supabase storefront/admin (`package.json` name still `temp-app`). Hosting: Vercel. Production base: `https://www.cycollects.com`. Ops routes are **added alongside** the existing storefront — same app/repo, same Supabase project, existing admin login for CY. No orders/batches model yet.

---

## Shared CONTEXT (optional prepend to every agent)

Copy this block above any AGENT prompt if you want a short shared preamble:

```text
CONTEXT (2026-12-03) — CY Collects order-tracking ops

You are implementing a slice of order-tracking ops for Chong Yao (CY Collects).
Contract: doc/SESSION_ORDER_TRACKING_PLAN.md (obey; do not rewrite product).
Meeting FYI only: doc/MEETING_AGENDA.md (do not re-open locked Stanley decisions).

Stack lock: Stay CRA + RR + Tailwind + same Supabase + Vercel. Same app as storefront
(add ops routes; do not replace storefront; not a separate repo). Seller = existing admin login.
Production URLs: https://www.cycollects.com — tracking path /o/{code}; store scanner /batch/{token}.

Status machine (LOCKED): confirmed → packing → packed → ready → collected
  - NO awaiting_confirm. Scan stays ready until store Confirm → collected.
  - Every transition writes StatusEvent (from, to, actor, at, optional note).
  - Unpackeds gate (Q18): warn → confirm → packing→packed→ready as SEPARATE StatusEvents.
  - No seller force-override for illegal jumps in v1.

Key product locks:
  - Monthly batch-first (sale calendar month; weeks share one batch; skip empty months).
  - Batch id: {MON}{YY}{STORECODE} e.g. DEC26TAY. Seed store: Games & Latte, Brunei, TAY.
  - No line items / no product catalog for this ops flow. Packing photo = proof of contents ≠ status packed.
  - Sticker: brand + large order ID + monthly batch id + QR(absolute tracking URL). No name / items / store badge.
  - WA Web: text + tracking URL only (no QR image in WA).
  - Overdue: overdue_threshold_days default 30; clock from drop (Ready during Prepare drop).
  - Soft signup A (dismissible); guest→account by phone only.
  - Dual confirm: store-only collected for now; architecture allows both-required later.
  - No AI / chat-screenshot intake. Manual create only.

TS rules: no any; no non-null assertions (!); no `as unknown as T`; double quotes for strings;
JSDoc on non-trivial functions; full code (no placeholders). Prefer string templates / .join().

Do not invent product. If blocked or ambiguous, ask Stanley — do not guess.
```

---

## Locked decisions cheat sheet (every agent must obey)

| Topic | Locked |
| --- | --- |
| Repo | Same app — keep storefront + add ops routes |
| Stack | Stay CRA + React Router + Tailwind + same Supabase + Vercel |
| Auth | Existing admin login for seller (CY); store helpers = no account |
| Domain | `https://www.cycollects.com` |
| Tracking | `/o/{code}` |
| Store scanner | `/batch/{token}` — batch-scoped only; lives until all orders collected |
| Status machine | `confirmed` → `packing` → `packed` → `ready` → `collected` |
| No status | **`awaiting_confirm` removed** — scan does not leave Ready |
| StatusEvent | Required on every transition; quick succession = separate rows |
| Packed meaning | Packing page Mark packed (`packing`→`packed`); photo ≠ packed |
| Unpackeds (Q18) | Warn → Go back / Confirm → force-advance `packing`→`packed`→`ready` |
| Force-override | No illegal-jump override in v1 |
| Line items | Out of product |
| Intake | Manual only (no AI / screenshot draft) |
| Sticker | Brand + order ID + monthly batch id + QR URL; no name / items / store badge |
| WA | Text + tracking URL only |
| Batch id | `{MON}{YY}{STORECODE}` e.g. `DEC26TAY`; seed `TAY` |
| Seed store | Games & Latte, Brunei |
| Overdue | `overdue_threshold_days` default 30; clock **from drop** (Ready via Prepare drop) |
| Soft signup | Dismissible card on tracking (A) |
| Guest→account | Match by **phone only** |
| Dual confirm | Store-only authoritative for now; allow both-required later |
| Customer thank-you | Branded + handwriting anim on **customer** view only |
| Store success | Simple message only — no branded thank-you / no handwriting |

### Status machine (diagram)

```text
confirmed ──► packing ──► packed ──► ready ──► collected
   │             │           │         │
 create      packing queue  Mark      Prepare     Store Confirm
 (system)    (system/start) packed    drop /      below detail
                                      Mark ready  (actor_type=batch)
```

| Action | Transition | Actor (typical) |
| --- | --- | --- |
| Create order | → `confirmed` then into packing queue (`packing`) as product defines | seller / system |
| Mark packed | `packing` → `packed` | seller |
| Prepare drop / Mark ready | `packed` → `ready` | seller |
| Unpackeds confirm | `packing`→`packed` then `packed`→`ready` (separate events) | seller |
| Store Confirm | `ready` → `collected` | batch |
| Scan alone | **no status change** (stay `ready`) | — |

Customer labels: Confirmed · Packing · Packed · Ready for pickup · Collected (honest Packed).

---

## Orchestration guide

### Recommended order

| Wave | Agents | Mode | Why |
| --- | --- | --- | --- |
| **0** | AGENT-01 Foundation | Solo first | Schema, types, status helper — everything else depends |
| **1** | AGENT-02 Seller orders | After 01 | Create/list/detail + photo + WA; unblocks packing/drop data |
| **2a** | AGENT-03 Packing + stickers | After 02 | Needs orders + status writer |
| **2b** | AGENT-05 Public tracking | After 02 (parallel with 03 OK) | Needs order + photo + statuses; can stub Ready QR / thank-you shell |
| **3** | AGENT-04 Drop / monthly batch | After 03 | Needs Packing progress + unpackeds gate helpers |
| **4** | AGENT-06 Store scanner | After 04 (+ ideally 05) | Needs batch token + Ready orders; customer thank-you improves with 05 |
| **5** | AGENT-07 Settings + overdue | After 04 | Needs Ready-at-drop timestamps |
| **6** | AGENT-08 Guest link + polish | After 05 (+ 07 OK) | Soft signup, phone attach, empty states, handwriting polish |

**Safe parallel pairs (after prerequisites):**

- AGENT-03 ∥ AGENT-05 (after AGENT-02)  
- AGENT-07 ∥ early AGENT-08 polish (after AGENT-04 / AGENT-05 respectively)  
- Do **not** parallelize AGENT-01 with anything that writes schema.  
- Do **not** start AGENT-06 before batch tokens + Ready path exist (AGENT-04).

### Handoff artifacts each agent must leave

Every agent finishes with a short **PR / handoff note** in the PR description or `doc/handoffs/AGENT-XX.md` (create folder if needed):

1. **Files touched** (paths)  
2. **Schema / migrations** applied or SQL files added (path + table names)  
3. **Routes added**  
4. **StatusEvent / helpers** exported for the next agent  
5. **Known gaps / blockers** for Stanley  
6. **How to smoke-test** this slice (3–8 bullets)

Downstream agents must read prior handoffs before inventing duplicate helpers.

---

## AGENT-01 — Foundation (schema, types, status core)

**Agent ID:** `AGENT-01`  
**Prerequisites:** None (first). Stanley has said “go” for implementation.  
**Approx size:** Medium — schema + types + helpers; little UI.

### Read first

1. `doc/SESSION_ORDER_TRACKING_PLAN.md` — especially §2.2, §2.6, §2.10 step 1, §5, §10  
2. This file’s **Locked decisions cheat sheet** + Shared CONTEXT  
3. Existing Supabase client / auth / admin patterns under `src/` (mirror conventions; do not invent a second auth stack)  
4. `package.json`, `src/App.tsx` (stack reality)

### Role

Backend/data foundation agent. Ship the lean ops data model, TypeScript types, seed store, RLS sketch, and a single status-transition + StatusEvent writer that all later agents reuse.

### Goals

- Create Supabase tables (migration SQL or project-standard migration path): **Store**, **MonthlyBatch**, **Customer**, **Order**, **StatusEvent**, **SellerSettings**  
- Seed **Games & Latte, Brunei**, `store_code = TAY`  
- SellerSettings with `overdue_threshold_days` default **30**  
- TypeScript types (and regenerate `database.types.ts` if that is the repo pattern)  
- Status transition helper that rejects illegal jumps and **always** writes StatusEvent  
- Document env / table names in handoff

### Non-goals / out of scope

- Seller UI pages, packing page, public tracking, scanner UI  
- Line items / product catalog tables for ops  
- Separate seller auth product  
- Force-override for illegal jumps  
- Guest→account UI (schema may allow nullable/linkable customer + phone)

### Key product rules (obey)

- Status: `confirmed` → `packing` → `packed` → `ready` → `collected`; no `awaiting_confirm`  
- Order: no items array / product FKs; include `packing_photo_ref`; `monthly_batch_id`; guest-capable customer  
- MonthlyBatch: `monthly_batch_code` `{MON}{YY}{STORECODE}`; `year_month` calendar sale month; scanner token; close when all collected (not 48h expiry as product rule)  
- StatusEvent: from, to, actor_type (`seller` \| `batch` \| `system` \| optional `customer`), actor_ref, at, optional note  
- Unpackeds path must be **allowed** by helper (sequential legal steps), not a silent illegal jump  
- Dual-confirm later: do not hard-wire “store-only forever” into schema in a way that blocks a future customer-confirm requirement

### Deliverables

- [ ] Migration / SQL for Store, MonthlyBatch, Customer, Order, StatusEvent, SellerSettings  
- [ ] RLS sketch (admin/seller write; public read limited to tracking needs; batch token scoped reads documented)  
- [ ] Seed Games & Latte (`TAY`)  
- [ ] TS types + shared status enums  
- [ ] `transitionOrderStatus` (or equivalent) + StatusEvent writer used as the **only** mutation path for status  
- [ ] Handoff note with smoke SQL / typecheck steps

### Acceptance checklist

- [ ] Creating a StatusEvent-backed transition for a legal edge works  
- [ ] Illegal jump rejected with clear error  
- [ ] Seed store queryable; batch code helper can produce `DEC26TAY`-style codes  
- [ ] No line-item tables introduced  
- [ ] Strict TS (no `any`, no `!`, no `as unknown as T`); double quotes; JSDoc on helpers

### Do not invent product; if blocked ask Stanley

---

## AGENT-02 — Seller orders (create / list / detail)

**Agent ID:** `AGENT-02`  
**Prerequisites:** AGENT-01 done (schema + status helper + types).  
**Approx size:** Medium — admin-gated CRUD UX + photo upload + WA button.

### Read first

1. Plan §2.3, §2.3.1–§2.3.3, §2.7 seller routes, §6 WA copy  
2. AGENT-01 handoff  
3. Existing admin layout / `ProtectedRoute` / auth patterns  
4. Locked cheat sheet (this doc)

### Role

Seller orders agent. Implement admin-gated manual order create, list, and detail; packing photo upload; WhatsApp Web button; customer reuse by phone.

### Goals

- Routes (names may follow plan; wire under admin or ops prefix consistently): seller home/list framed for later month cards; `/orders/new`; `/orders/:id` (or admin equivalents)  
- Create fields per §2.3.1: name, MY phone, pickup store (default last-used / seed), monthly batch (default current sale month for store; create batch only when needed), packing photo attach when available, optional notes  
- System: public order code, status into machine, tracking URL base `https://www.cycollects.com/o/{code}`, source `manual`  
- Reuse Customer by phone (guest rows OK)  
- Packing photo upload to storage; set `packing_photo_ref` — **does not** set status `packed`  
- Post-create **WhatsApp Web** button: text + tracking URL only (copy from plan §6)

### Non-goals / out of scope

- Packing page modes / Mark packed  
- Prepare drop / Share store link / unpackeds gate  
- Public `/o/{code}` polish (minimal deep-link existence OK if needed for WA URL)  
- Store scanner  
- Soft signup / overdue settings UI  
- Line items / AI intake / QR image in WA

### Key product rules (obey)

- Manual create only; **no line items**  
- Packing photo ≠ status `packed`  
- Same calendar month → same MonthlyBatch; skip empty months  
- Admin login gate for all seller mutations  
- Every create-related status change via AGENT-01 transition helper  
- Sticker print can be stub link on detail if AGENT-03 owns full print — do not block; prefer handoff note if deferred

### Deliverables

- [ ] Admin-gated create / list / detail UI  
- [ ] Customer reuse-by-phone  
- [ ] Packing photo upload + display on detail  
- [ ] WA Web open with prefilled text + URL  
- [ ] Orders land in correct monthly batch (week-agnostic)  
- [ ] Handoff: routes, storage bucket, fixtures (e.g. two Dec orders → same `DEC26TAY`)

### Acceptance checklist

- [ ] Admin-only; unauthenticated cannot create  
- [ ] Two orders in different weeks of same month share one batch  
- [ ] Photo attached does not flip status to `packed`  
- [ ] WA opens with tracking URL; no QR-image feature  
- [ ] Strict TS rules as in Shared CONTEXT

### Do not invent product; if blocked ask Stanley

---

## AGENT-03 — Packing page + stickers

**Agent ID:** `AGENT-03`  
**Prerequisites:** AGENT-02 done.  
**Approx size:** Medium-large — keep focused on packing + print; do not build drop/share.

### Read first

1. Plan §2.3.6 (Packing page + unpackeds gate text for awareness), §2.3 sticker bullets, Q6  
2. AGENT-01 / AGENT-02 handoffs  
3. Brand §2.8 (palette / fonts) for sticker layout

### Role

Packing + sticker agent. Build the monthly-batch Packing page (print stickers first, then Mark packed with three modes + multi-session) and thermal-friendly sticker print (brand + order ID + monthly batch id + QR).

### Goals

- Route e.g. `/batches/:id/packing` (or equivalent)  
- **Before packing:** print-all / print-remaining stickers for the batch  
- Mark packed: `packing` → `packed` via status helper + StatusEvent  
- Modes: **one-by-one**, **bulk**, **partial bulk** (all required)  
- Multi-session: leave and return; “Packed X of N” persists  
- Sticker: brand + large order ID + monthly batch identifier + QR encoding absolute `https://www.cycollects.com/o/{code}`  
- **Not on sticker:** customer name, line items, store badge

### Non-goals / out of scope

- Prepare drop / Share store link / unpackeds warn UI (AGENT-04) — may export a small “list unpackeds in batch” helper if useful  
- Public tracking / store scanner  
- Overdue settings  
- Handwriting thank-you animation

### Key product rules (obey)

- Packing photo is unrelated to Mark packed  
- Status `packed` is primary (not boolean-only source of truth)  
- No illegal jumps; use shared transition helper  
- Month + progress language (“Packed 8 of 12”), not “today’s drop”

### Deliverables

- [ ] Packing page with print-first step + three modes + multi-session  
- [ ] Sticker print view / CSS suitable for phone/thermal  
- [ ] Batch progress “Packed X of N” usable by seller home later  
- [ ] Handoff note + smoke: pack subset, reload, resume

### Acceptance checklist

- [ ] Print-all / print remaining available before Mark packed flow  
- [ ] One-by-one, bulk, and partial bulk all work  
- [ ] Reload mid-batch resumes correctly  
- [ ] Sticker omits name / items / store badge; includes batch id + QR URL  
- [ ] Each Mark packed writes StatusEvent  
- [ ] Strict TS rules

### Do not invent product; if blocked ask Stanley

---

## AGENT-04 — Drop / monthly batch (Prepare drop + Share link)

**Agent ID:** `AGENT-04`  
**Prerequisites:** AGENT-03 done (packing progress + stickers). AGENT-02 assumed.  
**Approx size:** Medium.

### Read first

1. Plan §2.3.5, §2.3.6 unpackeds gate (Q18 LOCKED), §2.5 link lifetime, §2.12 D2 / D4  
2. AGENT-03 handoff  
3. Locked cheat sheet

### Role

Monthly drop agent. Seller surfaces for this month’s batch: Prepare drop / Mark ready, Share store link, unpackeds warn gate, fulfillment-lived batch token.

### Goals

- Seller home / batch detail: **this month’s batch** cards (store · N · ready/pending · Packed X of N)  
- Separate actions (do not collapse): Create (link to AGENT-02), Packing (AGENT-03), **Prepare drop / Mark ready**, **Share store link**  
- Prepare drop: `packed` → `ready` for included orders; record Ready-at-drop for overdue clock  
- **Unpackeds gate (LOCKED):** if any included order still `packing` → warn screen → Go back **or** Confirm proceed → on confirm force-advance unpackeds `packing`→`packed`→`ready` as **separate StatusEvents** (optional note e.g. `"bulk drop with unpackeds confirmed"`); already-packed → one `packed`→`ready`  
- Share store link: copy `/batch/{token}` URL; token unguessable; batch-scoped; link remains open until all collected then close  
- Language: month + progress — avoid “today’s drop” / weekly primary copy

### Non-goals / out of scope

- Implementing `/batch/{token}` scanner UI (AGENT-06) — token + close rules must exist  
- Public tracking thank-you  
- Overdue settings UI (AGENT-07) — ensure Ready-during-drop timestamp is queryable  
- Soft signup

### Key product rules (obey)

- Q18 warn + force-advance — not block-until-all; not leave unpackeds not-ready  
- No `awaiting_confirm`  
- Link lifetime = fulfillment-based, not 48h  
- Provisional: store link = Collected + confirm mode metadata; CY Mark ready from seller UI

### Deliverables

- [ ] Batch home/detail + Prepare drop + Share link  
- [ ] Unpackeds warn UX with correct StatusEvent sequence  
- [ ] Token generation + `closed_at` / derived closed when all collected  
- [ ] Handoff: token format, how scanner should validate batch membership

### Acceptance checklist

- [ ] Confirm proceed on unpackeds writes packed then ready as separate events  
- [ ] Go back does not advance  
- [ ] Share link copies batch URL; closed batch documented for scanner  
- [ ] Month-framed copy only  
- [ ] Strict TS rules

### Do not invent product; if blocked ask Stanley

---

## AGENT-05 — Public tracking `/o/{code}`

**Agent ID:** `AGENT-05`  
**Prerequisites:** AGENT-02 done (orders + photo). Can parallel AGENT-03. Thank-you handwriting may be stubbed then polished in AGENT-08.  
**Approx size:** Medium.

### Read first

1. Plan §2.4, §2.5.1, §2.7 `/o/[code]`, §2.8 brand + thank-you motion  
2. AGENT-02 handoff  
3. Locked cheat sheet (customer thank-you vs store success)

### Role

Customer tracking agent. Public page at `/o/{code}` on cycollects.com path — no login required.

### Goals

- Route `/o/:code`  
- Show: brand, order code, monthly batch identifier, status labels (Confirmed · Packing · Packed · Ready for pickup · Collected), pickup location, packing photo (no line items)  
- Honest **Packed** when status is `packed`  
- When `ready`: large QR (tracking URL) + show monthly batch id; “Show this at the counter”  
- Live-ish: poll / light refresh OK  
- After store scan (optional UI flag OK): packing-photo soft confirm prompt + way to **show QR again**; status stays `ready` until collected  
- After `collected`: branded thank-you + handwriting / write-on animation (stub OK if noted; contract must not be dropped)  
- Soft signup card **A**: dismissible “create account / save orders?” — non-blocking (wire real auth link lightly; full phone attach in AGENT-08)

### Non-goals / out of scope

- Store scanner confirm UI  
- Seller packing / drop  
- Line items  
- Hard websocket realtime  
- Making customer soft-confirm authoritative for `collected`

### Key product rules (obey)

- No login required to track  
- Customer confirm = soft verification only (store-only collected for now)  
- Architecture note in handoff: allow future both-required without rewrite  
- Brand tokens §2.8; light UI; Outfit + Syne if already available / add if needed without inventing purple SaaS look beyond palette

### Deliverables

- [ ] `/o/:code` page with statuses + photo + Ready QR + batch id  
- [ ] Soft confirm + show QR again path  
- [ ] Thank-you shell (+ anim stub or full)  
- [ ] Soft signup dismissible card  
- [ ] Handoff for AGENT-06/08

### Acceptance checklist

- [ ] Works without login  
- [ ] No item list  
- [ ] Ready shows QR; Collected shows thank-you (not store-style plain-only if brand applied)  
- [ ] Poll updates status without full remount chaos  
- [ ] Strict TS rules

### Do not invent product; if blocked ask Stanley

---

## AGENT-06 — Store scanner `/batch/{token}`

**Agent ID:** `AGENT-06`  
**Prerequisites:** AGENT-04 done (token + Ready path). AGENT-05 preferred for customer live-ish / thank-you.  
**Approx size:** Medium.

### Read first

1. Plan §2.5, §2.5.1, Q24, Q27  
2. AGENT-04 (+ AGENT-05) handoffs  
3. Locked cheat sheet

### Role

Store / helper scanner agent. No-login monthly batch scanner with scan → detail+photo → Confirm below → collected → simple success.

### Goals

- Route `/batch/:token`  
- No store account  
- Show which monthly batch (month id + store)  
- Camera / QR scan; resolve order; **must belong to this batch** — graceful fail otherwise  
- On scan: full order info + packing photo; status stays **`ready`** (optional UI “scanned” flag)  
- Confirm button **below** order detail → `ready` → `collected` via status helper; `actor_type = batch`  
- Store success: simple message only (e.g. “Handoff recorded — Collected.”) — **no** branded thank-you, **no** handwriting anim  
- When all orders collected: link closes / read-only dead state with clear message  
- Security: unguessable token; **only** this monthly batch’s orders exposed (minimal PII)

### Non-goals / out of scope

- Seller Prepare drop UI  
- Customer thank-you implementation (belongs on `/o/{code}`)  
- Store staff accounts  
- 48h expiry product rule  
- `awaiting_confirm` status

### Key product rules (obey)

- Scan ≠ collected; Confirm does  
- Store-only authoritative for now; leave hook/comment for future both-required  
- Batch-scoped queries only — never leak other months/stores

### Deliverables

- [ ] Scanner page + confirm-below UX + simple success  
- [ ] Batch membership checks + closed-link handling  
- [ ] StatusEvent on collect  
- [ ] Handoff smoke script: Ready order → scan → confirm → customer page shows collected

### Acceptance checklist

- [ ] Wrong-batch / unknown QR fails safely  
- [ ] Confirm below detail required  
- [ ] Store UI has no handwriting thank-you  
- [ ] Closed batch cannot collect further  
- [ ] Strict TS rules

### Do not invent product; if blocked ask Stanley

---

## AGENT-07 — Settings + overdue dashboard

**Agent ID:** `AGENT-07`  
**Prerequisites:** AGENT-04 done (Ready-during-drop timestamps).  
**Approx size:** Small-medium.

### Read first

1. Plan §2.3.4, §2.12 D1 overdue clock, §2.7 `/settings`  
2. AGENT-01 SellerSettings + AGENT-04 handoff  
3. Locked cheat sheet

### Role

Settings + overdue agent. Configurable threshold and seller dashboard notifications for unfulfilled orders past threshold.

### Goals

- Seller settings page: `overdue_threshold_days` (integer days; default **30**; label may say “1 month”)  
- Dashboard / seller home notification when order not **collected** and overdue  
- Clock start: when order became **`ready` via Prepare drop / Mark ready** (drop prep) — **not** from create; not from Ready outside that path; not from share-link alone  
- Use StatusEvent / timestamp written by AGENT-04 as source of truth

### Non-goals / out of scope

- Fancy analytics  
- Changing status machine  
- Soft signup / guest link (AGENT-08)  
- Email/SMS providers unless already in repo — in-app notification is enough for MVP

### Key product rules (obey)

- Day granularity  
- Fulfilled = `collected`  
- Existing admin gate

### Deliverables

- [ ] `/settings` (or admin settings) for threshold  
- [ ] Overdue list / badges on seller home  
- [ ] Handoff: query definition for “overdue”

### Acceptance checklist

- [ ] Default 30 if unset  
- [ ] Order Ready via drop that exceeds threshold appears; create-old but not-dropped does not falsely overdue by create age  
- [ ] Collected orders leave overdue list  
- [ ] Strict TS rules

### Do not invent product; if blocked ask Stanley

---

## AGENT-08 — Guest→account phone link + polish

**Agent ID:** `AGENT-08`  
**Prerequisites:** AGENT-05 done (tracking + soft signup card). AGENT-07 optional for empty-state consistency.  
**Approx size:** Small-medium — keep polish scoped; do not reopen product.

### Read first

1. Plan §2.3.2, §2.4 soft signup, §2.12 D1, §2.5.1 thank-you motion, §2.8  
2. AGENT-05 (+ AGENT-02 customer model) handoffs  
3. Existing register / profile auth flows

### Role

Identity link + polish agent. Attach historical guest orders by phone on signup; finish empty states / error copy; complete customer thank-you handwriting animation if stubbed.

### Goals

- On customer account create / link: match **phone only**; attach historical guest Customer / Orders to auth identity  
- Soft signup card on tracking wires into real register without blocking track  
- Empty states / error copy for seller list, packing, batch closed, invalid `/o/{code}`, invalid `/batch/{token}`  
- Progressive reuse polish if gaps remain (seller create phone lookup UX)  
- Finish handwriting / write-on thank-you on **customer** collected view (SVG stroke-dashoffset / Lottie / CSS path — pick one lightweight approach)

### Non-goals / out of scope

- New customer UX beyond contract  
- Reopening dual-confirm with CY (meeting agenda only)  
- Logo generation (open / later)  
- Line items, AI intake, WA QR image  
- Store branded thank-you

### Key product rules (obey)

- Phone-only match  
- Account optional for tracking  
- Thank-you anim on customer only

### Deliverables

- [ ] Phone attach on signup path  
- [ ] Soft signup → register wiring  
- [ ] Empty/error states listed above  
- [ ] Thank-you handwriting complete (if not done in AGENT-05)  
- [ ] Final vertical-slice smoke checklist in handoff

### Acceptance checklist

- [ ] Guest order later signup with same phone appears under account  
- [ ] Mismatched phone does not steal orders  
- [ ] Dismiss soft signup still allows tracking  
- [ ] Strict TS rules

### Do not invent product; if blocked ask Stanley

---

## Vertical slice smoke (after AGENT-01…06 minimum)

Use this when checking end-to-end before polish:

1. Admin login → create two orders in different weeks of the same month (no line items) → same monthly batch id (e.g. `DEC26TAY`)  
2. Attach packing photo (status still not `packed` from photo alone)  
3. Packing page: print stickers → Mark packed (try one mode + resume multi-session)  
4. Prepare drop → Ready; Share store link  
5. Open `/batch/{token}` → scan → see photo → Confirm below → simple store success  
6. Open `/o/{code}` → Collected + branded thank-you; batch id visible throughout  
7. Confirm StatusEvent history shows each step (incl. unpackeds double-step if tested)

---

## Strict TypeScript / code rules (all agents)

- No `any`  
- No non-null assertion operator (`!`)  
- No cast via `as unknown as T`  
- Double quotes for strings  
- Prefer template strings or `.join()` over `+` concatenation  
- JSDoc on non-trivial functions / modules  
- Full implementations — no placeholder stubs left as “TODO implement later” unless the agent’s scope explicitly allows a named stub (e.g. thank-you anim stub with handoff)

---

## What not to do (global)

- Do not duplicate or rewrite `SESSION_ORDER_TRACKING_PLAN.md` into a new product bible  
- Do not migrate to Next.js  
- Do not gut the storefront  
- Do not add store helper accounts  
- Do not introduce `awaiting_confirm`  
- Do not invent line items / catalog for ops  
- Do not commit/push/deploy unless Stanley asks  
- Do not treat `doc/MEETING_AGENDA.md` open items as license to change locked Stanley decisions

---

*Handoff · implementation agent prompts · 2026-12-03 · contract: SESSION_ORDER_TRACKING_PLAN.md*
