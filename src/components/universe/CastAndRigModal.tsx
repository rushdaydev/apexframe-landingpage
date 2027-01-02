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
  PawPrint,
  Users,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  CHARACTER_ROSTER,
  ENGINE_BADGES,
  EVERYDAY_ANIMATIONS,
  FACIAL_EXPRESSIONS,
  HAND_MORPHS,
  JOB_ANIMATIONS,
  PET_CAT_ANIMATIONS,
  PET_DOG_ANIMATIONS,
  PET_EXPRESSION_PRESETS,
  PET_MORPH_TARGETS,
  PET_ROSTER,
  PET_SHARED_ANIMATIONS,
  PET_SOCKET_BONES,
  SOCKET_BONES,
  THREEJS_PETS_QUICKSTART_SNIPPET,
  THREEJS_QUICKSTART_SNIPPET,
} from '@/data/cozyCatalog';
import { playClayTabSwitch } from '@/lib/cozyModalMotion';

type CastAndRigModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

type SpecVolume = 'vol1' | 'vol2';

const VOL1_RIG_STATS = [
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

const VOL2_RIG_STATS = [
  {
    label: 'Pet Rig',
    value: '42 Joints',
    sub: '6 attachment sockets',
    icon: Bone,
  },
  {
    label: 'Mesh Budget',
    value: '34.4k–34.9k',
    sub: 'Modular skinned clay',
    icon: Box,
  },
  {
    label: 'GLB Weight',
    value: '2.71–3.84 MB',
    sub: '30 clips baked @ 24 fps',
    icon: Feather,
  },
  {
    label: 'Materials',
    value: '15–18 PBR',
    sub: 'Texture-free matte',
    icon: Palette,
  },
] as const;

export function CastAndRigModal({ open, onOpenChange }: CastAndRigModalProps) {
  const [volume, setVolume] = useState<SpecVolume>('vol1');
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
  const dogCast = PET_ROSTER.filter((p) => p.species === 'dog');
  const catCast = PET_ROSTER.filter((p) => p.species === 'cat');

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
  }, [activeTab, volume, open]);

  function handleVolumeChange(next: SpecVolume) {
    setVolume(next);
    setActiveTab('overview');
    setCopied(false);
  }

  const activeSnippet =
    volume === 'vol1'
      ? THREEJS_QUICKSTART_SNIPPET
      : THREEJS_PETS_QUICKSTART_SNIPPET;

  function handleCopySnippet() {
    navigator.clipboard
      ?.writeText(activeSnippet)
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

  const stats = volume === 'vol1' ? VOL1_RIG_STATS : VOL2_RIG_STATS;
  const socketBones = volume === 'vol1' ? SOCKET_BONES : PET_SOCKET_BONES;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        {/* Pinned Header Band */}
        <div className="shrink-0 border-b border-border/80 bg-muted/35 px-4 pb-3 pt-4 pr-14 sm:px-7 sm:pb-4 sm:pt-5">
          <DialogHeader className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <div
                data-clay-item
                className="inline-flex w-fit items-center gap-1.5 rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-extrabold text-accent-foreground sm:px-3 sm:py-1 sm:text-xs"
              >
                <Layers className="size-3.5 text-primary" aria-hidden="true" />
                <span>
                  Technical Specification ·{' '}
                  {volume === 'vol1' ? 'Vol. 01' : 'Vol. 02'}
                </span>
              </div>

              {/* Volume Switcher */}
              <div
                data-clay-item
                className="inline-flex rounded-xl border border-border bg-card p-0.5"
              >
                <button
                  type="button"
                  onClick={() => handleVolumeChange('vol1')}
                  aria-pressed={volume === 'vol1'}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition-colors ${
                    volume === 'vol1'
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Users className="size-3" aria-hidden="true" />
                  <span>Vol. 01 Friends</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleVolumeChange('vol2')}
                  aria-pressed={volume === 'vol2'}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition-colors ${
                    volume === 'vol2'
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <PawPrint className="size-3" aria-hidden="true" />
                  <span>Vol. 02 Pets</span>
                </button>
              </div>
            </div>

            <DialogTitle
              data-clay-item
              className="font-display text-xl font-bold sm:text-[1.75rem]"
            >
              {volume === 'vol1'
                ? '24 Characters, 1 Rig & 43 Animations'
                : '8 Companion Pets, 42 Joints & 35 Unique Clips'}
            </DialogTitle>
            <DialogDescription
              data-clay-item
              className="line-clamp-2 text-xs leading-relaxed text-muted-foreground sm:line-clamp-none sm:text-sm"
            >
              {volume === 'vol1'
                ? 'Each animated .glb weighs 1.55–1.66 MB for fast Three.js loading, with matching exports for Blender, Unity, Godot 4, and Unreal.'
                : '4 dogs and 4 cats scaled to match Cozy & Friends (0.35–0.49 m), verified in Three.js r177/r188 and Blender 5.3.1, with feeding bowls and AI JSON catalogs.'}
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
              {volume === 'vol1' ? (
                <>
                  <TabsTrigger
                    value="groupA"
                    className="min-h-9 flex-none shrink-0 cursor-pointer whitespace-nowrap rounded-xl px-2.5 py-1.5 text-xs font-bold sm:min-h-10 sm:px-3"
                  >
                    Family (8)
                  </TabsTrigger>
                  <TabsTrigger
                    value="groupB"
                    className="min-h-9 flex-none shrink-0 cursor-pointer whitespace-nowrap rounded-xl px-2.5 py-1.5 text-xs font-bold sm:min-h-10 sm:px-3"
                  >
                    Workplace (16)
                  </TabsTrigger>
                  <TabsTrigger
                    value="clips"
                    className="min-h-9 flex-none shrink-0 cursor-pointer whitespace-nowrap rounded-xl px-2.5 py-1.5 text-xs font-bold sm:min-h-10 sm:px-3"
                  >
                    43 Clips
                  </TabsTrigger>
                </>
              ) : (
                <>
                  <TabsTrigger
                    value="groupA"
                    className="min-h-9 flex-none shrink-0 cursor-pointer whitespace-nowrap rounded-xl px-2.5 py-1.5 text-xs font-bold sm:min-h-10 sm:px-3"
                  >
                    Dogs (4)
                  </TabsTrigger>
                  <TabsTrigger
                    value="groupB"
                    className="min-h-9 flex-none shrink-0 cursor-pointer whitespace-nowrap rounded-xl px-2.5 py-1.5 text-xs font-bold sm:min-h-10 sm:px-3"
                  >
                    Cats (4)
                  </TabsTrigger>
                  <TabsTrigger
                    value="clips"
                    className="min-h-9 flex-none shrink-0 cursor-pointer whitespace-nowrap rounded-xl px-2.5 py-1.5 text-xs font-bold sm:min-h-10 sm:px-3"
                  >
                    35 Clips
                  </TabsTrigger>
                </>
              )}
            </TabsList>
          </div>

          <ScrollArea
            viewportRef={bodyRef}
            className="min-h-0 flex-1"
            viewportClassName="px-4 py-4 sm:px-7 sm:py-5"
          >
            {/* Overview & Quick-Start Tab */}
            <TabsContent value="overview" className="mt-0 space-y-5">
              {/* Unified 4-Stat Bento Row */}
              <div
                data-clay-item
                className="grid grid-cols-2 gap-3 sm:grid-cols-4"
              >
                {stats.map((stat) => {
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

              {/* Engine Compatibility Strip */}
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
                        {engine.label
                          .replace(' / WebGL', '')
                          .replace(' Engine', '')}
                      </span>
                      <span className="mt-0.5 font-mono text-[11px] font-semibold text-muted-foreground">
                        {engine.format}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Three.js Quick-Start Card */}
              <div
                data-clay-item
                className="overflow-hidden rounded-2xl border border-border bg-muted/40"
              >
                <div className="flex items-center justify-between gap-2 border-b border-border/75 bg-muted/60 px-3.5 py-2 sm:px-4 sm:py-2.5">
                  <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-extrabold uppercase tracking-wider text-foreground">
                    <Code2
                      className="size-4 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    <span>
                      {volume === 'vol1'
                        ? 'Three.js Quick-Start'
                        : 'Three.js Pet + Bowl Quick-Start'}
                    </span>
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
                  <code>{activeSnippet}</code>
                </pre>
                <div className="flex flex-wrap items-center gap-1.5 border-t border-border/75 bg-muted/35 px-4 py-2.5 text-xs text-muted-foreground">
                  <span className="font-semibold">
                    {volume === 'vol1'
                      ? 'Prop socket bones:'
                      : 'Attachment sockets (6):'}
                  </span>
                  {socketBones.map((bone) => (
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

            {/* Group A Tab: Family (Vol 1) OR Dogs (Vol 2) */}
            <TabsContent value="groupA" className="mt-0">
              {volume === 'vol1' ? (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {familyCast.map((char) => (
                    <div
                      key={char.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-muted/30 px-4 py-3 transition-colors hover:bg-muted/50"
                    >
                      <div className="flex min-w-0 items-center gap-3">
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
                          <div className="text-xs capitalize text-muted-foreground">
                            {char.ageTier} · {char.heightMeters.toFixed(2)} m
                            {char.accessoryMorph
                              ? ` · ${char.accessoryMorph}`
                              : ''}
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
              ) : (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {dogCast.map((pet) => (
                    <div
                      key={pet.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-muted/30 px-4 py-3 transition-colors hover:bg-muted/50"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent font-display text-sm font-bold text-accent-foreground">
                          {pet.name.slice(0, 1)}
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-sm">
                            <span className="font-display font-bold text-foreground">
                              {pet.name}
                            </span>{' '}
                            <span className="text-xs font-semibold text-muted-foreground">
                              · {pet.breed}
                            </span>
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {pet.heightMeters.toFixed(2)} m · {pet.glbSizeMb} ·{' '}
                            {pet.materials} mats
                          </div>
                        </div>
                      </div>
                      {pet.inFreeSample ? (
                        <span className="shrink-0 rounded-full bg-primary/15 px-2.5 py-1 text-[11px] font-extrabold text-primary">
                          Free $0
                        </span>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>

            {/* Group B Tab: Workplace (Vol 1) OR Cats (Vol 2) */}
            <TabsContent value="groupB" className="mt-0">
              {volume === 'vol1' ? (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {workplaceCast.map((char) => (
                    <div
                      key={char.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-muted/30 px-4 py-3 transition-colors hover:bg-muted/50"
                    >
                      <div className="flex min-w-0 items-center gap-3">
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
                          <div className="text-xs capitalize text-muted-foreground">
                            {char.ageTier} · {char.heightMeters.toFixed(2)} m
                            {char.accessoryMorph
                              ? ` · ${char.accessoryMorph}`
                              : ''}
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
              ) : (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {catCast.map((pet) => (
                    <div
                      key={pet.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-muted/30 px-4 py-3 transition-colors hover:bg-muted/50"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent font-display text-sm font-bold text-accent-foreground">
                          {pet.name.slice(0, 1)}
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-sm">
                            <span className="font-display font-bold text-foreground">
                              {pet.name}
                            </span>{' '}
                            <span className="text-xs font-semibold text-muted-foreground">
                              · {pet.breed}
                            </span>
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {pet.heightMeters.toFixed(2)} m · {pet.glbSizeMb} ·{' '}
                            {pet.materials} mats
                          </div>
                        </div>
                      </div>
                      {pet.id === 'cuking' ? (
                        <span className="shrink-0 rounded-full bg-accent px-2.5 py-1 text-[11px] font-extrabold text-accent-foreground">
                          In Room
                        </span>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>

            {/* Clips & Morphs Tab */}
            <TabsContent value="clips" className="mt-0 space-y-4 text-xs">
              {volume === 'vol1' ? (
                <>
                  <div className="space-y-2.5 rounded-2xl border border-border bg-muted/30 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-bold text-foreground">
                        30 Everyday &amp; Pet Interaction Clips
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

                  <div className="space-y-2.5 rounded-2xl border border-border bg-muted/30 p-4">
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
                    <div className="space-y-2.5 rounded-2xl border border-border bg-muted/30 p-4">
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

                    <div className="space-y-2.5 rounded-2xl border border-border bg-muted/30 p-4">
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
                </>
              ) : (
                <>
                  <div className="space-y-2.5 rounded-2xl border border-border bg-muted/30 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-bold text-foreground">
                        25 Shared Pet Clips
                      </span>
                      <span className="rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-bold text-accent-foreground">
                        All 8 Pets
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {PET_SHARED_ANIMATIONS.map((clip) => (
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
                    <div className="space-y-2.5 rounded-2xl border border-border bg-muted/30 p-4">
                      <div className="font-display text-sm font-bold text-foreground">
                        5 Dog-Specific Clips
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {PET_DOG_ANIMATIONS.map((clip) => (
                          <span
                            key={clip}
                            className="rounded-lg border border-border bg-card px-2.5 py-1 font-mono text-[11px] font-medium text-foreground"
                          >
                            {clip}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2.5 rounded-2xl border border-border bg-muted/30 p-4">
                      <div className="font-display text-sm font-bold text-foreground">
                        5 Cat-Specific Clips
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {PET_CAT_ANIMATIONS.map((clip) => (
                          <span
                            key={clip}
                            className="rounded-lg border border-border bg-card px-2.5 py-1 font-mono text-[11px] font-medium text-foreground"
                          >
                            {clip}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <div className="space-y-2.5 rounded-2xl border border-border bg-muted/30 p-4">
                      <div className="font-display text-sm font-bold text-foreground">
                        11 Facial Morph Targets
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {PET_MORPH_TARGETS.map((m) => (
                          <span
                            key={m}
                            className="rounded-lg border border-border bg-card px-2.5 py-1 font-mono text-[11px] font-medium text-foreground"
                          >
                            {m}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2.5 rounded-2xl border border-border bg-muted/30 p-4">
                      <div className="font-display text-sm font-bold text-foreground">
                        10 Expression Presets
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {PET_EXPRESSION_PRESETS.map((p) => (
                          <span
                            key={p.id}
                            className="rounded-lg border border-border bg-card px-2.5 py-1 font-mono text-[11px] font-medium text-foreground"
                          >
                            {p.label}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </>
              )}
            </TabsContent>
          </ScrollArea>
        </Tabs>

        {/* Pinned Footer Bar */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-border/80 bg-muted/30 px-4 py-2.5 text-xs text-muted-foreground sm:px-7 sm:py-3">
          <span className="hidden font-semibold sm:inline">
            {volume === 'vol1'
              ? 'One shared 23-bone rig across all 24 models. Swap characters without retargeting.'
              : '42-joint rigs with 6 sockets, 2 feeding bowls, and AGENTS.md + JSON catalogs in Full & Pro.'}
          </span>
          <span className="font-mono text-[11px] font-bold text-foreground">
            {volume === 'vol1'
              ? '24 Cast · 43 Clips · 18 Morphs'
              : '8 Pets · 35 Unique Clips · 11 Morphs'}
          </span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
