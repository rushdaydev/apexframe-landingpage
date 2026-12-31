import { Check, ExternalLink, Gift, Sparkles } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { STUDIO_LINKS } from '@/data/cozyCatalog';

type FreeRakaModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOpenLab: () => void;
};

const SAMPLE_SPECS = [
  { label: 'Height', value: '1.40 m' },
  { label: 'Animations', value: '26 Clips' },
  { label: 'Morphs', value: '12 + 6' },
  { label: 'Formats', value: '.glb + .fbx' },
] as const;

const SAMPLE_INCLUDES = [
  'Raka (Student · 1.40 m) exported in both .glb and .fbx formats',
  'All 26 everyday animations baked cleanly at 24 fps',
  '12 synced facial expressions (including Talk_Open lip-sync) + 6 hand poses',
  'Full TECHNICAL_SPEC.md with bone sockets & Three.js quick-start code',
  'Personal + commercial license included (attribution appreciated)',
] as const;

export function FreeRakaModal({
  open,
  onOpenChange,
  onOpenLab,
}: FreeRakaModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        {/* Pinned Header */}
        <div className="shrink-0 border-b border-border/80 bg-muted/35 px-5 pb-4 pt-5 pr-14 sm:px-6">
          <DialogHeader className="space-y-1.5">
            <div
              data-clay-item
              className="inline-flex w-fit items-center gap-1.5 rounded-full bg-primary/15 px-3 py-1 text-xs font-extrabold text-primary"
            >
              <Gift className="size-3.5" aria-hidden="true" />
              <span>Free Sample · $0 · 2.54 MB</span>
            </div>
            <DialogTitle
              data-clay-item
              className="font-display text-2xl font-bold"
            >
              Test Raka Free in Your Own Engine
            </DialogTitle>
            <DialogDescription
              data-clay-item
              className="text-xs leading-relaxed text-muted-foreground sm:text-sm"
            >
              Download{' '}
              <span className="font-mono font-semibold text-foreground">
                CozyAndFriends_FreeSample_Raka.zip
              </span>{' '}
              to inspect the rig, facial morphs, scale, and material slots directly inside Three.js, Blender, Godot 4, or Unity.
            </DialogDescription>
          </DialogHeader>
        </div>

        {/* Custom Cozy Scrollbar Body */}
        <div className="cozy-scrollbar min-h-0 flex-1 overflow-y-auto px-5 py-5 space-y-4 sm:px-6">
          <div
            data-clay-item
            className="grid grid-cols-2 gap-2 sm:grid-cols-4"
          >
            {SAMPLE_SPECS.map((item) => (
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
            {SAMPLE_INCLUDES.map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                  <Check className="size-3" aria-hidden="true" />
                </span>
                <span className="leading-snug">{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Pinned Download Footer */}
        <div className="shrink-0 space-y-2.5 border-t border-border/80 bg-muted/30 px-5 py-4 sm:px-6">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <a
              href={STUDIO_LINKS.gumroadUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="cozy-tactile-btn inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-primary px-4 py-2.5 text-sm font-extrabold text-primary-foreground shadow-xs"
            >
              <span>Download on Gumroad</span>
              <ExternalLink className="size-4" aria-hidden="true" />
            </a>
            <a
              href={STUDIO_LINKS.itchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="cozy-tactile-btn inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl border-2 border-border bg-card px-4 py-2.5 text-sm font-extrabold text-foreground hover:bg-muted"
            >
              <span>Download on itch.io</span>
              <ExternalLink className="size-4" aria-hidden="true" />
            </a>
          </div>

          <button
            type="button"
            onClick={() => {
              onOpenChange(false);
              onOpenLab();
            }}
            className="inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-extrabold text-accent-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Sparkles className="size-3.5 text-primary" aria-hidden="true" />
            <span>Or Test Raka Live in the Browser Right Now</span>
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
