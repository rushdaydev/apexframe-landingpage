# Cozy Universe by Rushday.dev

Interactive Three.js 3D studio room and live browser Rig Lab for **Cozy Universe**, a series of clay-style 3D character packs built in Blender 5.3 by [Rushday.dev](https://rushday.dev/).

- **Live Site:** [studio.rushday.dev](https://studio.rushday.dev)
- **Vol. 01: Cozy & Friends (Gumroad):** [rushdaydev.gumroad.com/l/cozy-and-friends](https://rushdaydev.gumroad.com/l/cozy-and-friends)
- **Vol. 01: Cozy & Friends (itch.io):** [rushdaydev.itch.io/cozy-and-friends](https://rushdaydev.itch.io/cozy-and-friends)

![Cozy Universe 3D Studio Room (Day View)](./public/images/cozy-room-day.png)

## What You Can Do Here

- **Explore the 3D Studio Room:** Orbit around a Cycles-baked isometric pastel room with smooth **Day / Night** lighting crossfades, animated dust motes, glowing fairy lights, and a pastel gaming PC with 6 spinning fans.
- **Test Rigs Live in Three.js (Rig Lab):** Click **Raka** or **Lila** (or open **Try Rig**) to play 26 baked animations, switch 12 synced facial expressions, test `Hand.L` socket props (`Look_Phone`, `Sip_Coffee`) plus seating/sleeping props, and recolor sweater materials directly without UVs.
- **Inspect Specs & Editions:** Browse all 24 characters in Vol. 01 (*Cozy & Friends*), technical rig specs (`23-bone rig`, `39 clips`, `1.55–1.66 MB` per `.glb`), and the upcoming Vol. 02 (*Cozy & Pets*) preview corner.
- **Try Raka Free ($0):** Grab the free Raka `.glb` + `.fbx` sample before picking up the Full Pack or Pro Blender Edition.

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Radix UI
- **3D & Motion:** Three.js (`GLTFLoader`, custom Day/Night crossfade shaders, `AnimationMixer`), GSAP (`back.out` toy-box hover and modal motion)
- **3D Pipeline:** Blender 5.3 Python (`bpy`) modular stage generator and Cycles lightmap baker
- **Tooling:** Bun, `tsx --test` unit tests, Vercel hosting

## Getting Started

```bash
# Install dependencies
bun install

# Start the local dev server at http://localhost:3000
bun run dev
```

### Useful Scripts

```bash
bun run lint   # Static TypeScript check (tsc --noEmit)
bun run test   # Run unit tests (tsx --test src/**/*.test.ts)
bun run build  # Production build with Vite 8 code splitting
bun run preview # Preview the production build locally
```

No server-side API keys or secrets are required to run this project (see `.env.example`).

## Project Structure

```text
rushday-studio/
├── public/
│   ├── audio/            # Day & Night ambient background loops (.mp3)
│   ├── images/           # Day & Night Cycles preview renders
│   └── models/
│       ├── cafe/         # Rigged Cozy & Friends preview characters (.glb)
│       ├── props/        # Hand-socket props (Phone.glb, CoffeeMug.glb, bindings JSON)
│       └── stage/        # Baked 3D room stage (.glb) & Day/Night WebP lightmap atlases
├── scripts/
│   └── blender/
│       ├── build_cozy_stage.py  # CLI entry point to rebuild & bake the 3D stage in Blender 5.3
│       └── cozy_stage/          # Modular stage geometry, materials, props, lighting & baking
└── src/
    ├── components/
    │   ├── ui/           # Radix dialog, accordion & tabs wrappers
    │   └── universe/     # RoomViewport, TopBarControls, QuickDock, Rig Lab drawer & modals
    ├── data/             # Character catalog, editions, hotspot tooltips & FAQs
    ├── lib/
    │   ├── props/        # Hand.L socket bindings & procedural Rig Lab props (stool, futon)
    │   ├── scene/        # Camera presets, Day/Night shaders, hover controller, rig manager, disposal
    │   └── ...           # Core Three.js scene mount, audio crossfade, GSAP motion & PC fan driver
    └── types/            # Shared TypeScript definitions
```

## Rebuilding the 3D Stage in Blender

The studio room stage and its Day/Night Cycles lightmap atlases are generated via Python in Blender 5.3+:

```bash
blender --background --python scripts/blender/build_cozy_stage.py
```

## Credits & Design Inspiration

- **Design Inspiration:** Inspired by **[Sooah's Room Folio](https://github.com/andrewwoan/sooahs-room-folio)** by **Andrew Woan** (isometric clay-room staging, baked Day/Night texture crossfade shader approach, exterior cyclorama feel, wooden signpost navigation, and playful hover/modal motion).
- **3D Characters, Stage Props & Code:** Built in Blender 5.3 and Three.js by [Rushday.dev](https://rushday.dev/).

## Links

- Website: [rushday.dev](https://rushday.dev/)
- Gumroad: [rushdaydev.gumroad.com/l/cozy-and-friends](https://rushdaydev.gumroad.com/l/cozy-and-friends)
- itch.io: [rushdaydev.itch.io/cozy-and-friends](https://rushdaydev.itch.io/cozy-and-friends)
- YouTube: [@rushdaydev](https://www.youtube.com/@rushdaydev)
- X / Twitter: [@rushdaydev](https://x.com/rushdaydev)
