import type {
  CharacterId,
  HotspotAction,
  HotspotId,
  PackEdition,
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

export const UNIVERSE_VOLUMES: readonly UniverseVolume[] = [
  {
    id: 'cozy-and-friends',
    volumeNumber: 'Vol. 01',
    title: 'Cozy & Friends',
    subtitle: '24 Animated 3D Characters on One Rig',
    status: 'released',
    statusLabel: 'Released Now',
    description:
      'Build a full neighborhood and workplace cast in one consistent clay style without re-rigging a single skeleton. Every character shares one 23-bone rig, 12 synced facial expressions, 6 hand poses, and 26 everyday animations across four age tiers (1.40 m to 1.78 m).',
    highlights: [
      '24 characters across 4 age tiers (8 family + 16 workplace roles)',
      '39 baked 24 fps animations (26 everyday + 13 looping job clips)',
      '1.55–1.66 MB per animated .glb (11.5k–14.7k tris)',
      '21–31 named solid PBR slots for instant recoloring in Three.js',
    ],
    gumroadUrl: STUDIO_LINKS.gumroadUrl,
    itchUrl: STUDIO_LINKS.itchUrl,
    previewImage: '/images/cozy-room-day.png',
  },
  {
    id: 'cozy-and-pets',
    volumeNumber: 'Vol. 02',
    title: 'Cozy & Pets',
    subtitle: 'Companion Animals & Cozy Pet Props',
    status: 'in-development',
    statusLabel: 'In Development',
    description:
      'Matching clay-style companion pets, cozy beds, bowls, and playful animal animation loops crafted to the exact scale, shader finish, and Three.js-ready pipeline as Cozy & Friends.',
    highlights: [
      'Built to share proportions & clay warmth with Vol. 01 characters',
      'Lightweight animated .glb & .fbx for Three.js videos and cozy games',
      'Follow Rushday.dev Studio on itch.io or YouTube for launch alerts',
    ],
    previewImage: '/images/cozy-room-night.png',
  },
];

export const COZY_EDITIONS: readonly PackEdition[] = [
  {
    id: 'free-sample',
    name: 'Free Sample (Raka)',
    priceLabel: '$0',
    priceNumeric: 0,
    badge: 'Try Before You Buy',
    fileSize: '2.54 MB',
    formats: ['.glb', '.fbx', 'TECHNICAL_SPEC.md'],
    summary:
      'Download Raka free to verify the 23-bone rig, 12 facial expressions, 26 clips, and material recoloring directly inside your own Three.js, Blender, Godot, or Unity scene.',
    features: [
      '1 complete character (Raka, Student · 1.40 m)',
      'All 26 everyday clips, 12 facial morphs & 6 hand poses',
      'Personal + commercial license (attribution appreciated)',
    ],
    licenseNote: 'Personal + commercial license',
  },
  {
    id: 'full-pack',
    name: 'Full Pack',
    priceLabel: '$29',
    priceNumeric: 29,
    perCharNote: '~$1.21 / character',
    badge: 'Recommended for Devs',
    highlighted: true,
    fileSize: '64.96 MB',
    formats: ['.glb', '.fbx', 'Preview Sheets', 'TECHNICAL_SPEC.md'],
    summary:
      'Every character ready to drop into Three.js 3D storytelling videos, cozy indie games, and WebGL experiences.',
    features: [
      'All 24 rigged characters across 4 age tiers (1.40–1.78 m)',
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
    badge: 'Best for Animators',
    fileSize: '123.88 MB',
    formats: ['.glb', '.fbx', '.blend (5.3+)', 'TECHNICAL_SPEC.md'],
    summary:
      'Full source control for Blender animators and YouTube creators who want custom poses, NLA editing, and direct facial slider access.',
    features: [
      'Everything included in Full Pack (24 .glb + 24 .fbx)',
      '24 clean Blender 5.3+ (.blend) source files with NLA tracks',
      'Timeline markers & facial expression sliders ready to customize',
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
] as const;

export const FEATURED_LAB_ANIMATIONS = [
  'Idle',
  'Wave',
  'Explain',
  'Sip_Coffee',
  'Sit_Idle',
  'Sit_Type',
  'Look_Phone',
  'Jump',
  'Celebrate',
  'Talk',
  'Think',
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

export const HAND_MORPHS = [
  'Hand_Point',
  'Hand_Grip',
  'Hand_Phone',
  'Type_L',
  'Type_R',
  'Hand_Type',
] as const;

export const SOCKET_BONES = ['Hand.L', 'Hand.R', 'Head', 'Spine2'] as const;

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
    badge: 'Full Pack Cast',
    modelUrl: '/models/cafe/cozy-lila-student.glb',
    defaultClip: 'Sit_Type',
  },
};

export const HOTSPOT_CONFIG: Record<
  HotspotId,
  { tooltip: string; action: HotspotAction }
> = {
  Sign_Packs: {
    tooltip: 'Packs & Editions — Vol. 01 & Vol. 02',
    action: { kind: 'modal', modal: 'packs', section: 'vol1' },
  },
  Sign_Cast: {
    tooltip: '24 Characters, 39 Clips & Three.js Specs',
    action: { kind: 'modal', modal: 'cast' },
  },
  Sign_Free: {
    tooltip: 'Download Raka Free ($0 Sample)',
    action: { kind: 'modal', modal: 'free-raka' },
  },
  Sign_Studio: {
    tooltip: 'About Rushday.dev Studio & Licensing FAQ',
    action: { kind: 'modal', modal: 'studio' },
  },
  Prop_PetCorner: {
    tooltip: 'Teaser: Vol. 02 Cozy & Pets (In Development)',
    action: { kind: 'modal', modal: 'packs', section: 'vol2' },
  },
  Prop_DeskLamp: {
    tooltip: 'Click Lamp — Switch Day / Night Mood',
    action: { kind: 'toggle-mood' },
  },
  Prop_CoffeeMug: {
    tooltip: 'Fresh Brew — Click for Steam',
    action: { kind: 'coffee-steam' },
  },
  Character_Raka: {
    tooltip: 'Click Raka — Test 26 Animations, Expressions & Recolor',
    action: { kind: 'character', characterId: 'raka' },
  },
  Character_Lila: {
    tooltip: 'Click Lila — Test 26 Animations, Expressions & Recolor',
    action: { kind: 'character', characterId: 'lila' },
  },
};

export function resolveHotspotAction(hotspotId: HotspotId): HotspotAction {
  return HOTSPOT_CONFIG[hotspotId].action;
}

export const STUDIO_FAQS: readonly StudioFaqItem[] = [
  {
    id: 'commercial',
    question: 'Can I use these in commercial games, monetized YouTube channels, or client work?',
    answer:
      'Yes. Both Full Pack ($29) and Pro Blender Edition ($49) include a royalty-free commercial license for unlimited games, 3D storytelling videos, WebGL apps, and client work (solo creator or team up to 10 seats). Reselling or redistributing the raw 3D files is not permitted.',
  },
  {
    id: 'materials',
    question: 'Do the characters have UV maps or PNG textures?',
    answer:
      'No. Each character uses 21 to 31 named solid PBR material slots plus a COLOR_0 vertex color cheek blush. That keeps each animated .glb lightweight (1.55–1.66 MB) and lets you recolor outfits directly in Three.js, Unity, Godot, or Blender without repainting UVs.',
  },
  {
    id: 'props',
    question: 'Are props like mugs or tools included in Vol. 01?',
    answer:
      'Vol. 01 contains the 24 animated characters only. Socket bones (Hand.L, Hand.R, Head, Spine2) are cleanly named and documented in TECHNICAL_SPEC.md so you can attach your own props effortlessly.',
  },
  {
    id: 'production',
    question: 'How were the Cozy Universe assets made?',
    answer:
      'Every mesh, 23-bone rig, facial blendshape, and animation is built locally in Blender 5.3 by Rushday.dev Studio using a deterministic Python (bpy) pipeline, manual visual QA, and automated Blender + Three.js verification. Zero generative 3D mesh or image AI tools are used.',
  },
];
