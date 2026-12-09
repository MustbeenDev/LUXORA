import { Navigate, useLocation } from 'react-router';
import { useAuth } from '../../hooks/useAuth';

/** Sends guests to /login and brings them back here after they sign in. */
export default function RequireAuth({ children }) {
  const { isLoggedIn } = useAuth();
  const location = useLocation();

  if (!isLoggedIn) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return children;
}