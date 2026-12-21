import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, useAnimationControls } from "framer-motion";
import { useAuthContext } from "../contexts/AuthContext";
import { useCartContext } from "../contexts/CartContext";
import { useUserDetailsContext } from "../contexts/UserDetailsContext";
import AccountMenu from "./AccountMenu";
import { BrandLogo } from "./BrandLogo";
import { consumeSignedInArrival } from "./auth/authArrival";
import { CountTick, EASE_OUT, useMotionPreference } from "./motion";

/** Props for CartBadge. */
type CartBadgeProps = {
  /** Number of items in the cart. */
  count: number;
};

/**
 * Cart count badge. The one living element in the chrome: when the count changes
 * (after first render) it ticks scale 1 > 1.2 > 1 in about 250ms and the number
 * rolls. Hidden at zero. Reduced motion: the number swaps with no scale.
 */
const CartBadge: React.FC<CartBadgeProps> = ({ count }) => {
  const { reduced } = useMotionPreference();
  const controls = useAnimationControls();
  const previousCount = useRef<number>(count);

  useEffect(() => {
    if (previousCount.current === count) {
      return;
    }
    previousCount.current = count;
    // Only animate while the badge is mounted (count above zero) and motion is allowed.
    if (count > 0 && !reduced) {
      void controls.start({
        scale: [1, 1.2, 1],
        transition: { duration: 0.25, ease: EASE_OUT },
      });
    }
  }, [count, reduced, controls]);

  if (count <= 0) {
    return null;
  }

  return (
    <motion.span
      initial={{ scale: 1 }}
      animate={controls}
      aria-hidden="true"
      className="absolute right-0 top-1 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-red-500 px-1 text-xs text-white"
    >
      <CountTick value={count} format={(value) => (value > 99 ? "99+" : String(value))} />
    </motion.span>
  );
};

/**
 * Header component with logo, search bar, and user actions.
 *
 * Phone first (below md): row one is logo, Login and Register (or the account
 * avatar), and the cart; row two is a full-width 16px search field. From md up it is
 * the original single row. "Request a Card" shows in the header from md up and in the
 * browse menu (Navigation) on phones.
 */
const Header: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [popAvatar, setPopAvatar] = useState<boolean>(false);
  const { user, signOut } = useAuthContext();
  const { userDetails } = useUserDetailsContext();
  const { getCartItemCount } = useCartContext();
  const navigate = useNavigate();
  const cartCount = getCartItemCount();
  const isAdmin = userDetails?.role === "admin";

  // Login ends with a full reload, so a short-lived flag tells us to pop the avatar once.
  useEffect(() => {
    if (user !== null && consumeSignedInArrival()) {
      setPopAvatar(true);
    }
  }, [user]);

  /**
   * Handle search submission
   * Navigate to home page with search query parameter
   */
  const handleSearch = (e: React.FormEvent): void => {
    e.preventDefault();
    if (searchQuery.trim()) {
      // Navigate to home with search query
      navigate(`/?search=${encodeURIComponent(searchQuery)}`);
    }
  };

  /**
   * Handle sign out
   */
  const handleSignOut = async (): Promise<void> => {
    try {
      await signOut();
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };

  return (
    <header className="bg-[#7D78A3] shadow-lg">
      <div className="mx-auto max-w-7xl px-2 sm:px-6 lg:px-8">
        {/* Phone: wraps to two rows (search drops below). md+: one row, original layout. */}
        <div className="flex flex-wrap items-center gap-y-1 py-2 md:h-16 md:flex-nowrap md:justify-between md:py-0">
          {/* Logo Section */}
          <Link
            to="/"
            aria-label="CY Collects home"
            className="order-1 flex min-h-touch min-w-0 shrink-0 items-center pl-1 md:pl-0"
          >
            <BrandLogo size="sm" className="sm:h-9 sm:px-2.5 sm:rounded-lg" />
          </Link>

          {/* User Actions */}
          <div className="order-2 ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2 md:order-3">
            {/* Auth Section */}
            {user ? (
              <AccountMenu
                email={user.email}
                isAdmin={isAdmin}
                popAvatar={popAvatar}
                onSignOut={handleSignOut}
              />
            ) : (
              // Guest: Login and Register stay visible at every width (44px hit areas)
              <div className="flex items-center">
                <Link
                  to="/login"
                  className="cy-press inline-flex min-h-touch items-center whitespace-nowrap px-2 text-sm font-medium text-white hover:text-white/80"
                >
                  Login
                </Link>
                <span aria-hidden="true" className="text-white/60 max-[359px]:hidden">
                  |
                </span>
                <Link
                  to="/register"
                  className="cy-press inline-flex min-h-touch items-center whitespace-nowrap px-2 text-sm font-medium text-white hover:text-white/80"
                >
                  Register
                </Link>
              </div>
            )}

            {/* Request a Card Button (phones use the browse menu in Navigation) */}
            <Link
              to="/want-to-buy"
              className="cy-press hidden items-center space-x-2 rounded-lg bg-white/10 px-3 py-2 text-white transition-colors duration-200 hover:bg-white/20 hover:text-white/80 md:flex"
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
              </svg>
              <span className="text-sm font-medium">Request a Card</span>
            </Link>

            {/* Cart */}
            <Link
              to="/cart"
              aria-label={cartCount > 0 ? `Cart, ${cartCount} items` : "Cart"}
              className={`cy-press relative ml-0.5 flex min-h-touch min-w-touch shrink-0 items-center justify-center space-x-2 text-white transition-colors duration-200 hover:text-white/80 md:ml-0${
                cartCount > 0 ? " max-md:min-w-[3rem]" : ""
              }`}
            >
              <svg
                className="h-6 w-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 3h2l.4 2M7 13h10l4-8H5.4m0 0L7 13m0 0l-2.5 5M7 13l2.5 5m6-5v6a2 2 0 01-2 2H9a2 2 0 01-2-2v-6m8 0V9a2 2 0 00-2-2H9a2 2 0 00-2 2v4.01"
                />
              </svg>
              <CartBadge count={cartCount} />
              <span className="hidden sm:block">Cart</span>
            </Link>
          </div>

          {/* Search Bar: full-width second row on phones, centered flex item from md up */}
          <form
            onSubmit={handleSearch}
            role="search"
            className="relative order-3 w-full px-1 pb-1 md:order-2 md:mx-8 md:w-auto md:max-w-lg md:flex-1 md:p-0"
          >
            <label htmlFor="header-search" className="sr-only">
              Search cards, sets, or products
            </label>
            <input
              id="header-search"
              type="search"
              placeholder="Search cards, sets, or products"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="min-h-touch w-full rounded-lg border-0 bg-white py-2 pl-10 pr-4 text-base text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-white/50 md:text-sm"
            />
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 pb-1 md:pb-0 md:pl-3">
              <svg
                className="h-5 w-5 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            </div>
          </form>
        </div>
      </div>
    </header>
  );
};

export default Header;
