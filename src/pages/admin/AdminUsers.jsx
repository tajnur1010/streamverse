import { useState, useEffect, useCallback } from 'react';
import { Shield, User as UserIcon, Trash2, Search } from 'lucide-react';
import { PageSpinner } from '../../components/ui/Spinner.jsx';
import ErrorState from '../../components/ui/ErrorState.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { listUsers, setUserRole, deleteUser } from '../../services/usersService.js';
import { formatDate, cx } from '../../utils/format.js';

/** Admin user manager: promote/demote admins and remove accounts. */
export default function AdminUsers() {
  const { user: me } = useAuth();
  const toast = useToast();
  const [users, setUsers] = useState(null);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const load = useCallback(async () => {
    setError(null);
    setUsers(null);
    try {
      setUsers(await listUsers());
    } catch {
      setError('Could not load users.');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const q = query.trim().toLowerCase();
  const filtered = (users || []).filter(
    (u) => !q || u.name?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q)
  );

  const toggleRole = async (u) => {
    const nextRole = u.role === 'admin' ? 'user' : 'admin';
    setBusyId(u.id);
    try {
      await setUserRole(u.id, nextRole);
      setUsers((list) => list.map((x) => (x.id === u.id ? { ...x, role: nextRole } : x)));
      toast.success(`${u.name || u.email} is now ${nextRole === 'admin' ? 'an admin' : 'a viewer'}.`);
    } catch {
      toast.error('Could not update role.');
    } finally {
      setBusyId(null);
    }
  };

  const doDelete = async () => {
    if (!confirmDelete) return;
    setBusyId(confirmDelete.id);
    try {
      await deleteUser(confirmDelete.id);
      setUsers((list) => list.filter((x) => x.id !== confirmDelete.id));
      toast.success('User removed.');
      setConfirmDelete(null);
    } catch {
      toast.error('Could not remove user.');
    } finally {
      setBusyId(null);
    }
  };

  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white">Users</h2>
          <p className="text-xs text-slate-400">
            {users ? `${users.length} account${users.length !== 1 ? 's' : ''}` : 'Loading…'}
          </p>
        </div>
        <div className="relative min-w-[220px]">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name or email…"
            className="input pl-9"
          />
        </div>
      </div>

      {!users ? (
        <PageSpinner />
      ) : filtered.length === 0 ? (
        <EmptyState icon={UserIcon} title="No users found" message="No accounts match your search." />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-surface-700/60">
          <div className="hidden gap-4 border-b border-surface-700 bg-surface-800/60 px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-slate-400 sm:grid sm:grid-cols-[1fr_90px_130px_150px]">
            <span>User</span>
            <span>Role</span>
            <span>Joined</span>
            <span className="text-right">Actions</span>
          </div>
          {filtered.map((u, i) => {
            const isMe = me && u.id === me.id;
            const isAdmin = u.role === 'admin';
            return (
              <div
                key={u.id}
                className={`grid grid-cols-[1fr_auto] items-center gap-4 px-4 py-3 sm:grid-cols-[1fr_90px_130px_150px] ${
                  i % 2 ? 'bg-surface-800/30' : 'bg-surface-800/50'
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  {u.avatar ? (
                    <img src={u.avatar} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" />
                  ) : (
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-700 text-xs font-semibold text-slate-300">
                      {(u.name || u.email || '?').slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">
                      {u.name || 'Unnamed'} {isMe && <span className="text-xs text-slate-500">(you)</span>}
                    </p>
                    <p className="truncate text-xs text-slate-500">{u.email}</p>
                  </div>
                </div>
                <span className="hidden sm:block">
                  <span
                    className={cx(
                      'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium',
                      isAdmin ? 'bg-brand-500/15 text-brand-300' : 'bg-surface-700 text-slate-300'
                    )}
                  >
                    {isAdmin ? <Shield size={11} /> : <UserIcon size={11} />}
                    {isAdmin ? 'Admin' : 'Viewer'}
                  </span>
                </span>
                <span className="hidden text-xs text-slate-400 sm:block">
                  {u.createdAt ? formatDate(u.createdAt) : '—'}
                </span>
                <div className="flex items-center justify-end gap-2">
                  <button
                    onClick={() => toggleRole(u)}
                    disabled={isMe || busyId === u.id}
                    title={isMe ? "You can't change your own role" : ''}
                    className="rounded-lg border border-surface-600 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-brand-400 hover:text-brand-300 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {isAdmin ? 'Demote' : 'Make admin'}
                  </button>
                  <button
                    onClick={() => setConfirmDelete(u)}
                    disabled={isMe || busyId === u.id}
                    title={isMe ? "You can't delete your own account" : ''}
                    className="rounded-lg p-2 text-slate-400 transition hover:bg-red-500/10 hover:text-red-300 disabled:cursor-not-allowed disabled:opacity-40"
                    aria-label={`Delete ${u.name || u.email}`}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {confirmDelete && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => busyId === null && setConfirmDelete(null)}
          />
          <div className="relative z-10 w-full max-w-sm rounded-2xl border border-surface-600 bg-surface-800 p-6 shadow-card animate-fade-up">
            <h3 className="text-base font-semibold text-white">
              Remove {confirmDelete.name || confirmDelete.email}?
            </h3>
            <p className="mt-2 text-sm text-slate-400">
              This deletes their account and profile. This can't be undone.
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <button
                onClick={() => setConfirmDelete(null)}
                disabled={busyId === confirmDelete.id}
                className="rounded-lg border border-surface-600 px-4 py-2 text-sm text-slate-300 transition hover:border-surface-500"
              >
                Cancel
              </button>
              <button
                onClick={doDelete}
                disabled={busyId === confirmDelete.id}
                className="rounded-lg bg-red-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-400 disabled:opacity-60"
              >
                {busyId === confirmDelete.id ? 'Removing…' : 'Remove'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
