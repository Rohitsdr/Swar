import React, { useEffect, useState } from 'react';
import { Disc3 } from 'lucide-react';

interface CoverArtProps {
  src: string;
  alt: string;
  gradient?: [string, string, string?];
  className?: string;
  isPlaying?: boolean;
  showDiscOnHover?: boolean;
}

export const CoverArt: React.FC<CoverArtProps> = ({
  src,
  alt,
  gradient,
  className = '',
  isPlaying = false,
  showDiscOnHover = false,
}) => {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  const c0 = gradient?.[0] ?? '#22d3ee';
  const c1 = gradient?.[1] ?? '#7209b7';
  const c2 = gradient?.[2] ?? c0;

  const bgStyle = {
    background: `linear-gradient(135deg, ${c0} 0%, ${c1} 55%, ${c2} 100%)`,
  };

  return (
    <div
      className={`relative overflow-hidden select-none ${className}`}
      style={bgStyle}
    >
      {!hasError && src ? (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          onError={() => setHasError(true)}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center relative">
          <div className="absolute inset-0 opacity-30 bg-[radial-gradient(circle_at_30%_25%,rgba(255,255,255,0.6),transparent_60%)]" />
          <Disc3
            className={`w-1/2 h-1/2 text-white/80 drop-shadow-lg ${
              isPlaying ? 'animate-spin' : ''
            }`}
            style={{ animationDuration: '6s' }}
          />
        </div>
      )}

      <div className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/15" />

      {showDiscOnHover && isPlaying && (
        <div className="pointer-events-none absolute bottom-2 right-2 flex items-end gap-0.5 rounded-full bg-black/65 px-2 py-1 backdrop-blur-md">
          <span className="h-2.5 w-0.5 animate-pulse rounded-full bg-white" />
          <span
            className="h-3.5 w-0.5 animate-pulse rounded-full bg-white"
            style={{ animationDelay: '150ms' }}
          />
          <span
            className="h-2 w-0.5 animate-pulse rounded-full bg-white"
            style={{ animationDelay: '300ms' }}
          />
        </div>
      )}
    </div>
  );
};
