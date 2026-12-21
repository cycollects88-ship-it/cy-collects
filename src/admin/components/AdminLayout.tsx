import React, { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { BrandLogo } from "../../components/BrandLogo";
import { useMotionPreference } from "../../components/motion";
import { useMediaQuery, useOnlineStatus } from "./adminHooks";
import { resolveAdminPage } from "./adminPageMeta";
import type { AdminNavId } from "./adminPageMeta";
import {
  AdminChromeProvider,
  useAdminChrome,
} from "./AdminChromeContext";

interface AdminLayoutProps {
  children: React.ReactNode;
}

/** One entry in the sidebar. */
interface AdminNavItem {
  id: AdminNavId;
  label: string;
  path: string;
  icon: React.ReactNode;
}

/** Drawer and backdrop sit above the StickyActionBar (1000) and UndoRibbon (1100), below Toast (9999). */
const DRAWER_BACKDROP_Z_INDEX = 1200;
const DRAWER_Z_INDEX = 1210;

/** Route content crossfade-in duration in seconds (about 120ms, no slide). */
const ROUTE_FADE_SECONDS = 0.12;

/** Tailwind `lg` breakpoint: at and above this width the sidebar is permanent. */
const DESKTOP_QUERY = "(min-width: 1024px)";

/**
 * Every admin route renders its own <AdminLayout> instance (see App.tsx), so
 * React Router remounts this component on each navigation. These two module
 * value carries just enough state across that remount for the drawer to slide shut.
 */
let drawerWasOpenAtNavigation = false;

/** Shared icon sizing for sidebar entries. */
const ICON_CLASS = "w-5 h-5 shrink-0";

/** Sidebar entries in daily-use frequency order; Settings last. */
const NAVIGATION_ITEMS: ReadonlyArray<AdminNavItem> = [
  {
    id: "batches",
    label: "Batches",
    path: "/admin/batches",
    icon: (
      <svg className={ICON_CLASS} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
      </svg>
    ),
  },
  {
    id: "orders",
    label: "Orders",
    path: "/admin/orders",
    icon: (
      <svg className={ICON_CLASS} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
      </svg>
    ),
  },
  {
    id: "inventory",
    label: "Inventory",
    path: "/admin/inventory",
    icon: (
      <svg className={ICON_CLASS} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
      </svg>
    ),
  },
  {
    id: "categories",
    label: "Categories",
    path: "/admin/categories",
    icon: (
      <svg className={ICON_CLASS} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
      </svg>
    ),
  },
  {
    id: "services",
    label: "Services",
    path: "/admin/services",
    icon: (
      <svg className={ICON_CLASS} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
      </svg>
    ),
  },
  {
    id: "want-to-buy",
    label: "Card Requests",
    path: "/admin/want-to-buy",
    icon: (
      <svg className={ICON_CLASS} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
      </svg>
    ),
  },
  {
    id: "users",
    label: "Users",
    path: "/admin/users",
    icon: (
      <svg className={ICON_CLASS} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
      </svg>
    ),
  },
  {
    id: "settings",
    label: "Settings",
    path: "/admin/settings",
    icon: (
      <svg className={ICON_CLASS} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    ),
  },
];

/**
 * Admin Layout component with sidebar navigation.
 *
 * Phone behaviour (below lg):
 * - Short top bar: hamburger + ONE short page title (this is the single title
 *   on phones; admin pages hide their own H1 below lg).
 * - Drawer closes on navigate with the same slide + overlay fade.
 * - dvh-safe height, tight content padding, 44px touch targets.
 * Desktop (lg and up): permanent sidebar, page H1 owns the title.
 * Route content fades in over ~120ms (opacity only, no layout jump).
 */
const AdminLayoutShell: React.FC<AdminLayoutProps> = ({ children }) => {
  const { back: phoneBack } = useAdminChrome();
  // If the previous page closed the drawer by tapping a link, start open and slide shut.
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(drawerWasOpenAtNavigation);
  const location = useLocation();
  const { reduced } = useMotionPreference();
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  const online = useOnlineStatus();

  const pageMeta = resolveAdminPage(location.pathname);
  const currentPage = pageMeta.navId;

  // Slide the drawer shut after a navigation that happened from inside it.
  useEffect(() => {
    if (!sidebarOpen) {
      return undefined;
    }
    // Wait one frame so the open state paints first and the CSS slide-out plays.
    const frame = requestAnimationFrame(() => {
      drawerWasOpenAtNavigation = false;
      setSidebarOpen(false);
    });
    return () => cancelAnimationFrame(frame);
    // Runs once on mount by design: only the carried-over open state needs closing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Close the drawer with Escape while it is open.
  useEffect(() => {
    if (!sidebarOpen) {
      return undefined;
    }
    /** Closes the drawer on Escape. */
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        setSidebarOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [sidebarOpen]);

  /**
   * Closes the drawer when a nav link is tapped. If the tap changes the route,
   * remember that the drawer was open so the next layout instance can animate
   * it shut (the layout remounts per route).
   *
   * @param targetPath - The path of the tapped link.
   */
  const handleNavigate = (targetPath: string): void => {
    if (sidebarOpen && targetPath !== location.pathname) {
      drawerWasOpenAtNavigation = true;
    }
    setSidebarOpen(false);
  };

  /** Renders one sidebar link; active row owns the purple pill (no separate overlay). */
  const renderNavLink = (item: AdminNavItem): React.ReactNode => {
    const active = currentPage === item.id;
    return (
      <Link
        key={item.id}
        to={item.path}
        onClick={() => handleNavigate(item.path)}
        aria-current={active ? "page" : undefined}
        className={`flex w-full min-h-touch items-center gap-3 rounded-lg px-4 py-2.5 text-left transition-colors duration-150 motion-reduce:transition-none ${
          active
            ? "bg-[#7D78A3] text-white"
            : "text-gray-700 hover:bg-gray-100"
        }`}
      >
        {item.icon}
        <span className="font-medium">{item.label}</span>
      </Link>
    );
  };

  // The drawer is only a drawer below lg; when closed there it must not be focusable.
  const drawerInert = !sidebarOpen && !isDesktop;
  const showPhoneBack = !isDesktop && phoneBack !== null;

  return (
    <div className="flex h-dvh overflow-hidden bg-gray-50">
      {/* Mobile drawer backdrop (below lg). Kept mounted with pointer-events-none when
          shut so a Framer exit animation cannot leave an invisible blocking layer. */}
      <div
        className={`fixed inset-0 bg-gray-900/50 transition-opacity duration-200 ease-out motion-reduce:transition-none lg:hidden ${
          sidebarOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        style={{ zIndex: DRAWER_BACKDROP_Z_INDEX }}
        onClick={() => setSidebarOpen(false)}
        aria-hidden={!sidebarOpen}
      />

      {/* Sidebar / drawer */}
      <aside
        id="admin-sidebar"
        aria-label="Admin navigation"
        inert={drawerInert}
        style={{ zIndex: DRAWER_Z_INDEX }}
        className={`fixed inset-y-0 left-0 w-64 transform bg-white shadow-lg transition-transform duration-200 ease-out motion-reduce:transition-none lg:static lg:z-auto lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-full flex-col">
          {/* Brand header */}
          <div className="flex h-14 items-center justify-between bg-[#7D78A3] px-4 lg:h-16 lg:px-5">
            <div className="min-w-0">
              <BrandLogo size="sm" />
              <p className="mt-0.5 text-[11px] font-medium text-white/85">Admin Panel</p>
            </div>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close menu"
              className="cy-press flex min-h-touch min-w-touch items-center justify-center rounded-lg text-white hover:text-white/80 lg:hidden"
            >
              <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto px-3 py-4 lg:px-4 lg:py-6" aria-label="Admin sections">
            <div className="space-y-1">{NAVIGATION_ITEMS.map(renderNavLink)}</div>
          </nav>

          {/* Back to Store */}
          <div className="border-t border-gray-200 p-3 lg:p-4">
            <Link
              to="/"
              className="flex min-h-touch w-full items-center space-x-3 rounded-lg px-4 py-2 text-gray-700 transition-colors duration-150 hover:bg-gray-100 motion-reduce:transition-none"
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              <span className="font-medium">Back to Store</span>
            </Link>
          </div>
        </div>
      </aside>

      {/* Main column */}
      <div className="flex h-dvh min-w-0 flex-1 flex-col">
        {/* Top bar: hamburger + one short title below lg; avatar only on lg */}
        <header className="flex-shrink-0 border-b border-gray-200 bg-white shadow-sm">
          <div className="flex h-14 items-center gap-1 px-2 sm:px-4 lg:h-16 lg:justify-end lg:px-6">
            {showPhoneBack ? (
              <Link
                to={phoneBack.backTo}
                aria-label={["Back to ", phoneBack.backLabel].join("")}
                className="cy-press flex min-h-touch max-w-[45%] flex-shrink-0 items-center gap-0.5 rounded-lg pr-1 text-[#7D78A3] hover:bg-[#7D78A3]/10 lg:hidden"
              >
                <svg
                  className="h-6 w-6 flex-shrink-0"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15 19l-7-7 7-7"
                  />
                </svg>
                <span className="truncate text-sm font-medium text-gray-700">
                  {phoneBack.backLabel}
                </span>
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open menu"
                aria-expanded={sidebarOpen}
                aria-controls="admin-sidebar"
                className="cy-press flex min-h-touch min-w-touch flex-shrink-0 items-center justify-center rounded-lg text-gray-600 hover:text-gray-900 lg:hidden"
              >
                <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>
            )}
            {/* The single phone title. Pages hide their own H1 below lg. */}
            <h1 className="min-w-0 flex-1 truncate text-base font-semibold text-gray-900 lg:hidden">
              {pageMeta.title}
            </h1>
            {location.pathname === "/admin/orders" && (
              <Link
                to="/admin/orders/new"
                aria-label="Add New Order"
                className="cy-press mr-1 flex min-h-touch flex-shrink-0 items-center justify-center whitespace-nowrap rounded-lg bg-cy-brand px-2.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-cy-deep focus:outline-none focus:ring-2 focus:ring-cy-brand focus:ring-offset-2 min-[390px]:px-3 min-[390px]:text-sm lg:hidden"
              >
                <span className="min-[390px]:hidden">Add order</span>
                <span className="hidden min-[390px]:inline">Add New Order</span>
              </Link>
            )}
            <div
              className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-[#7D78A3]"
              aria-hidden="true"
            >
              <span className="text-sm font-medium text-white">A</span>
            </div>
          </div>
          {/* Quiet offline cue for patchy store signal */}
          {!online && (
            <p
              role="status"
              className="border-t border-amber-200 bg-amber-50 px-4 py-1.5 text-center text-xs font-medium text-amber-900"
            >
              Offline - changes will not save
            </p>
          )}
        </header>

        {/* Page content - scrollable. Crossfades in on every route change. */}
        <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 sm:p-4 lg:p-6">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: reduced ? 0 : ROUTE_FADE_SECONDS, ease: "easeOut" }}
          >
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  );
};

const AdminLayout: React.FC<AdminLayoutProps> = ({ children }) => (
  <AdminChromeProvider>
    <AdminLayoutShell>{children}</AdminLayoutShell>
  </AdminChromeProvider>
);

export default AdminLayout;
