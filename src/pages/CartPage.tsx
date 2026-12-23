import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { useCartContext } from "../contexts/CartContext";
import { useProductContext } from "../contexts/ProductContext";
import { useServiceContext } from "../contexts/ServiceContext";
import { CountTick, StickyActionBar, UndoRibbon, useUndoWindow } from "../components/motion";
import CartRow from "../components/cart/CartRow";
import CartSkeleton from "../components/cart/CartSkeleton";
import EmptyCartArt from "../components/cart/EmptyCartArt";
import WhatsAppOrderButton from "../components/cart/WhatsAppOrderButton";
import { formatBnd } from "../components/cart/cartTypes";
import type { CartViewItem } from "../components/cart/cartTypes";
import { useMediaQuery } from "../components/cart/useMediaQuery";
import { buildWhatsAppOrderMessage } from "../components/cart/whatsAppOrderMessage";

/** WhatsApp business number (+673 8997282 formatted for WhatsApp). */
const WHATSAPP_NUMBER = "6738997282";

/** How long the "Opening WhatsApp" beat shows before the handoff. */
const WHATSAPP_BEAT_MS = 300;

/** Height in px of the StickyActionBar, used to lift the undo ribbon above it. */
const STICKY_BAR_OFFSET_PX = 72;

/** Longest item name shown inside the undo ribbon message. */
const UNDO_NAME_MAX_CHARS = 28;

/**
 * Shortens a name so the undo ribbon stays on one or two lines.
 *
 * @param name - Item name.
 * @returns The name, cut with three dots when it is long.
 */
function shortName(name: string): string {
  return name.length > UNDO_NAME_MAX_CHARS ? `${name.slice(0, UNDO_NAME_MAX_CHARS - 3)}...` : name;
}

/**
 * Cart Page Component
 * Displays cart items (both products and services) with WhatsApp ordering functionality.
 * Removing a line is forgiving: the row collapses and an Undo ribbon appears; the
 * real removal only runs after the undo window (or when the page is left).
 */
const CartPage: React.FC = () => {
  const { cart, loading: cartLoading, removeFromCart, removeServiceFromCart, updateCartItem } = useCartContext();
  const { products, loading: productsLoading } = useProductContext();
  const { services, loading: servicesLoading } = useServiceContext();

  // Cart row ids that are hidden from view while their removal is still undoable.
  const [hiddenIds, setHiddenIds] = useState<ReadonlySet<string>>(new Set<string>());
  // Calm inline notice (failed quantity change or failed removal).
  const [notice, setNotice] = useState<string | null>(null);
  // True during the short "Opening WhatsApp" beat.
  const [waOpening, setWaOpening] = useState<boolean>(false);
  const waTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Cart row ids with a quantity write in flight (ignore extra taps until it lands).
  const updatingRef = useRef<Set<string>>(new Set<string>());

  // Below lg the summary sits under the list, so the WhatsApp CTA goes into a sticky bar.
  const isCompact = useMediaQuery("(max-width: 1023px)");

  const undo = useUndoWindow({
    onCommitError: () => {
      setNotice("Couldn't remove that item, so it's back in your cart.");
    },
  });

  // Never leave the handoff timer running after the page is gone.
  useEffect(() => {
    return () => {
      if (waTimerRef.current !== null) {
        clearTimeout(waTimerRef.current);
      }
    };
  }, []);

  /**
   * Cart lines joined with product or service details - memoized to prevent infinite loops
   */
  const cartItems = useMemo((): CartViewItem[] => {
    const result: CartViewItem[] = [];
    for (const row of cart) {
      if (row.product_id) {
        const product = products.find((p) => p.id === row.product_id);
        const unavailable = !product;
        result.push({
          id: row.id,
          type: "product",
          productId: row.product_id,
          serviceId: null,
          name: unavailable ? "Product" : product.name || "Product",
          price: unavailable ? 0 : product.price || 0,
          amount: row.amount || 1,
          image: unavailable ? undefined : product.media_url_front || undefined,
          unavailable,
        });
      } else if (row.service_id) {
        const service = services.find(s => s.id === row.service_id);
        const unavailable = !service;
        result.push({
          id: row.id,
          type: "service",
          productId: null,
          serviceId: row.service_id,
          name: unavailable ? "Grading" : service.name || "Grading",
          price: unavailable ? 0 : service.price || 0,
          amount: row.amount || 1,
          image: unavailable ? undefined : service.media_url || undefined,
          unavailable,
        });
      }
    }
    return result;
  }, [cart, products, services]);

  // What the shopper currently sees (lines pending removal are already gone from view).
  const visibleItems = useMemo(
    () => cartItems.filter((item) => !hiddenIds.has(item.id)),
    [cartItems, hiddenIds]
  );

  const orderableItems = useMemo(
    () => visibleItems.filter((item) => !item.unavailable),
    [visibleItems]
  );

  const subtotal = useMemo(() => {
    return orderableItems.reduce((total, item) => total + item.price * item.amount, 0);
  }, [orderableItems]);

  const tax = subtotal * 0; // No tax for now
  const total = subtotal + tax;

  // Show combined loading state
  const isLoading = cartLoading || productsLoading || servicesLoading;

  /** Adds or removes one id from the hidden set. */
  const setHidden = (id: string, hidden: boolean): void => {
    setHiddenIds((previous) => {
      const next = new Set<string>(previous);
      if (hidden) {
        next.add(id);
      } else {
        next.delete(id);
      }
      return next;
    });
  };

  /**
   * Handle quantity update (products only; services have a fixed quantity).
   */
  const handleQuantityChange = async (item: CartViewItem, newQuantity: number): Promise<void> => {
    if (newQuantity < 1 || item.type !== "product" || !item.productId) return;
    if (updatingRef.current.has(item.id)) return;

    updatingRef.current.add(item.id);
    setNotice(null);
    try {
      const result = await updateCartItem(item.productId, newQuantity);
      if (result.error) {
        setNotice("Couldn't update the quantity. Please try again.");
      }
    } finally {
      updatingRef.current.delete(item.id);
    }
  };

  /**
   * Handle item removal with a deferred commit.
   * The row leaves the view now; the real CartContext removal runs after the
   * undo window, immediately when another action starts, or when the page is left.
   * Undo (or a failed commit) puts the row back.
   */
  const handleRemoveItem = (item: CartViewItem): void => {
    setNotice(null);
    setHidden(item.id, true);

    undo.begin(
      `Removed ${shortName(item.name)}`,
      async () => {
        const result = item.productId
          ? await removeFromCart(item.productId)
          : item.serviceId
            ? await removeServiceFromCart(item.serviceId)
            : { error: null };
        if (result.error) {
          // useUndoWindow reverts the row and reports through onCommitError.
          throw new Error("Cart removal failed");
        }
        // The context dropped the line, so the hidden marker is no longer needed.
        setHidden(item.id, false);
      },
      () => setHidden(item.id, false)
    );
  };

  /**
   * Handle WhatsApp order button click.
   * Shows "Opening WhatsApp" for ~300ms, then opens the same message as before.
   */
  const handleWhatsAppOrder = (): void => {
    if (waOpening) return;

    // Build the message now so it matches exactly what is on screen at tap time.
    const message = encodeURIComponent(buildWhatsAppOrderMessage(orderableItems, total));
    const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${message}`;

    setWaOpening(true);
    waTimerRef.current = setTimeout(() => {
      waTimerRef.current = null;
      const opened = window.open(whatsappUrl, "_blank");
      // A blocked popup returns null; fall back to a normal navigation.
      if (opened === null) {
        window.location.href = whatsappUrl;
      }
      setWaOpening(false);
    }, WHATSAPP_BEAT_MS);
  };

  if (isLoading) {
    return <CartSkeleton />;
  }

  const isEmpty = visibleItems.length === 0;
  const showStickyBar = isCompact && !isEmpty;

  /** Fade between the empty and filled views (no layout jump). */
  const viewTransition = { duration: 0.15, ease: "easeOut" } as const;

  return (
    <>
      <AnimatePresence mode="wait" initial={false}>
        {isEmpty ? (
          <motion.div
            key="empty"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={viewTransition}
            className="min-h-screen bg-gray-50 py-16"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="text-center py-12 sm:py-16">
                {/* Settles once, then stays still */}
                <EmptyCartArt />
                <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-3">Nothing yet - go find a card</h2>
                <p className="text-gray-600 mb-8">Your cart is empty. Pick something you like and it will show up here.</p>
                <Link
                  to="/"
                  className="cy-press inline-flex min-h-touch items-center justify-center bg-[#7D78A3] hover:bg-[#A29CBB] text-white px-8 py-3 rounded-lg font-semibold transition-colors duration-200"
                >
                  Browse this month's finds
                </Link>
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="list"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={viewTransition}
            className="min-h-screen bg-gray-50 py-8"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              {/* Header */}
              <div className="mb-8">
                <h1 className="text-3xl font-bold text-gray-900">Shopping Cart</h1>
                <p className="text-gray-600 mt-2">
                  {visibleItems.length} {visibleItems.length === 1 ? "item" : "items"} in your cart
                </p>
              </div>

              {/* Calm inline notice (no alarm colors) */}
              {notice ? (
                <div
                  role="alert"
                  className="mb-6 flex items-center justify-between gap-3 rounded-lg border border-[#7D78A3]/30 bg-[#F7F6FB] pl-4 text-sm text-[#2C2A3A]"
                >
                  <p className="py-3">{notice}</p>
                  <button
                    type="button"
                    onClick={() => setNotice(null)}
                    className="cy-press min-h-touch min-w-touch px-4 font-medium text-[#5f5a86]"
                  >
                    Dismiss
                  </button>
                </div>
              ) : null}

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Cart Items */}
                <div className="lg:col-span-2">
                  <div className="bg-white rounded-lg shadow-sm">
                    <AnimatePresence initial={false}>
                      {visibleItems.map((item) => (
                        <CartRow
                          key={item.id}
                          item={item}
                          onQuantityChange={(row, quantity) => {
                            void handleQuantityChange(row, quantity);
                          }}
                          onRemove={handleRemoveItem}
                        />
                      ))}
                    </AnimatePresence>
                  </div>
                </div>

                {/* Order Summary */}
                <div className="lg:col-span-1">
                  <div className="bg-white rounded-lg shadow-sm p-6 lg:sticky lg:top-4">
                    <h2 className="text-xl font-bold text-gray-900 mb-6">Order Summary</h2>

                    <div className="space-y-4 mb-6">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Subtotal</span>
                        <span className="font-semibold">
                          <CountTick value={subtotal} format={formatBnd} />
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Tax</span>
                        <span className="font-semibold">{formatBnd(tax)}</span>
                      </div>
                      <div className="border-t border-gray-200 pt-4">
                        <div className="flex justify-between">
                          <span className="text-lg font-bold text-gray-900">Total</span>
                          <span className="text-2xl font-bold text-[#7D78A3]">
                            <CountTick value={total} format={formatBnd} />
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* On wide screens the CTA lives here; on phones it is in the sticky bar */}
                    {isCompact ? null : (
                      <WhatsAppOrderButton opening={waOpening} onClick={handleWhatsAppOrder} className="w-full mb-3" />
                    )}

                    <Link
                      to="/"
                      className="cy-press flex min-h-touch w-full items-center justify-center text-center text-[#7D78A3] hover:text-[#A29CBB] font-medium py-2 transition-colors duration-200"
                    >
                      Continue Shopping
                    </Link>

                    <div className="mt-6 pt-6 border-t border-gray-200">
                      <p className="text-sm text-gray-600 text-center">
                        Opens WhatsApp with your list
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Sticky WhatsApp CTA with the running total, only on phones and tablets */}
      {showStickyBar ? (
        <StickyActionBar>
          <div className="flex min-w-0 flex-col justify-center">
            <span className="text-xs text-gray-500">Total</span>
            <span className="text-lg font-bold text-[#7D78A3]">
              <CountTick value={total} format={formatBnd} />
            </span>
          </div>
          <WhatsAppOrderButton opening={waOpening} onClick={handleWhatsAppOrder} className="flex-1" />
        </StickyActionBar>
      ) : null}

      {/* Undo ribbon: the removal is only written after this window closes */}
      <UndoRibbon {...undo.ribbonProps} offsetBottomPx={showStickyBar ? STICKY_BAR_OFFSET_PX : 0} />
    </>
  );
};

export default CartPage;
