import { HeartHandshake, PawPrint, Play, RotateCcw } from 'lucide-react';
import { PAIRED_INTERACTIONS } from '@/data/cozyCatalog';
import type { PairedInteractionId, PetId } from '@/types/universe.types';

type PairedLabPanelProps = {
  activePair: PairedInteractionId;
  pairedPet: PetId;
  onSelectPair: (pairId: PairedInteractionId) => void;
};

export function PairedLabPanel({
  activePair,
  pairedPet,
  onSelectPair,
}: PairedLabPanelProps) {
  const visiblePairs = PAIRED_INTERACTIONS.filter(
    (p) => p.petId === pairedPet
  );

  return (
    <>
      <div data-clay-item className="space-y-2.5">
        {/* Partner Toggle: Milo vs Cuking */}
        <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-border bg-muted/40 p-1">
          <button
            type="button"
            onClick={() => onSelectPair('pet-head')}
            aria-pressed={pairedPet === 'milo'}
            className={`inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-extrabold transition-colors ${
              pairedPet === 'milo'
                ? 'bg-primary text-primary-foreground shadow-2xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <PawPrint className="size-3" aria-hidden="true" />
            <span>Raka + Milo (4)</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectPair('feed-cuking')}
            aria-pressed={pairedPet === 'cuking'}
            className={`inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-extrabold transition-colors ${
              pairedPet === 'cuking'
                ? 'bg-primary text-primary-foreground shadow-2xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <PawPrint className="size-3" aria-hidden="true" />
            <span>Raka + Cuking (3)</span>
          </button>
        </div>

        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground">
            <Play className="size-3.5 text-primary" aria-hidden="true" />
            {pairedPet === 'milo' ? 'Dog Pairs (4)' : 'Cat Pairs (3)'}
          </span>
          <button
            type="button"
            onClick={() => onSelectPair(activePair)}
            className="inline-flex cursor-pointer items-center gap-1 rounded text-xs font-bold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <RotateCcw className="size-3" aria-hidden="true" />
            <span>Replay</span>
          </button>
        </div>

        <div className="space-y-2">
          {visiblePairs.map((pair) => {
            const selected = activePair === pair.id;
            return (
              <button
                key={pair.id}
                type="button"
                onClick={() => onSelectPair(pair.id)}
                aria-pressed={selected}
                className={`w-full cursor-pointer rounded-2xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  selected
                    ? 'border-primary bg-primary/15 text-foreground shadow-2xs'
                    : 'border-border bg-card/85 text-foreground hover:bg-muted/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-bold">
                    {pair.label}
                  </span>
                  <span className="rounded-md border border-border bg-card px-1.5 py-0.5 font-mono text-[10px] font-semibold text-muted-foreground">
                    {pair.durationSec}s · 24 fps
                  </span>
                </div>
                <div className="mt-1 font-mono text-[11px] font-semibold text-primary">
                  {pair.humanClip} ↔ {pair.petClip}
                </div>
                <p className="mt-1 text-xs leading-snug text-muted-foreground">
                  {pair.summary}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      <div
        data-clay-item
        className="space-y-1.5 rounded-2xl border border-border bg-muted/35 p-3 text-xs leading-relaxed text-muted-foreground"
      >
        <div className="flex items-center gap-1.5 font-extrabold text-foreground">
          <HeartHandshake
            className="size-3.5 text-primary"
            aria-hidden="true"
          />
          <span>Synced via interactions.json v1.1</span>
        </div>
        <p>
          Both rigs sample from the same 24 fps clock using exact offsets,{' '}
          <span className="font-mono font-semibold text-foreground">
            milo-clips.json
          </span>
          , and calibrated bowl &amp; ball trajectories.
        </p>
      </div>
    </>
  );
}
