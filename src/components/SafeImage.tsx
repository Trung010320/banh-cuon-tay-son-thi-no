import { useState } from 'react';
import { Utensils } from 'lucide-react';
import { resolveImageUrl, srcSetFor } from '../lib/images';

interface SafeImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  /** The drawn width, for the smaller copies of the shop's own photographs. */
  sizes?: string;
}

export function SafeImage({ src, alt, className = '', sizes }: SafeImageProps) {
  const [failed, setFailed] = useState<string | null>(null);
  const resolved = resolveImageUrl(src);

  if (!resolved || failed === resolved) {
    return (
      <div
        className={`photo-missing flex flex-col items-center justify-center bg-[#F1F5F2] text-[#2D6A4F] p-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Utensils className="w-8 h-8 mb-2 opacity-70" />
        <span className="text-xs font-medium text-[#525B54] line-clamp-2 max-w-[18ch]">
          {alt}
        </span>
      </div>
    );
  }

  return (
    // src comes last: React sets these in order, and a src set first starts the full-size download
    // before the browser knows about the smaller copies or the lazy loading.
    <img
      loading="lazy"
      sizes={srcSetFor(src) ? sizes || '(max-width: 639px) 100vw, 50vw' : undefined}
      srcSet={srcSetFor(src)}
      referrerPolicy="no-referrer"
      src={resolved}
      alt={alt}
      onError={() => setFailed(resolved)}
      className={className}
    />
  );
}
