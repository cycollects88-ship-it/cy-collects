# Meeting agenda — Stanley ↔ Chong Yao (CY Collects)

**Purpose:** Checklist so Stanley remembers what to ask / confirm with CY before (or while) building order tracking.  
**Date filed:** 2026-12-03  
**Plan contract:** `doc/SESSION_ORDER_TRACKING_PLAN.md`

---

## How to use

- Walk the list with CY; tick when confirmed or decided.  
- Items marked **OPEN** need a real pick.  
- Items marked **provisional** are Stanley’s current default — confirm CY is OK or adjust.

---

## Product decisions to confirm with CY

### Dual confirm (store vs customer)

- [x] **Confirmed (2026-12-21):** Store confirm alone marks the bag **Collected**; customer packing-photo confirm is soft verification only  
- [ ] **Or switch later / now:** Both store **and** customer must confirm before Collected  
- [ ] Note: plan allows switching to “both required” later without a rewrite — ask CY which he prefers long-term  

### Unpackeds handling on drop — UPDATED per CY (2026-12-21)

- [x] **CY decision:** If there are unpacked goods (`confirmed` / `packing`) when marking ready, **automatically move them to the next month's batch** (e.g. `DEC26GAL` → `JAN27GAL`) instead of force-advancing them to Ready.

### Ready vs Collected / drop flow

- [x] **Store link** = scan + confirm → **Collected** (customer pickup at store)  
- [x] **CY himself** marks bags **Ready** from seller packing/drop UI when he drops  
- [x] **Before packing:** print-all / print-remaining stickers for the batch — OK  

### Seed store & customer pickup copy

- [x] **Games & Latte, Brunei** (`GAL`) as the only collect point for v1 — OK  
- [x] **Customer tracking pickup text (2026-12-21):** Show `"At event or [store name] (after event)"` (e.g. `At event or Games & Latte (after event)`).

### Order ID & batch id style

- [x] **Order IDs (2026-12-21):** Incremental `YYYYMM` + 4-digit sequence, e.g. `2026120001`, `2026120002`, …  
- [x] **Batch id:** Format like **`DEC26GAL`** (month abbrev + year short + store code)  

### Tracking domain

- [x] Production links / stickers / WhatsApp use **`https://www.cycollects.com`** (tracking like `/o/{code}`) — OK  

---

## Brand / design

- [x] **Logo (2026-12-21):** CY approved the bold uppercase `CY C[ghost]LLECTS` wordmark on deep violet (`public/cy-collects-logo.png`); updated across storefront, admin, tracking, thank-you, stickers, and app icons.

---

## Already locked with Stanley (FYI for CY — no need to re-debate unless he objects)

| Topic | Locked |
| --- | --- |
| Repo | Same site — keep storefront + add order-tracking ops |
| Stack / host | CRA, same Supabase, Vercel |
| Seller login | Existing admin login (CY) |
| Batch month | Calendar month of **sale**; no sales that month → no batch |
| Sticker | Brand + order ID + monthly batch id + QR; **no** name / items / store badge |
| Status machine | Confirmed → Packing → Packed → Ready for pickup → Collected (**no awaiting_confirm**) |
| Packing photo | Sales photo of cards ≠ status Packed |
| Packing page | Print stickers → Mark packed (packing→packed); one-by-one / bulk / partial; multi-session |
| Unpackeds on drop | Warn → confirm → force-advance unpackeds through packed then ready |
| StatusEvent log | Every status change logged (required) |
| Store confirm UX | Scan → order + photo → Confirm **below** detail (stay Ready until confirm → Collected) |
| WA | Text + tracking URL only (no QR image in WhatsApp) |
| Soft signup | Optional dismissible “create account?” on tracking |
| Overdue | Notify after ~30 days from drop/Ready (configurable) |

---

## Any other CY-facing product calls

Use this space if CY raises something the plan didn’t cover:

- [ ] _______________________________________________  
- [ ] _______________________________________________  
- [ ] _______________________________________________  

---

## After the meeting

- [ ] Update `doc/SESSION_ORDER_TRACKING_PLAN.md` with CY picks (especially dual-confirm + batch code if changed; unpackeds already locked with Stanley)  
- [ ] Stanley says **go** when ready to implement  

---

*Scannable checklist · Stanley ↔ CY · 2026-12-03*
