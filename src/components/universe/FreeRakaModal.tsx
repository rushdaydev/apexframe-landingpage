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

export function FreeRakaModal({
  open,
  onOpenChange,
  onOpenLab,
}: FreeRakaModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg rounded-3xl border-2 border-border bg-card p-6 text-card-foreground sm:p-7">
        <DialogHeader className="space-y-2 text-left">
          <div className="inline-flex w-fit items-center gap-1.5 rounded-full bg-primary/15 px-3 py-1 text-xs font-extrabold text-primary">
            <Gift className="size-3.5" aria-hidden="true" />
            <span>Free Sample · $0 · 2.54 MB</span>
          </div>
          <DialogTitle className="font-display text-2xl font-bold">
            Test Raka Free in Your Own Engine
          </DialogTitle>
          <DialogDescription className="text-sm leading-relaxed text-muted-foreground">
            Download <span className="font-mono text-foreground">CozyAndFriends_FreeSample_Raka.zip</span> before picking a paid edition. Verify the rig, facial morphs, scale, and material slots directly inside Three.js, Blender, Godot 4, or Unity.
          </DialogDescription>
        </DialogHeader>

        <ul className="space-y-2 rounded-2xl border border-border bg-muted/45 p-4 text-xs font-semibold text-foreground sm:text-sm">
          {[
            'Raka (Student · 1.40 m) in both .glb and .fbx formats',
            'All 26 everyday animations baked at 24 fps',
            '12 synced facial expressions (including Talk_Open lip-sync) + 6 hand poses',
            'Full TECHNICAL_SPEC.md with bone sockets & quick-start code',
            'Personal + commercial license included (attribution appreciated)',
          ].map((item) => (
            <li key={item} className="flex items-start gap-2">
              <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
              <span>{item}</span>
            </li>
          ))}
        </ul>

        <div className="space-y-2.5 pt-1">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <a
              href={STUDIO_LINKS.gumroadUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="cozy-tactile-btn inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-primary px-4 py-2.5 text-sm font-extrabold text-primary-foreground"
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
            className="inline-flex w-full min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-extrabold text-accent-foreground hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Sparkles className="size-3.5 text-primary" aria-hidden="true" />
            <span>Or Test Raka Live in the Browser Right Now</span>
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
