import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import Layout from './components/layout/Layout.jsx';
import AdminLayout from './components/admin/AdminLayout.jsx';
import ProtectedRoute from './routes/ProtectedRoute.jsx';
import AdminRoute from './routes/AdminRoute.jsx';
import { PageSpinner } from './components/ui/Spinner.jsx';

// Code-split every page so the initial bundle stays small. The Watch/player
// route in particular pulls in hls.js on demand.
const Home = lazy(() => import('./pages/Home.jsx'));
const Movies = lazy(() => import('./pages/Movies.jsx'));
const Series = lazy(() => import('./pages/Series.jsx'));
const Anime = lazy(() => import('./pages/Anime.jsx'));
const Genres = lazy(() => import('./pages/Genres.jsx'));
const Industries = lazy(() => import('./pages/Industries.jsx'));
const Languages = lazy(() => import('./pages/Languages.jsx'));
const Search = lazy(() => import('./pages/Search.jsx'));
const MovieDetails = lazy(() => import('./pages/MovieDetails.jsx'));
const Watch = lazy(() => import('./pages/Watch.jsx'));
const Watchlist = lazy(() => import('./pages/Watchlist.jsx'));
const Profile = lazy(() => import('./pages/Profile.jsx'));
const Login = lazy(() => import('./pages/Login.jsx'));
const Register = lazy(() => import('./pages/Register.jsx'));
const NotFound = lazy(() => import('./pages/NotFound.jsx'));

// Admin
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard.jsx'));
const AdminContent = lazy(() => import('./pages/admin/AdminContent.jsx'));
const AdminUsers = lazy(() => import('./pages/admin/AdminUsers.jsx'));
const AdminSettings = lazy(() => import('./pages/admin/AdminSettings.jsx'));

export default function App() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <Routes>
        {/* Full-bleed player route — no site chrome for an immersive view */}
        <Route path="/watch/:id" element={<Watch />} />

        {/* Everything else lives inside the standard layout */}
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="/movies" element={<Movies />} />
          <Route path="/series" element={<Series />} />
          <Route path="/anime" element={<Anime />} />
          <Route path="/genres" element={<Genres />} />
          <Route path="/industries" element={<Industries />} />
          <Route path="/languages" element={<Languages />} />
          <Route path="/search" element={<Search />} />
          <Route path="/title/:id" element={<MovieDetails />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Signed-in users only */}
          <Route
            path="/watchlist"
            element={
              <ProtectedRoute>
                <Watchlist />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />

          {/* Admins only — nested under a dedicated console layout */}
          <Route
            path="/admin"
            element={
              <AdminRoute>
                <AdminLayout />
              </AdminRoute>
            }
          >
            <Route index element={<AdminDashboard />} />
            <Route path="content" element={<AdminContent />} />
            <Route path="users" element={<AdminUsers />} />
            <Route path="settings" element={<AdminSettings />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
