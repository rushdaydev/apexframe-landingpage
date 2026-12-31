import { Check, ExternalLink, Sparkles } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  COZY_EDITIONS,
  STUDIO_LINKS,
  UNIVERSE_VOLUMES,
} from '@/data/cozyCatalog';

type PacksModalProps = {
  open: boolean;
  highlightVolume?: 'vol1' | 'vol2';
  onOpenChange: (open: boolean) => void;
};

export function PacksModal({
  open,
  highlightVolume = 'vol1',
  onOpenChange,
}: PacksModalProps) {
  const vol1 = UNIVERSE_VOLUMES[0];
  const vol2 = UNIVERSE_VOLUMES[1];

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
              <span>Cozy Universe Catalog</span>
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
              Blender-crafted clay 3D series built for Three.js storytelling videos, cozy games, Unity, and Godot. Checkout &amp; lifetime downloads hosted on Gumroad and itch.io.
            </DialogDescription>
          </DialogHeader>
        </div>

        {/* Custom Cozy Scrollbar Body */}
        <div className="cozy-scrollbar min-h-0 flex-1 overflow-y-auto px-5 py-5 space-y-5 sm:px-7">
          {/* Vol. 01 — Cozy & Friends */}
          <section
            data-clay-item
            aria-label="Volume 01 Cozy and Friends"
            className={`rounded-2xl border p-4 sm:p-5 space-y-4 ${
              highlightVolume === 'vol1'
                ? 'border-primary/45 bg-muted/35'
                : 'border-border bg-muted/25'
            }`}
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-extrabold text-emerald-700 dark:text-emerald-300">
                    {vol1.volumeNumber} · {vol1.statusLabel}
                  </span>
                  <span className="rounded-full border border-border bg-card px-2.5 py-0.5 font-mono text-[11px] font-semibold text-muted-foreground">
                    GLB · FBX · .blend 5.3+
                  </span>
                </div>
                <h3 className="font-display text-xl font-bold text-foreground">
                  {vol1.title}: {vol1.subtitle}
                </h3>
                <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  {vol1.description}
                </p>
              </div>

              {vol1.previewImage ? (
                <img
                  src={vol1.previewImage}
                  alt="Cozy Universe Blender Cycles diorama preview featuring Lila and Raka"
                  className="h-28 w-full shrink-0 rounded-2xl border border-border object-cover shadow-xs sm:w-48"
                />
              ) : null}
            </div>

            {/* 3 Balanced Edition Cards */}
            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
              {COZY_EDITIONS.map((edition) => (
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
          </section>

          {/* Vol. 02 — Cozy & Pets (In Development) */}
          <section
            data-clay-item
            aria-label="Volume 02 Cozy and Pets Teaser"
            className={`rounded-2xl border-2 p-4 sm:p-5 space-y-3.5 ${
              highlightVolume === 'vol2'
                ? 'border-primary bg-accent/55'
                : 'border-dashed border-border bg-muted/25'
            }`}
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1.5">
                <span className="inline-block rounded-full bg-amber-500/18 px-2.5 py-0.5 text-xs font-extrabold text-amber-800 dark:text-amber-200">
                  {vol2.volumeNumber} · {vol2.statusLabel}
                </span>
                <h3 className="font-display text-lg font-bold text-foreground sm:text-xl">
                  {vol2.title} — {vol2.subtitle}
                </h3>
                <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  {vol2.description}
                </p>
                <ul className="space-y-1.5 pt-1 text-xs text-foreground">
                  {vol2.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <Sparkles
                        className="mt-0.5 size-3.5 shrink-0 text-primary"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {vol2.previewImage ? (
                <img
                  src={vol2.previewImage}
                  alt="Cozy Night room preview featuring the Cozy and Pets cushion corner"
                  className="h-28 w-full shrink-0 rounded-2xl border border-border object-cover shadow-xs sm:w-44"
                />
              ) : null}
            </div>

            <div className="flex flex-wrap gap-2 pt-0.5">
              <a
                href={STUDIO_LINKS.itchProfileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="cozy-tactile-btn inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-1.5 text-xs font-extrabold text-foreground hover:bg-muted"
              >
                <span>Follow on itch.io for Launch Alert</span>
                <ExternalLink className="size-3.5" aria-hidden="true" />
              </a>
              <a
                href={STUDIO_LINKS.youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="cozy-tactile-btn inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-1.5 text-xs font-extrabold text-foreground hover:bg-muted"
              >
                <span>Watch Devlogs on YouTube</span>
                <ExternalLink className="size-3.5" aria-hidden="true" />
              </a>
            </div>
          </section>
        </div>

        {/* Pinned Checkout Footer */}
        <div className="flex shrink-0 flex-col gap-3 border-t border-border/80 bg-muted/30 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
          <p className="text-xs font-semibold text-muted-foreground">
            Instant download &amp; updates. Seasonal discounts apply automatically on the store page.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={STUDIO_LINKS.gumroadUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="cozy-tactile-btn inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-extrabold text-primary-foreground shadow-xs"
            >
              <span>Get on Gumroad</span>
              <ExternalLink className="size-3.5" aria-hidden="true" />
            </a>
            <a
              href={STUDIO_LINKS.itchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="cozy-tactile-btn inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-border bg-card px-4 py-2 text-xs font-extrabold text-foreground hover:bg-muted"
            >
              <span>Get on itch.io</span>
              <ExternalLink className="size-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
