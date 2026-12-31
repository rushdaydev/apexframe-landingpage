import * as THREE from 'three';

export type FloorPropKind = 'none' | 'stool' | 'futon';
export type HandPropKind = 'none' | 'phone' | 'coffee';

export type ClipPropSpec = {
  floorProp: FloorPropKind;
  handProp: HandPropKind;
  handMorph: 'Hand_Phone' | 'Hand_Grip' | null;
  usesDeskChair: boolean;
  groundOffsetY: number;
};

const STOOL_CLIPS = new Set(['Sit_Idle', 'Sit_Talk']);

/**
 * Maps each animation clip to its interactive Rig Lab prop (floor furniture or
 * hand-socket prop), hand pose morph, desk-chair usage, and calibrated Y offset.
 */
export function resolveClipPropSpec(clipName: string): ClipPropSpec {
  if (clipName === 'Sit_Type') {
    return {
      floorProp: 'none',
      handProp: 'none',
      handMorph: null,
      usesDeskChair: true,
      groundOffsetY: -0.135,
    };
  }
  if (STOOL_CLIPS.has(clipName)) {
    return {
      floorProp: 'stool',
      handProp: 'none',
      handMorph: null,
      usesDeskChair: false,
      groundOffsetY: -0.165,
    };
  }
  if (clipName === 'Sleep_LieDown') {
    return {
      floorProp: 'futon',
      handProp: 'none',
      handMorph: null,
      usesDeskChair: false,
      groundOffsetY: -0.37,
    };
  }
  if (clipName === 'Look_Phone') {
    return {
      floorProp: 'none',
      handProp: 'phone',
      handMorph: 'Hand_Phone',
      usesDeskChair: false,
      groundOffsetY: 0,
    };
  }
  if (clipName === 'Sip_Coffee') {
    return {
      floorProp: 'none',
      handProp: 'coffee',
      handMorph: 'Hand_Grip',
      usesDeskChair: false,
      groundOffsetY: 0,
    };
  }
  return {
    floorProp: 'none',
    handProp: 'none',
    handMorph: null,
    usesDeskChair: false,
    groundOffsetY: 0,
  };
}

function makeClayMat(
  color: string,
  ownedMaterials: Set<THREE.Material>,
  syncedMats: THREE.MeshStandardMaterial[],
  opts?: { roughness?: number; emissive?: string; emissiveIntensity?: number }
): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: opts?.roughness ?? 0.88,
    metalness: 0,
    envMapIntensity: 0.24,
    emissive: opts?.emissive ? new THREE.Color(opts.emissive) : undefined,
    emissiveIntensity: opts?.emissiveIntensity ?? 0,
  });
  ownedMaterials.add(mat);
  syncedMats.push(mat);
  return mat;
}

/**
 * Handcrafted matte clay pastel wooden stool (plush cushion top at y = 0.335 m)
 * calibrated to sit flush under the Sit_Idle / Sit_Talk pelvis (0.450 - 0.165 = 0.285 m
 * nestled softly into the rounded cushion with zero air gap).
 */
export function createStoolProp(
  shadowTex: THREE.Texture,
  ownedGeometries: Set<THREE.BufferGeometry>,
  ownedMaterials: Set<THREE.Material>,
  syncedMats: THREE.MeshStandardMaterial[]
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'RigLab_Stool';

  const woodMat = makeClayMat('#E2B998', ownedMaterials, syncedMats);
  const cushionMat = makeClayMat('#EDF3EE', ownedMaterials, syncedMats, {
    roughness: 0.92,
  });

  // Wooden seat rim
  const rimGeo = new THREE.CylinderGeometry(0.235, 0.225, 0.052, 28);
  ownedGeometries.add(rimGeo);
  const rim = new THREE.Mesh(rimGeo, woodMat);
  rim.position.set(0, 0.282, -0.045);
  group.add(rim);

  // Soft plush seat cushion (top at y = 0.335 m so pelvis sits warmly nestled)
  const cushionGeo = new THREE.CylinderGeometry(0.222, 0.232, 0.054, 28);
  ownedGeometries.add(cushionGeo);
  const cushion = new THREE.Mesh(cushionGeo, cushionMat);
  cushion.position.set(0, 0.31, -0.045);
  group.add(cushion);

  // 4 chunky splayed wooden legs reaching cleanly from seat to rug
  const legGeo = new THREE.CylinderGeometry(0.027, 0.022, 0.285, 16);
  ownedGeometries.add(legGeo);
  const footGeo = new THREE.SphereGeometry(0.024, 12, 10);
  ownedGeometries.add(footGeo);

  for (let i = 0; i < 4; i += 1) {
    const angle = Math.PI / 4 + (i * Math.PI) / 2;
    const leg = new THREE.Mesh(legGeo, woodMat);
    const r = 0.155;
    leg.position.set(
      Math.cos(angle) * r,
      0.142,
      -0.045 + Math.sin(angle) * r
    );
    leg.rotation.z = -Math.cos(angle) * 0.13;
    leg.rotation.x = Math.sin(angle) * 0.13;
    group.add(leg);

    const foot = new THREE.Mesh(footGeo, woodMat);
    foot.position.set(
      Math.cos(angle) * (r + 0.018),
      0.018,
      -0.045 + Math.sin(angle) * (r + 0.018)
    );
    group.add(foot);
  }

  // Soft contact shadow disk on rug
  const shadowGeo = new THREE.PlaneGeometry(0.68, 0.68);
  ownedGeometries.add(shadowGeo);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  ownedMaterials.add(shadowMat);
  const shadow = new THREE.Mesh(shadowGeo, shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, 0.004, -0.045);
  group.add(shadow);

  group.visible = false;
  group.scale.setScalar(0.001);
  return group;
}

/**
 * Handcrafted pastel floor futon mattress (top at y = 0.10 m) + plush pillow
 * aligned with Sleep_LieDown (head at local -Z, feet at local +Z, offsetY = -0.37 m).
 */
export function createFutonProp(
  shadowTex: THREE.Texture,
  ownedGeometries: Set<THREE.BufferGeometry>,
  ownedMaterials: Set<THREE.Material>,
  syncedMats: THREE.MeshStandardMaterial[]
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'RigLab_Futon';

  const mattressMat = makeClayMat('#FAF0E6', ownedMaterials, syncedMats, {
    roughness: 0.94,
  });
  const quiltMat = makeClayMat('#F2B8A6', ownedMaterials, syncedMats, {
    roughness: 0.93,
  });
  const pillowMat = makeClayMat('#DFCEEB', ownedMaterials, syncedMats, {
    roughness: 0.94,
  });

  // Main rounded futon pad (width 0.78 m, height 0.10 m, length 1.38 m, centered z = +0.12)
  const padGeo = new THREE.BoxGeometry(0.76, 0.095, 1.34);
  ownedGeometries.add(padGeo);
  const pad = new THREE.Mesh(padGeo, mattressMat);
  pad.position.set(0, 0.05, 0.12);
  group.add(pad);

  // Soft rounded side bolsters for pillowy clay silhouette
  const sideGeo = new THREE.CapsuleGeometry(0.048, 1.24, 6, 12);
  ownedGeometries.add(sideGeo);
  for (const sx of [-0.38, 0.38]) {
    const side = new THREE.Mesh(sideGeo, mattressMat);
    side.rotation.x = Math.PI / 2;
    side.position.set(sx, 0.05, 0.12);
    group.add(side);
  }
  const endGeo = new THREE.CapsuleGeometry(0.048, 0.68, 6, 12);
  ownedGeometries.add(endGeo);
  for (const sz of [-0.55, 0.79]) {
    const end = new THREE.Mesh(endGeo, mattressMat);
    end.rotation.z = Math.PI / 2;
    end.position.set(0, 0.05, sz);
    group.add(end);
  }

  // Folded pastel coral quilt accent at foot end of the futon
  const quiltGeo = new THREE.BoxGeometry(0.79, 0.04, 0.38);
  ownedGeometries.add(quiltGeo);
  const quilt = new THREE.Mesh(quiltGeo, quiltMat);
  quilt.position.set(0, 0.088, 0.58);
  group.add(quilt);

  // Plush rounded lavender pillow cradled under character's head (z = -0.26)
  const pillowGeo = new THREE.SphereGeometry(0.14, 20, 14);
  ownedGeometries.add(pillowGeo);
  const pillow = new THREE.Mesh(pillowGeo, pillowMat);
  pillow.scale.set(1.7, 0.42, 1.05);
  pillow.position.set(0, 0.115, -0.26);
  group.add(pillow);

  // Soft contact shadow underneath futon
  const shadowGeo = new THREE.PlaneGeometry(1.18, 1.78);
  ownedGeometries.add(shadowGeo);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
  });
  ownedMaterials.add(shadowMat);
  const shadow = new THREE.Mesh(shadowGeo, shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, 0.004, 0.12);
  group.add(shadow);

  group.visible = false;
  group.scale.setScalar(0.001);
  return group;
}

/**
 * Handcrafted pastel clay smartphone attached directly to `Hand.L` during `Look_Phone`.
 * Uses the exact Blender-measured upright basis in `Hand.L` local space at mid-clip
 * so the phone sits snugly inside the cupped `Hand_Phone` palm and tilts naturally
 * toward the character's downward gaze.
 */
export function createPhoneProp(
  ownedGeometries: Set<THREE.BufferGeometry>,
  ownedMaterials: Set<THREE.Material>,
  syncedMats: THREE.MeshStandardMaterial[]
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'RigLab_Smartphone';

  // Anchor at exact Hand.L mesh center and rotate into world-upright (+Y up, +Z front, +X left)
  group.position.set(0.002, 0.076, -0.001);

  const uprightFrame = new THREE.Group();
  uprightFrame.rotation.set(-1.717, 0.112, -1.509, 'XYZ');

  const phoneMeshGroup = new THREE.Group();
  const caseMat = makeClayMat('#C5B3E0', ownedMaterials, syncedMats, {
    roughness: 0.62,
  });
  const screenMat = makeClayMat('#EAF6FF', ownedMaterials, syncedMats, {
    roughness: 0.25,
    emissive: '#CFE8FF',
    emissiveIntensity: 0.65,
  });
  const camMat = makeClayMat('#3F3654', ownedMaterials, syncedMats, {
    roughness: 0.45,
  });

  // Compact chibi-proportioned smartphone (width X, height Y, thickness Z)
  const bodyGeo = new THREE.BoxGeometry(0.064, 0.112, 0.013);
  ownedGeometries.add(bodyGeo);
  const body = new THREE.Mesh(bodyGeo, caseMat);
  phoneMeshGroup.add(body);

  // Glowing pastel screen on -Z side (facing character's eyes)
  const screenGeo = new THREE.PlaneGeometry(0.054, 0.098);
  ownedGeometries.add(screenGeo);
  const screen = new THREE.Mesh(screenGeo, screenMat);
  screen.rotation.y = Math.PI;
  screen.position.set(0, 0, -0.0072);
  phoneMeshGroup.add(screen);

  // Cute rear camera pill on +Z side (facing outward toward viewer)
  const camGeo = new THREE.BoxGeometry(0.018, 0.032, 0.004);
  ownedGeometries.add(camGeo);
  const cam = new THREE.Mesh(camGeo, camMat);
  cam.position.set(0.014, 0.028, 0.0075);
  phoneMeshGroup.add(cam);

  // Nestle lower half of phone inside cupped Hand_Phone palm, tilted ~28 deg toward eyes
  phoneMeshGroup.position.set(-0.012, 0.018, 0.016);
  phoneMeshGroup.rotation.set(-0.46, -0.14, 0.06);
  uprightFrame.add(phoneMeshGroup);
  group.add(uprightFrame);

  group.visible = false;
  group.scale.setScalar(0.001);
  return group;
}

/**
 * Handcrafted sky-blue clay coffee mug attached directly to `Hand.L` during `Sip_Coffee`.
 * Uses the exact Blender-measured upright basis in `Hand.L` local space at mid-sip
 * so the mug stays upright with the handle nestled inside the curled `Hand_Grip` hand.
 */
export function createCoffeeMugProp(
  ownedGeometries: Set<THREE.BufferGeometry>,
  ownedMaterials: Set<THREE.Material>,
  syncedMats: THREE.MeshStandardMaterial[]
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'RigLab_CoffeeMug';

  // Anchor at exact Hand.L mesh center and rotate into world-upright (+Y up, +Z front, +X left)
  group.position.set(0.003, 0.076, -0.001);

  const uprightFrame = new THREE.Group();
  uprightFrame.rotation.set(-0.895, -0.252, -0.166, 'XYZ');

  const mugGroup = new THREE.Group();
  const mugMat = makeClayMat('#A5C8E4', ownedMaterials, syncedMats, {
    roughness: 0.52,
  });
  const coffeeMat = makeClayMat('#4A3123', ownedMaterials, syncedMats, {
    roughness: 0.35,
  });

  const bodyGeo = new THREE.CylinderGeometry(0.043, 0.038, 0.088, 22);
  ownedGeometries.add(bodyGeo);
  const body = new THREE.Mesh(bodyGeo, mugMat);
  mugGroup.add(body);

  const coffeeGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.01, 18);
  ownedGeometries.add(coffeeGeo);
  const coffee = new THREE.Mesh(coffeeGeo, coffeeMat);
  coffee.position.set(0, 0.04, 0);
  mugGroup.add(coffee);

  // C-handle oriented on +X (toward character's left palm/fingers)
  const handleGeo = new THREE.TorusGeometry(0.023, 0.0075, 10, 18);
  ownedGeometries.add(handleGeo);
  const handle = new THREE.Mesh(handleGeo, mugMat);
  handle.position.set(0.042, 0, 0);
  mugGroup.add(handle);

  // Place handle right inside curled Hand_Grip fingers; mug sits upright in front of lips
  mugGroup.position.set(-0.046, 0.004, -0.012);
  mugGroup.rotation.set(0.18, 0.08, -0.06);
  uprightFrame.add(mugGroup);
  group.add(uprightFrame);

  group.visible = false;
  group.scale.setScalar(0.001);
  return group;
}
