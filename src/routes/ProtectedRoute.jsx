import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { PageSpinner } from '../components/ui/Spinner.jsx';

/**
 * Gate for signed-in users. While auth is resolving we show a spinner so we
 * don't flash the login page for an already-authenticated user. Unauthenticated
 * visitors are sent to /login with a `from` location so we can bounce them back.
 */
export default function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) return <PageSpinner />;
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  return children;
}
