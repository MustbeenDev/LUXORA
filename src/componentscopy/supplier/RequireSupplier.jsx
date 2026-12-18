import { Navigate, Outlet } from 'react-router';
import { useAuth } from '../../hooks/useAuth';

export default function RequireSupplier() {
  const { user, isLoggedIn } = useAuth();

  if (!isLoggedIn) {
    return <Navigate to="/supplier/login" replace />;
  }

  if (user?.role !== 'supplier') {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}