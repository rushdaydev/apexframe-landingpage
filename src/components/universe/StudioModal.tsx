import { ExternalLink, Mail, ShieldCheck, Sparkles } from 'lucide-react';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { STUDIO_FAQS, STUDIO_LINKS } from '@/data/cozyCatalog';

type StudioModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function StudioModal({ open, onOpenChange }: StudioModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        {/* Pinned Header */}
        <div className="shrink-0 border-b border-border/80 bg-muted/35 px-5 pb-4 pt-5 pr-14 sm:px-7">
          <DialogHeader className="space-y-1.5">
            <div
              data-clay-item
              className="inline-flex w-fit items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-extrabold text-accent-foreground"
            >
              <Sparkles className="size-3.5 text-primary" aria-hidden="true" />
              <span>Rushday.dev Studio</span>
            </div>
            <DialogTitle
              data-clay-item
              className="font-display text-2xl font-bold sm:text-[1.75rem]"
            >
              Made in Blender by Rushday.dev
            </DialogTitle>
            <DialogDescription
              data-clay-item
              className="text-xs leading-relaxed text-muted-foreground sm:text-sm"
            >
              Independent 3D character packs built for Three.js video creators, indie game devs, and Blender animators.
            </DialogDescription>
          </DialogHeader>
        </div>

        {/* Radix ScrollArea Body */}
        <ScrollArea
          className="min-h-0 flex-1"
          viewportClassName="px-5 py-5 sm:px-7"
        >
          <div className="space-y-5">
            <div
              data-clay-item
              className="flex items-start gap-3.5 rounded-2xl border border-primary/25 bg-accent/45 p-4"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
                <ShieldCheck className="size-5" aria-hidden="true" />
              </span>
              <div className="space-y-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                <div className="font-display text-sm font-bold text-foreground">
                  No Generative 3D or Image AI
                </div>
                <p>
                  We model, rig, and animate every character locally in Blender 5.3 with Python (
                  <span className="font-mono font-semibold text-foreground">
                    bpy
                  </span>
                  ), then test every .glb export in Three.js before release.
                </p>
              </div>
            </div>

            <div data-clay-item className="space-y-2.5">
              <h3 className="font-display text-base font-bold text-foreground">
                Licensing &amp; Technical FAQ
              </h3>
              <div className="rounded-2xl border border-border bg-muted/25 px-4">
                <Accordion type="single" collapsible className="w-full">
                  {STUDIO_FAQS.map((faq) => (
                    <AccordionItem
                      key={faq.id}
                      value={faq.id}
                      className="last:border-b-0"
                    >
                      <AccordionTrigger className="cursor-pointer py-3.5 text-left text-sm font-bold text-foreground hover:no-underline">
                        {faq.question}
                      </AccordionTrigger>
                      <AccordionContent className="pb-3.5 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                        {faq.answer}
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </div>
            </div>
          </div>
        </ScrollArea>

        {/* Pinned Studio Links Footer */}
        <div className="flex shrink-0 flex-wrap items-center gap-2 border-t border-border/80 bg-muted/30 px-5 py-3.5 sm:px-7">
          <a
            href={STUDIO_LINKS.homepageUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="cozy-tactile-btn inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-bold text-foreground hover:bg-muted"
          >
            <span>rushday.dev</span>
            <ExternalLink className="size-3.5" aria-hidden="true" />
          </a>
          <a
            href={STUDIO_LINKS.youtubeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="cozy-tactile-btn inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-bold text-foreground hover:bg-muted"
          >
            <span>YouTube</span>
            <ExternalLink className="size-3.5" aria-hidden="true" />
          </a>
          <a
            href={STUDIO_LINKS.twitterUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="cozy-tactile-btn inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-bold text-foreground hover:bg-muted"
          >
            <span>X / Twitter</span>
            <ExternalLink className="size-3.5" aria-hidden="true" />
          </a>
          <a
            href={STUDIO_LINKS.mailtoUrl}
            className="cozy-tactile-btn inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-bold text-foreground hover:bg-muted sm:ml-auto"
          >
            <Mail className="size-3.5 text-primary" aria-hidden="true" />
            <span>{STUDIO_LINKS.email}</span>
          </a>
        </div>
      </DialogContent>
    </Dialog>
  );
}
