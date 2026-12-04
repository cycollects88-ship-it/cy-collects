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

- [ ] **Keep for now:** Store confirm alone marks the bag **Collected**; customer packing-photo confirm is soft verification only  
- [ ] **Or switch later / now:** Both store **and** customer must confirm before Collected  
- [ ] Note: plan allows switching to “both required” later without a rewrite — ask CY which he prefers long-term  

### Unpackeds gate — LOCKED with Stanley (FYI for CY)

Stanley locked: if Mark ready / Share store link includes orders **not packed yet**:

- Show **warning** (“are you sure? these might not be packed”)  
- **Go back** (change selection) **or** **Confirm proceed**  
- On confirm: those unpackeds advance **packing → packed → ready** (each step logged); already-packed orders just **packed → ready**  

- [ ] CY aware / OK with that behavior (no need to re-pick A vs B unless he objects)

### Ready vs Collected / drop flow (provisional — confirm if useful)

- [ ] **Store link** = scan + confirm → **Collected** (customer pickup at store)  
- [ ] **CY himself** marks bags **Ready** from seller packing/drop UI when he drops  
- [ ] **Before packing:** print-all / print-remaining stickers for the batch — OK?  

### Seed store

- [ ] **Games & Latte, Brunei** as the only collect point for v1 — OK?  

### Batch id style

- [ ] Format like **`DEC26TAY`** (month abbrev + year short + store code) — OK with CY?  
- [ ] Store code **`TAY`** for Games & Latte for now — OK, or prefer something else (e.g. `GAL`)?  

### Tracking domain

- [ ] Production links / stickers / WhatsApp use **`https://www.cycollects.com`** (tracking like `/o/{code}`) — OK?  

---

## Brand / design (later)

- [ ] **Logo:** Stanley will ask the agent later to generate options; CY picks  
- [ ] No need to finalize logo assets in this meeting unless CY already has files  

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
