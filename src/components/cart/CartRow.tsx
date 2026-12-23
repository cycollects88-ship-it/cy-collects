import React from "react";
import { motion } from "framer-motion";
import { CountTick, EASE_OUT, MOTION_DURATION_MS, useMotionPreference } from "../motion";
import { formatBnd } from "./cartTypes";
import type { CartViewItem } from "./cartTypes";

/** Props for CartRow. */
export type CartRowProps = {
  /** The cart line to show. */
  item: CartViewItem;
  /** Called with the new quantity when + or - is tapped (products only). */
  onQuantityChange: (item: CartViewItem, quantity: number) => void;
  /** Called when Remove is tapped. The page owns the undo window. */
  onRemove: (item: CartViewItem) => void;
};

/** Shared look for the 44px stepper buttons. */
const stepperButton =
  "cy-press flex min-h-touch min-w-touch items-center justify-center text-lg text-gray-700 transition-colors duration-200 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40";

/**
 * One cart line. Qty and Remove have 44px hit areas, quantity and line total
 * roll with CountTick, and the row collapses (~200ms) when it leaves so the
 * list closes up smoothly. Must be rendered as a direct child of
 * AnimatePresence for the exit and enter collapse to play.
 * Reduced motion: the row appears and disappears instantly.
 */
export function CartRow({ item, onQuantityChange, onRemove }: CartRowProps): React.ReactElement {
  const { reduced } = useMotionPreference();
  const collapse = { duration: reduced ? 0 : MOTION_DURATION_MS.micro / 1000, ease: EASE_OUT };

  return (
    <motion.div
      // Height collapse is acceptable here: short customer list, 200ms, no scroll anchoring issue.
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0 }}
      transition={collapse}
      className="overflow-hidden border-b border-gray-200 last:border-b-0"
    >
      <div className="p-4 sm:p-6">
        <div className="flex items-start gap-3 sm:gap-4">
          {/* Image */}
          <div className="h-24 w-16 flex-shrink-0 sm:h-28 sm:w-20">
            {item.image ? (
              <img
                src={item.image}
                alt={item.name}
                loading="lazy"
                className="h-full w-full rounded-lg object-contain"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center rounded-lg bg-gray-200">
                <svg className="h-10 w-10 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
            )}
          </div>

          {/* Details */}
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3
                  className={`mb-1 break-words text-base font-semibold sm:text-lg ${
                    item.unavailable ? "text-gray-500" : "text-gray-900"
                  }`}
                >
                  {item.name}
                </h3>
                {item.unavailable ? (
                  <p className="mb-1 text-sm text-gray-500">
                    {item.type === "product"
                      ? "This item is no longer available. Remove it to continue."
                      : "This grading item is no longer available. Remove it to continue."}
                  </p>
                ) : null}
                <span className="inline-block rounded-full bg-gray-100 px-2 py-1 text-xs font-medium text-gray-800">
                  {item.type === "product" ? "Product" : "Grading"}
                </span>
              </div>
              {/* Remove: 44px square hit area (negative margin keeps the icon visually aligned) */}
              <button
                type="button"
                onClick={() => onRemove(item)}
                aria-label={`Remove ${item.name} from cart`}
                className="cy-press -mr-2 -mt-2 flex min-h-touch min-w-touch flex-shrink-0 items-center justify-center rounded-lg text-red-600 transition-colors duration-200 hover:text-red-800"
              >
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <div className="flex items-center gap-3">
                <span className="text-gray-600">Qty:</span>
                {item.type === "product" && !item.unavailable ? (
                  <div className="flex items-center overflow-hidden rounded-lg border border-gray-300">
                    <button
                      type="button"
                      onClick={() => onQuantityChange(item, item.amount - 1)}
                      className={stepperButton}
                      disabled={item.amount <= 1}
                      aria-label={`Decrease quantity of ${item.name}`}
                    >
                      -
                    </button>
                    <span className="flex min-w-[2.5rem] justify-center border-x border-gray-300 px-2 py-2" aria-live="polite">
                      <CountTick value={item.amount} />
                    </span>
                    <button
                      type="button"
                      onClick={() => onQuantityChange(item, item.amount + 1)}
                      className={stepperButton}
                      aria-label={`Increase quantity of ${item.name}`}
                    >
                      +
                    </button>
                  </div>
                ) : (
                  <span className="px-4 py-1">{item.amount}</span>
                )}
              </div>
              <div className="text-right">
                {item.unavailable ? (
                  <p className="text-sm font-medium text-gray-500">Not included in total</p>
                ) : (
                  <>
                    <p className="text-xl font-bold text-[#7D78A3]">
                      <CountTick value={item.price * item.amount} format={formatBnd} />
                    </p>
                    <p className="text-sm text-gray-500">{formatBnd(item.price)} each</p>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export default CartRow;
