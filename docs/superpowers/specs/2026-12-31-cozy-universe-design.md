# Cozy Universe by Rushday.dev — Redesign Specification

**Date:** 2026-12-31  
**Status:** Ready for User Review (Builder Check Completed)  
**Target Repository:** `apexframe-landingpage` (rebranded to **Cozy Universe by Rushday.dev**)

---

## 1. Intent & The Why

Previously, this landing page marketed a dark-themed 3D video production service (*ApexFrame 3D Studio*). The creator has pivoted away from client video services to build **Cozy Universe by Rushday.dev**—a growing series of Blender-crafted, clay-style 3D asset packs designed primarily for **Three.js 3D animation videos** while remaining compatible with **Blender, Unity, Godot 4, and Unreal Engine**.

The first flagship pack, **Cozy & Friends: 24 Animated 3D Characters on One Rig**, is already live on **Gumroad** and **itch.io** (including a **$0 Free Sample of Raka**), and the next volume, **Cozy & Pets**, is currently in development.

Static marketplace pages on Gumroad and itch.io cannot prove how smoothly these rigged `.glb` characters animate, emote, and recolor live inside WebGL/Three.js. This website solves that gap by transforming the landing page into an **interactive, full-screen cozy 3D diorama room** inspired by *Sooah’s Room Folio*—serving as a memorable brand home, a live Three.js character playground, and a high-trust conversion hub driving visitors to download the free sample or purchase packs on Gumroad and itch.io.

---

## 2. Goals, Non-Goals, and Anti-Goals

### Goals
- **Unforgettable *Sooah’s Room Folio*-inspired 3D experience:** A full-viewport, Cycles-baked cozy pastel isometric room floating on a soft wooden plinth and pastel pond, rendered at smooth frame rates in Three.js.
- **Live Three.js proof of product quality:** Showcase the real released character assets (`cozy-lila-student.glb` and `cozy-raka-student.glb`) alive inside the room, letting visitors click to test their **26 everyday animations**, **12 synced facial expressions**, and **instant solid-PBR outfit recoloring** without UV repainting.
- **Frictionless conversion to Gumroad & itch.io:** Make downloading the **$0 Free Sample (Raka)** and purchasing **Full Pack ($29)** or **Pro Blender Edition ($49)** effortless via both 3D room interactions (clickable wooden signposts & objects) and a compact floating dock for mobile/fast visitors.
- **Scalable universe hub:** Present **Vol. 01: Cozy & Friends** (Released) alongside **Vol. 02: Cozy & Pets** (In Development) under the **Cozy Universe by Rushday.dev** umbrella so future packs drop into a clean catalog data structure.
- **Authentic Blender craftsmanship:** Build and Cycles-bake the static diorama stage in local **Blender 5.3** (deterministic `bpy` script) so soft global illumination, ambient occlusion, and chunky beveled forms closely match the *Sooah’s Room Folio* visual standard.

### Non-Goals
- Building a custom e-commerce cart, payment gateway, user accounts, or self-hosted paid file distribution (Gumroad and itch.io remain the Merchant of Record and checkout destinations).
- Retaining any legacy *ApexFrame 3D Studio* video-agency pricing, PayPal intake forms, Reddit review placeholders, or dark-mode SaaS marketing sections.
- Bundling all 24 character `.glb` files in the browser payload (only the 2 hero showcase characters already in `public/`—**Raka** and **Lila**—are loaded in WebGL; all 24 characters are documented in the Cast & Rig modal).
- Building a full 3D room editor or playable mini-game with physics/collision.

### Anti-Goals (Failure Modes to Avoid)
- **Generic SaaS template feel:** No dark black-and-amber hero sections, generic feature grids, or stock marketing copy.
- **Buried buy links:** Visitors arriving from social media or mobile must never feel trapped hunting hidden 3D hotspots just to reach Gumroad or itch.io.
- **Broken lighting/material mismatch:** Dynamic PBR characters (`Lila` & `Raka`) must not look harsh, glossy, or plasticky against the soft Cycles-baked room.
- **Mobile WebGL lockup:** Touch users must be able to orbit smoothly, tap clear UI controls, and access every modal without canvas scroll traps or GPU crashes.

---

## 3. Constraints & Technical Stack

- **Frontend Stack (Existing):** Vite 8, React 19, TypeScript, Tailwind CSS v4, Three.js (`0.188`), GSAP (`3.15`) + `@gsap/react`, Radix UI (`Dialog`, `Accordion`, `Tabs`, `ScrollArea`), Lucide Icons. No new runtime frontend packages are required.
- **3D Pipeline (Local):** Blender 5.3 (`C:\Program Files\Blender Foundation\Blender 5.3\blender.exe`) running a deterministic `bpy` build + Cycles bake script that outputs optimized `.glb` stage assets and baked Day/Night textures into `public/models/stage/`.
- **Existing Character Assets:**
  - `public/models/cafe/cozy-lila-student.glb` (~1.63 MB) — 26 animation clips, 12 facial morphs synced across `GEO_Body_Head`, `GEO_Eyes`, `GEO_Eyebrows`, 6 hand morphs on `GEO_Hands`, 23 named PBR materials (`MAT_Sweater`, `MAT_Rib`, `MAT_Pants`, etc.).
  - `public/models/cafe/cozy-raka-student.glb` (~1.64 MB) — identical rig, 26 animation clips, 12 synced facial morphs, 6 hand morphs, 21 named PBR materials.
  - *(Note: We may keep their paths or relocate cleanly to `public/models/characters/` — builder's call, kept consistent across code and tests.)*
- **Asset Payload Budget:** Total initial 3D download (Cycles-baked room stage + baked textures + Lila + Raka) should stay lightweight (~6–10 MB total) with compressed WebP/JPEG baked textures (e.g., 2048px Day & Night atlases) and an accurate percentage preloader.
- **Language:** All website copy in **English** for global Gumroad & itch.io buyers.
- **Accessibility & Performance:**
  - WCAG AA contrast (>= 4.5:1) across both Day and Night UI themes.
  - Canvas carries `role="img"` and descriptive `aria-label`; all interactive 3D actions have 1:1 keyboard-accessible DOM equivalents in the floating dock/modals.
  - Respect `prefers-reduced-motion`: skip intro camera swoop and floating idle CSS animations when reduced motion is enabled.
  - Software WebGL fallback detection (already patterned in `DioramaViewport.tsx`) to disable expensive shadows/antialiasing on low-end GPUs.
  - No emojis used as UI icons (use Lucide SVG icons).
- **Zero Generative 3D/Image AI Policy:** Consistent with Rushday.dev Studio’s itch.io & Gumroad statements, the 3D stage is built procedurally in Blender (`bpy`) with Cycles baking—no generative 3D mesh or image-generation AI assets.

---

## 4. Approaches Considered & Selected Decisions

### 4.1 Website Concept Approaches
1. **Concept A — The Living Toybox (Scrolling Claymorphism + Bento Hub):** Warm cream scrolling landing page with a large top 3D stage and bento cards below. *Trade-off:* Easy to scan, but still reads as a vertical landing page rather than a spatial 3D world.
2. **Concept B — Craftsman Lookbook (Warm Editorial Split):** Clean paper grid with 1px borders and museum-like catalog index. *Trade-off:* Mature and scalable, but loses the playful cozy diorama charm.
3. **Concept C — Fullscreen Interactive World (*Sooah’s Room Folio*-inspired) *(SELECTED)*:** Full-viewport floating isometric diorama room with clickable 3D wooden signposts & objects, cozy floating modals, Day/Night toggle, and sound toggle—enhanced with a compact bottom quick-dock and a Live Character Lab drawer so buyers on desktop & mobile can convert in 1–2 clicks. *Trade-off:* Requires careful mobile HUD ergonomics and preloader polish, solved by the minimal dock + progressive loading screen.

### 4.2 3D Stage Creation Approaches
1. **Procedural Three.js Stage Only:** Faster upfront, but real-time WebGL geometry and lighting look more rigid and lack Cycles-grade soft corner bounce/AO (~55–65% visual match).
2. **Blender 5.3 + Cycles Baked Stage *(SELECTED)*:** Build the isometric room cutaway, rounded wooden plinth, pastel pond with pebbles & leaves, hanging wooden signpost, cozy study desk, rug, and pet-corner prop in Blender via a reproducible `bpy` script; bake **Day** and **Night** Cycles lighting + AO into clean texture atlases; render the static room with `MeshBasicMaterial` (blending/swapping Day & Night maps + glowing lamps in Night mode) while lighting animated **Lila** and **Raka** with soft 3-point + clay wrap shading. *Trade-off:* Takes an initial Blender build & visual QA phase, rewarded with near-100% *Sooah’s Room Folio* softness and 60 FPS mobile performance.

---

## 5. Detailed Design

### 5.1 3D Diorama World (`cozy-room-stage.glb` built in Blender 5.3)

#### Aesthetic, Camera & Composition (Matching *Sooah’s Room Folio* Reference)
- **Camera Projection & Framing *(Builder Call)*:** Low-FOV perspective (`FOV 32°`, giving an orthographic-like miniature toy feel without flat-ortho distortion) framing the entire floating cutaway room, pastel pond, and left wooden signpost centered with generous pastel breathing space around the silhouette.
- **Floating Diorama Base:** A thick, softly beveled pastel cream/wood cutaway floor (~3.6 m × 3.6 m) resting on a rounded white-cream plinth slab seated on an organic circular pastel sky-blue pond (~5.2 m diameter) rimmed with 6–8 smooth mossy pebbles and clustered chunky sage leaves (matching Lila & Raka's soft clay proportions).
- **Cutaway Walls & Roof Trim:** Two matte warm-ivory cutaway walls (~2.6 m tall) topped with a chunky beveled warm-oak cornice beam. Soft warm pink-cream bounce light & ambient occlusion fill the room corners, under the desk, and between wooden floorboards.
- **Left-Side 3D Wooden Hanging Signpost (Signature Navigation):** Extending cleanly outside the left cutaway wall, with 4 slightly playful, hand-carved beveled wooden planks mounted on a vertical post:
  - `PACKS` → opens **Catalog & Editions** modal
  - `CAST & RIG` → opens **24 Characters & Tech Specs** modal
  - `FREE RAKA` → opens **Free Sample ($0)** spotlight modal
  - `STUDIO` → opens **About Rushday.dev & FAQ** modal
  *(Readable, crisp high-contrast lettering rendered cleanly on each plank texture/mesh.)*
- **Cozy Interior Storytelling Props:**
  - **Creator Desk & Separate Chair (Back-Left/Center):** Warm rounded wood desk, cute pastel monitor displaying cozy studio art, mini keyboard, ceramic coffee mug (with subtle Three.js animated steam wisps), warm desk lamp (glows in Night mode), and pegboard/shelves with miniature books and a potted plant. **`Prop_DeskChair` is exported as a separate named mesh** so Lila aligns cleanly when seated (`Sit_Type` / `Sit_Idle`).
  - **Cozy Window (Right Wall):** Wooden frame with raised mini-blinds and warm sunlit (Day) / cool moonlit (Night) glow.
  - **Overhead String Lights:** Delicate fairy bulbs along the upper wall that turn softly luminous in Night mode.
  - **Open Front Pastel Rug (Center-Front Floor):** Soft rounded woven mat with generous clear floor radius (~1.5 m clearance) anchoring Raka and serving as the clean Live Character Lab stage when previewing any of the 26 animation clips without colliding with furniture.
  - **Cozy & Pets Teaser Corner (Front-Right):** A tiny plush round pet cushion + miniature food bowl + cute cat/paw prop—clickable to preview **Vol. 02: Cozy & Pets (In Development)**.

#### Exact Named Node Contract (Blender → Three.js)
The Blender export MUST preserve clean object names so Three.js raycasting and character anchoring work deterministically without hardcoded guesswork:
- **Interactive Hit Targets:** `Sign_Packs`, `Sign_Cast`, `Sign_Free`, `Sign_Studio`, `Prop_PetCorner`, `Prop_DeskLamp`, `Prop_CoffeeMug`
- **Separate Dynamic/Aligned Furniture:** `Prop_DeskChair`
- **Character Anchors (Empty transforms or named markers):**
  - `Spot_Lila` — positioned cleanly at the desk chair (default resting clip: `Sit_Type`, seated cleanly with `Prop_DeskChair` alignment)
  - `Spot_Raka` — positioned on the open front pastel rug facing the visitor (default resting clip: `Idle`, plays `Wave` on intro arrival)
  - `Spot_LabCenter` — open front rug staging spot with full clearance for Live Character Lab full-body clip previews
- **Baked Texture / Lighting Strategy:**
  - Static room meshes UV-unwrapped cleanly into 1–2 non-overlapping atlases and Cycles-baked for **Day (`stage_day.webp`)** and **Night (`stage_night.webp`)** with soft pastel GI and warm lamp light pools.
  - In Three.js, static room meshes use `MeshBasicMaterial` (or lightweight custom crossfade shader between `stage_day` and `stage_night` textures so toggling Day/Night smoothly transitions over ~600ms!).
  - **Lila** and **Raka** use adapted soft clay PBR materials + calibrated 3-point Hemisphere/Directional/Rim lighting that updates smoothly between Day (soft pastel daylight) and Night (cozy warm desk-lamp & cool twilight rim), plus soft radial contact shadows underneath them.

### 5.2 Camera, Preloader & Interaction Loop
1. **Preloader Screen:**
   - Soft pastel full-screen overlay matching Day background (`#EAE4F2`), showing **Cozy Universe** `by Rushday.dev`, animated progress bar/percentage tracking real asset loading (`stage` + `Lila` + `Raka`), and a subtle hint (`Drag to orbit · Click objects or characters to explore`).
   - Once 100% loaded, fades out smoothly (no forced click gate unless audio auto-start requires it—sound defaults to muted/opt-in so visitors enter the room immediately without friction!).
2. **Intro Camera Sweep (GSAP):**
   - Camera sweeps smoothly over ~1.4s from a slightly elevated close-up angle into the framed isometric hero overview (skipped immediately under `prefers-reduced-motion`).
   - Upon arrival, **Raka** plays a friendly one-shot `Wave` before blending smoothly back into `Idle`.
3. **3D Raycasting & Micro-Interactions:**
   - Hovering over any interactive wooden sign plank, character (`Lila` / `Raka`), pet corner, or coffee mug sets `cursor: pointer`, applies a gentle spring scale/wiggle pulse, and shows a crisp floating tooltip label (e.g., `"Click Raka — Test 26 Animations & Recolor"`).
   - Clicking a **Signpost Plank** smoothly eases camera slightly toward the room and opens the corresponding modal.
   - Clicking **Lila** or **Raka** smoothly zooms camera to frame that character and opens the compact **Live Character Lab** side drawer (keeping the character clearly visible in the remaining viewport!).
   - Clicking **Prop_CoffeeMug** triggers an extra burst of warm steam + gentle chime; clicking **Prop_DeskLamp** toggles Night/Day lighting; clicking **Prop_PetCorner** opens the **Vol. 02: Cozy & Pets** teaser inside the Packs modal.

### 5.3 Minimalist HUD & Floating Controls
Keeping the screen as clean and uncluttered as *Sooah’s Room Folio*:
- **Top-Left:** Subtle pill brand mark — **Cozy Universe** `by Rushday.dev` (clicking resets camera to default isometric overview).
- **Top-Right:** Two tactile rounded-square icon buttons (44×44px min touch target, matching the top-right aesthetic of *Sooah’s Room Folio*):
  1. **Sound Toggle** (muted by default; when enabled, plays soft procedural Web Audio API marimba/wooden-pop feedback on hover/click and optional gentle cozy ambiance).
  2. **Day / Night Toggle** (sun/moon icon; smoothly transitions background gradient, room baked lighting, emissive lamps, and UI surface theme).
- **Bottom-Center Floating Quick-Dock:** Single compact translucent pill bar with 4 clear actions (adapts cleanly to 375px mobile without wrapping into multiple rows):
  - `Packs` (Catalog + Gumroad/itch.io)
  - `Try Rig` (opens Live Character Lab for Raka & Lila)
  - `Specs` (24 Cast & Technical Specs)
  - `Free Raka` (highlighted warm accent CTA for the $0 sample)

### 5.4 Live Character Lab (Interactive Playground Drawer)
A sleek, non-blocking floating side panel (desktop right side / mobile bottom sheet) that keeps the 3D character visible while the visitor experiments:
- **Character Toggle:** `Raka (Free $0 Sample)` | `Lila (Full Pack)` — switches camera focus and active rig target.
- **Animation Picker:** Quick-access curated chips (`Idle`, `Wave`, `Explain`, `Sip_Coffee`, `Sit_Type`, `Look_Phone`, `Jump`, `Celebrate`, `Talk`, `Think`, `Sleep_LieDown`) plus an expandable selector for all **26 clips** with smooth `crossFadeTo(0.25s)` transitions.
- **Animation Physics & Root-Motion Handling *(Builder Call)*:**
  - **XZ Root-Motion Sanitizer:** `Walk_Forward` (`+1.35 m` Z root shift) and `Run_Forward` (`+2.43 m` Z root shift) have their horizontal `Root` XZ translation deltas stripped in-place (preserving vertical Y bounce and full limb motion) so characters never clip through walls or walk off the diorama island.
  - **Furniture-Safe Lab Staging:** While the Live Character Lab is active, if the visitor plays a non-seated clip on **Lila** (anything other than `Sit_Idle`, `Sit_Talk`, `Sit_Type`), Lila smoothly transitions to the open front rug (`Spot_LabCenter`, temporarily stepping Raka politely to the side) so she never clips through the desk or chair; closing the Lab smoothly returns both characters to their default room anchors (`Spot_Lila` & `Spot_Raka`). For `Sleep_LieDown` (where Hips sit at `Y = 0.608 m` for bed height), apply a clean vertical grounding offset so the character rests softly on the rug without floating mid-air.
- **Facial Expression Picker:** Interactive chips for all **12 synced blendshapes** (`Neutral`, `Smile_Happy`, `Laugh_Big`, `Surprised`, `Concerned`, `Angry`, `Smirk`, `Skeptical`, `Sad_Disappointed`, `Tired_Stressed`, `Sleep_Closed`, `Talk_Open` with animated lip-sync pulse!). Updates `morphTargetInfluences` identically across `GEO_Body_Head`, `GEO_Eyes`, and `GEO_Eyebrows`.
- **1-Click Outfit Recolor:** 6 curated cozy palette swatches + reset button that dynamically recolor `MAT_Sweater` & `MAT_Rib` live in Three.js—proving zero-UV recoloring in real time.
- **Bottom CTA inside Drawer:** Direct button to `Download Raka Free ($0)` (Gumroad / itch.io) so exploration converts directly into downloads.

### 5.5 Cozy Content Modals (Radix Dialog)

- **Modal Visual Media Strategy *(Builder Call)*:** Under the strict Zero Generative Image AI policy, all modals use high-craft typography, Lucide SVG icons, clean spec cards, and **locally rendered Blender PNG previews** of our new diorama stage, Lila, and Raka (no external hotlinks and no AI-generated graphics). An optional image slot is supported in `cozyCatalog.ts` if the creator later drops an official 24-character promo sheet PNG into `public/images/`.
- **Canonical Store Links:** Both Gumroad (`https://rushdaydev.gumroad.com/l/cozy-and-friends`) and itch.io (`https://rushdaydev.itch.io/cozy-and-friends`) host all three editions (Free Sample $0, Full Pack $29, Pro Blender Edition $49) on their respective main product pages, so both `PACKS` and `FREE RAKA` CTAs link directly to these verified URLs (`target="_blank" rel="noopener noreferrer"`).

1. **`PACKS` Modal — Universe Catalog & Editions**
   - **Vol. 01 · Cozy & Friends (Released):**
     - Concise hero summary: *24 clay-style characters across 4 age tiers (1.40 m – 1.78 m) on 1 shared 23-bone rig, 12 facial expressions, 39 animations.*
     - 3 clean Edition cards matching Gumroad & itch.io:
       - **Free Sample ($0):** Raka in `.glb` + `.fbx`, 26 clips, 12 expressions, `TECHNICAL_SPEC.md` (2.54 MB).
       - **Full Pack ($29):** All 24 characters in `.glb` + `.fbx`, 39 clips, preview sheets, commercial license up to 10 seats (64.96 MB). *(Badge: Recommended for Devs)*
       - **Pro Blender Edition ($49):** Full Pack + 24 clean Blender 5.3+ `.blend` source files with NLA tracks, markers, facial sliders (123.88 MB).
     - Prominent external buttons for both **Get on Gumroad** and **Get on itch.io**, noting that seasonal sales (if active) appear directly on the store page.
   - **Vol. 02 · Cozy & Pets (In Development):**
     - Warm teaser card introducing upcoming companion pets & cozy pet accessories built to the same clay proportions and Three.js-ready scale, with a button to follow Rushday.dev Studio on itch.io / YouTube / X for launch alerts.

2. **`CAST & RIG` Modal — Technical Specs & 24-Character Roster**
   - **Engine Compatibility Badges:** `Three.js`, `Blender 5.3+`, `Unity`, `Godot 4`, `Unreal Engine`.
   - **Key Technical Specs:** 1.55–1.66 MB per animated `.glb`, 11,512–14,702 tris, 9 modular skinned meshes, 23 shared bones grounded at `Y = 0` in meters, 4 socket bones (`Hand.L`, `Hand.R`, `Head`, `Spine2`), 21–31 named solid PBR slots + `COLOR_0` cheek blush.
   - **5-Line Three.js Quick-Start Snippet** (with copy button) showing how cleanly a character loads and plays a clip via `GLTFLoader` + `AnimationMixer`.
   - **Canonical 24-Character Roster (sourced verbatim from Rushday.dev Studio's official itch.io & Gumroad listings):**
     - **Family & Everyday (8):**
       1. `Raka` — Student (`1.40 m`, teen, Free Sample)
       2. `Lila` — Student (`1.40 m`, teen)
       3. `Bimo` — Barista (`1.40 m`, teen)
       4. `Nara` — Explorer (`1.40 m`, teen, `Pack_Off` morph)
       5. `Arga` — Father (`1.76 m`, adult)
       6. `Maya` — Mother (`1.65 m`, adult)
       7. `Hadi` — Grandfather (`1.69 m`, elder)
       8. `Ratna` — Grandmother (`1.57 m`, elder)
     - **Workplace Occupations (16):**
       9. `Dina` — Waitress (`1.53 m`, `Serve_Tray`)
       10. `Fajar` — Courier (`1.54 m`, `Carry_Parcel`, `Pack_Off`)
       11. `Putri` — Clinic Nurse (`1.56 m`, `Write_Notes`)
       12. `Reno` — Auto Mechanic (`1.58 m`, `Wrench_Work`)
       13. `Tuti` — Landlord / Neighbor (`1.61 m`, senior)
       14. `Sari` — Office Worker / HR (`1.62 m`, adult)
       15. `Wulan` — Teacher / Lecturer (`1.64 m`, `Teach_Board`)
       16. `Nadia` — Doctor / Medic (`1.65 m`, `Write_Notes`)
       17. `Yuda` — Office / Banker-Sales (`1.66 m`, `Present_Offer`)
       18. `Bagas` — Chef (`1.68 m`, `Cook_Stir`)
       19. `Dimas` — Architect (`1.70 m`, `Sketch_Plan`, `Pack_Off`)
       20. `Karno` — Gardener / Farmer (`1.71 m`, `Water_Tend`)
       21. `Budi` — Technician / Contractor (`1.72 m`, `Inspect_Measure`)
       22. `Hendro` — Security Guard (`1.74 m`, `Salute_Guard`)
       23. `Reza` — Police Officer (`1.75 m`, `Traffic_Stop`)
       24. `Darma` — Boss / Executive (`1.78 m`, `Check_Watch`)
   - **Canonical 39 Animations & Morph Lists:**
     - **26 Everyday Clips:** `Idle`, `Walk`, `Run`, `Walk_Forward`, `Run_Forward`, `Wave`, `Talk`, `Explain`, `Nod`, `ShakeHead`, `LookAround`, `Think`, `Bow`, `Jump`, `Celebrate`, `Sit_Idle`, `Sit_Talk`, `Sleep_LieDown`, `Point`, `Arms_Crossed`, `Shrug`, `Scold_Angry`, `Shock_StepBack`, `Look_Phone`, `Sip_Coffee`, `Sit_Type`.
     - **13 Looping Occupation Clips:** `Serve_Tray`, `Carry_Parcel`, `Write_Notes`, `Wrench_Work`, `Teach_Board`, `Present_Offer`, `Cook_Stir`, `Sketch_Plan`, `Water_Tend`, `Inspect_Measure`, `Salute_Guard`, `Traffic_Stop`, `Check_Watch`.
     - **12 Facial Blendshapes:** `Blink`, `Smile_Happy`, `Talk_Open`, `Surprised`, `Concerned`, `Angry`, `Smirk`, `Skeptical`, `Sad_Disappointed`, `Laugh_Big`, `Tired_Stressed`, `Sleep_Closed`.
     - **6 Hand Morphs:** `Hand_Point`, `Hand_Grip`, `Hand_Phone`, `Type_L`, `Type_R`, `Hand_Type` (+ `Pack_Off` accessory morph).

3. **`FREE RAKA` Modal — Zero-Friction Sample Download**
   - Focused, reassuring download card for `CozyAndFriends_FreeSample_Raka.zip` (2.54 MB, **$0**): explains exactly what developers can verify in 2 minutes (rig, morphs, scale, material recoloring, `TECHNICAL_SPEC.md`) with two clear store buttons (**Download Free on Gumroad** and **Download Free on itch.io**).

4. **`STUDIO` Modal — About Rushday.dev & Honest FAQ**
   - Story of **Rushday.dev Studio** building deterministic, procedural Blender (`bpy`) cozy asset libraries crafted for 3D storytelling videos and indie games—**no generative 3D mesh or image AI**.
   - Accordion FAQ sourced accurately from the product pages: Commercial license (up to 10 seats, monetized YouTube & client work allowed, no raw file resale), Solid PBR no-UV workflow, Characters-only (props not bundled; socket bones included), and how they were made.
   - Direct links: `https://rushday.dev/`, YouTube (`https://www.youtube.com/@rushdaydev`), X/Twitter (`https://x.com/rushdaydev`), itch.io profile (`https://rushdaydev.itch.io/`), Email (`mailto:hi@rushday.dev`).

### 5.6 Visual System (`ui-ux-pro-max`)
- **Typography:** `Fredoka` (600, 700) for friendly rounded display titles; `Nunito` (400, 500, 600, 700) for crisp body copy and specs; monospace for code/bone names.
- **Day Theme Tokens:**
  - Backdrop gradient: soft pastel lilac-to-warm-cream (`#E4DFF0` → `#F4ECE6`) mirroring the *Sooah’s Room Folio* atmosphere while harmonizing with Lila & Raka’s warm clay tones.
  - Modal Surface: `#FFFDF9`, Muted Panel: `#F6EFE9`, Border: `#E7DDD4`, Text Primary: `#2D221D`, Text Muted: `#65564D`.
  - Primary Accent: Warm Amber-Terracotta (`#D97706`, hover `#B45309`, on-primary `#FFFFFF`), Secondary Soft Plum (`#6D5D8A`).
- **Night Theme Tokens:**
  - Backdrop gradient: soft cozy twilight (`#211D35` → `#332949`).
  - Modal Surface: `#2A243E`, Muted Panel: `#352E4D`, Border: `#483F66`, Text Primary: `#FAF5F0`, Text Muted: `#C9BED8`.
  - Primary Accent: Warm Lantern Gold (`#F59E0B`, on-primary `#1E1712`).

---

## 6. Decisions Made by User vs. Left to Builder

### Decided by User
- Website role: **Interactive Three.js Playground + Showcase Hub** supporting **Gumroad & itch.io** (no direct checkout backend).
- Core visual/interaction concept: ***Sooah’s Room Folio*-inspired full-screen isometric 3D diorama room** with clickable wooden signposts, cozy modals, and Day/Night + Sound controls.
- 3D Stage creation: Built and **Cycles-baked in Blender** (assisted by the agent via local Blender 5.3) to achieve soft baked lighting/AO close to the reference screenshot.
- Umbrella brand name: **Cozy Universe by Rushday.dev**.
- Product lineup: **Vol. 01: Cozy & Friends** (exact Gumroad & itch.io URLs, editions, specs) + **Vol. 02: Cozy & Pets** (In Development).
- Character models: Use the user’s real `.glb` files (`cozy-lila-student.glb`, `cozy-raka-student.glb`) already placed in `public/models/cafe/`.

### Left to Builder
- Internal TypeScript module organization (`src/data/cozyCatalog.ts`, `src/lib/cozyScene.ts`, `src/lib/characterController.ts`, `src/lib/cozyAudio.ts`, `src/components/universe/*`) and cleanup/removal of unused legacy *ApexFrame* files and images.
- Blender `bpy` script structure (`scripts/blender/build_cozy_stage.py`) and exact Cycles bake sample count / UV packing resolution (targeting crisp 2048px WebP textures within the payload budget).
- Exact OrbitControls polar/azimuth/zoom limits, GSAP easing durations, and subtle hover/click procedural Web Audio synth tones.
- Mobile drawer layout transitions and software-WebGL fallback tuning.

---

## 7. Verification & Acceptance Criteria

1. **Blender Stage Visual QA:** Render both Day and Night preview PNGs from Blender 5.3 and visually inspect the Cycles-baked diorama geometry, bevels, signpost readability, pond/pebbles, and lighting softness before exporting `cozy-room-stage.glb`.
2. **Unit Tests (TDD):** Write and pass unit tests covering:
   - Catalog & product data integrity (valid URLs, editions, 24-character roster counts, 39 animation counts).
   - Character morph-sync helper (ensuring expression weights apply identically across `GEO_Body_Head`, `GEO_Eyes`, and `GEO_Eyebrows`, and reset cleanly).
   - Recolor preset helper & Day/Night theme state transitions.
   - Camera preset & hotspot-to-modal mapping logic.
3. **Quality Gates:** `tsc --noEmit`, Vite production build (`bun run build`), zero console errors, zero `console.log` statements, and clean formatting.
4. **Live Browser Verification:** Verify desktop (`1440×900`) and mobile (`375×812`) views in a real browser—checking preloader completion, WebGL scene rendering with Lila & Raka, Day/Night switch, signpost/dock modal navigation, Live Character Lab animation + expression + sweater recolor, and external Gumroad/itch.io links (`target="_blank" rel="noopener noreferrer"`).
