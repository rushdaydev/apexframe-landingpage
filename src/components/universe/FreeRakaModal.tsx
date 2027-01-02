import { useState } from 'react';
import { Check, ExternalLink, Gift, PawPrint, Sparkles, User } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { STUDIO_LINKS } from '@/data/cozyCatalog';
import type { LabSubjectId } from '@/types/universe.types';

type FreeRakaModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOpenLab: (subjectId: LabSubjectId) => void;
};

type SampleId = 'raka' | 'milo';

const SAMPLES: Record<
  SampleId,
  {
    name: string;
    badge: string;
    title: string;
    zipName: string;
    descriptionTail: string;
    specs: readonly { label: string; value: string }[];
    includes: readonly string[];
    gumroadUrl: string;
    itchUrl: string;
    tryLabel: string;
  }
> = {
  raka: {
    name: 'Raka (Vol. 01)',
    badge: 'Free Sample · $0 · 2.54 MB',
    title: 'Download Raka Free ($0)',
    zipName: 'CozyAndFriends_FreeSample_Raka.zip',
    descriptionTail:
      'to test the 23-bone rig, facial morphs, scale, and solid PBR slots in Three.js, Blender, Godot 4, or Unity.',
    specs: [
      { label: 'Height', value: '1.40 m' },
      { label: 'Animations', value: '26 Clips' },
      { label: 'Morphs', value: '12 + 6' },
      { label: 'Formats', value: '.glb + .fbx' },
    ],
    includes: [
      'Raka (Student · 1.40 m) in both .glb and .fbx formats',
      'All 26 everyday animations baked at 24 fps',
      '12 synced facial expressions (including Talk_Open lip-sync) + 6 hand poses',
      'TECHNICAL_SPEC.md with bone socket names and Three.js starter code',
      'Personal and commercial license included (credit optional)',
    ],
    gumroadUrl: STUDIO_LINKS.gumroadUrl,
    itchUrl: STUDIO_LINKS.itchUrl,
    tryLabel: 'Try Raka in Browser First',
  },
  milo: {
    name: 'Milo (Vol. 02)',
    badge: 'Free Sample · $0 · 4.00 MB',
    title: 'Download Milo Free ($0)',
    zipName: 'CozyAndPets_FreeSample_Milo.zip',
    descriptionTail:
      'to test Milo the golden retriever with all 30 baked clips, 42-joint rig, and 11 facial morph targets.',
    specs: [
      { label: 'Height', value: '0.49 m' },
      { label: 'Animations', value: '30 Clips' },
      { label: 'Rig', value: '42 Joints' },
      { label: 'Formats', value: '.glb + .fbx' },
    ],
    includes: [
      'Milo (Golden Retriever · 0.49 m) in both .glb and .fbx formats',
      'All 30 baked 24 fps animations (25 shared + 5 dog clips)',
      '11 facial morph targets supporting 10 expression presets + blinking',
      '6 attachment sockets (CollarAnchor, HeadPet, NoseTip, MouthGrip, Paws)',
      'Personal and commercial license included (credit optional)',
    ],
    gumroadUrl: STUDIO_LINKS.petsGumroadUrl,
    itchUrl: STUDIO_LINKS.petsItchUrl,
    tryLabel: 'Try Milo in Browser First',
  },
};

export function FreeRakaModal({
  open,
  onOpenChange,
  onOpenLab,
}: FreeRakaModalProps) {
  const [selectedSample, setSelectedSample] = useState<SampleId>('raka');
  const sample = SAMPLES[selectedSample];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        {/* Pinned Header */}
        <div className="shrink-0 border-b border-border/80 bg-muted/35 px-4 pb-3 pt-4 pr-14 sm:px-6 sm:pb-4 sm:pt-5">
          <DialogHeader className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <div
                data-clay-item
                className="inline-flex w-fit items-center gap-1.5 rounded-full bg-primary/15 px-2.5 py-0.5 text-[11px] font-extrabold text-primary sm:px-3 sm:py-1 sm:text-xs"
              >
                <Gift className="size-3.5" aria-hidden="true" />
                <span>{sample.badge}</span>
              </div>

              {/* Sample Switcher */}
              <div
                data-clay-item
                className="inline-flex rounded-xl border border-border bg-card p-0.5"
              >
                <button
                  type="button"
                  onClick={() => setSelectedSample('raka')}
                  aria-pressed={selectedSample === 'raka'}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition-colors ${
                    selectedSample === 'raka'
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <User className="size-3" aria-hidden="true" />
                  <span>Raka</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedSample('milo')}
                  aria-pressed={selectedSample === 'milo'}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition-colors ${
                    selectedSample === 'milo'
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <PawPrint className="size-3" aria-hidden="true" />
                  <span>Milo</span>
                </button>
              </div>
            </div>

            <DialogTitle
              data-clay-item
              className="font-display text-xl font-bold sm:text-2xl"
            >
              {sample.title}
            </DialogTitle>
            <DialogDescription
              data-clay-item
              className="text-xs leading-relaxed text-muted-foreground sm:text-sm"
            >
              Grab{' '}
              <span className="font-mono font-semibold text-foreground">
                {sample.zipName}
              </span>{' '}
              {sample.descriptionTail}
            </DialogDescription>
          </DialogHeader>
        </div>

        {/* Radix ScrollArea Body */}
        <ScrollArea
          className="min-h-0 flex-1"
          viewportClassName="px-4 py-4 sm:px-6 sm:py-5"
        >
          <div className="space-y-3.5 sm:space-y-4">
            <div
              data-clay-item
              className="grid grid-cols-2 gap-2 sm:grid-cols-4"
            >
              {sample.specs.map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl border border-border bg-muted/35 px-3 py-2 text-center"
                >
                  <div className="text-[11px] font-bold text-muted-foreground">
                    {item.label}
                  </div>
                  <div className="mt-0.5 font-display text-sm font-bold text-foreground">
                    {item.value}
                  </div>
                </div>
              ))}
            </div>

            <ul
              data-clay-item
              className="space-y-2.5 rounded-2xl border border-border bg-muted/30 p-4 text-xs font-semibold text-foreground sm:text-sm"
            >
              {sample.includes.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                    <Check className="size-3" aria-hidden="true" />
                  </span>
                  <span className="leading-snug">{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </ScrollArea>

        {/* Pinned Download Footer */}
        <div className="shrink-0 space-y-2 border-t border-border/80 bg-muted/30 px-4 py-3 sm:space-y-2.5 sm:px-6 sm:py-4">
          <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
            <a
              href={sample.gumroadUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="cozy-tactile-btn inline-flex min-h-11 items-center justify-center gap-1.5 rounded-2xl bg-primary px-3 py-2 text-xs font-extrabold text-primary-foreground shadow-xs sm:gap-2 sm:px-4 sm:text-sm"
            >
              <span>Get on Gumroad</span>
              <ExternalLink className="size-3.5 sm:size-4" aria-hidden="true" />
            </a>
            <a
              href={sample.itchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="cozy-tactile-btn inline-flex min-h-11 items-center justify-center gap-1.5 rounded-2xl border-2 border-border bg-card px-3 py-2 text-xs font-extrabold text-foreground hover:bg-muted sm:gap-2 sm:px-4 sm:text-sm"
            >
              <span>Get on itch.io</span>
              <ExternalLink className="size-3.5 sm:size-4" aria-hidden="true" />
            </a>
          </div>

          <button
            type="button"
            onClick={() => {
              onOpenChange(false);
              onOpenLab(selectedSample);
            }}
            className="inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-accent px-3 py-2 text-xs font-extrabold text-accent-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Sparkles
              className="size-3.5 shrink-0 text-primary"
              aria-hidden="true"
            />
            <span>{sample.tryLabel}</span>
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
