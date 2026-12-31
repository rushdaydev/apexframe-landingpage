import { Sparkles } from 'lucide-react';

type PreloaderOverlayProps = {
  visible: boolean;
  progress: number;
  statusLabel: string;
  errorMessage: string | null;
};

export function PreloaderOverlay({
  visible,
  progress,
  statusLabel,
  errorMessage,
}: PreloaderOverlayProps) {
  const percent = Math.max(0, Math.min(100, Math.round(progress * 100)));

  return (
    <div
      aria-hidden={!visible}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center px-6 cozy-stage-bg transition-opacity duration-500 ${
        visible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
    >
      <div className="cozy-hud-pill w-full max-w-sm rounded-3xl px-6 py-7 text-center space-y-4">
        <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-primary/15 text-primary">
          <Sparkles className="size-6" aria-hidden="true" />
        </div>

        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold text-foreground">
            Cozy Universe
          </h1>
          <p className="text-xs font-semibold tracking-wide text-muted-foreground">
            by Rushday.dev Studio
          </p>
        </div>

        {errorMessage ? (
          <div
            role="alert"
            className="rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs font-medium text-destructive"
          >
            {errorMessage}
          </div>
        ) : (
          <div className="space-y-2 pt-1">
            <div
              role="progressbar"
              aria-valuenow={percent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Loading 3D Cozy Universe studio room"
              className="h-3 w-full overflow-hidden rounded-full bg-muted"
            >
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-300 ease-out"
                style={{ width: `${percent}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
              <span className="truncate pr-2">{statusLabel}</span>
              <span className="tabular-nums text-foreground">{percent}%</span>
            </div>
          </div>
        )}

        <p className="text-xs text-muted-foreground">
          Drag to orbit · Click wooden signs or characters to explore
        </p>
      </div>
    </div>
  );
}
