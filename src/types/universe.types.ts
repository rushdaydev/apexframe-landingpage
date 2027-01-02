export type ThemeMood = 'day' | 'night';

export type ModalId = 'packs' | 'cast' | 'free-raka' | 'studio';

export type CharacterId = 'raka' | 'lila';

export type PetId = 'milo' | 'cuking';

export type PairedInteractionId =
  | 'pet-head'
  | 'shake-paw'
  | 'feed-pet'
  | 'throw-ball'
  | 'chat-cuking'
  | 'feed-cuking'
  | 'play-cuking';

export type LabSubjectId = CharacterId | PetId | 'paired';

export type PetSpecies = 'dog' | 'cat';

export type HotspotId =
  | 'Sign_Packs'
  | 'Sign_Cast'
  | 'Sign_Free'
  | 'Sign_Studio'
  | 'Prop_DeskLamp'
  | 'Prop_CoffeeMug'
  | 'Character_Raka'
  | 'Character_Lila'
  | 'Pet_Milo'
  | 'Pet_Cuking';

export type DecorativePropId =
  | 'Prop_Headphones'
  | 'Prop_WallClock'
  | 'Prop_ShelfBooks'
  | 'Prop_BobaCup'
  | 'Prop_Fishbowl'
  | 'Prop_FloorPlant'
  | 'Prop_DeskChair';

export type HoverTargetId = HotspotId | DecorativePropId;

export type HotspotAction =
  | { kind: 'modal'; modal: ModalId; section?: 'vol1' | 'vol2' }
  | { kind: 'character'; characterId: LabSubjectId }
  | { kind: 'toggle-mood' }
  | { kind: 'coffee-steam' };

export type CharacterCategory = 'family' | 'workplace';

export type CharacterAgeTier = 'teen' | 'adult' | 'senior' | 'elder';

export type RosterCharacter = {
  id: string;
  name: string;
  role: string;
  heightMeters: number;
  ageTier: CharacterAgeTier;
  category: CharacterCategory;
  signatureClip?: string;
  accessoryMorph?: string;
  inFreeSample?: boolean;
};

export type PetRosterEntry = {
  id: string;
  name: string;
  breed: string;
  species: PetSpecies;
  rigName: 'RIG_CozyCanine' | 'RIG_CozyFeline';
  heightMeters: number;
  triangles: string;
  materials: number;
  glbSizeMb: string;
  inFreeSample?: boolean;
};

export type PetExpressionPreset = {
  id: string;
  label: string;
  weights: Readonly<Record<string, number>>;
};

export type PackEdition = {
  id: 'free-sample' | 'full-pack' | 'pro-blender';
  name: string;
  priceLabel: string;
  priceNumeric: number;
  perCharNote?: string;
  badge?: string;
  highlighted?: boolean;
  fileSize: string;
  formats: string[];
  summary: string;
  features: string[];
  licenseNote: string;
};

export type UniverseVolume = {
  id: 'cozy-and-friends' | 'cozy-and-pets';
  volumeNumber: string;
  title: string;
  subtitle: string;
  status: 'released' | 'in-development';
  statusLabel: string;
  description: string;
  highlights: string[];
  gumroadUrl?: string;
  itchUrl?: string;
  previewImage?: string;
};

export type RecolorSwatch = {
  id: string;
  label: string;
  sweaterHex: string;
  ribHex: string;
};

export type StudioFaqItem = {
  id: string;
  question: string;
  answer: string;
};

export type Result<T, E = string> =
  | { data: T; error: null }
  | { data: null; error: E };
