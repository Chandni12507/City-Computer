import { useState } from 'react';
import { CategoryIcon } from './CategoryIcon.tsx';

interface ProductVisualProps {
  src?: string;
  alt: string;
  brandName?: string;
  sku?: string;
  visualKey?: string;
  className?: string;
  imgClassName?: string;
  priority?: boolean;
}

export function ProductVisual({
  src,
  alt,
  brandName,
  sku,
  visualKey,
  className = '',
  imgClassName = '',
  priority = false,
}: ProductVisualProps) {
  const [failed, setFailed] = useState(false);

  if (src && !failed) {
    return (
      <div className={`relative overflow-hidden bg-stone ${className}`}>
        <img
          src={src}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={`w-full h-full object-cover transition-transform duration-300 ease-out ${imgClassName}`}
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden bg-stone flex flex-col items-center justify-center p-6 select-none ${className}`}
      role="img"
      aria-label={alt}
    >
      <div className="w-14 h-14 bg-surface border border-rule flex items-center justify-center text-ink mb-3">
        <CategoryIcon iconKey={visualKey} className="w-7 h-7 stroke-[1.5]" />
      </div>
      {brandName && (
        <span className="font-display text-xs font-bold tracking-wider text-ink uppercase">
          {brandName}
        </span>
      )}
      {sku && (
        <span className="font-mono text-[11px] text-ink-muted mt-1 tabular-nums">
          {sku}
        </span>
      )}
    </div>
  );
}
