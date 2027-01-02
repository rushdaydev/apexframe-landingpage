import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHARACTER_ROSTER,
  COZY_EDITIONS,
  COZY_PETS_EDITIONS,
  EVERYDAY_ANIMATIONS,
  FACIAL_EXPRESSIONS,
  HAND_MORPHS,
  HOTSPOT_CONFIG,
  JOB_ANIMATIONS,
  PET_CAT_ANIMATIONS,
  PET_DOG_ANIMATIONS,
  PET_EXPRESSION_PRESETS,
  PET_MORPH_TARGETS,
  PET_ROSTER,
  PET_SHARED_ANIMATIONS,
  PET_SOCKET_BONES,
  SHOWCASE_PETS,
  STUDIO_FAQS,
  STUDIO_LINKS,
  SWEATER_SWATCHES,
  UNIVERSE_VOLUMES,
  resolveHotspotAction,
} from './cozyCatalog';

test('COZY_EDITIONS and COZY_PETS_EDITIONS expose exact Free, Full, and Pro tiers', () => {
  assert.equal(COZY_EDITIONS.length, 3);
  assert.deepEqual(
    COZY_EDITIONS.map((e) => [e.id, e.priceNumeric]),
    [
      ['free-sample', 0],
      ['full-pack', 29],
      ['pro-blender', 49],
    ]
  );

  assert.equal(COZY_PETS_EDITIONS.length, 3);
  assert.deepEqual(
    COZY_PETS_EDITIONS.map((e) => [e.id, e.priceNumeric]),
    [
      ['free-sample', 0],
      ['full-pack', 29],
      ['pro-blender', 49],
    ]
  );
});

test('CHARACTER_ROSTER contains all 24 canonical characters (8 family + 16 workplace)', () => {
  assert.equal(CHARACTER_ROSTER.length, 24);
  const family = CHARACTER_ROSTER.filter((c) => c.category === 'family');
  const workplace = CHARACTER_ROSTER.filter((c) => c.category === 'workplace');
  assert.equal(family.length, 8);
  assert.equal(workplace.length, 16);

  const raka = CHARACTER_ROSTER.find((c) => c.id === 'raka');
  assert.ok(raka);
  assert.equal(raka.inFreeSample, true);
  assert.equal(raka.heightMeters, 1.4);

  const darma = CHARACTER_ROSTER.find((c) => c.id === 'darma');
  assert.ok(darma);
  assert.equal(darma.heightMeters, 1.78);
});

test('PET_ROSTER contains all 8 companion pets (4 dogs + 4 cats) with Milo as free sample', () => {
  assert.equal(PET_ROSTER.length, 8);
  const dogs = PET_ROSTER.filter((p) => p.species === 'dog');
  const cats = PET_ROSTER.filter((p) => p.species === 'cat');
  assert.equal(dogs.length, 4);
  assert.equal(cats.length, 4);

  const milo = PET_ROSTER.find((p) => p.id === 'milo');
  assert.ok(milo);
  assert.equal(milo.inFreeSample, true);
  assert.equal(milo.heightMeters, 0.49);

  const cuking = PET_ROSTER.find((p) => p.id === 'cuking');
  assert.ok(cuking);
  assert.equal(cuking.species, 'cat');
  assert.equal(cuking.heightMeters, 0.35);

  assert.equal(SHOWCASE_PETS.milo.species, 'dog');
  assert.equal(SHOWCASE_PETS.cuking.species, 'cat');
});

test('animation and morph inventories match Vol. 01 and Vol. 02 technical specs', () => {
  assert.equal(EVERYDAY_ANIMATIONS.length, 26);
  assert.equal(JOB_ANIMATIONS.length, 13);
  assert.equal(EVERYDAY_ANIMATIONS.length + JOB_ANIMATIONS.length, 39);
  assert.equal(FACIAL_EXPRESSIONS.length, 12);
  assert.equal(HAND_MORPHS.length, 6);
  assert.ok(SWEATER_SWATCHES.length >= 6);

  assert.equal(PET_SHARED_ANIMATIONS.length, 25);
  assert.equal(PET_DOG_ANIMATIONS.length, 5);
  assert.equal(PET_CAT_ANIMATIONS.length, 5);
  assert.equal(PET_MORPH_TARGETS.length, 11);
  assert.equal(PET_EXPRESSION_PRESETS.length, 10);
  assert.equal(PET_SOCKET_BONES.length, 6);
});

test('UNIVERSE_VOLUMES includes released Vol. 01 and released Vol. 02 with valid store URLs', () => {
  assert.equal(UNIVERSE_VOLUMES.length, 2);
  const vol1 = UNIVERSE_VOLUMES[0];
  const vol2 = UNIVERSE_VOLUMES[1];
  assert.equal(vol1.status, 'released');
  assert.equal(vol1.gumroadUrl, 'https://rushdaydev.gumroad.com/l/cozy-and-friends');
  assert.equal(vol1.itchUrl, 'https://rushdaydev.itch.io/cozy-and-friends');
  assert.equal(vol2.id, 'cozy-and-pets');
  assert.equal(vol2.status, 'released');
  assert.equal(vol2.gumroadUrl, 'https://rushdaydev.gumroad.com/l/cozy-and-pets');
  assert.equal(vol2.itchUrl, 'https://rushdaydev.itch.io/cozy-and-pets');
});

test('resolveHotspotAction maps wooden signposts, characters, pets, and props accurately', () => {
  assert.deepEqual(resolveHotspotAction('Sign_Packs'), { kind: 'modal', modal: 'packs', section: 'vol1' });
  assert.deepEqual(resolveHotspotAction('Sign_Cast'), { kind: 'modal', modal: 'cast' });
  assert.deepEqual(resolveHotspotAction('Sign_Free'), { kind: 'modal', modal: 'free-raka' });
  assert.deepEqual(resolveHotspotAction('Sign_Studio'), { kind: 'modal', modal: 'studio' });
  assert.deepEqual(resolveHotspotAction('Prop_PetCorner'), { kind: 'modal', modal: 'packs', section: 'vol2' });
  assert.deepEqual(resolveHotspotAction('Prop_DeskLamp'), { kind: 'toggle-mood' });
  assert.deepEqual(resolveHotspotAction('Prop_CoffeeMug'), { kind: 'coffee-steam' });
  assert.deepEqual(resolveHotspotAction('Character_Raka'), { kind: 'character', characterId: 'raka' });
  assert.deepEqual(resolveHotspotAction('Character_Lila'), { kind: 'character', characterId: 'lila' });
  assert.deepEqual(resolveHotspotAction('Pet_Milo'), { kind: 'character', characterId: 'milo' });
  assert.deepEqual(resolveHotspotAction('Pet_Cuking'), { kind: 'character', characterId: 'cuking' });
  assert.ok(HOTSPOT_CONFIG.Sign_Packs.tooltip.length > 0);
});

test('catalog copy contains zero legacy ApexFrame video-agency terms', () => {
  const serialized = JSON.stringify({
    UNIVERSE_VOLUMES,
    COZY_EDITIONS,
    COZY_PETS_EDITIONS,
    STUDIO_FAQS,
    STUDIO_LINKS,
  }).toLowerCase();

  assert.equal(serialized.includes('apexframe'), false);
  assert.equal(serialized.includes('pilot short'), false);
  assert.equal(serialized.includes('elevenlabs'), false);
});
