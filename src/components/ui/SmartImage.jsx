import { useState } from 'react';
import { ImageOff } from 'lucide-react';
import { cx } from '../../utils/format.js';

/**
 * Image with lazy loading, async decoding, a shimmer placeholder while it loads,
 * and a graceful fallback if the URL fails.
 */
export default function SmartImage({ src, alt = '', className, imgClassName, ...props }) {
  const [status, setStatus] = useState('loading'); // loading | loaded | error

  return (
    <div className={cx('relative overflow-hidden bg-surface-700', className)}>
      {status === 'loading' && (
        <div className="absolute inset-0 animate-pulse bg-surface-700" aria-hidden="true" />
      )}

      {status === 'error' || !src ? (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-surface-700 text-slate-500">
          <ImageOff size={24} />
          <span className="px-2 text-center text-[11px] leading-tight">{alt || 'No image'}</span>
        </div>
      ) : (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          onLoad={() => setStatus('loaded')}
          onError={() => setStatus('error')}
          className={cx(
            'h-full w-full object-cover transition-opacity duration-500',
            status === 'loaded' ? 'opacity-100' : 'opacity-0',
            imgClassName
          )}
          {...props}
        />
      )}
    </div>
  );
}
