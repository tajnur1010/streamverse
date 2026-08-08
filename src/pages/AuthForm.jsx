import { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Clapperboard, Mail, Lock, User as UserIcon, Eye, EyeOff, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

/**
 * Shared auth screen. `mode` is 'login' | 'register'.
 * On success it redirects to the page the user came from (or home).
 */
export default function AuthForm({ mode = 'login' }) {
  const isRegister = mode === 'register';
  const { login, register, demoMode } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/';

  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});

  const update = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const validate = () => {
    const next = {};
    if (isRegister && !form.name.trim()) next.name = 'Please enter your name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next.email = 'Enter a valid email address.';
    if (form.password.length < 6) next.password = 'Password must be at least 6 characters.';
    if (isRegister && form.password !== form.confirm) next.confirm = 'Passwords do not match.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      if (isRegister) {
        await register({ name: form.name.trim(), email: form.email.trim(), password: form.password });
        toast.success('Welcome to StreamVerse!');
      } else {
        await login({ email: form.email.trim(), password: form.password });
        toast.success('Signed in successfully.');
      }
      navigate(redirectTo, { replace: true });
    } catch (err) {
      toast.error(err.message || 'Authentication failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (kind) => {
    setForm({
      name: '',
      email: kind === 'admin' ? 'admin@streamverse.test' : 'demo@streamverse.test',
      password: kind === 'admin' ? 'admin123' : 'demo123',
      confirm: '',
    });
  };

  return (
    <div className="relative flex min-h-[calc(100vh-4rem)] items-center justify-center overflow-hidden px-4 py-12">
      {/* ambient art */}
      <div className="pointer-events-none absolute inset-0 opacity-40">
        <div className="absolute -left-20 top-10 h-72 w-72 rounded-full bg-brand-500/20 blur-3xl" />
        <div className="absolute bottom-0 right-0 h-80 w-80 rounded-full bg-sky-500/10 blur-3xl" />
      </div>

      <div className="relative w-full max-w-md">
        <div className="mb-6 text-center">
          <Link to="/" className="inline-flex items-center gap-2">
            <Clapperboard className="text-brand-500" size={30} />
            <span className="font-display text-2xl font-extrabold text-white">
              Stream<span className="text-brand-500">Verse</span>
            </span>
          </Link>
        </div>

        <div className="rounded-2xl border border-surface-700/70 bg-surface-800/70 p-6 shadow-card backdrop-blur-xl sm:p-8">
          <h1 className="text-xl font-bold text-white sm:text-2xl">
            {isRegister ? 'Create your account' : 'Welcome back'}
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            {isRegister
              ? 'Start building your watchlist in seconds.'
              : 'Sign in to continue watching.'}
          </p>

          <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
            {isRegister && (
              <Field
                label="Name"
                icon={UserIcon}
                error={errors.name}
                value={form.name}
                onChange={update('name')}
                placeholder="Your name"
                autoComplete="name"
              />
            )}

            <Field
              label="Email"
              icon={Mail}
              type="email"
              error={errors.email}
              value={form.email}
              onChange={update('email')}
              placeholder="you@example.com"
              autoComplete="email"
            />

            <div>
              <label className="label">Password</label>
              <div className="relative">
                <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type={showPw ? 'text' : 'password'}
                  value={form.password}
                  onChange={update('password')}
                  placeholder="••••••••"
                  autoComplete={isRegister ? 'new-password' : 'current-password'}
                  className="input pl-9 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                >
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.password && <p className="mt-1 text-xs text-red-400">{errors.password}</p>}
            </div>

            {isRegister && (
              <Field
                label="Confirm password"
                icon={Lock}
                type={showPw ? 'text' : 'password'}
                error={errors.confirm}
                value={form.confirm}
                onChange={update('confirm')}
                placeholder="••••••••"
                autoComplete="new-password"
              />
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-brand-500 py-3 text-sm font-semibold text-surface-950 transition hover:bg-brand-400 disabled:opacity-60"
            >
              {submitting && <Loader2 size={16} className="animate-spin" />}
              {isRegister ? 'Create account' : 'Sign in'}
            </button>
          </form>

          {demoMode && !isRegister && (
            <div className="mt-4 rounded-lg border border-surface-700 bg-surface-900/60 p-3">
              <p className="mb-2 text-xs text-slate-400">Demo accounts — click to fill:</p>
              <div className="flex gap-2">
                <button
                  onClick={() => fillDemo('admin')}
                  className="flex-1 rounded-md border border-surface-600 py-1.5 text-xs font-medium text-slate-200 transition hover:border-brand-400 hover:text-brand-300"
                >
                  Admin
                </button>
                <button
                  onClick={() => fillDemo('user')}
                  className="flex-1 rounded-md border border-surface-600 py-1.5 text-xs font-medium text-slate-200 transition hover:border-brand-400 hover:text-brand-300"
                >
                  Viewer
                </button>
              </div>
            </div>
          )}

          <p className="mt-6 text-center text-sm text-slate-400">
            {isRegister ? 'Already have an account?' : "Don't have an account?"}{' '}
            <Link
              to={isRegister ? '/login' : '/register'}
              state={location.state}
              className="font-semibold text-brand-400 hover:text-brand-300"
            >
              {isRegister ? 'Sign in' : 'Sign up'}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

function Field({ label, icon: Icon, error, ...props }) {
  return (
    <div>
      <label className="label">{label}</label>
      <div className="relative">
        <Icon size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
        <input className="input pl-9" {...props} />
      </div>
      {error && <p className="mt-1 text-xs text-red-400">{error}</p>}
    </div>
  );
}
