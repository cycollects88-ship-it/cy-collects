# CY Collects - UX Implementation Agent Prompts

**Date:** 2026-12-04  
**Purpose:** Paste-ready prompts for other agents (model with ~200k context) to implement the UI/UX changes found in the audits. Each block is one agent, one coherent slice.  
**Sources (what these prompts implement):**

- Functional / mobile / responsive gaps: [`UX_GAPS_BY_PAGE.md`](./UX_GAPS_BY_PAGE.md) and [`MOBILE_UX_AUDIT.md`](./MOBILE_UX_AUDIT.md)
- Alive / motion / micro-feedback layer: [`UX_EMOTION_GAPS_BY_PAGE.md`](./UX_EMOTION_GAPS_BY_PAGE.md) (v2) - primary source for motion work
- Book depth (only if a prompt tells you to): [`UX_BOOKS_APP_GAP.md`](./UX_BOOKS_APP_GAP.md)

**Out of scope for every agent here:** the logo (separate track: `LOGO_*.md`, `logo-concepts/`). Do not touch brand marks, favicon, or logo assets. The one place a brand mark would appear (Mark ready beat, AGENT-UX-09) uses a swappable placeholder slot.

---

## 0. How to use this doc (read first)

### 0.1 Each prompt is self-contained

Paste **the whole block** for one agent (everything inside its fenced `text` block) into a fresh agent chat. The block lists the **required reading** (exact paths and line ranges). Tell the agent to read those and nothing else big. You do not need to paste anything else. The optional "Shared preamble" in 0.5 is a convenience, not a dependency.

### 0.2 Recommended order and dependencies

```
Wave 0 (alone)        UX-01 Foundation kit
Wave 1 (parallel ok)  UX-02 Storefront doors | UX-03 Storefront shopping | UX-05 Scanner | UX-06 Admin shell + orders
Wave 2 (parallel ok)  UX-04 Public tracking (after UX-02) | UX-07 Detail + stickers + settings | UX-08 Packing
Wave 3 (alone)        UX-09 Drop / Mark ready (after UX-08)
Wave 4 (alone)        UX-10 Legacy admin + final sweep (last)
```

| Agent | Scope | Size | Depends on | Why |
| --- | --- | --- | --- | --- |
| **UX-01** | Motion kit, Toast fix + relocation, skeleton/spinner policy, dev gallery | **L** | none | Every other agent imports it |
| **UX-02** | Storefront doors: Header, Navigation, Footer, Login, Register, Reset, Profile | **M-L** | 01 | The Blocker fixes; motion on a broken door is forbidden by the emotion doc sequencing guard |
| **UX-03** | Storefront shopping: Home, Services, Cart, Want-to-buy | **M-L** | 01 | Shares only the kit with 02, no shared files |
| **UX-04** | Public tracking `/o/:code` incl. Ready peak and collected thank-you | **L** | 01, **02** | Emotion doc: do not spend craft on thank-you until mobile Login exists |
| **UX-05** | Store scanner `/batch/:token` | **M** | 01 | Independent surface |
| **UX-06** | AdminLayout, `/admin/orders`, `/admin/orders/new` | **L** | 01 | Admin shell; unblocks phone ops |
| **UX-07** | Order detail (photo + WA), stickers, settings | **M** | 01 (06 helpful) | Photo proof feedback; different files from 06 |
| **UX-08** | Packing page (the app heartbeat) | **L** | 01 (06 helpful) | Creates shared ops components that 09 reuses |
| **UX-09** | Prepare drop: Mark ready T3 beat, copy link, hold-to-proceed | **L** | 01, **08** | Reuses 08's ops components |
| **UX-10** | Legacy admin CRUD responsive + em-dash final sweep + verification gate | **M-L** | all | Sweeps leftovers; must run last |

Size meaning: **S** < 600 lines touched/read, **M** 600-1500, **L** 1500-2500. All are tuned to finish inside ~200k context (reading ~30-45k tokens, rest for edits and verification).

### 0.3 Sequential vs parallel

- **Safest: run strictly in numeric order, one at a time.** Commit between agents (`git add -A && git commit` locally, no push) so each agent starts from a clean tree and `tsc` is green.
- **Parallel is possible inside a wave** because the file ownership below is disjoint. If you do this, tell each agent to ignore TypeScript errors from files it does not own (another agent may be mid-edit) and to verify only its own files. Max 2 at a time is the sensible limit.
- **Never parallelize** UX-01 with anything, UX-09 with UX-08, or UX-10 with anything.

### 0.4 File ownership (so agents do not collide)

| Files | Owner |
| --- | --- |
| `src/components/motion/**` (new), `src/components/Toast.tsx`, `src/index.css`, `tailwind.config.js`, the dev gallery route line in `src/App.tsx` | **UX-01** only. Other agents must NOT edit these. If they need a new primitive, they build it locally in their own feature folder and note it in their handoff. |
| `src/components/Header.tsx`, `Navigation.tsx`, `Footer.tsx`, `src/pages/LoginPage.tsx`, `RegisterPage.tsx`, `ResetPasswordPage.tsx`, `ProfilePage.tsx` | UX-02 |
| `src/pages/HomePage.tsx`, `ServicesPage.tsx`, `CartPage.tsx`, `WantToBuyPage.tsx`, `src/components/HeroBanner.tsx`, `ProductGrid.tsx`, `ProductDetailModal.tsx`, `ServiceGrid.tsx`, `WantToBuyForm.tsx` | UX-03 |
| `src/pages/OrderTrackingPage.tsx`, `src/tracking/**` | UX-04 |
| `src/pages/BatchScannerPage.tsx`, `src/scanner/QrCameraScanner.tsx`, `src/ops/batchScanner.ts` | UX-05 |
| `src/admin/components/AdminLayout.tsx`, `src/admin/adminRoutes.ts`, `src/admin/pages/OrdersPage.tsx`, `OrderCreatePage.tsx` | UX-06 |
| `src/admin/pages/OrderDetailPage.tsx`, `StickerPrintPage.tsx`, `SellerSettingsPage.tsx`, `src/admin/components/OrderSticker.tsx`, `src/admin/styles/sticker-print.css` | UX-07 |
| `src/admin/pages/BatchPackingPage.tsx`, `src/ops/packingProgress.ts` (+ its test), new `src/admin/components/ops/**` | UX-08 |
| `src/admin/pages/BatchDropPage.tsx`, `src/ops/batchDrop.ts` | UX-09 |
| `src/admin/pages/InventoryPage.tsx`, `CategoriesPage.tsx`, `ServicesPage.tsx`, `UsersPage.tsx`, `WantToBuyPage.tsx` (admin), `src/ops/emptyCopy.ts`, `src/ops/transitionOrderStatus.ts`, `public/index.html`, and any em dash left anywhere | UX-10 |

**Em-dash rule of ownership:** each agent purges **U+2014 (—) in UI strings of the files it owns**. "UI string" = anything a person can read on screen: JSX text, `message`/`label` strings, error text shown to users, constants like `STORE_COLLECT_SUCCESS_MESSAGE`, and the `"—"` empty-value placeholder in tables (use `-` or a real word). Do **not** edit comments or JSDoc. Update any jest test that asserts the old string. UX-10 greps for leftovers.

### 0.5 Decisions already made (do not re-litigate)

1. **Toast placement conflict resolved:** the functional doc says "top-center on mobile"; the emotion doc v2 supersedes it: **bottom-center above the thumb zone and safe area**, inline feedback first, toast is the backup channel.
2. **Undo has no backend.** The status machine is forward-only (`src/ops/statusMachine.ts`), so there is no "unpack". Undo ribbons use **deferred commit**: the optimistic UI changes immediately, the write fires after the ~5s window unless the user taps Undo, and it flushes immediately on page leave. Details in UX-08.
3. **No backend, no migrations, no RPC changes, no `database.types.ts` changes** in any agent. If a gap truly needs one, stop, write it in the handoff under "Needs backend", and ship the front-end part only.
4. **Logo is out of scope.** No logo/mascot assets.
5. **`framer-motion` ^12 is already installed** (`import { motion, AnimatePresence, useReducedMotion } from "framer-motion"`). Do not add animation libraries. Prefer transform + opacity only.
6. **Locked product terms stay:** "Prepare drop", status labels from `ORDER_STATUS_CUSTOMER_LABELS` in `src/ops/types.ts`, status machine confirmed > packing > packed > ready > collected. Packing photo is proof of contents and is not "Packed".
7. **Baseline is green:** `npx tsc --noEmit` currently passes with zero errors. Keep it that way.
8. **UX-01 writes `doc/handoffs/UX-01.md`** listing the exact kit API. Every later agent reads that file instead of the primitive source files. That is what keeps their reading list lean.

### 0.6 Shared preamble (optional, paste above any block)

```text
CONTEXT - CY Collects UX implementation (2026-12-04)
Stack: CRA + React 19 + TypeScript (strict) + Tailwind + React Router 7 + Supabase + framer-motion 12.
Repo: /Users/stanleyng/Documents/GitHub/cy-collects. Baseline: `npx tsc --noEmit` is clean.
You own ONE slice. Do not edit files owned by other agents (ownership table: doc/UX_IMPLEMENTATION_AGENTS.md section 0.4).
Voice: no em dashes (U+2014) in UI strings; use a spaced hyphen or rephrase.
Motion: the kit lives in src/components/motion (built by AGENT-UX-01). Read doc/handoffs/UX-01.md for its API.
Context budget: if you pass ~70% of your context before finishing, STOP, make sure tsc is green, and write the handoff listing what remains.
```

### 0.7 Verification commands every agent uses

```text
npx tsc --noEmit                              # must be clean for files you own
CI=true npm test -- --watchAll=false          # existing ops tests must still pass
npm start                                     # http://localhost:3000, check at 390x844 (mobile emulation)
CI=true npm run build                         # only UX-01 and UX-10 are required to run this
```

Public routes you can open without login: `/`, `/login`, `/register`, `/o/SMOKE01` (collected thank-you), `/batch/invalid-token-smoke`, `/batch/smoke_batch_token_mar26tay_e2e01` (closed). Admin routes need a real admin session; if you cannot log in, say so in the handoff and verify by code reading plus `tsc`. Do not claim device verification you did not do.

---

## AGENT-UX-01 - Foundation: motion kit, Toast, loading policy

**Size:** L. **Run:** Wave 0, alone. **Depends on:** nothing.

```text
You are AGENT-UX-01 for CY Collects. Repo: /Users/stanleyng/Documents/GitHub/cy-collects

GOAL
Build the shared "alive kit" that every other UX agent will import, fix the Toast feedback channel, and set the loading and empty-state policy primitives. This is the foundation: small, quiet, mobile-first motion primitives that all respect prefers-reduced-motion. You do NOT adopt the kit across pages (other agents do that).

IN SCOPE
1. New folder src/components/motion/ with these primitives (one file each, plus index.ts barrel):
   - motionTokens.ts: durations (press 80ms, micro 100-300ms, milestone 400-800ms, peak up to 1600ms), one easing family (ease-out ~200ms enters; light spring for progress/pops), brand accent import from src/tracking/brand.ts (CY_BRAND), tier constants T0..T3.
   - useMotionPreference.ts: wraps framer-motion useReducedMotion; returns { reduced: boolean }.
   - Press response: a Tailwind-friendly utility class `cy-press` in index.css (scale ~0.97 and slightly darker on :active within ~80ms, disabled under reduced motion) AND a <Pressable> wrapper component using motion.button props (whileTap) for cases where a class is not enough.
   - ButtonMorph.tsx: props { state: "idle" | "busy" | "success", idleLabel, busyLabel?, successLabel?, onClick, disabled?, className?, type? }. Fixed width (measure idle label via min-width or ref so nothing jumps). Inline spinner appears only after ~300ms of busy (use useDelayedFlag). Busy -> check draw -> settles back to idle after ~1.2s via an onSettled callback. Reduced motion: no morph, swap label + static check icon.
   - CheckDraw.tsx: SVG check, stroke draw ~300ms using pathLength (same "mark made" gesture as the existing thank-you stroke in src/tracking/ThankYouShell.tsx and .cy-thankyou-stroke in src/index.css). Props: size, strokeWidth, colorClassName, play. Reduced motion: static drawn check.
   - CountTick.tsx: number that rolls/flips when value changes (~200ms); supports a formatter. Reduced motion: instant swap.
   - ArrivalHighlight.tsx + hook useArrivalHighlight(changeKey): wraps a row/chip; on change key it washes a soft brand-purple background that fades over ~1.2s, once. Must not shift layout.
   - Skeleton.tsx: Skeleton, SkeletonCard, SkeletonRow, SkeletonText (shimmer or pulse; transform/opacity only; static under reduced motion). Plus useDelayedFlag(active, delayMs = 400) so spinners only show after the delay.
   - ProgressBar.tsx and ProgressRing.tsx: value 0..1 advances from the previous value with a short spring (never snaps); optional "animate from zero on mount" prop; ring has centered children slot; accessible role="progressbar" with aria-valuenow.
   - UndoRibbon.tsx: bottom ribbon above the thumb zone and safe area with a shrinking countdown bar (default 5000ms). Props { open, message, durationMs?, onUndo, onElapsed }. onElapsed fires exactly once when the countdown ends or when open flips false by flush. Provide a controller hook useUndoWindow() that exposes { begin(message, commit: () => Promise<void> | void, revert: () => void), flush(), undo() } implementing the deferred-commit rule: only the most recent action is undoable; starting a new action flushes the previous one immediately; flush runs on unmount and on pagehide / visibilitychange hidden. This hook is the ONLY undo mechanism, there is no backend undo.
   - HoldToConfirm.tsx: pointer/touch hold ~600ms fills left to right under the thumb; release cancels; keyboard fallback (Enter/Space hold 600ms or a second confirm press); label prop (callers pass "Hold to proceed"); onConfirm. No accidental trigger on tap.
   - FoilSheen.tsx: one-pass diagonal highlight sweep across its children (~700ms, never loops), trigger prop. Reduced motion: renders nothing extra.
   - BreathingRing.tsx and ScanSweep.tsx: the two "live cue" loops. Each loops at most ~10 cycles then stops, and stops immediately on pointerdown anywhere inside the host if `stopOnTouch` is true. Static twin under reduced motion.
   - SparkleBurst.tsx: 8-10 small brand-purple dots, ~600ms, once (used by Packing complete). Static filled state under reduced motion.
   - FadeUp.tsx (+ Stagger wrapper): ~200ms fade-up enter, optional per-child stagger (30-60ms), first-mount only by default.
   - StickyActionBar.tsx: fixed bottom bar for primary phone actions: respects safe-area-inset-bottom (padding-bottom: env(safe-area-inset-bottom)), 44px min control height slot, z-index below Toast, adds bottom spacer so page content is not covered.
2. Toast fix in src/components/Toast.tsx. Keep the public props (message, type, onClose, duration) so ProductGrid.tsx and ServiceGrid.tsx keep working unchanged. Required behavior:
   - Toast owns an internal `open` state; when duration elapses or the close button is pressed it sets open=false and calls onClose from AnimatePresence onExitComplete, so the EXIT ANIMATION ACTUALLY PLAYS (today AnimatePresence is inside the unmounting component, so exit never runs).
   - Position: bottom-center, above safe area (bottom: calc(env(safe-area-inset-bottom) + 1rem)), width auto with max-w-[calc(100vw-2rem)], remove min-w-[300px].
   - Swipe down to dismiss (framer drag on y with threshold).
   - Success icon uses CheckDraw. Error toasts last longer (default 6000ms) and do not auto-dismiss while the pointer/finger is on them.
   - role="status" aria-live="polite" for success/info, role="alert" for error.
3. index.css and tailwind.config.js: add only what the kit needs (keyframes for shimmer, foil sheen, scan sweep, breathing ring, arrival wash; the cy-press utility; a prefers-reduced-motion block disabling them). Do not touch the existing .cy-thankyou-* rules.
4. Dev motion gallery: src/pages/dev/MotionGalleryPage.tsx showing every primitive with trigger buttons, plus ONE route line in src/App.tsx at path "/dev/motion" rendered only when process.env.NODE_ENV !== "production". Purpose: Stanley can feel the timings on a phone before approving (Kocienda). This is the only edit allowed in App.tsx.
5. Write doc/handoffs/UX-01.md: for each primitive give import path, props with types, one usage snippet, and its reduced-motion behavior. Later agents read ONLY this file instead of the source. Keep it under ~400 lines.
6. A few unit tests (react-scripts jest + @testing-library/react already installed) for the pure behavior: useDelayedFlag, useUndoWindow (commit after window, undo cancels commit, new begin flushes previous, flush on unmount), CountTick formatter. Keep them fast and deterministic with jest fake timers.

OUT OF SCOPE
- Adopting the kit in pages (Header, Cart, Packing, etc.). Exception: none; Toast consumers keep their current usage.
- Logo, brand marks, mascot, sound, haptics APIs beyond a tiny helper src/components/motion/haptics.ts exporting vibrate(pattern) that no-ops when navigator.vibrate is missing (iOS Safari has none).
- Any backend, migration, RPC, or database.types change.
- Page transition wiring (UX-06 does the admin crossfade using FadeUp/AnimatePresence).

REQUIRED READING (keep it lean)
- doc/UX_EMOTION_GAPS_BY_PAGE.md lines 52-115 (sections 2, 3.1-3.4: current motion evidence, tiers, the 12 primitives, personality, noise budget)
- doc/UX_EMOTION_GAPS_BY_PAGE.md lines 465-493 (Global: toast, loading/empty/error policy, motion spine)
- doc/UX_GAPS_BY_PAGE.md lines 376-401 (Global functional: toast clipping, dvh/safe area)
- src/components/Toast.tsx (79 lines, all)
- src/index.css (59 lines, all) and tailwind.config.js (all)
- src/tracking/brand.ts (all) and src/tracking/ThankYouShell.tsx lines 60-147 (stroke technique to mirror in CheckDraw)
- src/components/ProductGrid.tsx lines 20-50 and 240-255, src/components/ServiceGrid.tsx lines 10-30 and 120-135 (the only Toast consumers)

CODE TOUCHPOINTS
New: src/components/motion/*.tsx|ts, src/components/motion/index.ts, src/pages/dev/MotionGalleryPage.tsx, doc/handoffs/UX-01.md, tests next to the hooks.
Edit: src/components/Toast.tsx, src/index.css, tailwind.config.js, src/App.tsx (one dev-only route).

ACCEPTANCE CRITERIA
- [ ] Every primitive exists, is exported from src/components/motion/index.ts, and has a reduced-motion twin (verify by toggling OS "Reduce motion" or emulating prefers-reduced-motion in DevTools).
- [ ] Toast: exit animation plays; sits bottom-center above safe area; never wider than viewport at 320px; swipe down dismisses; error lasts longer; Toast consumers compile unchanged.
- [ ] ButtonMorph never changes its width between idle/busy/success (check at 390px and 320px).
- [ ] UndoRibbon + useUndoWindow behave per the deferred-commit rule and unit tests prove it (commit after window, undo cancels, new begin flushes previous, flush on unmount).
- [ ] No primitive animates width/height/top/left (transform and opacity only), except ProgressBar which animates scaleX.
- [ ] Looping primitives (BreathingRing, ScanSweep) stop after ~10 cycles and on touch.
- [ ] /dev/motion renders in dev and is absent from a production build.
- [ ] `npx tsc --noEmit` clean; `CI=true npm test -- --watchAll=false` passes; `CI=true npm run build` succeeds with no new ESLint warnings.
- [ ] doc/handoffs/UX-01.md documents every primitive's API.

CONSTRAINTS
- No em dashes (U+2014) in UI strings or aria labels. Double quotes for all strings. Use template literals or .join() instead of + concatenation.
- Strict TypeScript: no `any`, no non-null assertion `!`, no `as unknown as T`. Define explicit prop types. JSDoc header on every component and hook; inline comments on each non-obvious step.
- Mobile-first: 44px minimum touch targets in anything interactive you build.
- Use existing framer-motion; add no new dependency.
- Do not redesign brand or logo. Accent is CY_BRAND purple only; success = check + purple wash, not green confetti.
- Do not invent backend/API changes.

HANDOFF (write to doc/handoffs/UX-01.md and reply in chat)
Files created/changed, the full API list, what you verified (tsc, tests, build, emulated reduced motion, 390px view of /dev/motion), anything deferred, and any primitive you decided NOT to build with the reason.
```

---

## AGENT-UX-02 - Storefront doors: Header, Navigation, Footer, auth, Profile

**Size:** M-L. **Run:** Wave 1 (after 01). **Depends on:** 01. **Unblocks:** 04.

```text
You are AGENT-UX-02 for CY Collects. Repo: /Users/stanleyng/Documents/GitHub/cy-collects

GOAL
Fix the storefront "doors" on phone: a logged-out visitor must be able to find Login/Register, categories, Services and Request-a-Card from the header on a 390px screen; a logged-in user must be able to open Profile/Admin/Sign out by TAP; the auth pages must be 44px-friendly and brand-consistent. Then add the quiet alive layer for these moments using the shared motion kit (menu sheet, cart badge tick, avatar pop, button morph, field checks, profile save).

IN SCOPE
Header / Navigation / Footer
- Header.tsx: Login and Register visible below md (currently `hidden md:flex` at ~lines 147-167 yields a 0x0 hit area). "Request a Card" reachable via the mobile menu. Account menu opens on TAP and closes on outside tap (currently hover-only `group-hover` at ~line 119). Search becomes an icon toggle or full-width second row below md (currently squeezed to ~105px).
- Navigation.tsx: "Browse Categories" must become a real mobile sheet (Home, Services, categories list, Request a Card) or the fake button is removed. Today it has no click handler (~lines 38-45). The sheet closes on navigate.
- Footer.tsx: `/about` has no route. Remove or relabel the About link (do NOT build an About page). Keep WhatsApp/Instagram. Add the one human line next to Contact.
- Alive: menu sheet slides ~200ms with backdrop fade and 30ms stagger once; account menu scales/fades from the avatar origin ~150ms; cart badge ticks (scale 1 > 1.2 > 1, number rolls) when the count changes; avatar pops once after login. Chrome otherwise stays T0 (no idle logo animation).
Auth pages and Profile
- LoginPage.tsx: Sign in button brand purple (src/tracking/brand.ts CY_BRAND or tailwind `cy` colors) and >=44px tall. Button uses ButtonMorph. On success: check beat (~300ms) then continue to the destination. Prefer client navigation with a short crossfade; if AuthContext does not hydrate role/auth reliably without the existing full reload (`globalThis.location.href`, ~line 143), KEEP the reload and just run the check beat before it. Do not change AuthContext behavior. Error text slides in ~150ms with a calm outline tint (no shake, no harsh red flash); button returns from busy immediately.
- RegisterPage.tsx: name row `grid-cols-1 sm:grid-cols-2`; small check icon appears on valid email shape and phone length; submit ButtonMorph; success card draws a check and fades in two next actions (Cart, Request a Card) with 60ms stagger. Em dash in phone helper copy (~line 196) and success message (~line 101) removed.
- ResetPasswordPage.tsx: >=16px inputs, >=44px CTA, same sizing as Login; short form skeleton while the token is checked; strength meter fills progressively with calm tones first; success draws a check and focuses the Sign in button.
- ProfilePage.tsx: inputs `text-base` below md, >=44px Save; Save uses ButtonMorph and the edited field gets ArrivalHighlight once; guest-linked orders (if the page renders them) arrive as cards with a short stagger (cap ~5) and a CountTick count. Existing framer-motion import on this page is the vehicle; use shared kit.
- Remove em dashes from UI strings in these files (e.g. ProfilePage line ~126, LoginPage if any).

OUT OF SCOPE
- Home, Services, Cart, Want-to-buy pages and product/service grids (UX-03).
- Building an About page, changing routes in App.tsx, AuthContext, ProtectedRoute, CartContext logic (read-only; use their public values).
- Changing auth/backend logic, Supabase calls, password rules, email flows.
- Logo, brand marks, favicon.
- Editing src/components/motion/**, Toast.tsx, index.css, tailwind.config.js (UX-01 owns them; if you need a new primitive, build it locally in a file you own and mention it in the handoff).

REQUIRED READING
- doc/handoffs/UX-01.md (kit API; read this instead of motion source files)
- doc/UX_GAPS_BY_PAGE.md lines 24-77 (Header, Footer), 155-206 (Login, Register, Reset, Profile)
- doc/UX_EMOTION_GAPS_BY_PAGE.md lines 117-134 (tier/read guide), 136-170 (Header, Footer), 242-295 (Login, Register, Reset, Profile)
- doc/MOBILE_UX_AUDIT.md lines 64-85 (issue inventory rows for Header, Navigation, Register)
- Source: src/components/Header.tsx (209), src/components/Navigation.tsx (70), src/components/Footer.tsx (147), src/components/Layout.tsx (27), src/pages/LoginPage.tsx (276), src/pages/RegisterPage.tsx (267), src/pages/ResetPasswordPage.tsx (110), src/pages/ProfilePage.tsx (443)
- Read-only for values: src/contexts/CartContext.tsx (find the cart count export only), src/contexts/AuthContext.tsx (what signIn does and when user state updates), src/components/ProtectedRoute.tsx (61)

CODE TOUCHPOINTS
src/components/Header.tsx, Navigation.tsx, Footer.tsx; src/pages/LoginPage.tsx, RegisterPage.tsx, ResetPasswordPage.tsx, ProfilePage.tsx. New small local components allowed under src/components/ (for example MobileMenuSheet.tsx) if you own and name them clearly.

ACCEPTANCE CRITERIA (test at 390x844, then 320 wide)
- [ ] On `/` logged out: Login and Register are visible and tappable without typing a URL (hit area >= 44px).
- [ ] "Browse Categories" opens a sheet listing Home, Services, categories and Request a Card; tapping an item navigates and closes the sheet; backdrop tap closes it.
- [ ] Logged in: tapping the avatar opens the account menu with Profile, Admin Panel (if admin) and Sign out; tapping outside closes it; works with no hover.
- [ ] Search is readable (placeholder not clipped) on phone.
- [ ] Footer has no link to a nonexistent route.
- [ ] Cart badge visibly ticks when the count changes; menu sheet and account menu animate; no animation on idle chrome.
- [ ] Login and Register CTAs are brand purple and >= 44px; Register name fields stack at 390px; all auth inputs render >= 16px (no iOS zoom).
- [ ] Login success shows the check beat and reaches the right destination (customer: previous path or `/`; admin: `ADMIN_HOME_PATH` from src/admin/adminRoutes.ts).
- [ ] Reset password shows a skeleton while verifying, then the form, strength meter, success state.
- [ ] Profile save shows busy > check > settled; no layout jump.
- [ ] prefers-reduced-motion: all motion has a still equivalent.
- [ ] Zero U+2014 in UI strings of the files you own (rg "—" on these files shows only comments).
- [ ] `npx tsc --noEmit` clean for your files; existing tests pass.

CONSTRAINTS
- No em dashes in UI strings. Double quotes for strings; template literals or .join() instead of concatenation.
- Strict TypeScript: no `any`, no `!`, no `as unknown as T`. JSDoc headers and inline comments for each step.
- Mobile-first: design the 390px view first, then md+.
- Use the shared kit and existing framer-motion. Do not add libraries.
- Do not redesign brand/logo. Do not invent backend/API changes.
- Sequencing guard: motion only on surfaces that are reachable; this agent makes them reachable first, so do the functional fixes before the motion.

HANDOFF (write doc/handoffs/UX-02.md and reply)
Files changed; what now works on phone (list each acceptance line with pass/fail and how you checked); anything you could not verify (for example logged-in menu without credentials); follow-ups for other agents; any primitive you built locally.
```

---

## AGENT-UX-03 - Storefront shopping: Home, Services, Cart, Want-to-buy

**Size:** M-L. **Run:** Wave 1 (after 01; parallel-safe with 02). **Depends on:** 01.

```text
You are AGENT-UX-03 for CY Collects. Repo: /Users/stanleyng/Documents/GitHub/cy-collects

GOAL
Make the storefront shopping loop feel alive and phone-safe: product and service cards that answer the finger, add-to-cart that confirms where the thumb is, a cart that feels computed and forgiving, and a Request-a-Card flow that ends in a confirmation instead of a silent form. Use the shared motion kit; keep it quiet outside the add/cart/request moments.

IN SCOPE
Home (HomePage.tsx, HeroBanner.tsx, ProductGrid.tsx, ProductDetailModal.tsx)
- Hero image box reserved with fade-up/blur-up; no jumping layout. ONE clear primary CTA on phone (secondary stays quiet). Do not invent content: if the hero shows placeholder-looking product titles because of data, report it in the handoff instead of faking text.
- Product grid loading uses card-shaped skeletons (Skeleton kit) instead of a lone spinner; cards fade in with ~40ms stagger on FIRST load only (cap ~6), never on scroll.
- Card press response (cy-press / Pressable); optional single FoilSheen pass when opening detail (one pass, no loop).
- Add to cart: use ButtonMorph (spinner after 300ms > check > "Added" ~1.2s, fixed width). Failure ("please login") stays inline or via the fixed Toast as backup channel. Remove em dashes in copy.
Services (ServicesPage.tsx, ServiceGrid.tsx)
- Same add-to-cart ButtonMorph; card-shaped skeletons; verify add targets are >= 44px at 390px.
Cart (CartPage.tsx)
- Qty +/- and Remove hit areas >= 44px (currently `py-1` qty buttons and ~20px icon-only remove).
- Qty change: number rolls (CountTick), line total and summary total tick together (~200ms).
- Remove: row collapses ~200ms and an UndoRibbon appears (use useUndoWindow deferred-commit: the CartContext removal fires after the window; Undo cancels and restores the row; flush on leave). If CartContext's remove cannot be deferred safely (it is shared state), instead remove optimistically from view only and call the real remove at commit; read CartContext first.
- WhatsApp CTA: press response, then label "Opening WhatsApp" with the WA icon for ~300ms before the handoff; navigation never waits longer. On small screens keep the WA CTA reachable (sticky via StickyActionBar) if the summary sinks below the fold.
- Empty cart: a single line-art card-back SVG that settles in once (~400ms), one warm line, one CTA, no loop, no pulsing button.
Want to buy (WantToBuyPage.tsx, WantToBuyForm.tsx)
- Page content fades up ~200ms; auth gate card enters with the same ease (no hard swap); first-field focus ring animates in; inputs >= 16px.
- Submit uses ButtonMorph; on success the form folds into a confirmation card: check draws, the requested card name/line is echoed back, a "what happens next" line fades in. Inline validation uses small field-level checks and soft messages, not red alarm blocks.
- Do NOT change what is submitted or how (no new backend). The "inline name/phone instead of profile detour" idea from the functional doc is OUT of scope (would need profile-write changes); note it in the handoff.
- Copy: hyphen voice, no em dashes ("Got it - we'll look", "Nothing yet - go find a card").

OUT OF SCOPE
- Header, Navigation, Footer, Login/Register/Reset/Profile (UX-02). Cart badge in the header belongs to UX-02.
- CartContext/ProductContext/ServiceContext logic changes (read-only unless a one-line type export is unavoidable; say so in handoff).
- Admin pages, tracking, scanner. Logo/brand marks. Backend/API changes.
- Editing src/components/motion/**, Toast.tsx, index.css, tailwind.config.js.

REQUIRED READING
- doc/handoffs/UX-01.md (kit API)
- doc/UX_EMOTION_GAPS_BY_PAGE.md lines 172-240 (Home, Services, Cart, Want-to-buy)
- doc/UX_GAPS_BY_PAGE.md lines 79-153 (Home, Services, Cart, Want-to-buy)
- Source: src/pages/HomePage.tsx (41), src/components/HeroBanner.tsx (190), src/components/ProductGrid.tsx (267), src/components/ProductDetailModal.tsx (138), src/components/ServiceGrid.tsx (137), src/pages/ServicesPage.tsx (82), src/pages/CartPage.tsx (315), src/pages/WantToBuyPage.tsx (426), src/components/WantToBuyForm.tsx (422)
- Read-only: src/contexts/CartContext.tsx (359; focus on the exported functions: add, remove, update quantity)

CODE TOUCHPOINTS
src/pages/HomePage.tsx, ServicesPage.tsx, CartPage.tsx, WantToBuyPage.tsx; src/components/HeroBanner.tsx, ProductGrid.tsx, ProductDetailModal.tsx, ServiceGrid.tsx, WantToBuyForm.tsx. Local new components allowed (for example src/components/cart/CartRow.tsx, EmptyCartArt.tsx).

ACCEPTANCE CRITERIA (390x844 then 320)
- [ ] Product and service grids show card-shaped skeletons while loading; no lone full-page spinner for lists.
- [ ] Add to cart button morphs busy > check > "Added" > back without width change; login-required failure still communicates clearly.
- [ ] Cart qty +/- and Remove are >= 44px hit areas; totals tick; Remove shows collapse + Undo ribbon; Undo restores the line; leaving the page flushes the removal.
- [ ] WhatsApp CTA shows "Opening WhatsApp" then opens WhatsApp with the same message content as before (message text unchanged).
- [ ] Empty cart settles once, no looping animation anywhere on the page.
- [ ] Want-to-buy success folds into a confirmation card that echoes the request; submitted data identical to before.
- [ ] Hero has one primary CTA on phone and no layout shift on image load.
- [ ] Reduced motion: still equivalents everywhere.
- [ ] Zero U+2014 in UI strings of files you own.
- [ ] `npx tsc --noEmit` clean for your files; tests pass.

CONSTRAINTS
- No em dashes in UI strings. Double quotes; template literals or .join().
- Strict TypeScript: no `any`, no `!`, no `as unknown as T`. JSDoc + inline comments.
- Mobile-first; 44px targets; max one looping animation per screen (this agent should need none).
- Existing framer-motion + shared kit only. Do not redesign brand/logo. Do not invent backend/API changes.
- Noise budget: no parallax, marquee, emoji, confetti, or floating badges.

HANDOFF (write doc/handoffs/UX-03.md and reply)
Files changed; acceptance lines pass/fail with how checked; anything blocked by data (placeholder hero titles); the profile-detour idea deferred; local components created.
```

---

## AGENT-UX-04 - Public tracking `/o/:code`: customer heartbeat and thank-you peak

**Size:** L. **Run:** Wave 2 (after 01 AND 02). **Depends on:** 01, 02.

```text
You are AGENT-UX-04 for CY Collects. Repo: /Users/stanleyng/Documents/GitHub/cy-collects

GOAL
Make the customer tracking page feel alive and reassuring: a stepper that shows state and moves when a poll detects a change, a Ready moment that lands, a packing photo framed as care, forgiving 44px controls, and a collected thank-you whose peak is sequenced before the signup invite. This is the customer's heartbeat screen; it already has a phone-first shell, so this is craft plus target-size fixes, not a redesign.

IN SCOPE
StatusStepper.tsx
- First load: reached steps fill in sequence once (~60ms per step, total ~300ms).
- Connector lines visible on phone too (currently hidden below sm); connector fill travels along the line to the new step.
- When status advances while the page is open (silent poll in OrderTrackingPage ~lines 120-130): connector fills, new step pops once, label crossfades, a small "Updated" fades in then out. Only the changed element moves.
- Reduced motion: no fills or pops; steps change color with a check icon and a text "Updated".
OrderTrackingPage.tsx
- Refresh control >= 44px; icon rotates while loading, then a tick and "Updated just now" text that changes (use CountTick-like swap or ArrivalHighlight). Optional pull-to-refresh: skip if it risks conflicting with scroll; say so in handoff.
- Ready (T3, once): connector fill, Ready chip pop, soft brand-purple wash over the status card (~800ms), QR card unfolds upward. Then ONE live cue: BreathingRing around the QR frame (~3s cycle, stops on touch or after ~10 cycles). Do not stack this with any other loop.
- Packing photo: reserved image box, blur-up fade-in, tap expands with a zoom (shared-element feel; a simple scale-from-thumbnail is fine). Framed as care ("Here's what we packed"), not a thumbnail.
- Soft-confirm button >= 44px: press response, check morph, then the stepper moves. Keep the existing contract: soft confirm never advances status to Collected.
- Loading state: skeleton shaped like the status card instead of a lone spinner; error/not-found states keep the calm existing copy (src/ops/emptyCopy.ts is read-only for you; UX-10 owns it).
ThankYouShell.tsx, SoftSignupCard.tsx
- Sequence the peak: final stepper step fills, ~400ms beat, handwriting writes on (existing stroke, do not redesign it), one pass FoilSheen across the order card, THEN the soft signup card slides up (~600ms after the handwriting ends). Peak first, invite after. Skippable by tap; honor reduced motion (stroke already does).
- SoftSignupCard: dismiss and "Create account" targets >= 44px (currently dismiss ~19x28, CTA ~36px). Arrival is calm, no bounce. Keep "tracking works without account", invite-not-trap.
- Do not add more craft here than listed.
Copy
- Remove em dashes from UI strings in these files (OrderTrackingPage ~lines 148, 384, 469, 480; tracking files if any). Suggested copy: "Here's what we packed", "Ready - show this at the store".

OUT OF SCOPE
- Any change to polling interval, RPC calls, status logic, soft-confirm semantics, StatusEvent behavior.
- Scanner `/batch` (UX-05), storefront pages (02/03), admin pages.
- src/ops/emptyCopy.ts and src/ops/publicTracking.ts edits (read-only; UX-10 handles leftover em dashes there).
- Logo/brand marks; redesigning the handwriting; sound; confetti.
- Editing src/components/motion/**, Toast.tsx, index.css, tailwind.config.js.

REQUIRED READING
- doc/handoffs/UX-01.md and doc/handoffs/UX-02.md (kit API; what Login now looks like, since thank-you invites signup)
- doc/UX_EMOTION_GAPS_BY_PAGE.md lines 423-447 (tracking section: progress, Ready, collected) and lines 99-115 (personality, noise budget)
- doc/UX_GAPS_BY_PAGE.md lines 337-355 (tracking functional)
- Source: src/pages/OrderTrackingPage.tsx (603), src/tracking/StatusStepper.tsx (69), src/tracking/ThankYouShell.tsx (147), src/tracking/SoftSignupCard.tsx (79), src/tracking/TrackingQrCode.tsx (91), src/tracking/brand.ts
- Read-only: src/ops/types.ts (status labels and ORDER_STATUSES), src/ops/emptyCopy.ts lines 20-50

CODE TOUCHPOINTS
src/pages/OrderTrackingPage.tsx; src/tracking/StatusStepper.tsx, ThankYouShell.tsx, SoftSignupCard.tsx, TrackingQrCode.tsx.

ACCEPTANCE CRITERIA (open /o/SMOKE01 for collected; use browser CDP or a dev-only mock if you need to see Ready/advance states, but do NOT commit mock code)
- [ ] Stepper connectors visible at 390px; first load builds up once; a status change while open animates only the changed step and connector.
- [ ] Ready sequence plays once; the breathing ring runs at most ~10 cycles and stops on touch; no other loop is active at the same time.
- [ ] Refresh and soft-confirm are >= 44px tall; "Updated just now" text changes after a refresh.
- [ ] Packing photo reserves its box (no layout jump), blur-up fades in, tap-to-expand works and closes by tap/backdrop.
- [ ] Collected: handwriting plays, one foil sheen pass, signup card appears after, dismiss and CTA >= 44px; dismissal behavior and storage key unchanged.
- [ ] Reduced motion: still equivalents (color + check + "Updated" text), handwriting static as before.
- [ ] No horizontal scroll at 320px; no new network calls.
- [ ] Zero U+2014 in UI strings of files you own.
- [ ] `npx tsc --noEmit` clean; existing ops tests pass.

CONSTRAINTS
- No em dashes in UI strings. Double quotes; template literals or .join().
- Strict TypeScript: no `any`, no `!`, no `as unknown as T`. JSDoc + inline comments.
- Mobile-first; animate transform and opacity only; max one looping animation per screen; never block a tap on an animation.
- Existing framer-motion + shared kit only. Do not redesign brand/logo. Do not invent backend/API changes.

HANDOFF (write doc/handoffs/UX-04.md and reply)
Files changed; how you exercised each status state; acceptance pass/fail; pull-to-refresh decision; anything not verifiable without live data.
```

---

## AGENT-UX-05 - Store scanner `/batch/:token`

**Size:** M. **Run:** Wave 1 (after 01; independent). **Depends on:** 01.

```text
You are AGENT-UX-05 for CY Collects. Repo: /Users/stanleyng/Documents/GitHub/cy-collects

GOAL
Make the store helper's scan-to-collect loop unmistakable and fast on a phone at a counter: a camera that visibly looks, distinct success versus fail feedback (shape and motion, not color alone), a loud fallback when the camera is unavailable, 44px controls on the manual path, and an auto-return so the next customer is one tap away. Quiet and rhythmic; no customer-style theater.

IN SCOPE
QrCameraScanner.tsx / BatchScannerPage.tsx
- Live camera cue: corner-bracket reticle with a slow ScanSweep line (~2s loop, stops on detect or after ~10 cycles). Its absence is also a signal.
- Scan success (T1): brackets snap to the code and lock (~200ms), brief green wash, detail card slides up from the bottom. Android vibrate once via the kit's haptics helper (no-op on iOS).
- Scan fail / not in this batch: brackets turn amber with a single 8px nudge (not a shake), message appears in place; different shape and motion from success; Android double buzz.
- Confirm: full-width button (already tall emerald) uses press response and ButtonMorph; card then shows "Collected - done" with calm certainty; then auto-return to the scanner with a "Next scan" countdown ring (~3s, ProgressRing) and a large "Scan now" tap target (>= 44px). Auto-return must be cancellable by tap and must not trigger while the helper is reading the card.
- Camera fallback (denied/unsupported/no BarcodeDetector): a loud banner slides down, the viewfinder collapses, the manual code field expands and takes focus. The mode change must be impossible to miss.
- Manual code input `text-base` (16px, no iOS zoom); "Scan again" becomes a real >= 44px button instead of underlined text.
- Closed/invalid token: keep the existing static calm cards (T0, no animation).
Copy (src/ops/batchScanner.ts messages and page strings)
- Remove em dashes in UI strings: batchScanner.ts lines ~32, ~246 (STORE_COLLECT_SUCCESS_MESSAGE and the closed-batch message), BatchScannerPage.tsx lines ~129, ~469, and any others you find (rg "—" in your files). Suggested: "Collected - done", "Hand bag to customer", "This month's link is closed - ask CY for a new one", "Use code entry".
- Update src/ops/batchScanner.test.ts if it asserts a changed string.
Optional (only if context allows, otherwise list in handoff): default-off soft tick sound toggle stored in localStorage.

OUT OF SCOPE
- Any change to RPCs, scan lookup logic, membership checks, confirm semantics (scan alone never mutates status; Confirm is the only collect action), token handling.
- Customer thank-you / tracking page (UX-04). Do NOT reuse ThankYouShell here (store success stays simple and unbranded).
- Logo/brand marks, other pages. Editing src/components/motion/**, Toast.tsx, index.css, tailwind.config.js.

REQUIRED READING
- doc/handoffs/UX-01.md (kit API)
- doc/UX_EMOTION_GAPS_BY_PAGE.md lines 449-463 (scanner) and 99-115 (personality, noise budget)
- doc/UX_GAPS_BY_PAGE.md lines 357-374 (scanner functional)
- Source: src/pages/BatchScannerPage.tsx (562), src/scanner/QrCameraScanner.tsx (253), src/ops/batchScanner.ts (all; messages and result types), src/ops/batchScanner.test.ts (grep for the strings you change)
- Read-only: src/ops/emptyCopy.ts lines 36-52 (scanner empties; UX-10 owns edits)

CODE TOUCHPOINTS
src/pages/BatchScannerPage.tsx, src/scanner/QrCameraScanner.tsx, src/ops/batchScanner.ts (+ test).

ACCEPTANCE CRITERIA
- [ ] Open batch + camera allowed: reticle and sweep visible; sweep stops after detect.
- [ ] Success and fail are distinguishable without color (lock-snap vs amber nudge, plus different message shape).
- [ ] Camera denied or unsupported: loud banner, viewfinder collapses, manual input focused automatically.
- [ ] Manual input is 16px; "Scan again" and "Scan now" are >= 44px.
- [ ] Confirm > "Collected - done" > auto-return countdown ring ~3s; tapping cancels; Confirm still the only action that collects.
- [ ] Closed token and invalid token screens unchanged in structure (no new animation).
- [ ] Reduced motion: no sweep, no nudge; static icons plus text.
- [ ] Zero U+2014 in UI strings of owned files; tests updated and passing.
- [ ] `npx tsc --noEmit` clean.
- [ ] Device honesty: if you cannot test the live camera, state "camera path verified by code reading only" in the handoff.

CONSTRAINTS
- No em dashes in UI strings. Double quotes; template literals or .join().
- Strict TypeScript: no `any`, no `!`, no `as unknown as T` (note: BarcodeDetector typings are not in lib.dom for TS 4.9, declare a minimal typed interface instead of casting to unknown or any). JSDoc + inline comments.
- Mobile-first, glare-friendly contrast; one looping animation max; never block the next tap.
- Existing framer-motion + shared kit. Do not redesign brand/logo. Do not invent backend/API changes.

HANDOFF (write doc/handoffs/UX-05.md and reply)
Files changed; acceptance pass/fail; what could not be device-tested; whether the optional sound toggle shipped.
```

---

## AGENT-UX-06 - Admin shell, Orders list, Create order

**Size:** L. **Run:** Wave 1 (after 01; parallel-safe). **Depends on:** 01.

```text
You are AGENT-UX-06 for CY Collects. Repo: /Users/stanleyng/Documents/GitHub/cy-collects

GOAL
Turn the admin from "shrunk desktop" into something CY can operate on a phone: a short mobile top bar, a drawer that closes on navigate, tight padding, a card-based Orders list with one obvious primary job, human error copy, 16px inputs, and a create flow that lands on a confirmation with next steps. Add the quiet route crossfade, skeleton loading, and progress for this month's batch.

IN SCOPE
AdminLayout.tsx
- Mobile top bar: hamburger + short page title only. Remove "{page} Management" text-2xl and "Welcome, Admin" below lg; avoid double titles with page H1 (decide ONE place for the title; pages keep their H1 on lg+ if you choose, but never both visible).
- Content padding `p-3`/`p-4` below lg (currently p-6); replace `h-screen` main column with dvh-safe layout (`min-h-[100dvh]` / `h-dvh`; verify Tailwind version supports it, else use inline style).
- Drawer: closes on route change/navigate (currently sticky overlay), slides with overlay fade, closes with the same motion.
- Sidebar: add the missing Users link (route exists in App.tsx, `/admin/users`); visually demote legacy items (Inventory, Categories, Services, Card Requests, Users) below a divider or "More" group on small screens; Orders and Settings stay first. Do NOT remove or rename any route.
- Route change: content crossfades ~120ms (no slide, no layout jump). Active nav indicator slides between items (translate only).
- Optional: tiny sync dot / offline text "Offline - changes will not save" using navigator.onLine; keep it small.
OrdersPage.tsx
- Below md render order rows as cards (code, customer, status chip, batch/store, tap to detail); keep the table from md up. No horizontal scroll under md.
- Batch card actions: Packing and Prepare drop are the primary jobs, full-width >= 44px, using StickyActionBar on phone when a single current batch exists; demote Print stickers and Share store link (smaller or inside a "More" disclosure). Keep Create order reachable (FAB or top button >= 44px).
- Batch header: batch code + ProgressBar/ProgressRing that advances from its previous value on load, "7 of 12 packed" label with CountTick (the computePackingProgress data is already in this file). The primary job carries one highlight and a badge with the unpacked count that ticks; the button does NOT pulse.
- Loading: card-shaped skeletons (replace the single spinner). Changed rows after refresh get ArrivalHighlight.
- Errors: calm inline card with Retry (icon spins while retrying, crossfade on recovery). NEVER show migration filenames or developer text; map any raw error to "Couldn't load orders - retry" and log the raw error to console only.
- Empty state: settles once (icon + one coaching sentence + CTA), CTA press response, no loop.
OrderCreatePage.tsx
- Inputs `text-base md:text-sm`; primary Create >= 44px; tighter small-screen padding; animated focus ring.
- Create uses ButtonMorph; on success the new order lands as a card (slides up ~250ms) showing its code with a CheckDraw, then two large next-step buttons (Open detail, Packing) stagger in. No dead end. Name the order in the confirmation line.
- Error text human only (the "No stores - apply migration seed" option text leaks developer language: replace with a human line such as "No store set up yet - ask the developer"; keep the same behavior).
Copy: remove em dashes in UI strings in these files (OrdersPage ~lines 122, 172, 281, 388, 391; OrderCreatePage ~107, 180, 263).

OUT OF SCOPE
- Order detail, stickers, settings (UX-07), packing (UX-08), drop (UX-09), legacy CRUD pages (UX-10).
- Routes, permissions, ProtectedRoute, AuthContext, Supabase queries, order creation logic, batch logic.
- Removing legacy admin features. Logo/brand marks.
- Editing src/components/motion/**, Toast.tsx, index.css, tailwind.config.js.

REQUIRED READING
- doc/handoffs/UX-01.md (kit API)
- doc/UX_GAPS_BY_PAGE.md lines 208-251 (AdminLayout, Orders, Create)
- doc/UX_EMOTION_GAPS_BY_PAGE.md lines 297-340 (AdminLayout, Orders, Create) and 106-115 (noise budget)
- doc/MOBILE_UX_AUDIT.md lines 64-85 (issue inventory rows for admin)
- Source: src/admin/components/AdminLayout.tsx (205), src/admin/adminRoutes.ts, src/admin/pages/OrdersPage.tsx (420), src/admin/pages/OrderCreatePage.tsx (370)
- Read-only: src/ops/packingProgress.ts lines 55-110 (label/progress helpers), src/App.tsx lines 104-210 (route list)

CODE TOUCHPOINTS
src/admin/components/AdminLayout.tsx, src/admin/adminRoutes.ts (only if adding a Users path constant), src/admin/pages/OrdersPage.tsx, src/admin/pages/OrderCreatePage.tsx. Local new components allowed under src/admin/components/ (for example OrderCard.tsx, BatchHeaderCard.tsx).

ACCEPTANCE CRITERIA (390x844 then 320; use an admin session if available, otherwise code-read and state it)
- [ ] Top bar shows hamburger + one short title; no "Management", no "Welcome, Admin" on phone; no double titles.
- [ ] Tapping any nav item closes the drawer; overlay fades; Users link present; legacy items demoted.
- [ ] Orders: no horizontal scroll below md; cards tap to detail; Packing and Prepare drop are the two largest actions; Print and Share demoted.
- [ ] Batch progress advances from previous value; "N of M packed" ticks; unpacked-count badge on the primary job; no looping pulse.
- [ ] Loading shows card skeletons; error shows human copy with working Retry; no filenames anywhere.
- [ ] Create order: 16px inputs, >= 44px Create, success card with Open detail and Packing buttons.
- [ ] Route changes crossfade ~120ms with no layout jump; reduced motion has still equivalents.
- [ ] Zero U+2014 in UI strings of owned files.
- [ ] `npx tsc --noEmit` clean for owned files.

CONSTRAINTS
- No em dashes in UI strings. Double quotes; template literals or .join().
- Strict TypeScript: no `any`, no `!`, no `as unknown as T`. JSDoc + inline comments.
- Mobile-first; animate transform and opacity only in ops lists (no layout-shifting motion); ops stays quieter than customer peaks.
- Existing framer-motion + shared kit. Do not redesign brand/logo. Do not invent backend/API changes.

HANDOFF (write doc/handoffs/UX-06.md and reply)
Files changed; the title decision (where the single title lives); acceptance pass/fail; what needs a real admin session to verify; any shared admin component other agents should reuse.
```

---

## AGENT-UX-07 - Order detail (photo + WhatsApp), Stickers, Settings

**Size:** M. **Run:** Wave 2 (after 01; parallel-safe with 04 and 08). **Depends on:** 01 (06 helpful but not required).

```text
You are AGENT-UX-07 for CY Collects. Repo: /Users/stanleyng/Documents/GitHub/cy-collects

GOAL
Make the seller's per-order screen trustworthy and thumb-friendly: attaching the packing photo should feel certain (optimistic preview, progress ring, "Customer can see this"), WhatsApp handoff should feel intentional, and primary actions should sit where the thumb is. Tidy the sticker print flow chrome and the settings form without changing print output.

IN SCOPE
OrderDetailPage.tsx
- Prioritize photo attach + WhatsApp on phone: StickyActionBar with the two primary actions (large photo attach control, WhatsApp); secondary links (Print sticker, Packing, Drop) tucked into a quiet row or disclosure. Keep all existing actions available.
- Packing photo feedback: the OS camera owns the shutter, so feedback starts on return. Show an optimistic preview (URL.createObjectURL, revoke on cleanup) that scale-settles ~200ms with a ring progress around the thumbnail while uploading (uploadPackingPhoto in src/ops/packingPhoto.ts has no progress callback: use an indeterminate ring that completes into a check on success; do NOT change the ops function signature). On success: check + "Customer can see this" tag fades in and copy "Photo attached - customer can see this on tracking". On failure: the thumbnail STAYS with a Retry overlay (keep the File in state; the photo is never lost).
- Status change: status chip crossfades; new timeline event inserts at the top with ArrivalHighlight (only if this page already refetches events; do not add new queries).
- WhatsApp button: press response and "Opening WhatsApp" pending state (~300ms) before opening, same message content as today.
- Status/photo teaching copy larger on phone (keep the meaning: photo is proof of contents and does NOT mean Packed). Remove em dashes and the odd "≠" style special characters in UI strings if they render as awkward copy (replace with words: "photo does not mean Packed"). Em-dash placeholders "—" for empty values become "-".
StickerPrintPage.tsx / OrderSticker.tsx
- Sticker sheet loads as skeleton tiles shaped like stickers; QR squares show a shimmer (kit Skeleton) instead of the identical spinner. Print button press response; calm "ready" state when the sheet is built; after the print dialog closes (window `afterprint`), a quiet "Sheet sent" check. Simplify chrome on small screens ("Print" primary only).
- The printed sticker output (src/admin/styles/sticker-print.css, OrderSticker layout) MUST stay visually identical. Do not change print CSS beyond what is needed for chrome hiding that already exists.
SellerSettingsPage.tsx
- Input `text-base md:text-sm`, Save >= 44px, ButtonMorph to "Saved" check (~1.2s) and ArrivalHighlight on the field. Errors inline with a calm slide-in and Retry, human copy only (never migration filenames or developer text; log raw error to console).
- Remove em dash in UI copy (~line 96).

OUT OF SCOPE
- ops/packingPhoto.ts logic, storage, status machine, transitions, WhatsApp URL builders (src/ops/whatsapp.ts read-only).
- AdminLayout, Orders list, create (UX-06), packing (UX-08), drop (UX-09).
- Sticker content/layout contract (brand + large order ID + batch id + QR only). Logo/brand marks.
- Editing src/components/motion/**, Toast.tsx, index.css, tailwind.config.js.

REQUIRED READING
- doc/handoffs/UX-01.md (kit API)
- doc/UX_GAPS_BY_PAGE.md lines 253-267 (detail), 287-296 (stickers), 311-321 (settings)
- doc/UX_EMOTION_GAPS_BY_PAGE.md lines 342-353 (detail), 377-387 (stickers), 403-411 (settings)
- Source: src/admin/pages/OrderDetailPage.tsx (371), src/admin/pages/StickerPrintPage.tsx (216), src/admin/components/OrderSticker.tsx (128), src/admin/styles/sticker-print.css (63), src/admin/pages/SellerSettingsPage.tsx (194)
- Read-only: src/ops/packingPhoto.ts (upload API), src/ops/whatsapp.ts (message builder), src/ops/qrDataUrl.ts

CODE TOUCHPOINTS
src/admin/pages/OrderDetailPage.tsx, StickerPrintPage.tsx, SellerSettingsPage.tsx; src/admin/components/OrderSticker.tsx (only if skeleton/QR shimmer needs a prop); src/admin/styles/sticker-print.css (should end unchanged).

ACCEPTANCE CRITERIA
- [ ] On phone the two primary actions (photo, WhatsApp) are in a sticky bar >= 44px; secondary actions still reachable.
- [ ] Choosing a photo shows the preview immediately; ring runs during upload; success shows check + "Customer can see this"; a forced failure keeps the thumbnail with Retry and the retry works.
- [ ] Object URLs are revoked (no leak on unmount or replace).
- [ ] WhatsApp opens with the exact same message as before after the ~300ms pending beat.
- [ ] Sticker sheet shows skeleton tiles then real stickers; print preview output is identical to before (compare print preview before/after).
- [ ] Settings: 16px input, Saved check morph, human errors only.
- [ ] Reduced motion: still equivalents.
- [ ] Zero U+2014 in UI strings of owned files (placeholders become "-").
- [ ] `npx tsc --noEmit` clean for owned files.

CONSTRAINTS
- No em dashes in UI strings. Double quotes; template literals or .join().
- Strict TypeScript: no `any`, no `!`, no `as unknown as T`. JSDoc + inline comments.
- Mobile-first; transform/opacity only; no new network calls.
- Existing framer-motion + shared kit. Do not redesign brand/logo. Do not invent backend/API changes.

HANDOFF (write doc/handoffs/UX-07.md and reply)
Files changed; acceptance pass/fail; how you simulated upload failure; confirmation that print CSS/layout is unchanged; anything needing an admin session.
```

---

## AGENT-UX-08 - Packing page: the per-bag loop (app heartbeat)

**Size:** L. **Run:** Wave 2 (after 01; parallel-safe with 04 and 07). **Depends on:** 01. **Unblocks:** 09.

```text
You are AGENT-UX-08 for CY Collects. Repo: /Users/stanleyng/Documents/GitHub/cy-collects

GOAL
Make packing operable one-handed on a phone and give it the heartbeat the app is missing. Packing "mark bag done" repeats 50-200 times a month, so the per-bag loop must be short, rhythmic and quiet (under ~300ms), with a sticky progress anchor, a visible undo window and a quiet session-complete moment. You also create the shared ops components that the Drop page (UX-09) will reuse.

IN SCOPE
Layout and targets (BatchPackingPage.tsx)
- Replace the H-scroll table (~line 576) with a card/list UI below md (table may remain from md up). Mode toggle chips (one_by_one, bulk, partial_bulk, ~line 419) become >= 44px; one primary mode (one_by_one) is the default and stays default.
- Checkboxes: >= 24px visible with a >= 44px hit area.
- Sticky header (batch code + ProgressRing + "N of M" CountTick) as the emotional anchor; ring fills from zero to current on entry. Multi-session: the label reflects earlier work ("9 of 12 so far") using the existing progress data (computePackingProgress / fetchBatchPackingProgress).
- Sticky thumb-zone "Mark packed" via StickyActionBar (one-by-one: the current bag; bulk/partial: "Mark packed (5)" with a CountTick selected count).
Per-bag loop (T1)
- Tap Mark packed: instant press response; check draws (~140ms); row dims and collapses into the Packed group; header counter ticks; ProgressBar/Ring springs forward. Total under ~300ms. No layout-shifting animation in the list: use transform/opacity, and collapse via a short height-less technique (opacity + translate then remove) or framer layout animation with caution; test that scroll position does not jump.
- One-by-one mode: big code card slides out left and the next bag slides in (same gesture every time). Android may add a short vibrate via the kit haptics helper; iPhone is visual only.
- Bulk mode: sticky bar shows "5 selected" (count tick); Mark packed morphs; rows resolve with a ~30ms cascade (cap ~8 visible rows animated, the rest just update).
Undo (deferred commit, NO backend)
- The status machine is forward-only (src/ops/statusMachine.ts), so there is no "unpack". Use the kit's useUndoWindow + UndoRibbon (5s, bottom above the sticky bar). The optimistic UI marks the bag packed immediately; markOrderPacked / markOrdersPacked from src/ops/markPacked.ts run when the window elapses unless Undo is tapped. Only the MOST RECENT action is undoable; starting a new mark flushes the previous commit immediately. Flush on unmount, route leave, pagehide and visibilitychange hidden. If a commit fails, revert that row to unpacked and show a calm inline error.
- Make this rule visible in copy: the ribbon says "Packed 3 - Undo" while open.
- Progress counts used elsewhere (Orders page) read from the database, so they lag up to 5s; that is acceptable, note it in the handoff.
Session complete (T2, not T3)
- When the last unpacked is committed: ring completes with a SparkleBurst (8-10 brand-purple dots, ~600ms, once); the count line stays after the motion ends. Reduced motion: static check and filled ring. Never loop.
Shared ops components (for UX-09)
- Create src/admin/components/ops/: PackingBagCard (collapse + check draw), OpsProgressHeader (sticky batch code + ring + count), plus anything else generic you build. Keep them prop-driven and free of packing-specific business logic so Drop can reuse them. Document props in doc/handoffs/UX-08.md.
Copy
- Remove em dashes in UI strings: BatchPackingPage ~lines 406, 493, 559 (button labels like "Mark packed - all remaining (N)"), and src/ops/packingProgress.ts line ~73 (" — " in the progress label becomes " - "). Update src/ops/packingProgress.test.ts to match. Suggested supporting copy: "Packed 3", "12 packed - nice" (short, optional, never the whole feedback).

OUT OF SCOPE
- Status machine, RPCs, transitions, markPacked logic changes (call them, do not edit them; any backend undo is a "Needs backend" note only).
- Print step content beyond layout tidy (the "print" step stays); Drop page (UX-09); Orders list (UX-06); stickers (UX-07).
- Sound. Confetti storms. Logo/brand marks.
- Editing src/components/motion/**, Toast.tsx, index.css, tailwind.config.js.

REQUIRED READING
- doc/handoffs/UX-01.md (kit API; the useUndoWindow contract is critical)
- doc/UX_EMOTION_GAPS_BY_PAGE.md lines 355-375 (packing) and 69-115 (tiers, primitives, noise budget)
- doc/UX_GAPS_BY_PAGE.md lines 269-285 (packing functional)
- Source: src/admin/pages/BatchPackingPage.tsx (627, read all), src/ops/markPacked.ts (all), src/ops/packingProgress.ts (all) and src/ops/packingProgress.test.ts, src/ops/statusMachine.ts lines 1-40
- Read-only: src/ops/types.ts lines 1-60 (statuses)

CODE TOUCHPOINTS
src/admin/pages/BatchPackingPage.tsx; src/ops/packingProgress.ts (+ test); new src/admin/components/ops/*.tsx.

Stop rule: do one_by_one and bulk first, then partial_bulk, then session-complete. If you pass ~70% context, stop with tsc green and list what remains in the handoff.

ACCEPTANCE CRITERIA (390x844 then 320; admin session needed for live data, otherwise state limits)
- [ ] No horizontal scroll below md on the packing page.
- [ ] Mode toggles >= 44px; checkboxes have >= 44px hit areas; Mark packed is reachable in the thumb zone without scrolling.
- [ ] Sticky header shows batch code, ring, "N of M"; ring fills from zero on entry; counter ticks per mark.
- [ ] Per-bag mark feels under ~300ms and the list does not jump; one-by-one slides to the next bag.
- [ ] Undo ribbon appears after every mark for 5s; Undo cancels the DB write (verify no transition was written); a second mark flushes the first; leaving the page flushes; a failed commit reverts the row.
- [ ] Session complete plays ring completion + sparkle once and then stays still.
- [ ] Reduced motion: still equivalents.
- [ ] Shared components exist in src/admin/components/ops and are documented.
- [ ] Zero U+2014 in UI strings of owned files; packingProgress test updated and passing.
- [ ] `npx tsc --noEmit` clean; `CI=true npm test -- --watchAll=false` passes.

CONSTRAINTS
- No em dashes in UI strings. Double quotes; template literals or .join().
- Strict TypeScript: no `any`, no `!`, no `as unknown as T`. JSDoc + inline comments.
- Mobile-first; ops stays quiet; max one looping animation per screen (this page needs none); never block the next tap on an animation.
- Existing framer-motion + shared kit. Do not redesign brand/logo. Do not invent backend/API changes.

HANDOFF (write doc/handoffs/UX-08.md and reply)
Files changed; the shared ops component API for UX-09; undo behavior verification steps and results; acceptance pass/fail; known limits (progress lag, no live data).
```

---

## AGENT-UX-09 - Prepare drop: Mark ready peak, copy link, hold-to-proceed

**Size:** L. **Run:** Wave 3 (after 08). **Depends on:** 01, 08.

```text
You are AGENT-UX-09 for CY Collects. Repo: /Users/stanleyng/Documents/GitHub/cy-collects

GOAL
Make "Prepare drop" phone-operable and give "Mark ready" the one peak moment on the seller side: the seller's pride beat that tells them the batch is ready for the store. Make the share link a large, obvious control, and make force-advance calm, loud-enough and hard to mis-tap using hold-to-proceed. Reuse the packing components from UX-08.

IN SCOPE
Layout and targets (BatchDropPage.tsx)
- Replace the H-scroll status table (~line 681) with a card/list UI below md using the shared components from src/admin/components/ops (PackingBagCard, OpsProgressHeader) per doc/handoffs/UX-08.md; table may remain from md up.
- Checkboxes >= 24px visible with >= 44px hit area; chips >= 44px.
- Sticky primary action via StickyActionBar: "Mark ready" (and "Confirm proceed" on the warn step). Keep the locked product name "Prepare drop" as the page title; secondary action "Copy store link". Do not rename "Prepare drop" (it is a locked product term in doc/SESSION_ORDER_TRACKING_PLAN.md); align the other labels to one primary verb ("Mark ready") per the functional doc.
- Share URL: a large Copy control (>= 44px) and a truncated/wrapped display instead of a `break-all` wall (~line 652).
Alive layer
- Copy link: tap morphs the icon from copy to check, label to "Copied", URL row flashes ArrivalHighlight, reverts in ~1.5s (T1). Keep the existing clipboard helper and its failure message (copyTextToClipboard; the failure path shows the link to copy manually).
- Mark ready (T3, once per batch): button morphs and fills; status chip changes and a stepper-style fill travels to Ready; CheckDraw; a small branded beat (~700ms, skippable by tap, never blocks) using a SWAPPABLE placeholder slot component (for example <ReadyBeatMark />) that currently renders a plain CY-purple badge with FoilSheen. Do NOT create a mascot or logo (logo is a separate track); leave the slot documented so the logo/mascot can drop in later. Then the aftermath line "Customers can see Ready" fades in. No confetti, no sound. Reduced motion: static check.
- Force-advance warn screen (step "unpackeds_warn", ~line 450): sheet slides up and stays still and calm (static amber for the unpacked count, nothing flashing). Confirm uses HoldToConfirm with the label "Hold to proceed" (~600ms fill). Aftermath: a log line appears with ArrivalHighlight. Copy: "N bags still unpacked - proceed only if you mean it". Large text and buttons legible under glare. The Q18 flow stays exactly as is: warn, confirm, packing>packed>ready as SEPARATE StatusEvents.
- Per-bag rows reuse packing primitives (collapse, count tick); no extra craft.
Copy
- Remove em dashes in UI strings: BatchDropPage ~lines 275, 318, 344, 448 (placeholder "—" becomes "-"), 568, 652; src/ops/batchDrop.ts lines ~270 and any others. Update any test that asserts a changed string (src/ops/batchDrop.test.ts). Suggested: "Customers can see Ready", "Send this to the store helper".

OUT OF SCOPE
- Any change to drop/ready transition logic, warn/confirm/force rules, share RPCs, batch close behavior, scanner link generation.
- Logo/mascot assets. Packing page (UX-08) and its components except importing them. Orders list (UX-06).
- Editing src/components/motion/**, Toast.tsx, index.css, tailwind.config.js, src/admin/pages/BatchPackingPage.tsx.

REQUIRED READING
- doc/handoffs/UX-01.md (kit API) and doc/handoffs/UX-08.md (shared ops components)
- doc/UX_EMOTION_GAPS_BY_PAGE.md lines 389-401 (drop) and 69-115 (tiers, primitives, noise budget)
- doc/UX_GAPS_BY_PAGE.md lines 298-309 (drop functional)
- Source: src/admin/pages/BatchDropPage.tsx (724, read all), src/ops/batchDrop.ts (all) and src/ops/batchDrop.test.ts (grep for strings you change)
- Read-only: src/ops/transitionOrderStatus.ts lines 1-60 (how transitions/events are written)

CODE TOUCHPOINTS
src/admin/pages/BatchDropPage.tsx; src/ops/batchDrop.ts (+ test); a small local component such as src/admin/components/ops/ReadyBeatMark.tsx.

Stop rule: do layout + share link first, then the warn/hold step, then the Mark ready beat. If you pass ~70% context, stop with tsc green and list what remains.

ACCEPTANCE CRITERIA (390x844 then 320)
- [ ] No horizontal scroll below md; checkboxes and chips meet 44px hit areas.
- [ ] Sticky Mark ready (and Confirm on warn) in the thumb zone.
- [ ] Copy link: icon > check, "Copied", URL row highlights, reverts in ~1.5s; clipboard failure path still works.
- [ ] Warn screen: static amber count; Hold to proceed requires the full ~600ms hold; a quick tap does nothing; releasing early cancels; the same legal separate StatusEvents are written as before.
- [ ] Mark ready: peak sequence plays once, skippable, never blocks; placeholder slot component is documented for future logo; no mascot/logo files added.
- [ ] Reduced motion: still equivalents.
- [ ] Zero U+2014 in UI strings of owned files; tests updated and passing.
- [ ] `npx tsc --noEmit` clean; `CI=true npm test -- --watchAll=false` passes.
- [ ] Say clearly in the handoff if the Mark ready flow was verified against real data or only by code reading.

CONSTRAINTS
- No em dashes in UI strings. Double quotes; template literals or .join().
- Strict TypeScript: no `any`, no `!`, no `as unknown as T`. JSDoc + inline comments.
- Mobile-first; one T3 per screen and never stacked with a looping idle cue; never block a tap.
- Existing framer-motion + shared kit. Do not redesign brand/logo. Do not invent backend/API changes.

HANDOFF (write doc/handoffs/UX-09.md and reply)
Files changed; the ReadyBeatMark slot contract for the future logo; acceptance pass/fail; how hold-to-proceed was verified; limits (no live data).
```

---

## AGENT-UX-10 - Legacy admin responsive + final copy sweep + verification gate

**Size:** M-L. **Run:** Wave 4, last, alone. **Depends on:** all.

```text
You are AGENT-UX-10 for CY Collects. Repo: /Users/stanleyng/Documents/GitHub/cy-collects

GOAL
Two jobs, in this order. (1) Make the legacy admin CRUD pages not jarring on a phone, reusing shared primitives only (no new motion budget). (2) Final sweep: purge every remaining em dash (U+2014) from UI strings across the app, then run the full verification gate (tsc, tests, build) so the UX wave ends green.

IN SCOPE
Part 1 - Legacy admin (InventoryPage.tsx, WantToBuyPage.tsx [admin], UsersPage.tsx, ServicesPage.tsx [admin], CategoriesPage.tsx under src/admin/pages/)
Do them in this order of importance and stop per the rule below:
 1. InventoryPage.tsx (890)  2. WantToBuyPage.tsx admin (518)  3. UsersPage.tsx (468)  4. ServicesPage.tsx admin (647)  5. CategoriesPage.tsx (473)
- Below md: stack table rows as cards (or let wide tables scroll inside a clearly bordered container with a sticky first column if cards would need heavy refactoring; pick ONE strategy per page and say which). Remove `whitespace-nowrap` cells that force min-width, reduce `px-6 py-4` density below md.
- Full-screen modals: use `fixed inset-0` with `max-h-[100dvh] overflow-y-auto` (avoid `w-screen h-screen` iOS gaps), form inputs `text-base md:text-sm`, primary buttons >= 44px.
- Reuse only shared primitives: press response (cy-press), ButtonMorph for save, kit Skeleton rows for loading, FadeUp for modal content. Existing modal framer-motion stays. NO new loops, NO new celebration. Delete confirmation keeps the existing ConfirmDialog (no undo for deletes; destructive writes are not deferred).
- Honest empties ("No categories yet"); calm inline errors without developer text.
- Users page: it is linked in the sidebar by UX-06; verify it renders sensibly at 390px.
Part 2 - Final sweep and gate
- Run: rg -n "—" src public/index.html -g "!*.test.ts" and review each hit. Replace U+2014 in UI strings with a spaced hyphen or rephrase; leave comments and JSDoc. Known leftovers likely in: public/index.html meta description (line 10), src/ops/emptyCopy.ts (several), src/ops/transitionOrderStatus.ts (~line 150 error text), src/ops/types.ts and others only if the string is user-visible. Table/empty-value placeholders "—" become "-".
- Update jest tests that assert any changed string; do not weaken tests.
- Verify: npx tsc --noEmit; CI=true npm test -- --watchAll=false; CI=true npm run build (CRA treats ESLint warnings as errors in CI; fix warnings introduced by the UX wave in files you touch, and LIST any pre-existing warnings you did not touch).
- Write the final check list in the handoff: which acceptance items from AGENT-UX-01..09 handoffs were NOT verified on a device or with an admin session (collect them from doc/handoffs/UX-0*.md) so Stanley knows what to test by hand.

OUT OF SCOPE
- Redesigning legacy admin or removing its features/routes; new motion or celebration; delete-undo.
- Anything owned by UX-01..09 beyond fixing an em-dash string or a build-breaking error (if you must touch their files for that, change only that string/error and say so).
- Backend/API changes. Logo/brand marks.

REQUIRED READING
- doc/handoffs/UX-01.md (kit API) and skim doc/handoffs/UX-0[2-9].md "not verified / follow-ups" sections only
- doc/UX_EMOTION_GAPS_BY_PAGE.md lines 413-421 (legacy: no new motion budget)
- doc/UX_GAPS_BY_PAGE.md lines 323-335 (legacy functional)
- doc/MOBILE_UX_AUDIT.md lines 87-105 (patterns) and 158-169 (em-dash inventory)
- Source: read each legacy page just before you edit it, one at a time (see sizes above); src/components/ConfirmDialog.tsx (94), src/components/AlertDialog.tsx (107)

CODE TOUCHPOINTS
src/admin/pages/InventoryPage.tsx, WantToBuyPage.tsx, UsersPage.tsx, ServicesPage.tsx, CategoriesPage.tsx; src/ops/emptyCopy.ts; src/ops/transitionOrderStatus.ts; public/index.html; plus tests that assert changed strings.

Stop rule: legacy pages are large. If you pass ~70% context before finishing all five, STOP editing legacy pages, run Part 2 completely (it is required), and list the unfinished legacy pages in the handoff so Stanley can run a follow-up.
(If you prefer to split: run UX-10a = Inventory + admin WantToBuyPage, UX-10b = Users, Services, Categories + Part 2.)

ACCEPTANCE CRITERIA
- [ ] Each completed legacy page has no horizontal page scroll at 390px (an internal bordered scroll container is acceptable only where you chose that strategy and said so).
- [ ] Legacy modals use fixed inset-0 with dvh-safe height; inputs 16px below md; primary buttons >= 44px.
- [ ] No new looping animation; reduced motion still respected.
- [ ] rg "—" over src and public/index.html shows only comments/JSDoc (and tests that intentionally mention it, if any).
- [ ] `npx tsc --noEmit` clean; `CI=true npm test -- --watchAll=false` passes; `CI=true npm run build` succeeds.
- [ ] Handoff lists every unverified-on-device item across the whole UX wave.

CONSTRAINTS
- No em dashes in UI strings. Double quotes; template literals or .join().
- Strict TypeScript: no `any`, no `!`, no `as unknown as T`. JSDoc + inline comments.
- Mobile-first; do not redesign brand/logo; do not invent backend/API changes.
- Existing framer-motion + shared kit only; do not edit src/components/motion/**.

HANDOFF (write doc/handoffs/UX-10.md and reply)
Files changed; strategy chosen per legacy page; unfinished pages if any; em-dash grep result; tsc/test/build results with pre-existing warnings listed; the consolidated "needs a human on a device" list.
```

---

## Appendix A - What Stanley still has to do by hand (cannot be agent-verified)

These come straight from the "Device QA honesty" gap and the Kocienda "prototype in hand" rule:

1. **Feel check on a real phone** using `/dev/motion` (UX-01) before approving timings. If it feels wrong, change the numbers in `motionTokens.ts`, not the idea. Test on a mid-range Android in bright light.
2. **Real admin session on a phone:** orders list, packing (one-by-one and bulk, including undo and leaving the page mid-window), drop (warn, hold-to-proceed, Mark ready, copy link), order detail photo attach and WhatsApp.
3. **Open batch token on the store phone:** live camera scan, fail case, camera-denied fallback, Confirm, auto-return.
4. **Status advance on `/o/:code`** while the page is open (move an order forward from admin and watch the customer view).
5. Decide the **hero content** (placeholder-looking product titles are a data issue, not a code issue) and whether to ship an **About** page (UX-02 only removes the dead link).

## Appendix B - Deferred or intentionally not covered

- **Logo / mascot** (separate track). UX-09 leaves a swappable `ReadyBeatMark` slot.
- **Real undo for status changes** would need a backend "unpack" transition. Not built; deferred-commit undo covers the packing window.
- **Inline name/phone on Want-to-buy** (instead of the profile detour) would change profile writes. Deferred.
- **Upload progress percentage** for packing photos would need an ops/storage API change. The ring is indeterminate until success.
- **Sound and haptics:** haptics only as an Android bonus through a no-op-safe helper; sound only as an optional default-off toggle in the scanner.

*End. Planning document only; no application code was changed in writing it.*
