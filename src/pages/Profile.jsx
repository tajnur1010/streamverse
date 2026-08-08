import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut, Heart, History as HistoryIcon, Shield, Save, LayoutDashboard } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useFavorites } from '../hooks/useFavorites.js';
import { getContinueWatching } from '../services/historyService.js';
import Badge from '../components/ui/Badge.jsx';
import Button from '../components/ui/Button.jsx';
import { formatDate } from '../utils/format.js';

export default function Profile() {
  const { user, isAdmin, logout, updateProfile } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const { ids: favoriteIds } = useFavorites();

  const [name, setName] = useState(user?.name || '');
  const [saving, setSaving] = useState(false);
  const [historyCount, setHistoryCount] = useState(0);

  useEffect(() => {
    if (!user) return;
    getContinueWatching(user.id)
      .then((h) => setHistoryCount(h.length))
      .catch(() => {});
  }, [user]);

  if (!user) return null;

  const handleSave = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      await updateProfile({ name: name.trim() });
      toast.success('Profile updated.');
    } catch (err) {
      toast.error(err.message || 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const stats = [
    { label: 'In Watchlist', value: favoriteIds.length, icon: Heart, to: '/watchlist' },
    { label: 'Continue Watching', value: historyCount, icon: HistoryIcon, to: '/watchlist' },
  ];

  return (
    <div className="container-page py-8">
      <h1 className="mb-6 text-2xl font-extrabold text-white sm:text-3xl">Profile</h1>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Identity card */}
        <div className="lg:col-span-1">
          <div className="rounded-2xl border border-surface-700/60 bg-surface-800/50 p-6 text-center">
            <img
              src={user.avatar}
              alt=""
              className="mx-auto h-24 w-24 rounded-full border-2 border-brand-500/40 object-cover"
            />
            <h2 className="mt-4 text-lg font-bold text-white">{user.name}</h2>
            <p className="text-sm text-slate-400">{user.email}</p>
            <div className="mt-3 flex justify-center">
              {isAdmin ? (
                <Badge tone="brand">
                  <Shield size={12} className="mr-1" /> Administrator
                </Badge>
              ) : (
                <Badge>Member</Badge>
              )}
            </div>
            {user.createdAt && (
              <p className="mt-4 text-xs text-slate-500">Joined {formatDate(user.createdAt)}</p>
            )}

            {isAdmin && (
              <Link
                to="/admin"
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-surface-700 py-2.5 text-sm font-medium text-white transition hover:bg-surface-600"
              >
                <LayoutDashboard size={16} /> Admin Dashboard
              </Link>
            )}

            <button
              onClick={handleLogout}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-surface-600 py-2.5 text-sm font-medium text-red-300 transition hover:border-red-500/50 hover:bg-red-500/10"
            >
              <LogOut size={16} /> Sign out
            </button>
          </div>
        </div>

        {/* Details + stats */}
        <div className="space-y-6 lg:col-span-2">
          {/* Stats */}
          <div className="grid grid-cols-2 gap-4">
            {stats.map((s) => {
              const Icon = s.icon;
              return (
                <Link
                  key={s.label}
                  to={s.to}
                  className="rounded-2xl border border-surface-700/60 bg-surface-800/50 p-5 transition hover:border-brand-500/40"
                >
                  <Icon size={20} className="text-brand-400" />
                  <p className="mt-3 text-2xl font-extrabold text-white">{s.value}</p>
                  <p className="text-sm text-slate-400">{s.label}</p>
                </Link>
              );
            })}
          </div>

          {/* Edit form */}
          <form
            onSubmit={handleSave}
            className="rounded-2xl border border-surface-700/60 bg-surface-800/50 p-6"
          >
            <h3 className="text-base font-semibold text-white">Account details</h3>
            <div className="mt-4 space-y-4">
              <div>
                <label className="label">Display name</label>
                <input value={name} onChange={(e) => setName(e.target.value)} className="input" />
              </div>
              <div>
                <label className="label">Email</label>
                <input value={user.email} disabled className="input opacity-60" />
                <p className="mt-1 text-xs text-slate-500">Email cannot be changed in this demo.</p>
              </div>
            </div>
            <div className="mt-5">
              <Button type="submit" disabled={saving}>
                <Save size={16} /> {saving ? 'Saving…' : 'Save changes'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
