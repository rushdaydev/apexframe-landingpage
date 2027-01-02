import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import {
  applyPetExpressionPreset,
  DEFAULT_PET_INTERACTIONS,
  getPetClipsForSpecies,
  isPetSubject,
  PET_PLAY_DUET_BEATS,
  resolvePetBowlSpec,
  resolvePetDuetBeatIndex,
} from './petController';

test('isPetSubject distinguishes pets from human characters', () => {
  assert.equal(isPetSubject('milo'), true);
  assert.equal(isPetSubject('cuking'), true);
  assert.equal(isPetSubject('raka'), false);
  assert.equal(isPetSubject('lila'), false);
});

test('getPetClipsForSpecies returns 30 clips tailored to dog or cat species', () => {
  const dogClips = getPetClipsForSpecies('dog');
  const catClips = getPetClipsForSpecies('cat');

  assert.equal(dogClips.length, 30);
  assert.equal(catClips.length, 30);
  assert.ok(dogClips.includes('Bark'));
  assert.ok(dogClips.includes('Wag_Tail'));
  assert.ok(!dogClips.includes('Meow'));

  assert.ok(catClips.includes('Meow'));
  assert.ok(catClips.includes('Groom'));
  assert.ok(!catClips.includes('Bark'));
});

test('applyPetExpressionPreset syncs split primitives and respects dog/cat mouth rules', () => {
  const root = new THREE.Group();
  const makeMesh = (name: string) => {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(),
      new THREE.MeshStandardMaterial()
    );
    mesh.name = name;
    mesh.morphTargetDictionary = {
      Smile_Happy: 0,
      Pet_Pant: 1,
      Pet_Curious: 2,
      Sleep_Closed: 3,
    };
    mesh.morphTargetInfluences = [0, 0, 0, 0];
    root.add(mesh);
    return mesh;
  };

  const eyes1 = makeMesh('GEO_Eyes_1');
  const mouth = makeMesh('GEO_Mouth');

  // Dog Happy activates Smile_Happy + Pet_Pant
  applyPetExpressionPreset(root, 'Happy', 'dog', 'Idle');
  assert.deepEqual(eyes1.morphTargetInfluences, [0.85, 0.65, 0, 0]);
  assert.deepEqual(mouth.morphTargetInfluences, [0.85, 0.65, 0, 0]);

  // Cat Happy omits Pet_Pant
  applyPetExpressionPreset(root, 'Happy', 'cat', 'Idle');
  assert.deepEqual(eyes1.morphTargetInfluences, [0.85, 0, 0, 0]);

  // Dog Eat clears Smile_Happy and Pet_Pant
  applyPetExpressionPreset(root, 'Happy', 'dog', 'Eat');
  assert.deepEqual(mouth.morphTargetInfluences, [0, 0, 0, 0]);

  // Sleep clip forces Sleep_Closed = 1.0
  applyPetExpressionPreset(root, 'Curious', 'dog', 'Sleep');
  assert.deepEqual(eyes1.morphTargetInfluences, [0, 0, 0, 1]);
});

test('resolvePetBowlSpec returns exact food and water transforms for Milo and Cuking', () => {
  const miloEat = resolvePetBowlSpec('milo', 'Eat', DEFAULT_PET_INTERACTIONS);
  assert.equal(miloEat.kind, 'food');
  assert.ok(Math.abs(miloEat.position[2] - 0.308237) < 1e-6);

  const cukingDrink = resolvePetBowlSpec(
    'cuking',
    'Drink',
    DEFAULT_PET_INTERACTIONS
  );
  assert.equal(cukingDrink.kind, 'water');
  assert.ok(Math.abs(cukingDrink.position[2] - 0.199864) < 1e-6);
  assert.ok(cukingDrink.scale[1] > 1.3);

  const miloIdle = resolvePetBowlSpec('milo', 'Idle', DEFAULT_PET_INTERACTIONS);
  assert.equal(miloIdle.kind, 'none');
});

test('resolvePetDuetBeatIndex cycles smoothly through Milo & Cuking playful beats', () => {
  assert.equal(PET_PLAY_DUET_BEATS.length, 4);
  assert.equal(resolvePetDuetBeatIndex(0), 0);
  assert.equal(resolvePetDuetBeatIndex(3.1), 1);
  assert.equal(resolvePetDuetBeatIndex(5.7), 2);
  assert.equal(resolvePetDuetBeatIndex(8.2), 3);
  // Loops cleanly back to beat 0 after full cycle (10.8s)
  assert.equal(resolvePetDuetBeatIndex(10.9), 0);
});
