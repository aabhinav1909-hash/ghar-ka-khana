import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { SettingsProvider } from './context/SettingsContext';
import { CartProvider } from './context/CartContext';
import { AuthProvider } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import CustomerLayout from './layouts/CustomerLayout';
import AdminLayout from './layouts/AdminLayout';
import ProtectedAdminRoute from './components/ProtectedAdminRoute';

// Customer pages
import HomePage from './customer/HomePage';
import ProductsPage from './customer/ProductsPage';
import ProductDetailsPage from './customer/ProductDetailsPage';
import CartPage from './customer/CartPage';
import CheckoutPage from './customer/CheckoutPage';
import OrderConfirmationPage from './customer/OrderConfirmationPage';
import TrackOrderPage from './customer/TrackOrderPage';

// Admin pages
import AdminLoginPage from './admin/AdminLoginPage';
import AdminOverviewPage from './admin/AdminOverviewPage';
import AdminOrdersPage from './admin/AdminOrdersPage';
import AdminDeliveriesPage from './admin/AdminDeliveriesPage';
import AdminPickupsPage from './admin/AdminPickupsPage';
import AdminPlannerPage from './admin/AdminPlannerPage';
import AdminProductsPage from './admin/AdminProductsPage';
import AdminCustomersPage from './admin/AdminCustomersPage';
import AdminPaymentsPage from './admin/AdminPaymentsPage';
import AdminCalendarPage from './admin/AdminCalendarPage';
import AdminReportsPage from './admin/AdminReportsPage';
import AdminSettingsPage from './admin/AdminSettingsPage';

export default function App() {
  return (
    <BrowserRouter>
      <LanguageProvider>
        <SettingsProvider>
          <AuthProvider>
            <CartProvider>
            <Toaster
              position="top-right"
              toastOptions={{
                style: {
                  background: '#3E2A20',
                  color: '#FAF7F2',
                  borderRadius: '14px',
                  fontSize: '13px',
                },
              }}
            />

            <Routes>
              {/* Customer Storefront */}
              <Route element={<CustomerLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/products" element={<ProductsPage />} />
                <Route path="/products/:id" element={<ProductDetailsPage />} />
                <Route path="/cart" element={<CartPage />} />
                <Route path="/checkout" element={<CheckoutPage />} />
                <Route
                  path="/order-confirmation/:orderId"
                  element={<OrderConfirmationPage />}
                />
                <Route path="/track" element={<TrackOrderPage />} />
              </Route>

              {/* Admin Authentication */}
              <Route path="/admin/login" element={<AdminLoginPage />} />

              {/* Protected Admin Dashboard */}
              <Route element={<ProtectedAdminRoute />}>
                <Route path="/admin" element={<AdminLayout />}>
                  <Route index element={<AdminOverviewPage />} />
                  <Route path="orders" element={<AdminOrdersPage />} />
                  <Route path="deliveries" element={<AdminDeliveriesPage />} />
                  <Route path="pickups" element={<AdminPickupsPage />} />
                  <Route path="planner" element={<AdminPlannerPage />} />
                  <Route path="products" element={<AdminProductsPage />} />
                  <Route path="customers" element={<AdminCustomersPage />} />
                  <Route path="payments" element={<AdminPaymentsPage />} />
                  <Route path="calendar" element={<AdminCalendarPage />} />
                  <Route path="reports" element={<AdminReportsPage />} />
                  <Route path="settings" element={<AdminSettingsPage />} />
                </Route>
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </CartProvider>
        </AuthProvider>
      </SettingsProvider>
      </LanguageProvider>
    </BrowserRouter>
  );
}
