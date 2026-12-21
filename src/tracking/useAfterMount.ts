import { useEffect, useState } from "react";

/**
 * Returns false on the first render and true from the next one on.
 * Used so "something changed" animations (pops, crossfades) never play on the
 * first paint of the page, only when a later poll changes the data.
 *
 * @returns True once the component has mounted.
 */
export function useAfterMount(): boolean {
  const [mounted, setMounted] = useState<boolean>(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return mounted;
}

export default useAfterMount;
