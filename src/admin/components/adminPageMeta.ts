/**
 * Pure route-to-title helpers for the admin shell (AGENT-UX-06).
 * Kept free of React and router imports so it can be unit tested directly.
 */

/** Ids of the sidebar navigation entries. */
export type AdminNavId =
  | "batches"
  | "orders"
  | "inventory"
  | "categories"
  | "services"
  | "want-to-buy"
  | "settings"
  | "users";

/** What the shell needs to know about the current admin route. */
export interface AdminPageMeta {
  /** Which sidebar entry is active. */
  navId: AdminNavId;
  /** Short title shown in the phone top bar (the single title on phones). */
  title: string;
}

/**
 * Maps an admin pathname to its active nav entry and short phone title.
 * Unknown admin paths (including bare "/admin") fall back to Inventory, which
 * matches what the "/admin" route renders.
 *
 * @param pathname - location.pathname, for example "/admin/orders/new".
 * @returns The active nav id and a short human title.
 */
export function resolveAdminPage(pathname: string): AdminPageMeta {
  // Split into non-empty segments: ["admin", "orders", "new"].
  const segments = pathname.split("/").filter((segment) => segment.length > 0);
  const section = segments.length > 1 ? segments[1] : "";

  switch (section) {
    case "orders": {
      const detail = segments.length > 2 ? segments[2] : "";
      if (detail === "") {
        return { navId: "orders", title: "Orders" };
      }
      if (detail === "new") {
        return { navId: "orders", title: "New order" };
      }
      return { navId: "orders", title: "Order" };
    }
    case "batches": {
      // /admin/batches or /admin/batches/:batchId/(packing|drop|stickers)
      const job = segments.length > 3 ? segments[3] : "";
      if (job === "packing") {
        return { navId: "batches", title: "Packing" };
      }
      if (job === "drop") {
        return { navId: "batches", title: "Prepare drop" };
      }
      if (job === "stickers") {
        return { navId: "batches", title: "Stickers" };
      }
      if (segments.length === 2) {
        return { navId: "batches", title: "Batches" };
      }
      return { navId: "batches", title: "Batches" };
    }
    case "settings":
      return { navId: "settings", title: "Settings" };
    case "categories":
      return { navId: "categories", title: "Categories" };
    case "services":
      return { navId: "services", title: "Services" };
    case "users":
      return { navId: "users", title: "Users" };
    case "want-to-buy":
      return { navId: "want-to-buy", title: "Card requests" };
    default:
      return { navId: "inventory", title: "Inventory" };
  }
}
