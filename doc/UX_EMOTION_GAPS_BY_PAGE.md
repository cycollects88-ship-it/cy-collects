# CY Collects - UX emotion gaps by page / user / use case

**Date:** 2026-12-04 (v2: motion and micro-feedback layer added)  
**Tone:** Brutal honesty. Companion to [`doc/UX_GAPS_BY_PAGE.md`](./UX_GAPS_BY_PAGE.md).  
**Scope:** Analysis and direction only. No app code changes.  
**Implementation prompts:** [`doc/UX_IMPLEMENTATION_AGENTS.md`](./UX_IMPLEMENTATION_AGENTS.md) (agent-by-agent build plan for this doc and the functional gaps).  
**Sources:** Same route map and audits as the functional gaps doc; book lenses from [`doc/UX_BOOKS_APP_GAP.md`](./UX_BOOKS_APP_GAP.md); light code spot-check of motion that already exists (`Toast.tsx`, `StatusStepper.tsx`, `index.css`, spinners across `src/`).

---

## 0. Stanley's critique, answered honestly

**Stanley said:** the emotion gaps feel like bandaids ("change copywriting", "add a line"), and asked whether the UX books did NOT mention animation or small feedback visualization that makes an app feel alive.

**Short answer: the books absolutely do. v1 of this doc under-delivered, and one line in it was actively wrong.**

- v1 said, in its own "how to read" section: *"Proposed direction (voice, timing, feedback shape, brand energy). Not 'add animation.'"* That was an over-correction. The books warn against **decorative** animation, not against **functional** motion and feedback. Saffer's whole book is about motion-and-feedback as the substance of a small moment. Telling the reader "not animation" misread the shelf.
- v1 listed "Saffer feedback" and "alive" in many bullets, but nearly every "Proposed direction" resolved to a sentence of copy ("Welcome back", "Photo attached", "12 packed - nice"). Words are one channel of feedback. The other channels (motion, state change, progress, sound, haptics, timing) were left empty.
- Result: a doc that would produce a **politely worded static app**. Correct tone, no pulse.

**What changed in v2:** every page now has three layers, in this order of importance:

1. **Felt gap** - what the person feels (or fails to feel) at that moment.
2. **Alive layer** - motion, micro-feedback, state transitions, progress, loading character, idle cues. Written as Saffer loops where it matters (trigger, rules, feedback, loops/modes).
3. **Copy (supporting only)** - the sentence that rides on top of the alive layer. Copy without the layer above it is the bandage Stanley described.

**Definition used from here on:** *Emotional = felt response + motion/feedback. A sentence alone is not an emotional design.*

---

## 1. What the books actually say about motion, feedback, and aliveness

Honest citations only. Where a book is thin on animation, that is stated.

| Book | Principle (short) | What it means for CY Collects |
| --- | --- | --- |
| **Saffer, *Microinteractions*** (strongest) | A microinteraction has **trigger, rules, feedback, loops and modes**. Feedback is how the rules become visible: visual, motion, sound, haptic. Feedback should be proportional to importance. "Signature moments" are the small details that make a product feel like itself. Loops decide whether a moment repeats, fades, or evolves (first time vs hundredth time). | Packing "bag done" repeats 50 to 200 times a month: needs a **short, rhythmic, low-ceremony** loop. Ready/collected happen once per customer: can carry a **signature moment**. One behavior, two weights. |
| **Walter, *Designing for Emotion*** | Usable before pleasurable (hierarchy of needs), but **pleasure is a real need once the basics hold**. Personality shows up through behavior, not only words. **Surprise and delight** works best as a reward after effort or anxiety. The widely cited Mailchimp "high five" after sending a campaign is the pattern: small, characterful, after a stressful commit. | "Mark ready" is the seller's Mailchimp "send". It is an anxious commit. A small characterful beat after it is exactly Walter. The thank-you handwriting is already the customer version. |
| **Norman, *Emotional Design*** | Three levels: **visceral** (look, feel, first reaction), **behavioral** (use feels good, in control), **reflective** (story about me and this brand). Attractive and pleasant things are **tolerated more** when they have small faults. Positive affect improves problem solving. | Motion lives mostly at **visceral + behavioral**. It builds reflective trust only when it is consistent and honest. A tired seller who gets a satisfying "done" every bag tolerates imperfect layout longer. |
| **Norman, *DOET*** | **Feedback must be immediate, informative, and prioritized**. Poor feedback can be worse than none; **too much feedback is annoying** (beeps, constant flashing). Signifiers show what is operable. Conceptual model comes from visible system state. | Strong support for **state-visible UI**: stepper that shows where we are, scanner that shows the camera is live. Also the guard rail: no noise. |
| **Krug, *Don't Make Me Think*** | Clarity first. Thin on animation by itself (be honest: Krug is the **brake**, not the accelerator). Supports: feedback must be obvious, next action must stay obvious, nothing should slow the next click. | Krug's rule for motion: **it must never delay or hide the next action**. Feedback runs in parallel with the action, never in front of it. |
| **Yablonski, *Laws of UX*** | **Doherty Threshold** (respond under ~400ms; keep users in flow). **Goal-Gradient** (effort rises as the finish nears; visible progress helps). **Peak-End Rule** (people judge by the peak and the end). **Zeigarnik** (unfinished tasks stay in mind; show what remains). **Von Restorff** (the one different thing is remembered). **Aesthetic-Usability** (pleasant reads as more usable). | Progress rings and counters in packing (goal-gradient, Zeigarnik). Ready and collected as customer peak and end. One highlighted primary action per screen (Von Restorff). Instant press response (Doherty). |
| **Weinschenk, *100 Things*** | People **detect movement in peripheral vision** (motion pulls attention), want to feel **in control**, and are motivated by progress and immediate response. People often miss changes that happen without a cue. | A status that changes silently is a missed change. Motion is an attention tool: use it on the **one thing that changed**, never on everything. |
| **Wroblewski, *Mobile First*** / **Clark, *Tapworthy*** | Touch UIs should feel **physical**: instant visual response under the finger, obvious pressed state, perceived performance matters on slow networks. Loading and transitions are part of the interface. | Press states on every control. Skeletons and optimistic previews instead of identical spinners. Feedback near the thumb, not in a far corner. |
| **Kocienda, *Creative Selection*** | Feel is judged by **demos in hand**, not specs. Craft in tiny details compounds trust. | These ideas cannot be approved on paper. Prototype three moments on a real phone (see section 6). |
| **Eyal, *Hooked*** (caution) | Variable rewards and loops drive habit. | Not used here beyond the existing ethical soft signup. No streaks, no slot-machine reveals, no nagging. |
| **Krug, *Rocket Surgery*** | Test with real use, not opinion. | Motion also needs device checks (low-end Android, bright light, one hand). |

**Plain conclusion from the shelf:** the books want the app to **show its state, answer every touch, mark progress, and give small earned rewards** - using motion and feedback as primary tools, with words as support. They also ask for **restraint** (Norman: too much feedback annoys; Krug: never block the next click; Walter: usable first).

---

## 2. Where CY Collects stands on motion today (evidence, not vibes)

| Evidence | Finding | Bar missed |
| --- | --- | --- |
| `src/index.css` | One designed animation: thank-you handwriting stroke (`cy-thankyou-write`), with `prefers-reduced-motion` handled. Good craft, and the **only** one. | Saffer signature moment exists once; everywhere else is silent. |
| `src/tracking/StatusStepper.tsx` | Fully **static** pills. No transition when status changes, no first-load build-up, no connector fill. Connectors hidden below `sm`. | Norman state visibility; Weinschenk (changes go unnoticed); goal-gradient unused. The page that polls silently has a stepper that cannot show a change. |
| `src/components/Toast.tsx` | Slides in from above, but `AnimatePresence` wraps the item **inside** the toast component, so the exit animation likely never plays when the parent unmounts it. Fixed `top-4 right-4`, `min-w-[300px]`: far from the thumb, can clip. | Feedback in the wrong place, abrupt exit. Toast is the only success feedback in many flows. |
| Spinners | ~20 identical `animate-spin` border circles across storefront, admin, tracking. No skeletons, no content-shaped loading, no delay-before-spinner. | Wroblewski perceived performance; loading is part of the interaction (Saffer). |
| Buttons | Busy/disabled labels vary; no press state tokens, no busy-to-success morph. | Clark / Tapworthy physical feedback; Saffer feedback closure. |
| `framer-motion` | Already a dependency; used in Toast and a few modals/profile. Not used for status, progress, lists, or success. | The tool is installed and idle. |
| Haptics / sound | None. (Note: Safari on iPhone has no web vibration API, so haptics can only be Android bonus; visual + optional sound must carry the load.) | Multi-channel feedback missing. |
| Idle / alive cues | None anywhere. Camera view and Ready QR have no "I am live" cue. | Norman system status; silent camera fallback risk. |

**Blunt read:** the app has one beautiful moment (handwriting) and otherwise behaves like a form-submitting website. "Cold usable" in v1 should have read "**static** usable."

---

## 3. The alive kit (shared vocabulary, so pages stay short)

Pages below reference these by name. All are **mobile-first**, thumb-near, and optional-per-screen.

### 3.1 Moment weight tiers (stops noise, per Norman and Saffer)

| Tier | Use for | Budget | Shape |
| --- | --- | --- | --- |
| **T0 Silent state** | Browsing, scrolling, reading | 0ms of decoration | State only, no animation |
| **T1 Micro-ack** | Add to cart, save, copy link, one bag packed, scan lock, toggle | 100 to 300ms | Press response + one visual change at the point of touch |
| **T2 Milestone** | All packed, order created, photo attached, login/register success, password updated, request sent | 400 to 800ms | Morph + check draw + count/progress move + one-line aftermath |
| **T3 Peak** | Customer sees Ready, customer collected, seller marks batch ready | up to ~1.6s, once | Signature moment: sequenced, branded, skippable, never blocks a tap |

Rule: **a screen gets at most one T3 and never stacks T3 with a looping idle cue.**

### 3.2 Primitives

1. **Press response** - on touch-down, scale ~0.97 and slightly darker fill within ~80ms. Every primary control. (Tapworthy, Doherty.)
2. **Button morph (busy, success, settle)** - label becomes inline spinner (only after ~300ms), then check, then returns to label or next action. Width fixed so nothing jumps. (Saffer feedback closure.)
3. **Check draw** - SVG stroke draw ~300ms, same technique as the existing thank-you stroke so the brand has one "mark made" gesture. (Walter personality through behavior.)
4. **Count tick** - numbers roll/flip when they change ("7 of 12"). Makes progress felt, not just printed. (Goal-gradient, Weinschenk.)
5. **Arrival highlight** - the one changed row/chip gets a soft brand-purple wash that fades over ~1.2s. Solves missed changes. (Weinschenk, Norman.)
6. **Progress that is earned** - bar/ring advances with a short spring from the old value, never snaps. Connector fills travel from step to step. (Goal-gradient, Zeigarnik.)
7. **Skeletons shaped like the real content** - card-shaped placeholders on lists, image box with blur-up on photos; spinner only inside a button or after ~400ms. (Wroblewski, Saffer loading states.)
8. **Undo ribbon** - after packed/remove, a bottom ribbon above the thumb zone with a shrinking countdown bar (~5s). Forgiveness you can **see**. (Norman, Saffer.)
9. **Hold-to-confirm** - for risky advances only (force-advance). Fill sweeps over ~600ms under the thumb; release cancels. Labeled "Hold to proceed" so it is not a mystery. (Norman constraints; Krug clarity kept by the label.)
10. **Live cue** - one quiet "this is live" loop: scanner sweep line, Ready QR breathing ring, "Updated just now" tick. Loops stop after interaction or after ~10 cycles. (Norman system status.)
11. **Feedback placement** - confirmation lives **where the finger was** (button, row, bottom ribbon), not a top-right corner. Toast is the backup channel. (Clark, Wroblewski.)
12. **Non-motion twin** - every animation has a still equivalent (icon + color + text) for `prefers-reduced-motion`, glare, and color-blind safety. (Norman, accessibility.)

### 3.3 Motion personality (one spine, per Walter)

- **Quick, confident, soft landing.** Short ease-out for enters (~200ms), a light spring only for progress and pops.
- **One accent:** brand purple. Success reads as check + purple wash, not a rainbow.
- **Hobby-native flourish, used rarely:** a single "foil sheen" sweep (like tilting a holo card) on peak moments and on product-card press. Never looped.
- **No** bouncing mascots on ops screens, no confetti storms, no sound by default.

### 3.4 Noise budget (Norman: too much feedback annoys)

- Max **one looping** animation per screen; loops end on touch or after ~10 cycles.
- Animate transform and opacity only; no layout-shifting motion in ops lists.
- Feedback runs **parallel** to the action. Navigation and saving never wait for an animation (Krug).
- Animation over ~800ms only at T3, once, skippable.
- Store helper and packing loops stay **short and quiet**. Customer peaks may be warmer.
- Test on a mid-range Android under bright light before calling it done.

---

## 4. Severity and how to read each page

**Severity (unchanged meaning):**

- **Emotion-Major** = cold, distrustful, static, or emotionally broken on a primary moment.
- **Emotion-Minor** = missed warmth or loop craft on a secondary beat.

**Each use case:**

- **Felt gap** (and severity)
- **Alive layer** (motion, micro-feedback, state, progress, loading) with book tags
- **Copy (supporting)** - hyphens only, no em dashes

**Book tags:** `Saffer`, `Walter`, `NormanED` (Emotional Design), `DOET`, `Krug`, `Laws` (Yablonski), `Weinschenk`, `Clark/Wroblewski`.

**Sequencing guard (kept from v1):** motion on a surface whose door is broken stays forbidden (Walter: usable before pleasurable; Krug). Alive work on surfaces that already work (`/o`, `/batch`, packing, drop) can ship in parallel with functional fixes.

---

## Header / Navigation (storefront chrome)

### User: Guest
#### Use case: First visit - decide "is this a real hobby shop or a half-built site?"
- **Felt gap:** No Login, dead Browse Categories, crushed search read as suspicion. (Emotion-Major)
- **Alive layer:**
  - Mobile menu sheet slides in ~200ms with backdrop fade; items settle with a 30ms stagger, once. Press response on every row. (`Clark`, `Doherty`)
  - Cart badge **ticks** on change: scale 1 to 1.2 to 1, ~250ms, number rolls. The one persistent living element in chrome. (`Saffer` feedback, `Weinschenk`)
  - No idle logo animation. Chrome stays T0 except badge and menu.
- **Copy (supporting):** Wordmark plus a calm hobby line inside the menu, not a banner.

#### Use case: Request a card from header
- **Felt gap:** Hidden path means the want-list ritual never starts. (Emotion-Major)
- **Alive layer:** Request row in the same menu with the same press response; on tap, the sheet closes with the same ease as it opened so navigation feels continuous (`DOET` mapping).
- **Copy (supporting):** "Looking for something?" beside Request.

### User: Customer | Seller/Admin (logged in)
#### Use case: Open account menu after login
- **Felt gap:** Hover-only menu creates "am I logged in?" anxiety. (Emotion-Major)
- **Alive layer:**
  - Tap toggles a menu that scales/fades from the avatar origin ~150ms; outside tap closes with the same motion. (`Saffer` trigger and mode visible)
  - After login, the initial/avatar **arrives once** (small pop) so signed-in is visible, not implied. (`DOET` system state)
- **Copy (supporting):** Name or initial only. No "Welcome" banner.

---

## Footer

### User: Guest | Customer
#### Use case: Reach About / Support / Contact
- **Felt gap:** Dead `/about` teaches overpromising; WA/IG are functional but flat. (Emotion-Major dead link; Minor tone)
- **Alive layer:** Restraint is the answer here. Press states only (T0/T1). No decoration in the footer. (`Saffer`: not every moment needs life; `Norman`: too much feedback annoys.) WA/IG tap shows pressed state and opens immediately.
- **Copy (supporting):** One human line next to Contact ("Usually reply on WA"). Ship a real About or remove the link.

---

## `/` Home

### User: Guest
#### Use case: First visit - trust the brand / enter the store
- **Felt gap:** Placeholder hero titles and dual weak CTAs feel like a demo. (Emotion-Major)
- **Alive layer:**
  - Hero image reserves its box and **fades up** (blur-up) so nothing jumps; real product only. (`Clark/Wroblewski` perceived performance, `Walter` trust)
  - Product grid loads as **card-shaped skeletons**, then cards fade in with ~40ms stagger, **first load only** (max ~6 cards), never replayed on scroll. (`Saffer` loading states)
  - Card press: lift + pressed state; optional single **foil-sheen sweep** across the product image when opening detail. Hobby-native, one pass, no loop. (`Walter` personality, `NormanED` visceral)
  - Primary CTA has the press response; secondary stays quiet (`Laws` Von Restorff).
- **Copy (supporting):** One CTA line ("Browse this month's finds").

#### Use case: Feel Pokemon-hobby energy without spam
- **Felt gap:** Gradients without honest content read as cosplay. (Emotion-Minor to Major if hero stays fake)
- **Alive layer:** The energy is **in the interaction** (card press, sheen, skeleton shape), not in floating badges. No parallax, no marquee, no emoji.
- **Copy (supporting):** None needed beyond product names.

---

## `/services` Services

### User: Guest | Customer
#### Use case: Browse and add services
- **Felt gap:** Cold discovery; add-to-cart feedback is spinner-then-nothing. (Emotion-Minor on page; Major upstream)
- **Alive layer:**
  - **Button morph:** the existing in-button spinner (already present) continues into a **check** and "Added" for ~1.2s, then returns. Fixed width. (`Saffer` feedback closure, `DOET`)
  - Cart badge ticks in the header (see Header). Optional small dot arcs to the cart icon on phone (T1, skip if it hurts perf). (`Weinschenk` motion guides attention)
  - Service grid uses card-shaped skeletons, not a single big spinner.
- **Copy (supporting):** "Added" only. The check says the rest.

---

## `/cart` Cart

### User: Guest | Customer
#### Use case: Add to cart (moment) -> review -> order via WhatsApp
- **Felt gap:** Qty/remove are motor-weak; success is toast/badge only; the WA handoff is a jolt. (Emotion-Major)
- **Alive layer:**
  - **Qty change:** number rolls, line total and summary total tick together (~200ms). The cart feels computed, not static. (`Saffer`, `Laws` Doherty)
  - **Remove:** row collapses (~200ms) and an **undo ribbon** with countdown appears above the thumb zone. (`Norman` forgiveness)
  - **WA CTA:** press response, then the button shows "Opening WhatsApp" with the WA icon for ~300ms before the handoff, so leaving the app feels intentional. Navigation does not wait longer than that (`Krug`).
  - Empty cart: a line-art card-back **settles** into place once (~400ms) and stays still. Settles, does not loop. (`Walter` personality without noise)
- **Copy (supporting):** "Opens WhatsApp with your list". Empty line: "Nothing yet - go find a card".

#### Use case: Empty cart
- **Felt gap:** Generic tone; blank chrome. (Emotion-Minor)
- **Alive layer:** The settle animation above plus a single CTA; no guilt, no pulsing button.
- **Copy (supporting):** One warm line, one CTA.

---

## `/want-to-buy` Want to buy (Request a Card)

### User: Guest
#### Use case: Request a card (moment) - discover and start the ask
- **Felt gap:** Hidden Request means the ritual never starts. (Emotion-Major)
- **Alive layer:** Page content fades up ~200ms; the auth gate card appears with the same ease rather than a hard swap. Focus on first field is visible (soft purple ring that animates in) so the form feels awake. (`Clark`, `Saffer` trigger)
- **Copy (supporting):** "Tell us what you're after - we'll try".

### User: Customer
#### Use case: Complete request after login
- **Felt gap:** Profile detour mid-excitement; thin success. (Emotion-Minor)
- **Alive layer:**
  - Submit button **morphs** (spinner after ~300ms, check). The form then **folds into a confirmation card**: check draws, the card name/line of what they asked for is echoed, a "what happens next" line fades in. (T2) (`Saffer` closure, `Walter` after-effort reward, `Peak-End`)
  - Inline validation shows as small field-level checks and soft messages, not red alarm blocks. (`Norman` forgiveness)
  - No confetti.
- **Copy (supporting):** "Got it - we'll look". Echo the request text so it feels heard.

---

## `/login` Login

### User: Guest -> Customer | Seller/Admin
#### Use case: Login success (moment)
- **Felt gap:** Reload/abrupt jump kills the "you're in" beat; indigo CTA splits personality. (Emotion-Major journey; Minor on-page craft)
- **Alive layer:**
  - Button morph to check (T2), then **crossfade** into the destination (~200ms) instead of a hard reload. The avatar in the header pops once to confirm continuity. (`Saffer` loop closure, `DOET` visible state)
  - Never animate a success on a page the user cannot reach from the storefront (sequencing guard).
- **Copy (supporting):** "Welcome back" for ~1.2s, non-blocking.

#### Use case: Invalid credentials / forgot password
- **Felt gap:** Tone is good; the moment feels flat. (Emotion-Minor; Major upstream)
- **Alive layer:** Error text slides in ~150ms with field outline tinting (not a harsh red flash, no shake). The Sign in button returns from busy immediately so the next try is one tap. (`Norman` forgiveness)
- **Copy (supporting):** Keep the current calm, non-blaming copy.

---

## `/register` Register

### User: Guest
#### Use case: Create an account
- **Felt gap:** Twin skinny fields and inconsistent voice create stress. (Emotion-Major)
- **Alive layer:**
  - Fields show a small **check** when valid (email shape, phone length) so the form answers back as you go. (`DOET` feedback, `Laws` Doherty)
  - Submit morph, then the success card draws a check and fades in two next actions (Cart, Request) with a 60ms stagger. (T2)
- **Copy (supporting):** "You're in - here's cart / request". Hyphen helper copy.

---

## `/reset-password` Reset password

### User: Guest | Customer
#### Use case: Set a new password from email link
- **Felt gap:** Unverified on phone; silent failure risk after email hope. (Emotion-Major until proven calm)
- **Alive layer:**
  - Token check shows a **short skeleton** of the form, not a blank screen.
  - Strength meter fills progressively (calm tones first, no red-first shaming). (`Saffer` feedback)
  - Success: check draws, Sign in button is focused and gets the Von Restorff highlight. (T2)
- **Copy (supporting):** "Password updated - sign in". Errors say what happened and what to try.

---

## `/profile` Profile

### User: Customer | Seller/Admin
#### Use case: Update profile / see guest-linked orders
- **Felt gap:** Unreachable account feels phantom; saves are silent. (Emotion-Major)
- **Alive layer:**
  - **Save morph** to "Saved" check (~1.2s), the edited field gets the arrival highlight once. (T1 to T2)
  - **Guest-linked orders** arrive as cards sliding in with a short stagger (cap ~5) and a **count tick** ("3 orders"). It should feel like a small relief reveal. (`Walter` delight after effort, `Laws` Peak)
  - Existing `framer-motion` import on this page is the natural vehicle; keep to the shared primitives.
- **Copy (supporting):** "We found these for you".

---

## AdminLayout / admin nav

### User: Seller/Admin
#### Use case: Enter ops on phone - feel equipped, not punished
- **Felt gap:** Double titles, sticky drawer, legacy soup: the tool fights the packing day. (Emotion-Major)
- **Alive layer:**
  - Drawer slides with overlay fade and **closes on navigate with the same motion** so it feels intentional, not stuck. (`DOET` mapping, `Krug`)
  - Route change: content **crossfades ~120ms**, no slide, no layout jump. Active nav item indicator slides between items.
  - Optional tiny **sync dot** with last-updated time on list screens: green when live, amber text if offline ("Offline - changes will not save"). A quiet liveness cue for a tool used in a patchy-signal store. (`DOET` system status; keep it tiny)
- **Copy (supporting):** Terse and kind ("Orders - this month"). No "Welcome, Admin" theater.

---

## `/admin/orders` Orders list (seller home)

### User: Seller/Admin
#### Use case: See this month's batch and pick the next job
- **Felt gap:** Equal chips, sideways table, developer error text: stress under haste. (Emotion-Major)
- **Alive layer:**
  - **Batch header** shows batch code and a progress bar/ring that **advances from its previous value** on load, with the count ticking ("7 of 12 packed"). The month feels finite. (`Laws` Goal-Gradient, Zeigarnik)
  - The **one primary job** (Packing or Prepare drop) carries the single highlight (Von Restorff) and a **badge with the unpacked count**. The badge ticks; the button does **not** pulse in a loop.
  - Loading is **card-shaped skeletons** (replacing the single spinner); changed rows after refresh get the arrival highlight.
  - Pull-to-refresh with a light spring (optional, T1).
  - Errors render as a calm inline card; the Retry button spins its icon while retrying and resolves to the list with a crossfade. (`Norman` forgiveness)
- **Copy (supporting):** "Couldn't load orders - retry". No filenames, ever.

#### Use case: Create first order when empty
- **Felt gap:** CTA ok, chrome cold. (Emotion-Minor)
- **Alive layer:** Empty state settles in once (illustration + one line + CTA); CTA has press response. No looping bounce.
- **Copy (supporting):** One coaching sentence for the month's batch.

---

## `/admin/orders/new` Order create

### User: Seller/Admin
#### Use case: Create an order quickly on phone
- **Felt gap:** Zooming inputs and dense padding feel careless of the seller's time. (Emotion-Major)
- **Alive layer:**
  - Primary Create morphs (spinner after ~300ms, check). The new order **lands as a card** (slides up ~250ms) showing its code with a check draw, then two large next-step buttons (Open detail, Packing) stagger in. No dead end. (T2) (`Saffer` closure, `Krug` next action obvious)
  - Inputs get a clear focus ring that animates in; no zoom (functional doc covers `text-base`).
- **Copy (supporting):** Name the order in the confirmation line.

---

## `/admin/orders/:id` Order detail

### User: Seller/Admin
#### Use case: Attach packing photo, WhatsApp customer (WA handoff moment)
- **Felt gap:** Many equal buttons; photo proof (a trust asset) has weak feedback. (Emotion-Major)
- **Alive layer:**
  - **Packing photo capture feedback:** the OS camera owns the shutter, so the feedback starts on return. The photo **drops in as an optimistic preview** (scale-settle ~200ms) with a **ring progress** around the thumbnail while uploading. On success the ring completes into a check and a "Customer can see this" tag fades in. On failure the thumbnail **stays** with a Retry overlay (the photo is never lost). (T2) (`Saffer` modes and loops, `DOET` forgiveness, `Weinschenk` control)
  - **Status change:** the status chip crossfades, the **timeline gets a new event inserted at the top with the arrival highlight**. The stepper shows the connector fill advance (same component logic as tracking). (`Norman` state, `Weinschenk`)
  - **WA button:** press response and "Opening WhatsApp" pending state (~300ms), same as cart.
- **Copy (supporting):** "Photo attached - customer can see this on tracking". Status teaching text larger on phone.

---

## `/admin/batches/:batchId/packing` Packing

### User: Seller/Admin
#### Use case: Packing mark (moment) - mark bags packed
- **Felt gap:** Modes are phone-hostile; aftermath is toast-only; weak undo. The expert loop has no emotional close. (Emotion-Major)
- **Alive layer (this is the heartbeat of the app, so it gets the most craft per tap):**
  - **Per-bag loop (T1, repeated 50 to 200 times):** tap Mark packed gives instant press response; the checkbox/check **draws (~140ms)**; the row dims and **collapses** into the Packed group; the sticky header counter **ticks** ("8 of 12") and the progress bar **springs** forward. Total under ~300ms, quiet, rhythmic. (`Saffer` loops: short because it repeats; `Laws` Goal-Gradient)
  - **One-by-one mode:** the big code card **slides out left**, the next bag slides in. Bag done, next bag, same gesture every time = rhythm. Android may add a short haptic; iPhone gets visual only. (`Saffer` modes, `Clark`)
  - **Bulk mode:** sticky bar shows "5 selected" with a count tick; Mark packed morphs; rows resolve in a ~30ms cascade (cap ~8 visible) so the batch feels processed, not teleported.
  - **Undo ribbon** (5s countdown) above the sticky bar after every mark. Forgiveness you can see. (`Norman`)
  - **Session complete (T2, not T3):** the progress ring **completes**, with a short ring-radius sparkle burst (8 to 10 small brand-purple dots, ~600ms, once). Count line stays after the motion ends. Reduced-motion: static check and filled ring. (`Walter` delight after effort, `Laws` Peak-End)
  - **Multi-session:** the ring remembers earlier work ("9 of 12 so far") so a half-done day reads as progress, not reset. (`Zeigarnik`)
  - Batch code + ring is the **emotional anchor** in the sticky header.
- **Copy (supporting):** "Packed 3", "12 packed - nice". Short, optional, never the whole feedback.

#### Use case: Know where to pack this month's batch
- **Felt gap:** No strong "you are packing March" orientation. (Emotion-Major)
- **Alive layer:** Header shows batch code with the live ring; ring **fills in from zero to current** on entry so the first second tells the whole story. (`Laws` Zeigarnik)
- **Copy (supporting):** Batch code only.

---

## `/admin/batches/:batchId/stickers` Stickers

### User: Seller/Admin
#### Use case: Print stickers
- **Felt gap:** Cold chrome; silence after print. (Emotion-Minor unless phone-print is expected)
- **Alive layer:**
  - Sticker sheet loads as **skeleton tiles shaped like stickers**, QR squares show a shimmer instead of an identical spinner (current QR uses a spinner).
  - Print press response, then a calm "ready" state when the sheet is built. On print dialog close (when the browser reports it), show a quiet "Sheet sent" check. (T1) (`Saffer` closure)
- **Copy (supporting):** "Sent to printer / ready".

---

## `/admin/batches/:batchId/drop` Prepare drop / Share

### User: Seller/Admin
#### Use case: Mark ready (moment) / share store link / force-advance
- **Felt gap:** Spreadsheet chrome and muddy naming; no pride in "ready for the store". (Emotion-Major)
- **Alive layer:**
  - **Mark ready is the seller's Mailchimp moment (T3, once per batch).** Sequence: button morphs and fills; the batch status chip changes and the **stepper fill travels** to Ready; a check draws; a small branded beat (brand mark or mascot gives a quick wave or high-five, ~700ms, skippable, reduced-motion shows a static check); then the aftermath line fades in. No confetti. No blocking. (`Walter` Mailchimp pattern, `Laws` Peak-End, `Saffer` signature moment)
  - **Copy link:** tap morphs the icon from copy to check, label to "Copied", URL row flashes the arrival highlight, reverts in ~1.5s. Large control, not a `break-all` wall. (T1)
  - **Force-advance warn:** sheet slides up and stays **still and calm** (static amber for the unpacked count, nothing flashing). Confirm is **hold-to-proceed** (~600ms fill) so a mis-tap cannot trigger it; the label says "Hold to proceed". Aftermath: a log line appears in the timeline with the arrival highlight. (`Norman` constraints, `Krug` label keeps it clear)
  - Per-bag rows reuse the packing primitives (collapse, count tick).
- **Copy (supporting):** "Customers can see Ready", "Send this to the store helper", "N bags still unpacked - proceed only if you mean it".

---

## `/admin/settings` Settings

### User: Seller/Admin
#### Use case: Set overdue threshold
- **Felt gap:** Developer errors; careless inputs; no confirmation. (Emotion-Major on errors)
- **Alive layer:** Save morph to "Saved" check; the field shows the arrival highlight once. Errors appear inline with a calm slide-in and Retry. (T1)
- **Copy (supporting):** Human-only errors, "Saved".

---

## Legacy admin CRUD (same AdminLayout)

### User: Seller/Admin
#### Use case: Manage inventory / categories / services / users / card requests on phone
- **Felt gap:** Desktop tables mid-pack break the calm ops model. (Emotion-Major if used mid-ops)
- **Alive layer:** **No new motion budget here.** Reuse only the shared primitives: press response, save morph, delete-collapse with undo, skeleton rows. Existing modal `framer-motion` stays. The aim is "not jarring", not "delightful". (`Saffer`: spend craft where loops repeat, which is ops, not legacy admin.)
- **Copy (supporting):** Honest empties ("No categories yet").

---

## `/o/:code` Order tracking (public)

### User: Customer | Guest (link in hand)
#### Use case: Tracking progress and Ready (moment)
- **Felt gap:** The page polls silently, but the stepper is static, so a status change can land with no cue. Ready feels fragile, not reassuring. (Emotion-Major)
- **Alive layer (this is the customer's heartbeat):**
  - **Earned progress on first load:** reached steps **fill in sequence once** (~60ms per step, total ~300ms) so the customer sees how far along they are. (`Laws` Goal-Gradient)
  - **Status advance while open (silent poll detects a change):** the connector **fills along the line** to the new step, the new step pops once, label crossfades, a small "Updated" fades in then out. The one changed thing gets the motion. (`Weinschenk` missed changes, `DOET` state)
  - **Ready (T3):** connector fill, Ready chip pop, a soft brand-purple wash over the status card (~800ms), and the **QR card unfolds upward**. Then one **live cue**: a slow breathing ring around the QR frame (~3s cycle, stops on touch or after ~10 cycles) says "waiting for you". Not louder than that. (`Saffer` signature moment, `NormanED` visceral and reflective)
  - **Refresh:** button icon rotates while loading, then a tick and "Updated just now" text that changes; target ≥44px. Optional pull-to-refresh. (`Saffer` feedback closure)
  - **Packing photo:** reserved image box, blur-up fade-in, tap expands with a shared-element zoom. Photo framed as care, not a thumbnail. (`Wroblewski` perceived performance)
  - **Soft-confirm:** press response, check morph, then the stepper moves. (T1 to T2)
  - Reduced-motion: no fills or pops; steps change color with a check icon and a text "Updated".
- **Copy (supporting):** "Here's what we packed", "Ready - show this at the store".

#### Use case: Collected -> thank-you (moment)
- **Felt gap:** Handwriting is great but arrives without lead-in, and the soft signup can compete with it. (Emotion-Minor on screen; Major as product sequencing debt)
- **Alive layer:**
  - **Sequence the peak:** final stepper step fills, a ~400ms beat, handwriting writes on (existing), a one-pass **foil-sheen** across the order card, then the soft signup card **slides up last** (~600ms after the handwriting ends). Peak first, invite after. (`Laws` Peak-End, `Walter`)
  - Keep it skippable by tap; honor reduced-motion (already done for the stroke).
  - Enlarge dismiss/CTA targets; the signup card arrival is calm (no bounce).
  - **Do not** expand craft budget on this screen further until mobile Login exists. Stepper and Ready work above is a different surface and can ship in parallel.
- **Copy (supporting):** Keep the handwriting; signup remains invite-not-trap.

---

## `/batch/:token` Batch scanner (public ops)

### User: Store helper
#### Use case: Store confirm (moment) - scan -> confirm collect
- **Felt gap:** Camera fallback and tiny "Scan again" feel brittle at the counter; success is correct but flat. (Emotion-Major on fallback; success tone OK)
- **Alive layer (quiet, fast, unmistakable; no customer-style theater):**
  - **Live camera cue:** corner-bracket reticle with a slow **scan line sweep** (~2s loop). It says "camera is working". Stops on detect. Its absence is also a signal. (`DOET` system status)
  - **Scan success (T1):** brackets **snap** to the code and lock (~200ms), brief green wash, detail card **slides up** from the bottom. Android may vibrate once. Optional soft tick sound as a **default-off** setting for noisy or hands-busy counters. (`Saffer` multi-channel feedback)
  - **Scan fail / not in this batch:** brackets turn **amber** with a small one-time 8px nudge (not a shake), message appears in place. Different **shape and motion** from success, not color alone. Android double-buzz. (`Norman`, accessibility)
  - **Confirm:** full-width button fills on press, check draws; the card shows "Collected - done" with calm certainty; then **auto-return to the scanner** with a small "Next scan" countdown ring (~3s) and a large Scan now tap target. Keeps the loop rhythmic for the next customer. (T2) (`Saffer` loops)
  - **Camera fallback:** a **loud banner slides down**, the viewfinder collapses, the manual code field expands and takes focus. The mode change is impossible to miss. (`Saffer` modes, `Krug`)
  - **Closed/invalid token:** static, calm card. No animation needed. (T0)
- **Copy (supporting):** "Collected - done", "Hand bag to customer", "This month's link is closed - ask CY for a new one", "Use code entry".

---

## Global (cross-cutting)

### User: All
#### Use case: See action feedback (toasts)
- **Felt gap:** Clipped top-right toasts feel like a shrug; the feedback is far from the finger. (Emotion-Major)
- **Alive layer:**
  - **Move feedback to where the finger is:** primary confirmation is inline (button morph, row change, bottom ribbon). Toast is the **backup** channel, placed bottom-center above the thumb zone and safe area on phone, `max-w` safe, swipe to dismiss, one visible at a time. (`Clark/Wroblewski`, `Saffer`)
  - **Fix the exit:** `AnimatePresence` must live above the item that unmounts, otherwise the exit animation never plays. Treat it as a bug in the feedback channel, not polish.
  - Success icon uses the shared **check draw**; errors stay visible longer and do not auto-dismiss while the user is mid-task.
- **Copy (supporting):** Short verbs ("Packed 3", "Copied link").

#### Use case: Loading and empty states that feel intentional
- **Felt gap:** About twenty identical spinners; empties vary from void to developer-leaky. (Emotion-Major where errors leak; Minor elsewhere)
- **Alive layer:**
  - **Loading policy:** content lists get skeletons shaped like the final content; photos get blur-up; spinners only inside buttons or after ~400ms. (`Saffer` loading states, `Wroblewski`)
  - **Empty policy:** one illustration or icon that **settles once**, one human sentence, one action. No loops. (`Walter`)
  - **Error policy:** inline calm card, Retry with a visible spinner, crossfade on recovery. Never filenames.

#### Use case: Press, transition, and motion spine
- **Felt gap:** No shared behavior, so each screen feels like a different app. (Emotion-Major as a system)
- **Alive layer:** Adopt the **alive kit** (section 3): press response, button morph, check draw, count tick, arrival highlight, ribbon undo, one easing family, one accent. Page transitions are ~120ms crossfades. All motion has a reduced-motion twin. (`NormanED` reflective consistency, `Kocienda` details compound)
- **Copy (supporting):** Hyphen voice everywhere; no em dashes.

#### Use case: Brand / visual system consistency
- **Felt gap:** Tracking craft vs admin gray vs login indigo splits the story. (Emotion-Major)
- **Alive layer:** The **motion language is the unifier**: the same check draw, same press response, same soft purple wash on storefront, ops, and tracking. Ops stays quieter than customer peaks, but they clearly belong to one product. (`NormanED` reflective)
- **Copy (supporting):** Shared voice; Pokemon-hobby energy comes from honest product plus restrained accent.

---

## 5. Standout "alive" ideas (scan list)

| # | Idea | Where | Tier | Book backing |
| --- | --- | --- | --- | --- |
| 1 | Stepper that **fills along the line** when a poll detects a new status, plus first-load build-up | `/o` | T2/T3 | `DOET`, `Laws` Goal-Gradient, `Weinschenk` |
| 2 | **Ready moment**: wash + QR unfold + slow breathing ring that stops on touch | `/o` | T3 | `Saffer` signature moment, `NormanED` |
| 3 | **Per-bag packing loop** with check draw, row collapse, counter tick, progress spring, and 5s undo ribbon | Packing | T1 | `Saffer` loops, `Norman` forgiveness |
| 4 | **Session-complete ring** with a short sparkle burst, remembered across sessions | Packing | T2 | `Walter`, `Laws` Peak-End, `Zeigarnik` |
| 5 | **Mark ready high-five beat** (small branded gesture, once per batch, skippable) | Drop | T3 | `Walter` Mailchimp pattern |
| 6 | **Scan reticle**: live sweep line, snap-lock on success, amber nudge on fail, auto-return countdown | `/batch` | T1/T2 | `DOET` status, `Saffer` multi-channel |
| 7 | **Packing photo optimistic preview** with ring progress and "Customer can see this" tag | Order detail | T2 | `Saffer`, `DOET`, `Weinschenk` |
| 8 | **Hold-to-proceed** force-advance (fill under thumb) | Drop | T1 | `Norman` constraints |
| 9 | **Button morph** (spinner, check, settle) as the default feedback for every save | Everywhere | T1/T2 | `Saffer`, `Clark` |
| 10 | **Feedback relocated** to the finger zone (inline first, bottom toast backup) | Global | T1 | `Clark/Wroblewski` |

---

## 6. Suggested order for the alive layer (direction only, not a build plan)

1. **Primitives first** (press, button morph, check draw, toast relocation + exit fix, skeleton + spinner policy). Cheap, everywhere, and fixes "static" at the root.
2. **Customer heartbeat:** stepper fill and Ready moment on `/o` (already phone-first, no login dependency).
3. **Seller heartbeat:** per-bag packing loop, progress ring, undo ribbon.
4. **Field heartbeat:** scanner reticle, lock, fail, auto-return.
5. **Peaks:** Mark ready beat, thank-you sequencing.
6. Everything else uses the shared kit with no extra craft budget.

**Prototype before approving (Kocienda, Rocket Surgery):** on a real phone, build throwaway demos of three moments - per-bag pack, Ready appear, scan lock. Feel cannot be judged from this document. If they do not feel right in the hand, change the timings, not the idea.

**Sequencing rule (kept from v1):** Emotion-Majors that depend on broken doors (Login, nav, About) wait for the matching functional Blockers. Alive work on moments that already work ships in parallel with tap-target fixes, so the app does not graduate from "broken" to "static usable".

---

## Priority moments (quick index)

| Moment | Primary surface | Emotion severity | Alive layer headline |
| --- | --- | --- | --- |
| First visit | `/` + Header | Emotion-Major | Skeletons, blur-up, honest hero, menu sheet |
| Login success | `/login` (+ Header discovery) | Emotion-Major (journey) | Morph, crossfade, avatar pop |
| Add to cart | Cart / product grid | Emotion-Major | Button morph, badge tick |
| Request card | `/want-to-buy` + Header | Emotion-Major | Fold into confirmation card |
| WA handoff | Cart CTA / order detail WA | Emotion-Major | "Opening WhatsApp" pending beat |
| Tracking progress / Ready | `/o/:code` | Emotion-Major | Stepper fill, Ready wash, breathing QR |
| Collected thank-you | `/o/:code` ThankYouShell | Minor on-screen; Major sequencing | Sequence peak then invite |
| Packing mark | Packing admin | Emotion-Major | Per-bag loop, ring, undo ribbon |
| Photo attach | Order detail | Emotion-Major | Optimistic preview + ring |
| Mark ready | Drop | Emotion-Major | T3 beat + stepper fill |
| Store confirm | `/batch/:token` | Emotion-Major (fallback); success OK | Reticle, lock, auto-return |

---

## Page checklist (parity with functional gaps)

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
- [ ] Legacy CRUD bucket

**Public ops**
- [ ] `/o/:code` Tracking (progress / Ready / collected / thank-you)
- [ ] `/batch/:token` Scanner (store confirm)

**Cross-cutting**
- [ ] Global (feedback placement, loading/empty/error policy, motion spine, brand)

---

## Relation to other docs

- **Functional / phone-bar gaps:** [`UX_GAPS_BY_PAGE.md`](./UX_GAPS_BY_PAGE.md)
- **Book-principle depth, motion/feedback section, Must-fix list:** [`UX_BOOKS_APP_GAP.md`](./UX_BOOKS_APP_GAP.md)
- **Device evidence:** [`MOBILE_UX_AUDIT.md`](./MOBILE_UX_AUDIT.md)

---

## Closing note

**Copy is necessary but insufficient. Motion plus micro-feedback is the missing half.** A kind sentence under a static screen is a bandage. A press that answers, a stepper that moves, a bag that clicks into "done", a camera that visibly looks, and a Ready moment that lands: those are what make the app feel alive. Words ride on top of that layer; they do not replace it. Keep it quiet where people repeat (packing, scanning), warmer where people arrive (Ready, collected), and never in front of the next tap.

---

*End. Emotion companion v2 with motion and micro-feedback layer. No application code changed.*
