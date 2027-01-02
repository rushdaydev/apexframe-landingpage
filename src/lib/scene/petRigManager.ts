import * as THREE from 'three';
import gsap from 'gsap';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import {
  V11_RAKA_CUKING_PAIRS,
  V11_RAKA_MILO_PAIRS,
  type PetStoryReaction,
} from '@/lib/characterController';
import {
  applyPetExpressionPreset,
  DEFAULT_PET_CLIPS,
  PET_PLAY_DUET_BEATS,
  pickNextPetDuetBeatIndex,
  resolvePetBowlSpec,
  type PetInteractionsConfig,
} from '@/lib/petController';
import type { CameraFocusPreset } from '@/lib/scene/cameraPresets';
import type {
  HotspotId,
  PairedInteractionId,
  PetId,
  PetSpecies,
} from '@/types/universe.types';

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
  homePos: THREE.Vector3;
  targetPos: THREE.Vector3;
  duetRotY: number;
  greetRotY: number;
  labRotY: number;
  targetRotY: number;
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
  miloExtraClips: readonly THREE.AnimationClip[];
  foodBowlScene: THREE.Object3D;
  waterBowlScene: THREE.Object3D;
  interactions: PetInteractionsConfig;
  petCornerAnchor: THREE.Vector3;
};

export type PetRigManager = {
  mountPets: (payload: PetMountPayload) => void;
  registerExtraClips: (clips: readonly THREE.AnimationClip[]) => void;
  playClip: (petId: PetId, clipName: string) => void;
  setExpression: (petId: PetId, presetId: string) => void;
  enterLab: (petId: PetId) => CameraFocusPreset;
  stagePairedLab: (pairId: PairedInteractionId) => void;
  resetToResting: () => void;
  update: (dt: number, storyReaction?: PetStoryReaction) => void;
  dispose: () => void;
};

const FEED_PUSH_START_SEC = 33 / 24;
const FEED_PUSH_DURATION_SEC = (47 - 33) / 24;
const FEED_EAT_START_SEC = 48 / 24;
const FEED_EAT_BLEND_SEC = 8 / 24;
const FEED_BOWL_TRAVEL_M = 0.059;
const FEED_CYCLE_SEC = 4.0;

function resolvePairedPetYaw(
  pairId: Exclude<PairedInteractionId, 'throw-ball'>
): number {
  if (
    pairId === 'pet-head' ||
    pairId === 'shake-paw' ||
    pairId === 'feed-pet'
  ) {
    const spec = V11_RAKA_MILO_PAIRS[pairId];
    return spec.pairYaw + spec.petLocalYaw;
  }
  const spec = V11_RAKA_CUKING_PAIRS[pairId];
  return spec.pairYaw + spec.petLocalYaw;
}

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
 * including dynamic playful duets, synced v1.1 paired interactions, Live Rig
 * Lab controls, expression presets, and interactions.json feeding bowls.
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
  let duetActive = true;
  let duetBeatTimerSec = 0;
  let duetBeatDurationSec = 3.0;
  let activeDuetBeat = -1;
  let activeStoryReaction: PetStoryReaction = 'duet';
  let pairedLabPair: PairedInteractionId | null = null;

  let feedTimerSec = 0;
  let feedEatTriggered = false;
  let feedTargetPet: PetId = 'milo';
  let feedBowlBaseZ = 0.308237;

  function setBowlVisible(
    bowl: THREE.Group,
    visible: boolean,
    targetScale: [number, number, number] = [1, 1, 1],
    instant = false
  ) {
    gsap.killTweensOf(bowl.scale);
    if (visible) {
      const alreadyVisible = bowl.visible;
      bowl.visible = true;
      if (alreadyVisible || instant || prefersReducedMotion || isSoftwareGl) {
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

  function playClipInternal(
    pet: ManagedPet,
    clipName: string,
    fadeSec = 0.24,
    skipBowlSync = false
  ) {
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
    if (!skipBowlSync) {
      syncPetBowls(pet, clip.name);
    }
  }

  function startFeedBowlSlide(
    petId: PetId,
    fadeSec: number,
    snapTransform: boolean
  ) {
    feedTimerSec = 0;
    feedEatTriggered = false;
    feedTargetPet = petId;

    const pet = pets.get(petId);
    if (!pet) return;

    const yaw = resolvePairedPetYaw(
      petId === 'milo' ? 'feed-pet' : 'feed-cuking'
    );
    pet.activeExpression = 'Happy';
    pet.targetRotY = yaw;
    if (snapTransform) {
      pet.holder.rotation.y = yaw;
    }

    playClipInternal(pet, 'Idle', fadeSec, true);
    const eatSpec = resolvePetBowlSpec(
      petId,
      'Eat',
      interactionsConfig ?? undefined
    );
    if (eatSpec.kind === 'food') {
      feedBowlBaseZ = eatSpec.position[2];
      pet.foodBowl.position.set(
        eatSpec.position[0],
        eatSpec.position[1],
        feedBowlBaseZ + FEED_BOWL_TRAVEL_M
      );
      pet.foodBowl.rotation.y = eatSpec.yaw;
      setBowlVisible(pet.foodBowl, true, eatSpec.scale, snapTransform);
      setBowlVisible(pet.waterBowl, false, [1, 1, 1], snapTransform);
    }
  }

  function stepFeedBowlSlide(dt: number, loopCycle: boolean) {
    feedTimerSec = loopCycle
      ? (feedTimerSec + dt) % FEED_CYCLE_SEC
      : feedTimerSec + dt;
    const eater = pets.get(feedTargetPet);
    if (!eater) return;

    const rawT = (feedTimerSec - FEED_PUSH_START_SEC) / FEED_PUSH_DURATION_SEC;
    const clampedT = Math.max(0, Math.min(1, rawT));
    const smoothT = clampedT * clampedT * (3 - 2 * clampedT);
    eater.foodBowl.position.z =
      feedBowlBaseZ + FEED_BOWL_TRAVEL_M * (1 - smoothT);

    if (loopCycle && feedTimerSec < FEED_EAT_START_SEC) {
      if (feedEatTriggered) {
        feedEatTriggered = false;
        playClipInternal(eater, 'Idle', 0.2, true);
      }
      return;
    }

    if (!feedEatTriggered && feedTimerSec >= FEED_EAT_START_SEC) {
      feedEatTriggered = true;
      playClipInternal(eater, 'Eat', FEED_EAT_BLEND_SEC, true);
    }
  }

  function applyDuetBeat(beatIdx: number, fadeSec = 0.3) {
    const beat = PET_PLAY_DUET_BEATS[beatIdx] ?? PET_PLAY_DUET_BEATS[0];
    const milo = pets.get('milo');
    const cuking = pets.get('cuking');
    if (milo) {
      milo.activeExpression = beat.milo.expression;
      milo.targetRotY = milo.duetRotY;
      playClipInternal(milo, beat.milo.clip, fadeSec);
    }
    if (cuking) {
      cuking.activeExpression = beat.cuking.expression;
      cuking.targetRotY = cuking.duetRotY;
      playClipInternal(cuking, beat.cuking.clip, fadeSec);
    }
    activeDuetBeat = beatIdx;
    duetBeatTimerSec = 0;
    duetBeatDurationSec = beat.durationSec * (0.85 + Math.random() * 0.4);
  }

  function applyStoryGreeting(
    reaction: Exclude<PetStoryReaction, 'duet'>,
    fadeSec = 0.28
  ) {
    const milo = pets.get('milo');
    const cuking = pets.get('cuking');

    if (reaction === 'pet-head' || reaction === 'shake-paw') {
      if (milo) {
        milo.activeExpression = 'Happy';
        milo.targetRotY = resolvePairedPetYaw(reaction);
        const preferred = reaction === 'pet-head' ? 'Receive_Pet' : 'Give_Paw';
        const fallback = reaction === 'pet-head' ? 'Sit_Idle' : 'Paw';
        playClipInternal(
          milo,
          milo.clips.has(preferred) ? preferred : fallback,
          fadeSec
        );
      }
      if (cuking) {
        cuking.activeExpression =
          reaction === 'pet-head' ? 'Curious' : 'Happy';
        cuking.targetRotY = cuking.greetRotY;
        playClipInternal(
          cuking,
          reaction === 'pet-head' ? 'Look_Up' : 'Meow',
          fadeSec
        );
      }
      return;
    }

    if (reaction === 'chat-cuking') {
      if (cuking) {
        cuking.activeExpression = 'Happy';
        cuking.targetRotY = resolvePairedPetYaw('chat-cuking');
        playClipInternal(cuking, 'Knead', fadeSec);
      }
      if (milo) {
        milo.activeExpression = 'Curious';
        milo.targetRotY = milo.duetRotY;
        playClipInternal(milo, 'Sit_Idle', fadeSec);
      }
      return;
    }

    if (reaction === 'feed-cuking') {
      startFeedBowlSlide('cuking', fadeSec, false);
      if (milo) {
        milo.activeExpression = 'Curious';
        milo.targetRotY = milo.duetRotY;
        playClipInternal(milo, 'Sit_Idle', fadeSec);
      }
      return;
    }

    startFeedBowlSlide('milo', fadeSec, false);
    if (cuking) {
      cuking.activeExpression = 'Curious';
      cuking.targetRotY = cuking.greetRotY;
      playClipInternal(cuking, 'Look_Up', fadeSec);
    }
  }

  return {
    mountPets(payload) {
      interactionsConfig = payload.interactions;

      const setupOne = (
        id: PetId,
        species: PetSpecies,
        gltf: GLTF,
        homePos: THREE.Vector3,
        duetRotY: number,
        greetRotY: number,
        labRotY: number,
        hotspotId: HotspotId,
        shadowRadius: number
      ): ManagedPet => {
        const holder = new THREE.Group();
        holder.name = hotspotId;
        holder.position.copy(homePos);
        holder.rotation.y = duetRotY;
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
          activeExpression: 'Happy',
          homePos: homePos.clone(),
          targetPos: homePos.clone(),
          duetRotY,
          greetRotY,
          labRotY,
          targetRotY: duetRotY,
        };
      };

      const anchor = payload.petCornerAnchor;
      const miloHome = new THREE.Vector3(
        anchor.x - 0.16,
        anchor.y,
        anchor.z + 0.08
      );
      const cukingHome = new THREE.Vector3(
        anchor.x + 0.36,
        anchor.y,
        anchor.z + 0.04
      );

      const milo = setupOne(
        'milo',
        'dog',
        payload.miloGltf,
        miloHome,
        Math.PI * 0.34,
        0.22,
        Math.PI * 0.16,
        'Pet_Milo',
        0.31
      );
      const cuking = setupOne(
        'cuking',
        'cat',
        payload.cukingGltf,
        cukingHome,
        -Math.PI * 0.32,
        -0.44,
        -Math.PI * 0.16,
        'Pet_Cuking',
        0.24
      );

      for (const extraClip of payload.miloExtraClips) {
        if (!milo.clips.has(extraClip.name)) {
          milo.clips.set(extraClip.name, extraClip);
        }
      }

      pets.set('milo', milo);
      pets.set('cuking', cuking);

      duetActive = true;
      duetBeatTimerSec = 0;
      if (prefersReducedMotion) {
        playClipInternal(milo, 'Wag_Tail', 0);
        playClipInternal(cuking, 'Tail_Flick', 0);
        activeDuetBeat = 0;
      } else {
        applyDuetBeat(pickNextPetDuetBeatIndex(-1), 0);
      }
    },

    registerExtraClips(clips) {
      const milo = pets.get('milo');
      if (!milo) return;
      for (const extraClip of clips) {
        if (!milo.clips.has(extraClip.name)) {
          milo.clips.set(extraClip.name, extraClip);
        }
      }
    },

    playClip(petId, clipName) {
      duetActive = false;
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
      duetActive = false;
      pairedLabPair = null;
      const activePet = pets.get(petId);
      if (activePet) {
        activePet.targetPos.copy(activePet.homePos);
        activePet.targetRotY = activePet.labRotY;
      }
      const inactiveId: PetId = petId === 'milo' ? 'cuking' : 'milo';
      const inactivePet = pets.get(inactiveId);
      if (inactivePet) {
        inactivePet.targetPos.copy(inactivePet.homePos);
        inactivePet.targetRotY = inactivePet.duetRotY;
        const calmClip = inactiveId === 'milo' ? 'Wag_Tail' : 'Sit_Idle';
        if (inactivePet.currentClipName !== calmClip) {
          playClipInternal(inactivePet, calmClip, 0.28);
        }
      }
      return petId;
    },

    stagePairedLab(pairId) {
      duetActive = false;
      pairedLabPair = pairId;
      activeStoryReaction = 'duet';

      const milo = pets.get('milo');
      const cuking = pets.get('cuking');

      if (
        pairId === 'feed-cuking' ||
        pairId === 'chat-cuking' ||
        pairId === 'play-cuking'
      ) {
        if (milo) {
          milo.targetPos.copy(milo.homePos);
          milo.targetRotY = milo.duetRotY;
          playClipInternal(milo, 'Sit_Idle', 0.25);
        }
        if (!cuking) return;
        if (cuking.currentAction) {
          cuking.currentAction.stop();
          cuking.currentAction = null;
        }
        cuking.targetPos.copy(cuking.homePos);
        cuking.holder.position.copy(cuking.homePos);

        if (pairId === 'feed-cuking') {
          startFeedBowlSlide('cuking', 0, true);
          return;
        }

        const yaw = resolvePairedPetYaw(pairId);
        cuking.targetRotY = yaw;
        cuking.holder.rotation.y = yaw;
        cuking.activeExpression = 'Happy';
        playClipInternal(
          cuking,
          pairId === 'chat-cuking' ? 'Knead' : 'Pounce',
          0
        );
        return;
      }

      if (cuking) {
        cuking.targetPos.copy(cuking.homePos);
        cuking.targetRotY = cuking.greetRotY;
        playClipInternal(cuking, 'Sit_Idle', 0.25);
      }
      if (!milo) return;
      if (milo.currentAction) {
        milo.currentAction.stop();
        milo.currentAction = null;
      }

      if (pairId === 'throw-ball') {
        const c = Math.cos(0.62);
        const s = Math.sin(0.62);
        milo.targetPos.set(
          -0.08 + 0.3 * c + 0.64 * s,
          0,
          -0.45 - 0.3 * s + 0.64 * c
        );
        milo.targetRotY = 0.62;
        milo.holder.position.copy(milo.targetPos);
        milo.holder.rotation.y = milo.targetRotY;
        milo.activeExpression = 'Happy';
        playClipInternal(
          milo,
          milo.clips.has('Chase_Ball') ? 'Chase_Ball' : 'Run',
          0
        );
        return;
      }

      milo.targetPos.copy(milo.homePos);
      milo.holder.position.copy(milo.homePos);

      if (pairId === 'feed-pet') {
        startFeedBowlSlide('milo', 0, true);
        return;
      }

      const yaw = resolvePairedPetYaw(pairId);
      milo.targetRotY = yaw;
      milo.holder.rotation.y = yaw;
      milo.activeExpression = 'Happy';
      const preferred = pairId === 'pet-head' ? 'Receive_Pet' : 'Give_Paw';
      const fallback = pairId === 'pet-head' ? 'Sit_Idle' : 'Paw';
      playClipInternal(milo, milo.clips.has(preferred) ? preferred : fallback, 0);
    },

    resetToResting() {
      duetActive = true;
      pairedLabPair = null;
      duetBeatTimerSec = 0;
      activeStoryReaction = 'duet';
      for (const pet of pets.values()) {
        pet.targetPos.copy(pet.homePos);
      }
      if (prefersReducedMotion) {
        const milo = pets.get('milo');
        const cuking = pets.get('cuking');
        if (milo) {
          milo.targetRotY = milo.duetRotY;
          playClipInternal(milo, 'Wag_Tail', 0.3);
        }
        if (cuking) {
          cuking.targetRotY = cuking.duetRotY;
          playClipInternal(cuking, 'Tail_Flick', 0.3);
        }
        return;
      }
      applyDuetBeat(pickNextPetDuetBeatIndex(activeDuetBeat), 0.32);
    },

    update(dt, storyReaction = 'duet') {
      if (pairedLabPair === 'feed-pet' || pairedLabPair === 'feed-cuking') {
        stepFeedBowlSlide(dt, true);
      } else if (duetActive && !prefersReducedMotion && pets.size > 0) {
        if (storyReaction !== 'duet') {
          if (storyReaction !== activeStoryReaction) {
            activeStoryReaction = storyReaction;
            activeDuetBeat = -1;
            applyStoryGreeting(storyReaction, 0.28);
          } else if (
            storyReaction === 'feed-pet' ||
            storyReaction === 'feed-cuking'
          ) {
            stepFeedBowlSlide(dt, false);
          }
        } else {
          if (activeStoryReaction !== 'duet') {
            activeStoryReaction = 'duet';
            applyDuetBeat(pickNextPetDuetBeatIndex(activeDuetBeat), 0.3);
          } else {
            duetBeatTimerSec += dt;
            if (duetBeatTimerSec >= duetBeatDurationSec) {
              applyDuetBeat(pickNextPetDuetBeatIndex(activeDuetBeat), 0.28);
            }
          }
        }
      }

      const lambda = 7.5;
      for (const pet of pets.values()) {
        pet.mixer.update(dt);
        pet.holder.position.x = THREE.MathUtils.damp(
          pet.holder.position.x,
          pet.targetPos.x,
          lambda,
          dt
        );
        pet.holder.position.y = THREE.MathUtils.damp(
          pet.holder.position.y,
          pet.targetPos.y,
          lambda,
          dt
        );
        pet.holder.position.z = THREE.MathUtils.damp(
          pet.holder.position.z,
          pet.targetPos.z,
          lambda,
          dt
        );
        pet.holder.rotation.y = THREE.MathUtils.damp(
          pet.holder.rotation.y,
          pet.targetRotY,
          lambda,
          dt
        );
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
