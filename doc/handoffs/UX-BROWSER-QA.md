# UX browser QA pass (phone widths)

Agent: browser QA subagent. Date: 2026-12-06. App: `http://localhost:3000` (CRA dev server). Emulation: CDP `Emulation.setDeviceMetricsOverride` at **390×844** and **320×640** (cleared after pass). No commit/push.

## Summary

Stanley's header overlap (cart badge + account/adjacent control) was reproduced at narrow widths. Root cause was **insufficient horizontal room** in row one (guest Login/Register + cart flush at 320px) and **cart badge positioning** (`translate-x-1/2`) that bled left over the account avatar when signed in with items. Targeted fixes in `Header.tsx` and `AccountMenu.tsx`. **Second pass:** full **admin session** phone QA at 390/320 after login; fixed a **stuck drawer backdrop** that blocked taps after closing the menu. **Third pass (deep admin):** previous inventory **PASS was wrong**; reproduced **Add Item clipped off the right edge** at 390/320 (toolbar kept filters + CTA on one nowrap row below `sm`). Fixed responsive toolbar stacking on legacy list pages; re-verified every admin nav destination at 390 and 320.

## Bugs found and fixed

| Area | Issue | Fix |
| --- | --- | --- |
| Header (guest, ≤320px) | Logo wordmark + Login/Register + cart exceeded row width; Register and cart shared an edge (0px gap). | Hide wordmark below 360px, hide `\|` divider below 360px, `gap-1.5` in actions, `shrink-0` on controls. |
| Header (signed-in + badge) | Red count badge overlapped account avatar (badge extended left of cart via `-translate-x-1/2` on inner icon). | Move badge to cart link; anchor `right-0 top-1` (no outward translate); `max-md:min-w-[3rem]` when count > 0; `ml-0.5` separation before cart on phones. |
| Account menu (phone) | Chevron widened trigger; risk of crowding cart on small tablets. | Chevron `md+` only; avatar trigger `max-w-touch` / tight padding below `md`. |
| Admin drawer (phone) | After closing the slide-out menu (X), a full-screen `gray-900/50` backdrop could remain at opacity 1 and block all page taps (`aria-expanded` already false). | Replaced Framer `AnimatePresence` backdrop with a always-mounted layer toggling `opacity` + `pointer-events-none` when shut (`AdminLayout.tsx`). |
| Admin Inventory (phone) | **False PASS in second pass.** Filter row used `flex` + `space-x-4` with two selects + purple Add on one line at 390/320; **Add Item rect extended past viewport** (`right` ~476 at vw 390) though `scrollWidth` stayed 390 (visual clip, not page h-scroll). | Below `sm`: 2-column filter grid + **full-width Add** on its own row; selects `min-w-0 w-full`; `sm+` restores inline toolbar (`InventoryPage.tsx`). |
| Admin Users (phone) | Same toolbar class: status select + **Email All** could crowd/clipped on narrow widths (preventive; sampled clean after fix). | Stacked full-width filter + CTA below `sm` (`UsersPage.tsx`). |
| Admin legacy CTAs | Categories / Services Add buttons were inline-width only on phones (minor inconsistency). | `w-full sm:w-auto` on primary Add buttons (`CategoriesPage.tsx`, `ServicesPage.tsx`). |
| Admin Card Requests | Filter row nowrap pattern (one select today; same bug class if a second control is added). | Full-width select below `sm` (`WantToBuyPage.tsx`). |

**Files changed:** `src/components/Header.tsx`, `src/components/AccountMenu.tsx`, `src/admin/components/AdminLayout.tsx`, `src/admin/pages/InventoryPage.tsx`, `src/admin/pages/UsersPage.tsx`, `src/admin/pages/CategoriesPage.tsx`, `src/admin/pages/ServicesPage.tsx`, `src/admin/pages/WantToBuyPage.tsx`, `src/admin/pages/OrdersPage.tsx`, `src/admin/pages/OrderCreatePage.tsx` (fourth pass: phone admin chrome on Orders / New order).

**Fourth pass (Stanley admin mobile chrome):** Orders list no longer stacks a second full-width row under the top bar. New order on phones is a + control in the top bar (`AdminLayout`). Removed seller-internal intro copy on Orders / New order create.

**Copy audit (same day):** Full user-facing sweep; see `doc/handoffs/COPY_AUDIT.md`. Browser spot-check at 390: Orders one chrome row + `New order` +; New order has in-content Back link, no manual-create blurb, `No pickup store yet` / `Order photo (optional)`.

## A. Header verification

| Check | 390px | 320px | Notes |
| --- | --- | --- | --- |
| Guest: no header control overlap (link/button rects) | PASS | PASS | Cart starts 4–8px after Register; `scrollWidth` = viewport. |
| Guest + simulated badge "4" | PASS | PASS | Badge rect stays inside cart link; **does not** overlap account (simulated avatar) after fix (`badgeOverlapsAcct: false`, 8px gap). |
| Logged-in (real session) | NOT RUN | NOT RUN | No test credentials in repo. Simulated account button uses production classes. **Stanley should confirm with a real session and cart items.** |
| Search row readable, full width | PASS | PASS | Second row, 16px input text. |
| Browse Categories sheet | PASS | — | Opens with Home, Services, categories, Request a Card; Escape closes; Close control present. |
| Tap targets (header) | PASS | PASS | Login/Register/Cart measured 44px tall; Refresh on tracking 123×44. |

### Screenshots (Cursor browser-screenshots)

| File | What |
| --- | --- |
| `page-2026-12-06T00-01-20-502Z.png` | `/cart` header ~320px after fix (guest) |
| `page-2026-12-06T00-02-24-889Z.png` | `/cart` ~390px with simulated avatar + badge "4" (post-fix geometry) |
| `page-2026-12-06T00-02-06-621Z.png` | `/o/SMOKE01` collected thank-you + soft signup |

Base path: `~/Library/Application Support/Cursor/browser-screenshots/`

## B. Storefront phone pass

| Page | 390 h-scroll | 320 h-scroll | Notes |
| --- | --- | --- | --- |
| `/` | PASS | PASS (cart header spot-check) | Hero, sort, product grid load; no horizontal scroll. |
| `/services` | PASS | — | Marketing + services copy; no overflow. |
| `/cart` (empty) | PASS | PASS | Empty state OK; sticky WhatsApp bar not shown (empty cart). |
| `/want-to-buy` | PASS | — | Login gate card; layout OK. |

## C. Auth doors

| Page | Layout | Tap targets | h-scroll |
| --- | --- | --- | --- |
| `/login` | PASS (stacked fields, no chrome header) | Sign-in button height 44px (width follows form) | PASS |
| `/register` | PASS | Inputs 16px / 44px tall sampled | PASS |

## D. Public tracking

| Page | Result |
| --- | --- |
| `/o/SMOKE01` | PASS: stepper, thank-you, soft signup card; no h-scroll at 390; Refresh 123×44. |

## E. Admin (authenticated, CDP 390×844 + 320×640)

**Auth:** Real sign-in at `/login` → lands on `/admin/orders` (Stanley-provided admin credentials; not recorded here). **Why the first pass skipped this:** no credentials in repo; previous agent only confirmed `/admin/orders` redirects to `/login` without exploding the shell.

### Session checks

| Route | 390 h-scroll | 320 h-scroll | Layout / notes |
| --- | --- | --- | --- |
| `/admin/orders` | PASS | PASS | **Fourth pass:** one chrome row only (menu, title, New order + icon, avatar). No second faux navbar for eyebrow or New order CTA. Jobs stay in sticky bottom bar below `md`. |
| `/admin/orders/new` | PASS | (spot-check 390) | **Fourth pass:** top bar "New order" only; Back to orders in content; internal manual-create / packing-photo explainer removed. Pickup store disabled ("No store set up yet") in dev data. |
| `/admin/orders/:id` (SMOKE01) | PASS | PASS | Top bar "Order" + mono code H1 is intentional; quiet links wrap; tracking URL does not force h-scroll. |
| `/admin/batches/…/packing` | PASS | — | Progress header, step chips, Print stickers step; no h-scroll. |
| `/admin/batches/…/drop` | PASS | — | Stepper, batch-closed banner, sticky Copy link / Mark ready; no h-scroll. |
| `/admin/batches/…/stickers?scope=all` | PASS | — | Sticker preview + phone Print bar; batch subtitle loads (MAR26TAY). |
| `/admin/settings` | PASS | PASS | Threshold input + Save; helper copy wraps. |
| `/admin/inventory` | **FAIL → PASS** | **FAIL → PASS** | **Was falsely PASS** (shallow: checked `scrollWidth` only). Third pass: Add Item **clipped** at 390 before fix; after fix filters + Add fit, no clipped controls in first viewport. |
| `/admin/categories` | PASS | PASS | Search + full-width Add below `sm`; no h-scroll. |
| `/admin/services` | PASS | PASS | Same pattern as categories. Delete confirmed 2026-12-06 (see bugfix below). |
| `/admin/want-to-buy` | PASS | (390 deep) | Empty list in dev; toolbar + title OK when loaded. |
| `/admin/users` | PASS | PASS | Stacked status + Email All; mobile list cards wrap; no clipped CTAs in first viewport. |

### Admin bugfix: Services delete (2026-12-06)

- **Symptom:** Confirm delete showed generic Error modal.
- **API error:** Postgres `23503`, FK `carts_service_id_fkey` (`carts.service_id` still points at the row).
- **Fix:** `ServiceContext.deleteService` removes all `carts` rows for that `service_id`, then deletes the service.
- **Browser:** Delete on a service that had a cart line; list emptied with no error modal.

### Admin UX notes (not fixed / acceptable)

- **Doubled nav highlight:** On ops sub-routes (packing, stickers, order detail), sidebar still marks **Orders** current (route meta). Expected today.
- **Order create:** Store picker disabled until a store exists in Supabase; cannot E2E create without data setup.
- **Inventory with many categories:** Two-column filter grid shrinks option labels; long category names may truncate inside selects (acceptable; no horizontal clip).
- **Admin header avatar:** Decorative only (no account menu on admin shell).

### Admin screenshots

| File | What |
| --- | --- |
| `page-2026-12-06T00-04-45-321Z.png` | Orders list ~390px, sticky job bar |
| `page-2026-12-06T00-05-30-567Z.png` | Order detail SMOKE01 ~390px |
| `page-2026-12-06T00-05-53-966Z.png` | Batch packing MAR26TAY ~390px |
| `page-2026-12-06T00-06-03-865Z.png` | Prepare drop ~390px |
| `page-2026-12-06T00-06-13-319Z.png` | Stickers print preview ~390px |
| `page-2026-12-06T00-06-34-351Z.png` | Orders list ~320px |
| `page-2026-12-06T00-06-50-122Z.png` | Order detail ~320px |
| `page-2026-12-06T00-08-33-054Z.png` | **Inventory ~390px BEFORE fix** (Add Item clipped on right) |
| `page-2026-12-06T00-09-03-087Z.png` | Inventory ~390px after fix (stacked filters + full-width Add) |
| `page-2026-12-06T00-09-15-680Z.png` | Inventory ~320px after fix |

Base path: `~/Library/Application Support/Cursor/browser-screenshots/`

## Remaining risks (third pass)

1. **Toolbar regressions:** New admin pages that copy the old `flex items-center space-x-4` filter row without `sm` stacking could reintroduce clipped CTAs. Prefer the Inventory pattern (grid + full-width primary below `sm`).
2. **scrollWidth-only QA is insufficient:** Clipped overflow inside `min-w-0` flex columns may not increase document `scrollWidth`; measure control `getBoundingClientRect().right` vs `innerWidth` on first viewport.
3. **Card Requests with real data:** Toolbar checked empty; card rows not stress-tested with long emails/notes.

## Needs human / not verified

1. **Logged-in storefront header** with real cart count and account menu (avatar pop, menu open, sign out). Admin header avatar is decorative only (no menu wired).
2. **Cart sticky WhatsApp bar** with line items (needs non-empty cart + viewport below `lg`).
3. **Browse sheet backdrop** tap-to-close (code path present; not tapped this pass).
4. **Services grid** with loaded SKUs (page showed copy; cards may still be loading on slow network).
5. **Register** full-width CTA at 390 (submit width sampled 172px on one field row; acceptable but Stanley may want full-bleed button).
6. Known UX-02 upstream: reset-password recovery form blocked by `ProtectedRoute` when signed in.

## Before / after (header)

- **Before:** Row one wider than viewport budget at 320px; Register and cart abutted; cart badge could sit on top of account/chevron visually when count > 0.
- **After:** Icon-only logo below 360px; spaced action cluster; badge contained on cart link; account chevron deferred to `md+`; 8px gap between simulated avatar and cart at 390 with badge visible.

## Re-verify locally

1. `npm start`, emulate 390 then 320.
2. Logged out: `/cart`, check header corners.
3. Log in, add items, confirm badge does not cover avatar.
4. Open Browse Categories, tap Services, confirm sheet closes.