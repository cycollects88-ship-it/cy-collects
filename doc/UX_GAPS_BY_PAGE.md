# CY Collects - UX gaps by page / user / use case

**Date:** 2026-12-04  
**Tone:** Brutal honesty. Same bar as `doc/UX_BOOKS_APP_GAP.md` (~mostly weak).  
**Scope:** Analysis only. No app code changes.  
**Sources:** `doc/MOBILE_UX_AUDIT.md`, `doc/UX_BOOKS_APP_GAP.md`, `src/App.tsx` route map, spot-checks of Header / Navigation / Footer / AdminLayout / orders / packing / drop / tracking / batch / storefront pages.

**Functional gaps here; emotion gaps in [`doc/UX_EMOTION_GAPS_BY_PAGE.md`](./UX_EMOTION_GAPS_BY_PAGE.md).**
**Implementation prompts for these gaps (and the alive layer): [`doc/UX_IMPLEMENTATION_AGENTS.md`](./UX_IMPLEMENTATION_AGENTS.md).**

**Preface:** This file prioritized functionality (findability, tap targets, responsive chrome, phone-operable ops) because those basics fail. Emotion (trust, warmth, alive feedback, forgiveness tone, hobby personality) was under-specified here on purpose. That does not make emotion optional. Blunt pair: thank-you handwriting without mobile Login is delight-before-basics; stopping at FAB/tap targets would leave the app feeling cold. Use the emotion companion for Walter / Saffer / Norman feeling gaps by the same page → user → use case map. It now includes a motion / micro-feedback "alive" layer per page, not just copy.

**How Stanley should use this**

1. Walk the **Page checklist** at the bottom. Every major surface from `App.tsx` plus Header / Nav / Footer / Global should appear as an `##` heading.
2. Under each page, ask: *for this user + use case, is every real job covered?* If a job exists in product but has no bullet here, **that is a missing gap** (add it).
3. Severity: **Blocker** = cannot finish a primary job on phone · **Major** = painful / error-prone every session · **Minor** = polish / craft / secondary.
4. Do **not** treat silence as “OK.” If a use case section is empty of gaps, it means audits did not find a phone-bar failure for that job (still verify on device). Inflating OK is forbidden; weak chrome stays weak.
5. Cross-check against category narrative in `UX_BOOKS_APP_GAP.md` if a bullet feels soft. Prefer this file for functional completeness; prefer `UX_EMOTION_GAPS_BY_PAGE.md` for feeling; prefer `UX_BOOKS_APP_GAP.md` for book-principle depth.

**Rough product read:** Public `/o` and `/batch` shells clear a low phone bar when the URL is in hand. Storefront discovery and seller ops on phone mostly fail Krug / Mobile First / Tapworthy. Delight on thank-you does not cancel a missing Login.

---

## Header / Navigation (storefront chrome)

### User: Guest
#### Use case: Find Login / Register from any storefront page
- Login/Register exist in DOM but `hidden md:flex` → **0×0 hit area** on &lt;md. (Blocker)
- Why it fails book principles: Krug - next action must be findable without tribal `/login` knowledge; Mobile First inverted.
- Proposed fix direction: Always show Login (icon or working menu) on mobile; never rely on typing the URL.

#### Use case: Browse categories / reach Services
- “Browse Categories” is a dead stub (no click handler); category links only mount `hidden md:flex`. (Blocker)
- Why it fails: Broken signifier worse than no control (Norman / Krug); teaches distrust.
- Proposed fix direction: Real drawer/sheet with Home / Services / categories, or remove the fake button.

#### Use case: Request a card from header
- “Request a Card” also `hidden md:flex` - no mobile path via chrome. (Major)
- Why it fails: Same discovery failure; Guest must already know `/want-to-buy`.
- Proposed fix direction: Surface Request in the same mobile menu as Login, or a visible icon.

#### Use case: Search products
- Always-on search with `mx-8` squeezes logo; measured ~105px wide - placeholder unreadable. (Minor)
- Why it fails: Attention hierarchy inverted (Refactoring UI / Mobile First); chrome without payoff.
- Proposed fix direction: Icon-toggle search or full-width second row below `md`.

### User: Customer | Seller/Admin (logged in)
#### Use case: Open account menu (Profile / Admin Panel / Sign out)
- Account dropdown is **hover-only** (`group-hover`). Unreliable on touch. (Blocker after login)
- Why it fails: Affordance / mode never starts on phone (Saffer / Tapworthy); recovery from “I’m logged in” is broken.
- Proposed fix direction: Tap toggle + outside tap to close.

#### Use case: Cart badge
- Cart icon works; badge count can show. Does **not** compensate for missing auth/nav. (Not a pass - partial chrome)
- Why it fails: Partial chrome is not product clarity.
- Proposed fix direction: Keep cart; fix auth/nav first.

---

## Footer

### User: Guest | Customer
#### Use case: Reach About / Support
- “About Us” links to `/about` which has **no route** in `App.tsx` → dead end. (Major)
- Why it fails: UI lies; trust damage (Walter / Krug).
- Proposed fix direction: Ship an About page or remove/relabel the link (WA Contact is fine).

#### Use case: Browse categories from footer
- Category links work if categories load; mobile users who scroll far can use them as a backdoor. (Minor - uneven)
- Why it fails: Footer as primary nav recovery is Krug failure of header/nav, not a footer win.
- Proposed fix direction: Fix Nav; keep footer categories as secondary only.

#### Use case: Contact via WhatsApp / Instagram
- External WA + IG links are present and operable. No gap at phone-bar for “reach CY.”
- (No severity bullet - rare clear OK for this job.)

---

## `/` Home

### User: Guest
#### Use case: Enter the store and start shopping
- Inherits Header/Nav blockers: no Login, dead Browse Categories, crushed search. (Blocker - chrome)
- Why it fails: First viewport fails self-evident navigation (Krug); Mobile First inverted.
- Proposed fix direction: Fix Header/Nav before polishing home merchandising.

#### Use case: Trust the brand / hero
- Hero can show placeholder-ish product titles (audit: e.g. “qwe123”). Looks unfinished. (Major)
- Dual CTAs on busy art: weak contrast / weak primary. (Minor)
- Why it fails: Reflective trust before delight (Walter / Norman Emotional Design); hierarchy noise.
- Proposed fix direction: Real product content only; one clear primary CTA on phone.

### User: Customer
#### Use case: Find products via search/category deep link
- `?search=` / `?category=` scroll-to-grid works when params exist; discovery of those params on phone is weak (nav dead). (Major - path)
- Why it fails: Progressive disclosure debt; filter entry is desktop-only.
- Proposed fix direction: Mobile category sheet + usable search.

### User: Seller/Admin
#### Use case: Reach admin from storefront phone
- Blocked by hover account menu after login; Admin Panel link unreliable. (Blocker)
- Why it fails: Same door-after-auth failure; field day starts at broken chrome.
- Proposed fix direction: Tap account menu; optional sticky “Admin” when role=admin.

---

## `/services` Services

### User: Guest | Customer
#### Use case: Browse and add services
- Page stacks (hero → grid → info); `grid-cols-1 md:…` is mostly OK for layout width. (Minor overall)
- Reaches Services only via desktop nav or typing `/services` - mobile Browse Categories is dead, so **discovery** is weak. (Major - path)
- Why it fails: Content layout can be fine while the door is missing (Krug discovery ≠ form layout).
- Proposed fix direction: Fix Nav; then spot-check ServiceGrid add-to-cart targets on 390.

#### Use case: Understand service value props
- Marketing blocks are dense but readable; not the primary product job for monthly ops. (Minor if anything)
- Why it fails: Craft without fixing storefront doors is Walter basement still flooded.
- Proposed fix direction: Defer polish until auth/nav work.

---

## `/cart` Cart

### User: Guest | Customer
#### Use case: Review cart and order via WhatsApp
- Empty state + Continue Shopping are clear enough. Filled cart is single-column below `lg` - structurally OK. (No Blocker found for layout alone)
- Qty ± controls are short (`py-1`) - easy mis-taps. (Minor)
- Remove is icon-only ~20px - under Tapworthy 44px. (Minor)
- Why it fails: Motor limits / error prevention on dense row actions.
- Proposed fix direction: ≥44px qty and remove hit areas; sticky WA CTA on small screens if summary sinks.

#### Use case: Reach cart when logged out
- Cart icon is one of the few visible header actions on mobile - path exists. Relies on broken surrounding chrome for full journey. (Context only)

---

## `/want-to-buy` Want to buy (Request a Card)

### User: Guest
#### Use case: Submit a card request
- Submit requires auth; Guest sees login prompt with CTA to `/login`. Form itself is gated correctly. (OK constraint)
- Header “Request a Card” hidden on mobile → Guest often never finds this page. (Major - discovery)
- Why it fails: Gate is fine; door is missing (same pattern as Login).
- Proposed fix direction: Surface Request in mobile menu; keep auth gate for submit.

### User: Customer
#### Use case: Complete request after login
- Profile incomplete → forced profile completion before submit (extra hop). Reasonable constraint; copy/flow density is form-heavy. (Minor)
- Why it fails: Extra mode without strong thumb-friendly framing.
- Proposed fix direction: Inline minimal name/phone on the WTB form instead of full profile detour when possible.

---

## `/login` Login

### User: Guest → Customer | Seller/Admin
#### Use case: Sign in with email/password
- Form usable at 390 once arrived (audit measured). Invalid creds feedback is immediate and non-blaming. (OK **on the orphaned page**)
- Discovery from storefront is **Blocker** (see Header) - page clarity does not count as product clarity.
- Sign in ~38px tall; indigo CTA vs brand purple. (Minor on page; Major for brand consistency when combined with discovery)
- Why it fails: Tapworthy height; consistency tax across auth vs ops.
- Proposed fix direction: Brand purple + ≥44px CTA; still fix Header discovery first.

#### Use case: Forgot password / resend confirmation
- Links exist on the login page. Users who cannot find Login never reach them. (Blocker upstream)
- Why it fails: Forgiveness that is undiscoverable is theater (Norman recovery).
- Proposed fix direction: Same as surface Login on mobile.

---

## `/register` Register

### User: Guest
#### Use case: Create an account
- First/Last `grid-cols-2` → skinny twin fields on 390. (Major)
- Em-dash in phone helper copy (voice inconsistency vs hyphen preference). (Minor)
- Same discovery problem as Login when coming from storefront chrome. (Blocker upstream)
- Why it fails: Mobile disclosure too early; trust/voice friction.
- Proposed fix direction: `grid-cols-1 sm:grid-cols-2`; hyphen copy; surface Register with Login.

---

## `/reset-password` Reset password

### User: Guest | Customer
#### Use case: Set a new password from email link
- Stacked form shell similar to Login; no dedicated mobile audit screenshot. Likely usable if linked. (Unverified - treat as Major until device QA)
- Why it fails: Rocket Surgery - shipping optimism without phone proof.
- Proposed fix direction: Smoke on device; match Login sizing (≥16px inputs, ≥44px CTA, brand purple).

---

## `/profile` Profile

### User: Customer | Seller/Admin
#### Use case: Update name / phone / password; see guest-linked orders
- Page is protected; content stacks reasonably. Reaching Profile on phone requires hover account menu → **blocked**. (Blocker - path)
- Why it fails: Affordance failure after auth; soft-signup / guest-attach value dies if Profile is unreachable.
- Proposed fix direction: Tap account menu; ensure Profile link is thumb-reachable.

#### Use case: Change password
- Standard stacked fields; not deeply audited. Assume desktop-leftover density until proven. (Minor / unverified)
- Proposed fix direction: `text-base` inputs on small screens; ≥44px save.

---

## AdminLayout / admin nav

### User: Seller/Admin
#### Use case: Navigate ops on phone
- Drawer pattern OK in isolation; content remains `p-6` + `h-screen` + page H1 under `text-2xl` “{page} Management” + “Welcome, Admin” + avatar. Double titles. (Major)
- Nav links do **not** auto-close drawer on navigate → sticky overlay after tap. (Major)
- Mixes monthly-batch Orders with legacy Inventory / Categories / Services / Card Requests / Settings; Users route exists but is **absent from sidebar**. (Major - cognitive load + hidden Users)
- Why it fails: Shrunk desktop (Wroblewski); Hick’s / mental model dilution; forgiveness after nav.
- Proposed fix direction: Short mobile top bar; tighter padding; close drawer on route change; demote/gate legacy on small screens; add Users or drop the route.

#### Use case: Survive iOS keyboard / URL bar
- `h-screen` main column risks clipped chrome. (Minor)
- Why it fails: Viewport attention fight.
- Proposed fix direction: Prefer `dvh` / safe-area later.

---

## `/admin/orders` Orders list (seller home)

### User: Seller/Admin
#### Use case: See this month’s batch and pick the next job
- Create / Packing / Prepare drop / Share / Print as near-equal `py-1.5` chips. Plan says prioritize; UI says “pick a chip and hope.” (Blocker for phone ops)
- Order list is `overflow-x-auto` + multi-column table - sideways scroll under haste. (Blocker)
- Error UI can leak migration filenames / developer chrome. (Major)
- Live table overflow not re-screenshotted (auth blocked audit) - code pattern unambiguous; device QA still owed. (Major - verification gap)
- Why it fails: Hick’s; User Friendly field tools; Rocket Surgery unverified; trust on errors.
- Proposed fix direction: Card list below `md`; sticky Packing + Prepare drop; demote Print/Share; human error copy only.

#### Use case: Create first order when empty
- Empty CTA pattern is fine in isolation; surrounding chrome still hostile. (Minor relative)
- Proposed fix direction: Keep empty CTA; redesign list chrome.

---

## `/admin/orders/new` Order create

### User: Seller/Admin
#### Use case: Create an order quickly on phone
- Inputs `text-sm` (14px) → iOS often zooms on focus. (Major)
- Form is single-column-ish but sits inside dense AdminLayout padding. (Major context)
- Why it fails: Constraint failure at keyboard layer; Mobile First forms need 16px.
- Proposed fix direction: `text-base md:text-sm` on inputs; ≥44px primary Create; tighten layout padding on small screens.

---

## `/admin/orders/:id` Order detail

### User: Seller/Admin
#### Use case: Attach packing photo, WhatsApp customer, jump to packing/drop/sticker
- Max-width ~`3xl` stacks better than tables - relatively less bad than list/packing. (Still weak overall)
- Action row wraps many equal-weight buttons (WA / Print / Packing / Drop). No sticky primary. (Major)
- Em-dash-ish / special ≠ copy in photo messaging; status education is product-correct but dense. (Minor)
- Why it fails: Progressive disclosure / hierarchy; primary job not parked for thumb.
- Proposed fix direction: Prioritize photo + WA on phone; tuck secondary links; large photo attach control.

#### Use case: Understand status vs packing photo
- Copy correctly teaches photo ≠ Packed when it shows. Good mental model when readable. (OK for that teaching moment)
- Proposed fix direction: Keep teaching; enlarge type on phone.

---

## `/admin/batches/:batchId/packing` Packing

### User: Seller/Admin
#### Use case: Mark bags packed (one-by-one / bulk / multi-session)
- Modes are product-correct and **mobile-hostile**: `py-1.5` mode chips, H-scroll tables, `h-4 w-4` checkboxes. (Blocker)
- No sticky thumb-zone “Mark packed.” (Blocker)
- One-by-one large mono code is a rare good island undercut by table chrome. (Major context)
- No designed completion beyond toast; no strong in-UI undo. (Major)
- Why it fails: Saffer modes without phone triggers; Tapworthy; User Friendly counter/warehouse haste; Norman forgiveness.
- Proposed fix direction: Card/list UI; ≥44px mode toggles; large checkboxes; sticky Mark packed; clearer aftermath.

#### Use case: Know where to pack this month’s batch
- Entry is from Orders chips; no in-product “you are packing March” guidance strong enough under chrome noise. (Major)
- Why it fails: Clarity / cognitive load for tired CY.
- Proposed fix direction: Batch code + progress as sticky header; one primary mode default.

---

## `/admin/batches/:batchId/stickers` Stickers

### User: Seller/Admin
#### Use case: Print stickers (batch or single order)
- Product content (large order ID + batch id + QR) is right for thermal/human read. (OK product contract)
- Phone UI is still admin chrome + print flow - awkward as a phone job; printing is often laptop/desktop. (Minor on phone; Major if CY expects phone-driven print)
- Why it fails: Field mapping - phone is wrong tool unless “open print sheet” is the only job.
- Proposed fix direction: Keep large sticker canvas; simplify chrome on small screens (“Print” primary only).

---

## `/admin/batches/:batchId/drop` Prepare drop / Share

### User: Seller/Admin
#### Use case: Mark ready / share store link / force-advance unpackeds
- Rules are right: warn → confirm → force-advance with logged steps. (OK constraint design)
- Phone chrome: tiny chips, tiny checkboxes, H-scroll status table, share URL as `break-all` wall. (Blocker layout)
- Force-advance warn screen not proven large/loud under glare. (Major - unverified)
- “Share store link” vs “Prepare drop” naming muddies primary job from Orders entry. (Major)
- Why it fails: Shrunk spreadsheet; Hick’s naming; Rocket Surgery on warn UI.
- Proposed fix direction: Card list + sticky Mark ready / Confirm proceed; large copy-link control; align labels with one primary verb.

---

## `/admin/settings` Settings

### User: Seller/Admin
#### Use case: Set overdue threshold days
- Single primary field - job is clear. (Relatively OK job shape)
- Input `text-sm` → iOS zoom risk. (Major)
- Error path can surface migration filename in UI. (Major - trust)
- Why it fails: Keyboard constraint; anti-trust under stress.
- Proposed fix direction: `text-base` input; human-only error copy.

---

## Legacy admin CRUD (same AdminLayout)

Surfaces: `/admin` + `/admin/inventory`, `/admin/categories`, `/admin/services`, `/admin/users`, `/admin/want-to-buy`.

### User: Seller/Admin
#### Use case: Manage inventory / categories / services / users / card requests on phone
- Same pattern everywhere: `overflow-x-auto` tables, `whitespace-nowrap`, dense `px-6 py-4`, full-screen `w-screen h-screen` modals. (Major each; Blocker if mid-ops on phone)
- Contaminates monthly-batch mental model when CY dips in mid-pack. (Major)
- Users page not linked in sidebar - discoverability hole. (Major for Users)
- Why it fails: Mobile First never designed; cognitive load; modal/`100vh` iOS gaps (Minor on modals).
- Proposed fix direction: Card-or-scroll strategy; demote legacy nav on small screens; fix Users link or remove route; `dvh` modals later.

---

## `/o/:code` Order tracking (public)

### User: Customer | Guest (link in hand)
#### Use case: Check order status / packing photo
- Phone-first shell (max-width ~lg, no storefront header). Orientable once linked. (OK shell)
- Status labels centralized - consistent language. (OK consistency)
- Refresh control ~32px tall. (Minor)
- Soft-confirm / Ready QR modes product-aligned but undermined by small controls. (Minor → Major if mis-taps common)
- Why it fails: Tapworthy / forgiveness on secondary controls; shell is not the debt.
- Proposed fix direction: ≥44px Refresh and soft-confirm controls.

#### Use case: Collected → thank-you / soft signup
- ThankYouShell handwriting is deliberate delight after the job. Soft signup invite-not-trap (“tracking works without account”). (OK Walter sequencing + ethical Hooked)
- Soft-signup dismiss ✕ ~19×28; Create account ~36px tall. (Minor)
- Craft is ahead of storefront discovery elsewhere - basement still flooded. (Context - not a thank-you Blocker)
- Why it fails: Motor on dismiss; product-level Walter hierarchy fails upstream, not on this screen.
- Proposed fix direction: Enlarge dismiss / CTA hit areas; do not spend more craft budget here before Login/ops.

---

## `/batch/:token` Batch scanner (public ops)

### User: Store helper
#### Use case: Scan / enter code → confirm collect
- Idle → scan/manual → detail → Confirm → simple success is a clean loop when link works. Confirm is full-width tall emerald - looks confirmable. Confirm sits below detail (Norman mapping). (OK loop contract)
- Closed / invalid token states readable (audit smoke). (OK empty/error for those states)
- Manual code `text-sm`; “Scan again” underline text, not 44px. Fallback is second-class. (Major under haste)
- Camera denied/unsupported falls back to manual (good intent) but mode change easy to miss. (Major)
- Open-batch live camera + Confirm under glare **not** device-proven (Phase 3 / closed-token only in audit). (Major - verification)
- BarcodeDetector gaps on Safari-heavy store phones → silent degrade. (Major field risk)
- Why it fails: Field ops / Tapworthy on fallback; Rocket Surgery on open batch; Saffer mode visibility.
- Proposed fix direction: `text-base` manual input; large Scan again; loud camera-fallback banner; open-batch device QA day.

#### Use case: No store accounts; one monthly link
- Product model fits Games & Latte. (OK User Friendly model)
- Proposed fix direction: Keep; harden phone UI around the link.

---

## Global (cross-cutting only)

### User: All
#### Use case: See action feedback (toasts)
- `min-w-[300px]` + `fixed top-4 right-4` can clip on narrow viewports; can obscure controls. (Major)
- Why it fails: Feedback that overflows is weak feedback (Norman / Saffer).
- Proposed fix direction: Drop hard min-width; top-center on mobile; `max-w-[calc(100vw-2rem)]`.

#### Use case: Viewport / keyboard / safe area
- Viewport meta is present and correct - not the root cause of mobile pain. (OK meta)
- `h-screen` / `min-h-screen` / full-screen admin modals risk iOS URL bar / keyboard gaps. (Minor)
- Why it fails: Attention lost fighting chrome.
- Proposed fix direction: Prefer `dvh` / `fixed inset-0` where needed after Blockers.

#### Use case: Brand / visual system consistency
- Marketing/tracking (Syne/Outfit, gradients, handwriting) vs admin gray tables vs login indigo. Abrupt mode switch. (Major product feel)
- Em-dash heavy user-facing copy in several strings vs hyphen preference. (Minor)
- Why it fails: Consistency tax (Weinschenk); voice friction.
- Proposed fix direction: Purple auth CTAs; light admin type/spacing alignment; hyphen copy sweep after Must-fix.

#### Use case: Device QA honesty
- Admin packing/drop/orders tables and open-batch camera Confirm lack live authenticated phone proof in audit. (Major process gap)
- Why it fails: Rocket Surgery - gut feel ≠ tested.
- Proposed fix direction: Real admin session + open batch on a physical phone before calling ops “done.”

---

## Page checklist (did you miss X?)

Use this against `src/App.tsx` + chrome. Check each box when you have reviewed that section above for missing use cases.

**Storefront chrome**
- [ ] Header / Navigation
- [ ] Footer

**Storefront routes**
- [ ] `/` Home
- [ ] `/services` Services
- [ ] `/cart` Cart
- [ ] `/want-to-buy` Want to buy
- [ ] `/login` Login
- [ ] `/register` Register
- [ ] `/reset-password` Reset password
- [ ] `/profile` Profile

**Ops admin**
- [ ] AdminLayout / admin nav
- [ ] `/admin/orders` Orders list
- [ ] `/admin/orders/new` Order create
- [ ] `/admin/orders/:id` Order detail
- [ ] `/admin/batches/:batchId/packing` Packing
- [ ] `/admin/batches/:batchId/stickers` Stickers
- [ ] `/admin/batches/:batchId/drop` Drop
- [ ] `/admin/settings` Settings
- [ ] Legacy CRUD: `/admin`, `/admin/inventory`, `/admin/categories`, `/admin/services`, `/admin/users`, `/admin/want-to-buy`

**Public ops**
- [ ] `/o/:code` Tracking (incl. collected / thank-you / soft signup)
- [ ] `/batch/:token` Scanner

**Cross-cutting**
- [ ] Global (toast, viewport, brand consistency, device QA)

**Page-section count in this doc:** 22 `##` surfaces (Header/Nav, Footer, 8 storefront routes, AdminLayout, 7 ops routes, 1 legacy CRUD bucket, 2 public ops, Global).

---

*End. Reorganized for completeness checking. Harsh OK bar retained. No application code changed.*
