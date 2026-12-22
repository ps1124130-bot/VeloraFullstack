import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export const ProtectedRoute = ({ allowedRoles = ['customer', 'admin'] }) => {
  const { isAuthenticated, user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF6F0]">
        <div className="w-8 h-8 border-4 border-[#5A1828] border-t-[#C8A253] rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    const loginPath = allowedRoles.includes('admin') && !allowedRoles.includes('customer')
      ? '/admin/login'
      : `/login?redirect=${encodeURIComponent(location.pathname + location.search)}`;
    return <Navigate to={loginPath} replace />;
  }

  if (!allowedRoles.includes(user?.role)) {
    return <Navigate to={user?.role === 'admin' ? '/admin' : '/customer/dashboard'} replace />;
  }

  return <Outlet />;
};
