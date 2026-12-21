import { useEffect, useState } from "react";

/**
 * Reads the current match state of a CSS media query.
 * Safe when `window` or `matchMedia` is missing (tests, very old browsers): returns false.
 *
 * @param query - A media query string such as "(min-width: 768px)".
 * @returns Whether the query currently matches.
 */
function readMediaQuery(query: string): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia(query).matches;
}

/**
 * Subscribes to a CSS media query and returns whether it matches right now.
 * Used by the admin shell to decide phone-only chrome (sticky action bars,
 * the inert drawer) without relying on CSS alone.
 *
 * @param query - A media query string such as "(min-width: 1024px)".
 * @returns True while the query matches; updates when the viewport changes.
 */
export function useMediaQuery(query: string): boolean {
  // Lazy initial read so the very first paint is already correct (no flash).
  const [matches, setMatches] = useState<boolean>(() => readMediaQuery(query));

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return undefined;
    }
    const mediaList = window.matchMedia(query);
    /** Copies the latest match state into React state. */
    const handleChange = (): void => {
      setMatches(mediaList.matches);
    };
    // Sync once in case the query string changed between renders.
    handleChange();
    mediaList.addEventListener("change", handleChange);
    return () => {
      mediaList.removeEventListener("change", handleChange);
    };
  }, [query]);

  return matches;
}

/**
 * Tracks navigator.onLine with the browser online/offline events.
 * Treats a missing `navigator` as online so nothing misleading is shown.
 *
 * @returns True while the browser believes it has a network connection.
 */
export function useOnlineStatus(): boolean {
  const [online, setOnline] = useState<boolean>(() =>
    typeof navigator === "undefined" ? true : navigator.onLine
  );

  useEffect(() => {
    /** Marks the app online. */
    const handleOnline = (): void => {
      setOnline(true);
    };
    /** Marks the app offline. */
    const handleOffline = (): void => {
      setOnline(false);
    };
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  return online;
}
