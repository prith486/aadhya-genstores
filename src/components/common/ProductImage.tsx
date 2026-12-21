import { useState } from 'react';
import { Package } from 'lucide-react';

interface ProductImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  loading?: 'lazy' | 'eager';
}

export function ProductImage(props: ProductImageProps) {
  // A different product should always start with a fresh request.
  return <ImageWithRetry key={props.src} {...props} />;
}

function ImageWithRetry({ src, alt, className = '', loading }: ProductImageProps) {
  const [failures, setFailures] = useState(0);

  if (!src || failures >= 2) {
    if (!alt) return null;
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#F3F1EC] text-[#7A7872] px-3 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Package className="w-6 h-6 stroke-[1.5] mb-1.5 opacity-60" />
        <span className="text-[11px] leading-snug line-clamp-2 max-w-[14ch]">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={failures === 0 ? src : `${src}${src.includes('?') ? '&' : '?'}retry=1`}
      loading={loading}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailures(count => count + 1)}
      className={className}
    />
  );
}
