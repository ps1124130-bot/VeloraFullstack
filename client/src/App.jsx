import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { ToastProvider } from './context/ToastContext';
import { ProtectedRoute } from './routes/ProtectedRoute';

import { PublicLayout } from './layouts/PublicLayout';
import { CustomerLayout } from './layouts/CustomerLayout';
import { AdminLayout } from './layouts/AdminLayout';

import { HomePage } from './pages/public/HomePage';
import { AboutPage } from './pages/public/AboutPage';
import { ServicesPage } from './pages/public/ServicesPage';
import { PackagesPage } from './pages/public/PackagesPage';
import { GalleryPage } from './pages/public/GalleryPage';
import { ContactPage } from './pages/public/ContactPage';

import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { AdminLoginPage } from './pages/auth/AdminLoginPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';

import { CustomerDashboard } from './pages/customer/CustomerDashboard';
import { NewBookingPage } from './pages/customer/NewBookingPage';
import { CustomerBookings } from './pages/customer/CustomerBookings';
import { CustomerBookingDetail } from './pages/customer/CustomerBookingDetail';
import { OccasionHistory } from './pages/customer/OccasionHistory';
import { TransactionHistory } from './pages/customer/TransactionHistory';
import { CustomerMessages } from './pages/customer/CustomerMessages';
import { CustomerNotifications } from './pages/customer/CustomerNotifications';
import { ProfileSettings } from './pages/customer/ProfileSettings';

import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AdminCustomers } from './pages/admin/AdminCustomers';
import { AdminBookings } from './pages/admin/AdminBookings';
import { AdminBookingDetail } from './pages/admin/AdminBookingDetail';
import { AdminPendingPayments } from './pages/admin/AdminPendingPayments';
import { AdminTransactions } from './pages/admin/AdminTransactions';
import { AdminPackages } from './pages/admin/AdminPackages';
import { AdminOccasions } from './pages/admin/AdminOccasions';
import { AdminGallery } from './pages/admin/AdminGallery';
import { AdminMessages } from './pages/admin/AdminMessages';
import { AdminCalendar } from './pages/admin/AdminCalendar';
import { AdminReports } from './pages/admin/AdminReports';
import { AdminSettings } from './pages/admin/AdminSettings';

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <SocketProvider>
            <Routes>
              {/* Public Website */}
              <Route element={<PublicLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/services" element={<ServicesPage />} />
                <Route path="/packages" element={<PackagesPage />} />
                <Route path="/gallery" element={<GalleryPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              </Route>

              {/* Dedicated Admin Auth */}
              <Route path="/admin/login" element={<AdminLoginPage />} />

              {/* Protected Customer Portal */}
              <Route element={<ProtectedRoute allowedRoles={['customer']} />}>
                <Route path="/customer" element={<CustomerLayout />}>
                  <Route index element={<Navigate to="/customer/dashboard" replace />} />
                  <Route path="dashboard" element={<CustomerDashboard />} />
                  <Route path="book" element={<NewBookingPage />} />
                  <Route path="bookings" element={<CustomerBookings />} />
                  <Route path="bookings/:id" element={<CustomerBookingDetail />} />
                  <Route path="history" element={<OccasionHistory />} />
                  <Route path="transactions" element={<TransactionHistory />} />
                  <Route path="messages" element={<CustomerMessages />} />
                  <Route path="notifications" element={<CustomerNotifications />} />
                  <Route path="profile" element={<ProfileSettings />} />
                </Route>
              </Route>

              {/* Protected Admin Portal */}
              <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
                <Route path="/admin" element={<AdminLayout />}>
                  <Route index element={<AdminDashboard />} />
                  <Route path="customers" element={<AdminCustomers />} />
                  <Route path="bookings" element={<AdminBookings />} />
                  <Route path="bookings/:id" element={<AdminBookingDetail />} />
                  <Route path="pending-payments" element={<AdminPendingPayments />} />
                  <Route path="transactions" element={<AdminTransactions />} />
                  <Route path="packages" element={<AdminPackages />} />
                  <Route path="occasions" element={<AdminOccasions />} />
                  <Route path="gallery" element={<AdminGallery />} />
                  <Route path="messages" element={<AdminMessages />} />
                  <Route path="calendar" element={<AdminCalendar />} />
                  <Route path="reports" element={<AdminReports />} />
                  <Route path="settings" element={<AdminSettings />} />
                </Route>
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </SocketProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
