import { Moon, RotateCcw, Sun, Volume2, VolumeX } from 'lucide-react';
import type { ThemeMood } from '@/types/universe.types';

type TopBarControlsProps = {
  mood: ThemeMood;
  soundEnabled: boolean;
  onToggleMood: () => void;
  onToggleSound: () => void;
  onResetView: () => void;
};

export function TopBarControls({
  mood,
  soundEnabled,
  onToggleMood,
  onToggleSound,
  onResetView,
}: TopBarControlsProps) {
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-between gap-3 p-3.5 sm:p-5">
      <button
        type="button"
        onClick={onResetView}
        title="Reset camera to overview"
        className="pointer-events-auto cozy-hud-pill cozy-tactile-btn group inline-flex min-h-11 cursor-pointer items-center gap-2.5 rounded-2xl px-3.5 py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span
          aria-hidden="true"
          className="flex size-7 shrink-0 items-center justify-center rounded-xl bg-primary text-xs font-extrabold text-primary-foreground shadow-sm"
        >
          CU
        </span>
        <span className="min-w-0">
          <span className="block font-display text-sm font-bold leading-tight text-foreground sm:text-base">
            Cozy Universe
          </span>
          <span className="block text-xs font-semibold leading-tight text-muted-foreground">
            by Rushday.dev
          </span>
          <span className="sr-only"> — Reset camera to overview</span>
        </span>
        <RotateCcw
          aria-hidden="true"
          className="ml-0.5 hidden size-3.5 text-muted-foreground transition-transform duration-200 group-hover:-rotate-45 group-hover:text-foreground sm:block"
        />
      </button>

      <div className="pointer-events-auto flex items-center gap-2">
        <button
          type="button"
          onClick={onToggleSound}
          aria-pressed={soundEnabled}
          aria-label={
            soundEnabled
              ? 'Mute cozy background music and sound effects'
              : 'Play cozy background music and sound effects'
          }
          title={
            soundEnabled
              ? `Cozy BGM On (${mood === 'night' ? 'Night' : 'Day'} Theme)`
              : 'Play Cozy BGM'
          }
          className="cozy-hud-pill cozy-tactile-btn flex size-11 cursor-pointer items-center justify-center rounded-2xl text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {soundEnabled ? (
            <Volume2 className="size-5 text-primary" aria-hidden="true" />
          ) : (
            <VolumeX className="size-5 text-muted-foreground" aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          onClick={onToggleMood}
          aria-pressed={mood === 'night'}
          aria-label={
            mood === 'night'
              ? 'Switch room lighting to Pastel Day'
              : 'Switch room lighting to Cozy Night'
          }
          title={mood === 'night' ? 'Switch to Day' : 'Switch to Night'}
          className="cozy-hud-pill cozy-tactile-btn flex size-11 cursor-pointer items-center justify-center rounded-2xl text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {mood === 'night' ? (
            <Sun className="size-5 text-primary" aria-hidden="true" />
          ) : (
            <Moon className="size-5 text-accent-foreground" aria-hidden="true" />
          )}
        </button>
      </div>
    </header>
  );
}
