import React, { useEffect } from "react";
import { motion } from "framer-motion";
import { Product } from "../contexts/ProductContext";
import { EASE_OUT, MOTION_DURATION_MS, useMotionPreference } from "./motion";
import AddToCartButton from "./shop/AddToCartButton";

interface ProductDetailModalProps {
  product: Product;
  onClose: () => void;
  /** Adds the product; resolves true when it was added (drives the button morph). */
  onAddToCart: (productId: string) => Promise<boolean>;
}

/** How long the "Added" check stays before the modal closes itself. */
const CLOSE_AFTER_ADDED_MS = 800;

/**
 * ProductDetailModal component
 * Displays detailed information about a product in a modal.
 * The Add to Cart button stays pinned to the bottom of the sheet so it is always
 * under the thumb, morphs to "Added", then the modal closes.
 */
const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  onClose,
  onAddToCart,
}) => {
  const { reduced } = useMotionPreference();

  // Escape closes the modal (keyboard users and hardware keyboards on tablets).
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <>
      {/* Backdrop */}
      <button
        type="button"
        className="fixed inset-0 bg-black/50 z-40 transition-opacity"
        onClick={onClose}
        aria-label="Close modal"
      />

      {/* Modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Product details"
          // Quiet 200ms enter; no exit because the parent unmounts the modal on close.
          initial={reduced ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: MOTION_DURATION_MS.micro / 1000, ease: EASE_OUT }}
          className="pointer-events-auto bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] supports-[height:100dvh]:max-h-[90dvh] overflow-y-auto"
        >
          {/* Close button */}
          <div className="sticky top-0 z-10 bg-white border-b border-gray-200 pl-4 pr-2 sm:pl-6 sm:pr-3 py-2 flex justify-between items-center">
            <h2 className="text-xl sm:text-2xl font-bold text-gray-900">Product Details</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close product details"
              className="cy-press flex min-h-touch min-w-touch items-center justify-center rounded-lg text-gray-400 hover:text-gray-600 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Content */}
          <div className="p-4 sm:p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
              {/* Image Section */}
              <div className="space-y-4">
                {/* Front Image (box is reserved by the aspect ratio, so nothing jumps) */}
                <div className="aspect-[5/7] rounded-lg overflow-hidden bg-gray-100">
                  {product.media_url_front ? (
                    <img
                      src={product.media_url_front}
                      alt={`${product.name || "Product"} - Front`}
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <svg className="w-24 h-24 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    </div>
                  )}
                </div>

                {/* Back Image (if available) */}
                {product.media_url_back && (
                  <div className="aspect-[5/7] rounded-lg overflow-hidden bg-gray-100">
                    <img
                      src={product.media_url_back}
                      alt={`${product.name || "Product"} - Back`}
                      className="w-full h-full object-contain"
                    />
                  </div>
                )}

                {/* Extra Image (if available) */}
                {product.media_url_extra && (
                  <div className="aspect-[5/7] rounded-lg overflow-hidden bg-gray-100">
                    <img
                      src={product.media_url_extra}
                      alt={`${product.name || "Product"} - Extra`}
                      className="w-full h-full object-contain"
                    />
                  </div>
                )}
              </div>

              {/* Details Section */}
              <div className="space-y-6">
                {/* Title and Condition */}
                <div>
                  <h3 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">
                    {product.name || "Unnamed Product"}
                  </h3>
                  {product.condition && (
                    <span className="inline-block px-3 py-1 bg-[#7D78A3] text-white text-sm font-medium rounded-full">
                      {product.condition}
                    </span>
                  )}
                </div>

                {/* Price */}
                <div className="border-t border-b border-gray-200 py-4">
                  <div className="flex items-baseline space-x-2">
                    <span className="text-3xl sm:text-4xl font-bold text-[#7D78A3]">
                      BND ${(product.price || 0).toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* Product Details Grid */}
                <div className="space-y-3">
                  <h4 className="text-lg font-semibold text-gray-900">Product Information</h4>

                  {product.created_at && (
                    <div className="flex justify-between py-2 border-b border-gray-100">
                      <span className="text-gray-600">Added</span>
                      <span className="font-medium text-gray-900">
                        {new Date(product.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Add to Cart: pinned to the bottom of the scrolling sheet so it stays in the thumb zone */}
          <div className="sticky bottom-0 z-10 border-t border-gray-200 bg-white p-4 sm:px-6">
            <AddToCartButton
              idleLabel="Add to Cart"
              busyLabel="Adding"
              successLabel="Added"
              onAdd={() => onAddToCart(product.id)}
              settleMs={CLOSE_AFTER_ADDED_MS}
              onSettled={onClose}
              className="w-full rounded-lg bg-cy-brand px-6 py-3 font-medium text-white transition-colors duration-200 hover:bg-cy-soft"
            />
          </div>
        </motion.div>
      </div>
    </>
  );
};

export default ProductDetailModal;
