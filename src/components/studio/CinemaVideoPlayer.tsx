import { useState } from 'react';
import { Film, Play } from 'lucide-react';

interface CinemaVideoPlayerProps {
  embedUrl: string;
  title: string;
  posterSrc: string;
  posterAlt: string;
  durationLabel: string;
  formatLabel: string;
  aspectClass?: string;
  compact?: boolean;
}

export function CinemaVideoPlayer({
  embedUrl,
  title,
  posterSrc,
  posterAlt,
  durationLabel,
  formatLabel,
  aspectClass = 'aspect-video',
  compact = false,
}: CinemaVideoPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  const separator = embedUrl.includes('?') ? '&' : '?';
  const activeEmbedUrl = `${embedUrl}${separator}autoplay=1&rel=0&modestbranding=1`;

  return (
    <div
      data-cinema-player={isPlaying ? 'playing' : 'poster'}
      className={`relative w-full overflow-hidden bg-card ${aspectClass}`}
    >
      {isPlaying ? (
        <iframe
          src={activeEmbedUrl}
          title={title}
          className="h-full w-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      ) : (
        <button
          type="button"
          onClick={() => setIsPlaying(true)}
          aria-label={`Play ${title}`}
          className="group relative flex h-full w-full cursor-pointer items-center justify-center overflow-hidden bg-background text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        >
          {imageFailed ? (
            <div className="absolute inset-0 flex h-full w-full flex-col items-center justify-center gap-2 bg-secondary p-6 text-center">
              <Film className="size-8 text-primary" aria-hidden="true" />
              <span className="font-display text-base font-bold text-foreground">
                {title}
              </span>
            </div>
          ) : (
            <img
              src={posterSrc}
              alt={posterAlt}
              className="absolute inset-0 h-full w-full object-cover brightness-[0.82] transition-all duration-300 group-hover:scale-[1.03] group-hover:brightness-[0.94]"
              onError={() => setImageFailed(true)}
            />
          )}

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-background/90 via-background/25 to-background/30"
          />

          <div className="pointer-events-none relative z-10 flex flex-col items-center gap-3 px-4 text-center">
            <span
              className={`inline-flex items-center justify-center rounded-full border border-primary/80 bg-primary text-primary-foreground shadow-[0_14px_34px_-10px_rgba(245,158,11,0.75)] transition-transform duration-200 group-hover:scale-105 ${
                compact ? 'size-14' : 'size-16 sm:size-[72px]'
              }`}
            >
              <Play
                className={`${compact ? 'size-6' : 'size-7 sm:size-8'} translate-x-0.5 fill-current`}
                aria-hidden="true"
              />
            </span>
            {!compact ? (
              <span className="rounded-lg border border-border/90 bg-background/90 px-3.5 py-1.5 font-display text-xs font-bold tracking-wide text-foreground sm:text-sm">
                Watch {title}
              </span>
            ) : null}
          </div>

          <div
            className={`pointer-events-none absolute inset-x-0 bottom-0 z-10 flex items-end justify-between gap-3 ${
              compact ? 'p-3.5' : 'px-4 py-3.5 sm:px-6 sm:py-4'
            }`}
          >
            <div className="min-w-0">
              <p className="truncate font-display text-xs font-bold text-foreground sm:text-sm">
                {formatLabel}
              </p>
              {!compact ? (
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Click to load HD player
                </p>
              ) : null}
            </div>
            <span className="shrink-0 rounded-md border border-border bg-background/90 px-2.5 py-1 font-display text-xs font-bold tabular-nums text-primary">
              {durationLabel}
            </span>
          </div>
        </button>
      )}
    </div>
  );
}
