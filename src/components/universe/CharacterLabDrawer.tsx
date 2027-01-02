import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  ExternalLink,
  HeartHandshake,
  Palette,
  PawPrint,
  Play,
  RotateCcw,
  Smile,
  Utensils,
  X,
} from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  EVERYDAY_ANIMATIONS,
  FACIAL_EXPRESSIONS,
  FEATURED_LAB_ANIMATIONS,
  PAIRED_INTERACTIONS,
  PET_EXPRESSION_PRESETS,
  PET_FEATURED_LAB_ANIMATIONS,
  SHOWCASE_CHARACTERS,
  SHOWCASE_PETS,
  STUDIO_LINKS,
  SWEATER_SWATCHES,
} from '@/data/cozyCatalog';
import { playClayModalClose, playClayModalOpen } from '@/lib/cozyModalMotion';
import { getPetClipsForSpecies, isPetSubject } from '@/lib/petController';
import type {
  LabSubjectId,
  PairedInteractionId,
  RecolorSwatch,
} from '@/types/universe.types';

type CharacterLabDrawerProps = {
  open: boolean;
  activeCharacter: LabSubjectId;
  activePair: PairedInteractionId;
  activeClip: string;
  activeExpression: string;
  activeSwatchId: string | null;
  onClose: () => void;
  onSelectCharacter: (characterId: LabSubjectId) => void;
  onSelectPair: (pairId: PairedInteractionId) => void;
  onSelectClip: (clipName: string) => void;
  onSelectExpression: (expressionName: string) => void;
  onSelectSwatch: (swatch: RecolorSwatch | null) => void;
};

const LAB_SUBJECT_ORDER: readonly Exclude<LabSubjectId, 'paired'>[] = [
  'raka',
  'lila',
  'milo',
  'cuking',
];

export function CharacterLabDrawer({
  open,
  activeCharacter,
  activePair,
  activeClip,
  activeExpression,
  activeSwatchId,
  onClose,
  onSelectCharacter,
  onSelectPair,
  onSelectClip,
  onSelectExpression,
  onSelectSwatch,
}: CharacterLabDrawerProps) {
  const [showAllClips, setShowAllClips] = useState(false);
  const [rendered, setRendered] = useState(open);
  const drawerRef = useRef<HTMLElement | null>(null);
  const activeTimelineRef = useRef<gsap.core.Timeline | null>(null);

  useEffect(() => {
    if (open) {
      setRendered(true);
    }
  }, [open]);

  useLayoutEffect(() => {
    if (!rendered || !drawerRef.current) return;
    const isDesktop =
      typeof window !== 'undefined' && window.innerWidth >= 640;
    const variant = isDesktop ? 'drawer-desktop' : 'drawer-mobile';

    activeTimelineRef.current?.kill();

    if (open) {
      activeTimelineRef.current = playClayModalOpen(
        drawerRef.current,
        null,
        variant
      );
    } else {
      activeTimelineRef.current = playClayModalClose(
        drawerRef.current,
        null,
        () => setRendered(false),
        variant
      );
    }

    return () => {
      activeTimelineRef.current?.kill();
    };
  }, [open, rendered]);

  if (!rendered) return null;

  const isPaired = activeCharacter === 'paired';
  const activePairMeta =
    PAIRED_INTERACTIONS.find((p) => p.id === activePair) ??
    PAIRED_INTERACTIONS[0];
  const pairedPet: 'milo' | 'cuking' = activePairMeta.petId;
  const visiblePairs = PAIRED_INTERACTIONS.filter(
    (p) => p.petId === pairedPet
  );
  const isPet = !isPaired && isPetSubject(activeCharacter);
  const subjectMeta = isPaired
    ? {
        name: pairedPet === 'milo' ? 'Raka + Milo' : 'Raka + Cuking',
        role: 'Paired v1.1 · Synced',
      }
    : isPet
      ? SHOWCASE_PETS[activeCharacter]
      : SHOWCASE_CHARACTERS[activeCharacter];

  const allClips = isPaired
    ? []
    : isPet
      ? getPetClipsForSpecies(SHOWCASE_PETS[activeCharacter].species)
      : EVERYDAY_ANIMATIONS;
  const featuredClips = isPaired
    ? []
    : isPet
      ? PET_FEATURED_LAB_ANIMATIONS[SHOWCASE_PETS[activeCharacter].species]
      : FEATURED_LAB_ANIMATIONS;
  const visibleClips = showAllClips ? allClips : featuredClips;

  const gumroadHref = isPet
    ? STUDIO_LINKS.petsGumroadUrl
    : STUDIO_LINKS.gumroadUrl;
  const itchHref = isPet ? STUDIO_LINKS.petsItchUrl : STUDIO_LINKS.itchUrl;

  return (
    <aside
      ref={drawerRef}
      aria-label="Live Three.js Character & Pet Rig Playground"
      className={`cozy-hud-pill fixed inset-x-3 bottom-[4.75rem] z-30 flex max-h-[44dvh] flex-col overflow-hidden rounded-3xl will-change-transform sm:inset-x-auto sm:bottom-20 sm:right-5 sm:top-20 sm:max-h-[calc(100dvh-10rem)] sm:w-[360px] ${
        !open ? 'pointer-events-none' : ''
      }`}
    >
      {/* Pinned Header + Subject Switcher */}
      <div className="shrink-0 space-y-2 border-b border-border/80 bg-muted/30 px-3.5 pb-2.5 pt-3 sm:space-y-3 sm:px-5 sm:pb-3.5 sm:pt-4">
        <div className="flex items-center justify-between gap-2 sm:items-start">
          <div className="min-w-0">
            <p className="hidden text-[11px] font-extrabold uppercase tracking-wider text-primary sm:block">
              {isPaired
                ? 'Cross-Pack Showcase · Vol. 01 + Vol. 02'
                : isPet
                  ? 'Live Pet Rig Lab · Vol. 02'
                  : 'Live Rig Lab · Vol. 01'}
            </p>
            <h2 className="truncate font-display text-base font-bold text-foreground sm:text-lg">
              {subjectMeta.name}{' '}
              <span className="text-xs font-semibold text-muted-foreground">
                ({subjectMeta.role})
              </span>
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Live Character Lab"
            className="flex size-8 shrink-0 -rotate-6 cursor-pointer items-center justify-center rounded-xl border border-border/75 bg-card/90 text-muted-foreground transition-[transform,background-color,color] duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:rotate-90 hover:scale-115 hover:bg-muted hover:text-foreground active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:size-9"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        {/* 2x2 Subject Switcher (Humans + Pets) */}
        <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
          {LAB_SUBJECT_ORDER.map((id) => {
            const item = isPetSubject(id)
              ? SHOWCASE_PETS[id]
              : SHOWCASE_CHARACTERS[id];
            const selected = activeCharacter === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectCharacter(id)}
                aria-pressed={selected}
                className={`cozy-tactile-btn cursor-pointer rounded-xl border px-2.5 py-1.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:rounded-2xl sm:px-3 sm:py-2 ${
                  selected
                    ? 'border-primary bg-primary/15 text-foreground'
                    : 'border-border bg-card/80 text-muted-foreground hover:text-foreground'
                }`}
              >
                <span className="flex items-center gap-1 font-display text-xs font-bold leading-tight sm:text-sm">
                  {isPetSubject(id) ? (
                    <PawPrint
                      className="size-3 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                  ) : null}
                  <span>{item.name}</span>
                </span>
                <span className="block truncate text-[10px] font-semibold opacity-85 sm:text-[11px]">
                  {item.badge}
                </span>
              </button>
            );
          })}
        </div>

        {/* Full-Width Paired Interactions Trigger */}
        <button
          type="button"
          onClick={() => onSelectCharacter('paired')}
          aria-pressed={isPaired}
          className={`cozy-tactile-btn flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:rounded-2xl ${
            isPaired
              ? 'border-primary bg-primary/15 text-foreground'
              : 'border-border bg-card/85 text-muted-foreground hover:text-foreground'
          }`}
        >
          <span className="flex items-center gap-2 min-w-0">
            <HeartHandshake
              className="size-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <span className="truncate font-display text-xs font-bold sm:text-sm">
              Paired Interactions · v1.1
            </span>
          </span>
          <span className="shrink-0 rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-extrabold text-primary">
            7 Pairs
          </span>
        </button>
      </div>

      {/* Scrollable Controls Body */}
      <ScrollArea
        className="min-h-0 flex-1"
        viewportClassName="px-3.5 py-3 sm:px-5 sm:py-4"
      >
        <div className="space-y-3.5 sm:space-y-4">
        {isPaired ? (
          <>
            <div data-clay-item className="space-y-2.5">
              {/* Partner Toggle: Milo vs Cuking */}
              <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-border bg-muted/40 p-1">
                <button
                  type="button"
                  onClick={() => onSelectPair('pet-head')}
                  aria-pressed={pairedPet === 'milo'}
                  className={`inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-extrabold transition-colors ${
                    pairedPet === 'milo'
                      ? 'bg-primary text-primary-foreground shadow-2xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <PawPrint className="size-3" aria-hidden="true" />
                  <span>Raka + Milo (4)</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSelectPair('feed-cuking')}
                  aria-pressed={pairedPet === 'cuking'}
                  className={`inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-extrabold transition-colors ${
                    pairedPet === 'cuking'
                      ? 'bg-primary text-primary-foreground shadow-2xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <PawPrint className="size-3" aria-hidden="true" />
                  <span>Raka + Cuking (3)</span>
                </button>
              </div>

              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground">
                  <Play className="size-3.5 text-primary" aria-hidden="true" />
                  {pairedPet === 'milo'
                    ? 'Dog Pairs (4)'
                    : 'Cat Pairs (3)'}
                </span>
                <button
                  type="button"
                  onClick={() => onSelectPair(activePair)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded text-xs font-bold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <RotateCcw className="size-3" aria-hidden="true" />
                  <span>Replay</span>
                </button>
              </div>

              <div className="space-y-2">
                {visiblePairs.map((pair) => {
                  const selected = activePair === pair.id;
                  return (
                    <button
                      key={pair.id}
                      type="button"
                      onClick={() => onSelectPair(pair.id)}
                      aria-pressed={selected}
                      className={`w-full cursor-pointer rounded-2xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                        selected
                          ? 'border-primary bg-primary/15 text-foreground shadow-2xs'
                          : 'border-border bg-card/85 text-foreground hover:bg-muted/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-sm font-bold">
                          {pair.label}
                        </span>
                        <span className="rounded-md border border-border bg-card px-1.5 py-0.5 font-mono text-[10px] font-semibold text-muted-foreground">
                          {pair.durationSec}s · 24 fps
                        </span>
                      </div>
                      <div className="mt-1 font-mono text-[11px] font-semibold text-primary">
                        {pair.humanClip} ↔ {pair.petClip}
                      </div>
                      <p className="mt-1 text-xs leading-snug text-muted-foreground">
                        {pair.summary}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div
              data-clay-item
              className="space-y-1.5 rounded-2xl border border-border bg-muted/35 p-3 text-xs leading-relaxed text-muted-foreground"
            >
              <div className="flex items-center gap-1.5 font-extrabold text-foreground">
                <HeartHandshake
                  className="size-3.5 text-primary"
                  aria-hidden="true"
                />
                <span>Synced via interactions.json v1.1</span>
              </div>
              <p>
                Both rigs sample from the same 24 fps clock using exact offsets,{' '}
                <span className="font-mono font-semibold text-foreground">
                  milo-clips.json
                </span>
                , and calibrated bowl &amp; ball trajectories.
              </p>
            </div>
          </>
        ) : (
        <>
        {/* Animation Clip Picker */}
        <div data-clay-item className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground">
              <Play className="size-3.5 text-primary" aria-hidden="true" />
              Animations ({allClips.length} Clips)
            </span>
            <button
              type="button"
              onClick={() => setShowAllClips((prev) => !prev)}
              className="inline-flex cursor-pointer items-center gap-1 rounded text-xs font-bold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span>{showAllClips ? 'Show Less' : `All ${allClips.length}`}</span>
              {showAllClips ? (
                <ChevronUp className="size-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="size-3.5" aria-hidden="true" />
              )}
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {visibleClips.map((clip) => {
              const active = activeClip === clip;
              const hasBowl = isPet && (clip === 'Eat' || clip === 'Drink');
              return (
                <button
                  key={clip}
                  type="button"
                  onClick={() => onSelectClip(clip)}
                  aria-pressed={active}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    active
                      ? 'bg-primary text-primary-foreground shadow-2xs'
                      : 'bg-muted text-foreground hover:bg-accent'
                  }`}
                >
                  <span>{clip.replace(/_/g, ' ')}</span>
                  {hasBowl ? (
                    <Utensils
                      className="size-3 opacity-80"
                      aria-hidden="true"
                    />
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>

        {/* Facial Expressions */}
        <div data-clay-item className="space-y-2 border-t border-border/60 pt-3.5">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground">
            <Smile className="size-3.5 text-primary" aria-hidden="true" />
            {isPet
              ? 'Expression Presets (10)'
              : 'Synced Facial Morphs (12)'}
          </span>
          <div className="flex flex-wrap gap-1.5">
            {isPet
              ? PET_EXPRESSION_PRESETS.map((preset) => {
                  const active = activeExpression === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onSelectExpression(preset.id)}
                      aria-pressed={active}
                      className={`cursor-pointer rounded-xl px-2.5 py-1 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                        active
                          ? 'bg-primary text-primary-foreground shadow-2xs'
                          : 'bg-muted text-foreground hover:bg-accent'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })
              : (['Neutral', ...FACIAL_EXPRESSIONS] as const).map((expr) => {
                  const active = activeExpression === expr;
                  return (
                    <button
                      key={expr}
                      type="button"
                      onClick={() => onSelectExpression(expr)}
                      aria-pressed={active}
                      className={`cursor-pointer rounded-xl px-2.5 py-1 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                        active
                          ? 'bg-primary text-primary-foreground shadow-2xs'
                          : 'bg-muted text-foreground hover:bg-accent'
                      }`}
                    >
                      {expr.replace(/_/g, ' ')}
                    </button>
                  );
                })}
          </div>
        </div>

        {/* Human Sweater Swatches OR Pet Bowl & Material Note */}
        {isPet ? (
          <div
            data-clay-item
            className="space-y-1.5 rounded-2xl border border-border bg-muted/35 p-3 text-xs leading-relaxed text-muted-foreground"
          >
            <div className="flex items-center gap-1.5 font-extrabold text-foreground">
              <Utensils className="size-3.5 text-primary" aria-hidden="true" />
              <span>Feeding Bowls via interactions.json</span>
            </div>
            <p>
              Select <span className="font-mono font-semibold text-foreground">Eat</span> or{' '}
              <span className="font-mono font-semibold text-foreground">Drink</span> to spawn the matching food or water bowl at this pet&apos;s exact calibrated position and scale.
            </p>
          </div>
        ) : (
          <div
            data-clay-item
            className="space-y-2 border-t border-border/60 pt-3.5"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground">
                <Palette className="size-3.5 text-primary" aria-hidden="true" />
                Sweater Color (No UVs)
              </span>
              <button
                type="button"
                onClick={() => onSelectSwatch(null)}
                className="inline-flex cursor-pointer items-center gap-1 rounded text-xs font-bold text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <RotateCcw className="size-3" aria-hidden="true" />
                <span>Reset</span>
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {SWEATER_SWATCHES.map((swatch) => {
                const active = activeSwatchId === swatch.id;
                return (
                  <button
                    key={swatch.id}
                    type="button"
                    onClick={() => onSelectSwatch(swatch)}
                    aria-label={`Recolor sweater to ${swatch.label}`}
                    aria-pressed={active}
                    title={swatch.label}
                    className={`size-8 cursor-pointer rounded-full border-2 transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      active
                        ? 'scale-110 border-foreground ring-2 ring-primary/40'
                        : 'border-card'
                    }`}
                    style={{ backgroundColor: swatch.sweaterHex }}
                  />
                );
              })}
            </div>
          </div>
        )}
        </>
        )}
        </div>
      </ScrollArea>

      {/* Pinned Conversion CTA Footer */}
      <div className="shrink-0 space-y-1.5 border-t border-border/80 bg-muted/30 px-3.5 py-2.5 sm:space-y-2 sm:px-5 sm:py-3.5">
        <p className="hidden text-xs font-semibold text-muted-foreground sm:block">
          {isPaired
            ? 'Paired animations work across Cozy & Friends v1.1 + Cozy & Pets:'
            : isPet
              ? 'Download Milo free (.glb + .fbx) or grab all 8 Cozy & Pets:'
              : 'Download Raka free (.glb + .fbx) to test in your own project:'}
        </p>
        {isPaired ? (
          <div className="grid grid-cols-2 gap-2">
            <a
              href={STUDIO_LINKS.gumroadUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="cozy-tactile-btn inline-flex min-h-9 items-center justify-center gap-1.5 rounded-xl bg-primary px-3 py-1.5 text-xs font-extrabold text-primary-foreground shadow-xs sm:min-h-10 sm:py-2"
            >
              <span>Vol. 01 Friends</span>
              <ExternalLink className="size-3.5" aria-hidden="true" />
            </a>
            <a
              href={STUDIO_LINKS.petsGumroadUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="cozy-tactile-btn inline-flex min-h-9 items-center justify-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-extrabold text-foreground hover:bg-muted sm:min-h-10 sm:py-2"
            >
              <span>Vol. 02 Pets</span>
              <ExternalLink className="size-3.5" aria-hidden="true" />
            </a>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <a
              href={gumroadHref}
              target="_blank"
              rel="noopener noreferrer"
              className="cozy-tactile-btn inline-flex min-h-9 items-center justify-center gap-1.5 rounded-xl bg-primary px-3 py-1.5 text-xs font-extrabold text-primary-foreground shadow-xs sm:min-h-10 sm:py-2"
            >
              <span>Get on Gumroad</span>
              <ExternalLink className="size-3.5" aria-hidden="true" />
            </a>
            <a
              href={itchHref}
              target="_blank"
              rel="noopener noreferrer"
              className="cozy-tactile-btn inline-flex min-h-9 items-center justify-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-extrabold text-foreground hover:bg-muted sm:min-h-10 sm:py-2"
            >
              <span>Get on itch.io</span>
              <ExternalLink className="size-3.5" aria-hidden="true" />
            </a>
          </div>
        )}
      </div>
    </aside>
  );
}
