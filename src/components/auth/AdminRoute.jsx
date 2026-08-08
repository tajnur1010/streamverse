import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { PageSpinner } from '../ui/Spinner.jsx';
import EmptyState from '../ui/EmptyState.jsx';
import { ShieldAlert } from 'lucide-react';
import { ButtonLink } from '../ui/Button.jsx';

/** Requires an authenticated ADMIN. Logged-in non-admins see a friendly block. */
export default function AdminRoute({ children }) {
  const { isAuthenticated, isAdmin, loading } = useAuth();

  if (loading) return <PageSpinner />;
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: '/admin' }} />;

  if (!isAdmin) {
    return (
      <div className="container-page py-24">
        <EmptyState
          icon={ShieldAlert}
          title="Admins only"
          message="Your account doesn't have permission to view the dashboard. In demo mode, sign in as admin@streamverse.test / admin123."
          action={<ButtonLink to="/">Back to home</ButtonLink>}
        />
      </div>
    );
  }
  return children;
}
