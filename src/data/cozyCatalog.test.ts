import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHARACTER_ROSTER,
  COZY_EDITIONS,
  EVERYDAY_ANIMATIONS,
  FACIAL_EXPRESSIONS,
  HAND_MORPHS,
  HOTSPOT_CONFIG,
  JOB_ANIMATIONS,
  STUDIO_FAQS,
  STUDIO_LINKS,
  SWEATER_SWATCHES,
  UNIVERSE_VOLUMES,
  resolveHotspotAction,
} from './cozyCatalog';

test('COZY_EDITIONS exposes exact Free Sample, Full Pack, and Pro Blender tiers', () => {
  assert.equal(COZY_EDITIONS.length, 3);
  assert.deepEqual(
    COZY_EDITIONS.map((e) => [e.id, e.priceNumeric]),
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

test('animation and morph inventories match Cozy & Friends technical spec', () => {
  assert.equal(EVERYDAY_ANIMATIONS.length, 26);
  assert.equal(JOB_ANIMATIONS.length, 13);
  assert.equal(EVERYDAY_ANIMATIONS.length + JOB_ANIMATIONS.length, 39);
  assert.equal(FACIAL_EXPRESSIONS.length, 12);
  assert.equal(HAND_MORPHS.length, 6);
  assert.ok(SWEATER_SWATCHES.length >= 6);
});

test('UNIVERSE_VOLUMES includes released Vol. 01 and in-development Vol. 02 with valid store URLs', () => {
  assert.equal(UNIVERSE_VOLUMES.length, 2);
  const vol1 = UNIVERSE_VOLUMES[0];
  const vol2 = UNIVERSE_VOLUMES[1];
  assert.equal(vol1.status, 'released');
  assert.equal(vol1.gumroadUrl, 'https://rushdaydev.gumroad.com/l/cozy-and-friends');
  assert.equal(vol1.itchUrl, 'https://rushdaydev.itch.io/cozy-and-friends');
  assert.equal(vol2.id, 'cozy-and-pets');
  assert.equal(vol2.status, 'in-development');
});

test('resolveHotspotAction maps wooden signposts, characters, and props accurately', () => {
  assert.deepEqual(resolveHotspotAction('Sign_Packs'), { kind: 'modal', modal: 'packs', section: 'vol1' });
  assert.deepEqual(resolveHotspotAction('Sign_Cast'), { kind: 'modal', modal: 'cast' });
  assert.deepEqual(resolveHotspotAction('Sign_Free'), { kind: 'modal', modal: 'free-raka' });
  assert.deepEqual(resolveHotspotAction('Sign_Studio'), { kind: 'modal', modal: 'studio' });
  assert.deepEqual(resolveHotspotAction('Prop_PetCorner'), { kind: 'modal', modal: 'packs', section: 'vol2' });
  assert.deepEqual(resolveHotspotAction('Prop_DeskLamp'), { kind: 'toggle-mood' });
  assert.deepEqual(resolveHotspotAction('Prop_CoffeeMug'), { kind: 'coffee-steam' });
  assert.deepEqual(resolveHotspotAction('Character_Raka'), { kind: 'character', characterId: 'raka' });
  assert.deepEqual(resolveHotspotAction('Character_Lila'), { kind: 'character', characterId: 'lila' });
  assert.ok(HOTSPOT_CONFIG.Sign_Packs.tooltip.length > 0);
});

test('catalog copy contains zero legacy ApexFrame video-agency terms', () => {
  const serialized = JSON.stringify({
    UNIVERSE_VOLUMES,
    COZY_EDITIONS,
    STUDIO_FAQS,
    STUDIO_LINKS,
  }).toLowerCase();

  assert.equal(serialized.includes('apexframe'), false);
  assert.equal(serialized.includes('pilot short'), false);
  assert.equal(serialized.includes('elevenlabs'), false);
});
