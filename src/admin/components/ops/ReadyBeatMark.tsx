import React, { useEffect, useState } from "react";
import { CheckDraw, FoilSheen } from "../../../components/motion";

/**
 * SWAPPABLE SLOT CONTRACT (for the future logo or mascot track)
 * -------------------------------------------------------------
 * `ReadyBeatMark` is the one place a brand mark appears in the Mark ready beat.
 * Today it renders a plain CY-purple badge with a drawn check and a single
 * FoilSheen pass. It is NOT a logo and uses no image assets.
 *
 * To drop in a logo or mascot later, replace only the body of this component and keep:
 * - Props: `{ size?: number }` (square, in px). Do not add required props.
 * - It must fit inside a `size` x `size` box and be decorative (`aria-hidden`).
 *   The beat's text and `role="status"` live in `ReadyBeat`, not here.
 * - It plays its own entrance once on mount and never loops. ReadyBeat owns the
 *   pop-in, the hold and the exit, and unmounts this after about 700ms.
 * - Reduced motion: render a still version (use `useMotionPreference`).
 * - No network fetches. Bundle any asset locally so the beat never waits.
 */
export type ReadyBeatMarkProps = {
  /** Square size in px. Default 72. */
  size?: number;
};

/** Delay before the foil sheen passes, so it starts after the badge pops in. */
const SHEEN_DELAY_MS = 120;

/**
 * Placeholder brand badge for the Mark ready beat: CY-purple circle, drawn
 * check, one FoilSheen sweep. See the slot contract above before replacing.
 */
export function ReadyBeatMark({ size = 72 }: ReadyBeatMarkProps): React.ReactElement {
  // FoilSheen never plays on mount, so flip the trigger shortly after mount.
  const [sheen, setSheen] = useState<boolean>(false);

  useEffect(() => {
    const timer = setTimeout(() => setSheen(true), SHEEN_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <FoilSheen trigger={sheen} className="rounded-full">
      <span
        aria-hidden="true"
        className="flex items-center justify-center rounded-full bg-cy-brand shadow-lg"
        style={{ width: size, height: size }}
      >
        <CheckDraw size={Math.round(size * 0.5)} strokeWidth={3} colorClassName="text-white" play />
      </span>
    </FoilSheen>
  );
}

export default ReadyBeatMark;
