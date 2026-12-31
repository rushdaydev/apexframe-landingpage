import { useState } from 'react';
import { Check, Code2, Copy, Layers } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  CHARACTER_ROSTER,
  ENGINE_BADGES,
  EVERYDAY_ANIMATIONS,
  FACIAL_EXPRESSIONS,
  HAND_MORPHS,
  JOB_ANIMATIONS,
  SOCKET_BONES,
  THREEJS_QUICKSTART_SNIPPET,
} from '@/data/cozyCatalog';

type CastAndRigModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function CastAndRigModal({ open, onOpenChange }: CastAndRigModalProps) {
  const [copied, setCopied] = useState(false);

  const familyCast = CHARACTER_ROSTER.filter((c) => c.category === 'family');
  const workplaceCast = CHARACTER_ROSTER.filter(
    (c) => c.category === 'workplace'
  );

  function handleCopySnippet() {
    navigator.clipboard
      ?.writeText(THREEJS_QUICKSTART_SNIPPET)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      })
      .catch(() => {});
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[86vh] max-w-3xl overflow-y-auto rounded-3xl border-2 border-border bg-card p-5 text-card-foreground sm:p-7">
        <DialogHeader className="space-y-1.5 text-left">
          <div className="inline-flex w-fit items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-extrabold text-accent-foreground">
            <Layers className="size-3.5 text-primary" aria-hidden="true" />
            <span>Technical Specification · Vol. 01</span>
          </div>
          <DialogTitle className="font-display text-2xl font-bold sm:text-3xl">
            24 Characters, 1 Rig &amp; 39 Animations
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            Engineered for lightweight Three.js animation pipelines (1.55–1.66 MB per animated .glb) and drop-in compatibility across Blender, Unity, Godot 4, and Unreal Engine.
          </DialogDescription>
        </DialogHeader>

        {/* Engine Compatibility Badges */}
        <div className="flex flex-wrap gap-2">
          {ENGINE_BADGES.map((engine) => (
            <div
              key={engine.id}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-muted/60 px-3 py-1.5 text-xs font-bold text-foreground"
            >
              <span>{engine.label}</span>
              <span className="font-mono text-muted-foreground">
                ({engine.format})
              </span>
            </div>
          ))}
        </div>

        {/* Core Technical Metrics */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {[
            { label: 'Shared Rig', value: '23 Bones', sub: 'Grounded at Y = 0' },
            { label: 'Mesh Budget', value: '11.5k–14.7k', sub: 'Tris · 9 skinned meshes' },
            { label: 'GLB Weight', value: '1.55–1.66 MB', sub: 'Clips & morphs baked' },
            { label: 'Materials', value: '21–31 PBR', sub: 'Zero UV recoloring' },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl border border-border bg-muted/45 p-3"
            >
              <div className="text-xs font-bold text-muted-foreground">
                {stat.label}
              </div>
              <div className="font-display text-base font-bold text-foreground mt-0.5">
                {stat.value}
              </div>
              <div className="text-xs text-muted-foreground">{stat.sub}</div>
            </div>
          ))}
        </div>

        {/* 5-Line Three.js Quick-Start */}
        <div className="rounded-2xl border border-border bg-muted/55 p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-foreground">
              <Code2 className="size-4 text-primary" aria-hidden="true" />
              Drop Into Three.js in 5 Lines
            </span>
            <button
              type="button"
              onClick={handleCopySnippet}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-bold text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {copied ? (
                <>
                  <Check className="size-3.5 text-emerald-600" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="size-3.5" aria-hidden="true" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
          <pre className="overflow-x-auto rounded-xl bg-background/80 p-3 font-mono text-xs leading-relaxed text-foreground">
            <code>{THREEJS_QUICKSTART_SNIPPET}</code>
          </pre>
          <p className="text-xs text-muted-foreground">
            Prop socket bones ready out of the box:{' '}
            <span className="font-mono font-semibold text-foreground">
              {SOCKET_BONES.join(', ')}
            </span>
          </p>
        </div>

        {/* Roster & Animation Tabs */}
        <Tabs defaultValue="family" className="w-full">
          <TabsList className="grid w-full grid-cols-3 rounded-2xl bg-muted p-1">
            <TabsTrigger value="family" className="rounded-xl text-xs font-bold">
              Family (8)
            </TabsTrigger>
            <TabsTrigger value="workplace" className="rounded-xl text-xs font-bold">
              Workplace (16)
            </TabsTrigger>
            <TabsTrigger value="clips" className="rounded-xl text-xs font-bold">
              39 Clips &amp; Morphs
            </TabsTrigger>
          </TabsList>

          <TabsContent value="family" className="mt-3">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {familyCast.map((char) => (
                <div
                  key={char.id}
                  className="flex items-center justify-between rounded-xl border border-border bg-muted/35 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <span className="font-display text-sm font-bold text-foreground">
                      {char.name}
                    </span>{' '}
                    <span className="text-muted-foreground">— {char.role}</span>
                    <div className="text-xs text-muted-foreground capitalize">
                      {char.ageTier} · {char.heightMeters.toFixed(2)} m
                      {char.accessoryMorph ? ` · ${char.accessoryMorph}` : ''}
                    </div>
                  </div>
                  {char.inFreeSample ? (
                    <span className="rounded-lg bg-primary/15 px-2 py-0.5 text-xs font-extrabold text-primary">
                      Free $0
                    </span>
                  ) : null}
                </div>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="workplace" className="mt-3">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {workplaceCast.map((char) => (
                <div
                  key={char.id}
                  className="flex items-center justify-between rounded-xl border border-border bg-muted/35 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <span className="font-display text-sm font-bold text-foreground">
                      {char.name}
                    </span>{' '}
                    <span className="text-muted-foreground">— {char.role}</span>
                    <div className="text-xs text-muted-foreground capitalize">
                      {char.ageTier} · {char.heightMeters.toFixed(2)} m
                      {char.accessoryMorph ? ` · ${char.accessoryMorph}` : ''}
                    </div>
                  </div>
                  {char.signatureClip ? (
                    <span className="rounded-lg bg-accent px-2 py-0.5 font-mono text-xs font-semibold text-accent-foreground">
                      {char.signatureClip}
                    </span>
                  ) : null}
                </div>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="clips" className="mt-3 space-y-3 text-xs">
            <div className="rounded-2xl border border-border bg-muted/35 p-3.5 space-y-2">
              <div className="font-bold text-foreground">
                26 Everyday &amp; Drama Clips (All 24 Characters)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {EVERYDAY_ANIMATIONS.map((clip) => (
                  <span
                    key={clip}
                    className="rounded-lg border border-border bg-card px-2 py-0.5 font-mono"
                  >
                    {clip}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-muted/35 p-3.5 space-y-2">
              <div className="font-bold text-foreground">
                13 Looping 4s Occupation Clips (Across 14 Workplace Roles)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {JOB_ANIMATIONS.map((clip) => (
                  <span
                    key={clip}
                    className="rounded-lg border border-border bg-card px-2 py-0.5 font-mono"
                  >
                    {clip}
                  </span>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-border bg-muted/35 p-3.5 space-y-2">
                <div className="font-bold text-foreground">
                  12 Synced Facial Expressions
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {FACIAL_EXPRESSIONS.map((m) => (
                    <span
                      key={m}
                      className="rounded-lg border border-border bg-card px-2 py-0.5 font-mono"
                    >
                      {m}
                    </span>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-border bg-muted/35 p-3.5 space-y-2">
                <div className="font-bold text-foreground">
                  6 Hand Pose Morphs (+ Pack_Off)
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {HAND_MORPHS.map((m) => (
                    <span
                      key={m}
                      className="rounded-lg border border-border bg-card px-2 py-0.5 font-mono"
                    >
                      {m}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
