import { useEffect, useRef, useState } from 'react';
import {
  Bone,
  Box,
  Check,
  Code2,
  Copy,
  Feather,
  Layers,
  Palette,
} from 'lucide-react';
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
import { playClayTabSwitch } from '@/lib/cozyModalMotion';

type CastAndRigModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

const RIG_STATS = [
  {
    label: 'Shared Rig',
    value: '23 Bones',
    sub: 'Grounded at Y = 0',
    icon: Bone,
  },
  {
    label: 'Mesh Budget',
    value: '11.5k–14.7k',
    sub: '9 skinned meshes',
    icon: Box,
  },
  {
    label: 'GLB Weight',
    value: '1.55–1.66 MB',
    sub: 'Clips & morphs baked',
    icon: Feather,
  },
  {
    label: 'Materials',
    value: '21–31 PBR',
    sub: 'Zero-UV recoloring',
    icon: Palette,
  },
] as const;

export function CastAndRigModal({ open, onOpenChange }: CastAndRigModalProps) {
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const didMountTabRef = useRef(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const familyCast = CHARACTER_ROSTER.filter((c) => c.category === 'family');
  const workplaceCast = CHARACTER_ROSTER.filter(
    (c) => c.category === 'workplace'
  );

  useEffect(() => {
    if (!open) {
      didMountTabRef.current = false;
      return;
    }
    if (!didMountTabRef.current) {
      didMountTabRef.current = true;
      return;
    }
    const panel = bodyRef.current?.querySelector<HTMLElement>(
      '[data-state="active"]'
    );
    if (!panel) return;
    const tween = playClayTabSwitch(panel);
    return () => {
      tween.kill();
    };
  }, [activeTab, open]);

  function handleCopySnippet() {
    navigator.clipboard
      ?.writeText(THREEJS_QUICKSTART_SNIPPET)
      .then(() => {
        setCopied(true);
        if (copyTimerRef.current) {
          clearTimeout(copyTimerRef.current);
        }
        copyTimerRef.current = setTimeout(() => {
          copyTimerRef.current = null;
          setCopied(false);
        }, 1800);
      })
      .catch(() => {});
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        {/* Pinned Header Band */}
        <div className="shrink-0 border-b border-border/80 bg-muted/35 px-4 pb-3 pt-4 pr-14 sm:px-7 sm:pb-4 sm:pt-5">
          <DialogHeader className="space-y-1 sm:space-y-1.5">
            <div
              data-clay-item
              className="inline-flex w-fit items-center gap-1.5 rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-extrabold text-accent-foreground sm:px-3 sm:py-1 sm:text-xs"
            >
              <Layers className="size-3.5 text-primary" aria-hidden="true" />
              <span>Technical Specification · Vol. 01</span>
            </div>
            <DialogTitle
              data-clay-item
              className="font-display text-xl font-bold sm:text-[1.75rem]"
            >
              24 Characters, 1 Rig &amp; 39 Animations
            </DialogTitle>
            <DialogDescription
              data-clay-item
              className="line-clamp-2 text-xs leading-relaxed text-muted-foreground sm:line-clamp-none sm:text-sm"
            >
              Engineered for lightweight Three.js pipelines (1.55–1.66 MB per animated .glb) with drop-in support for Blender, Unity, Godot 4, and Unreal.
            </DialogDescription>
          </DialogHeader>
        </div>

        {/* Pinned Tabs + Clean Scrollable Body */}
        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
        >
          <div
            data-clay-item
            className="shrink-0 border-b border-border/60 bg-card px-4 py-2.5 sm:px-7 sm:py-3"
          >
            <TabsList className="no-native-scrollbar flex w-full flex-nowrap justify-start gap-1 overflow-x-auto rounded-2xl bg-muted/80 p-1 sm:grid sm:grid-cols-4">
              <TabsTrigger
                value="overview"
                className="min-h-9 flex-none shrink-0 cursor-pointer whitespace-nowrap rounded-xl px-2.5 py-1.5 text-xs font-bold sm:min-h-10 sm:px-3"
              >
                Overview
              </TabsTrigger>
              <TabsTrigger
                value="family"
                className="min-h-9 flex-none shrink-0 cursor-pointer whitespace-nowrap rounded-xl px-2.5 py-1.5 text-xs font-bold sm:min-h-10 sm:px-3"
              >
                Family (8)
              </TabsTrigger>
              <TabsTrigger
                value="workplace"
                className="min-h-9 flex-none shrink-0 cursor-pointer whitespace-nowrap rounded-xl px-2.5 py-1.5 text-xs font-bold sm:min-h-10 sm:px-3"
              >
                Workplace (16)
              </TabsTrigger>
              <TabsTrigger
                value="clips"
                className="min-h-9 flex-none shrink-0 cursor-pointer whitespace-nowrap rounded-xl px-2.5 py-1.5 text-xs font-bold sm:min-h-10 sm:px-3"
              >
                39 Clips
              </TabsTrigger>
            </TabsList>
          </div>

          <div
            ref={bodyRef}
            className="cozy-scrollbar min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-7 sm:py-5"
          >
            {/* Overview & Quick-Start Tab */}
            <TabsContent value="overview" className="mt-0 space-y-5">
              {/* Unified 4-Stat Bento Row */}
              <div
                data-clay-item
                className="grid grid-cols-2 gap-3 sm:grid-cols-4"
              >
                {RIG_STATS.map((stat) => {
                  const Icon = stat.icon;
                  return (
                    <div
                      key={stat.label}
                      className="rounded-2xl border border-border bg-muted/35 p-3.5 transition-colors hover:bg-muted/55"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground">
                          {stat.label}
                        </span>
                        <span className="flex size-6 items-center justify-center rounded-lg bg-primary/12 text-primary">
                          <Icon className="size-3.5" aria-hidden="true" />
                        </span>
                      </div>
                      <div className="mt-2 font-display text-base font-bold text-foreground">
                        {stat.value}
                      </div>
                      <div className="mt-0.5 text-xs text-muted-foreground">
                        {stat.sub}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Single-Row Engine Compatibility Strip */}
              <div data-clay-item className="space-y-2">
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground">
                  Engine &amp; Format Compatibility
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {ENGINE_BADGES.map((engine, index) => (
                    <div
                      key={engine.id}
                      className={`flex flex-col justify-center rounded-xl border border-border bg-card px-3 py-2 text-center shadow-2xs ${
                        index === ENGINE_BADGES.length - 1
                          ? 'col-span-2 sm:col-span-1'
                          : ''
                      }`}
                    >
                      <span className="truncate text-xs font-extrabold text-foreground">
                        {engine.label.replace(' / WebGL', '').replace(' Engine', '')}
                      </span>
                      <span className="mt-0.5 font-mono text-[11px] font-semibold text-muted-foreground">
                        {engine.format}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* 5-Line Three.js Quick-Start Card */}
              <div
                data-clay-item
                className="overflow-hidden rounded-2xl border border-border bg-muted/40"
              >
                <div className="flex items-center justify-between gap-2 border-b border-border/75 bg-muted/60 px-3.5 py-2 sm:px-4 sm:py-2.5">
                  <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-extrabold uppercase tracking-wider text-foreground">
                    <Code2 className="size-4 shrink-0 text-primary" aria-hidden="true" />
                    <span>Three.js Quick-Start</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleCopySnippet}
                    className="inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-bold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {copied ? (
                      <>
                        <Check
                          className="size-3.5 text-emerald-600"
                          aria-hidden="true"
                        />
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
                <pre className="cozy-scrollbar overflow-x-auto bg-background/75 px-4 py-3.5 font-mono text-xs leading-relaxed text-foreground">
                  <code>{THREEJS_QUICKSTART_SNIPPET}</code>
                </pre>
                <div className="flex flex-wrap items-center gap-1.5 border-t border-border/75 bg-muted/35 px-4 py-2.5 text-xs text-muted-foreground">
                  <span className="font-semibold">Prop socket bones:</span>
                  {SOCKET_BONES.map((bone) => (
                    <span
                      key={bone}
                      className="rounded-md border border-border bg-card px-2 py-0.5 font-mono text-[11px] font-semibold text-foreground"
                    >
                      {bone}
                    </span>
                  ))}
                </div>
              </div>
            </TabsContent>

            {/* Family Cast Tab */}
            <TabsContent value="family" className="mt-0">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {familyCast.map((char) => (
                  <div
                    key={char.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-muted/30 px-4 py-3 transition-colors hover:bg-muted/50"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent font-display text-sm font-bold text-accent-foreground">
                        {char.name.slice(0, 1)}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-sm">
                          <span className="font-display font-bold text-foreground">
                            {char.name}
                          </span>{' '}
                          <span className="text-xs font-semibold text-muted-foreground">
                            · {char.role}
                          </span>
                        </div>
                        <div className="text-xs text-muted-foreground capitalize">
                          {char.ageTier} · {char.heightMeters.toFixed(2)} m
                          {char.accessoryMorph ? ` · ${char.accessoryMorph}` : ''}
                        </div>
                      </div>
                    </div>
                    {char.inFreeSample ? (
                      <span className="shrink-0 rounded-full bg-primary/15 px-2.5 py-1 text-[11px] font-extrabold text-primary">
                        Free $0
                      </span>
                    ) : null}
                  </div>
                ))}
              </div>
            </TabsContent>

            {/* Workplace Cast Tab */}
            <TabsContent value="workplace" className="mt-0">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {workplaceCast.map((char) => (
                  <div
                    key={char.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-muted/30 px-4 py-3 transition-colors hover:bg-muted/50"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent font-display text-sm font-bold text-accent-foreground">
                        {char.name.slice(0, 1)}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-sm">
                          <span className="font-display font-bold text-foreground">
                            {char.name}
                          </span>{' '}
                          <span className="text-xs font-semibold text-muted-foreground">
                            · {char.role}
                          </span>
                        </div>
                        <div className="text-xs text-muted-foreground capitalize">
                          {char.ageTier} · {char.heightMeters.toFixed(2)} m
                          {char.accessoryMorph ? ` · ${char.accessoryMorph}` : ''}
                        </div>
                      </div>
                    </div>
                    {char.signatureClip ? (
                      <span className="shrink-0 rounded-lg border border-border bg-card px-2 py-0.5 font-mono text-[11px] font-semibold text-foreground">
                        {char.signatureClip}
                      </span>
                    ) : null}
                  </div>
                ))}
              </div>
            </TabsContent>

            {/* Clips & Morphs Tab */}
            <TabsContent value="clips" className="mt-0 space-y-4 text-xs">
              <div className="rounded-2xl border border-border bg-muted/30 p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-bold text-foreground">
                    26 Everyday &amp; Drama Clips
                  </span>
                  <span className="rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-bold text-accent-foreground">
                    All 24 Characters
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {EVERYDAY_ANIMATIONS.map((clip) => (
                    <span
                      key={clip}
                      className="rounded-lg border border-border bg-card px-2.5 py-1 font-mono text-[11px] font-medium text-foreground"
                    >
                      {clip}
                    </span>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-border bg-muted/30 p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-bold text-foreground">
                    13 Looping 4s Occupation Clips
                  </span>
                  <span className="rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-bold text-accent-foreground">
                    14 Workplace Roles
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {JOB_ANIMATIONS.map((clip) => (
                    <span
                      key={clip}
                      className="rounded-lg border border-border bg-card px-2.5 py-1 font-mono text-[11px] font-medium text-foreground"
                    >
                      {clip}
                    </span>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="rounded-2xl border border-border bg-muted/30 p-4 space-y-2.5">
                  <div className="font-display text-sm font-bold text-foreground">
                    12 Synced Facial Expressions
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {FACIAL_EXPRESSIONS.map((m) => (
                      <span
                        key={m}
                        className="rounded-lg border border-border bg-card px-2.5 py-1 font-mono text-[11px] font-medium text-foreground"
                      >
                        {m}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-border bg-muted/30 p-4 space-y-2.5">
                  <div className="font-display text-sm font-bold text-foreground">
                    6 Hand Pose Morphs (+ Pack_Off)
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {HAND_MORPHS.map((m) => (
                      <span
                        key={m}
                        className="rounded-lg border border-border bg-card px-2.5 py-1 font-mono text-[11px] font-medium text-foreground"
                      >
                        {m}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </TabsContent>
          </div>
        </Tabs>

        {/* Pinned Footer Bar */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-border/80 bg-muted/30 px-4 py-2.5 text-xs text-muted-foreground sm:px-7 sm:py-3">
          <span className="hidden font-semibold sm:inline">
            100% shared 23-bone rig — swap any character model without retargeting.
          </span>
          <span className="font-mono text-[11px] font-bold text-foreground">
            24 Cast · 39 Clips · 18 Morphs
          </span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
