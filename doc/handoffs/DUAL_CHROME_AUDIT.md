# Dual-chrome audit (admin + storefront)

Date: 2026-12-06 (back-nav pass). Viewport: 390x844, admin session (credentials not recorded). Pattern: one `AdminLayout` top bar below `lg` (back or menu, title, optional +, avatar). No second nav strip; primary CTAs in sticky bottom or top-bar +; nested routes use top-bar back, not in-content back rows on phones.

## Audit table

| Page | Route | Dual chrome? | What the second strip was | Fix applied? |
| --- | --- | --- | --- | --- |
| Orders | `/admin/orders` | Was yes | Eyebrow + full-width New order row under top bar | Yes (prior): desktop-only header; + in top bar; jobs in `StickyActionBar` below `md` |
| New order | `/admin/orders/new` | Was yes | Same row pattern + internal intro | Yes: top-bar back to Orders (no in-content back below `lg`) |
| Order detail | `/admin/orders/:id` | No | Mono order code under top bar "Order" is hero content, not a nav strip | Yes: top-bar back to Orders |
| Settings | `/admin/settings` | Minor | One-line intro under hidden H1 | Yes: intro `hidden lg:block` |
| Inventory | `/admin/inventory` | Was yes | Search/filters + full-width purple Add row read as faux navbar | Yes: Add hidden below `lg`; `StickyActionBar` Add Item |
| Categories | `/admin/categories` | Was yes | Search + Add Category row | Yes: same sticky pattern |
| Services | `/admin/services` | Was yes | Search + Add Service row | Yes: same sticky pattern |
| Card requests | `/admin/want-to-buy` | No | Search + status filter only (no page title duplicate, no primary CTA strip) | N/A |
| Users | `/admin/users` | Was yes | Search + status + Email All row | Yes: Email All moved to `StickyActionBar` below `lg` |
| Packing | `/admin/batches/:id/packing` | Was yes | Sticky `OpsProgressHeader` edge-bleed bar under top bar felt like second chrome | Yes: progress header `lg:sticky` only; top-bar back to Orders |
| Prepare drop | `/admin/batches/:id/drop` | Was yes | Same sticky progress header; warn step had large H1 | Yes: progress header non-sticky on phone; top-bar back to Orders |
| Stickers | `/admin/batches/:id/stickers` | Minor | Toolbar block + dev sticker spec line | Yes: Print in `StickyActionBar`; top-bar back to Packing |
| Inventory (legacy `/admin`) | `/admin` | Same as inventory | Same | Same as Inventory |

## Storefront

| Page | Dual chrome? | Notes | Fix |
| --- | --- | --- | --- |
| Home / shop | No (by design) | `Header`: row 1 actions + row 2 search on phone is storefront pattern, not admin double title | N/A |
| Cart, login, tracking | No | Single chrome or no admin shell | N/A |

## Shared component

| Component | Issue | Fix |
| --- | --- | --- |
| `OpsProgressHeader` | `sticky top-0` + negative horizontal margin below `lg` looked like a second fixed navbar on Packing / Prepare drop | Sticky only from `lg` up |
| `AdminListSearchField` | Search squeezed on desktop when toolbar actions used `w-full`; filter chevrons clipped the border | `md:flex-1` search, `ADMIN_LIST_SELECT_CLASS` (`pr-10`, custom chevron) |
| `AdminLayout` sidebar nav | Framer `motion.span` indicator misaligned vs link row on desktop | Active `bg` on the link row (`w-full`, `items-center`) |
| `AdminLayout` sidebar IA | UX-06 "More" split hid daily catalog work (Inventory, Categories, Services) under legacy | Single flat list by frequency; Settings last (no More divider) |

## Phone top-bar back navigation

Nested admin child routes register `{ backTo, backLabel }` with `useAdminChromeBack` (`AdminChromeContext.tsx`). Below `lg`, when back is set, the left control is a chevron + parent label (for example "Orders"); the hamburger stays on top-level list pages only (`/admin/orders`, `/admin/inventory`, Settings, etc.). In-content `← Back to …` links use `ADMIN_DESKTOP_BACK_LINK_CLASS` (`hidden lg:inline-flex`) so desktop keeps a subtle back row.

| Route | `backTo` | `backLabel` | Registered in |
| --- | --- | --- | --- |
| New order | `/admin/orders` | Orders | `OrderCreatePage.tsx` |
| Order detail | `/admin/orders` | Orders | `OrderDetailPage.tsx` |
| Packing | `/admin/orders` | Orders | `BatchPackingPage.tsx` |
| Prepare drop | `/admin/orders` | Orders | `BatchDropPage.tsx` |
| Stickers | `/admin/batches/:id/packing` | Packing | `StickerPrintPage.tsx` |

Shell wiring: `AdminLayout` wraps content in `AdminChromeProvider` and reads `phoneBack` for the top bar.

## Browser verification (390px)

| Route | Result | Screenshot note |
| --- | --- | --- |
| `/admin/orders` | Pass | One top bar (hamburger, Orders, +, avatar); no eyebrow row |
| `/admin/orders/new` | Pass | Top bar: back Orders, New order, avatar; no in-content back |
| `/admin/orders/:code` | Pass | Top bar: back Orders, Order, avatar; order code in content |
| `/admin/inventory` | Pass | Top bar Inventory; Add Item in sticky bottom (no top purple strip) |

Spot-check Packing/Drop/Stickers when a batch id is available in dev data.

## Compile fixes (same session)

- `UsersPage.tsx`: `import/first` (imports reordered; `StickyActionBar` / `useMediaQuery` kept and used).
- `ServiceContext.tsx`: inlined soft-delete fallback (`error?.code === "42703"`) so CI ESLint no longer reports unused `softDeleteFetch` imports.

## Files touched (dual chrome + back nav)

`src/admin/components/AdminLayout.tsx`, `src/admin/components/AdminChromeContext.tsx`, `src/admin/components/AdminListSearchField.tsx`, `src/admin/components/ops/OpsProgressHeader.tsx`, `src/admin/pages/OrdersPage.tsx`, `src/admin/pages/OrderCreatePage.tsx`, `src/admin/pages/OrderDetailPage.tsx`, `src/admin/pages/BatchPackingPage.tsx`, `src/admin/pages/SellerSettingsPage.tsx`, `src/admin/pages/InventoryPage.tsx`, `src/admin/pages/CategoriesPage.tsx`, `src/admin/pages/ServicesPage.tsx`, `src/admin/pages/UsersPage.tsx`, `src/admin/pages/BatchDropPage.tsx`, `src/admin/pages/StickerPrintPage.tsx`, `src/contexts/ServiceContext.tsx`

Copy cleanup continues in `doc/handoffs/COPY_AUDIT.md`.