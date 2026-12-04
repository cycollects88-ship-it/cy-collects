# CY Collects — Mobile UX Audit

**Date:** 2026-12-04  
**Viewport:** ~390×844 (iPhone 12/13-class), `deviceScaleFactor: 2`, touch emulation on  
**Environment:** `http://localhost:3000` (CRA `npm start`)  
**Scope:** Documentation only — no CSS/component fixes in this pass  
**Screenshots:** `doc/mobile-audit-screenshots/`

---

## 1. Executive summary

The app feels hard on mobile for two different reasons that stack:

1. **Storefront auth discovery is broken.** At 390px, **Login and Register are present in the DOM but have zero hit area** (`hidden md:flex` on their parent). A logged-out phone user on `/` sees logo + squeezed search + cart only — no path to sign in unless they already know `/login`. That alone explains “I can’t login on mobile” for most real sessions.

2. **Seller/admin ops are desktop UI with a drawer bolted on.** `AdminLayout` hides the sidebar under a hamburger below `lg`, but page content stays **table + dense toolbar + `p-6` chrome**. That is exactly “shrunk desktop”: horizontal scroll tables, sub‑44px chips for Packing / Prepare drop, duplicated titles, and `h-screen` main columns. Ops was designed for laptop CY workflows, not thumb use at Games & Latte.

Public tracking (`/o/:code`) and batch scanner shells (`/batch/:token`) are comparatively healthy (max-width ~`lg`, single column, no storefront header). They still have small tap targets (Refresh 32px, dismiss ✕ ~19×28) but they are not the primary pain.

**Bottom line:** Fix storefront login discovery first (blocker for Stanley). Then treat admin as a **mobile ops redesign** (card list / sticky actions), not a media-query polish of the existing tables.

---

## 2. Evidence (what we saw)

### Method notes

- Browser: cursor-ide-browser MCP + CDP `Emulation.setDeviceMetricsOverride` `{ width: 390, height: 844, mobile: true }`.
- Screenshots in this tool are often **pillarboxed** (390px pane on a wider black canvas). That black void is **not** a CSS bug. Layout truth came from `Runtime.evaluate` (`innerWidth`, `scrollWidth`, element rects).
- **Admin authenticated UI was not reachable** without real credentials. `/admin/orders` and `/admin/orders/new` redirected to `/login`. Admin findings below combine that redirect evidence with a file-level layout audit.

### Route checklist

| Route | Reached? | Measured | Screenshot | Notes |
| --- | --- | --- | --- | --- |
| `/login` | Yes | `iw=390`, `scrollW=390`, form ~358px, email input **16px / 42px tall**, Sign in **38px** | `01-login-390.png`, `03-login-invalid-creds-390.png` | Form itself is usable. Invalid creds show red error. |
| `/` home | Yes | No H-scroll; search ~**105px** wide; Login/Register **w=0 h=0** | `02-home-390.png` | Browse Categories button has **no click handler**. |
| `/register` | Yes | First/Last in `grid-cols-2` (narrow twin fields) | `07-register-390.png` | Em-dash in phone helper copy. |
| `/admin/orders` | Redirect → `/login` | Auth gate only | (same as login) | No session; cannot screenshot orders table live. |
| `/admin/orders/new` | Redirect → `/login` | Auth gate only | — | Same. |
| Admin layout / packing / drop | Not authenticated | Code-only | — | See §3. |
| `/o/SMOKE01` | Yes (collected thank-you) | No H-scroll; Refresh **72×32**; Create account **120×36**; dismiss ✕ **19×28** | `04-tracking-SMOKE01-390.png` | Soft signup card OK; tiny dismiss. |
| `/batch/invalid-token-smoke` | Yes | No H-scroll | `05-batch-invalid-390.png` | Empty copy readable. |
| `/batch/smoke_batch_token_mar26tay_e2e01` | Yes (closed batch) | No H-scroll; `main` pad `24px 16px` | `06-batch-closed-MAR26TAY-390.png` | Closed state; camera UI not exercised (batch closed). |

### Login attempt (credentials)

- Tried `admin@test.invalid` / `wrong-password` → UI error: **“Invalid email or password. Please try again.”** (`03-login-invalid-creds-390.png`).
- No admin JWT/session available in this audit environment → **cannot confirm** live packing/drop/orders table overflow in the browser; code makes that pattern unambiguous.

### Viewport meta

`public/index.html` already has:

```html
<meta name="viewport" content="width=device-width, initial-scale=1" />
```

Viewport meta is **not** the root cause. (Theme-color and fonts are fine.)

---

## 3. Issue inventory

Severity: **blocker** = cannot complete a primary job on a phone · **major** = painful / error-prone · **minor** = polish.

| Sev | Page / route | What’s wrong | Likely root cause | Proposed fix (concrete) |
| --- | --- | --- | --- | --- |
| **Blocker** | Storefront `/` (and any `Layout` page) | **No visible Login/Register** on &lt;md. Measured Login/Register bounding boxes **0×0**. Cart only. | `Header.tsx` wraps auth links in `hidden md:flex` (lines ~147–161). “Request a Card” also `hidden md:flex`. | Always show a Login (or account) control on mobile: icon button → `/login`, or put Login in a working mobile menu. Do **not** rely on users knowing `/login`. |
| **Blocker** | `/` Navigation | **“Browse Categories” does nothing** — button with no `onClick` / no menu state. Categories only exist in `hidden md:flex` desktop strip. | `Navigation.tsx` ~38–45: mobile chrome is a dead stub; desktop links never mount below `md`. | Implement a real drawer/sheet: open on tap, list Home / Services / categories, close on navigate. Or drop the fake button and use a horizontal chip scroller that is **visible** on mobile. |
| **Blocker** | `/admin/*` (seller phone use) | Admin feels like **shrunk desktop**: wide tables, many action chips, heavy padding, fixed sidebar pattern. | `AdminLayout.tsx` drawer OK, but `main` is `p-6` + `h-screen`; pages use `overflow-x-auto` + `table.min-w-full` with 6+ columns (`OrdersPage.tsx`, inventory/users/services/WTB). Batch cards stack **5** `px-3 py-1.5` links. | Phase ops mobile: replace order **table** with stacked cards (code, customer, status, tap → detail). Put primary actions (New order, Packing) in a sticky bottom bar. Reduce `p-6` → `p-3`/`p-4` below `lg`. Keep tables from `md` up only. |
| **Major** | Header when logged in | Account menu is **`group-hover` only** — unreliable/broken on touch. Admin Panel / Profile / Sign out hard to reach. | `Header.tsx` ~119: `opacity-0 invisible group-hover:…` | Toggle on click/tap; close on outside tap. Same for any hover-only menus. |
| **Major** | `/admin/orders` batch cards | Action row wraps many **~28–32px-tall** chips (`py-1.5`); easy mis-taps for Packing vs Prepare drop vs Share. | `OrdersPage.tsx` ~291–337 | Full-width stacked buttons (min 44px) on small screens; keep chip row only from `sm`+. Prioritize Packing + Prepare drop; demote Print stickers. |
| **Major** | Packing / Drop / legacy admin lists | **Horizontal scroll tables** + **16px checkboxes** (`h-4 w-4`) for bulk pack/drop. | `BatchPackingPage.tsx`, `BatchDropPage.tsx`, `InventoryPage.tsx`, etc. | Card list + large row tap targets; checkboxes ≥24px with 44px hit padding. |
| **Major** | `AdminLayout` top bar | At 390px: hamburger + **`text-2xl` “orders Management”** + “Welcome, Admin” + avatar compete for width; page also renders its own `h1` “Orders” → double title. | `AdminLayout.tsx` ~170–192 + page headings | Mobile top bar: hamburger + short title only. Drop “Welcome, Admin” text below `lg`. Or remove page-level duplicate H1. |
| **Major** | Create order / settings forms | Inputs use `text-sm` (**14px**) → iOS Safari often **zooms on focus**. | `OrderCreatePage.tsx`, `SellerSettingsPage.tsx`, etc. | Force `text-base` (16px) on inputs below `md` (`text-base md:text-sm`). Login already measures 16px at 390 — keep that. |
| **Major** | Toast | `min-w-[300px]` + `fixed top-4 right-4` can clip/overflow narrow screens. | `Toast.tsx` ~55–57 | `max-w-[calc(100vw-2rem)] w-auto min-w-0`; prefer top-center on mobile. |
| **Minor** | Header search | Always-on search with `mx-8` squeezes logo; search measured ~105px — placeholder unreadable. | `Header.tsx` ~61–86 | Hide search behind icon below `md`, or move under header as full-width row. |
| **Minor** | `/o/:code` | Refresh 32px; soft-signup dismiss ✕ ~19×28. | `OrderTrackingPage.tsx`, `SoftSignupCard.tsx` | Min 44×44 hit areas (`p-3`). |
| **Minor** | `/register` | First/Last `grid-cols-2` → skinny fields on 390. | `RegisterPage.tsx` ~147 | `grid-cols-1 sm:grid-cols-2`. |
| **Minor** | Modals | Several admin modals use `w-screen h-screen` overlays; OK but keyboard/`100vh` on iOS can leave gaps. | e.g. `InventoryPage.tsx` modal wrappers | Prefer `fixed inset-0` + `min-h-dvh` / `100dvh` where needed. |
| **Minor** | Copy | User-facing **em dashes (—)** in several strings (register phone hint, orders intro, packing copy, batch scanner, tracking). | Multiple TSX files | Replace with hyphen or rephrase if brand prefers ASCII. Secondary. |

---

## 4. Cross-cutting patterns

| Pattern | Where | Impact |
| --- | --- | --- |
| **Desktop-only chrome** (`hidden md:*`) without mobile replacement | `Header.tsx`, `Navigation.tsx` | Auth + categories unreachable |
| **Hover menus** (`group-hover`) | `Header.tsx` user dropdown | Touch users lose account/admin entry |
| **Fixed sidebar + drawer** | `AdminLayout.tsx` (`w-64`, `-translate-x-full`, `lg:static`) | Pattern is fine; content density is not |
| **`h-screen` / `min-h-screen`** | Admin main column; many shells | iOS keyboard / URL bar can clip; prefer `dvh` later |
| **`overflow-x-auto` + `min-w-full` tables** | Orders, packing, drop, inventory, users, services, WTB | Classic shrunk-desktop scroll |
| **`whitespace-nowrap` cells** | Legacy admin tables (`px-6 py-4`) | Forces table min-width |
| **Tiny controls** (`py-1.5`, `h-4 w-4`, icon-only ✕) | Ops action chips, bulk checkboxes, soft signup | Mis-taps |
| **Dense padding** (`p-6` everywhere in admin) | Layout + cards | ~48px horizontal lost on 390 |
| **Desktop-first grids** | Mostly OK (`grid-cols-1 md:…`); register name row is the exception | Twin columns too early |
| **Viewport meta** | Present and correct | Not the bug |
| **iOS input zoom** | Admin `text-sm` inputs | Zoom-jank on focus |
| **Toast min-width** | `Toast.tsx` | Edge overflow |
| **Public ops shells** | `OrderTrackingPage`, `BatchScannerPage` `max-w-lg` | Relatively good mobile baselines |

---

## 5. Prioritized fix plan (proposals only)

### Phase 0 — Unblock login (½–1 day)

1. Surface **Login** (and Register) on mobile header or a working menu.  
2. Make **Browse Categories** real or remove it.  
3. Replace account **hover** menu with tap toggle.  
4. Smoke on a real phone: home → login → (with credentials) admin.

### Phase 1 — Seller phone ops (1–3 days)

1. `AdminLayout` mobile chrome: shorter top bar, tighter padding, no duplicate H1.  
2. `/admin/orders`: card list instead of table below `md`; 44px primary actions.  
3. Packing + Drop: mobile-friendly lists; enlarge checkboxes; sticky confirm/mark actions.  
4. Form inputs `text-base` on small screens.

### Phase 2 — Legacy admin + polish

1. Inventory / Users / Services / WTB: same card-or-scroll strategy.  
2. Toast width; register name stacking; tracking tap targets.  
3. Optional `100dvh` pass for keyboard.  
4. Em-dash copy sweep if desired.

### Phase 3 — Store helper camera day

1. With an **open** batch token, verify `QrCameraScanner` (`aspect-[3/4]` is already phone-first) + Confirm button size on device.  
2. Closed-token UI already OK (`06-batch-closed-…`).

---

## 6. Stanley’s claims — confirm / refine

### “I can’t login on mobile”

**Confirmed as a product UX blocker (discoverability), refined on mechanism.**

- Direct `/login` **works** at 390px (no H-scroll; fields usable; Sign in tappable).  
- From the storefront home at 390px, **Login/Register are invisible / untappable** (0×0 boxes under `hidden md:flex`).  
- So Stanley’s report matches: on a phone he **cannot find login**, not that the login form CSS is broken.  
- Separately, without valid credentials we also could not complete an admin session (expected). Invalid creds correctly error.

### “Admin feels like shrunk desktop”

**Confirmed in architecture; live table overflow not re-screenshotted (auth).**

- Redirect of `/admin/orders` → `/login` proved the gate.  
- Code shows the classic pattern: drawer sidebar + **multi-column `min-w-full` tables** + **chip toolbars** + **double titles** + **24px padding**. That is shrunk desktop by definition once the sidebar is tucked away.  
- Public `/o` and `/batch` do **not** share that problem — they already use phone-first shells. The pain is specifically **seller admin / legacy CRUD**.

---

## 7. Em-dash copy (secondary)

Spotted in user-visible UI strings (not only comments), including:

- Register: “Used only to attach past guest orders — match by phone…”  
- Orders: “This month’s batch — Create, Packing…”  
- Create order / packing / drop / tracking / batch scanner status lines  
- `public/index.html` meta description: “CY Collects — cards…”

No change in this audit; track as a copy pass if Stanley wants ASCII hyphens.

---

## 8. Screenshot index

| File | Content |
| --- | --- |
| `doc/mobile-audit-screenshots/01-login-390.png` | Login form |
| `doc/mobile-audit-screenshots/02-home-390.png` | Home — no Login; cramped header; dead Browse Categories |
| `doc/mobile-audit-screenshots/03-login-invalid-creds-390.png` | Invalid credentials error |
| `doc/mobile-audit-screenshots/04-tracking-SMOKE01-390.png` | Thank-you + soft signup |
| `doc/mobile-audit-screenshots/05-batch-invalid-390.png` | Invalid batch token |
| `doc/mobile-audit-screenshots/06-batch-closed-MAR26TAY-390.png` | Closed smoke batch |
| `doc/mobile-audit-screenshots/07-register-390.png` | Register; side-by-side names |

---

## 9. Top 5 blockers (for Stanley)

1. **Login/Register hidden on mobile header** — primary reason you “can’t login” from the store.  
2. **Browse Categories is a non-functional stub** — mobile nav is fake.  
3. **Admin ops = desktop tables + tiny action chips** — packing/drop/orders will feel shrunk on phone even after login.  
4. **Hover-only account menu** — after login, Admin Panel / Sign out are touch-hostile.  
5. **Need a real admin session on device** to finish visual QA of orders/packing/drop tables (blocked this audit by credentials).

---

*End of audit. No application code was changed; only this report and screenshots under `doc/`.*
