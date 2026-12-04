# CY Collects - UX books vs app gap analysis

**Page-ordered checklist (completeness):** see [`doc/UX_GAPS_BY_PAGE.md`](./UX_GAPS_BY_PAGE.md) for functional gaps by route → user → use case, and [`doc/UX_EMOTION_GAPS_BY_PAGE.md`](./UX_EMOTION_GAPS_BY_PAGE.md) for emotion / trust / microinteraction feeling gaps on the same map. Use those to ask “did we miss page X?”; keep this file for book-principle depth and the prioritized Must-fix / Should / Nice list.

**Date:** 2026-12-04  
**Tone:** Brutal honesty. Not balanced for balance’s sake.  
**Scope:** Analysis only. No app code changes.  
**Evidence:** `doc/MOBILE_UX_AUDIT.md`, `doc/mobile-audit-screenshots/`, `doc/SESSION_ORDER_TRACKING_PLAN.md`, spot-checks of Header, Navigation, Login, AdminLayout, Orders, Packing, Drop, Tracking `/o`, Batch `/batch`.  
**OK bar:** An item is **OK** only if it would pass a Krug / Norman bar on a real phone for a first-time user (self-evident, operable, feedback honest). Marketing-adjacent polish, “works on desktop,” half-wired chrome, or good product intent with bad phone UX = **WEAK**, not OK.

**Rough ratio this pass:** ~**20% OK / ~80% missing or weak** across section B bullets. That is intentional. The product is closer to “two phone-first shells bolted onto a desktop storefront + shrunk admin” than to a coherent mobile-first ops app.

**Shelf (similarities clustered; not one section per book):**

| Role | Books |
| --- | --- |
| **Core (Stanley named)** | *Microinteractions* (Saffer), *Designing for Emotion* (Walter), *Don't Make Me Think* (Krug), *The Design of Everyday Things* (Norman) |
| **Also merged** | *Emotional Design* (Norman), *Laws of UX* (Yablonski), *Mobile First* (Wroblewski), *Refactoring UI* (Wathan/Schoger), *Rocket Surgery Made Easy* (Krug), *User Friendly* (Kuang/Fabricant), *Hooked* (Eyal - ethical caution), *Creative Selection* (Kocienda), *100 Things Every Designer Needs to Know About People* (Weinschenk), *Tapworthy* / *Designing Mobile Interfaces* |

**Roles covered:** customer storefront, public tracking `/o`, batch scanner `/batch`, admin/seller ops (orders, packing, drop).

---

## A) Shared principles by category

Overlapping ideas across the wider shelf. Each bullet = what the books agree on + optional strongest voice.

### 1. Clarity / cognitive load / “don’t make me think”

- People scan; they do not read. Make the next action obvious without instructions. (**Krug** strongest; Weinschenk attention limits; Yablonski Hick’s / cognitive load.)
- Reduce choices at each step; progressive disclosure beats dumping every option at once. (**Krug**, **Wroblewski**, Weinschenk.)
- Self-evident navigation and labels beat cleverness. If users must hunt or guess, the design failed. (**Krug**, **Norman** DOET, **User Friendly**.)
- Usability testing finds what people actually miss; gut feel is not enough. (**Rocket Surgery**, Krug.)

### 2. Affordances, signifiers, feedback, mapping (Norman)

- Controls should look operable; labels/icons should signal what happens. Affordances without clear signifiers fail on screens. (**Norman** DOET; Tapworthy touch targets as signifiers.)
- Every action needs immediate, honest feedback (visual, copy, or both). Silence feels like failure. (**Norman**, **Saffer**, Yablonski feedback loops.)
- Mapping: action ↔ result should feel natural (tap row → detail; confirm under the thing you just verified). (**Norman**, Tapworthy.)
- Mental models: match language to how CY and customers already think (monthly batch, Ready for pickup, packing photo ≠ packed). (**Norman**, **User Friendly**, Weinschenk.)

### 3. Constraints and error prevention

- Prevent illegal or costly mistakes before they happen; constrain inputs and state transitions. (**Norman** DOET; Yablonski error prevention.)
- Prefer clear warnings + confirm for irreversible or risky advances over silent auto-jumps. (**Norman**, Krug.)
- Friendly recovery copy beats blame; say what went wrong and what to do next. (**Krug**, Walter trust.)
- Visual hierarchy and spacing reduce mis-taps that cause errors. (**Refactoring UI**, Tapworthy.)

### 4. Microinteractions (triggers, rules, feedback, loops, modes)

- Small moments have structure: trigger → rules → feedback → loops/modes. Design them on purpose. (**Saffer** strongest.)
- Modes must be obvious (one-by-one vs bulk; QR view vs soft-confirm). Hidden mode = user error. (**Saffer**, Norman.)
- Loading, success, and empty states are part of the interaction, not afterthoughts. (**Saffer**, Refactoring UI.)
- Craft in tiny details (timing, animation feel) compounds trust - but only after the job works. (**Kocienda**, Saffer, Walter.)
- Motion and feedback are the substance of a microinteraction, not decoration. See **A11** below.

### 5. Emotional design / trust / delight / personality

- Usable first, then pleasurable. Emotion without clarity is decoration. (**Walter** hierarchy of needs; **Norman** Emotional Design: visceral / behavioral / reflective.)
- Personality and brand voice build trust when consistent and honest. (**Walter**, Norman reflective.)
- Delight lands after the job is done (thank-you, soft invite) - never block the core task. (**Walter**, Krug.)
- Habit loops (*Hooked*) can deepen return use - use ethically: invite, don’t trap; soft signup with clear “tracking works without account” is the right pattern for this product. (**Eyal** with caution; Walter trust.)

### 6. Mobile / attention / progressive disclosure

- Design for small screens and interrupted attention first; desktop can grow. (**Mobile First**, Tapworthy / Designing Mobile Interfaces.)
- Thumb reach, ≥~44px targets, avoid hover-only. (**Tapworthy**, Wroblewski, Weinschenk motor limits.)
- One primary job per screen on phone; secondary actions tuck away. (**Wroblewski**, Krug, Refactoring UI.)
- Content priority: show what matters now; defer the rest. (**Mobile First**, Yablonski.)

### 7. Consistency and standards

- Same patterns for same jobs (status labels, primary purple CTAs, confirm under detail). (**Norman**, Krug conventions, Refactoring UI system.)
- Follow platform/web conventions unless breaking them adds clear value. (**Krug**, Tapworthy.)
- Visual consistency (type scale, spacing, color) reduces cognitive tax. (**Refactoring UI**, Weinschenk.)

### 8. Recovery / forgiveness

- Easy undo, dismiss, “go back,” and retry. Forgiveness builds trust. (**Norman**, Walter, User Friendly.)
- Destructive or force-advance paths need an explicit gate, then a clear aftermath. (**Norman**, Saffer feedback.)
- Soft opt-outs (Not now, dismiss signup) keep goodwill. (**Walter**, ethical *Hooked*.)

### 9. Hierarchy, spacing, and visual craft (cross-cutting)

- Hierarchy, contrast, and whitespace guide the eye before copy does. (**Refactoring UI** strongest; Norman visceral; Kocienda feel.)
- Fewer, clearer type sizes and one accent beat busy chrome. (**Refactoring UI**, Weinschenk.)
- Polish the feel of working flows; don’t spend craft budget on broken discovery. (**Kocienda**, Walter.)

### 10. Field / ops friendliness (User Friendly + mobile ops)

- Tools for real environments (store counter, packing table, phone in hand) must survive glare, haste, and one-handed use. (**User Friendly**, Tapworthy, Mobile First.)
- Expert users still need low friction for repeated tasks (bulk pack, scan → confirm). (**User Friendly**, Saffer loops.)

### 11. Motion, feedback, and aliveness (added after Stanley's critique)

Stanley asked whether the books ignore animation and small feedback. They do not; an earlier pass of this doc set under-weighted it. What the shelf says, briefly:

- **Feedback is multi-channel and proportional.** Visual, motion, sound, haptic; weight it to the importance of the moment; design how a repeated moment feels the 100th time vs the first. (**Saffer**: feedback, loops and modes, signature moments.)
- **Feedback must be immediate, informative, and prioritized; too much is as bad as too little.** (**Norman** DOET.)
- **Show system state so the conceptual model is visible** (progress, "camera is live", what just changed). (**Norman** DOET, **Saffer**.)
- **Personality shows in behavior; delight is a reward after effort or anxiety** (e.g. the Mailchimp "high five" after sending a campaign). Usable first, then pleasurable. (**Walter**.)
- **Visceral and behavioral pleasure raise tolerance and perceived usability.** (**Norman** Emotional Design; **Yablonski** Aesthetic-Usability.)
- **Respond within ~400ms and keep progress visible; people try harder as the goal nears; people remember peaks and endings.** (**Yablonski**: Doherty, Goal-Gradient, Zeigarnik, Peak-End.)
- **Movement draws peripheral attention; unannounced changes are missed.** (**Weinschenk**.)
- **Touch should feel physical: instant pressed state, perceived performance, feedback near the thumb.** (**Wroblewski**, **Clark** *Tapworthy*.)
- **Feel is judged in the hand, not on paper.** (**Kocienda**, **Krug** Rocket Surgery.)
- **Guard rail:** **Krug** is thin on animation itself; his contribution is that nothing may hide or delay the next action. **Eyal** loops stay ethical and out of scope.

Fuller treatment with per-page ideas: [`UX_EMOTION_GAPS_BY_PAGE.md`](./UX_EMOTION_GAPS_BY_PAGE.md) (alive kit, tiers, noise budget).

---

## B) CY Collects by category - OK vs missing / weak

**How to read this:** OK lists are short on purpose. If something “mostly works” on a laptop, it is still listed under Missing / weak for mobile-first. Product-plan intent without phone-usable UI is debt, not credit.

### 1. Clarity / cognitive load

**OK** (~few)
- Public tracking `/o` and batch `/batch` shells are single-column, max-width ~`lg`, no storefront header clutter. First-time phone users with a link can orient.
- Soft signup copy states tracking works without signing up (`SoftSignupCard`). That sentence is clear.
- Status machine language is product-aligned when you can see it: Confirmed → Packing → Packed → Ready for pickup → Collected; packing photo ≠ status `packed`.

**Missing / weak**
- Storefront Login/Register exist in DOM but `hidden md:flex` → **0×0 hit area**. First-time phone user on `/` has no door. Classic Krug failure: the form is fine; **finding the form is broken**. (`Header.tsx`, audit `02-home-390.png`.)
- “Browse Categories” is a dead stub (no click handler). Categories only on desktop strip. Fake control forces guesswork and burns trust harder than omitting the control.
- “Request a Card” also desktop-only in header. Another missing path on phone.
- Admin top bar “{page} Management” + page-level H1 doubles titles; “Welcome, Admin” fights space at 390px. Cognitive noise before any order work.
- Seller home / orders dumps Create / Packing / Prepare drop / Share / Print as equal-ish chips. Plan says “this month’s batch” with clear action priority. UI says “pick a chip and hope.” Hick’s law violation.
- “Share store link” and “Prepare drop” can both land on drop-ish routes with different labels. Two names, muddy primary job.
- Admin nav mixes monthly-batch ops (Orders) with legacy Inventory / Categories / Services / WTB. Mental model for CY’s primary job is diluted.
- Hero can show placeholder-ish product titles (e.g. “qwe123” on home screenshot). Looks unfinished. Reflective trust fails before delight.
- Orders error UI can surface migration filenames / developer chrome. Seller under stress should not decode repo internals.
- Login page itself is clear **only if** the user already knows `/login`. Clarity of an orphaned page does not count as product clarity.
- Register First/Last `grid-cols-2` too early on 390: twin skinny fields raise “did I fill this right?” tax.
- No in-product guidance for “where do I pack this month’s batch?” once on phone admin. Expert CY may memorize; first-time or tired CY will hunt.

### 2. Affordances, signifiers, feedback, mapping

**OK**
- Store Confirm sits **below** order detail after scan (Norman mapping; plan Q24). Passes the phone bar for that one moment.
- Login invalid-creds feedback is immediate and non-blaming when you are already on `/login`.
- Batch Confirm handoff uses a full-width, tall primary control (emerald `py-3`). Looks confirmable under thumb.

**Missing / weak**
- Account menu is **hover-only** (`group-hover`). No tap affordance. After login, Admin Panel / Profile / Sign out are unreliable on touch. Affordance failure after the hard part (auth).
- Soft-signup dismiss ✕ ~19×28; Tracking Refresh ~32px tall. Signifiers exist; targets lie about finger size.
- Bulk checkboxes `h-4 w-4` on packing/drop. Look tappable; easy to miss or mis-hit on phone. Wrong scale for ops density.
- Packing / Prepare drop / Share / Print chips look alike (`py-1.5`). Primary vs secondary not mapped. Signifier equality ≠ equal importance.
- Browse Categories looks like a menu and does nothing. Broken signifier is worse than no signifier.
- Cart badge count works as a badge; it does not compensate for missing auth/nav. Partial chrome is not a pass.
- Toasts exist (“Working…”, “Marked N packed”) but `min-w-[300px]` + top-right placement can clip on narrow viewports. Feedback that overflows is weak feedback.
- Login Sign in ~38px / indigo styling: under Tapworthy 44px bar; color drifts from brand purple. Half-done CTA craft.
- Packing one-by-one large mono code is a rare good island; surrounded by table chrome that undercuts the mapping “tap → work this bag.”
- Status stepper pills are dense `text-xs`. Readable enough on a calm desk; weak as touch signifiers.
- Camera denied / unsupported falls back to manual code (good intent) but manual input uses `text-sm` and “Scan again” is underline text, not a 44px control. Fallback path is second-class.
- No sticky “primary next action” bar on packing/drop. Mapping of “what do I do now?” floats into chip soup.

### 3. Constraints and error prevention

**OK**
- Auth gate redirects `/admin/*` → `/login`. Correct constraint.
- Unpackeds on drop use **warn → confirm → force-advance** with logged steps. Real prevention + explicit override (Norman).
- Scan alone does not collect; Confirm required. Correct irreversible gate.
- Soft signup is dismissible; not forced. Customer packing-photo confirm is soft (does not alone mark collected).

**Missing / weak**
- Mis-tap risk on dense chip rows and tiny checkboxes = accidental wrong status advance. The product invites the error it later tries to warn about.
- Admin `text-sm` inputs → iOS zoom on focus → form errors / rage taps / lost place. Constraint failure at the keyboard layer.
- Toast overflow can obscure nearby controls while reporting success/failure.
- No live admin-session mobile QA in audit (credentials). Shipping “probably fine tables” without device proof fails Rocket Surgery.
- Force-advance path exists but phone layout for the warn screen was not proven large / loud enough under counter glare.
- Batch token unguessable is a **security** win; it is not a UX constraint that helps first-time discoverability of seller tools.
- Register / create order flows do not prevent skinny twin fields or zoom-jank; input constraints are desktop leftovers.
- No strong lockout against double-submit visual chaos beyond disabled buttons in places; busy labels vary in clarity under stress.
- Horizontal-scroll tables encourage partial visibility of status columns → wrong-row decisions under haste.

### 4. Microinteractions

**OK**
- Batch scanner loop when the link works: idle → scan/manual → detail → Confirm → simple success. Clean Saffer loop for field handoff.
- Soft signup dismiss persistence (`readSoftSignupDismissed` / write) once the user successfully hits the tiny ✕.
- Customer collected → ThankYouShell handwriting stroke is a designed success moment (craft exists; see emotion section for sequencing debt).

**Missing / weak**
- Packing modes (print stickers → Mark packed; one-by-one / bulk / partial; multi-session) are **product-correct** and **mobile-hostile**. Modes live in `py-1.5` chips and H-scroll tables. Mode design without phone triggers/feedback = incomplete microinteraction.
- Drop Prepare / Share / unpackeds gate: rules are right; phone chrome makes the loop feel like a shrunk spreadsheet.
- Storefront search always-on, squeezed (~105px). Noisy chrome that does not earn attention on mobile. Trigger without payoff.
- Hover dropdown = incomplete trigger design for touch. Mode (menu open) never starts reliably.
- Handwriting thank-you craft exists for collected; seller packing/drop success states are plain toasts/text in hostile layouts. Craft budget spent downstream of broken discovery.
- Camera/confirm on **open** batch not fully exercised in audit (closed-token only). Claiming the loop is “done” without open-batch device proof is optimism.
- Loading states: public shells and orders spinner exist; many admin transitions feel abrupt (`location.href` reload on login success). Loop breaks immersion.
- Empty states: batch closed/invalid readable; storefront and admin empty moments elsewhere are uneven or still wrapped in desktop density.
- BarcodeDetector reliance: on Safari-heavy store phones, camera may silently degrade to manual. Mode change is easy to miss under counter pressure.
- Soft-confirm / Ready QR mode switches on tracking are product-aligned but Refresh / dismiss targets undermine the loop’s “I’m in control” feel.
- No designed “completion” microinteraction for Mark packed / Mark ready beyond toast. Expert CY gets no rhythmic close to the loop.

### 5. Emotional design / trust / delight / personality

**OK**
- Customer collected: branded thank-you + handwriting animation. Deliberate delight **after** the job, on a phone-first shell. Passes Walter sequencing for that screen.
- Soft signup is invite-not-trap (ethical *Hooked* / Walter): “Not now” + tracking still works.
- Store helper gets **simple** success (correct emotional separation: customer delight ≠ field ops theater).

**Missing / weak**
- Cannot log in from mobile storefront → brand trust collapses before any delight. Emotion without entry is decoration.
- Placeholder hero product names undercut reflective trust. Visceral purple/mascot energy cannot rescue “qwe123.”
- Admin/seller UI is cold gray tables on phone. Behavioral layer fails: tools feel hostile when CY is packing bags with one hand.
- Packing photo as proof of contents builds trust **when** the customer can open `/o`. Trust asset exists; storefront discovery still fails earlier in the journey.
- Em-dash heavy copy in several UI strings (register, orders intro, packing/drop/batch) vs Stanley’s hyphen preference. Voice inconsistency is small but real brand friction.
- Login indigo vs brand `#7D78A3` purple. Personality split between auth and ops.
- Hooked-style return loops (order history, re-engage) only lightly started via soft signup. Fine as MVP scope; do not call it a retention system yet.
- Thank-you craft is ahead of findability. Walter hierarchy of needs: the product polished the peak and left the basement flooded.
- Error copy that leaks migrations / internal paths is anti-trust under stress.
- Dead Browse Categories teaches users the UI lies. Emotional damage outlasts one session.

### 6. Mobile / attention / progressive disclosure

**OK**
- `/o` and `/batch` are phone-first shells (audit: comparatively healthy). Deep-link journeys clear this bar when the URL is in hand.
- Soft signup appears after collect, not mid-tracking panic. Timing of disclosure is right.

**Missing / weak**
- Storefront: desktop-only auth + categories; mobile is logo + crushed search + cart. **Mobile First** inverted. Attention budget wasted on unreadable search.
- Admin: drawer bolted on; content still table + `p-6` + `h-screen` = shrunk desktop. Wroblewski opposite of progressive enhancement.
- Action chips `py-1.5`; packing/drop/orders tables `overflow-x-auto` + `min-w-full`. Phone attention split across sideways scroll and tiny taps.
- Register First/Last `grid-cols-2` too early on 390. Disclosure of two fields at once without width.
- No sticky primary ops actions (Packing / Mark ready) for thumb zone. Primary job not parked where thumbs live.
- Login/register forms “stack well” only after tribal URL knowledge. Mobile discovery ≠ mobile form layout.
- Plan already frames seller home as “this month’s batch.” Plan is not UI. Progressive disclosure debt remains until cards + sticky actions ship.
- Header search always visible on mobile steals attention from brand and from the missing Login control.
- Admin drawer links may not auto-close on navigate → sticky overlay steals attention after the tap that should have settled the screen.
- `h-screen` / keyboard / iOS URL bar: full-screen modals and admin shells risk clipped chrome. Attention lost to fighting the viewport.
- Legacy admin lists (inventory, users, services, WTB) inherit the same table pattern. Phone progressive disclosure never designed.
- Open-batch camera day still Phase 3 in audit. Store attention under real glare unverified.

### 7. Consistency and standards

**OK**
- Customer status labels centralized (`ORDER_STATUS_CUSTOMER_LABELS` / StatusStepper). Same words across customer surfaces.
- Confirm-below-detail on store scan matches the product contract (consistency with plan, not just with itself).

**Missing / weak**
- Two visual systems: marketing/tracking (Syne/Outfit, gradients, handwriting) vs admin (default gray tables) vs login indigo. Abrupt mode switch for CY who lives in all three.
- Duplicate titles in admin chrome vs page.
- Hover menus on storefront vs tap drawer in admin: inconsistent interaction model across the same phone.
- Chip button styling repeats but hierarchy (primary Packing vs demote Print) is weak on mobile.
- Brand purple reused in many ops CTAs; login and some focus rings still indigo. “Almost the brand” is inconsistency.
- ConfirmDialog / AlertDialog pattern exists for some confirms; packing/drop still lean on inline chips and tiny checkboxes for high-stakes bulk. Pattern not applied where risk is highest.
- Toast placement/width not consistent with phone-safe feedback standards.
- Empty-state craft varies: batch closed is clear; storefront fake nav is not an empty state, it is a lie.
- Touch target standards (~44px) applied on batch Confirm and some soft-confirm buttons; ignored on chips, checkboxes, Refresh, dismiss. Inconsistent motor rules.
- Typography/spacing systems diverge so hard that “one app” fails the Weinschenk consistency tax.

### 8. Recovery / forgiveness

**OK**
- Unpackeds warn: Go back vs Confirm proceed. Explicit forgiveness gate for a costly advance.
- Soft signup: Not now + dismissible invite (persistence after dismiss).
- Tracking: Refresh after soft failures; silent poll keeps last good order on soft fail.
- Batch closed / invalid states explain end-of-life instead of cryptic 404-only (smoke screenshots).
- Camera denied/unsupported → manual code path (when the user notices it).

**Missing / weak**
- Once Login is undiscoverable, recovery is “type the URL.” That is tribal knowledge, not forgiveness.
- Tiny dismiss / Refresh targets make “forgiving” UI feel fiddly. Forgiveness that is hard to operate is theater.
- Hover-only account menu: hard to Sign out or reach Admin. Recovery from “I’m logged in on my phone” is broken.
- No strong in-UI undo after Mark packed / Mark ready. Auditable events help support; they do not help CY in the moment.
- Force-advance unpackeds is forgiven by design; if the warn screen is easy to mis-tap Confirm on phone, forgiveness collapses into accident.
- Login Forgot password / resend confirmation exist, but users who cannot find Login never reach them.
- Toast-only aftermath after bulk actions: easy to miss what happened; hard to reverse.
- Admin drawer friction (overlay sticking) feels unforgiving after navigation.
- Register narrow twin fields invite typos with little inline recovery beyond submit errors.
- Store “Scan again” as weak text link: recovery from a bad scan is under-signed.

### 9. Hierarchy, spacing, and visual craft

**OK**
- Tracking thank-you card: clear brand → handwriting → order/batch line (`04-tracking…`). Hierarchy works on that screen.
- Login hierarchy is clean **on the login route** (title → link → fields → CTA) once arrived.

**Missing / weak**
- Admin `p-6` + dense tables burn space. Wrong density for 390px (**Refactoring UI** fail).
- Header search `mx-8` starves brand and actions on 390. Hierarchy inverted: search louder than Login (which is invisible).
- Soft-signup Create account is decent; ✕ and Refresh under-hierarchied.
- Kocienda-level craft on thank-you; storefront mobile discovery uncrafted. Craft budget misallocated.
- Empty seller orders CTA pattern is fine in isolation; surrounding chip/table chrome destroys the page’s hierarchy.
- Batch action chips: five near-equal weights. No visual “this month: Pack next.”
- Drop share URL as `break-all` wall: low hierarchy, high visual noise for a field-critical string.
- Double H1 / “Welcome, Admin” / avatar: chrome outranks content.
- Hero dual CTAs on busy art: weak contrast, weak primary. Marketing density without task clarity.
- Status stepper density competes with packing photo; photo should win as proof hierarchy and sometimes does not on small screens.
- Toast top-right competes with header chrome; not a crafted mobile feedback plane.

### 10. Field / ops friendliness

**OK**
- No store accounts; one monthly link until batch fully collected. Fits Games & Latte reality (**User Friendly** product model).
- Scanner Confirm-below-photo + simple success is the right field contract when the open-batch path works.
- Stickers: large order ID + monthly batch id + QR URL. Human + machine readable (product, not phone UI).

**Missing / weak**
- Seller phone ops (packing/drop/orders) still desktop tables/chips. High risk at counter / warehouse with one hand. This is the core CY job and it fails the phone bar.
- Packing multi-session + bulk modes respect expert repetition **in theory**; on phone they are slow, mis-tap prone, and cognitively loud.
- Audit could not finish live packing/drop table QA without admin session on device. Field friendliness unverified where it matters most.
- Open-batch camera day still Phase 3. Confirm size / glare / one-handed hold not proven.
- BarcodeDetector gaps → manual entry under time pressure at the store. Field friction spikes when camera fails silently.
- Manual code `text-sm` + weak “Scan again” = poor recovery in haste.
- No sticky thumb-zone primary for Mark packed / Mark ready / Confirm proceed on seller flows.
- Glare / outdoor / bright shop lighting not designed for (contrast of gray tables, small type).
- Cognitive load: CY must remember chip meanings, scroll tables sideways, and avoid tiny checkboxes while packing. Expert users still deserve low friction; this is high friction.
- Storefront is not a field tool, but it is the door to seller login on the same phone CY may use at the shop. Broken door → broken field day.
- Legacy CRUD pages (inventory etc.) remain table-first if CY dips into them on phone mid-ops. Contaminates the monthly-batch mental model.

### 11. Motion, feedback, and aliveness

**OK** (~very few)
- Thank-you handwriting stroke (`cy-thankyou-write`) is a real signature moment and respects `prefers-reduced-motion`.
- `framer-motion` is already a dependency, so the tooling cost is low.

**Missing / weak**
- The handwriting is the **only** designed animation in the product. Everything else is silent or default.
- `StatusStepper` is fully static. `/o` polls silently, so a status change (including Ready) can arrive with zero cue. Weinschenk: unannounced change is missed. Goal-gradient and system-state visibility unused on the page that most needs them.
- Toast is the main success feedback in many flows: fixed `top-4 right-4` (far from the thumb), can clip, and its `AnimatePresence` is nested inside the component, so the exit animation likely never plays.
- Packing, drop, and order actions end with a toast at best: no per-bag completion loop, no progress counter motion, no undo you can see, no session-complete moment. The highest-frequency loop in the product has the least feedback craft.
- Photo attach, Mark ready, copy link, save, and add-to-cart have no busy-to-success closure (button morph, check, preview, arrival highlight).
- About twenty identical `animate-spin` spinners; no content-shaped skeletons, no blur-up, no spinner delay. Loading is not designed as part of the interaction.
- Scanner has no "camera is live" cue, no lock/fail feedback distinct by shape and motion, and fallback is easy to miss (also in section 4 and 10).
- No haptics or sound (iPhone Safari has no web vibration, so visual feedback must carry the load).
- No shared motion language across storefront, ops, and tracking, so the "one product" reflective story (Norman) is not reinforced by behavior.
- Prior emotion guidance leaned on copy. Copy alone is feedback in one channel; it does not meet the Saffer / Norman bar.

**Bar verdict:** fails. The app has one good animated moment and otherwise behaves like a static form site.

---

## C) Prioritized gap list (proposals only)

Stanley reacts; nothing here is an implementation order until he says go.

### Must-fix (product is lying or unusable on phone)

1. **Surface Login/Register on mobile storefront** - icon or real menu; do not rely on `/login` tribal knowledge. (Clarity, Mobile, Trust.)
2. **Replace hover-only account menu with tap toggle** - Admin Panel / Profile / Sign out reachable on phone. (Affordances, Mobile.)
3. **Make Browse Categories real or remove it** - dead control is worse than no control. (Signifiers, Krug.)
4. **Seller phone ops redesign (orders / packing / drop)** - card lists below `md`, sticky primary actions, ≥44px targets, larger checkboxes; stop shipping shrunk tables as the phone UI. (Mobile First, User Friendly, Constraints.)
5. **Admin mobile chrome** - shorter top bar, tighter padding, kill duplicate H1 / “Welcome, Admin” on small screens. (Hierarchy, Clarity.)
6. **Prioritize batch action hierarchy on small screens** - Packing + Prepare drop full-width; demote Print stickers / secondary share noise. (Progressive disclosure, Saffer modes.)

### Should (painful every session)

7. **Form inputs `text-base` on small screens** in admin create/settings (match usable login sizing). (Mobile, error prevention.)
8. **Enlarge tracking Refresh + soft-signup dismiss** hit areas to ≥44px. (Tapworthy, forgiveness.)
9. **Toast width / placement** - drop hard `min-w-[300px]`; top-center on mobile. (Feedback.)
10. **Register name fields** `grid-cols-1` then `sm:grid-cols-2`. (Mobile.)
11. **Header search** - icon-toggle or second row on mobile; stop squeezing logo and starving auth. (Attention, hierarchy.)
12. **Device QA with real admin session** - packing/drop/orders tables + open-batch camera Confirm. (*Rocket Surgery*: verify, don’t assume.)
13. **Drawer auto-close on navigate** + reduce overlay friction. (Mobile, forgiveness.)
14. **Seller error copy** - no migration filenames / internal paths in UI. (Trust.)
15. **Login CTA / focus color** - brand purple, ≥44px Sign in. (Consistency, motor.)
16. **Manual scan recovery** - larger “Scan again” / inputs `text-base` on `/batch`. (Field ops.)

### Nice (after the product stops failing basic jobs)

17. **Thank-you craft pass** - handwriting is already strong; polish timing and sequencing (peak, then invite) only after Must-fix. Tracking stepper/Ready motion is **not** in this bucket, see Alive layer below. (Kocienda, Walter.)
18. **Copy sweep** - replace user-facing em dashes with hyphens; kill placeholder hero content. (Trust, voice.)
19. **Align admin visual system** slightly toward tracking brand (type/spacing) without slowing ops. (Consistency.)
20. **Post-collect soft hooks** - keep soft signup ethical; no dark patterns if expanding return visits (*Hooked* caution).
21. **`dvh` / keyboard safe areas** for admin shells and full-screen modals. (Mobile polish.)
22. **In-UI undo or clearer “what just happened”** after bulk pack/drop beyond toast. (Norman, Saffer.)
23. **Demote or gate legacy admin nav** on small screens so monthly-batch ops stay primary. (Cognitive load.)

### Alive layer (parallel track, not "Nice-only")

Motion and feedback on moments that **already work** do not wait for the door fixes above; motion on broken doors (Login, nav) still does. Details in `UX_EMOTION_GAPS_BY_PAGE.md`.

24. **Feedback primitives** - press response, button busy-to-success morph, check draw, toast relocation to the thumb zone plus exit fix, skeleton/spinner policy. (Saffer, Clark, Norman.)
25. **Tracking heartbeat** - animated StatusStepper on first load and on poll-detected change; Ready moment with one calm live cue. (Norman state, Goal-Gradient, Weinschenk.)
26. **Packing loop craft** - per-bag completion, progress ring and counter tick, visible undo ribbon, session-complete moment. (Saffer loops, Peak-End, Zeigarnik.)
27. **Scanner feedback** - live reticle, success lock, fail nudge, fallback banner, auto-return. (Norman system status, Saffer modes.)
28. **Prototype three moments on a real phone** (per-bag pack, Ready appear, scan lock) before approving timings. (Kocienda, Rocket Surgery.)

---

## Top gaps (summary for Stanley)

| # | Gap | Why it hurts |
| --- | --- | --- |
| 1 | Login/Register invisible on mobile header | Blocks seller + customer account entry from the store. Product door is missing. |
| 2 | Admin/seller = shrunk desktop tables + tiny chips | Packing/drop/orders painful at Games & Latte / on the phone. Core CY job fails mobile. |
| 3 | Hover account menu + dead Browse Categories | Broken affordances before and after login. UI teaches distrust. |
| 4 | Tap targets (chips, checkboxes, Refresh, ✕) | Mis-taps and weak control on the flows that matter. |
| 5 | No sticky thumb-zone primary ops actions | “What do I do next?” is not parked where thumbs live. |
| 6 | Toast / iOS zoom / toast clip / `text-sm` inputs | Feedback and keyboard layers fight the user mid-task. |
| 7 | Emotional craft ahead of discovery | Thank-you handwriting is good; home cannot find Login. Walter basement flooded. |
| 8 | Open-batch camera + admin tables unverified on device | Shipping optimism where Rocket Surgery demands proof. |
| 9 | Static app: one animated moment, no stepper motion, toast-only feedback, identical spinners | Fails Saffer / Norman feedback and aliveness; copy-only emotion fixes would not close it. |

**Strongest book alignment already in product (narrow, real):** Norman mapping on store Confirm-below-detail; Saffer-ish loop on batch handoff when the link works; Walter/Norman delight on customer thank-you + ethical soft signup; Krug clarity on `/o` and `/batch` shells **once linked**.

**Strongest book debt (wide, structural):** Krug + Mobile First + Tapworthy on storefront discovery; User Friendly + Refactoring UI + Hick’s on seller phone ops density; Walter hierarchy (trust/usable before delight); Rocket Surgery on unproven admin/camera device QA.

**Blunt product read:** Customer tracking and store confirm are the parts that respect phones. The storefront entry and seller ops are still a laptop product wearing a hamburger. Delight on `/o` does not cancel a missing Login or a packing table you have to sideways-scroll with your thumb.

---

*End. Expanded beyond the four named books to the wider shelf listed at top. Ratio deliberately OK-light. No application code changed.*
