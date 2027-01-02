import type {
  CharacterId,
  HotspotAction,
  HotspotId,
  PackEdition,
  PairedInteractionId,
  PetExpressionPreset,
  PetId,
  PetRosterEntry,
  PetSpecies,
  RecolorSwatch,
  RosterCharacter,
  StudioFaqItem,
  UniverseVolume,
} from '@/types/universe.types';

export const STUDIO_LINKS = {
  brandName: 'Cozy Universe',
  studioName: 'Rushday.dev Studio',
  umbrellaTitle: 'Cozy Universe by Rushday.dev',
  homepageUrl: 'https://rushday.dev/',
  gumroadUrl: 'https://rushdaydev.gumroad.com/l/cozy-and-friends',
  itchUrl: 'https://rushdaydev.itch.io/cozy-and-friends',
  petsGumroadUrl: 'https://rushdaydev.gumroad.com/l/cozy-and-pets',
  petsItchUrl: 'https://rushdaydev.itch.io/cozy-and-pets',
  itchProfileUrl: 'https://rushdaydev.itch.io/',
  youtubeUrl: 'https://www.youtube.com/@rushdaydev',
  twitterUrl: 'https://x.com/rushdaydev',
  email: 'hi@rushday.dev',
  mailtoUrl: 'mailto:hi@rushday.dev?subject=Cozy%20Universe%203D%20Asset%20Inquiry',
} as const;

export const ENGINE_BADGES = [
  { id: 'threejs', label: 'Three.js / WebGL', format: '.glb' },
  { id: 'blender', label: 'Blender 5.3+', format: '.blend / .glb' },
  { id: 'unity', label: 'Unity', format: '.fbx' },
  { id: 'godot', label: 'Godot 4', format: '.glb' },
  { id: 'unreal', label: 'Unreal Engine', format: '.fbx' },
] as const;

export const THREEJS_QUICKSTART_SNIPPET = `import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const gltf = await new GLTFLoader().loadAsync('/cozy-raka-student.glb');
scene.add(gltf.scene);

const mixer = new THREE.AnimationMixer(gltf.scene);
mixer.clipAction(gltf.animations.find((c) => c.name === 'Wave')).play();`;

export const THREEJS_PETS_QUICKSTART_SNIPPET = `import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const petRoot = new THREE.Group();
const milo = await new GLTFLoader().loadAsync('/cozy-milo-golden-retriever.glb');
const bowl = await new GLTFLoader().loadAsync('/cozy-water-bowl.glb');

bowl.scene.position.set(0, 0, 0.319);
bowl.scene.scale.set(1.117, 0.998, 1.117);
petRoot.add(milo.scene, bowl.scene);
scene.add(petRoot);

const mixer = new THREE.AnimationMixer(milo.scene);
mixer.clipAction(milo.animations.find((c) => c.name === 'Drink')).play();`;

export const UNIVERSE_VOLUMES: readonly UniverseVolume[] = [
  {
    id: 'cozy-and-friends',
    volumeNumber: 'Vol. 01',
    title: 'Cozy & Friends',
    subtitle: '24 Animated 3D Characters on One Rig',
    status: 'released',
    statusLabel: 'Released Now',
    description:
      '24 clay-style characters who share one 23-bone rig, so you can swap any model in code without retargeting. Each one includes 12 synced facial expressions, 6 hand poses, and 26 everyday clips across four heights (1.40 m to 1.78 m).',
    highlights: [
      '24 characters across 4 heights (8 family + 16 workplace roles)',
      '39 baked 24 fps clips (26 everyday + 13 looping job clips)',
      '1.55–1.66 MB per animated .glb (11.5k–14.7k tris)',
      '21–31 named solid PBR slots for direct recoloring in Three.js',
    ],
    gumroadUrl: STUDIO_LINKS.gumroadUrl,
    itchUrl: STUDIO_LINKS.itchUrl,
    previewImage: '/images/cozy-room-day.webp',
  },
  {
    id: 'cozy-and-pets',
    volumeNumber: 'Vol. 02',
    title: 'Cozy & Pets',
    subtitle: '8 Rigged Dogs & Cats with Feeding Bowls',
    status: 'released',
    statusLabel: 'Released Now',
    description:
      'Four dogs and four cats scaled to match Cozy & Friends (0.35 m to 0.49 m). Every pet ships with a 42-joint rig, 30 baked clips, 10 expression presets, and exact food/water bowl placement metadata for Three.js and AI coding workflows.',
    highlights: [
      '8 pets (4 dogs + 4 cats) on 42-joint rigs with 6 attachment sockets',
      '30 baked 24 fps clips per pet (25 shared + 5 dog/cat clips, 35 unique)',
      'Food & water bowls with per-pet placement and contact timing JSON',
      'AI-ready package with AGENTS.md, manifest.json, and animations.json',
    ],
    gumroadUrl: STUDIO_LINKS.petsGumroadUrl,
    itchUrl: STUDIO_LINKS.petsItchUrl,
    previewImage: '/images/cozy-pets-cover.webp',
  },
];

export const COZY_EDITIONS: readonly PackEdition[] = [
  {
    id: 'free-sample',
    name: 'Free Sample (Raka)',
    priceLabel: '$0',
    priceNumeric: 0,
    badge: 'Free Test Rig',
    fileSize: '2.54 MB',
    formats: ['.glb', '.fbx', 'TECHNICAL_SPEC.md'],
    summary:
      'Load Raka into your own Three.js, Blender, Godot, or Unity scene first. Check the 23-bone rig, 26 clips, 12 expressions, and color slots before spending a cent.',
    features: [
      '1 complete character (Raka, Student · 1.40 m)',
      'All 26 everyday clips, 12 facial morphs & 6 hand poses',
      'Personal and commercial license (credit appreciated)',
    ],
    licenseNote: 'Personal + commercial license',
  },
  {
    id: 'full-pack',
    name: 'Full Pack',
    priceLabel: '$29',
    priceNumeric: 29,
    perCharNote: '~$1.21 / character',
    badge: 'For Devs & Creators',
    highlighted: true,
    fileSize: '64.96 MB',
    formats: ['.glb', '.fbx', 'Preview Sheets', 'TECHNICAL_SPEC.md'],
    summary:
      'All 24 characters exported in .glb and .fbx for Three.js videos, indie games, and browser scenes.',
    features: [
      'All 24 rigged characters across 4 heights (1.40–1.78 m)',
      '39 baked 24 fps clips (26 everyday + 13 occupation loops)',
      'Royalty-free commercial license (solo or team up to 10 seats)',
    ],
    licenseNote: 'Commercial up to 10 seats',
  },
  {
    id: 'pro-blender',
    name: 'Pro Blender Edition',
    priceLabel: '$49',
    priceNumeric: 49,
    perCharNote: '~$2.04 / character',
    badge: 'For Blender Animators',
    fileSize: '123.88 MB',
    formats: ['.glb', '.fbx', '.blend (5.3+)', 'TECHNICAL_SPEC.md'],
    summary:
      'Adds all 24 clean Blender 5.3 (.blend) source files so you can tweak poses, edit NLA tracks, and key facial sliders directly.',
    features: [
      'Everything in Full Pack (24 .glb + 24 .fbx)',
      '24 Blender 5.3+ (.blend) source files with NLA tracks',
      'Timeline markers and facial sliders set up for custom edits',
    ],
    licenseNote: 'Commercial up to 10 seats',
  },
];

export const COZY_PETS_EDITIONS: readonly PackEdition[] = [
  {
    id: 'free-sample',
    name: 'Free Sample (Milo)',
    priceLabel: '$0',
    priceNumeric: 0,
    badge: 'Try the Quality',
    fileSize: '4.00 MB',
    formats: ['.glb', '.fbx', 'README.md'],
    summary:
      'Test Milo the golden retriever with all 30 clips, 42-joint rig, and 11 facial morph targets in your own Three.js or Blender project.',
    features: [
      'Milo (Golden Retriever · 0.49 m) in .glb and .fbx',
      'All 30 baked 24 fps animations & 10 expression presets',
      'Personal and commercial license (credit optional)',
    ],
    licenseNote: 'Personal + commercial license',
  },
  {
    id: 'full-pack',
    name: 'Full Pack (8 Pets)',
    priceLabel: '$29',
    priceNumeric: 29,
    perCharNote: '~$3.63 / pet',
    badge: 'Build with AI',
    highlighted: true,
    fileSize: '40.0 MB',
    formats: ['.glb', '.fbx', '2 Bowls', 'AGENTS.md + JSON'],
    summary:
      'All 8 rigged dogs and cats, food and water bowls, per-pet placement JSON, and AI integration catalogs.',
    features: [
      'All 8 pets (4 dogs + 4 cats) with 30 clips each (240 clips total)',
      'Food & water bowl .glb props + interactions.json timing data',
      'AGENTS.md, manifest.json, animations.json & commercial license (10 seats)',
    ],
    licenseNote: 'Commercial up to 10 seats',
  },
  {
    id: 'pro-blender',
    name: 'Pro Blender Edition',
    priceLabel: '$49',
    priceNumeric: 49,
    perCharNote: '~$6.13 / pet',
    badge: 'Create & Customize',
    fileSize: '63.7 MB',
    formats: ['.glb', '.fbx', '.blend (5.3+)', 'AGENTS.md + JSON'],
    summary:
      'Everything in Full Pack plus all 8 clean Blender 5.3+ (.blend) rigs with NLA tracks and facial custom properties.',
    features: [
      'Everything in Full Pack (8 .glb + 8 .fbx + bowls + AI catalogs)',
      '8 editable Blender 5.3+ (.blend) source rigs with NLA tracks',
      'Facial sliders and Contacts bone collection ready for custom edits',
    ],
    licenseNote: 'Commercial up to 10 seats',
  },
];

export const CHARACTER_ROSTER: readonly RosterCharacter[] = [
  // Family & Everyday (8)
  { id: 'raka', name: 'Raka', role: 'Student', heightMeters: 1.4, ageTier: 'teen', category: 'family', inFreeSample: true },
  { id: 'lila', name: 'Lila', role: 'Student', heightMeters: 1.4, ageTier: 'teen', category: 'family' },
  { id: 'bimo', name: 'Bimo', role: 'Barista', heightMeters: 1.4, ageTier: 'teen', category: 'family' },
  { id: 'nara', name: 'Nara', role: 'Explorer', heightMeters: 1.4, ageTier: 'teen', category: 'family', accessoryMorph: 'Pack_Off' },
  { id: 'arga', name: 'Arga', role: 'Father', heightMeters: 1.76, ageTier: 'adult', category: 'family' },
  { id: 'maya', name: 'Maya', role: 'Mother', heightMeters: 1.65, ageTier: 'adult', category: 'family' },
  { id: 'hadi', name: 'Hadi', role: 'Grandfather', heightMeters: 1.69, ageTier: 'elder', category: 'family' },
  { id: 'ratna', name: 'Ratna', role: 'Grandmother', heightMeters: 1.57, ageTier: 'elder', category: 'family' },

  // Workplace Occupations (16)
  { id: 'dina', name: 'Dina', role: 'Waitress', heightMeters: 1.53, ageTier: 'adult', category: 'workplace', signatureClip: 'Serve_Tray' },
  { id: 'fajar', name: 'Fajar', role: 'Courier', heightMeters: 1.54, ageTier: 'adult', category: 'workplace', signatureClip: 'Carry_Parcel', accessoryMorph: 'Pack_Off' },
  { id: 'putri', name: 'Putri', role: 'Clinic Nurse', heightMeters: 1.56, ageTier: 'adult', category: 'workplace', signatureClip: 'Write_Notes' },
  { id: 'reno', name: 'Reno', role: 'Auto Mechanic', heightMeters: 1.58, ageTier: 'adult', category: 'workplace', signatureClip: 'Wrench_Work' },
  { id: 'tuti', name: 'Tuti', role: 'Landlord / Neighbor', heightMeters: 1.61, ageTier: 'senior', category: 'workplace' },
  { id: 'sari', name: 'Sari', role: 'Office Worker / HR', heightMeters: 1.62, ageTier: 'adult', category: 'workplace' },
  { id: 'wulan', name: 'Wulan', role: 'Teacher / Lecturer', heightMeters: 1.64, ageTier: 'adult', category: 'workplace', signatureClip: 'Teach_Board' },
  { id: 'nadia', name: 'Nadia', role: 'Doctor / Medic', heightMeters: 1.65, ageTier: 'adult', category: 'workplace', signatureClip: 'Write_Notes' },
  { id: 'yuda', name: 'Yuda', role: 'Office / Banker-Sales', heightMeters: 1.66, ageTier: 'adult', category: 'workplace', signatureClip: 'Present_Offer' },
  { id: 'bagas', name: 'Bagas', role: 'Chef', heightMeters: 1.68, ageTier: 'adult', category: 'workplace', signatureClip: 'Cook_Stir' },
  { id: 'dimas', name: 'Dimas', role: 'Architect', heightMeters: 1.7, ageTier: 'adult', category: 'workplace', signatureClip: 'Sketch_Plan', accessoryMorph: 'Pack_Off' },
  { id: 'karno', name: 'Karno', role: 'Gardener / Farmer', heightMeters: 1.71, ageTier: 'adult', category: 'workplace', signatureClip: 'Water_Tend' },
  { id: 'budi', name: 'Budi', role: 'Technician / Contractor', heightMeters: 1.72, ageTier: 'adult', category: 'workplace', signatureClip: 'Inspect_Measure' },
  { id: 'hendro', name: 'Hendro', role: 'Security Guard', heightMeters: 1.74, ageTier: 'adult', category: 'workplace', signatureClip: 'Salute_Guard' },
  { id: 'reza', name: 'Reza', role: 'Police Officer', heightMeters: 1.75, ageTier: 'adult', category: 'workplace', signatureClip: 'Traffic_Stop' },
  { id: 'darma', name: 'Darma', role: 'Boss / Executive', heightMeters: 1.78, ageTier: 'adult', category: 'workplace', signatureClip: 'Check_Watch' },
];

export const PET_ROSTER: readonly PetRosterEntry[] = [
  // Dogs (4)
  { id: 'milo', name: 'Milo', breed: 'Golden Retriever', species: 'dog', rigName: 'RIG_CozyCanine', heightMeters: 0.49, triangles: '34,390', materials: 17, glbSizeMb: '2.72 MB', inFreeSample: true },
  { id: 'mochi', name: 'Mochi', breed: 'Corgi', species: 'dog', rigName: 'RIG_CozyCanine', heightMeters: 0.385, triangles: '34,388', materials: 15, glbSizeMb: '2.72 MB' },
  { id: 'bruno', name: 'Bruno', breed: 'Beagle', species: 'dog', rigName: 'RIG_CozyCanine', heightMeters: 0.455, triangles: '34,392', materials: 15, glbSizeMb: '2.71 MB' },
  { id: 'coco', name: 'Coco', breed: 'Poodle', species: 'dog', rigName: 'RIG_CozyCanine', heightMeters: 0.42, triangles: '34,390', materials: 15, glbSizeMb: '2.71 MB' },
  // Cats (4)
  { id: 'oyen', name: 'Oyen', breed: 'Orange Tabby', species: 'cat', rigName: 'RIG_CozyFeline', heightMeters: 0.35, triangles: '34,944', materials: 17, glbSizeMb: '3.84 MB' },
  { id: 'luna', name: 'Luna', breed: 'British Shorthair', species: 'cat', rigName: 'RIG_CozyFeline', heightMeters: 0.385, triangles: '34,944', materials: 16, glbSizeMb: '3.57 MB' },
  { id: 'cuking', name: 'Cuking', breed: 'Calico Cat', species: 'cat', rigName: 'RIG_CozyFeline', heightMeters: 0.35, triangles: '34,696', materials: 18, glbSizeMb: '3.71 MB' },
  { id: 'snowy', name: 'Snowy', breed: 'Persian Cat', species: 'cat', rigName: 'RIG_CozyFeline', heightMeters: 0.385, triangles: '34,944', materials: 16, glbSizeMb: '3.58 MB' },
];

export const EVERYDAY_ANIMATIONS = [
  'Idle',
  'Walk',
  'Run',
  'Walk_Forward',
  'Run_Forward',
  'Wave',
  'Talk',
  'Explain',
  'Nod',
  'ShakeHead',
  'LookAround',
  'Think',
  'Bow',
  'Jump',
  'Celebrate',
  'Sit_Idle',
  'Sit_Talk',
  'Sleep_LieDown',
  'Point',
  'Arms_Crossed',
  'Shrug',
  'Scold_Angry',
  'Shock_StepBack',
  'Look_Phone',
  'Sip_Coffee',
  'Sit_Type',
  'Pet_Head',
  'Shake_Paw',
  'Throw_Ball',
  'Feed_Pet',
] as const;

export const FEATURED_LAB_ANIMATIONS = [
  'Idle',
  'Wave',
  'Pet_Head',
  'Shake_Paw',
  'Feed_Pet',
  'Throw_Ball',
  'Sip_Coffee',
  'Sit_Idle',
  'Sit_Type',
  'Look_Phone',
  'Celebrate',
  'Sleep_LieDown',
] as const;

export const JOB_ANIMATIONS = [
  'Serve_Tray',
  'Carry_Parcel',
  'Write_Notes',
  'Wrench_Work',
  'Teach_Board',
  'Present_Offer',
  'Cook_Stir',
  'Sketch_Plan',
  'Water_Tend',
  'Inspect_Measure',
  'Salute_Guard',
  'Traffic_Stop',
  'Check_Watch',
] as const;

export const PET_SHARED_ANIMATIONS = [
  'Idle',
  'Walk',
  'Run',
  'Turn_Left',
  'Turn_Right',
  'Jump',
  'Sit_Down',
  'Sit_Idle',
  'Stand_Up',
  'Lie_Down',
  'Lie_Idle',
  'Sleep',
  'Wake_Up',
  'Get_Up',
  'Stretch',
  'Look_Up',
  'Head_Tilt',
  'Sniff',
  'Eat',
  'Drink',
  'Play',
  'Scratch',
  'Shake_Body',
  'Startle',
  'Back_Step',
] as const;

export const PET_DOG_ANIMATIONS = [
  'Bark',
  'Wag_Tail',
  'Beg',
  'Fetch',
  'Paw',
] as const;

export const PET_CAT_ANIMATIONS = [
  'Meow',
  'Groom',
  'Pounce',
  'Knead',
  'Tail_Flick',
] as const;

export const PET_FEATURED_LAB_ANIMATIONS: Record<PetSpecies, readonly string[]> = {
  dog: [
    'Idle',
    'Wag_Tail',
    'Bark',
    'Sit_Idle',
    'Paw',
    'Beg',
    'Eat',
    'Drink',
    'Play',
    'Head_Tilt',
    'Jump',
    'Sleep',
  ],
  cat: [
    'Idle',
    'Meow',
    'Groom',
    'Sit_Idle',
    'Knead',
    'Pounce',
    'Eat',
    'Drink',
    'Tail_Flick',
    'Head_Tilt',
    'Stretch',
    'Sleep',
  ],
};

export const FACIAL_EXPRESSIONS = [
  'Blink',
  'Smile_Happy',
  'Talk_Open',
  'Surprised',
  'Concerned',
  'Angry',
  'Smirk',
  'Skeptical',
  'Sad_Disappointed',
  'Laugh_Big',
  'Tired_Stressed',
  'Sleep_Closed',
] as const;

export const PET_MORPH_TARGETS = [
  'Blink',
  'Smile_Happy',
  'Pet_Curious',
  'Sad_Disappointed',
  'Surprised',
  'Sleep_Closed',
  'Pet_Pant',
  'Concerned',
  'Pet_Fear',
  'Angry',
  'Tired_Stressed',
] as const;

export const PET_EXPRESSION_PRESETS: readonly PetExpressionPreset[] = [
  { id: 'Neutral', label: 'Neutral', weights: {} },
  { id: 'Happy', label: 'Happy', weights: { Smile_Happy: 0.85, Pet_Pant: 0.65 } },
  { id: 'Curious', label: 'Curious', weights: { Pet_Curious: 0.8 } },
  { id: 'Sad', label: 'Sad', weights: { Sad_Disappointed: 0.8 } },
  { id: 'Surprised', label: 'Surprised', weights: { Surprised: 0.9 } },
  { id: 'Asleep', label: 'Asleep', weights: { Sleep_Closed: 1.0 } },
  { id: 'Worried', label: 'Worried', weights: { Concerned: 0.6 } },
  { id: 'Scared', label: 'Scared', weights: { Pet_Fear: 0.85 } },
  { id: 'Annoyed', label: 'Annoyed', weights: { Angry: 0.65 } },
  { id: 'Sleepy', label: 'Sleepy', weights: { Tired_Stressed: 0.7 } },
];

export const HAND_MORPHS = [
  'Hand_Point',
  'Hand_Grip',
  'Hand_Phone',
  'Type_L',
  'Type_R',
  'Hand_Type',
] as const;

export const SOCKET_BONES = ['Hand.L', 'Hand.R', 'Head', 'Spine2'] as const;

export const PET_SOCKET_BONES = [
  'CollarAnchor',
  'HeadPet',
  'NoseTip',
  'MouthGrip',
  'PawContact.L',
  'PawContact.R',
] as const;

export const SWEATER_SWATCHES: readonly RecolorSwatch[] = [
  { id: 'terracotta', label: 'Clay Terracotta', sweaterHex: '#C96348', ribHex: '#A84830' },
  { id: 'matcha', label: 'Matcha Sage', sweaterHex: '#5F8D6B', ribHex: '#466D51' },
  { id: 'lavender', label: 'Soft Lavender', sweaterHex: '#9378B8', ribHex: '#735898' },
  { id: 'mustard', label: 'Honey Mustard', sweaterHex: '#D8963A', ribHex: '#B37522' },
  { id: 'berry', label: 'Warm Berry', sweaterHex: '#BD5D7B', ribHex: '#96425D' },
  { id: 'denim', label: 'Cozy Denim', sweaterHex: '#5A7DA1', ribHex: '#416080' },
];

export const SHOWCASE_CHARACTERS: Record<
  CharacterId,
  {
    id: CharacterId;
    name: string;
    role: string;
    badge: string;
    modelUrl: string;
    defaultClip: string;
  }
> = {
  raka: {
    id: 'raka',
    name: 'Raka',
    role: 'Student · 1.40 m',
    badge: 'Free $0 Sample',
    modelUrl: '/models/cafe/cozy-raka-student.glb',
    defaultClip: 'Idle',
  },
  lila: {
    id: 'lila',
    name: 'Lila',
    role: 'Student · 1.40 m',
    badge: 'Vol. 01 Cast',
    modelUrl: '/models/cafe/cozy-lila-student.glb',
    defaultClip: 'Sit_Type',
  },
};

export const SHOWCASE_PETS: Record<
  PetId,
  {
    id: PetId;
    name: string;
    breed: string;
    role: string;
    species: PetSpecies;
    badge: string;
    modelUrl: string;
    defaultClip: string;
  }
> = {
  milo: {
    id: 'milo',
    name: 'Milo',
    breed: 'Golden Retriever',
    role: 'Golden Retriever · 0.49 m',
    species: 'dog',
    badge: 'Free $0 Pet',
    modelUrl: '/models/pets/cozy-milo-golden-retriever.glb',
    defaultClip: 'Idle',
  },
  cuking: {
    id: 'cuking',
    name: 'Cuking',
    breed: 'Calico Cat',
    role: 'Calico Cat · 0.35 m',
    species: 'cat',
    badge: 'Vol. 02 Cast',
    modelUrl: '/models/pets/cozy-cuking-calico-cat.glb',
    defaultClip: 'Sit_Idle',
  },
};

export const PAIRED_INTERACTIONS: readonly {
  id: PairedInteractionId;
  petId: PetId;
  label: string;
  humanClip: string;
  petClip: string;
  durationSec: number;
  summary: string;
}[] = [
  {
    id: 'pet-head',
    petId: 'milo',
    label: 'Pet Head',
    humanClip: 'Pet_Head',
    petClip: 'Receive_Pet',
    durationSec: 4,
    summary: 'Raka strokes Milo on the crown with synced head leans.',
  },
  {
    id: 'shake-paw',
    petId: 'milo',
    label: 'Shake Paw',
    humanClip: 'Shake_Paw',
    petClip: 'Give_Paw',
    durationSec: 4,
    summary: 'Exact Hand.L to PawContact.R handshake at peak frame.',
  },
  {
    id: 'feed-pet',
    petId: 'milo',
    label: 'Feed Milo',
    humanClip: 'Feed_Pet',
    petClip: 'Idle → Eat',
    durationSec: 4,
    summary: 'Raka slides the food bowl in (f33–47), then Milo eats (f48).',
  },
  {
    id: 'throw-ball',
    petId: 'milo',
    label: 'Throw Ball',
    humanClip: 'Throw_Ball',
    petClip: 'Chase_Ball',
    durationSec: 5,
    summary: 'Parabolic 3-bounce throw with Milo chasing and catching the ball.',
  },
  {
    id: 'feed-cuking',
    petId: 'cuking',
    label: 'Feed Cuking',
    humanClip: 'Feed_Pet',
    petClip: 'Idle → Eat',
    durationSec: 4,
    summary: 'Calibrated cat bowl slides in (f33–47), then Cuking eats (f48).',
  },
  {
    id: 'chat-cuking',
    petId: 'cuking',
    label: 'Cozy Knead',
    humanClip: 'Talk',
    petClip: 'Knead',
    durationSec: 4,
    summary: 'Raka chats warmly with Cuking while she happily kneads.',
  },
  {
    id: 'play-cuking',
    petId: 'cuking',
    label: 'Play with Cuking',
    humanClip: 'Wave',
    petClip: 'Pounce',
    durationSec: 3,
    summary: 'Raka waves and cheers while Cuking playfully pounces back.',
  },
] as const;

export const HOTSPOT_CONFIG: Record<
  HotspotId,
  { tooltip: string; action: HotspotAction }
> = {
  Sign_Packs: {
    tooltip: 'Browse packs and editions (Vol. 01 & Vol. 02)',
    action: { kind: 'modal', modal: 'packs', section: 'vol1' },
  },
  Sign_Cast: {
    tooltip: 'See all 24 characters, 8 pets, clips, and Three.js specs',
    action: { kind: 'modal', modal: 'cast' },
  },
  Sign_Free: {
    tooltip: 'Download Raka & Milo free ($0 samples)',
    action: { kind: 'modal', modal: 'free-raka' },
  },
  Sign_Studio: {
    tooltip: 'About Rushday.dev and licensing FAQ',
    action: { kind: 'modal', modal: 'studio' },
  },
  Prop_DeskLamp: {
    tooltip: 'Click lamp to switch Day / Night',
    action: { kind: 'toggle-mood' },
  },
  Prop_CoffeeMug: {
    tooltip: 'Click mug for extra steam',
    action: { kind: 'coffee-steam' },
  },
  Character_Raka: {
    tooltip: 'Click Raka to test 26 clips, expressions, and colors',
    action: { kind: 'character', characterId: 'raka' },
  },
  Character_Lila: {
    tooltip: 'Click Lila to test 26 clips, expressions, and colors',
    action: { kind: 'character', characterId: 'lila' },
  },
  Pet_Milo: {
    tooltip: 'Click Milo to test 30 clips, expressions, and feeding bowls',
    action: { kind: 'character', characterId: 'milo' },
  },
  Pet_Cuking: {
    tooltip: 'Click Cuking to test 30 clips, expressions, and feeding bowls',
    action: { kind: 'character', characterId: 'cuking' },
  },
};

export function resolveHotspotAction(hotspotId: HotspotId): HotspotAction {
  return HOTSPOT_CONFIG[hotspotId].action;
}

export const STUDIO_FAQS: readonly StudioFaqItem[] = [
  {
    id: 'commercial',
    question: 'Can I use these in commercial games, monetized YouTube videos, or client work?',
    answer:
      'Yes. Both Full Pack ($29) and Pro Blender Edition ($49) across Vol. 01 and Vol. 02 include a royalty-free commercial license for games, monetized YouTube videos, web apps, and client work (solo or teams up to 10 seats). You just cannot resell or redistribute the raw 3D files.',
  },
  {
    id: 'materials',
    question: 'Do the characters and pets have UV maps or PNG textures?',
    answer:
      'No. Every character (21–31 slots) and pet (15–18 slots) uses solid matte PBR material slots with no external image textures. That keeps .glb files compact and lets you recolor outfits or collars directly in Three.js, Unity, Godot, or Blender without touching UVs.',
  },
  {
    id: 'props',
    question: 'What props are included in Vol. 01 vs Vol. 02?',
    answer:
      'Vol. 01 ships with 24 animated characters and 4 documented socket bones (Hand.L, Hand.R, Head, Spine2) for your own props. Vol. 02 (Full and Pro) includes both food and water bowl .glb props along with interactions.json placement and contact timing for every pet.',
  },
  {
    id: 'production',
    question: 'How were the Cozy Universe assets made?',
    answer:
      'We build every mesh, rig, blendshape, and clip locally in Blender 5.3 with a Python (bpy) pipeline, then verify each export by hand in Blender and Three.js. We do not use generative 3D mesh or image AI tools.',
  },
];
