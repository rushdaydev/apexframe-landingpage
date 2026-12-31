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
import { STUDIO_FAQS, STUDIO_LINKS } from '@/data/cozyCatalog';

type StudioModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function StudioModal({ open, onOpenChange }: StudioModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[86vh] max-w-2xl overflow-y-auto rounded-3xl border-2 border-border bg-card p-5 text-card-foreground sm:p-7">
        <DialogHeader className="space-y-1.5 text-left">
          <div className="inline-flex w-fit items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-extrabold text-accent-foreground">
            <Sparkles className="size-3.5 text-primary" aria-hidden="true" />
            <span>Rushday.dev Studio</span>
          </div>
          <DialogTitle className="font-display text-2xl font-bold sm:text-3xl">
            Handcrafted Local Blender Pipeline
          </DialogTitle>
          <DialogDescription className="text-sm leading-relaxed text-muted-foreground">
            Cozy Universe is an independent 3D asset library built by Rushday.dev Studio for Three.js storytelling creators, cozy game developers, and Blender animators.
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-2xl border border-border bg-muted/45 p-4 flex items-start gap-3">
          <ShieldCheck
            className="mt-0.5 size-5 shrink-0 text-primary"
            aria-hidden="true"
          />
          <div className="space-y-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">
            <div className="font-bold text-foreground">
              Zero Generative 3D Mesh or Image AI
            </div>
            <p>
              Every character, 23-bone rig, facial blendshape, and room diorama is constructed locally in Blender 5.3 via our deterministic Python (<span className="font-mono text-foreground">bpy</span>) pipeline with manual visual QA and automated Three.js tests.
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <h3 className="font-display text-base font-bold text-foreground">
            Licensing &amp; Technical FAQ
          </h3>
          <Accordion type="single" collapsible className="w-full">
            {STUDIO_FAQS.map((faq) => (
              <AccordionItem key={faq.id} value={faq.id}>
                <AccordionTrigger className="text-left text-sm font-bold text-foreground hover:no-underline">
                  {faq.question}
                </AccordionTrigger>
                <AccordionContent className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  {faq.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>

        <div className="pt-2 border-t border-border flex flex-wrap items-center gap-2">
          <a
            href={STUDIO_LINKS.homepageUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-border bg-muted/60 px-3 py-1.5 text-xs font-bold text-foreground hover:bg-muted"
          >
            <span>rushday.dev</span>
            <ExternalLink className="size-3.5" aria-hidden="true" />
          </a>
          <a
            href={STUDIO_LINKS.youtubeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-border bg-muted/60 px-3 py-1.5 text-xs font-bold text-foreground hover:bg-muted"
          >
            <span>YouTube</span>
            <ExternalLink className="size-3.5" aria-hidden="true" />
          </a>
          <a
            href={STUDIO_LINKS.twitterUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-border bg-muted/60 px-3 py-1.5 text-xs font-bold text-foreground hover:bg-muted"
          >
            <span>X / Twitter</span>
            <ExternalLink className="size-3.5" aria-hidden="true" />
          </a>
          <a
            href={STUDIO_LINKS.mailtoUrl}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-border bg-muted/60 px-3 py-1.5 text-xs font-bold text-foreground hover:bg-muted"
          >
            <Mail className="size-3.5 text-primary" aria-hidden="true" />
            <span>{STUDIO_LINKS.email}</span>
          </a>
        </div>
      </DialogContent>
    </Dialog>
  );
}
