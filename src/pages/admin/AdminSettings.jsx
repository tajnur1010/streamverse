import { useState } from 'react';
import { Database, HardDrive, RotateCcw, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { resetStore } from '../../services/localStore.js';

/** Admin settings: shows the active backend and (in demo mode) lets you
 *  reset the local sample catalog. */
export default function AdminSettings() {
  const { demoMode } = useAuth();
  const toast = useToast();
  const [confirm, setConfirm] = useState(false);
  const [resetting, setResetting] = useState(false);

  const doReset = () => {
    setResetting(true);
    try {
      resetStore();
      toast.success('Demo data reset. Reloading…');
      setTimeout(() => window.location.reload(), 700);
    } catch {
      toast.error('Could not reset the demo store.');
      setResetting(false);
      setConfirm(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h2 className="text-lg font-bold text-white">Settings</h2>
        <p className="text-xs text-slate-400">Backend status and data tools.</p>
      </div>

      {/* Backend status */}
      <section className="rounded-2xl border border-surface-700/60 bg-surface-800/50 p-5">
        <div className="flex items-start gap-4">
          <span
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
              demoMode ? 'bg-amber-500/15 text-amber-300' : 'bg-emerald-500/15 text-emerald-300'
            }`}
          >
            {demoMode ? <HardDrive size={22} /> : <Database size={22} />}
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-base font-semibold text-white">
                {demoMode ? 'Demo mode' : 'Supabase connected'}
              </h3>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
                  demoMode ? 'bg-amber-500/15 text-amber-300' : 'bg-emerald-500/15 text-emerald-300'
                }`}
              >
                {demoMode ? <AlertTriangle size={11} /> : <CheckCircle2 size={11} />}
                {demoMode ? 'Local only' : 'Live'}
              </span>
            </div>
            <p className="mt-2 text-sm text-slate-400">
              {demoMode ? (
                <>
                  Data is stored in your browser via <code className="text-slate-300">localStorage</code>.
                  Changes stay on this device only. To go live, set{' '}
                  <code className="text-slate-300">VITE_SUPABASE_URL</code> and{' '}
                  <code className="text-slate-300">VITE_SUPABASE_ANON_KEY</code> in a{' '}
                  <code className="text-slate-300">.env</code> file, then restart the dev server.
                </>
              ) : (
                <>
                  Data is read from and written to your Supabase project. Row-level security
                  policies from <code className="text-slate-300">supabase/schema.sql</code> apply.
                </>
              )}
            </p>
          </div>
        </div>
      </section>

      {/* Reset demo data (demo mode only) */}
      {demoMode && (
        <section className="rounded-2xl border border-red-500/30 bg-red-500/5 p-5">
          <h3 className="flex items-center gap-2 text-base font-semibold text-white">
            <RotateCcw size={17} className="text-red-300" /> Reset demo data
          </h3>
          <p className="mt-2 text-sm text-slate-400">
            Wipe all local changes (catalog, users, favorites, watch history) and restore the
            original sample data. Useful before a fresh demo.
          </p>
          {!confirm ? (
            <button
              onClick={() => setConfirm(true)}
              className="mt-4 inline-flex items-center gap-2 rounded-lg border border-red-500/50 px-4 py-2 text-sm font-medium text-red-300 transition hover:bg-red-500/10"
            >
              <RotateCcw size={15} /> Reset to sample data
            </button>
          ) : (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <span className="text-sm text-slate-300">Are you sure? This can't be undone.</span>
              <div className="flex gap-2">
                <button
                  onClick={() => setConfirm(false)}
                  disabled={resetting}
                  className="rounded-lg border border-surface-600 px-4 py-2 text-sm text-slate-300 transition hover:border-surface-500"
                >
                  Cancel
                </button>
                <button
                  onClick={doReset}
                  disabled={resetting}
                  className="rounded-lg bg-red-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-400 disabled:opacity-60"
                >
                  {resetting ? 'Resetting…' : 'Yes, reset'}
                </button>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
