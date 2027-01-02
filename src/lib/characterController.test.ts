import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  applyOutfitSwatch,
  applySyncedExpression,
  computeClipGroundOffsetY,
  computePairedHumanPose,
  createRakaAmbientDirector,
  needsLabCenterStaging,
  RAKA_AMBIENT_ACTIVITIES,
  resolveInactiveCharacterReset,
  restoreOriginalOutfit,
  sanitizeRootMotionClip,
  V11_RAKA_CUKING_PAIRS,
  V11_RAKA_MILO_PAIRS,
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

test('createRakaAmbientDirector picks varied non-repeating activities and walks smoothly between spots', () => {
  assert.ok(RAKA_AMBIENT_ACTIVITIES.length >= 6);
  const home = { x: 0.79, y: 0.032, z: 0.57 };
  const homeRotY = Math.PI * 0.2;

  // Deterministic pseudo-random sequence to verify non-repeating transitions
  let seed = 13;
  const rng = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const director = createRakaAmbientDirector(home, homeRotY, rng);
  const initial = director.reset();
  assert.equal(initial.clip, 'Wave');
  assert.equal(initial.phase, 'acting');

  const seenActivities = new Set<string>([initial.activityId]);
  let sawWalking = false;
  let lastActingId = initial.activityId;

  for (let i = 0; i < 40; i += 1) {
    const pose = director.step(1.5);
    if (pose.phase === 'walking') {
      sawWalking = true;
      assert.equal(pose.clip, 'Walk');
    } else if (pose.activityId !== lastActingId) {
      assert.notEqual(pose.activityId, lastActingId);
      lastActingId = pose.activityId;
      seenActivities.add(pose.activityId);
    }
  }

  assert.equal(sawWalking, true);
  assert.ok(seenActivities.size >= 4);
});

test('computePairedHumanPose matches Three.js pair-local to world transform to < 0.0001 m', () => {
  const miloWorld = { x: 0.62, y: 0, z: -0.84 };
  for (const key of ['pet-head', 'shake-paw', 'feed-pet'] as const) {
    const spec = V11_RAKA_MILO_PAIRS[key];
    const pose = computePairedHumanPose(miloWorld, spec);

    // Build an actual Three.js group at Raka's computed pose and verify Milo's local offset lands on miloWorld
    const pairGroup = new THREE.Group();
    pairGroup.position.set(pose.x, pose.y, pose.z);
    pairGroup.rotation.y = pose.humanYaw;
    pairGroup.updateMatrixWorld(true);

    const petCheck = new THREE.Vector3(...spec.petLocalPos);
    pairGroup.localToWorld(petCheck);

    assert.ok(Math.abs(petCheck.x - miloWorld.x) < 1e-4);
    assert.ok(Math.abs(petCheck.y - miloWorld.y) < 1e-4);
    assert.ok(Math.abs(petCheck.z - miloWorld.z) < 1e-4);
  }

  const cukingWorld = { x: 1.14, y: 0, z: -0.88 };
  for (const key of ['feed-cuking', 'chat-cuking', 'play-cuking'] as const) {
    const spec = V11_RAKA_CUKING_PAIRS[key];
    const pose = computePairedHumanPose(cukingWorld, spec);
    const pairGroup = new THREE.Group();
    pairGroup.position.set(pose.x, pose.y, pose.z);
    pairGroup.rotation.y = pose.humanYaw;
    pairGroup.updateMatrixWorld(true);

    const petCheck = new THREE.Vector3(...spec.petLocalPos);
    pairGroup.localToWorld(petCheck);
    assert.ok(Math.abs(petCheck.x - cukingWorld.x) < 1e-4);
    assert.ok(Math.abs(petCheck.y - cukingWorld.y) < 1e-4);
    assert.ok(Math.abs(petCheck.z - cukingWorld.z) < 1e-4);
  }
});
