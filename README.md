# Cozy Universe by Rushday.dev

Interactive Three.js 3D studio room and live browser Rig Lab for **Cozy Universe**, a series of clay-style rigged 3D character and companion pet packs built in Blender 5.3 by [Rushday.dev](https://rushday.dev/).

- **Live Site:** [studio.rushday.dev](https://studio.rushday.dev)
- **Vol. 01 — Cozy & Friends:** [Gumroad](https://rushdaydev.gumroad.com/l/cozy-and-friends) · [itch.io](https://rushdaydev.itch.io/cozy-and-friends)
- **Vol. 02 — Cozy & Pets:** [Gumroad](https://rushdaydev.gumroad.com/l/cozy-and-pets) · [itch.io](https://rushdaydev.itch.io/cozy-and-pets)

![Cozy Universe 3D Studio Room (Day View)](./public/images/cozy-room-day.webp)

## What You Can Do Here

- **Explore the 3D Studio Room:** Enter via a lightweight, lazy-hydrated clay entry screen (`Lighthouse 100/100/100/100`) into a Cycles-baked isometric pastel diorama with smooth **Day / Night** lighting crossfades, animated dust motes, glowing fairy lights, and a pastel gaming PC with 6 spinning fans.
- **Test Human & Pet Rigs Live (Rig Lab):** Click **Raka**, **Lila**, **Milo**, or **Cuking** (or open **Try Rig**) to play 30 baked animations per rig, switch 12 synced human expressions or 10 pet expression presets, spawn calibrated feeding bowls (`Eat` / `Drink`), and recolor human sweater materials directly without UVs.
- **Play Paired Interactions (v1.1):** Preview 7 synchronized human + pet duets (**Raka + Milo** & **Raka + Cuking**), including parabolic 3-bounce `Throw_Ball ↔ Chase_Ball` and calibrated feeding interactions driven by `interactions.json`.
- **Try Free Samples ($0):** Grab **Raka** (Vol. 01) and **Milo** (Vol. 02) free in `.glb` + `.fbx` before picking up the Full Packs or Pro Blender Editions.

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Radix UI
- **3D & Motion:** Three.js (`GLTFLoader` + `MeshoptDecoder`, `compileAsync`, custom Day/Night crossfade shaders, `AnimationMixer`), GSAP (3-beat falling card reveal, toy-box hover & modal motion)
- **3D Pipeline:** Blender 5.3 Python (`bpy`) modular stage generator, Cycles lightmap baker, and `EXT_meshopt_compression` GLB optimization
- **Tooling & Observability:** Bun, `tsx --test` unit tests, Vercel hosting, Vercel Web Analytics & Speed Insights

## Getting Started

```bash
# Install dependencies
bun install

# Start the local dev server at http://localhost:3000
bun run dev
```

### Useful Scripts

```bash
bun run lint     # Static TypeScript check (tsc --noEmit)
bun run test     # Run unit tests (tsx --test src/**/*.test.ts)
bun run build    # Production build with Vite 8 code splitting
bun run preview  # Preview the production build locally
```

No server-side API keys or secrets are required to run this project (see `.env.example`).

## Project Structure

```text
rushday-studio/
├── public/
│   ├── audio/            # Day & Night ambient background loops (.mp3)
│   ├── cursors/          # Custom clay-style SVG cursors
│   ├── images/           # WebP modal covers & Open Graph social card
│   ├── robots.txt        # Search engine crawler policy
│   └── models/
│       ├── cafe/         # Meshopt-compressed Cozy & Friends rigs (Raka, Lila)
│       ├── pets/         # Meshopt-compressed Cozy & Pets rigs (Milo, Cuking), bowls & interactions JSON
│       ├── props/        # Fetch ball (.glb) & throw-ball trajectory JSON
│       └── stage/        # Meshopt-compressed 3D room stage (.glb) & Day/Night WebP lightmap atlases
├── scripts/
│   └── blender/
│       ├── build_cozy_stage.py  # CLI entry point to rebuild & bake the 3D stage in Blender 5.3
│       └── cozy_stage/          # Modular stage geometry, materials, props, lighting & baking
└── src/
    ├── components/
    │   ├── ui/           # Radix dialog, accordion, scroll-area & tabs wrappers
    │   └── universe/     # EntryScreen, RoomViewport, TopBarControls, QuickDock, Rig Lab & modals
    ├── data/             # Vol. 01 & Vol. 02 catalogs, paired interactions, editions & FAQs
    ├── lib/
    │   ├── props/        # Hand.L socket bindings & procedural Rig Lab props (stool, futon)
    │   ├── scene/        # Camera presets, Day/Night shaders, hover controller, human & pet rig managers
    │   └── ...           # Lazy-loaded Three.js scene mount, audio crossfade, GSAP motion & PC fan driver
    └── types/            # Shared TypeScript definitions
```

## Rebuilding the 3D Stage in Blender

The studio room stage and its Day/Night Cycles lightmap atlases are generated via Python in Blender 5.3+:

```bash
blender --background --python scripts/blender/build_cozy_stage.py
```

## Credits & Design Inspiration

- **Design Inspiration:** Inspired by **[Sooah's Room Folio](https://github.com/andrewwoan/sooahs-room-folio)** by **Andrew Woan** (isometric clay-room staging, baked Day/Night texture crossfade shader, falling entry card reveal, wooden signpost navigation, and playful hover/modal motion).
- **3D Characters, Companion Pets, Stage Props & Code:** Built in Blender 5.3 and Three.js by [Rushday.dev](https://rushday.dev/).

## Links

- Website: [rushday.dev](https://rushday.dev/)
- Vol. 01 Cozy & Friends: [Gumroad](https://rushdaydev.gumroad.com/l/cozy-and-friends) · [itch.io](https://rushdaydev.itch.io/cozy-and-friends)
- Vol. 02 Cozy & Pets: [Gumroad](https://rushdaydev.gumroad.com/l/cozy-and-pets) · [itch.io](https://rushdaydev.itch.io/cozy-and-pets)
- YouTube: [@rushdaydev](https://www.youtube.com/@rushdaydev)
- X / Twitter: [@rushdaydev](https://x.com/rushdaydev)
