import React, { forwardRef, useMemo } from "react";
import { motion } from "framer-motion";
import type { Variants } from "framer-motion";
import { Link } from "react-router-dom";
import { CheckDraw, EASE_OUT, useMotionPreference } from "../../../components/motion";
import { PackingPhoto } from "../../../tracking/PackingPhoto";
import { exitDelayFor } from "./opsExit";

/** Props for PackingBagCard. Prop-driven, no packing business logic inside. */
export type PackingBagCardProps = {
  /** Stable id. Used as the React key partner and for the exit cascade lookup. */
  itemId: string;
  /** Big monospace order code. */
  code: string;
  /** Supporting line, for example the customer name. */
  subtitle?: string;
  /** Small status chip text on the right, for example "Packed". */
  statusLabel?: string;
  /** Done look: filled box with a drawn check, slightly dimmed. */
  done?: boolean;
  /** Shows a real checkbox (24px visible, 44px hit area) and makes the whole row tappable. */
  selectable?: boolean;
  /** Checked state when `selectable`. */
  selected?: boolean;
  /** Called with `itemId` when the checkbox or row is toggled. */
  onToggleSelect?: (itemId: string) => void;
  /** When set (and not selectable) the code is a router link to this path. */
  href?: string;
  /** Extra content on the right of the row (buttons, badges). */
  trailing?: React.ReactNode;
  /** Packing proof URL. When the prop is passed, a thumbnail or empty hint is shown. */
  packingPhotoRef?: string | null;
  /** Order detail path for the empty photo hint. */
  orderDetailHref?: string;
  /**
   * Play the small fade-in on mount and the sibling glide. Default true. Pass
   * false for long static groups (for example the Packed list) so they stay still.
   */
  animateIn?: boolean;
  /** Extra classes for the `li`. */
  className?: string;
};

/** Duration of the leave animation in seconds (opacity + slight slide). */
const LEAVE_SECONDS = 0.14;

/**
 * One bag row. Renders a `motion.li`, so place it inside a `ul` that is
 * `relative` and (for the collapse) inside `AnimatePresence mode="popLayout"`
 * with `custom={buildCascadeDelays(ids)}`.
 *
 * - The box draws a check (the kit `CheckDraw`) when `done` or `selected`.
 * - Leaving: opacity and a 16px slide, delayed by the cascade map, so a bulk
 *   action resolves in a ~30ms cascade (the first 8 rows are stepped).
 * - Siblings glide into the gap with a transform-only layout animation.
 * - Reduced motion: no slide and no layout glide, opacity only.
 */
export const PackingBagCard = forwardRef<HTMLLIElement, PackingBagCardProps>(function PackingBagCard(
  {
    itemId,
    code,
    subtitle,
    statusLabel,
    done = false,
    selectable = false,
    selected = false,
    onToggleSelect,
    href,
    trailing,
    packingPhotoRef,
    orderDetailHref,
    animateIn = true,
    className = "",
  },
  ref
) {
  const { reduced } = useMotionPreference();
  const checked = done || selected;
  const inputId = ["bag-", itemId].join("");

  // Variants read the cascade delay from AnimatePresence `custom` when leaving.
  const variants: Variants = useMemo(
    () => ({
      enter: { opacity: 0, y: reduced ? 0 : 6 },
      show: { opacity: 1, y: 0, transition: { duration: 0.18, ease: EASE_OUT } },
      leave: (custom: unknown) => ({
        opacity: 0,
        x: reduced ? 0 : 16,
        transition: {
          duration: LEAVE_SECONDS,
          ease: EASE_OUT,
          delay: exitDelayFor(custom, itemId) / 1000,
        },
      }),
    }),
    [itemId, reduced]
  );

  // The visible 24px box. A real input sits on top of it for selectable rows.
  const box = (
    <span
      aria-hidden="true"
      className={[
        "flex h-6 w-6 items-center justify-center rounded-md border-2 transition-colors duration-100",
        checked ? "border-cy-brand bg-cy-brand" : "border-gray-300 bg-white",
        selectable ? "peer-focus-visible:ring-2 peer-focus-visible:ring-cy-brand peer-focus-visible:ring-offset-2" : "",
      ].join(" ")}
    >
      <CheckDraw size={16} strokeWidth={3} colorClassName="text-white" play={checked} />
    </span>
  );

  const showPackingProof = packingPhotoRef !== undefined;
  const packingPhotoUrl =
    packingPhotoRef !== undefined &&
    packingPhotoRef !== null &&
    packingPhotoRef.trim().length > 0
      ? packingPhotoRef
      : null;

  const textBlock = (
    <>
      {selectable ? (
        <span className="font-mono text-base font-semibold text-gray-900">{code}</span>
      ) : href !== undefined ? (
        <Link to={href} className="font-mono text-base font-semibold text-cy-brand hover:underline">
          {code}
        </Link>
      ) : (
        <span className="font-mono text-base font-semibold text-gray-900">{code}</span>
      )}
      {subtitle !== undefined && subtitle.length > 0 ? (
        <span className="block truncate text-sm text-gray-600">{subtitle}</span>
      ) : null}
    </>
  );

  return (
    <motion.li
      ref={ref}
      layout={reduced || !animateIn ? false : "position"}
      variants={variants}
      initial={animateIn ? "enter" : false}
      animate="show"
      exit="leave"
      className={[
        "rounded-xl border bg-white transition-opacity duration-150",
        done ? "border-cy-brand/20 bg-cy-brand/5 opacity-70" : "border-gray-200",
        className,
      ].join(" ")}
    >
      <div className="flex min-h-[56px] items-center gap-1 pr-3">
        {selectable ? (
          <>
            {/* 44px hit area around the 24px box */}
            <span className="relative flex h-11 w-11 shrink-0 items-center justify-center">
              <input
                type="checkbox"
                id={inputId}
                checked={selected}
                onChange={() => {
                  if (onToggleSelect !== undefined) {
                    onToggleSelect(itemId);
                  }
                }}
                className="peer absolute inset-0 h-full w-full cursor-pointer opacity-0"
              />
              {box}
            </span>
            <label htmlFor={inputId} className="min-w-0 flex-1 cursor-pointer py-2">
              {textBlock}
            </label>
          </>
        ) : (
          <>
            {done ? (
              <span className="flex h-11 w-11 shrink-0 items-center justify-center">{box}</span>
            ) : (
              <span className="w-3 shrink-0" aria-hidden="true" />
            )}
            <div className="min-w-0 flex-1 py-2">{textBlock}</div>
          </>
        )}
        {statusLabel !== undefined ? (
          <span className="ml-2 shrink-0 rounded-full bg-cy-brand/10 px-2 py-0.5 text-xs font-medium text-cy-deep">
            {statusLabel}
          </span>
        ) : null}
        {trailing !== undefined ? <div className="ml-2 shrink-0">{trailing}</div> : null}
      </div>
      {showPackingProof ? (
        <div className="border-t border-gray-100 px-3 pb-3 pt-2">
          {packingPhotoUrl !== null ? (
            <PackingPhoto
              src={packingPhotoUrl}
              alt={["Order photo for order ", code].join("")}
              className="max-h-40 rounded-lg"
            />
          ) : (
            <p className="text-sm text-gray-600">
              No order photo yet.
              {orderDetailHref !== undefined ? (
                <>
                  {" "}
                  <Link
                    to={orderDetailHref}
                    className="cy-press inline-flex min-h-touch items-center font-medium text-cy-brand hover:underline"
                  >
                    Open order
                  </Link>
                </>
              ) : null}
            </p>
          )}
        </div>
      ) : null}
    </motion.li>
  );
});

export default PackingBagCard;
