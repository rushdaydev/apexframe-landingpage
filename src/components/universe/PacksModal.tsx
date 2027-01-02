import { useEffect, useRef } from 'react';
import { Check, ExternalLink, Sparkles } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  COZY_EDITIONS,
  COZY_PETS_EDITIONS,
  STUDIO_LINKS,
  UNIVERSE_VOLUMES,
} from '@/data/cozyCatalog';
import type { PackEdition, UniverseVolume } from '@/types/universe.types';

type PacksModalProps = {
  open: boolean;
  highlightVolume?: 'vol1' | 'vol2';
  onOpenChange: (open: boolean) => void;
};

function VolumeSection({
  volume,
  editions,
  highlighted,
  gumroadUrl,
  itchUrl,
  formatTag,
  previewAlt,
  sectionRef,
}: {
  volume: UniverseVolume;
  editions: readonly PackEdition[];
  highlighted: boolean;
  gumroadUrl: string;
  itchUrl: string;
  formatTag: string;
  previewAlt: string;
  sectionRef?: React.RefObject<HTMLElement | null>;
}) {
  return (
    <section
      ref={sectionRef}
      data-clay-item
      aria-label={`${volume.volumeNumber} ${volume.title}`}
      className={`rounded-2xl border p-4 sm:p-5 space-y-4 ${
        highlighted
          ? 'border-primary/50 bg-muted/35 ring-1 ring-primary/15'
          : 'border-border bg-muted/25'
      }`}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-extrabold text-emerald-700 dark:text-emerald-300">
              {volume.volumeNumber} · {volume.statusLabel}
            </span>
            <span className="rounded-full border border-border bg-card px-2.5 py-0.5 font-mono text-[11px] font-semibold text-muted-foreground">
              {formatTag}
            </span>
          </div>
          <h3 className="font-display text-xl font-bold text-foreground">
            {volume.title}: {volume.subtitle}
          </h3>
          <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
            {volume.description}
          </p>
        </div>

        {volume.previewImage ? (
          <img
            src={volume.previewImage}
            alt={previewAlt}
            className="h-28 w-full shrink-0 rounded-2xl border border-border object-cover shadow-xs sm:w-48"
          />
        ) : null}
      </div>

      {/* 3 Balanced Edition Cards */}
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
        {editions.map((edition) => (
          <div
            key={edition.id}
            data-clay-item
            className={`relative flex flex-col justify-between rounded-2xl p-4 space-y-4 transition-colors ${
              edition.highlighted
                ? 'border-2 border-primary bg-card shadow-md ring-1 ring-primary/15'
                : 'border border-border bg-card/90'
            }`}
          >
            <div className="space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <span className="font-display text-base font-bold leading-snug text-foreground">
                  {edition.name}
                </span>
                {edition.badge ? (
                  <span className="shrink-0 rounded-full bg-primary/15 px-2 py-0.5 text-[11px] font-extrabold text-primary">
                    {edition.badge}
                  </span>
                ) : null}
              </div>

              <div className="flex items-baseline gap-2">
                <span className="font-display text-3xl font-bold tracking-tight text-foreground">
                  {edition.priceLabel}
                </span>
                <span className="text-xs font-semibold text-muted-foreground">
                  {edition.perCharNote ?? edition.fileSize}
                </span>
              </div>

              <p className="text-xs leading-relaxed text-muted-foreground">
                {edition.summary}
              </p>

              <ul className="space-y-2 pt-1 text-xs text-foreground">
                {edition.features.map((feat) => (
                  <li key={feat} className="flex items-start gap-2">
                    <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-primary/12 text-primary">
                      <Check className="size-2.5" aria-hidden="true" />
                    </span>
                    <span className="leading-snug">{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="border-t border-border/75 pt-2.5 font-mono text-[11px] font-semibold text-muted-foreground">
              {edition.fileSize} · {edition.formats.join(' / ')}
            </div>
          </div>
        ))}
      </div>

      {/* Volume Store Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
        <span className="text-xs font-semibold text-muted-foreground">
          Instant download for {volume.title} on Gumroad or itch.io
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={gumroadUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="cozy-tactile-btn inline-flex min-h-9 items-center justify-center gap-1.5 rounded-xl bg-primary px-3.5 py-1.5 text-xs font-extrabold text-primary-foreground shadow-xs"
          >
            <span>Get {volume.volumeNumber} on Gumroad</span>
            <ExternalLink className="size-3.5" aria-hidden="true" />
          </a>
          <a
            href={itchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="cozy-tactile-btn inline-flex min-h-9 items-center justify-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-1.5 text-xs font-extrabold text-foreground hover:bg-muted"
          >
            <span>Get {volume.volumeNumber} on itch.io</span>
            <ExternalLink className="size-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}

export function PacksModal({
  open,
  highlightVolume = 'vol1',
  onOpenChange,
}: PacksModalProps) {
  const vol1 = UNIVERSE_VOLUMES[0];
  const vol2 = UNIVERSE_VOLUMES[1];
  const vol2Ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open || highlightVolume !== 'vol2') return;
    const timer = setTimeout(() => {
      vol2Ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 120);
    return () => clearTimeout(timer);
  }, [open, highlightVolume]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl">
        {/* Pinned Header */}
        <div className="shrink-0 border-b border-border/80 bg-muted/35 px-5 pb-4 pt-5 pr-14 sm:px-7">
          <DialogHeader className="space-y-1.5">
            <div
              data-clay-item
              className="inline-flex w-fit items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-extrabold text-accent-foreground"
            >
              <Sparkles className="size-3.5 text-primary" aria-hidden="true" />
              <span>Cozy Universe Catalog · Vol. 01 &amp; Vol. 02</span>
            </div>
            <DialogTitle
              data-clay-item
              className="font-display text-2xl font-bold sm:text-[1.75rem]"
            >
              Asset Packs &amp; Editions
            </DialogTitle>
            <DialogDescription
              data-clay-item
              className="text-xs leading-relaxed text-muted-foreground sm:text-sm"
            >
              Rigged clay-style 3D characters and companion pets built in Blender 5.3 for Three.js videos, indie games, Unity, and Godot. Downloads and updates are hosted on Gumroad and itch.io.
            </DialogDescription>
          </DialogHeader>
        </div>

        {/* Scrollable Body */}
        <ScrollArea
          className="min-h-0 flex-1"
          viewportClassName="px-5 py-5 sm:px-7"
        >
          <div className="space-y-5">
            <VolumeSection
              volume={vol1}
              editions={COZY_EDITIONS}
              highlighted={highlightVolume === 'vol1'}
              gumroadUrl={vol1.gumroadUrl ?? STUDIO_LINKS.gumroadUrl}
              itchUrl={vol1.itchUrl ?? STUDIO_LINKS.itchUrl}
              formatTag="GLB · FBX · .blend 5.3+"
              previewAlt="Cozy Universe Blender Cycles diorama preview featuring Lila and Raka"
            />

            <VolumeSection
              sectionRef={vol2Ref}
              volume={vol2}
              editions={COZY_PETS_EDITIONS}
              highlighted={highlightVolume === 'vol2'}
              gumroadUrl={vol2.gumroadUrl ?? STUDIO_LINKS.petsGumroadUrl}
              itchUrl={vol2.itchUrl ?? STUDIO_LINKS.petsItchUrl}
              formatTag="GLB · FBX · .blend · AI JSON"
              previewAlt="Cozy and Pets v1.0 hero lineup featuring 4 rigged dogs and 4 rigged cats"
            />
          </div>
        </ScrollArea>

        {/* Pinned Footer */}
        <div className="flex shrink-0 flex-col gap-2 border-t border-border/80 bg-muted/30 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
          <p className="text-xs font-semibold text-muted-foreground">
            Instant download after checkout. Commercial license covers solo creators and teams up to 10 seats.
          </p>
          <span className="font-mono text-[11px] font-bold text-foreground">
            Vol. 01 (24 Cast) · Vol. 02 (8 Pets)
          </span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
