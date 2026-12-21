import React, {
  createContext,
  useContext,
  useLayoutEffect,
  useMemo,
  useState,
} from "react";

/** Where the phone top bar back control navigates. */
export interface AdminChromeBack {
  backTo: string;
  /** Short parent label, for example "Orders" or "Packing". */
  backLabel: string;
}

interface AdminChromeContextValue {
  back: AdminChromeBack | null;
  setBack: (back: AdminChromeBack | null) => void;
}

const AdminChromeContext = createContext<AdminChromeContextValue | null>(null);

/**
 * Holds phone top-bar back registration for the current admin route.
 * Wrap admin shell content so nested pages can set back via useAdminChromeBack.
 */
export const AdminChromeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [back, setBack] = useState<AdminChromeBack | null>(null);
  const value = useMemo(
    () => ({ back, setBack }),
    [back]
  );
  return (
    <AdminChromeContext.Provider value={value}>
      {children}
    </AdminChromeContext.Provider>
  );
};

/**
 * Read the current phone back target for the admin top bar (layout only).
 */
export function useAdminChrome(): AdminChromeContextValue {
  const ctx = useContext(AdminChromeContext);
  if (ctx === null) {
    throw new Error("useAdminChrome must be used within AdminChromeProvider");
  }
  return ctx;
}

/**
 * Register `{ backTo, backLabel }` for the phone top bar on nested routes.
 * Pass `null` to clear. Clears automatically on unmount.
 *
 * @param back - Parent route and label, or null on top-level list pages.
 */
export function useAdminChromeBack(back: AdminChromeBack | null): void {
  const { setBack } = useAdminChrome();
  const backTo = back?.backTo ?? null;
  const backLabel = back?.backLabel ?? null;
  useLayoutEffect(() => {
    if (backTo !== null && backLabel !== null) {
      setBack({ backTo, backLabel });
    } else {
      setBack(null);
    }
    return () => setBack(null);
  }, [backTo, backLabel, setBack]);
}

/** Shared desktop-only in-content back link (phones use the top bar). */
export const ADMIN_DESKTOP_BACK_LINK_CLASS =
  "hidden lg:inline-flex min-h-touch items-center text-sm text-[#7D78A3] hover:underline";