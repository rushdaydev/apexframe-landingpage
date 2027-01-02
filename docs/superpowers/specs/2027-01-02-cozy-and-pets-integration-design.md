# Cozy & Pets (Vol. 02) Integration Design

**Date:** 2027-01-02  
**Branch:** `feat/cozy-and-pets-integration`  
**Scope:** Integrate released **Cozy & Pets v1.0** (Vol. 02) into Rushday.dev's interactive 3D Cozy Universe web app with live 3D showcase for **Milo** (Golden Retriever, Free Sample) and **Cuking** (Calico Cat).

## 1. Goals

- Promote Vol. 02 (**Cozy & Pets**) from *In Development* to **Released Now** with verified Gumroad (`https://rushdaydev.gumroad.com/l/cozy-and-pets`) and itch.io (`https://rushdaydev.itch.io/cozy-and-pets`) store links and pricing ($0 Free Sample Milo, $29 Full Pack, $49 Pro Blender Edition).
- Mount **Milo** and **Cuking** live inside the interactive 3D cozy room near the pet corner, clickable to inspect directly in the **Live Rig Lab**.
- Support all **30 baked clips per pet** (25 shared + 5 dog/cat clips), **10 expression presets** (11 synced morph targets), and automatic **food & water bowl** placement driven by `interactions.json` when `Eat` or `Drink` is selected.
- Extend **Packs**, **Cast & Rig Specs**, and **Free Samples** modals so visitors can inspect both Vol. 01 (**Cozy & Friends**) and Vol. 02 (**Cozy & Pets**) cleanly.

## 2. Non-Goals

- Re-baking the static Blender room stage (`cozy-room-stage.glb`) or modifying its Day/Night lightmaps.
- Loading all 8 pets into the browser scene at once (only Milo and Cuking are mounted in 3D to keep WebGL load time and memory budget fast; all 8 appear in the technical spec roster).

## 3. Architecture & Modules

1. **Assets (`public/models/pets/`, `public/images/cozy-pets-cover.png`)**
   - `cozy-milo-golden-retriever.glb` (2.72 MB), `cozy-cuking-calico-cat.glb` (3.71 MB)
   - `cozy-food-bowl.glb`, `cozy-water-bowl.glb`, `interactions.json`
   - `cozy-pets-cover.png` (1280×720 hero cover)
2. **Pure Pet Logic (`src/lib/petController.ts` + unit tests)**
   - Expression preset application across split-primitive skinned meshes (`morphTargetDictionary` traversal), clearing `Pet_Pant` on cats and during `Eat`/`Drink`/`Bark`/`Fetch`.
   - Feeding bowl transform resolution from `interactions.json` (`position`, `yaw`, `scale`) with safe Result-pattern loader and embedded fallback.
3. **3D Scene (`src/lib/scene/petRigManager.ts`, `src/lib/cozyScene.ts`, `src/lib/scene/cameraPresets.ts`, `src/lib/cozyHoverMotion.ts`)**
   - Dedicated `createPetRigManager` mounts Milo and Cuking beside `Prop_PetCorner` (computed from the stage's `Prop_PetCorner` bounds with safe floor grounding at `Y = 0`), attaches contact shadow discs, registers `Pet_Milo` and `Pet_Cuking` hover targets, and smoothly pops food/water bowls in and out on `Eat` / `Drink`.
   - Camera preset `milo` and `cuking` (plus responsive mobile framing) frame each pet cleanly above the Rig Lab drawer.
4. **UI (`CharacterLabDrawer`, `PacksModal`, `CastAndRigModal`, `FreeRakaModal`, `QuickDock`)**
   - `CharacterLabDrawer`: 4-subject switcher (`Raka`, `Lila`, `Milo`, `Cuking`) with context-aware controls (human outfit recoloring vs. pet 30 clips + 10 expression presets + bowl indicator + Vol. 02 store CTAs).
   - `PacksModal`: Both Vol. 01 and Vol. 02 shown as *Released Now*, each with 3 edition cards and dedicated Gumroad + itch.io checkout links.
   - `CastAndRigModal`: Volume switcher (`Vol. 01 · Cozy & Friends` | `Vol. 02 · Cozy & Pets`) covering 8 pets, 42-joint rig, 6 sockets, 35 unique clips, 11 morphs, AI integration files, and Three.js quick-start.
   - `FreeRakaModal` & `QuickDock`: Updated to **Free Samples** supporting both **Raka ($0)** and **Milo ($0)** with instant browser Rig Lab triggers.
