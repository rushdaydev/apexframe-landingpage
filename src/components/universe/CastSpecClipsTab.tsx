import {
  EVERYDAY_ANIMATIONS,
  FACIAL_EXPRESSIONS,
  HAND_MORPHS,
  JOB_ANIMATIONS,
  PET_CAT_ANIMATIONS,
  PET_DOG_ANIMATIONS,
  PET_EXPRESSION_PRESETS,
  PET_MORPH_TARGETS,
  PET_SHARED_ANIMATIONS,
} from '@/data/cozyCatalog';

type CastSpecClipsTabProps = {
  volume: 'vol1' | 'vol2';
};

function ChipGroup({
  title,
  badge,
  items,
}: {
  title: string;
  badge?: string;
  items: readonly string[];
}) {
  return (
    <div className="space-y-2.5 rounded-2xl border border-border bg-muted/30 p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="font-display text-sm font-bold text-foreground">
          {title}
        </span>
        {badge ? (
          <span className="rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-bold text-accent-foreground">
            {badge}
          </span>
        ) : null}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {items.map((item) => (
          <span
            key={item}
            className="rounded-lg border border-border bg-card px-2.5 py-1 font-mono text-[11px] font-medium text-foreground"
          >
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}

export function CastSpecClipsTab({ volume }: CastSpecClipsTabProps) {
  if (volume === 'vol1') {
    return (
      <>
        <ChipGroup
          title="30 Everyday & Pet Interaction Clips"
          badge="All 24 Characters"
          items={EVERYDAY_ANIMATIONS}
        />
        <ChipGroup
          title="13 Looping 4s Occupation Clips"
          badge="14 Workplace Roles"
          items={JOB_ANIMATIONS}
        />
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <ChipGroup
            title="12 Synced Facial Expressions"
            items={FACIAL_EXPRESSIONS}
          />
          <ChipGroup
            title="6 Hand Pose Morphs (+ Pack_Off)"
            items={HAND_MORPHS}
          />
        </div>
      </>
    );
  }

  return (
    <>
      <ChipGroup
        title="25 Shared Pet Clips"
        badge="All 8 Pets"
        items={PET_SHARED_ANIMATIONS}
      />
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <ChipGroup title="5 Dog-Specific Clips" items={PET_DOG_ANIMATIONS} />
        <ChipGroup title="5 Cat-Specific Clips" items={PET_CAT_ANIMATIONS} />
      </div>
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <ChipGroup title="11 Facial Morph Targets" items={PET_MORPH_TARGETS} />
        <ChipGroup
          title="10 Expression Presets"
          items={PET_EXPRESSION_PRESETS.map((p) => p.label)}
        />
      </div>
    </>
  );
}
