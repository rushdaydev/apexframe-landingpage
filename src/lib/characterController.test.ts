import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  applyOutfitSwatch,
  applySyncedExpression,
  computeClipGroundOffsetY,
  needsLabCenterStaging,
  RAKA_AMBIENT_BEATS,
  resolveInactiveCharacterReset,
  resolveRakaAmbientBeatIndex,
  restoreOriginalOutfit,
  sampleRakaAmbientPose,
  sanitizeRootMotionClip,
} from './characterController';

test('sanitizeRootMotionClip strips XZ translation on Root bone while preserving Y bounce and other tracks', () => {
  const rootPosTrack = new THREE.VectorKeyframeTrack(
    'Root.position',
    [0, 0.5, 1],
    [0, 0.02, 0, 0.25, 0.14, 0.72, 0.4, 0.03, 1.35]
  );
  const armRotTrack = new THREE.QuaternionKeyframeTrack(
    'Arm_L.quaternion',
    [0, 1],
    [0, 0, 0, 1, 0, 0.5, 0, 0.866]
  );
  const clip = new THREE.AnimationClip('Walk_Forward', 1, [rootPosTrack, armRotTrack]);

  const sanitized = sanitizeRootMotionClip(clip);
  const sanitizedRoot = sanitized.tracks.find((t) => t.name === 'Root.position');
  assert.ok(sanitizedRoot);

  // X and Z must remain anchored at initial frame (0, 0), while Y stays intact (0.02, 0.14, 0.03)
  assert.deepEqual(
    Array.from(sanitizedRoot.values).map((v) => Number(v.toFixed(3))),
    [0, 0.02, 0, 0, 0.14, 0, 0, 0.03, 0]
  );
  assert.equal(sanitized.tracks.length, 2);
});

test('applySyncedExpression updates identical morph weights across head, eyes, and eyebrows', () => {
  const root = new THREE.Group();
  const makeMorphMesh = (name: string) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial());
    mesh.name = name;
    mesh.morphTargetDictionary = { Smile_Happy: 0, Surprised: 1, Laugh_Big: 2 };
    mesh.morphTargetInfluences = [0, 0, 0];
    root.add(mesh);
    return mesh;
  };

  const head = makeMorphMesh('GEO_Body_Head');
  const eyes = makeMorphMesh('GEO_Eyes');
  const brows = makeMorphMesh('GEO_Eyebrows');

  applySyncedExpression(root, 'Laugh_Big', 0.9);
  assert.deepEqual(head.morphTargetInfluences, [0, 0, 0.9]);
  assert.deepEqual(eyes.morphTargetInfluences, [0, 0, 0.9]);
  assert.deepEqual(brows.morphTargetInfluences, [0, 0, 0.9]);

  applySyncedExpression(root, 'Neutral');
  assert.deepEqual(head.morphTargetInfluences, [0, 0, 0]);
  assert.deepEqual(eyes.morphTargetInfluences, [0, 0, 0]);
  assert.deepEqual(brows.morphTargetInfluences, [0, 0, 0]);
});

test('applyOutfitSwatch recolors MAT_Sweater and MAT_Rib and restores cleanly', () => {
  const root = new THREE.Group();
  const sweaterMat = new THREE.MeshStandardMaterial({ name: 'MAT_Sweater', color: '#B04A34' });
  const ribMat = new THREE.MeshStandardMaterial({ name: 'MAT_Rib', color: '#953221' });
  const skinMat = new THREE.MeshStandardMaterial({ name: 'MAT_Skin', color: '#E5956B' });

  const mesh = new THREE.Mesh(new THREE.BoxGeometry(), [sweaterMat, ribMat, skinMat]);
  root.add(mesh);

  const original = applyOutfitSwatch(root, {
    id: 'sage',
    label: 'Matcha Sage',
    sweaterHex: '#5F8D6B',
    ribHex: '#466D51',
  });

  assert.equal(`#${sweaterMat.color.getHexString()}`, '#5f8d6b');
  assert.equal(`#${ribMat.color.getHexString()}`, '#466d51');
  assert.equal(`#${skinMat.color.getHexString()}`, '#e5956b');

  restoreOriginalOutfit(root, original);
  assert.equal(`#${sweaterMat.color.getHexString()}`, '#b04a34');
  assert.equal(`#${ribMat.color.getHexString()}`, '#953221');
});

test('computeClipGroundOffsetY grounds Sleep_LieDown and seated clips cleanly while keeping Idle at 0', () => {
  assert.equal(computeClipGroundOffsetY('Idle'), 0);
  assert.equal(computeClipGroundOffsetY('Sit_Type'), -0.135);
  assert.equal(computeClipGroundOffsetY('Sit_Idle'), -0.165);
  assert.equal(computeClipGroundOffsetY('Sit_Talk'), -0.165);
  assert.equal(computeClipGroundOffsetY('Sleep_LieDown'), -0.37);
});

test('needsLabCenterStaging keeps Lila at desk chair for Sit_Type and stages other clips on front rug', () => {
  assert.equal(needsLabCenterStaging('lila', 'Sit_Type'), false);
  assert.equal(needsLabCenterStaging('lila', 'Sit_Idle'), true);
  assert.equal(needsLabCenterStaging('lila', 'Sit_Talk'), true);
  assert.equal(needsLabCenterStaging('lila', 'Wave'), true);
  assert.equal(needsLabCenterStaging('lila', 'Sleep_LieDown'), true);
  assert.equal(needsLabCenterStaging('raka', 'Wave'), false);
});

test('resolveInactiveCharacterReset returns Lila to Sit_Type when switching to Raka and vice versa', () => {
  assert.deepEqual(resolveInactiveCharacterReset('raka'), {
    inactiveId: 'lila',
    defaultClip: 'Sit_Type',
  });
  assert.deepEqual(resolveInactiveCharacterReset('lila'), {
    inactiveId: 'raka',
    defaultClip: 'Idle',
  });
});

test('sampleRakaAmbientPose coordinates Raka visits to Milo/Cuking, Lila, and left rug', () => {
  assert.equal(RAKA_AMBIENT_BEATS.length, 10);
  const home = { x: 0.79, y: 0.032, z: 0.57 };
  const homeRotY = Math.PI * 0.2;

  const start = sampleRakaAmbientPose(0, home, homeRotY);
  assert.equal(start.clip, 'Wave');
  assert.equal(start.lilaClip, 'Sit_Type');
  assert.equal(start.petReaction, 'duet');

  // Greeting Milo & Cuking (2.6 + 2.2 + 1.0 = 5.8s)
  const greetPets = sampleRakaAmbientPose(5.8, home, homeRotY);
  assert.equal(greetPets.clip, 'Talk');
  assert.equal(greetPets.petReaction, 'greet-look');
  assert.equal(greetPets.rotY, Math.PI);

  // Cheering with Milo & Cuking (2.6 + 2.2 + 3.4 + 0.5 = 8.7s)
  const cheerPets = sampleRakaAmbientPose(8.7, home, homeRotY);
  assert.equal(cheerPets.clip, 'Nod');
  assert.equal(cheerPets.petReaction, 'greet-cheer');

  // Chatting with Lila (2.6 + 2.2 + 3.4 + 2.4 + 2.4 + 1.0 = 14.0s)
  const chatLila = sampleRakaAmbientPose(14.0, home, homeRotY);
  assert.equal(chatLila.clip, 'Talk');
  assert.equal(chatLila.lilaClip, 'Sit_Talk');
  assert.equal(chatLila.petReaction, 'duet');
  assert.ok(chatLila.rotY < -1.5);

  // Sipping coffee on the left rug (20.0s)
  const sipLeft = sampleRakaAmbientPose(20.0, home, homeRotY);
  assert.equal(sipLeft.clip, 'Sip_Coffee');
  assert.equal(sipLeft.lilaClip, 'Sit_Type');
  assert.equal(sipLeft.rotY, homeRotY);

  // Loops cleanly after full cycle (28.8s)
  assert.equal(resolveRakaAmbientBeatIndex(29.0), 0);
});
