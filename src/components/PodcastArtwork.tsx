import React, { memo, useEffect, useState } from 'react';
import { Headphones } from 'lucide-react';

interface PodcastArtworkProps {
  src?: string;
  alt: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

const ICON_SIZES = {
  sm: 'w-5 h-5',
  md: 'w-7 h-7',
  lg: 'w-10 h-10',
  xl: 'w-16 h-16',
} as const;

export const PodcastArtwork: React.FC<PodcastArtworkProps> = memo(
  ({ src, alt, className = '', size = 'md' }) => {
    const [failed, setFailed] = useState(false);

    useEffect(() => {
      setFailed(false);
    }, [src]);

    if (!src || failed) {
      return (
        <div
          className={`flex items-center justify-center bg-gradient-to-br from-slate-800 via-slate-900 to-black text-slate-400 select-none overflow-hidden ${className}`}
          aria-label={alt}
        >
          <Headphones className={ICON_SIZES[size]} style={{ color: 'var(--accent-primary)' }} />
        </div>
      );
    }

    return (
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`object-cover bg-slate-200 dark:bg-slate-800 ${className}`}
        loading="lazy"
        decoding="async"
      />
    );
  }
);
