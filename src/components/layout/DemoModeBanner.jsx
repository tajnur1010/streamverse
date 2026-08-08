import { useState } from 'react';
import { Info, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';

/**
 * A dismissible strip shown only in demo mode (no Supabase configured) to make
 * the sample credentials discoverable. Hidden automatically once you add keys.
 */
export default function DemoModeBanner() {
  const { demoMode } = useAuth();
  const [hidden, setHidden] = useState(false);
  if (!demoMode || hidden) return null;

  return (
    <div className="border-b border-brand-500/20 bg-brand-500/10">
      <div className="container-page flex items-center gap-3 py-2 text-xs text-brand-100 sm:text-sm">
        <Info size={16} className="shrink-0 text-brand-300" />
        <p className="flex-1">
          <span className="font-semibold">Demo mode.</span> Data lives in your browser. Try{' '}
          <code className="rounded bg-surface-800 px-1.5 py-0.5">admin@streamverse.test</code> /{' '}
          <code className="rounded bg-surface-800 px-1.5 py-0.5">admin123</code> for the admin panel.
        </p>
        <button
          onClick={() => setHidden(true)}
          className="rounded p-1 text-brand-200 transition hover:bg-surface-800/50"
          aria-label="Dismiss"
        >
          <X size={15} />
        </button>
      </div>
    </div>
  );
}
