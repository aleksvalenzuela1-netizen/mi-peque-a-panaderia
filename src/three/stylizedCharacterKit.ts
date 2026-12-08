/**
 * @file stylizedCharacterKit.ts
 * @description Kit modular de geometrías esculpidas compartidas y constructores
 * para los personajes estilizados de Miga Mía (estética artesanal europea de
 * siluetas suaves con LatheGeometry, CapsuleGeometry y SphereGeometry).
 * Reutiliza geometrías y materiales base para mantener FPS altos en PC y móviles.
 */

import * as THREE from 'three';

function createLatheProfile(
  points: Array<[number, number]>,
  segments = 12,
  phiStart = 0,
  phiLength = Math.PI * 2,
): THREE.LatheGeometry {
  const vecs = points.map(([r, y]) => new THREE.Vector2(r, y));
  const geo = new THREE.LatheGeometry(vecs, segments, phiStart, phiLength);
  geo.computeVertexNormals();
  return geo;
}

// --- Siluetas esculpidas de torso (altura 0 -> 0.54, pivote en cadera inferior) ---
export const CHAR_TORSO_COAT_GEO = createLatheProfile(
  [
    [0.001, 0.0],
    [0.195, 0.0],
    [0.205, 0.06],
    [0.175, 0.17],
    [0.15, 0.27],
    [0.174, 0.39],
    [0.178, 0.46],
    [0.152, 0.515],
    [0.088, 0.54],
    [0.001, 0.54],
  ],
  12,
);
CHAR_TORSO_COAT_GEO.scale(1.06, 1.0, 0.8);

export const CHAR_TORSO_TUNIC_GEO = createLatheProfile(
  [
    [0.001, 0.0],
    [0.18, 0.0],
    [0.188, 0.07],
    [0.168, 0.18],
    [0.158, 0.28],
    [0.184, 0.4],
    [0.188, 0.47],
    [0.16, 0.52],
    [0.092, 0.54],
    [0.001, 0.54],
  ],
  12,
);
CHAR_TORSO_TUNIC_GEO.scale(1.08, 1.0, 0.82);

export const CHAR_TORSO_DRESS_GEO = createLatheProfile(
  [
    [0.001, -0.05],
    [0.23, -0.05],
    [0.222, 0.03],
    [0.182, 0.16],
    [0.14, 0.27],
    [0.168, 0.39],
    [0.172, 0.46],
    [0.145, 0.515],
    [0.084, 0.54],
    [0.001, 0.54],
  ],
  12,
);
CHAR_TORSO_DRESS_GEO.scale(1.05, 1.0, 0.85);

export const CHAR_TORSO_SLIM_GEO = createLatheProfile(
  [
    [0.001, 0.0],
    [0.16, 0.0],
    [0.166, 0.07],
    [0.15, 0.18],
    [0.144, 0.28],
    [0.172, 0.4],
    [0.174, 0.47],
    [0.148, 0.52],
    [0.086, 0.54],
    [0.001, 0.54],
  ],
  12,
);
CHAR_TORSO_SLIM_GEO.scale(1.05, 1.0, 0.78);

// Delantal curvo de cuerpo completo (envuelve frontalmente el torso)
export const CHAR_APRON_FULL_GEO = createLatheProfile(
  [
    [0.205, -0.04],
    [0.208, 0.05],
    [0.182, 0.18],
    [0.172, 0.28],
    [0.194, 0.4],
    [0.192, 0.45],
  ],
  10,
  -Math.PI * 0.36,
  Math.PI * 0.72,
);
CHAR_APRON_FULL_GEO.scale(1.09, 1.0, 0.85);

// Delantal corto de cintura para mesero / bistró
export const CHAR_APRON_WAIST_GEO = createLatheProfile(
  [
    [0.192, -0.05],
    [0.186, 0.05],
    [0.166, 0.18],
    [0.158, 0.26],
  ],
  10,
  -Math.PI * 0.46,
  Math.PI * 0.92,
);
CHAR_APRON_WAIST_GEO.scale(1.07, 1.0, 0.84);

// Cuello, cabeza ovalada y rostro suave
export const CHAR_NECK_GEO = new THREE.CylinderGeometry(0.056, 0.068, 0.1, 10);
export const CHAR_HEAD_GEO = new THREE.SphereGeometry(0.162, 16, 12);
CHAR_HEAD_GEO.scale(0.94, 1.04, 0.96);

export const CHAR_EYE_GEO = new THREE.SphereGeometry(0.023, 10, 8);
CHAR_EYE_GEO.scale(0.9, 1.12, 0.62);

export const CHAR_EYE_SHINE_GEO = new THREE.SphereGeometry(0.0085, 6, 6);
export const CHAR_BROW_GEO = new THREE.CapsuleGeometry(0.0075, 0.028, 4, 6);
CHAR_BROW_GEO.rotateZ(Math.PI / 2);

export const CHAR_CHEEK_GEO = new THREE.SphereGeometry(0.024, 8, 6);
CHAR_CHEEK_GEO.scale(1.22, 0.7, 0.36);

export const CHAR_NOSE_GEO = new THREE.SphereGeometry(0.017, 8, 6);
CHAR_NOSE_GEO.scale(1.0, 0.9, 1.15);

export const CHAR_EAR_GEO = new THREE.SphereGeometry(0.032, 8, 6);
CHAR_EAR_GEO.scale(0.54, 1.06, 0.82);

export const CHAR_SMILE_GEO = new THREE.TorusGeometry(0.028, 0.0065, 6, 10, Math.PI * 0.72);
export const CHAR_MUSTACHE_HALF_GEO = new THREE.CapsuleGeometry(0.013, 0.026, 4, 6);
CHAR_MUSTACHE_HALF_GEO.rotateZ(Math.PI / 2);

// Extremidades orgánicas (cápsulas, hombros, puños, manos y zapatos redondeados)
export const CHAR_SHOULDER_GEO = new THREE.SphereGeometry(0.057, 10, 8);
export const CHAR_ARM_FULL_GEO = new THREE.CapsuleGeometry(0.045, 0.17, 5, 10);
export const CHAR_ARM_UPPER_GEO = new THREE.CapsuleGeometry(0.048, 0.085, 5, 10);
export const CHAR_ARM_LOWER_GEO = new THREE.CapsuleGeometry(0.038, 0.095, 5, 10);
export const CHAR_CUFF_GEO = new THREE.TorusGeometry(0.045, 0.013, 6, 10);
CHAR_CUFF_GEO.rotateX(Math.PI / 2);
export const CHAR_HAND_GEO = new THREE.SphereGeometry(0.047, 10, 8);
CHAR_HAND_GEO.scale(0.95, 1.0, 1.05);

export const CHAR_LEG_GEO = new THREE.CapsuleGeometry(0.054, 0.25, 5, 10);
export const CHAR_SHOE_BODY_GEO = new THREE.SphereGeometry(0.062, 10, 8);
CHAR_SHOE_BODY_GEO.scale(0.98, 0.64, 1.48);
export const CHAR_SHOE_SOLE_GEO = new THREE.CylinderGeometry(0.058, 0.062, 0.022, 10);
CHAR_SHOE_SOLE_GEO.scale(0.96, 1.0, 1.42);

// Accesorios de ropa esculpidos (cinturón, pañoleta, botones, moño, cuello camisa)
export const CHAR_BELT_GEO = new THREE.TorusGeometry(0.156, 0.02, 6, 14);
CHAR_BELT_GEO.rotateX(Math.PI / 2);
CHAR_BELT_GEO.scale(1.06, 1.0, 0.82);

export const CHAR_SCARF_RING_GEO = new THREE.TorusGeometry(0.096, 0.032, 8, 14);
CHAR_SCARF_RING_GEO.rotateX(Math.PI / 2);
CHAR_SCARF_RING_GEO.scale(1.05, 0.9, 0.95);

export const CHAR_SCARF_TAIL_GEO = new THREE.CapsuleGeometry(0.024, 0.09, 4, 8);
export const CHAR_BUTTON_GEO = new THREE.SphereGeometry(0.015, 8, 6);
CHAR_BUTTON_GEO.scale(1.0, 1.0, 0.55);

export const CHAR_BOW_WING_GEO = new THREE.ConeGeometry(0.026, 0.052, 8);
export const CHAR_BOW_KNOT_GEO = new THREE.SphereGeometry(0.016, 8, 6);

export const CHAR_COLLAR_V_GEO = new THREE.ConeGeometry(0.072, 0.09, 8);
CHAR_COLLAR_V_GEO.scale(1.0, 1.0, 0.45);

export const CHAR_EPAULETTE_GEO = new THREE.CapsuleGeometry(0.022, 0.05, 4, 6);
CHAR_EPAULETTE_GEO.rotateZ(Math.PI / 2);

// Cabello y sombreros esculpidos
export const CHAR_HAIR_DOME_GEO = new THREE.SphereGeometry(
  0.168,
  14,
  10,
  0,
  Math.PI * 2,
  0,
  Math.PI * 0.62,
);
CHAR_HAIR_DOME_GEO.scale(0.96, 1.05, 0.98);

export const CHAR_HAIR_BACK_GEO = new THREE.SphereGeometry(0.145, 12, 8);
CHAR_HAIR_BACK_GEO.scale(1.02, 1.15, 0.72);

export const CHAR_HAIR_SIDE_LOCK_GEO = new THREE.CapsuleGeometry(0.044, 0.14, 5, 8);
export const CHAR_HAIR_BANG_GEO = new THREE.CapsuleGeometry(0.034, 0.09, 4, 8);
CHAR_HAIR_BANG_GEO.rotateZ(Math.PI / 2);
export const CHAR_HAIR_BUN_GEO = new THREE.SphereGeometry(0.078, 10, 8);
export const CHAR_HAIR_PUFF_GEO = new THREE.SphereGeometry(0.064, 10, 8);
export const CHAR_HAIR_QUIFF_GEO = new THREE.CapsuleGeometry(0.048, 0.095, 5, 8);
CHAR_HAIR_QUIFF_GEO.rotateZ(Math.PI / 2);

// Gorro de chef esculpido (Toque clásico francés)
export const CHAR_TOQUE_GEO = createLatheProfile(
  [
    [0.142, 0.0],
    [0.146, 0.075],
    [0.155, 0.12],
    [0.205, 0.195],
    [0.202, 0.275],
    [0.155, 0.33],
    [0.085, 0.355],
    [0.001, 0.362],
  ],
  14,
);

// Boina francesa estilizada (Barista, Crítico y clientes)
export const CHAR_BERET_GEO = createLatheProfile(
  [
    [0.142, 0.0],
    [0.175, 0.032],
    [0.192, 0.068],
    [0.168, 0.105],
    [0.09, 0.122],
    [0.001, 0.128],
  ],
  14,
);

// Gorra con visera suave (Aseo, Velador, clientes)
export const CHAR_CAP_CROWN_GEO = new THREE.SphereGeometry(
  0.166,
  14,
  10,
  0,
  Math.PI * 2,
  0,
  Math.PI * 0.52,
);
CHAR_CAP_CROWN_GEO.scale(0.98, 0.88, 1.02);

export const CHAR_CAP_VISOR_GEO = new THREE.CylinderGeometry(
  0.145,
  0.158,
  0.022,
  12,
  1,
  false,
  -Math.PI * 0.44,
  Math.PI * 0.88,
);
CHAR_CAP_VISOR_GEO.scale(1.0, 1.0, 1.38);

// Gorro tejido (Ladrón y clientes casuales)
export const CHAR_BEANIE_GEO = createLatheProfile(
  [
    [0.165, 0.0],
    [0.176, 0.038],
    [0.162, 0.065],
    [0.158, 0.13],
    [0.125, 0.185],
    [0.065, 0.215],
    [0.001, 0.224],
  ],
  14,
);

// Sombrero elegante de ala ancha (VIP y Crítico)
export const CHAR_VIP_HAT_GEO = createLatheProfile(
  [
    [0.275, 0.0],
    [0.255, 0.015],
    [0.172, 0.026],
    [0.158, 0.04],
    [0.146, 0.125],
    [0.118, 0.162],
    [0.001, 0.172],
  ],
  16,
);

export const CHAR_HAT_RIBBON_GEO = new THREE.CylinderGeometry(0.156, 0.162, 0.036, 14);
export const CHAR_FEATHER_GEO = new THREE.CapsuleGeometry(0.014, 0.11, 4, 6);
CHAR_FEATHER_GEO.scale(0.65, 1.0, 1.35);

// Materiales compartidos de rostro y detalles (variación PBR de rugosidad >= 0.25)
export const CHAR_EYE_MAT = new THREE.MeshStandardMaterial({
  color: 0x1a1518,
  roughness: 0.14,
  metalness: 0.08,
});
export const CHAR_EYE_SHINE_MAT = new THREE.MeshBasicMaterial({ color: 0xffffff });
export const CHAR_BLUSH_MAT = new THREE.MeshStandardMaterial({
  color: 0xf48c8a,
  roughness: 0.72,
});
export const CHAR_SMILE_MAT = new THREE.MeshStandardMaterial({
  color: 0x9b3a34,
  roughness: 0.45,
});
export const CHAR_SHOE_DARK_MAT = new THREE.MeshStandardMaterial({
  color: 0x261e1c,
  roughness: 0.38,
});
export const CHAR_SOLE_CREAM_MAT = new THREE.MeshStandardMaterial({
  color: 0xd9cbb8,
  roughness: 0.76,
});
export const CHAR_LEATHER_BELT_MAT = new THREE.MeshStandardMaterial({
  color: 0x452b1b,
  roughness: 0.4,
});
export const CHAR_BRASS_MAT = new THREE.MeshStandardMaterial({
  color: 0xf0be4a,
  roughness: 0.24,
  metalness: 0.76,
});
export const CHAR_CREAM_SHIRT_MAT = new THREE.MeshStandardMaterial({
  color: 0xfff8ee,
  roughness: 0.74,
});

export const STYLIZED_SHARED_GEOS = new Set<THREE.BufferGeometry>([
  CHAR_TORSO_COAT_GEO,
  CHAR_TORSO_TUNIC_GEO,
  CHAR_TORSO_DRESS_GEO,
  CHAR_TORSO_SLIM_GEO,
  CHAR_APRON_FULL_GEO,
  CHAR_APRON_WAIST_GEO,
  CHAR_NECK_GEO,
  CHAR_HEAD_GEO,
  CHAR_EYE_GEO,
  CHAR_EYE_SHINE_GEO,
  CHAR_BROW_GEO,
  CHAR_CHEEK_GEO,
  CHAR_NOSE_GEO,
  CHAR_EAR_GEO,
  CHAR_SMILE_GEO,
  CHAR_MUSTACHE_HALF_GEO,
  CHAR_SHOULDER_GEO,
  CHAR_ARM_FULL_GEO,
  CHAR_ARM_UPPER_GEO,
  CHAR_ARM_LOWER_GEO,
  CHAR_CUFF_GEO,
  CHAR_HAND_GEO,
  CHAR_LEG_GEO,
  CHAR_SHOE_BODY_GEO,
  CHAR_SHOE_SOLE_GEO,
  CHAR_BELT_GEO,
  CHAR_SCARF_RING_GEO,
  CHAR_SCARF_TAIL_GEO,
  CHAR_BUTTON_GEO,
  CHAR_BOW_WING_GEO,
  CHAR_BOW_KNOT_GEO,
  CHAR_COLLAR_V_GEO,
  CHAR_EPAULETTE_GEO,
  CHAR_HAIR_DOME_GEO,
  CHAR_HAIR_BACK_GEO,
  CHAR_HAIR_SIDE_LOCK_GEO,
  CHAR_HAIR_BANG_GEO,
  CHAR_HAIR_BUN_GEO,
  CHAR_HAIR_PUFF_GEO,
  CHAR_HAIR_QUIFF_GEO,
  CHAR_TOQUE_GEO,
  CHAR_BERET_GEO,
  CHAR_CAP_CROWN_GEO,
  CHAR_CAP_VISOR_GEO,
  CHAR_BEANIE_GEO,
  CHAR_VIP_HAT_GEO,
  CHAR_HAT_RIBBON_GEO,
  CHAR_FEATHER_GEO,
]);

export const STYLIZED_SHARED_MATS = new Set<THREE.Material>([
  CHAR_EYE_MAT,
  CHAR_EYE_SHINE_MAT,
  CHAR_BLUSH_MAT,
  CHAR_SMILE_MAT,
  CHAR_SHOE_DARK_MAT,
  CHAR_SOLE_CREAM_MAT,
  CHAR_LEATHER_BELT_MAT,
  CHAR_BRASS_MAT,
  CHAR_CREAM_SHIRT_MAT,
]);

export interface StylizedFaceOptions {
  skinMat: THREE.Material;
  browMat: THREE.Material;
  eyeMat?: THREE.Material;
  expression?: 'warm' | 'focused' | 'sneaky';
  mustache?: boolean;
  blush?: boolean;
}

/**
 * Construye una cabeza ovalada estilizada con cuello, ojos brillantes con reflejo,
 * cejas expresivas, nariz suave, mejillas cálidas y sonrisa arqueada.
 */
export function buildStylizedHead(options: StylizedFaceOptions): THREE.Group {
  const {
    skinMat,
    browMat,
    eyeMat = CHAR_EYE_MAT,
    expression = 'warm',
    mustache = false,
    blush = true,
  } = options;

  const headGroup = new THREE.Group();

  const neck = new THREE.Mesh(CHAR_NECK_GEO, skinMat);
  neck.position.set(0, -0.155, 0);
  headGroup.add(neck);

  const cranium = new THREE.Mesh(CHAR_HEAD_GEO, skinMat);
  cranium.castShadow = true;
  headGroup.add(cranium);

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(CHAR_EYE_GEO, eyeMat);
    eye.position.set(side * 0.056, 0.008, 0.142);
    eye.rotation.y = side * 0.24;

    const shine = new THREE.Mesh(CHAR_EYE_SHINE_GEO, CHAR_EYE_SHINE_MAT);
    shine.position.set(side * 0.056 + 0.007, 0.017, 0.154);

    const brow = new THREE.Mesh(CHAR_BROW_GEO, browMat);
    brow.position.set(side * 0.058, 0.048, 0.138);
    brow.rotation.y = side * 0.24;
    if (expression === 'sneaky') {
      brow.rotation.z = -side * 0.32;
    } else if (expression === 'focused') {
      brow.rotation.z = -side * 0.08;
    } else {
      brow.rotation.z = side * 0.1;
    }

    const ear = new THREE.Mesh(CHAR_EAR_GEO, skinMat);
    ear.position.set(side * 0.148, -0.006, -0.006);
    headGroup.add(eye, shine, brow, ear);

    if (blush && expression !== 'sneaky') {
      const cheek = new THREE.Mesh(CHAR_CHEEK_GEO, CHAR_BLUSH_MAT);
      cheek.position.set(side * 0.09, -0.028, 0.125);
      cheek.rotation.y = side * 0.42;
      headGroup.add(cheek);
    }
  }

  const nose = new THREE.Mesh(CHAR_NOSE_GEO, skinMat);
  nose.position.set(0, -0.014, 0.156);
  headGroup.add(nose);

  const smile = new THREE.Mesh(CHAR_SMILE_GEO, CHAR_SMILE_MAT);
  if (expression === 'sneaky') {
    smile.position.set(0.012, -0.06, 0.142);
    smile.rotation.z = Math.PI + 0.56;
  } else {
    smile.position.set(0, -0.042, 0.144);
    smile.rotation.z = Math.PI + Math.PI * 0.14;
  }
  headGroup.add(smile);

  if (mustache) {
    for (const side of [-1, 1]) {
      const stache = new THREE.Mesh(CHAR_MUSTACHE_HALF_GEO, browMat);
      stache.position.set(side * 0.028, -0.036, 0.15);
      stache.rotation.z = -side * 0.24;
      stache.rotation.y = side * 0.22;
      headGroup.add(stache);
    }
  }

  return headGroup;
}

/**
 * Crea un par de piernas orgánicas con calzado redondeado (pivote en cadera y = 0.48,
 * suela apoyada exactamente en y = 0.00).
 */
export function buildStylizedLegs(
  pantsMat: THREE.Material,
  shoeMat: THREE.Material = CHAR_SHOE_DARK_MAT,
  soleMat: THREE.Material = CHAR_SOLE_CREAM_MAT,
): { leftLeg: THREE.Group; rightLeg: THREE.Group } {
  const makeLeg = (x: number): THREE.Group => {
    const legGroup = new THREE.Group();
    legGroup.position.set(x, 0.48, 0);

    const legMesh = new THREE.Mesh(CHAR_LEG_GEO, pantsMat);
    legMesh.position.y = -0.21;
    legMesh.castShadow = true;

    const shoeBody = new THREE.Mesh(CHAR_SHOE_BODY_GEO, shoeMat);
    shoeBody.position.set(0, -0.432, 0.032);
    shoeBody.castShadow = true;

    const shoeSole = new THREE.Mesh(CHAR_SHOE_SOLE_GEO, soleMat);
    shoeSole.position.set(0, -0.468, 0.03);

    legGroup.add(legMesh, shoeBody, shoeSole);
    return legGroup;
  };

  return {
    leftLeg: makeLeg(-0.082),
    rightLeg: makeLeg(0.082),
  };
}

/**
 * Crea un par de brazos articulados con hombro redondeado, manga (larga o arremangada),
 * puño suave y mano esférica (pivote en hombro y = 0.91).
 */
export function buildStylizedArms(
  sleeveMat: THREE.Material,
  skinMat: THREE.Material,
  options?: {
    rolledSleeves?: boolean;
    cuffMat?: THREE.Material;
    shoulderX?: number;
    shoulderY?: number;
  },
): { leftArm: THREE.Group; rightArm: THREE.Group } {
  const rolled = options?.rolledSleeves ?? false;
  const cuffMat = options?.cuffMat ?? sleeveMat;
  const sx = options?.shoulderX ?? 0.215;
  const sy = options?.shoulderY ?? 0.91;

  const makeArm = (side: -1 | 1): THREE.Group => {
    const armGroup = new THREE.Group();
    armGroup.position.set(side * sx, sy, 0);

    const shoulder = new THREE.Mesh(CHAR_SHOULDER_GEO, sleeveMat);
    shoulder.castShadow = true;
    armGroup.add(shoulder);

    if (rolled) {
      const upper = new THREE.Mesh(CHAR_ARM_UPPER_GEO, sleeveMat);
      upper.position.y = -0.075;
      upper.castShadow = true;

      const cuff = new THREE.Mesh(CHAR_CUFF_GEO, cuffMat);
      cuff.position.y = -0.132;

      const forearm = new THREE.Mesh(CHAR_ARM_LOWER_GEO, skinMat);
      forearm.position.y = -0.2;
      forearm.castShadow = true;

      armGroup.add(upper, cuff, forearm);
    } else {
      const sleeve = new THREE.Mesh(CHAR_ARM_FULL_GEO, sleeveMat);
      sleeve.position.y = -0.125;
      sleeve.castShadow = true;

      const cuff = new THREE.Mesh(CHAR_CUFF_GEO, cuffMat);
      cuff.position.y = -0.232;

      armGroup.add(sleeve, cuff);
    }

    const hand = new THREE.Mesh(CHAR_HAND_GEO, skinMat);
    hand.position.y = -0.28;
    armGroup.add(hand);

    return armGroup;
  };

  return {
    leftArm: makeArm(-1),
    rightArm: makeArm(1),
  };
}

/**
 * Crea un moño de corbata esculpido (para mesero, PanBot o anfitrión).
 */
export function buildStylizedBowTie(mat: THREE.Material): THREE.Group {
  const bow = new THREE.Group();
  const leftWing = new THREE.Mesh(CHAR_BOW_WING_GEO, mat);
  leftWing.rotation.z = -Math.PI / 2;
  leftWing.position.x = -0.026;

  const rightWing = new THREE.Mesh(CHAR_BOW_WING_GEO, mat);
  rightWing.rotation.z = Math.PI / 2;
  rightWing.position.x = 0.026;

  const knot = new THREE.Mesh(CHAR_BOW_KNOT_GEO, mat);
  bow.add(leftWing, rightWing, knot);
  return bow;
}

/**
 * Añade peinado esculpido variado (0-5) sobre un headGroup estilizado.
 */
export function addStylizedHair(
  headGroup: THREE.Group,
  hairMat: THREE.Material,
  accentMat: THREE.Material,
  styleIndex: number,
): void {
  const style = Math.abs(styleIndex) % 6;

  const dome = new THREE.Mesh(CHAR_HAIR_DOME_GEO, hairMat);
  dome.position.set(0, 0.026, -0.008);
  dome.rotation.x = -0.16;
  headGroup.add(dome);

  if (style === 0) {
    // Corte bob suave con flequillo lateral
    const back = new THREE.Mesh(CHAR_HAIR_BACK_GEO, hairMat);
    back.position.set(0, -0.025, -0.068);
    const leftLock = new THREE.Mesh(CHAR_HAIR_SIDE_LOCK_GEO, hairMat);
    leftLock.position.set(-0.132, -0.032, 0.008);
    leftLock.rotation.z = 0.1;
    const rightLock = new THREE.Mesh(CHAR_HAIR_SIDE_LOCK_GEO, hairMat);
    rightLock.position.set(0.132, -0.032, 0.008);
    rightLock.rotation.z = -0.1;
    const bang = new THREE.Mesh(CHAR_HAIR_BANG_GEO, hairMat);
    bang.position.set(-0.022, 0.115, 0.105);
    bang.rotation.z = 0.24;
    headGroup.add(back, leftLock, rightLock, bang);
  } else if (style === 1) {
    // Chongo alto elegante con listón
    const bun = new THREE.Mesh(CHAR_HAIR_BUN_GEO, hairMat);
    bun.position.set(0, 0.195, -0.055);
    const ribbon = new THREE.Mesh(CHAR_CUFF_GEO, accentMat);
    ribbon.position.set(0, 0.162, -0.048);
    ribbon.scale.setScalar(1.38);
    const bangL = new THREE.Mesh(CHAR_HAIR_BANG_GEO, hairMat);
    bangL.position.set(-0.048, 0.118, 0.095);
    bangL.rotation.z = 0.34;
    const bangR = new THREE.Mesh(CHAR_HAIR_BANG_GEO, hairMat);
    bangR.position.set(0.048, 0.118, 0.095);
    bangR.rotation.z = -0.34;
    headGroup.add(bun, ribbon, bangL, bangR);
  } else if (style === 2) {
    // Peinado con copete clásico barrido
    const quiff = new THREE.Mesh(CHAR_HAIR_QUIFF_GEO, hairMat);
    quiff.position.set(0.015, 0.155, 0.062);
    quiff.rotation.z = -0.22;
    quiff.rotation.y = 0.14;
    const back = new THREE.Mesh(CHAR_HAIR_BACK_GEO, hairMat);
    back.position.set(0, 0.01, -0.06);
    back.scale.set(0.92, 0.8, 0.82);
    headGroup.add(quiff, back);
  } else if (style === 3) {
    // Rizos esponjosos cálidos
    const puffOffsets: Array<[number, number, number, number]> = [
      [-0.105, 0.12, 0.035, 1.05],
      [0.0, 0.165, 0.045, 1.15],
      [0.105, 0.12, 0.035, 1.05],
      [-0.12, 0.055, -0.045, 0.95],
      [0.12, 0.055, -0.045, 0.95],
      [0.0, 0.12, -0.105, 1.1],
    ];
    puffOffsets.forEach(([x, y, z, s]) => {
      const puff = new THREE.Mesh(CHAR_HAIR_PUFF_GEO, hairMat);
      puff.position.set(x, y, z);
      puff.scale.setScalar(s);
      headGroup.add(puff);
    });
  } else if (style === 4) {
    // Boina parisina inclinada + mechones laterales
    const beret = new THREE.Mesh(CHAR_BERET_GEO, accentMat);
    beret.position.set(0.02, 0.115, -0.012);
    beret.rotation.z = -0.22;
    beret.rotation.x = -0.12;
    const stem = new THREE.Mesh(CHAR_BUTTON_GEO, accentMat);
    stem.position.set(0.045, 0.242, -0.028);
    const lockL = new THREE.Mesh(CHAR_HAIR_SIDE_LOCK_GEO, hairMat);
    lockL.position.set(-0.132, -0.018, -0.01);
    lockL.scale.setScalar(0.86);
    const lockR = new THREE.Mesh(CHAR_HAIR_SIDE_LOCK_GEO, hairMat);
    lockR.position.set(0.132, -0.018, -0.01);
    lockR.scale.setScalar(0.86);
    headGroup.add(beret, stem, lockL, lockR);
  } else {
    // Gorra moderna con visera curva o gorro tejido
    const capCrown = new THREE.Mesh(CHAR_CAP_CROWN_GEO, accentMat);
    capCrown.position.set(0, 0.055, -0.005);
    const visor = new THREE.Mesh(CHAR_CAP_VISOR_GEO, accentMat);
    visor.position.set(0, 0.088, 0.085);
    visor.rotation.x = 0.08;
    const topBtn = new THREE.Mesh(CHAR_BUTTON_GEO, CHAR_BRASS_MAT);
    topBtn.position.set(0, 0.2, -0.005);
    headGroup.add(capCrown, visor, topBtn);
  }
}
