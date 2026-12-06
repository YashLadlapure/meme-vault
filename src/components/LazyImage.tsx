import { useState } from 'react';
import { blurHash, cssUrl, thumb } from '../lib/image';

interface LazyImageProps {
  src: string;
  alt: string;
  width: number;
  naturalWidth?: number;
  naturalHeight?: number;
  fit?: 'cover' | 'natural';
  eager?: boolean;
}

// Shows a blurred 24px preview first, then fades the real image in.
// Known dimensions reserve space up front so the grid doesn't jump while loading.
export function LazyImage({ src, alt, width, naturalWidth, naturalHeight, fit = 'natural', eager = false }: LazyImageProps) {
  const [loaded, setLoaded] = useState(false);
  const ratio = naturalWidth && naturalHeight ? `${naturalWidth} / ${naturalHeight}` : undefined;

  return (
    <div
      className={`lazy-img lazy-${fit} ${loaded ? 'is-loaded' : ''}`}
      style={{ backgroundImage: `url("${cssUrl(blurHash(src))}")`, aspectRatio: fit === 'natural' ? ratio : undefined }}
    >
      <img
        src={thumb(src, width)}
        alt={alt}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        onLoad={() => setLoaded(true)}
      />
    </div>
  );
}
