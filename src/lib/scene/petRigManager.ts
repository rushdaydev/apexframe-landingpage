import * as THREE from 'three';
import gsap from 'gsap';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import {
  applyPetExpressionPreset,
  DEFAULT_PET_CLIPS,
  resolvePetBowlSpec,
  type PetInteractionsConfig,
} from '@/lib/petController';
import type { CameraFocusPreset } from '@/lib/scene/cameraPresets';
import type { HotspotId, PetId, PetSpecies } from '@/types/universe.types';

type ManagedPet = {
  id: PetId;
  species: PetSpecies;
  holder: THREE.Group;
  model: THREE.Object3D;
  foodBowl: THREE.Group;
  waterBowl: THREE.Group;
  mixer: THREE.AnimationMixer;
  clips: Map<string, THREE.AnimationClip>;
  currentAction: THREE.AnimationAction | null;
  currentClipName: string;
  activeExpression: string;
};

type PetRigManagerOptions = {
  scene: THREE.Scene;
  shadowTex: THREE.Texture;
  ownedGeometries: Set<THREE.BufferGeometry>;
  ownedMaterials: Set<THREE.Material>;
  characterMaterials: THREE.MeshStandardMaterial[];
  prefersReducedMotion: boolean;
  isSoftwareGl: boolean;
  onRegisterPetHover: (hotspotId: HotspotId, holder: THREE.Object3D) => void;
};

export type PetMountPayload = {
  miloGltf: GLTF;
  cukingGltf: GLTF;
  foodBowlScene: THREE.Object3D;
  waterBowlScene: THREE.Object3D;
  interactions: PetInteractionsConfig;
  petCornerAnchor: THREE.Vector3;
};

export type PetRigManager = {
  mountPets: (payload: PetMountPayload) => void;
  playClip: (petId: PetId, clipName: string) => void;
  setExpression: (petId: PetId, presetId: string) => void;
  enterLab: (petId: PetId) => CameraFocusPreset;
  resetToResting: () => void;
  update: (dt: number) => void;
  dispose: () => void;
};

function adaptPetMaterials(
  root: THREE.Object3D,
  ownedMaterials: Set<THREE.Material>,
  characterMats: THREE.MeshStandardMaterial[]
): void {
  const clonedMap = new Map<THREE.Material, THREE.Material>();

  root.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return;
    node.castShadow = false;
    node.receiveShadow = false;

    const adaptOne = (src: THREE.Material): THREE.Material => {
      if (!(src instanceof THREE.MeshStandardMaterial)) return src;
      const existing = clonedMap.get(src);
      if (existing) return existing;

      const mat = src.clone();
      mat.metalness = 0;
      mat.envMapIntensity = 0.24;
      if (!/eye|pupil|glint|water/i.test(mat.name)) {
        mat.roughness = Math.max(mat.roughness, 0.84);
      }
      mat.needsUpdate = true;
      clonedMap.set(src, mat);
      ownedMaterials.add(mat);
      characterMats.push(mat);
      return mat;
    };

    node.material = Array.isArray(node.material)
      ? node.material.map(adaptOne)
      : adaptOne(node.material);
  });
}

function buildPetBowlInstance(
  sourceScene: THREE.Object3D,
  name: string,
  ownedMaterials: Set<THREE.Material>,
  characterMats: THREE.MeshStandardMaterial[]
): THREE.Group {
  const wrapper = new THREE.Group();
  wrapper.name = name;
  const clone = sourceScene.clone(true);
  adaptPetMaterials(clone, ownedMaterials, characterMats);
  wrapper.add(clone);
  wrapper.visible = false;
  return wrapper;
}

/**
 * Owns Milo (Golden Retriever) and Cuking (Calico Cat) inside the cozy room,
 * including AnimationMixers, synced facial expression presets, and pop-up
 * food/water bowls driven by interactions.json.
 */
export function createPetRigManager(opts: PetRigManagerOptions): PetRigManager {
  const {
    scene,
    shadowTex,
    ownedGeometries,
    ownedMaterials,
    characterMaterials,
    prefersReducedMotion,
    isSoftwareGl,
  } = opts;

  const pets = new Map<PetId, ManagedPet>();
  let interactionsConfig: PetInteractionsConfig | null = null;

  function setBowlVisible(
    bowl: THREE.Group,
    visible: boolean,
    targetScale: [number, number, number] = [1, 1, 1],
    instant = false
  ) {
    gsap.killTweensOf(bowl.scale);
    if (visible) {
      bowl.visible = true;
      if (instant || prefersReducedMotion || isSoftwareGl) {
        bowl.scale.set(targetScale[0], targetScale[1], targetScale[2]);
        return;
      }
      bowl.scale.setScalar(0.001);
      gsap.to(bowl.scale, {
        x: targetScale[0],
        y: targetScale[1],
        z: targetScale[2],
        duration: 0.36,
        ease: 'back.out(1.85)',
      });
      return;
    }

    if (!bowl.visible) {
      bowl.scale.setScalar(0.001);
      return;
    }
    if (instant || prefersReducedMotion || isSoftwareGl) {
      bowl.visible = false;
      bowl.scale.set(targetScale[0], targetScale[1], targetScale[2]);
      return;
    }
    gsap.to(bowl.scale, {
      x: 0.001,
      y: 0.001,
      z: 0.001,
      duration: 0.22,
      ease: 'back.in(1.8)',
      onComplete: () => {
        bowl.visible = false;
      },
    });
  }

  function syncPetBowls(pet: ManagedPet, clipName: string) {
    const spec = resolvePetBowlSpec(
      pet.id,
      clipName,
      interactionsConfig ?? undefined
    );

    if (spec.kind === 'food') {
      pet.foodBowl.position.set(...spec.position);
      pet.foodBowl.rotation.y = spec.yaw;
      setBowlVisible(pet.foodBowl, true, spec.scale);
      setBowlVisible(pet.waterBowl, false);
      return;
    }

    if (spec.kind === 'water') {
      pet.waterBowl.position.set(...spec.position);
      pet.waterBowl.rotation.y = spec.yaw;
      setBowlVisible(pet.waterBowl, true, spec.scale);
      setBowlVisible(pet.foodBowl, false);
      return;
    }

    setBowlVisible(pet.foodBowl, false);
    setBowlVisible(pet.waterBowl, false);
  }

  function playClipInternal(pet: ManagedPet, clipName: string, fadeSec = 0.24) {
    const clip = pet.clips.get(clipName) ?? pet.clips.get('Idle');
    if (!clip) return;

    const nextAction = pet.mixer.clipAction(clip);
    nextAction.reset();
    nextAction.setLoop(THREE.LoopRepeat, Infinity);
    nextAction.clampWhenFinished = false;

    if (pet.currentAction && pet.currentAction !== nextAction) {
      nextAction.play();
      pet.currentAction.crossFadeTo(nextAction, fadeSec, false);
    } else {
      nextAction.play();
    }

    pet.currentAction = nextAction;
    pet.currentClipName = clip.name;
    applyPetExpressionPreset(
      pet.model,
      pet.activeExpression,
      pet.species,
      clip.name
    );
    syncPetBowls(pet, clip.name);
  }

  return {
    mountPets(payload) {
      interactionsConfig = payload.interactions;

      const setupOne = (
        id: PetId,
        species: PetSpecies,
        gltf: GLTF,
        homePos: THREE.Vector3,
        homeRotY: number,
        hotspotId: HotspotId,
        shadowRadius: number
      ): ManagedPet => {
        const holder = new THREE.Group();
        holder.name = hotspotId;
        holder.position.copy(homePos);
        holder.rotation.y = homeRotY;
        holder.userData.hoverId = hotspotId;

        const model = gltf.scene;
        adaptPetMaterials(model, ownedMaterials, characterMaterials);
        model.traverse((child) => {
          child.userData.hoverId = hotspotId;
        });

        const shadowGeo = new THREE.CircleGeometry(shadowRadius, 24);
        const shadowMat = new THREE.MeshBasicMaterial({
          map: shadowTex,
          transparent: true,
          depthWrite: false,
        });
        ownedGeometries.add(shadowGeo);
        ownedMaterials.add(shadowMat);
        const shadowDisc = new THREE.Mesh(shadowGeo, shadowMat);
        shadowDisc.rotation.x = -Math.PI / 2;
        shadowDisc.position.y = 0.006;
        holder.add(shadowDisc);

        const foodBowl = buildPetBowlInstance(
          payload.foodBowlScene,
          `${hotspotId}_FoodBowl`,
          ownedMaterials,
          characterMaterials
        );
        const waterBowl = buildPetBowlInstance(
          payload.waterBowlScene,
          `${hotspotId}_WaterBowl`,
          ownedMaterials,
          characterMaterials
        );

        holder.add(model, foodBowl, waterBowl);
        scene.add(holder);

        opts.onRegisterPetHover(hotspotId, holder);

        const mixer = new THREE.AnimationMixer(model);
        const clips = new Map<string, THREE.AnimationClip>();
        for (const clip of gltf.animations) {
          clips.set(clip.name, clip);
        }

        return {
          id,
          species,
          holder,
          model,
          foodBowl,
          waterBowl,
          mixer,
          clips,
          currentAction: null,
          currentClipName: DEFAULT_PET_CLIPS[id],
          activeExpression: id === 'milo' ? 'Happy' : 'Neutral',
        };
      };

      const anchor = payload.petCornerAnchor;
      const miloHome = new THREE.Vector3(
        anchor.x - 0.22,
        anchor.y,
        anchor.z + 0.56
      );
      const cukingHome = new THREE.Vector3(
        anchor.x + 0.3,
        anchor.y,
        anchor.z + 0.48
      );

      const milo = setupOne(
        'milo',
        'dog',
        payload.miloGltf,
        miloHome,
        Math.PI * 0.16,
        'Pet_Milo',
        0.31
      );
      const cuking = setupOne(
        'cuking',
        'cat',
        payload.cukingGltf,
        cukingHome,
        -Math.PI * 0.16,
        'Pet_Cuking',
        0.24
      );

      pets.set('milo', milo);
      pets.set('cuking', cuking);

      playClipInternal(milo, DEFAULT_PET_CLIPS.milo, 0);
      playClipInternal(cuking, DEFAULT_PET_CLIPS.cuking, 0);
    },

    playClip(petId, clipName) {
      const pet = pets.get(petId);
      if (!pet) return;
      playClipInternal(pet, clipName, 0.24);
    },

    setExpression(petId, presetId) {
      const pet = pets.get(petId);
      if (!pet) return;
      pet.activeExpression = presetId;
      applyPetExpressionPreset(
        pet.model,
        presetId,
        pet.species,
        pet.currentClipName
      );
    },

    enterLab(petId) {
      const inactiveId: PetId = petId === 'milo' ? 'cuking' : 'milo';
      const inactivePet = pets.get(inactiveId);
      if (
        inactivePet &&
        inactivePet.currentClipName !== DEFAULT_PET_CLIPS[inactiveId]
      ) {
        playClipInternal(inactivePet, DEFAULT_PET_CLIPS[inactiveId], 0.28);
      }
      return petId;
    },

    resetToResting() {
      for (const [id, pet] of pets.entries()) {
        if (pet.currentClipName !== DEFAULT_PET_CLIPS[id]) {
          playClipInternal(pet, DEFAULT_PET_CLIPS[id], 0.3);
        } else {
          syncPetBowls(pet, DEFAULT_PET_CLIPS[id]);
        }
      }
    },

    update(dt) {
      for (const pet of pets.values()) {
        pet.mixer.update(dt);
      }
    },

    dispose() {
      for (const pet of pets.values()) {
        gsap.killTweensOf(pet.foodBowl.scale);
        gsap.killTweensOf(pet.waterBowl.scale);
        pet.mixer.stopAllAction();
      }
    },
  };
}
