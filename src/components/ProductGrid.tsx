import React, { useState, useEffect } from "react";
import { useProductContext, Product } from "../contexts/ProductContext";
import { useCategoryContext } from "../contexts/CategoryContext";
import { useCartContext } from "../contexts/CartContext";
import { useAuthContext } from "../contexts/AuthContext";
import { FoilSheen, Skeleton } from "./motion";
import Toast from "./Toast";
import ProductDetailModal from "./ProductDetailModal";
import AddToCartButton from "./shop/AddToCartButton";
import { CardEntrance, ENTRANCE_CARD_CAP, useFirstReveal } from "./shop/CardEntrance";
import { ProductGridSkeleton } from "./shop/ShopSkeletons";

interface ProductGridProps {
  initialCategory?: string;
  searchQuery?: string;
}

/** Shape of the backup-channel toast message. */
type ToastState = { message: string; type: "success" | "error" };

/** Tracks which card should play its single foil sheen when its detail opens. */
type SheenState = { id: string; count: number };

/**
 * ProductGrid component displaying inventory items
 * Features card-shaped loading skeletons, a one-time staggered entrance,
 * a press response on cards and an add to cart button that morphs in place.
 */
const ProductGrid: React.FC<ProductGridProps> = ({ initialCategory, searchQuery }) => {
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory || "all");
  const [sortOption, setSortOption] = useState<string>("newest");
  const { products, loading: productsLoading, searchProducts } = useProductContext();
  const { categories, loading: categoriesLoading } = useCategoryContext();
  const { addToCart } = useCartContext();
  const { user } = useAuthContext();
  const [showToast, setShowToast] = useState<ToastState | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [sheen, setSheen] = useState<SheenState>({ id: "", count: 0 });
  // True only while the first batch of cards is revealed (never replays on filter or scroll).
  const isFirstReveal = useFirstReveal(!productsLoading);

  // Update selected category when initialCategory prop changes (ignore hidden categories)
  useEffect(() => {
    if (!initialCategory) {
      return;
    }
    const isVisible = categories.some((category) => category.id === initialCategory);
    setSelectedCategory(isVisible ? initialCategory : "all");
  }, [initialCategory, categories]);

  /**
   * Handle adding product to cart.
   * Success is shown inside the button (ButtonMorph); only failures use the Toast.
   *
   * @param productId - The product to add.
   * @returns True when the product was added.
   */
  const handleAddToCart = async (productId: string): Promise<boolean> => {
    const result = await addToCart(productId, 1);

    if (result.error) {
      // A missing session is the common cause; say so plainly, otherwise stay generic.
      setShowToast({
        message: user
          ? "Couldn't add that to your cart. Please try again."
          : "Please log in to add items to your cart.",
        type: "error",
      });
      return false;
    }

    return true;
  };

  /**
   * Handle product card click to show details.
   * Also fires one foil sheen pass on the tapped card.
   */
  const handleProductClick = (product: Product) => {
    setSheen((previous) => ({ id: product.id, count: previous.count + 1 }));
    setSelectedProduct(product);
  };

  /**
   * Handle closing the product detail modal
   */
  const handleCloseModal = () => {
    setSelectedProduct(null);
  };

  // Filter products by search query and category
  let filteredProducts = searchQuery ? searchProducts(searchQuery) : products;

  // Apply category filter if not "all"
  if (selectedCategory !== "all") {
    filteredProducts = filteredProducts.filter(product => product.category_id === selectedCategory);
  }

  /**
   * Sort products based on selected sort option
   */
  const sortedProducts = [...filteredProducts].sort((a, b) => {
    switch (sortOption) {
      case "name-asc":
        return (a.name || "").localeCompare(b.name || "");
      case "name-desc":
        return (b.name || "").localeCompare(a.name || "");
      case "price-asc":
        return (a.price || 0) - (b.price || 0);
      case "price-desc":
        return (b.price || 0) - (a.price || 0);
      case "oldest":
        return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      case "newest":
      default:
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    }
  });

  /** Shared class for category chips (44px tall touch target with a press response). */
  const chipBase = "cy-press min-h-touch px-4 py-2 rounded-full text-sm font-medium transition-colors duration-200";

  return (
    <section className="py-10 sm:py-16 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8 sm:mb-12">
          <div>
            <h2 className="text-3xl font-bold text-gray-900 mb-2">Newly Arrived!</h2>
            <p className="text-gray-600">Discover the latest additions to our collection</p>
          </div>
          <div className="flex items-center gap-4 mt-4 sm:mt-0">
            <div className="text-sm text-gray-500" aria-live="polite">
              {productsLoading ? (
                <Skeleton className="h-4 w-28" />
              ) : (
                <>
                  Showing {sortedProducts.length} {sortedProducts.length === 1 ? "product" : "products"}
                </>
              )}
            </div>
            <select
              value={sortOption}
              onChange={(e) => setSortOption(e.target.value)}
              aria-label="Sort products"
              className="min-h-touch px-4 py-2 border border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-[#7D78A3] focus:border-transparent text-base sm:text-sm"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="name-asc">A-Z</option>
              <option value="name-desc">Z-A</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* Category Filter */}
        {!categoriesLoading && categories.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-8">
            <button
              onClick={() => setSelectedCategory("all")}
              className={`${chipBase} ${
                selectedCategory === "all"
                  ? "bg-[#7D78A3] text-white"
                  : "bg-white text-gray-700 hover:bg-[#A29CBB]/10 border border-gray-200"
              }`}
            >
              All Products
            </button>
            {categories.filter(cat => cat.active).map((category) => (
              <button
                key={category.id}
                onClick={() => setSelectedCategory(category.id)}
                className={`${chipBase} ${
                  selectedCategory === category.id
                    ? "bg-[#7D78A3] text-white"
                    : "bg-white text-gray-700 hover:bg-[#A29CBB]/10 border border-gray-200"
                }`}
              >
                {category.name}
              </button>
            ))}
          </div>
        )}

        {/* Product Grid: card-shaped skeletons instead of a lone spinner */}
        {productsLoading && <ProductGridSkeleton label="Loading products" />}

        {!productsLoading && filteredProducts.length === 0 && (
          <div className="text-center py-16">
            <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
            </svg>
            <p className="text-gray-500 text-lg">No products found</p>
          </div>
        )}

        {!productsLoading && sortedProducts.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {sortedProducts.map((product, index) => (
              <CardEntrance
                key={product.id}
                enabled={isFirstReveal && index < ENTRANCE_CARD_CAP}
                index={index}
                className="bg-white rounded-xl shadow-md hover:shadow-lg transition-shadow duration-300 overflow-hidden group"
              >
                {/* Product Image - Clickable; one foil sheen pass when its detail opens */}
                <FoilSheen trigger={sheen.id === product.id ? sheen.count : null}>
                  <button
                    type="button"
                    className="cy-press relative aspect-[5/7] overflow-hidden w-full"
                    onClick={() => handleProductClick(product)}
                    aria-label={`View details for ${product.name || "product"}`}
                  >
                    {product.media_url_front ? (
                      <img
                        src={product.media_url_front}
                        alt={product.name || "Product"}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full bg-gray-200 flex items-center justify-center">
                        <svg className="w-16 h-16 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                      </div>
                    )}
                    {product.condition && (
                      <div className="absolute top-3 left-3">
                        <span className="px-2 py-1 bg-[#7D78A3] text-white text-xs font-medium rounded-full">
                          {product.condition}
                        </span>
                      </div>
                    )}
                    {/* View Details Overlay (hover devices only) */}
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-300 flex items-center justify-center pointer-events-none">
                      <span className="text-white font-medium opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                        View Details
                      </span>
                    </div>
                  </button>
                </FoilSheen>

                {/* Product Info */}
                <div className="p-4">
                  <button
                    type="button"
                    className="w-full text-left font-semibold text-gray-900 mb-2 line-clamp-2 min-h-[3rem] hover:text-[#7D78A3] transition-colors"
                    onClick={() => handleProductClick(product)}
                  >
                    {product.name || "Unnamed Product"}
                  </button>

                  <div className="flex items-center justify-between mb-4">
                    <span className="text-2xl font-bold text-[#7D78A3]">
                      BND ${(product.price || 0).toLocaleString()}
                    </span>
                  </div>

                  <AddToCartButton
                    idleLabel="Add to Cart"
                    busyLabel="Adding"
                    successLabel="Added"
                    onAdd={() => handleAddToCart(product.id)}
                    className="w-full rounded-lg bg-cy-brand px-4 font-medium text-white transition-colors duration-200 hover:bg-cy-soft"
                  />
                </div>
              </CardEntrance>
            ))}
          </div>
        )}
      </div>

      {/* Toast Notification (backup channel; used for failures) */}
      {showToast && (
        <Toast
          message={showToast.message}
          type={showToast.type}
          onClose={() => setShowToast(null)}
        />
      )}

      {/* Product Detail Modal */}
      {selectedProduct && (
        <ProductDetailModal
          product={selectedProduct}
          onClose={handleCloseModal}
          onAddToCart={handleAddToCart}
        />
      )}
    </section>
  );
};

export default ProductGrid;
