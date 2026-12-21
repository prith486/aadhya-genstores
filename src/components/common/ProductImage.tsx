import { useState } from 'react';
import { Package } from 'lucide-react';

interface ProductImageProps {
  src?: string | null;
  alt: string;
  className?: string;
}

export function ProductImage({ src, alt, className = '' }: ProductImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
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
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
