# CY Collects — Order Tracking Session Plan

**Status:** Planning — **Stanley answers locked 2026-12-03 evening pass** (incl. status machine + unpackeds Q18); implementation still waits for Stanley’s explicit “go” (+ CY meeting items in `doc/MEETING_AGENDA.md`)  
**Session date:** 2026-12-03  
**Client:** Chong Yao (CY Collects)  
**Source brief:** pasted Implementation Brief (derived from Oct 2026 proposal)  
**Stakeholder direction (this session):** Build as a **batch system** organized by **calendar month of sale**. All orders in the **same calendar month** go into **one** monthly batch — **regardless of which week** they were placed; **skip creating a batch for months with no sales**. When passed to the store, batches are organized by month; the **monthly batch identifier** appears on the **physical sticker** (and tracking UI); **QR encodes the absolute tracking URL**. Field ops still use batch scan / batch-level actions — not one-by-one interactive processing as the primary design.  
**Stakeholder direction (packing photo — sales/confirmation photo, clarified 2026-12-03):** For **each order**, Chong Yao photographs **all the cards ordered** as part of normal sales process (can be at / soon after create). That photo is **attached to the order** and shown on the **public tracking page** (+ store scan). It is the **customer-visible proof of what’s in the order** (instead of a typed item list). **It does NOT mean status `packed`** — that is a separate seller **Packing page** transition `packing` → `packed` (§2.3.5 / §2.3.6).  
**Stakeholder direction (create + reuse — 2026-12-03):** Order create is **manual only** (no chat screenshot / AI draft). The system **saves customer and order information over time** whether or not the customer has an account (account-optional), so seller create gets easier by reusing prior customers/orders. Soft signup / guest→account / overdue clock are **DECIDED** (§2.12 D1) — do not invent a full new customer UX beyond what’s specified.  
**Stakeholder direction (sticker — 2026-12-03; Q6 locked):** Sticker shows **brand + large order ID + monthly batch identifier + QR** (QR = absolute tracking URL; monthly batch id printed on sticker) + thermal-friendly layout. **Removed from sticker:** customer name, line items, and **store badge only**. Monthly batch id **stays**.  
**Stakeholder direction (no line items / no product model for this ops app — 2026-12-03):** **Do not** capture line items on order create, and **do not** build a product/catalog model for this ops flow. When CY uses this system, many cards won’t be in “the system”; there is a **different stockpile** for this flow. Existing web/storefront stock is mostly for **less liquid** cards. Filling line items on create does not make sense. The **packing photo** remains the proof of contents.  
**Stakeholder direction (monthly store scan link — security / no store accounts — 2026-12-03):** Each month, pass a link to the store. Store opens it, scans QR. The link **only exposes information for orders in that monthly batch**. Store staff do **not** manage another app account. Align with existing `/batch/{token}` monthly-batch scanner; this is the **security boundary** (batch-scoped data only).  
**Stakeholder direction (store confirm on customer handoff — 2026-12-03):** Store flow is **not** scan-only. After scan (or as part of the collect flow), the helper must **explicitly confirm** that they have handed the bag to the customer → that order is marked **collected / fulfilled** for that bag. Confirm button sits **below the order detail** after scan (**DECIDED** §7 Q24).  
**Stakeholder direction (pickup / collect UX — store + customer — 2026-12-03, thank-you placement corrected):** When the store scans a bag: (1) store sees **full order info for that bag, including CY’s packing photo**; (2) customer’s tracking page should update **live-ish** (poll / light refresh OK if hard realtime is not free) — once scanned, customer can be **prompted to confirm the order using the packing photo** (show picture, ask them to confirm), and must still have a way to **show the QR again**; (3) **after successful collect/confirm, the customer view** shows a short **branded thank-you** with CY Collects design identity **plus a handwriting / write-on animation** (Apple-style stroke “Thank you” — not static text dump; polish OK after vertical slice but keep in design contract — §2.5.1 / §2.8); (4) **store employee view** shows only a **normal confirm success message** (simple / functional — **not** the branded thank-you, **no** handwriting anim). See **§2.5.1**.  
**Stakeholder direction (batch link expiry — fulfillment-based, not 48h — 2026-12-03):** Batch/store link remains usable until **all orders in that monthly batch are fulfilled (collected)**, then it can expire/close. **Not** a fixed “Expires in 48h” product rule. Security still: unguessable token; only that monthly batch’s orders are exposed.  
**Stakeholder direction (overdue unfulfilled orders — dashboard + settings — 2026-12-03):** Seller dashboard notifies Chong Yao when an order is not fulfilled for more than **X** time. **X** is configurable on a **settings page**; default = **1 month**; granularity down to **days**. Prefer setting key `overdue_threshold_days` with **default 30** (label can say “1 month”). **Clock start DECIDED:** **from drop** = when the order becomes **Ready** during drop prep (**Prepare drop / Mark ready for pickup** for that order) — not from create, not from Ready alone outside drop prep.  
**Stakeholder direction (post-create WhatsApp Web button — 2026-12-03):** After CY creates an order, a button opens a tab to **WhatsApp Web** with message prepped for that customer’s number (prefilled text including tracking URL — same pattern as `wa.me` / `web.whatsapp.com/send?phone=&text=`).  
**Stakeholder direction (QR in WA message — out of scope for MVP — 2026-12-03):** Stanley: **ignore / not needed**. Do **not** design around embedding a QR image in the WhatsApp message. **WA Web = text + tracking URL only.** Remove pressure from design; customer sees QR on the tracking page when Ready.  
**Stakeholder direction (customer identity — guest + account + link-on-signup — 2026-12-03):** Schema must support customers **without** an account (orders still save name, phone, etc.), customers **with** an account, and **later signup**: if a customer creates an account afterwards, the system can **track back / attach** historical orders (and saved customer data) to that account. **Match key DECIDED:** **phone only** (§2.12 D1 / §7 Q21 = **A**). Soft signup on tracking **DECIDED:** **A** — soft dismissible “create account / save orders?” card in v1.  
**Stakeholder direction (monthly drop seller UX — recommended — 2026-12-03):** CY runs **multiple sales sessions**, then roughly **one monthly drop**. Seller UX should frame work as **this month’s batch**, not “today’s drop” / weekly language. See **§2.3.5**.  
**Stakeholder direction (seller Packing page — 2026-12-03; print-all stickers added; unpackeds gate locked evening):** Dedicated **Packing page** for a monthly batch: **before packing starts**, a step/page for CY to **print all stickers** for the batch (print-all / print remaining); then **Mark packed** transitions status **`packing` → `packed`**. Modes: **one-by-one**, **bulk** (many/all selected), **partial bulk** (multi-select subset). **Multi-session:** leave and return later; progress persists — not locked to finishing the whole batch in one go. Wire packing progress into monthly drop; if unpackeds remain on drop, **warn screen + confirm → force-advance through `packed` then `ready`** (**Q18 LOCKED** — §2.3.6 / §7 Q18). Separate from packing photo. See **§2.3.6**.  
**Stakeholder direction (repo + architecture — locked 2026-12-03 evening):** **Same app/repo** — keep existing storefront **and** add order-tracking ops routes alongside it (not replace storefront; not a separate repo). Stay **CRA**. Same **Supabase** project. Hosting already **Vercel**. Production tracking / sticker / WA URLs use **`https://www.cycollects.com`**. Seller = CY via **existing admin login** (no separate seller auth product).  
**Note from Stanley:** Proposal had mid-pitch changes that were not written down — this file is the working contract. **Q2 locked:** no further forgotten deltas; plan as updated is correct.

---

## 1. What this session is for

Align on product + technical scope for an **Order Tracking Ops App** designed around **monthly batches**, then (only after Stanley says so) implement against that contract.

**Promise (from brief, monthly-batch-oriented):** Three journeys, one system — the unit of organization and store handoff is a **monthly batch** (store + **full calendar month** + all orders in that month + public monthly batch id). Grouping is **not by week**: every order that falls in the same calendar month shares one batch. Field scanning uses a **fulfillment-lived monthly-batch link** (usable until all orders in that batch are collected; then closes) scoped to that group only (security boundary; no store accounts); it is not ad-hoc per-order clicks.

1. **Seller** — Captures orders into the correct **sale calendar-month batch** (per store / month; skip months with no sales) via **manual create** (**no line items**), attaches a **packing photo** (sales/confirmation — **not** status `packed`), uses the **Packing page** (**print stickers** then Mark packed `packing`→`packed`; one-by-one / bulk / partial bulk; multi-session) then **Prepare drop** (`packed`→`ready`; unpackeds warn — §2.3.6), stickers = monthly batch id + order code + QR (tracking URL), **WhatsApp Web** post-create (**text + tracking URL only**), shares monthly-batch scanner links (**Collected + confirm**); seller home = **this month’s batch**; overdue via `overdue_threshold_days` (default 30)  
2. **Customer** — Tracks at `https://www.cycollects.com/o/{code}` (no login required); sees **packing photo** (**not** a typed item list); status labels Confirmed · Packing · Packed · Ready for pickup · Collected; when Ready, shows QR (tracking URL) + **monthly batch identifier**; after store scan (still Ready), packing-photo confirm + **show QR again**; after collect → **branded thank-you + handwriting anim**. Soft signup **A**; guest→account by **phone** (**DECIDED**).  
3. **Drop / store helper** — Monthly batch link (no store account); `/batch/{token}` → scan → order + packing photo (stay `ready`) → **Confirm below order detail** → `collected` → **simple success message** (not branded thank-you; no `awaiting_confirm`)

**Repo fate — DECIDED (Stanley 2026-12-03):** Keep the existing storefront **and** add order-tracking ops **in the same app/repo** (ops routes alongside the existing site — e.g. seller/batch/`/o/{code}` paths). **Not** replace the storefront; **not** a separate repo. Brief §11 non-goals still mean “don’t expand e-commerce further as the ops product”; the storefront stays. This ops layer also does **not** model products/line items for packing; storefront stock is a different concern.

### 1.1 Line items / product model — removed for this ops app

**Decision (2026-12-03):** Line items are **out of product** for order create, tracking summary, stickers (already removed), fixtures, acceptance, and the ops data model.

| Was (older brief framing) | Now |
| --- | --- |
| Typed list of products/cards (name × qty) on create + tracking | **Removed** — not filled on create; not shown as a customer tracking “items” list |
| Ops/packing guided by typed items | **Packing photo** (sales/confirmation photo of the cards) is the customer-visible proof of contents; status **`packed`** is a separate seller Packing page transition (§2.3.6) |
| Product catalog for this flow | **Not built for this ops app** — many cards won’t be in “the system”; this flow uses a different stockpile; existing web/storefront stock is mostly for less liquid cards |

Do **not** reintroduce line items unless Stanley explicitly reverses this.

---

## 2. Product contract (from brief — working baseline)

### 2.0 Design principle: monthly batch-first

Chong Yao wants the system built as a **batch system**, and batches are **monthly by calendar month** — not weekly.

| Core rule | Meaning |
| --- | --- |
| Orders → one batch per calendar month | Every order belongs to the **single monthly batch** for its calendar month (+ store context as product rules define). **Week of placement does not matter.** |
| Week-spanning example | An order from the **first week of November** and another from the **second week of November** both go into the **same November batch**. Same for weeks 3–4 / any day in that month. |
| Not weekly batches | Do **not** create separate batches per week, “this week’s drop only,” or other sub-month splits as the primary grouping. |
| Store handoff by month | When orders are passed to the store, they are organized as **monthly batches** — the full month’s group, not an unstructured pile of individual bags. |
| Monthly batch id on sticker + QR flow | The **monthly batch identifier** is printed on the physical sticker and shown in tracking/UI. **QR encodes the absolute tracking URL** (`https://www.cycollects.com/o/{code}`), which resolves the order (and thus its batch). |
| Field processing via batch | Status changes via **batch scan** or **batch-level bulk actions** on that monthly group — not interactive one-order-at-a-time field processing as the happy path. |
| Monthly store link = security boundary | Each month, store gets a link; opens `/batch/{token}`; **only that monthly batch’s orders** are exposed. Store staff have **no app account**. |
| Link lifetime = fulfillment-based | Link stays usable until **all orders in that monthly batch are collected**; then it can expire/close. **Not** a fixed 48h clock. |
| Store confirm on handoff | Scan alone is not enough — helper sees **order + packing photo**, **Confirm below detail** → collected (store-only authoritative **for now**) → **simple store success message**; customer soft-confirms via packing photo, then sees **branded thank-you + handwriting anim**. |
| Packing photo ≠ status `packed` | Photo = sales/confirmation of cards ordered; **Packing page** (print stickers first; one-by-one / bulk / partial bulk; multi-session) is how CY advances **`packing` → `packed`**. Status `packed` is the primary “bag packed, not yet dropped” signal (not a boolean-only field). |
| Overdue threshold (seller) | Dashboard notifies when an order is unfulfilled longer than `overdue_threshold_days` (default **30**; settings page; day granularity; “1 month” label OK). Clock start **DECIDED: from drop** — when order becomes **Ready** during drop prep (**Prepare drop / Mark ready for pickup**) (§2.12 D1). |

| Prefer | Avoid as primary UX |
| --- | --- |
| Group **all** orders in a calendar month into **one** monthly Batch per store | Splitting a month into week-1 / week-2 / … batches |
| Store receives / works a **month’s batch** (all weeks included) via one scoped link that lives until the batch is fully collected | Treating month as a filter-only afterthought on an otherwise weekly or daily-only model; **48h fixed link expiry** as the product rule |
| Seller home = **this month’s batch** progress; Create / Prepare drop / Share store link as separate actions | “Today’s drop” / weekly-primary framing as the main seller language |
| Stickers that show **monthly batch id** + QR → tracking URL | Labels that only show order code with no monthly batch identity |
| Helper flow = open one **batch-scoped** link → scan (order + packing photo) → **Confirm below detail** → collected → **simple success message**; customer gets **branded thank-you + handwriting anim** | Branded thank-you / handwriting anim on store UI; scan-only with no confirmation; giving helpers / store staff login + full order admin or another app account |
| Seller Packing page = **print stickers first** + Mark packed (`packing`→`packed`) + modes + multi-session (“Packed X of N”) before Mark ready / Share link; unpackeds → warn + force-advance | Treating packing photo as proof the bag is packed; requiring one marathon packing session; leaving unpackeds not-ready on drop |
| WA = text + tracking URL; QR lives on tracking page | Designing around QR image inside WhatsApp |

Individual order screens still exist for create, label, WA, and exception handling — but store-facing organization and field collect/drop are **monthly-batch-shaped**.

### 2.1 Actors

| Actor | Who | Auth |
| --- | --- | --- |
| Seller (Chong Yao) | Creates orders into monthly batches (manual + reuse of saved customer/order info; **no line items**), attaches **packing photo** (sales/confirmation of cards — not status `packed`), uses **Packing page** (print stickers first; Mark packed `packing`→`packed`; one-by-one / bulk / partial bulk; multi-session) before drop, **Prepare drop** (`packed`→`ready`; unpackeds warn UX), prints stickers (monthly batch id + QR → tracking URL), opens **WhatsApp Web** post-create with prefilled tracking message, shares monthly-batch scanner links; sees overdue notifications (settings: `overdue_threshold_days`) | **Existing admin login** (no separate seller auth) |
| Customer | Tracks order, sees packing photo, shows QR at store; after scan can **confirm via packing photo** and still **show QR again**; after successful collect/confirm sees **branded thank-you + handwriting / write-on animation**. May be **guest** or **account**; later signup attaches past orders by **phone** (**DECIDED** §2.12 D1) | No install; **account optional** for tracking; soft signup card **DECIDED A** — dismissible in v1 (§2.12 D1) |
| Drop / store helper | Works a monthly batch via the monthly link; on scan sees **order + packing photo**; **confirms handoff** → collected; sees **normal confirm success message** (not branded thank-you; no handwriting anim) | **No login / no store account** — fulfillment-lived `/batch/{token}` link (until all batch orders collected); **batch-scoped data only** |

### 2.2 Status machine

**Main statuses (LOCKED Stanley 2026-12-03 — replaces prior machine):**

`confirmed` → `packing` → `packed` → `ready` → `collected`

| Status | Meaning | Who typically triggers |
| --- | --- | --- |
| `confirmed` | Order created | Seller (system on create) |
| `packing` | Not yet packed for drop | System after create / when packing work starts (order is in the packing queue) |
| `packed` | CY has packed it but has **not** dropped goods at the store yet | Seller via **Packing page → Mark packed** (`packing` → `packed`) |
| `ready` | Dropped at store / ready for pickup | Seller via **Prepare drop / Mark ready** (`packed` → `ready`); or unpackeds gate force-advance (see §2.3.6) |
| `collected` | Handed to customer | Store helper **Confirm** after scan (`ready` → `collected`) |

**Removed from product:** `awaiting_confirm` — **not needed**. After store scan, show order detail + packing photo + **Confirm below**; status stays **`ready`** until store confirms → **`collected`**. Do **not** introduce an awaiting_confirm status or treat scan as a status change that leaves Ready.

**Customer display copy (default):** Confirmed · Packing · Packed · Ready for pickup · Collected. Prefer **honest `Packed`** on customer tracking when status is `packed` (do not soft-hide as Packing until Ready unless Stanley later asks).

**Seller packing / drop transitions:**

| Action | Transition |
| --- | --- |
| Packing page **Mark packed** | `packing` → `packed` (status transition — not boolean-only) |
| **Prepare drop / Mark ready** | `packed` → `ready` |
| Unpackeds on drop (after warn + confirm) | For those orders: `packing` → `packed` → `ready` in **quick succession**, each step a separate **StatusEvent** (see §2.3.6) |
| Store **Confirm** handoff | `ready` → `collected` |

**`packed` vs old `packed_for_drop` boolean:** Status **`packed`** is the **primary representation**. Keep any boolean field only if aligned to status (or migrate boolean → status). Do not treat a boolean as the sole “packed for drop” source of truth.

- Transitions should be **explicit and auditable** (who / when) via required **StatusEvent** rows (§2.6).  
- Typical field collect transitions happen with `actor_type = batch` when a helper processes a bag in a **monthly batch**.  
- Illegal jumps rejected. **Force-override for illegal jumps: skip in v1** (Stanley Q14 — **DECIDED**). Unpackeds gate force-advance is an **allowed product path** with logged steps — not a silent illegal jump.

**Pickup confirm — locked for now (2026-12-03 evening):**

| Rule | Locked meaning |
| --- | --- |
| Authoritative “collected” | **Store confirm handoff** marks `collected` (**store-only** for now — §7 Q27 **A**) |
| Customer confirm | **Soft verification / trust UX** — customer affirms packing photo; does **not** by itself mark collected |
| After store scan | Stay on **`ready`**; show order detail + photo + Confirm below. **No `awaiting_confirm` status.** Optional UI flag “scanned — confirm handoff” OK if useful, but status remains `ready` until confirm → `collected`. Customer tracking updates live-ish and may prompt packing-photo confirm |
| Confirm UX | Confirm button **below the order detail** after scan (**DECIDED** §7 Q24 **A**) |
| Realtime | **Poll / light refresh OK** for v1 — hard websocket realtime not required |
| Future switch | Architecture must allow switching later to **both required** (customer + store) before `collected` — do not hard-wire store-only as impossible to change |

**CY meeting note:** Dual-confirm (store-only vs both required) is provisionally store-only; revisit with CY — see `doc/MEETING_AGENDA.md`.

### 2.3 Seller journey (MVP) — monthly-batch-centric

- Sell stays on WhatsApp / IG (out of app).  
- **New order:** **manual entry only** (no screenshot / AI draft). Seller create gets easier over time by **reusing saved customer and prior order information** (account-optional — persistence does not require the customer to have signed up). **No line items** on create (see §1.1). See **§2.3.1 Order create fields** for the full fill list.  
- Short public order code (opaque, URL-safe — e.g. `#A7K2` style) is **system-generated** on confirm **plus** membership in that **one calendar-month batch** with a visible **monthly batch identifier**.  
- **Packing photo (per order) — sales/confirmation photo, not status `packed`:**  
  - After a sale, CY already photographs **all the cards ordered** and sends that to the customer — normal process.  
  - That photo is **attached to the order** (can be at / soon after create; aligns with his process).  
  - Shown on public tracking **and** on store scan — proof of what’s in the order (replaces any typed item list).  
  - **Does NOT mean the bag is packed for store drop.** Status **`packed`** is set on the separate seller **Packing page** (§2.3.6) via **Mark packed** (`packing` → `packed`).  
  - **Do not** frame photo as “optional at create / required before Ready” friction that assumed photo = packing complete.
- **Send WA (post-create button):** After order create, a button opens a tab to **WhatsApp Web** with prefilled **text + tracking URL** only. QR-in-WA is **out of scope**. See **§2.3.3**.  
- **Print sticker / label (required identity):**  
  - Brand + large order ID  
  - **Monthly batch identifier** (must be clearly readable on the physical sticker — e.g. `DEC26TAY`)  
  - **QR** encodes absolute tracking URL `https://www.cycollects.com/o/{code}` (resolves order → batch); monthly batch id is **printed** beside it for humans  
  - Phone / thermal-friendly layout  
  - **Not on sticker:** customer name · line items · store badge  
- **Seller home / monthly drop framing:** Orders accumulate into **this month’s batch** across many sales sessions. Home shows month + progress cards; separate actions for Create / Prepare drop / Share store link — see **§2.3.5**. Avoid “today’s drop” / weekly primary language.  
- **Primary ops path — Monthly batch → store (core security model):**  
  - Orders for a store are grouped into that store’s **one batch per calendar month** (all weeks of the month share it; e.g. early-November + mid-November orders → November batch).  
  - When handing off to the store, work is organized **by month** (that full monthly batch), not by week.  
  - **Each month, pass a link to the store.** Store opens it, scans QR (sees order + packing photo), and **confirms** handoff → **simple store success message**; customer gets **branded thank-you + handwriting anim** after collect/confirm (see §2.5 / §2.5.1 / §2.8). Link is `/batch/{token}` for that monthly batch.  
  - **Link lifetime:** remains usable until **all orders in that monthly batch are fulfilled (collected)**; then it can expire/close. **Not** a fixed 48h expiry.  
  - **Security boundary:** the link is unguessable and **only exposes information for orders in that monthly batch**. Store staff do **not** manage another app account.  
  - Use **Packing page** (“Packed X of N”, multi-session) then **Prepare drop / Mark ready for pickup** / **Share store link** when Chong Yao is ready to drop — if unpackeds remain, **warn + confirm → force-advance** those through `packed` then `ready` (**Q18 LOCKED** — §2.3.6).
- **Overdue unfulfilled orders:** Seller dashboard notifies Chong Yao when an order has not been fulfilled for longer than the configured threshold. Threshold lives on a **settings page**: `overdue_threshold_days`, **default 30** (product default described as “1 month”; day-level granularity). Clock starts **from drop** (Ready during **Prepare drop / Mark ready for pickup**) — **DECIDED** §2.12 D1 / §2.3.4.  
- Per-order status edits remain for exceptions only — not the designed happy path.

#### 2.3.1 Order create fields (seller fills / confirms)

Working list for Stanley to review. Intake path is **manual create** (and later **reuse of saved customer / prior order info**). No chat screenshot / AI draft. **No line items.**

| Field | Required / optional | Notes |
| --- | --- | --- |
| Customer name | **Required** | From brief seller journey; reusable from prior saved customers (guest or linked account) |
| Customer phone (MY) | **Required** | Malaysian phone; used for WA deep link; reusable from prior saved customers; **DECIDED** match key for later guest→account attach (see §2.6 / §7 Q21 = **A phone**) |
| Pickup store | **Required** | Collect point; drives monthly-batch grouping with store context. **Default:** last-used store (see §5) |
| Monthly batch assignment | **Required** | Calendar month of **sale** for that store — **same batch whether placed in week 1 or week 2+ of that month**. **Default:** current calendar month’s batch for the selected/default store (see §5). **If a month has no sales, do not create that batch.** (**DECIDED** §7 Q10) |
| Packing photo (sales/confirmation of cards) | **Attach when taken** (typically at / soon after create — aligns with CY’s process) | Photo of **all cards ordered**; customer-visible proof of contents on tracking + store scan. **Not** a status-`packed` signal. Do **not** gate Ready on this photo as if it meant packing complete. |
| Status `packed` (seller packing) | **Recommended before Mark ready / Share store link** | Separate from packing photo — **Mark packed** on **Packing page** advances `packing` → `packed` (§2.3.6). On drop with unpackeds: warn + confirm force-advance (**Q18 LOCKED**) |
| Notes | Optional | Seller-only notes / exceptions |

**Removed from create (do not add back):** line items / product picks / name × qty lists. Rationale: many cards for this flow aren’t in-system catalog stock; filling items on create doesn’t make sense (§1.1).

**System-set on create (seller does not type these):** public order code · initial status (`confirmed`) · tracking key · `source` (`manual`) · `created_by` · timestamps · sticker/QR identity derived from order code + monthly batch id · persistence of customer/order info for later reuse · `customer_id` nullable if guest (saved guest customer row / fields still retained).

**Not on the create form:** sticker print layout fields (printed later from order + batch), helper batch scanner token, status-event history, chat screenshot, AI draft fields, product catalog / line items.

### 2.3.2 Progressive ease of use (saved customer + order info)

**Product rule:** The system **saves customer information and order information over time**, whether or not the customer has an account (account-optional). Seller create should get easier by reusing prior customers (name / phone) and prior order patterns (e.g. store) where product UX allows.

- Does **not** require customer signup.  
- Does **not** invent a full new customer-facing UX beyond what is already specified in §2.4.  
- Does **not** reuse “line item patterns” — line items are out of product for this ops app.  
- Soft signup / guest→account match are **DECIDED** (§2.12 D1): soft dismissible card in v1; attach by **phone** — keep a short note only; do not expand inventively.

### 2.3.3 Post-create WhatsApp Web button (text + tracking URL only)

**Product feature:** After Chong Yao creates an order, a **button** opens a browser tab to **WhatsApp Web** with the compose box prefilled for that customer’s phone and message text that includes the tracking URL (align with existing `wa.me` / `web.whatsapp.com/send?phone=&text=` pattern).

**Locked for MVP (Stanley 2026-12-03):** WA Web = **text + tracking URL only**. Customer opens the link → sees status / packing photo (sales/confirmation) / QR on the tracking page when Ready.

| Approach | MVP? | Notes |
| --- | --- | --- |
| Prefill text + tracking URL | **Yes — in scope** | Only WA design we build |
| Embed / attach QR **image** in the WA compose box | **Out of scope** | Stanley: ignore / not needed; deep link cannot do this anyway |
| “Copy message + download QR” two-step | **Out of scope for MVP** | Do not add design pressure |
| WhatsApp Business / Cloud API media | **Out of scope for MVP** | Heavier; not this session |

Remove any product pressure to put a QR image inside the WhatsApp message.

### 2.3.4 Overdue unfulfilled orders (seller dashboard + settings)

**Product rule:** Dashboard notifies Chong Yao if an order is **not fulfilled** for more than **X** time.

| Setting | Value |
| --- | --- |
| Key | `overdue_threshold_days` |
| Default | **30** (product default described as “1 month”) |
| Granularity | **Days** (settings page allows day-level values) |
| Surface | Seller **settings page** + dashboard notification when threshold exceeded |

“Fulfilled” here means the order reached **collected** (handed to customer with store confirm).

**Overdue clock start — DECIDED (Stanley 2026-12-03): from drop**

| Rule | Locked meaning |
| --- | --- |
| Trigger | Clock starts when CY performs the **drop action** for that order: order becomes **`ready`** via **Prepare drop / Mark ready for pickup** (drop prep for that order / its monthly batch). |
| Not from | **Not** from order create; **not** from Ready alone outside that drop-prep path; **not** from batch share-link alone. |
| Concrete event | Prefer **status → Ready during drop prep** as the timestamp source (same action as Mark ready for pickup / Prepare drop for that order). |
| Threshold (unchanged) | `overdue_threshold_days` default **30**; **day** granularity; settings page. |

See §2.12 D1 / §7 Q25 (closed).

### 2.3.5 Recommended seller UX — monthly drop (multiple sales → one drop)

**Context:** CY runs **many sales sessions** during the month, then roughly **one monthly drop** to the store. The UI should make that mental model obvious — **not** “today’s drop” or weekly language.

**Recommended seller framing:**

| Surface | Recommendation |
| --- | --- |
| Seller home | Cards like **“This month’s batch — {Store} — {N} orders / {ready}/{pending}”** + packing progress **“Packed X of N”** (progress, not a daily schedule) |
| Create anytime | **Create order** anytime during the month — orders **accumulate into the current monthly batch** across sales sessions; attach packing photo when taken (sales/confirmation) |
| Packing | Open **Packing page** for that monthly batch — see **§2.3.6** (**print stickers first**, then modes + multi-session) |
| Prepare drop | Separate action when ready to hand off: **“Prepare drop / Mark ready for pickup”** for that monthly batch — used for **CY self-drop** Ready marking (**provisional Q3**); advances `packed` → `ready`; if unpackeds remain → **warn screen** (**Q18 LOCKED** — §2.3.6) |
| Share store link | Separate action: **“Share store link”** for that month’s batch (fulfillment-lived `/batch/{token}`) — store link defaults to **Collected + confirm** (**provisional Q3**); same unpackeds warn UX |
| Language | Prefer **month + progress** (“This month’s batch”, “Packed 8 of 12”, “Ready 12 / Pending 4”). **Avoid** weekly/daily framing (“today’s drop”, “this week’s orders”) as primary copy |
| Optional lists | **“Sales this month”** (orders accumulating) vs **“Not yet packed”** vs **“Ready to drop”** (orders ready for store handoff) |

**Separate actions (do not collapse into one button):**

1. **Create order** — anytime during the month (feeds current monthly batch; attach sales/confirmation packing photo when available)  
2. **Packing page** — **print all stickers** for the batch (print-all / print remaining) **before packing starts**, then **Mark packed** (`packing` → `packed`; one-by-one / bulk / partial bulk); leave and return across sessions until **Packed X of N** is done  
3. **Prepare drop / Mark ready for pickup** — when CY is ready to send the monthly batch to the store; advances `packed` → `ready` (unpackeds → warn + force-advance — §2.3.6); CY self-drop Ready path  
4. **Share store link** — pass the monthly batch scanner link to the store (Collected + confirm mode); same unpackeds warn UX if needed  

Update helper / WA copy away from “Today’s drop” toward month-batch language (see §6).

### 2.3.6 Seller Packing page (status `packed` ≠ packing photo)

**Clarification (Stanley 2026-12-03):** After a sale, CY photographs all cards ordered and sends that to the customer — part of normal process. That **packing photo is a sales/confirmation photo**. It does **not** mean the order has status **`packed`**.

| Concept | Meaning |
| --- | --- |
| **Packing photo** | Sales/confirmation photo of the cards ordered; attach at / soon after create; show on tracking + store scan as proof of contents |
| **Status `packed`** | CY has packed the bag but has **not** dropped it at the store yet — primary signal is **order status**, set via Packing page **Mark packed** (`packing` → `packed`) |

#### Product: Packing page (Stanley locked — 2026-12-03; print-stickers step added evening)

All of the following are **required** — not optional polish:

1. **Print stickers first (before packing starts)** — Packing flow includes a step/page for CY to **print all stickers** for the batch (**print-all** / **print remaining**). Stickers go on bags before / as packing proceeds.  
2. **Page of batch orders** — Packing page scoped to **one monthly batch**; presents that batch’s orders.  
3. **Mark packed** — primary action transitions status **`packing` → `packed`** (writes a **StatusEvent**).  
4. **Three modes** — seller chooses among one-by-one, bulk, and partial bulk (table below).  
5. **Multi-session** — progress persists across visits to the **same** batch Packing page.

**Scope:** Page shows **orders for one monthly batch**. CY prints stickers, then advances orders to **`packed`** via **Mark packed**.

**Modes CY can choose (all three required):**

| Mode | Behavior |
| --- | --- |
| **1) One-by-one** | **One order on the page at a time** → **Mark packed** (`packing` → `packed`) → advance to the next unpacked |
| **2) Bulk** | **Mark packed** on **many / all** selected (or remaining) orders in one action |
| **3) Partial bulk** | Multi-select a **subset** of the batch → **Mark packed** on that subset only |

**Multi-session rule (locked):** Packing is **not** locked to finishing the whole batch in one go. CY can **leave and return later** to the **same monthly batch** Packing page. Progress **persists** across visits (`packed` vs still `packing` survives). Reopening the page resumes where he left off — do **not** design a single-go wizard that resets or requires finishing all N in one sitting.

#### Wire into monthly drop flow

| Surface | Behavior |
| --- | --- |
| Batch / seller home | Show packing progress **“Packed X of N”** for this month’s batch (count of status ≥ `packed` / batch size as product UX defines) |
| Entry | From month-batch card / batch detail → open **Packing page** for that batch |
| Before packing | **Print stickers** step — print-all / print remaining for the batch |
| Resume / filter | On Packing page, filter or focus **unpackeds** (status still `packing`) so multi-session resume is obvious |
| Before Mark ready | If any selected / included orders are still **not** `packed` → **unpackeds warning UX** (**LOCKED** — below) |
| Before Share store link | Same unpackeds warning UX if unpackeds remain |
| Copy | Prefer “Packed 8 of 12 — 4 left” over implying the packing photo means packing is done |

#### Unpackeds gate — **LOCKED (Stanley 2026-12-03)**

**Plain English:** During drop (**Mark ready** / prepare drop), if CY includes/ticks orders that are **not packed yet** (still `packing`):

1. Show a **warning screen**: are you sure? these orders might not be packed.  
2. Two buttons:  
   - **(1) Go back** — let him change selection  
   - **(2) Confirm proceed**  
3. On **confirm proceed**: for those unpackeds, advance **`packing` → `packed` → `ready` in quick succession**. Each step is logged as its own **StatusEvent** (two rows from `packing`; three if somehow still `confirmed` — unlikely). Audit must show **packed then ready** — not a single jump that skips `packed`. Optional note e.g. `"bulk drop with unpackeds confirmed"`.  
4. Orders already **`packed`**: just **`packed` → `ready`** (one StatusEvent).  
5. **Do not** leave unpackeds as not-ready while only marking others ready. Locked path = warn + on confirm advance them through packed → ready.

| Rejected alternative | Why not |
| --- | --- |
| Block until all packed | Stanley chose warn + confirm proceed with force-advance |
| Continue without updating unpackeds | Explicitly rejected — confirm must advance them |

See §7 Q18 (**CLOSED**).

### 2.4 Customer journey (MVP)

As currently specified after this session’s edits:

1. Customer receives a **WhatsApp** message with a **tracking URL** only (seller sends via post-create **WhatsApp Web** button — text + URL; **no QR image in WA** — §2.3.3).  
2. Customer opens public page `/o/{code}` — **no login required**.  
3. Page shows: brand, order code, **monthly batch identifier**, status, pickup location, and the **packing photo** (sales/confirmation of cards, when attached) — packing photo is the **proof of what’s in the order**. **No typed line-item list.**  
4. Status updates as the order moves through the status machine (usually because it was processed inside its **monthly batch**). Updates are **live-ish**: poll / light refresh OK for v1.  
5. When status is `packed`: show honest **Packed** on tracking (default — prefer visibility over soft-hiding as Packing).  
6. When status is `ready`: large QR + “Show this at the counter” / display **Ready for pickup** — QR / page must surface the **monthly batch identifier** consistently with the physical sticker.  
7. **At pickup (after store scan):** status remains **`ready`** until store confirms. Tracking page can prompt the customer to **confirm the order using the packing photo** (show picture, ask them to confirm contents). Customer must still have a clear way to **show the QR again** (e.g. dismiss confirm → back to Ready QR, or a persistent “Show QR” control).  
8. **After successful collect/confirm:** show a short **branded thank-you** with CY Collects design identity **and a handwriting / write-on animation** (Apple-style stroke “Thank you” or similar — **not** a static text dump). This is where the branded thank-you lives — **not** on the store employee view. Full design contract: **§2.5.1** / **§2.8**. Polish may follow the vertical slice, but the requirement stays in the contract so design does not forget it.  
9. Soft signup card — **DECIDED A** (§2.12 D1 / §7 Q15): show a soft dismissible “create account / save orders?” card on the tracking page in v1 — non-blocking (account-optional; can dismiss and still track). If they sign up later, system **attaches historical guest orders by phone** (**DECIDED A** — §2.12 D1 / §7 Q21).  
10. Poll / light refresh OK for v1 (hard realtime not a blocker).  

**Customer status labels:** Confirmed · Packing · Packed · Ready for pickup · Collected.

**Customer-visible tracking contents (locked this session):** brand · order code · monthly batch identifier · status · pickup location · packing photo (sales/confirmation) · Ready-state QR · (at pickup) packing-photo confirm prompt + way back to QR · **branded thank-you after collect (incl. handwriting anim)** · soft signup card (dismissible). **Not** a line-item / product list.

**Customer journey extras:** Stanley confirmed **no more customer UX** to lock before build beyond what’s already specified. Soft signup + guest→account match are **locked**. Dual-confirm is **provisionally store-only** (§7 Q27 **A**) with architecture ready to switch to both-required later — revisit with CY. Do not invent additional customer UX here.

### 2.5 Batch scanner journey (MVP) — monthly store link (security boundary)

This is the **main field workflow** and the **core security model for store access**: scoped to a **monthly batch**, not an add-on, and **not** “another app account for the store.”

- **Each month**, seller passes a link to the store for that month’s batch.  
- Seller prepares the store handoff as a **monthly batch** (store + month + member orders) → helper link `/batch/{token}` for that group.  
- **Link lifetime (fulfillment-based):** link remains usable until **all orders in that monthly batch are fulfilled (collected)**; then it can expire/close. **Not** a time-based 48h rule. The **monthly batch identifier** remains the lasting label on bags/stickers.  
- Store / helper opens link on phone — **no login, no store account**; UI should show which **monthly batch** (month id + store) they are scanning.  
- **Security boundary:** the link is unguessable and **only exposes information for orders in that monthly batch** (batch-scoped order list; minimal PII). No visibility into other months’ or other stores’ orders.  
- Camera / QR scanner: scan each bag’s sticker QR (QR resolves order and confirms it belongs to this monthly batch).  
- **On scan — show full order + packing photo:** store sees enough order info for that bag to hand it over safely, **including CY’s packing photo** (proof of contents for the counter).  
- **Confirm handoff (required — not scan-only):** helper **explicitly confirms** they passed the bag to the customer → that order moves **`ready` → `collected`** (store-only authoritative **for now**). Locked UX: **scan → order detail (with photo) → Confirm button below the order detail** (§7 Q24 **A**). Scan alone does **not** change status; **no `awaiting_confirm`**.  
- **Store success after confirm (NOT branded thank-you):** show store a **normal confirm success message** — simple / functional (e.g. “Handoff recorded” / “Collected”). **Do not** put the branded CY Collects thank-you or handwriting animation on the store employee view.  
- **Customer branded thank-you:** after successful collect/confirm, the **customer** tracking view shows the short **branded thank-you** with CY Collects design identity **+ handwriting / write-on animation** (§2.4 / §2.5.1 / §2.8).  
- Customer tracking should reflect the scan / confirm progress live-ish (see §2.4 / §2.5.1).  
- **Batch scan mode (provisional Q3):** store monthly link = **Collected + confirm**; CY marks **Ready** via seller **Prepare drop / Mark ready** (self-drop). Short plain explanation: §2.12 D2.  
- QR / order not in this monthly batch → graceful fail (do not touch other months’ or other stores’ orders).  
- After the batch is fully collected (link closed): read-only or dead link with clear message.  
- Token properties: unguessable, single-purpose, store-scoped, **monthly-batch-scoped**, lives until batch fulfillment complete.

#### 2.5.1 Proposed pickup / collect UX (store + customer)

**Thank-you placement (locked this clarification):**

| View | After successful collect/confirm |
| --- | --- |
| **Customer view** | Short **branded thank-you** with CY Collects design identity **+ handwriting / write-on animation** (see design requirement below) |
| **Store employee view** | **Normal confirm success message** only (simple / functional — **not** the branded thank-you; **no** handwriting anim) |

**Customer thank-you design requirement (brand + handwriting anim — 2026-12-03):**

| Rule | Meaning |
| --- | --- |
| Surface | **Customer** branded thank-you screen only (after successful collect/confirm) |
| Brand | CY Collects design identity (§2.8 palette / fonts) |
| Motion | Elegant **handwriting / stroke write-on** “Thank you” (or similar) in the spirit of Apple’s handwritten thank-you / draw-on style — **not** a static text dump |
| Timing vs slice | **Polish** that may follow the vertical slice, but **must stay in the design contract** so it is not forgotten |
| Suggested web approach (one-line, no code in this plan) | Lightweight SVG stroke-dashoffset / Lottie / CSS path animation |
| Store | Unchanged — simple success only; **no** branded thank-you, **no** handwriting anim |

**Happy path:**

1. Customer arrives with tracking page open (Ready QR) or bag sticker.  
2. Store opens monthly batch link → scans bag QR.  
3. **Store UI:** full order info for that bag **+ packing photo** (sales/confirmation) → helper verifies bag → **Confirm handoff** button **below the order detail**.  
4. **Customer UI (live-ish):** once scanned, prompt to confirm contents via **packing photo**; always leave a path to **show QR again**.  
5. **Store confirm** → order → `collected` (authoritative **for now**; architecture allows later switch to both-required).  
6. **Store UI:** normal confirm success message (e.g. “Handoff recorded · Collected”) — **not** branded thank-you; **no** handwriting anim.  
7. **Customer UI:** short **branded thank-you** with CY Collects design identity **+ handwriting / write-on animation**.  

**Status default (LOCKED):** after scan, stay on **`ready`** until store Confirm → **`collected`**. Optional UI-only “scanned” flag OK. **`awaiting_confirm` removed from product.**

**Locked for now (§7 Q27 A):** Store confirm = authoritative **collected**. Customer confirm = soft verification. Schema/events must allow switching to **both required** later without a rewrite. Revisit with CY — `doc/MEETING_AGENDA.md`.

### 2.6 Suggested data model (lean)

- **Store** — id, name, **store_code** (short code for monthly batch id — seed: **Games & Latte, Brunei**, `store_code = TAY`), active  
- **MonthlyBatch** *(central ops entity)* — id, **monthly_batch_code** (public identifier on sticker + UI; format `{MON}{YY}{STORECODE}` e.g. **`DEC26TAY`**), store_id, **year_month** (full calendar month key of **sale** — not a week key; **skip creating a batch for months with no sales**), order membership (all orders in that sale-month for the store), scanner token + mode (**store link = Collected + confirm**), link open until **all member orders collected** (then close; optional `closed_at` / derived from fulfillment — **not** a fixed 48h `expires_at` as the product rule), created_by, created_at  
- **Customer** *(identity + saved info; account optional)* — id; contact fields used for seller create / WA (e.g. name, phone, optional email); optional link to auth identity when they have an account; can exist as **guest-only** (no account) while still retaining saved customer data for reuse  
- **SellerUser** — reuse **existing admin login** for CY (no separate seller auth product) — **distinct from Customer** (store helpers are neither; they use batch links only)  
- **SellerSettings** *(or equivalent)* — at least `overdue_threshold_days` (integer days; **default 30**)  
- **Order** — id, code, **customer_id** (nullable when guest-only / not yet linked — or always point at a Customer row that may lack an account; either shape OK if guest persistence is clear), denormalized or guest snapshot fields as needed (`customer_name`, `customer_phone`, …) so orders remain complete without an account, store_id, **monthly_batch_id**, **status** (`confirmed` \| `packing` \| `packed` \| `ready` \| `collected` — primary packing/drop progress; **`packed`** means packed but not yet dropped), tracking key, timestamps, created_by, source (`manual`), optional notes, **packing_photo_ref** (sales/confirmation photo of cards ordered — shown on public tracking as proof of contents; **not** a status-`packed` signal). Optional derived/aligned `packed_for_drop` boolean **only if kept in sync with status** — do **not** use boolean as sole representation of packed. **No line-items / items array / product FKs for this ops app.** Public tracking path: **`/o/{code}`** → production URL `https://www.cycollects.com/o/{code}`.  
- **Guest → account backfill (link-on-signup):** When a customer later creates an account, system **attaches** historical orders and saved customer data to that account. **Match key DECIDED: phone only** (§2.12 D1 / §7 Q21 = **A**). After link: `Order.customer_id` / Customer ↔ auth identity resolves past guest activity.  
- **StatusEvent** *(required — keep a status_changes / StatusEvent table)* — order_id, **from → to**, **actor** (actor_type: `seller` \| `batch` \| `system` \| optional `customer` for packing-photo verify; actor_ref incl. monthly batch), **at**, optional **note** (e.g. `"bulk drop with unpackeds confirmed"`). **Every** transition writes a row — including quick-succession unpackeds advances (`packing`→`packed` and `packed`→`ready` as **separate** rows). Collect transitions reflect **helper confirm** on handoff (store-only authoritative **for now**; design for optional both-required later). **No seller force-override** for illegal jumps in v1 (unpackeds gate is an allowed logged path, not a silent illegal jump).  

Orders are created individually (manual) but **always attached to the single monthly batch for their sale calendar month** (week of placement does not create a separate batch; no-sales months get no batch); stickers show `monthly_batch_code` + QR encodes absolute tracking URL (not customer name, line items, or store badge); field processing is attached to that monthly batch via **batch-scoped** `/batch/{token}` (no store accounts; link until batch fully collected). Packing photo = sales/confirmation proof of contents; status **`packed`** is set on the Packing page (print stickers → Mark packed `packing`→`packed`; multi-session) — **not** a typed product list.

### 2.7 MVP routes (target)

| Route | Audience | Purpose |
| --- | --- | --- |
| `/login` | Seller | Auth |
| `/` or `/orders` | Seller | Home / order list framed as **this month’s batch** cards (store · N orders · ready/pending · **Packed X of N**) + overdue notifications — §2.3.5 / §2.3.6 |
| `/orders/new` | Seller | Manual create → assign monthly batch + packing photo (sales/confirmation); reuse saved customer/order info; **no line items** (§2.3.1) |
| `/orders/[id]` | Seller | Detail, packing photo, packing status, exception status, **WhatsApp Web** send button, print sticker |
| `/settings` | Seller | At least `overdue_threshold_days` (default 30; day granularity) |
| `/batches` or `/drop` | Seller | Monthly batches by store — packing progress + organize handoff by month; copy monthly store link |
| `/batches/new` | Seller | Open / create monthly batch for store + month → scanner link |
| `/batches/[id]` | Seller | Monthly batch detail (id, members, **Packed X of N**, open Packing page, copy link, progress / fulfillment) |
| `/batches/[id]/packing` (or equivalent) | Seller | **Packing page** for that monthly batch — **print stickers** (print-all / print remaining) then one-by-one / bulk / partial bulk; multi-session (§2.3.6) |
| `/o/[code]` | Customer | Public tracking at production `https://www.cycollects.com/o/{code}` + packing photo + QR + **branded thank-you after collect** (shows monthly batch id; **no line items**). Stanley’s “domain.com/order/:id” was shape-of-URL language — keep **`/o/{code}`** unless he later asks for `/order/:id` alias. |
| `/batch/[token]` | Store / helper | Scanner in **Collected + confirm** mode + **Confirm below order detail** + **simple success message**; monthly batch only; **no account**; link until all orders collected |
| Label / sticker print | Seller | Sticker with **brand + order id + monthly batch id + QR** encoding absolute tracking URL (no customer name / items / store badge) |

### 2.8 Brand

| Token | Hex |
| --- | --- |
| Brand | `#7D78A3` |
| Brand soft | `#A29CBB` |
| Brand deep | `#5f5a86` |
| WhatsApp green (CTAs only) | `#25D366` |

Fonts from pitch: **Outfit** (UI) + **Syne** (display). Mobile-first. Light UI. Do not invent a purple SaaS look beyond this palette.

**Customer thank-you motion (design contract):** After collect/confirm, the customer thank-you screen pairs brand identity with a **handwriting / write-on animation** (Apple-style elegant stroke “Thank you” — not static copy). Polish may land after the vertical slice; keep it in the contract. Suggested lightweight web approach: SVG stroke-dashoffset / Lottie / CSS path animation. **Store confirm stays simple success — no handwriting anim.** Full placement rules: §2.5.1.

### 2.9 Explicit non-goals (v1)

- Full e-commerce / cart / payments checkout  
- Replacing WhatsApp as sales channel  
- Mandatory customer accounts  
- Multi-tenant SaaS for other sellers  
- Inventory / stock management / **product catalog / line items for this ops flow** (different stockpile; packing photo = sales/confirmation proof of contents; status `packed` is separate)  
- Courier / shipping logistics  
- Fancy analytics dashboards  
- Pixel-perfect clone of pitch HTML animations  
- Primary UX based on interactive one-order status flipping in the field  
- Stickers / QR that omit the **monthly batch identifier**  
- Stickers that print customer name, line items, or store badge  
- Chat screenshot / AI draft order intake  
- Store handoff that ignores month grouping  
- **Weekly** (or other sub-month) batch splitting as the default product model — weeks within a month share one batch  
- Store / helper **app accounts** — monthly `/batch/{token}` link only, batch-scoped  
- Fixed **48h** batch-link expiry as the product rule (replaced by fulfillment-based lifetime)  
- Automatic **QR image** in WhatsApp message (Stanley: ignore / not needed; WA = text + tracking URL only)  
- “Today’s drop” / weekly-primary seller language as the main framing (prefer month + progress — §2.3.5)  

### 2.10 Suggested build order (monthly-batch-first)

1. Data model (**Store, MonthlyBatch keyed by calendar year_month — not week — with public monthly_batch_code, Customer (guest-capable) + SellerUser, Order → monthly_batch_id with nullable/linkable customer identity + packing_photo_ref + status (`confirmed`→`packing`→`packed`→`ready`→`collected`), required StatusEvent table, SellerSettings with `overdue_threshold_days`, saved customer/order persistence for reuse, link-on-signup path**) + seller auth + **manual** order create into the month’s single batch (**no line items**; week-spanning membership; defaults for store + current-month batch)  
2. **Monthly batch** create / open (store + **full calendar month** + all member orders across weeks) + batch detail showing **monthly batch identifier** + **Packed X of N** + Packing page entry + share helper / store link (fulfillment-lived token; closes when all orders collected; batch-scoped only)  
3. **Sticker print + QR** early — brand + order code **+ monthly batch identifier** on the physical sticker; QR encodes absolute tracking URL; **no** customer name / line items / store badge (do not defer label identity to polish)  
4. **Batch scanner** `/batch/[token]` (**Collected + confirm**) + scan → **order detail + packing photo** (stay `ready`) → **Confirm below detail** → `collected` + **simple store success message** + StatusEvent (`actor_type = batch`); enforce batch-only data exposure; close link when batch fully fulfilled  
5. Public tracking `/o/[code]` on `cycollects.com` (monthly batch id + packing photo; status labels incl. honest **Packed**; Ready QR; after scan: packing-photo confirm prompt + way to show QR again; **branded thank-you after collect** — handwriting anim may be stubbed until polish; poll/light refresh; **no line items**)  
6. Post-create **WhatsApp Web** send button (text + tracking URL only)  
7. Seller home **this month’s batch** cards + **Packing page** (print stickers → Mark packed `packing`→`packed`; modes + multi-session) + **Prepare drop / Mark ready** (`packed`→`ready`) + **Share store link** + **unpackeds warn UX** (**Q18 LOCKED** — §2.3.6)  
8. Seller **settings** (`overdue_threshold_days` default 30; day granularity) + dashboard overdue notifications (clock start **from drop** = Ready during drop prep — **DECIDED**)  
9. Soft signup card on tracking + guest→account attach by **phone** (§2.12 D1 **DECIDED**)  
10. Polish brand + empty states + error copy + progressive reuse UX for saved customers/orders + **customer thank-you handwriting / write-on animation** (§2.5.1 / §2.8 — contract item; OK after vertical slice)  

Vertical slice to prove the product: **manually create orders from different weeks of the same month into one monthly batch (no line items) → attach packing photo (sales/confirmation) → Packing page (Mark packed `packing`→`packed`; one-by-one / bulk / partial bulk; leave mid-batch and resume multi-session) → Prepare drop (`packed`→`ready`) → print sticker with monthly batch id + QR → store opens monthly batch link, scans (sees order + packing photo; stay ready), confirms handoff → simple store success → order collected → customer tracking shows branded thank-you + same monthly batch id / status + packing photo (and pickup confirm prompt; no item list)**. Handwriting anim is design-contract polish after the slice (§2.5.1).

### 2.11 Acceptance criteria (done means)

Seller: **existing admin login** · **manual** create into a **sale-month batch** (fields per §2.3.1 — **no line items**; Games & Latte / `DEC26TAY`-style id) · reuse saved customer/order info · attach **packing photo** · **Packing page** (print stickers → Mark packed `packing`→`packed`; one-by-one / bulk / partial bulk; multi-session; “Packed X of N”; unpackeds warn + force-advance **Q18 LOCKED**) · **WhatsApp Web** text + tracking URL · **sticker** brand + order ID + monthly batch id + QR → `https://www.cycollects.com/o/{code}` (no name / items / store badge) · **this month’s batch** home · **Prepare drop / Mark ready** (`packed`→`ready`) + **Share store link** · overdue settings (clock **from drop**) · every transition writes **StatusEvent**  

Customer: open `https://www.cycollects.com/o/{code}` · status (Confirmed · Packing · Packed · Ready for pickup · Collected) + **monthly batch identifier** + pickup + **packing photo** · QR when Ready · packing-photo confirm + show QR again · branded thank-you + handwriting anim · soft signup **A** · guest→account by **phone**  

Helper / store: monthly-batch link · **no account** · scan → order + packing photo (stay `ready`) → **Confirm below order detail** → `collected` (store-only **for now**) · simple success · fail if QR not in batch / link closed · **no `awaiting_confirm`**  

Ops: sale-month batches (skip empty months) · multi-session packing · print stickers before packing · required StatusEvent log · CRA + same Supabase + Vercel · ops alongside storefront · dual-confirm architecture allows both-required later · no force-override v1 · WA text + URL only · month + progress language  

### 2.12 Decisions Stanley must pick (plain prompts)

Remaining items below still need a letter. **D1 is locked** (2026-12-03).

#### D1 — Soft signup / guest→account / overdue clock — **DECIDED (2026-12-03)**

| Topic | Locked pick | Meaning |
| --- | --- | --- |
| Soft signup on tracking | **A** | Yes — soft dismissible “create account / save orders?” card on tracking page in v1 (customer can ignore and still track) |
| Guest→account match | **A — phone** | When a guest later signs up, attach historical orders by **phone only** |
| Overdue clock start | **From drop** | Clock starts when CY performs the **drop action** for that order: order becomes **`ready`** via **Prepare drop / Mark ready for pickup** (drop prep). **Not** from create; **not** from Ready outside that path; prefer Ready-during-drop-prep over batch share-link alone as the concrete trigger. Threshold unchanged: `overdue_threshold_days` default **30**, **day** granularity. |

*(Closes §7 Q15 / Q21 / Q25. Do not re-ask.)*

#### D2 — Ready vs Collected — **PROVISIONAL (Stanley 2026-12-03 evening)**

**Plain English:** “Ready” means the bag is at the store waiting for the customer. “Collected” means the customer actually took the bag (store confirmed handoff).

| Path | What happens | Who |
| --- | --- | --- |
| **Store monthly link** | Defaults to **Collected + confirm** — scan bag → see order + photo → Confirm below detail → Collected | Store staff (mostly; CY mostly drops himself but store still collects) |
| **CY self-drop / seller UI** | **Mark ready** from seller **Prepare drop / Mark ready** (packing/drop UI) — not the store scanner’s job | Chong Yao |

**Also locked with this:** Packing flow has a **print all stickers** step (print-all / print remaining) **before packing starts**.

Mark Q3 **provisionally decided** this way unless Stanley objects. Confirm with CY if useful — `doc/MEETING_AGENDA.md`.

#### D3 — Packing photo vs Packing page (clarified — no longer “photo gates Ready”)

**Locked clarification:** Packing photo = **sales/confirmation photo** of the cards ordered (can be at / soon after create). It does **not** mean status **`packed`**.

| Concept | What to build |
| --- | --- |
| **Packing photo** | Attach when taken; show on tracking + store scan as proof of contents. Do **not** treat as packed-complete friction gate. |
| **Packing page** | Seller page for a monthly batch: **print stickers first**, then **Mark packed** (`packing` → `packed`). Modes: **one-by-one**, **bulk**, **partial bulk**. **Multi-session** progress persists. Show **Packed X of N** on batch. |

#### D4 — Unpackeds gate — **LOCKED (Stanley 2026-12-03)**

**Warn + confirm proceed + force-advance.** If Mark ready / Share store link includes orders still on `packing`: warning screen → Go back **or** Confirm proceed. On confirm: unpackeds get `packing` → `packed` → `ready` in quick succession (**separate StatusEvents**); already-`packed` orders get `packed` → `ready`. Do **not** leave unpackeds not-ready. Full UX: §2.3.6 / §7 Q18.

---

## 3. Current repo reality — architecture locked

This workspace is **not** a greenfield order-tracking app today. It is a **Create React App + TypeScript + Tailwind + Supabase** storefront / admin with:

- Customer: home, products, services, cart, want-to-buy, login/register/profile  
- Admin: inventory, categories, services, users, want-to-buy  
- Existing Supabase schema around `products`, `services`, `carts`, `categories`, etc.  
- Package name still `temp-app`; README describes a generic CRA + Supabase starter  
- Hosting: **already on Vercel**  
- Production domain for tracking / stickers / WA: **`https://www.cycollects.com`**

There is **no** orders / monthly batches / stores / status-events model yet, and **no** `/o/[code]` or `/batch/[token]` flows.

**Architecture — DECIDED (Stanley 2026-12-03 evening):**

| Topic | Decision |
| --- | --- |
| Repo fate (Q1) | **Same app/repo** — keep storefront + **add** order-tracking ops routes alongside (Stanley: “can it not be together?” → yes, together). Not replace; not separate repo. |
| Stack (Q11) | **Stay CRA** + React Router + Supabase. *(Why we asked: brief §10 suggested Next.js for greenfield; this repo is already CRA — we asked rather than silently migrate. Not that Stanley forgot a decision.)* |
| Supabase (Q12) | **Same** Supabase project as the storefront |
| Hosting (Q13) | **Vercel** (already) |
| Seller auth (Q9) | CY uses **existing admin login** — no separate seller auth product |
| Force-override (Q14) | **No** in v1 |

Existing storefront products are **not** the catalog for this ops packing flow (different stockpile; see §1.1).

---

## 4. Planned work for this chat (after alignment)

**This pass (2026-12-03 evening):** Stanley’s §7 answers locked into this file; CY meeting checklist created at **`doc/MEETING_AGENDA.md`**. Still **no implementation** until Stanley says go.

When Stanley says go:

1. ~~Lock product deltas + architecture~~ — **done** this pass (status machine + unpackeds Q18 locked; remaining: CY revisit items in meeting agenda; logo assets later).  
2. Implement in the **monthly-batch-first** build order; vertical slice first:  
   **manual create into monthly batch → packing photo (sales/confirmation) → Packing page (print stickers → Mark packed `packing`→`packed`; modes + multi-session) → Prepare drop (`packed`→`ready`) → sticker → store scan (order + photo; stay ready) + confirm below detail → simple store success → collected → customer branded thank-you + track**.  
3. Then WA Web (text + URL) → seller month-batch Prepare drop / Share link + unpackeds warn UX + home cards → overdue settings (clock **from drop**) → polish + reuse UX + soft signup card + guest→account attach by **phone** (D1 locked).  
4. Document env vars, first seller (existing admin), seed store **Games & Latte** (`TAY`), monthly batch id format `{MON}{YY}{STORECODE}`, production base `https://www.cycollects.com`.

**Next step (Stanley):** later — not starting vertical slice in this docs pass (§7 Q22). Temporary HTML flow visualization remains a **later** planned step (§7 Q23) — not created yet.

**Process note (parent preference):** for future asks that are **read-only**, parent may spawn a **separate read agent** so Stanley doesn’t wait on writers — no product/code change required for that preference.

---

## 5. Defaults I will use if you say “go” without answering a non-blocking item

From brief §12 / agent instructions — only when architecture is not blocked:

| Topic | Default / locked |
| --- | --- |
| Ops model | **Monthly batch-first** — one batch per **sale** calendar month; weeks do not split; **no batch if no sales that month** |
| Grouping rule | Same sale calendar month → same batch (e.g. Nov week 1 + Nov week 2 → November batch) |
| Store handoff | Organized **by month**; monthly batch id on sticker; **monthly store link** only exposes that batch |
| Helper / store access | Fulfillment-lived `/batch/{token}` — until **all orders collected** — **no store accounts**; **not** 48h |
| Store collect UX | Scan → **order + packing photo** → **Confirm below order detail** → collected → **simple store success** (**DECIDED** Q24 A) |
| Customer thank-you | After collect/confirm → **branded thank-you + handwriting anim** on **customer** view only |
| Dual confirm | **Store-only** authoritative **for now** (Q27 A); soft customer verify; **architecture allows both-required later** |
| Status machine | `confirmed` → `packing` → `packed` → `ready` → `collected` (**no `awaiting_confirm`**) |
| StatusEvent | **Required** table — every transition logged (from, to, actor, at, optional note); quick succession = separate rows |
| Customer pickup page | Live-ish poll/refresh; packing-photo confirm; show QR again; branded thank-you; stay `ready` until store confirm |
| Customer status copy | Confirmed · Packing · Packed · Ready for pickup · Collected (honest Packed) |
| Stores | Multi-store in model; **seed one:** Games & Latte, Brunei, `store_code = TAY` |
| Who drops | **Mostly CY himself** (Q8) |
| Drop UX | Seller home = **this month’s batch** + **Packed X of N**; Create / Packing (print stickers first; Mark packed) / Prepare drop (`packed`→`ready`) / Share store link |
| WA send | Post-create **WhatsApp Web** = **text + tracking URL only** |
| Production URLs | Base **`https://www.cycollects.com`**; tracking `https://www.cycollects.com/o/{code}` |
| Overdue | `overdue_threshold_days` default **30**; clock **from drop** (§2.12 D1) |
| Batch mode | **Provisional:** store link = **Collected + confirm**; CY **Mark ready** from seller packing/drop UI (Q3) |
| Monthly batch id format | **`{MON}{YY}{STORECODE}`** e.g. **`DEC26TAY`** (Q5); store_code configurable |
| QR payload | Encodes **absolute tracking URL** only; monthly batch id **printed** on sticker / shown in UI (Q17) — “both” = order via URL + batch id visible |
| Stack | **Stay CRA** + Supabase (Q11) |
| Supabase / host | **Same** project (Q12); **Vercel** (Q13) |
| Auth | **Existing admin login** for CY (Q9); customers optional / separate |
| Soft signup / guest→account | Soft dismissible card (**A**); match by **phone** (**A**) |
| Packing photo | Sales/confirmation; **≠ status `packed`** |
| Status `packed` | **Packing page** Mark packed (`packing`→`packed`); primary representation (not boolean-only) |
| Unpackeds gate | **LOCKED Q18:** warn screen → Go back / Confirm proceed → force-advance unpackeds `packing`→`packed`→`ready` (separate StatusEvents) |
| Force-override | **No** in v1 (Q14) |
| Order intake | **Manual only** |
| Line items / product model | **Out of product** |
| Pickup store default | **Last-used store** (only seed store for now → Games & Latte) |
| Monthly batch default | **Current sale calendar month’s batch** for selected store; create batch only when there are sales |
| Sticker contents | Brand + large order ID + monthly batch id + QR; **no** customer name, line items, or store badge (Q6 locked) |

---

## 6. Reference copy (updated this session)

**WA confirm** (prefilled via post-create WhatsApp Web button; text only — no QR image in compose)

```text
Order confirmed ✅
Track here:
{url}

Show this when you collect.
```

**Batch (helper / monthly store link)** — fulfillment-based lifetime; **month + progress** language (avoid “Today’s drop” as primary)

```text
This month’s batch — scan here:
{url}

Link stays open until all orders in this month’s batch are collected.
```

*(Helper message may include the monthly batch identifier explicitly — confirm preferred copy. Reminder: link is unguessable and only exposes that monthly batch’s orders.)*

**Store success (after confirm handoff)** — simple / functional; **not** branded thank-you

```text
Handoff recorded — Collected.
```

**Customer branded thank-you (after successful collect/confirm)** — short; CY Collects design identity **+ handwriting / write-on animation** (not static text dump; polish OK after vertical slice — §2.5.1 / §2.8). Suggested approach: SVG stroke-dashoffset / Lottie / CSS path animation.

```text
Thanks for collecting with CY Collects.
```

**Example fixtures (same monthly batch):** `#A7K2` placed week 1 of December + another order placed week 2 of December → both in **`DEC26TAY`** · Ahmad · 012-3456789 · **Games & Latte (Brunei)** · packing photo attached · tracking `https://www.cycollects.com/o/A7K2` · **no line items**

**Grouping reminder:** week of placement never creates a separate batch inside the same sale calendar month. No sales in a month → no batch for that month.

---

## 7. Questions for Stanley — locked answers (2026-12-03 evening)

### Blocking

1. **Repo fate — DECIDED:** **Same app/repo** — keep storefront + **add** order-tracking ops routes alongside existing site. Stanley asked “can it not be together?” → **together** (not replace storefront; not separate repo). Closest to brief option **C**.

2. **Forgotten proposal deltas — DECIDED:** **No further forgotten deltas.** Plan as updated is correct.

3. **Default batch scan / Ready vs Collected — PROVISIONAL:**  
   - **Store monthly link** → **Collected + confirm** (scan → detail → Confirm).  
   - **CY self-drop** → **Mark ready** from seller packing/drop UI (**Prepare drop / Mark ready**).  
   - **Added product:** before packing starts, Packing flow has **print all stickers** (print-all / print remaining).  
   - Plain explanation: §2.12 D2. Provisional unless Stanley objects; confirm with CY if useful.

4. **Tracking link domain — DECIDED:** Production **`https://www.cycollects.com`** for tracking links, stickers, and WA.

5. **Monthly batch identifier — DECIDED:** Format **`{MON}{YY}{STORECODE}`** e.g. **`DEC26TAY`**. Per store per month. Seed store code **`TAY`** (configurable). Example pattern from Stanley; store “Games & Latte” uses `TAY` for now.

6. **“Store batch” phrasing — DECIDED:** Remove **store badge only**; **monthly batch id stays** on sticker.

### Product / ops

7. **Stores — DECIDED:** One store for now — **Games & Latte, Brunei** (`store_code = TAY`).

8. **Who drops — DECIDED:** **Mostly CY drops himself.**

9. **Seller auth — DECIDED:** Seller = CY uses **existing admin login** (no separate seller auth product).

10. **Batch join month — DECIDED:** Calendar month of **sale**. If a month has **no sales**, **skip creating** that batch. (Answers “sale month.”)

### Technical

11. **Stack — DECIDED:** **Stay CRA.** *(Why we asked: brief §10 suggested Next.js for greenfield; repo already CRA — asked rather than silently migrate; not that Stanley forgot a decision.)*

12. **Supabase — DECIDED:** **Same** Supabase project as the storefront.

13. **Hosting — DECIDED:** Already on **Vercel**.

14. **Force-override — DECIDED:** **No** force-override in v1.

15. **Soft signup — CLOSED / DECIDED:** **A** — soft dismissible card in v1 (§2.12 D1).

16. **Logo assets — OPEN / later:** Generate options later for CY to choose (Stanley will ask agent again). Placeholder OK until then. See `doc/MEETING_AGENDA.md`.

17. **QR payload — DECIDED:** QR encodes **absolute tracking URL** e.g. `https://www.cycollects.com/o/{code}` (Stanley’s “domain.com/order/:id” = URL identifies the order — keep path **`/o/{code}`**). Monthly batch id is **printed** on sticker / shown in UI. “Both” = order identity via URL + batch id visible on sticker/UI — **not** a second payload inside the QR unless later requested.

### Product — packing / create / customer

18. **Unpackeds gate — LOCKED (Stanley 2026-12-03):** Warn screen if drop includes orders still on `packing` (“are you sure? these might not be packed”) → **Go back** or **Confirm proceed**. On confirm: unpackeds advance **`packing` → `packed` → `ready`** in quick succession (**separate StatusEvents** each; optional note e.g. bulk drop with unpackeds confirmed). Already-`packed` orders: **`packed` → `ready`**. Do **not** leave unpackeds not-ready. **No block-until-all.** Full UX: §2.3.6 / §2.12 D4.

19. **Create fields — DECIDED:** §2.3.1 list **OK** as written.

20. **Customer journey extras — DECIDED:** **No more** customer UX to lock before build beyond what’s specified (+ provisional dual-confirm).

21. **Guest→account match — CLOSED / DECIDED:** **A — phone only** (§2.12 D1).

### Process

22. **Next step — DECIDED for this pass:** Docs lock + meeting agenda; **next implementation step later** (Stanley will say when).

23. **HTML flow viz — planned later:** Still **do not build yet**; note only.

### Store confirm / overdue / dual confirm

24. **Store confirm UX — DECIDED:** **A** — Scan QR → order detail (with packing photo) → **Confirm button below the order detail**.

25. **Overdue clock — CLOSED / DECIDED:** **From drop** (§2.12 D1).

26. **WA QR — CLOSED for MVP:** Text + tracking URL only.

27. **Dual confirm — LOCKED FOR NOW + CY revisit:** **A — store-only** marks `collected`; customer soft verify. Architecture must allow switching to **both required** later. Revisit with CY — `doc/MEETING_AGENDA.md`.

---

## 8. Out of scope until you ask

- Writing application code, schema migrations, or UI  
- Temporary HTML flow visualization (planned for a later step — see §7 Q23; not created yet)  
- Deleting or gutting the existing storefront (ops is **added alongside**, not a replace)  
- Committing / pushing / deploying  
- Re-opening unpackeds gate (§7 Q18 — **LOCKED**; warn + force-advance) or reintroducing **`awaiting_confirm`**  
- Inventing a full customer UX beyond §2.4 + persistence / guest→account rule (soft signup **A** + match by **phone** locked §2.12 D1)  
- Building a product catalog or line-item intake for this ops flow  
- WhatsApp Cloud API / **QR image in WA message** (Stanley: out of scope for MVP; WA = text + tracking URL only)  
- Separate seller auth product (reuse existing admin login)  
- Seller force-override for illegal status jumps in v1  

---

## 9. Alignment checklist (Stanley)

Mark when ready:

- [x] §7 Q1 repo fate — **same app; keep storefront + add ops**  
- [x] §7 Q2 — **no further deltas; plan correct**  
- [x] §7 Q3 batch mode — **provisional:** store link Collected+confirm; CY Mark ready from seller UI; print stickers before packing (§2.12 D2)  
- [x] §7 Q4 production domain — **`https://www.cycollects.com`**  
- [x] §7 Q5 monthly batch id — **`{MON}{YY}{STORECODE}`** e.g. `DEC26TAY`  
- [x] §7 Q6 — **store badge only removed**; monthly batch id stays  
- [x] Thank-you placement — customer branded thank-you; store = simple success (§2.5.1)  
- [x] Customer thank-you handwriting anim in design contract (§2.5.1 / §2.8)  
- [x] Packing photo ≠ status `packed`  
- [x] **Packing page** — print stickers first + Mark packed (`packing`→`packed`) + one-by-one / bulk / partial bulk + multi-session (§2.3.6)  
- [x] Status machine — `confirmed` → `packing` → `packed` → `ready` → `collected`; **`awaiting_confirm` removed**  
- [x] StatusEvent table required (every transition; quick succession = separate rows)  
- [x] §7 Q7–Q10 — Games & Latte / mostly CY drops / existing admin login / sale month (+ skip empty months)  
- [x] §7 Q11–Q14 — stay CRA / same Supabase / Vercel / no force-override v1  
- [x] §7 Q15 / §2.12 D1 soft signup — **A**  
- [ ] §7 Q16 logo — generate options later for CY  
- [x] §7 Q17 QR — absolute tracking URL `/o/{code}`; batch id on sticker/UI  
- [x] §7 Q18 unpackeds gate — **LOCKED:** warn + confirm → force-advance `packing`→`packed`→`ready`  
- [x] §7 Q19–Q20 create fields OK; no more customer UX  
- [x] §7 Q21 guest→account — **A phone**  
- [x] §7 Q22 next step — later (docs pass done)  
- [x] §7 Q24 store confirm — **Confirm below order detail**; stay `ready` until confirm  
- [x] §7 Q25 overdue from drop  
- [x] §7 Q26 WA QR out of scope  
- [x] §7 Q27 dual confirm — **store-only for now**; allow both-required later; **revisit with CY**  
- [x] Monthly drop + Packing page seller UX + unpackeds gate accepted  
- [ ] Stanley says **go** for implementation  
- [ ] CY meeting items in `doc/MEETING_AGENDA.md`  

---

## 10. Locked decisions summary (2026-12-03 evening pass)

| # | Topic | Locked |
| --- | --- | --- |
| Q1 | Repo | Same app — keep storefront + add ops routes |
| Q2 | Deltas | Plan as updated is correct |
| Q3 | Ready vs Collected | Provisional: store = Collected+confirm; CY = Mark ready; + print stickers before packing |
| Q4 | Domain | `https://www.cycollects.com` |
| Q5 | Batch id | `{MON}{YY}{STORECODE}` e.g. `DEC26TAY`; seed code `TAY` |
| Q6 | Sticker | Remove store badge only; batch id stays |
| Q7 | Store | Games & Latte, Brunei |
| Q8 | Dropper | Mostly CY |
| Q9 | Auth | Existing admin login |
| Q10 | Batch month | Sale month; skip empty months |
| Q11 | Stack | Stay CRA |
| Q12 | Supabase | Same project |
| Q13 | Host | Vercel |
| Q14 | Force-override | No in v1 |
| Q17 | QR | Absolute `…/o/{code}` URL; batch id printed |
| Q18 | Unpackeds gate | Warn + confirm → force-advance `packing`→`packed`→`ready` (separate StatusEvents) |
| — | Status machine | `confirmed` → `packing` → `packed` → `ready` → `collected`; **no `awaiting_confirm`** |
| — | StatusEvent | **Required** — every transition logged; quick succession = separate rows |
| Q19–20 | Fields / customer UX | OK; no more UX |
| Q22 | Next | Later |
| Q24 | Confirm UX | Button below order detail; stay `ready` until confirm → `collected` |
| Q27 | Dual confirm | Store-only for now; allow both later |

**Still open:** logo options later; CY confirmation items in meeting agenda (dual-confirm preference, etc.); Stanley’s explicit “go” to implement.

---

*Handoff · planning docs · updated 2026-12-03 evening · status machine + unpackeds locked · meeting agenda at `doc/MEETING_AGENDA.md` · no code · no HTML viz*
