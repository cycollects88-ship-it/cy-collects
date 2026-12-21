import React, { useCallback, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useCategoryContext } from "../contexts/CategoryContext";
import MobileMenuSheet from "./MobileMenuSheet";
import type { MobileMenuItem } from "./MobileMenuSheet";

/**
 * Navigation component with comprehensive category menu.
 * From md up it is the horizontal link bar. Below md, "Browse Categories" opens a
 * real sheet (Home, Services, categories, Request a Card) that closes on navigate.
 */
const Navigation: React.FC = () => {
  const { categories, loading: categoriesLoading } = useCategoryContext();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState<boolean>(false);

  /** Stable close handler for the sheet. */
  const closeMenu = useCallback((): void => {
    setMenuOpen(false);
  }, []);

  // Safety net: any route change closes the sheet.
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.search]);

  // Build navigation items dynamically from categories
  const activeCategories = categories.filter(cat => cat.active);

  const navigationItems = [
    {
      label: "Home",
      href: "/",
      categoryId: null,
    },
    {
      label: "Services",
      href: "/services",
      categoryId: null,
    },
    // Add active categories
    ...activeCategories.map(category => ({
      label: category.name || "Category",
      href: `/?category=${category.id}`,
      categoryId: category.id,
    })),
  ];

  // The same list, shaped for the mobile sheet.
  const sheetItems: MobileMenuItem[] = navigationItems.map((item) => ({
    label: item.label,
    href: item.href,
  }));

  return (
    <nav className="bg-white shadow-sm border-b border-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Mobile menu button: opens the browse sheet */}
        <div className="flex md:hidden items-center justify-between">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={menuOpen}
            className="cy-press flex min-h-touch items-center space-x-2 text-gray-700 hover:text-[#7D78A3] transition-colors duration-200"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
            <span className="font-medium">Browse Categories</span>
          </button>
        </div>

        {/* Desktop navigation */}
        <div className="hidden md:flex items-center justify-between">
          {categoriesLoading ? (
            <div className="py-4 text-sm text-gray-500">Loading categories...</div>
          ) : (
            <div className="flex space-x-1 overflow-x-auto py-4 scrollbar-hide">
              {navigationItems.map((item) => (
                <Link
                  key={item.categoryId || item.label}
                  to={item.href}
                  className="flex items-center space-x-1 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 whitespace-nowrap text-gray-600 hover:text-[#7D78A3] hover:bg-gray-50"
                >
                  <span>{item.label}</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      <MobileMenuSheet
        open={menuOpen}
        onClose={closeMenu}
        items={sheetItems}
        itemsLoading={categoriesLoading}
      />
    </nav>
  );
};

export default Navigation;
