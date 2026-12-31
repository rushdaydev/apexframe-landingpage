import * as THREE from 'three';

export type FloorPropKind = 'none' | 'stool' | 'futon';
export type HandPropKind = 'none' | 'phone' | 'coffee';

export type ClipPropSpec = {
  floorProp: FloorPropKind;
  handProp: HandPropKind;
  usesDeskChair: boolean;
  groundOffsetY: number;
};

const STOOL_CLIPS = new Set(['Sit_Idle', 'Sit_Talk']);

/**
 * Maps each animation clip to its interactive Rig Lab prop (floor furniture or
 * hand-socket prop), desk-chair usage, and exact calibrated Y grounding offset.
 */
export function resolveClipPropSpec(clipName: string): ClipPropSpec {
  if (clipName === 'Sit_Type') {
    return {
      floorProp: 'none',
      handProp: 'none',
      usesDeskChair: true,
      groundOffsetY: -0.135,
    };
  }
  if (STOOL_CLIPS.has(clipName)) {
    return {
      floorProp: 'stool',
      handProp: 'none',
      usesDeskChair: false,
      groundOffsetY: -0.14,
    };
  }
  if (clipName === 'Sleep_LieDown') {
    return {
      floorProp: 'futon',
      handProp: 'none',
      usesDeskChair: false,
      groundOffsetY: -0.37,
    };
  }
  if (clipName === 'Look_Phone') {
    return {
      floorProp: 'none',
      handProp: 'phone',
      usesDeskChair: false,
      groundOffsetY: 0,
    };
  }
  if (clipName === 'Sip_Coffee') {
    return {
      floorProp: 'none',
      handProp: 'coffee',
      usesDeskChair: false,
      groundOffsetY: 0,
    };
  }
  return {
    floorProp: 'none',
    handProp: 'none',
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
 * Handcrafted matte clay pastel wooden stool (cushion top at y = 0.285 m)
 * aligned with Sit_Idle / Sit_Talk pelvis height at offsetY = -0.14 m.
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
  const rimGeo = new THREE.CylinderGeometry(0.22, 0.21, 0.048, 28);
  ownedGeometries.add(rimGeo);
  const rim = new THREE.Mesh(rimGeo, woodMat);
  rim.position.set(0, 0.242, -0.02);
  group.add(rim);

  // Soft plush seat cushion (top at y = 0.285 m)
  const cushionGeo = new THREE.CylinderGeometry(0.205, 0.215, 0.042, 28);
  ownedGeometries.add(cushionGeo);
  const cushion = new THREE.Mesh(cushionGeo, cushionMat);
  cushion.position.set(0, 0.266, -0.02);
  group.add(cushion);

  // 4 chunky splayed wooden legs
  const legGeo = new THREE.CylinderGeometry(0.026, 0.022, 0.245, 16);
  ownedGeometries.add(legGeo);
  const footGeo = new THREE.SphereGeometry(0.024, 12, 10);
  ownedGeometries.add(footGeo);

  for (let i = 0; i < 4; i += 1) {
    const angle = (Math.PI / 4) + (i * Math.PI) / 2;
    const leg = new THREE.Mesh(legGeo, woodMat);
    const r = 0.145;
    leg.position.set(Math.cos(angle) * r, 0.122, -0.02 + Math.sin(angle) * r);
    leg.rotation.z = -Math.cos(angle) * 0.14;
    leg.rotation.x = Math.sin(angle) * 0.14;
    group.add(leg);

    const foot = new THREE.Mesh(footGeo, woodMat);
    foot.position.set(
      Math.cos(angle) * (r + 0.017),
      0.018,
      -0.02 + Math.sin(angle) * (r + 0.017)
    );
    group.add(foot);
  }

  // Soft contact shadow disk on rug
  const shadowGeo = new THREE.PlaneGeometry(0.66, 0.66);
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
  shadow.position.set(0, 0.004, -0.02);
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
 * Handcrafted pastel clay smartphone attached directly to the character's
 * `Hand.L` socket bone during `Look_Phone`.
 * In `Hand.L` local space during Look_Phone:
 *   +Y runs from wrist into palm, -Z points up, -X faces back toward eyes.
 */
export function createPhoneProp(
  ownedGeometries: Set<THREE.BufferGeometry>,
  ownedMaterials: Set<THREE.Material>,
  syncedMats: THREE.MeshStandardMaterial[]
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'RigLab_Smartphone';

  const caseMat = makeClayMat('#C5B3E0', ownedMaterials, syncedMats, {
    roughness: 0.65,
  });
  const screenMat = makeClayMat('#EAF6FF', ownedMaterials, syncedMats, {
    roughness: 0.25,
    emissive: '#CFE8FF',
    emissiveIntensity: 0.65,
  });
  const camMat = makeClayMat('#3F3654', ownedMaterials, syncedMats, {
    roughness: 0.45,
  });

  // Phone body: thin along X, narrow width along Y, tall height along Z
  const bodyGeo = new THREE.BoxGeometry(0.015, 0.072, 0.132);
  ownedGeometries.add(bodyGeo);
  const body = new THREE.Mesh(bodyGeo, caseMat);
  group.add(body);

  // Glowing pastel screen on the -X side (facing character's eyes)
  const screenGeo = new THREE.PlaneGeometry(0.06, 0.116);
  ownedGeometries.add(screenGeo);
  const screen = new THREE.Mesh(screenGeo, screenMat);
  screen.rotation.y = -Math.PI / 2;
  screen.rotation.x = Math.PI / 2;
  screen.position.set(-0.0082, 0, 0);
  group.add(screen);

  // Cute rear camera pill on the +X side (visible from front camera!)
  const camGeo = new THREE.BoxGeometry(0.005, 0.022, 0.036);
  ownedGeometries.add(camGeo);
  const cam = new THREE.Mesh(camGeo, camMat);
  cam.position.set(0.009, 0.016, -0.036);
  group.add(cam);

  // Position snugly inside Hand.L palm with comfortable clearance below the chin
  group.position.set(0.008, 0.095, -0.004);
  group.rotation.set(0.05, 0.28, -0.08);
  group.visible = false;
  group.scale.setScalar(0.001);
  return group;
}

/**
 * Handcrafted sky-blue clay coffee mug attached directly to the character's
 * `Hand.L` socket bone during `Sip_Coffee`.
 */
export function createCoffeeMugProp(
  ownedGeometries: Set<THREE.BufferGeometry>,
  ownedMaterials: Set<THREE.Material>,
  syncedMats: THREE.MeshStandardMaterial[]
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'RigLab_CoffeeMug';

  const mugMat = makeClayMat('#A5C8E4', ownedMaterials, syncedMats, {
    roughness: 0.55,
  });
  const coffeeMat = makeClayMat('#4A3123', ownedMaterials, syncedMats, {
    roughness: 0.35,
  });

  // Align mug vertical axis along local -Z (pointing upward during Sip_Coffee)
  const mugHolder = new THREE.Group();
  mugHolder.rotation.x = -Math.PI / 2;

  const bodyGeo = new THREE.CylinderGeometry(0.044, 0.04, 0.096, 22);
  ownedGeometries.add(bodyGeo);
  const body = new THREE.Mesh(bodyGeo, mugMat);
  mugHolder.add(body);

  const coffeeGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.012, 18);
  ownedGeometries.add(coffeeGeo);
  const coffee = new THREE.Mesh(coffeeGeo, coffeeMat);
  coffee.position.set(0, 0.044, 0);
  mugHolder.add(coffee);

  const handleGeo = new THREE.TorusGeometry(0.025, 0.008, 10, 18);
  ownedGeometries.add(handleGeo);
  const handle = new THREE.Mesh(handleGeo, mugMat);
  handle.position.set(0.044, 0, 0);
  mugHolder.add(handle);

  group.add(mugHolder);

  // Position cleanly in Hand.L grip facing mouth with fingers hugging handle
  group.position.set(0.024, 0.104, -0.012);
  group.rotation.set(-0.35, 0.12, 0.18);
  group.visible = false;
  group.scale.setScalar(0.001);
  return group;
}
