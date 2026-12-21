# Copy audit (user-facing strings)

Date: 2026-12-06. Scope: `src/` UI strings for CY operators and customers. Removed or rewrote internal/docs voice; no em dashes in new copy.

## Removed (not shown in UI anymore)

| String (or gist) | Where |
| --- | --- |
| Pick a job for this month's batch. | `OrdersPage` (prior pass) |
| Manual create only, no line items. A packing photo is proof of contents and does not mean Packed. | `OrderCreatePage` (prior pass) |
| Optional at create. Attaching a photo does not mark the order Packed. | `OrderCreatePage` (prior pass) |
| This photo is proof… A photo does not mean the order is Packed. | `OrderDetailPage` |
| Order created. Status is Packing. A photo does not mean Packed. | `OrderDetailPage` |
| …as separate status events. | `BatchDropPage` unpackeds warn |
| Soft check only, the store still confirms handoff. Status stays Ready for pickup. | `OrderTrackingPage` |
| Force-advanced N unpacked bags to Ready | `BatchDropPage` activity log |
| (batch closed - all collected; scanner is dead for new collects) | `BatchDropPage` |
| Used only to attach past guest orders - match by phone, nothing else. | `RegisterPage` |
| Ask the developer | `OrderCreatePage` store empty option |

## Rewritten (before → after)

| Before | After | File |
| --- | --- | --- |
| Create a manual order for this month's batch… | Create your first order for this month. | `ops/emptyCopy.ts` |
| Packed progress is saved. Next: Prepare drop / Mark ready… | Next: Prepare drop, then share the store link with customers. | `ops/emptyCopy.ts` |
| New customer - will be saved on create (guest OK). | New customer. Details save when you create the order. | `OrderCreatePage` |
| Reusing saved customer… account linked / guest | Saved customer… has an account / no account yet | `OrderCreatePage` |
| No store set up yet - ask the developer | No pickup store yet | `OrderCreatePage` |
| Packing photo (sales / confirmation) | Packing photo (optional) | `OrderCreatePage` |
| Weeks in the same month share one batch… | Orders in the same calendar month share one batch code. | `OrderCreatePage` |
| No status events. | No updates yet. | `OrderDetailPage` |
| Raw `actor_type` + internal notes in history | CY / Store / Customer labels; friendly note mapping | `OrderDetailPage` |
| Overdue intro + day granularity helper | Short operator-focused settings copy | `SellerSettingsPage` |
| These bags might not be packed yet… status events | Mark packed and ready for pickup (plain language) | `BatchDropPage` |
| No status changes - already Ready or beyond | Selected bags were already ready for pickup. | `BatchDropPage` |
| err.message on prepare/share/load failures | Calm retry copy + console.error | `BatchDropPage` |
| Customer packing-photo confirm… (both-required mode) | Ask the customer to confirm their packing photo on the tracking link first. | `ops/batchScanner.ts` |
| err.message on tracking load / soft confirm | Fixed titles; no schema leakage | `OrderTrackingPage` |
| Contents confirmed on your side. Waiting for store handoff. | Thanks for confirming. Show your QR when you pick up. | `OrderTrackingPage` |
| err.message on store link load | `BATCH_LINK_LOAD_ERROR.title` | `BatchScannerPage` |
| Packing proof for order | Packing photo for order | `BatchScannerPage` |
| This card uses a hidden category… | This card is in a hidden category… | `InventoryPage` |
| past guest orders (several) | past orders / link your history | `RegisterPage`, `ProfilePage`, `guestAttach.ts` |
| error.message on profile/password/register/login | Action-oriented retry copy | `ProfilePage`, `RegisterPage`, `LoginPage` |

## Mobile admin chrome (same pass)

| Change | Files |
| --- | --- |
| One top bar on phones; New order as + icon on `/admin/orders` | `AdminLayout.tsx` |
| Desktop-only page header row on Orders list | `OrdersPage.tsx` |

## Files touched

`src/admin/components/AdminLayout.tsx`, `src/admin/pages/OrdersPage.tsx`, `src/admin/pages/OrderCreatePage.tsx`, `src/admin/pages/OrderDetailPage.tsx`, `src/admin/pages/BatchDropPage.tsx`, `src/admin/pages/SellerSettingsPage.tsx`, `src/admin/pages/InventoryPage.tsx`, `src/ops/emptyCopy.ts`, `src/ops/batchScanner.ts`, `src/ops/guestAttach.ts`, `src/pages/OrderTrackingPage.tsx`, `src/pages/BatchScannerPage.tsx`, `src/pages/RegisterPage.tsx`, `src/pages/ProfilePage.tsx`, `src/pages/LoginPage.tsx`, `doc/handoffs/UX-BROWSER-QA.md`, `doc/handoffs/COPY_AUDIT.md`.

## 2026-12-10 — Order photo rename (UI label)

Product term: **Order photo** (full-order sales/confirmation photo). Not tied to Mark packed.

| Before | After | Notes |
| --- | --- | --- |
| Packing proof / Packing photo (optional) / Add packing photo | Order photo | Admin create, detail, batch packing, scanner |
| No packing photo… | No order photo yet. | Empty states |
| Here's what we packed | Order photo | Customer tracking section title |
| packing photo on tracking link | order photo on the tracking link | `ops/batchScanner.ts` |

Code/DB identifiers (`packing_photo_ref`, `uploadPackingPhoto`, etc.) unchanged.

## Not changed (intentional)

- Useful empty states, confirmations, delete warns (e.g. card request delete).
- Customer status labels (`ORDER_STATUS_CUSTOMER_LABELS`) and warm tracking hints.
- Code comments and test-only strings.