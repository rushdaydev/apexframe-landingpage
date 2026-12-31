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
      <DialogContent className="max-h-[86vh] max-w-3xl overflow-y-auto rounded-3xl border-2 border-border bg-card p-5 text-card-foreground sm:p-7">
        <DialogHeader className="space-y-1.5 text-left">
          <div className="inline-flex w-fit items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-extrabold text-accent-foreground">
            <Sparkles className="size-3.5 text-primary" aria-hidden="true" />
            <span>Cozy Universe Catalog</span>
          </div>
          <DialogTitle className="font-display text-2xl font-bold sm:text-3xl">
            Asset Packs &amp; Editions
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            Blender-crafted clay 3D series built for Three.js storytelling videos, cozy games, Unity, and Godot. Checkout &amp; instant downloads hosted on Gumroad and itch.io.
          </DialogDescription>
        </DialogHeader>

        {/* Vol. 01 — Cozy & Friends */}
        <section
          aria-label="Volume 01 Cozy and Friends"
          className={`mt-3 rounded-2xl border-2 p-4 sm:p-5 space-y-4 ${
            highlightVolume === 'vol1'
              ? 'border-primary/50 bg-muted/45'
              : 'border-border bg-muted/30'
          }`}
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-extrabold text-emerald-700 dark:text-emerald-300">
                  {vol1.volumeNumber} · {vol1.statusLabel}
                </span>
                <span className="text-xs font-bold text-muted-foreground">
                  GLB · FBX · .blend (5.3+)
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
                className="h-28 w-full shrink-0 rounded-2xl border border-border object-cover sm:w-44"
              />
            ) : null}
          </div>

          {/* 3 Editions Grid */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {COZY_EDITIONS.map((edition) => (
              <div
                key={edition.id}
                className={`flex flex-col justify-between rounded-2xl border p-4 space-y-3 ${
                  edition.highlighted
                    ? 'border-primary bg-card shadow-sm'
                    : 'border-border bg-card/85'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-base font-bold text-foreground">
                      {edition.name}
                    </span>
                  </div>
                  {edition.badge ? (
                    <span className="inline-block rounded-lg bg-primary/15 px-2 py-0.5 text-xs font-extrabold text-primary">
                      {edition.badge}
                    </span>
                  ) : null}
                  <div className="flex items-baseline gap-2 pt-0.5">
                    <span className="font-display text-2xl font-bold text-foreground">
                      {edition.priceLabel}
                    </span>
                    <span className="text-xs font-semibold text-muted-foreground">
                      {edition.perCharNote ?? edition.fileSize}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {edition.summary}
                  </p>
                  <ul className="space-y-1.5 pt-1 text-xs text-foreground">
                    {edition.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-1.5">
                        <Check
                          className="mt-0.5 size-3.5 shrink-0 text-primary"
                          aria-hidden="true"
                        />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-2 border-t border-border/70 text-xs font-semibold text-muted-foreground">
                  {edition.fileSize} · {edition.formats.join(' / ')}
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between pt-1">
            <p className="text-xs font-semibold text-muted-foreground">
              Seasonal launch discounts, if active, apply automatically on the store page.
            </p>
            <div className="flex flex-wrap gap-2">
              <a
                href={STUDIO_LINKS.gumroadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="cozy-tactile-btn inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-extrabold text-primary-foreground"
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
        </section>

        {/* Vol. 02 — Cozy & Pets (In Development) */}
        <section
          aria-label="Volume 02 Cozy and Pets Teaser"
          className={`rounded-2xl border-2 p-4 sm:p-5 space-y-3 ${
            highlightVolume === 'vol2'
              ? 'border-primary bg-accent/65'
              : 'border-dashed border-border bg-muted/35'
          }`}
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1.5">
              <span className="inline-block rounded-full bg-amber-500/20 px-2.5 py-0.5 text-xs font-extrabold text-amber-800 dark:text-amber-200">
                {vol2.volumeNumber} · {vol2.statusLabel}
              </span>
              <h3 className="font-display text-xl font-bold text-foreground">
                {vol2.title} — {vol2.subtitle}
              </h3>
              <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                {vol2.description}
              </p>
              <ul className="space-y-1 pt-1 text-xs text-foreground">
                {vol2.highlights.map((item) => (
                  <li key={item} className="flex items-start gap-1.5">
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
                className="h-24 w-full shrink-0 rounded-2xl border border-border object-cover sm:w-40"
              />
            ) : null}
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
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
      </DialogContent>
    </Dialog>
  );
}
