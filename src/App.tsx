import React, { Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';

// Import all context providers
import { AuthProvider } from './contexts/AuthContext';
import { CartProvider } from './contexts/CartContext';
import { CategoryProvider } from './contexts/CategoryContext';
import { ProductProvider } from './contexts/ProductContext';
import { ServiceProvider } from './contexts/ServiceContext';
import { UserDetailsProvider } from './contexts/UserDetailsContext';
import { WantToBuyProvider } from './contexts/WantToBuyContext';

// Import components and pages
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import HomePage from './pages/HomePage';
import ServicesPage from './pages/ServicesPage';
import CartPage from './pages/CartPage';
import WantToBuyPage from './pages/WantToBuyPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import ProfilePage from './pages/ProfilePage';

// Import admin components
import AdminLayout from './admin/components/AdminLayout';
import InventoryPage from './admin/pages/InventoryPage';
import CategoriesPage from './admin/pages/CategoriesPage';
import AdminServicesPage from './admin/pages/ServicesPage';
import UsersPage from './admin/pages/UsersPage';
import WantToBuyAdminPage from './admin/pages/WantToBuyPage';
import OrdersPage from './admin/pages/OrdersPage';
import BatchesPage from './admin/pages/BatchesPage';
import OrderCreatePage from './admin/pages/OrderCreatePage';
import OrderDetailPage from './admin/pages/OrderDetailPage';
import BatchPackingPage from './admin/pages/BatchPackingPage';
import BatchDropPage from './admin/pages/BatchDropPage';
import StickerPrintPage from './admin/pages/StickerPrintPage';
import SellerSettingsPage from './admin/pages/SellerSettingsPage';
import OrderTrackingPage from './pages/OrderTrackingPage';
import BatchScannerPage from './pages/BatchScannerPage';

// Dev-only motion gallery (AGENT-UX-01). Both branches are statically dead in a
// production build, so the lazy chunk is never emitted.
const MotionGalleryPage = process.env.NODE_ENV !== "production"
  ? React.lazy(() => import("./pages/dev/MotionGalleryPage"))
  : null;

// Main App component with routing
function AppContent() {
  return (
    <Router>
      <Routes>
        {/* Public order tracking — no login, no storefront chrome (AGENT-05) */}
        <Route path="/o/:code" element={<OrderTrackingPage />} />

        {/* Public store scanner — no login; batch-scoped only (AGENT-06) */}
        <Route path="/batch/:token" element={<BatchScannerPage />} />

        {/* Dev-only motion gallery (AGENT-UX-01); absent from production builds */}
        {MotionGalleryPage !== null && <Route path="/dev/motion" element={<Suspense fallback={null}><MotionGalleryPage /></Suspense>} />}

        {/* Customer-facing routes */}
        <Route path="/" element={
          <Layout>
            <HomePage />
          </Layout>
        } />
        
        <Route path="/services" element={
          <Layout>
            <ServicesPage />
          </Layout>
        } />
        
        <Route path="/cart" element={
          <Layout>
            <CartPage />
          </Layout>
        } />
        
        <Route path="/want-to-buy" element={
          <Layout>
            <WantToBuyPage />
          </Layout>
        } />

        <Route path="/profile" element={
          <ProtectedRoute>
            <Layout>
              <ProfilePage />
            </Layout>
          </ProtectedRoute>
        } />

        {/* Auth routes — signed-in customers → home; admins → /admin/orders via ProtectedRoute */}
        <Route path="/login" element={
          <ProtectedRoute requireAuth={false} redirectTo="/">
            <LoginPage />
          </ProtectedRoute>
        } />

        <Route path="/register" element={
          <ProtectedRoute requireAuth={false} redirectTo="/">
            <RegisterPage />
          </ProtectedRoute>
        } />

        <Route path="/reset-password" element={
          <ProtectedRoute requireAuth={false} redirectTo="/">
            <ResetPasswordPage />
          </ProtectedRoute>
        } />

        {/* Admin routes - require authentication */}
        <Route path="/admin" element={
          <ProtectedRoute>
            <AdminLayout>
              <InventoryPage />
            </AdminLayout>
          </ProtectedRoute>
        } />
        
        <Route path="/admin/inventory" element={
          <ProtectedRoute>
            <AdminLayout>
              <InventoryPage />
            </AdminLayout>
          </ProtectedRoute>
        } />
        
        <Route path="/admin/categories" element={
          <ProtectedRoute>
            <AdminLayout>
              <CategoriesPage />
            </AdminLayout>
          </ProtectedRoute>
        } />
        
        <Route path="/admin/services" element={
          <ProtectedRoute>
            <AdminLayout>
              <AdminServicesPage />
            </AdminLayout>
          </ProtectedRoute>
        } />
        
        <Route path="/admin/users" element={
          <ProtectedRoute>
            <AdminLayout>
              <UsersPage />
            </AdminLayout>
          </ProtectedRoute>
        } />
        
        <Route path="/admin/want-to-buy" element={
          <ProtectedRoute>
            <AdminLayout>
              <WantToBuyAdminPage />
            </AdminLayout>
          </ProtectedRoute>
        } />

        {/* Ops — monthly batches (packing / drop entry); same admin login */}
        <Route path="/admin/batches" element={
          <ProtectedRoute>
            <AdminLayout>
              <BatchesPage />
            </AdminLayout>
          </ProtectedRoute>
        } />

        {/* Ops — seller orders (AGENT-02); same admin login */}
        <Route path="/admin/orders" element={
          <ProtectedRoute>
            <AdminLayout>
              <OrdersPage />
            </AdminLayout>
          </ProtectedRoute>
        } />

        <Route path="/admin/orders/new" element={
          <ProtectedRoute>
            <AdminLayout>
              <OrderCreatePage />
            </AdminLayout>
          </ProtectedRoute>
        } />

        <Route path="/admin/orders/:id" element={
          <ProtectedRoute>
            <AdminLayout>
              <OrderDetailPage />
            </AdminLayout>
          </ProtectedRoute>
        } />

        {/* Ops — packing + stickers (AGENT-03); same admin login */}
        <Route path="/admin/batches/:batchId/packing" element={
          <ProtectedRoute>
            <AdminLayout>
              <BatchPackingPage />
            </AdminLayout>
          </ProtectedRoute>
        } />

        <Route path="/admin/batches/:batchId/stickers" element={
          <ProtectedRoute>
            <AdminLayout>
              <StickerPrintPage />
            </AdminLayout>
          </ProtectedRoute>
        } />

        {/* Ops — Prepare drop / Share store link (AGENT-04); same admin login */}
        <Route path="/admin/batches/:batchId/drop" element={
          <ProtectedRoute>
            <AdminLayout>
              <BatchDropPage />
            </AdminLayout>
          </ProtectedRoute>
        } />

        {/* Ops — seller settings + overdue threshold (AGENT-07); same admin login */}
        <Route path="/admin/settings" element={
          <ProtectedRoute>
            <AdminLayout>
              <SellerSettingsPage />
            </AdminLayout>
          </ProtectedRoute>
        } />
      </Routes>
    </Router>
  );
}

// Import test component

// Main App component with all providers
function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <CategoryProvider>
          <ProductProvider>
            <ServiceProvider>
              <UserDetailsProvider>
                <WantToBuyProvider>
                  <AppContent />
                </WantToBuyProvider>
              </UserDetailsProvider>
            </ServiceProvider>
          </ProductProvider>
        </CategoryProvider>
      </CartProvider>
    </AuthProvider>
  );
}

export default App;
