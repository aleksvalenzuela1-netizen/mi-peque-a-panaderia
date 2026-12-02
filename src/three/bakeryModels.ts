/**
 * @file bakeryModels.ts
 * @description Constructores de modelos 3D compuestos (3-12 partes por sujeto)
 * con pivotes en el centro inferior (y = 0), arquitectura artesanal detallada
 * (molduras, zoclos, vitrinas iluminadas, letreros luminosos, plantas),
 * materiales PBR calibrados y personajes NPC articulados con rasgos faciales,
 * sombreros/peinados variados y bolsas de pan.
 */

import * as THREE from 'three';
import { BAKERY_LAYOUT, CoreProductId, CustomerTier, ShopItemId, StationId } from '../types/bakery';
import {
  create3DTitleTexture,
  createAwningTexture,
  createBakeryTileTexture,
  createBrickTexture,
  createChalkboardTexture,
  createCobbleTexture,
  createContactShadowTexture,
  createGlowingSignTexture,
  createNeighborSignTexture,
  createOakWoodTexture,
  createStreetTexture,
} from './proceduralTextures';

export interface BakerySceneRefs {
  ovenEmbers: THREE.MeshStandardMaterial[];
  ovenUpperDecks: THREE.Group[];
  displayBreadMeshes: Record<CoreProductId, THREE.Object3D[]>;
  flourSackMeshes: THREE.Object3D[];
  openSignMesh: THREE.Mesh;
  openSignMat: THREE.MeshStandardMaterial;
  extraTables: THREE.Group[];
  bakerGroup: THREE.Group;
  bakerLeftLeg: THREE.Object3D;
  bakerRightLeg: THREE.Object3D;
  panBotGroup: THREE.Group;
  panBotAntennaTip: THREE.MeshStandardMaterial;
  title3DGroup: THREE.Group;
  decorFloralArch: THREE.Group;
  decorBrassLamp: THREE.Group;
  decorGoldenMonument: THREE.Group;
  ornamentBunting: THREE.Group;
  ornamentChalkEasel: THREE.Group;
  ornamentDeluxePlanters: THREE.Group;
  ornamentWallLanterns: THREE.Group;
  machineDoughMixer: THREE.Group;
  machineDoughHook: THREE.Object3D;
  machineCoolingRack: THREE.Group;
  machineConvectionOven: THREE.Group;
  machineDoughSheeter: THREE.Group;
  machineSheeterRoller: THREE.Object3D;
  shopItemGroups: Record<ShopItemId, THREE.Group>;
  shopItemClickTargets: THREE.Object3D[];
  updateExpansion: (extraHalfW: number, extraBackZ: number) => void;
  clickTargets: THREE.Object3D[];
  contactShadowTex: THREE.CanvasTexture;
  plasterMat: THREE.MeshStandardMaterial;
  brickMat: THREE.MeshStandardMaterial;
  pastelRoofMat: THREE.MeshStandardMaterial;
  pastelSlateRoofMat: THREE.MeshStandardMaterial;
  neighborWallMats: THREE.MeshStandardMaterial[];
  treeCrownMat: THREE.MeshStandardMaterial;
  marqueeBulbMat: THREE.MeshStandardMaterial;
}

function tagStation(obj: THREE.Object3D, station: StationId, targets: THREE.Object3D[]) {
  obj.userData.station = station;
  obj.traverse((child) => {
    child.userData.station = station;
  });
  targets.push(obj);
}

function tagShopItem(obj: THREE.Object3D, itemId: ShopItemId, targets: THREE.Object3D[]) {
  obj.userData.shopItemId = itemId;
  obj.traverse((child) => {
    child.userData.shopItemId = itemId;
  });
  targets.push(obj);
}

/** Crea una pieza de pan 3D detallada y apetitosa según el tipo */
export function createBreadPiece(productId: CoreProductId): THREE.Group {
  const g = new THREE.Group();
  if (productId === 'baguette') {
    const crust = new THREE.MeshStandardMaterial({ color: 0xec9a28, roughness: 0.56 });
    const slash = new THREE.MeshStandardMaterial({ color: 0xffe6a3, roughness: 0.72 });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.36, 5, 10), crust);
    body.rotation.z = Math.PI / 2;
    body.position.y = 0.068;
    body.castShadow = true;
    g.add(body);
    for (let i = -1.5; i <= 1.5; i += 1) {
      const cut = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.022, 0.088), slash);
      cut.position.set(i * 0.09, 0.122, 0);
      cut.rotation.y = 0.45;
      g.add(cut);
    }
  } else if (productId === 'croissant') {
    const pastry = new THREE.MeshStandardMaterial({ color: 0xf7b228, roughness: 0.42 });
    const butterGlaze = new THREE.MeshStandardMaterial({ color: 0xffcf54, roughness: 0.3 });
    const center = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 10), butterGlaze);
    center.scale.set(1.25, 0.88, 0.92);
    center.position.y = 0.072;
    const midL = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), pastry);
    midL.position.set(-0.075, 0.064, 0.018);
    const midR = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), pastry);
    midR.position.set(0.075, 0.064, 0.018);
    const leftHorn = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.14, 8), pastry);
    leftHorn.rotation.z = Math.PI * 0.6;
    leftHorn.rotation.y = 0.52;
    leftHorn.position.set(-0.13, 0.048, 0.045);
    const rightHorn = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.14, 8), pastry);
    rightHorn.rotation.z = -Math.PI * 0.6;
    rightHorn.rotation.y = -0.52;
    rightHorn.position.set(0.13, 0.048, 0.045);
    g.add(center, midL, midR, leftHorn, rightHorn);
  } else if (productId === 'hogaza') {
    const darkCrust = new THREE.MeshStandardMaterial({ color: 0xc56220, roughness: 0.74 });
    const flourDust = new THREE.MeshStandardMaterial({ color: 0xfff6e5, roughness: 0.9 });
    const loaf = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), darkCrust);
    loaf.scale.set(1.18, 0.74, 1.02);
    loaf.position.y = 0.098;
    loaf.castShadow = true;
    const dust = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.108, 0.02, 12), flourDust);
    dust.position.y = 0.188;
    const scoreA = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.018, 0.025), flourDust);
    scoreA.position.y = 0.198;
    const scoreB = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.018, 0.14), flourDust);
    scoreB.position.y = 0.198;
    g.add(loaf, dust, scoreA, scoreB);
  } else if (productId === 'brioche') {
    const briocheMat = new THREE.MeshStandardMaterial({ color: 0xf4b12a, roughness: 0.4 });
    const glazeMat = new THREE.MeshStandardMaterial({ color: 0xffe082, roughness: 0.24 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.09, 0.092, 12), briocheMat);
    base.position.y = 0.046;
    base.castShadow = true;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), glazeMat);
    dome.position.y = 0.108;
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), glazeMat);
    knot.position.y = 0.2;
    g.add(base, dome, knot);
  } else if (productId === 'canela') {
    const doughMat = new THREE.MeshStandardMaterial({ color: 0xea9e40, roughness: 0.64 });
    const cinMat = new THREE.MeshStandardMaterial({ color: 0x8a3d14, roughness: 0.72 });
    const icingMat = new THREE.MeshStandardMaterial({ color: 0xfffdf8, roughness: 0.24 });
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.088, 14), doughMat);
    roll.position.y = 0.044;
    roll.castShadow = true;
    const swirlOuter = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.014, 6, 16), cinMat);
    swirlOuter.rotation.x = Math.PI / 2;
    swirlOuter.position.y = 0.09;
    const swirlInner = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.012, 6, 12), cinMat);
    swirlInner.rotation.x = Math.PI / 2;
    swirlInner.position.y = 0.092;
    const glaze = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.094, 0.018, 12), icingMat);
    glaze.position.y = 0.098;
    g.add(roll, swirlOuter, swirlInner, glaze);
  } else {
    // Tarta de frutas con fresas, arándanos y hoja de menta
    const tartShell = new THREE.MeshStandardMaterial({ color: 0xecaa42, roughness: 0.58 });
    const cream = new THREE.MeshStandardMaterial({ color: 0xfff9ea, roughness: 0.35 });
    const berry = new THREE.MeshStandardMaterial({ color: 0xe92c46, roughness: 0.25 });
    const blueberry = new THREE.MeshStandardMaterial({ color: 0x3b4fd4, roughness: 0.3 });
    const mint = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.5 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.122, 0.074, 16), tartShell);
    base.position.y = 0.037;
    const fill = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.022, 16), cream);
    fill.position.y = 0.074;
    g.add(base, fill);
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2;
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.029, 8, 8), berry);
      b.position.set(Math.cos(ang) * 0.06, 0.096, Math.sin(ang) * 0.06);
      const bb = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), blueberry);
      bb.position.set(Math.cos(ang + 0.78) * 0.072, 0.092, Math.sin(ang + 0.78) * 0.072);
      g.add(b, bb);
    }
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.008, 0.024), mint);
    leaf.position.set(0, 0.094, 0);
    leaf.rotation.y = 0.6;
    g.add(leaf);
  }
  return g;
}

/** Bolsa artesanal de papel kraft con mini baguette asomando para clientes satisfechos */
function createBakeryPaperBag(): THREE.Group {
  const bag = new THREE.Group();
  const kraftMat = new THREE.MeshStandardMaterial({ color: 0xd9a76a, roughness: 0.86 });
  const cuffMat = new THREE.MeshStandardMaterial({ color: 0xc99252, roughness: 0.88 });
  const stickerMat = new THREE.MeshStandardMaterial({ color: 0xee5a4f, roughness: 0.5 });
  const handleMat = new THREE.MeshStandardMaterial({ color: 0x8f5524, roughness: 0.7 });
  const crustMat = new THREE.MeshStandardMaterial({ color: 0xee9c2a, roughness: 0.52 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.11), kraftMat);
  body.position.y = 0.0;
  body.castShadow = true;

  const cuff = new THREE.Mesh(new THREE.BoxGeometry(0.166, 0.036, 0.116), cuffMat);
  cuff.position.y = 0.098;

  const sticker = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.008, 10), stickerMat);
  sticker.rotation.x = Math.PI / 2;
  sticker.position.set(0, 0.01, 0.056);

  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.008, 6, 12, Math.PI), handleMat);
  handle.position.set(0, 0.115, 0);

  // Mini baguette asomando alegremente de la bolsa
  const miniBaguette = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.12, 4, 8), crustMat);
  miniBaguette.position.set(0.032, 0.15, 0);
  miniBaguette.rotation.z = -0.26;

  bag.add(body, cuff, sticker, handle, miniBaguette);
  return bag;
}

/** Planta decorativa en maceta de terracota con hojas tupidas y florecillas */
function createDecorativePottedPlant(scale = 1, blossomColor = 0xff6b7a): THREE.Group {
  const g = new THREE.Group();
  g.scale.setScalar(scale);

  const potMat = new THREE.MeshStandardMaterial({ color: 0xd96b43, roughness: 0.72 });
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x4a2e1b, roughness: 0.95 });
  const leafDark = new THREE.MeshStandardMaterial({ color: 0x2f9e52, roughness: 0.7 });
  const leafBright = new THREE.MeshStandardMaterial({ color: 0x4cc463, roughness: 0.68 });
  const bloomMat = new THREE.MeshStandardMaterial({ color: blossomColor, roughness: 0.55 });

  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.17, 0.36, 12), potMat);
  pot.position.y = 0.18;
  pot.castShadow = true;
  pot.receiveShadow = true;

  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.265, 0.255, 0.06, 12), potMat);
  rim.position.y = 0.35;

  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.02, 12), soilMat);
  soil.position.y = 0.37;

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.35, 8), soilMat);
  stem.position.y = 0.52;

  const crownMain = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 1), leafDark);
  crownMain.position.set(0, 0.78, 0);
  crownMain.castShadow = true;

  const crownTop = new THREE.Mesh(new THREE.DodecahedronGeometry(0.21, 1), leafBright);
  crownTop.position.set(0.08, 0.98, 0.05);

  const crownSide = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 1), leafBright);
  crownSide.position.set(-0.15, 0.68, 0.1);

  g.add(pot, rim, soil, stem, crownMain, crownTop, crownSide);

  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2 + 0.4;
    const bl = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), bloomMat);
    bl.position.set(Math.cos(ang) * 0.21, 0.78 + (i % 2) * 0.14, Math.sin(ang) * 0.21);
    g.add(bl);
  }

  return g;
}

/** Construye todo el entorno físico y mobiliario arquitectónico de la panadería */
export function buildBakeryWorld(
  scene: THREE.Scene,
  maxAnisotropy: number,
  isSoftwareGl: boolean,
): BakerySceneRefs {
  const tileTex = createBakeryTileTexture(maxAnisotropy);
  const woodTex = createOakWoodTexture(maxAnisotropy);
  const brickTex = createBrickTexture(maxAnisotropy);
  const cobbleTex = createCobbleTexture(maxAnisotropy);
  const awningTex = createAwningTexture(maxAnisotropy);
  const contactShadowTex = createContactShadowTexture();

  // Materiales compartidos PBR calibrados y vibrantes
  const oakMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.56, metalness: 0.05 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x5c3116, roughness: 0.6, metalness: 0.06 });
  const creamMoldingMat = new THREE.MeshStandardMaterial({ color: 0xfff9ee, roughness: 0.48, metalness: 0.02 });
  const plasterMat = new THREE.MeshStandardMaterial({ color: 0xfff5e4, roughness: 0.8, metalness: 0.0 });
  const brickMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: brickTex,
    roughness: 0.78,
    metalness: 0.02,
  });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xf7c548, roughness: 0.2, metalness: 0.88 });
  const copperMat = new THREE.MeshStandardMaterial({ color: 0xe67c3a, roughness: 0.24, metalness: 0.84 });
  const marbleMat = new THREE.MeshStandardMaterial({ color: 0xfffbf4, roughness: 0.22, metalness: 0.05 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x302c2a, roughness: 0.42, metalness: 0.75 });
  const mintAccentMat = new THREE.MeshStandardMaterial({ color: 0x16a394, roughness: 0.46, metalness: 0.08 });
  const coralAccentMat = new THREE.MeshStandardMaterial({ color: 0xee5a4f, roughness: 0.48, metalness: 0.05 });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xe4f9ff,
    roughness: 0.05,
    metalness: 0.0,
    transmission: isSoftwareGl ? 0 : 0.84,
    transparent: true,
    opacity: isSoftwareGl ? 0.26 : 1,
    thickness: 0.12,
    ior: 1.48,
    depthWrite: false,
  });

  const warmLedMat = new THREE.MeshStandardMaterial({
    color: 0xfff5d4,
    emissive: 0xffd166,
    emissiveIntensity: 1.85,
    roughness: 0.2,
  });

  const marqueeBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff9e0,
    emissive: 0xffc845,
    emissiveIntensity: 1.65,
    roughness: 0.2,
  });

  const clickTargets: THREE.Object3D[] = [];
  const shopItemClickTargets: THREE.Object3D[] = [];

  // 1. Terreno extendido exterior, banquetas y calle frontal
  const groundMat = new THREE.MeshStandardMaterial({
    map: cobbleTex,
    roughness: 0.9,
    metalness: 0.0,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(110, 110), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0;
  ground.receiveShadow = true;
  scene.add(ground);

  const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0xf4e5ce, roughness: 0.82 });
  const curbMat = new THREE.MeshStandardMaterial({ color: 0xe0ccb0, roughness: 0.82 });

  const sidewalk = new THREE.Mesh(new THREE.BoxGeometry(48, 0.1, 4.4), sidewalkMat);
  sidewalk.position.set(0, 0.05, 6.7);
  sidewalk.receiveShadow = true;
  scene.add(sidewalk);

  const curb = new THREE.Mesh(new THREE.BoxGeometry(48, 0.12, 0.24), curbMat);
  curb.position.set(0, 0.06, 8.92);
  curb.receiveShadow = true;
  scene.add(curb);

  const farSidewalk = new THREE.Mesh(new THREE.BoxGeometry(52, 0.1, 4.6), sidewalkMat);
  farSidewalk.position.set(0, 0.05, 16.5);
  farSidewalk.receiveShadow = true;
  scene.add(farSidewalk);

  const farCurb = new THREE.Mesh(new THREE.BoxGeometry(52, 0.12, 0.24), curbMat);
  farCurb.position.set(0, 0.06, 14.25);
  farCurb.receiveShadow = true;
  scene.add(farCurb);

  const streetTex = createStreetTexture(maxAnisotropy);
  streetTex.repeat.set(4, 1);
  streetTex.wrapS = THREE.RepeatWrapping;
  const street = new THREE.Mesh(
    new THREE.PlaneGeometry(66, 5.3),
    new THREE.MeshStandardMaterial({
      map: streetTex,
      roughness: 0.88,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  street.rotation.x = -Math.PI / 2;
  street.position.set(0, 0.025, 11.6);
  street.receiveShadow = true;
  scene.add(street);

  // Suelo interior de azulejo artesanal expandible progresivamente al subir de nivel
  const baseTileRepeatX = tileTex.repeat.x;
  const baseTileRepeatY = tileTex.repeat.y;
  const floorMat = new THREE.MeshStandardMaterial({
    map: tileTex,
    roughness: 0.36,
    metalness: 0.05,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const interiorFloor = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.06, 9.0), floorMat);
  interiorFloor.position.set(0, 0.04, 0);
  interiorFloor.receiveShadow = true;
  scene.add(interiorFloor);

  // Tapete acogedor de entrada en el umbral
  const welcomeMat = new THREE.Mesh(
    new THREE.BoxGeometry(1.7, 0.03, 0.72),
    new THREE.MeshStandardMaterial({ color: 0xc26a32, roughness: 0.92 }),
  );
  welcomeMat.position.set(0, 0.075, 3.85);
  welcomeMat.receiveShadow = true;
  scene.add(welcomeMat);

  // 2. Paredes arquitectónicas expandibles por nivel (trasera, laterales y alas frontales)
  const wallGroup = new THREE.Group();

  // 2a. Grupo de pared trasera (anclado en z = -4.5 - extraBackZ)
  const backWallGroup = new THREE.Group();
  backWallGroup.position.set(0, 0, -4.5);

  const backStretchGroup = new THREE.Group();
  const backLower = new THREE.Mesh(new THREE.BoxGeometry(11.2, 1.32, 0.24), brickMat);
  backLower.position.set(0, 0.66, 0);
  backLower.castShadow = true;
  backLower.receiveShadow = true;

  const backUpper = new THREE.Mesh(new THREE.BoxGeometry(11.2, 1.18, 0.22), plasterMat);
  backUpper.position.set(0, 1.91, 0);
  backUpper.castShadow = true;
  backUpper.receiveShadow = true;

  const backBaseboard = new THREE.Mesh(new THREE.BoxGeometry(10.85, 0.16, 0.07), darkWoodMat);
  backBaseboard.position.set(0, 0.14, 0.15);

  const backChairRail = new THREE.Mesh(new THREE.BoxGeometry(11.24, 0.08, 0.29), creamMoldingMat);
  backChairRail.position.set(0, 1.34, 0.02);

  const backTrim = new THREE.Mesh(new THREE.BoxGeometry(11.38, 0.12, 0.34), darkWoodMat);
  backTrim.position.set(0, 2.54, 0);
  const backBrassLine = new THREE.Mesh(new THREE.BoxGeometry(11.32, 0.035, 0.36), brassMat);
  backBrassLine.position.set(0, 2.47, 0);
  backStretchGroup.add(backLower, backUpper, backBaseboard, backChairRail, backTrim, backBrassLine);
  backWallGroup.add(backStretchGroup);

  // Pilastras decorativas (las esquinas se mueven con extraHalfW, las centrales se mantienen)
  const backLeftPilaster = new THREE.Group();
  backLeftPilaster.position.set(-5.42, 0, 0.02);
  const backRightPilaster = new THREE.Group();
  backRightPilaster.position.set(5.42, 0, 0.02);
  for (const [px, holder] of [
    [-5.42, backLeftPilaster],
    [-1.9, null],
    [1.25, null],
    [5.42, backRightPilaster],
  ] as Array<[number, THREE.Group | null]>) {
    const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.46, 0.3), creamMoldingMat);
    pilaster.castShadow = true;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.09, 0.35), darkWoodMat);
    if (holder) {
      pilaster.position.set(0, 1.26, 0);
      cap.position.set(0, 2.46, 0);
      holder.add(pilaster, cap);
      backWallGroup.add(holder);
    } else {
      pilaster.position.set(px, 1.26, 0.02);
      cap.position.set(px, 2.46, 0.02);
      backWallGroup.add(pilaster, cap);
    }
  }

  // Pizarra de menú artesanal en pared trasera con focos cálidos superiores
  const menuTex = createChalkboardTexture(
    'MI PEQUEÑA PANADERÍA',
    ['Baguette · Croissant', 'Hogaza Masa Madre', 'Horneado Cada Día'],
    maxAnisotropy,
  );
  const menuFrame = new THREE.Mesh(new THREE.BoxGeometry(2.86, 1.28, 0.09), darkWoodMat);
  menuFrame.position.set(2.9, 1.82, 0.17);
  const menuBrass = new THREE.Mesh(new THREE.BoxGeometry(2.94, 1.35, 0.05), brassMat);
  menuBrass.position.set(2.9, 1.82, 0.15);
  const menuBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 1.08),
    new THREE.MeshStandardMaterial({ map: menuTex, roughness: 0.78 }),
  );
  menuBoard.position.set(2.9, 1.82, 0.23);
  const menuLightBar = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.045, 0.06), warmLedMat);
  menuLightBar.position.set(2.9, 2.44, 0.28);
  backWallGroup.add(menuBrass, menuFrame, menuBoard, menuLightBar);

  // Letrero luminoso interior estilo neón cálido sobre los hornos ("PAN CALIENTE")
  const neonTex = createGlowingSignTexture('PAN CALIENTE', 'FRESH BAKED', maxAnisotropy);
  const neonBox = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.56, 0.08), coralAccentMat);
  neonBox.position.set(-3.7, 2.02, 0.16);
  const neonFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.66, 0.46),
    new THREE.MeshStandardMaterial({
      map: neonTex,
      emissiveMap: neonTex,
      emissive: 0xffc966,
      emissiveIntensity: 0.78,
      roughness: 0.25,
    }),
  );
  neonFace.position.set(-3.7, 2.02, 0.21);
  backWallGroup.add(neonBox, neonFace);
  wallGroup.add(backWallGroup);

  // 2b. Pared izquierda expandible (x = -5.5 - extraHalfW, z = -extraBackZ / 2)
  const leftWallGroup = new THREE.Group();
  leftWallGroup.position.set(-5.5, 0, 0);
  const leftStretchGroup = new THREE.Group();
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.65, 9.0), plasterMat);
  leftWall.position.set(0, 0.825, 0);
  leftWall.castShadow = true;
  leftWall.receiveShadow = true;
  const leftWainscot = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.85, 8.8), oakMat);
  leftWainscot.position.set(0.14, 0.48, 0);
  const leftBaseboard = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.16, 8.84), darkWoodMat);
  leftBaseboard.position.set(0.15, 0.14, 0);
  const leftChairRail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 8.86), creamMoldingMat);
  leftChairRail.position.set(0.15, 0.92, 0);
  const leftCap = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, 9.14), darkWoodMat);
  leftCap.position.set(0, 1.7, 0);
  leftStretchGroup.add(leftWall, leftWainscot, leftBaseboard, leftChairRail, leftCap);
  leftWallGroup.add(leftStretchGroup);

  // Repisa decorativa de madera con frascos artesanales anclada a pared izquierda
  const leftShelfGroup = new THREE.Group();
  const wallShelf = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 2.4), oakMat);
  wallShelf.position.set(0.26, 1.32, -2.5);
  leftShelfGroup.add(wallShelf);
  const jarColors = [0xffd166, 0xff6b7a, 0x38bdf8, 0x34d399];
  for (let j = 0; j < 4; j++) {
    const jar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.085, 0.22, 10),
      new THREE.MeshStandardMaterial({ color: jarColors[j], roughness: 0.3 }),
    );
    jar.position.set(0.28, 1.46, -3.35 + j * 0.55);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 10), brassMat);
    lid.position.set(0.28, 1.59, -3.35 + j * 0.55);
    leftShelfGroup.add(jar, lid);
  }
  leftWallGroup.add(leftShelfGroup);
  wallGroup.add(leftWallGroup);

  // 2c. Pared derecha expandible (x = 5.5 + extraHalfW, z = -extraBackZ / 2)
  const rightWallGroup = new THREE.Group();
  rightWallGroup.position.set(5.5, 0, 0);
  const rightStretchGroup = new THREE.Group();
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.05, 9.0), plasterMat);
  rightWall.position.set(0, 0.525, 0);
  rightWall.castShadow = true;
  rightWall.receiveShadow = true;
  const rightWainscot = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.72, 8.8), oakMat);
  rightWainscot.position.set(-0.14, 0.42, 0);
  const rightBaseboard = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.16, 8.84), darkWoodMat);
  rightBaseboard.position.set(-0.15, 0.14, 0);
  const rightCap = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, 9.14), darkWoodMat);
  rightCap.position.set(0, 1.1, 0);
  rightStretchGroup.add(rightWall, rightWainscot, rightBaseboard, rightCap);
  rightWallGroup.add(rightStretchGroup);
  wallGroup.add(rightWallGroup);

  // 2d. Fachada frontal con alas laterales expandibles que sellan el frente al crecer el local
  function createFrontWing(centerX: number): THREE.Group {
    const wing = new THREE.Group();
    wing.position.set(centerX, 0, 4.5);
    const wall = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.15, 0.24), brickMat);
    wall.position.set(0, 0.575, 0);
    wall.castShadow = true;
    wall.receiveShadow = true;
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(4.46, 0.2, 0.3), creamMoldingMat);
    plinth.position.set(0, 0.1, 0);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.09, 0.36), marbleMat);
    sill.position.set(0, 1.18, 0);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.05, 0.08), mintAccentMat);
    trim.position.set(0, 1.08, 0.12);
    wing.add(wall, plinth, sill, trim);
    return wing;
  }

  const frontLeftWing = createFrontWing(-3.3);
  const frontRightWing = createFrontWing(3.3);
  wallGroup.add(frontLeftWing, frontRightWing);

  // Pilares moldurados del marco de puerta + dintel
  const doorPostL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.48, 0.32), darkWoodMat);
  doorPostL.position.set(-1.12, 1.24, 4.5);
  doorPostL.castShadow = true;
  const doorPostR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.48, 0.32), darkWoodMat);
  doorPostR.position.set(1.12, 1.24, 4.5);
  doorPostR.castShadow = true;
  const doorHeader = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.3, 0.36), darkWoodMat);
  doorHeader.position.set(0, 2.52, 4.5);
  doorHeader.castShadow = true;

  for (const dx of [-1.12, 1.12]) {
    const pBase = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.36), creamMoldingMat);
    pBase.position.set(dx, 0.11, 4.5);
    const pCollar = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.06, 0.35), brassMat);
    pCollar.position.set(dx, 2.34, 4.5);
    wallGroup.add(pBase, pCollar);
  }

  // Toldo rayado vivo exterior sobre entrada
  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(4.9, 0.09, 1.2),
    new THREE.MeshStandardMaterial({ map: awningTex, roughness: 0.72 }),
  );
  awning.position.set(0, 2.32, 5.08);
  awning.rotation.x = 0.28;
  awning.castShadow = true;

  // Letrero luminoso de marquesina sobre el dintel de entrada
  const facadeSignTex = createGlowingSignTexture(
    'MI PEQUEÑA PANADERÍA',
    '★ HORNO ARTESANAL ★',
    maxAnisotropy,
  );
  const facadeSignFrame = new THREE.Mesh(new THREE.BoxGeometry(3.48, 0.86, 0.16), darkWoodMat);
  facadeSignFrame.position.set(0, 2.94, 4.58);
  facadeSignFrame.castShadow = true;
  const facadeSignBrass = new THREE.Mesh(new THREE.BoxGeometry(3.56, 0.94, 0.1), brassMat);
  facadeSignBrass.position.set(0, 2.94, 4.55);
  const facadeSignFace = new THREE.Mesh(
    new THREE.PlaneGeometry(3.32, 0.74),
    new THREE.MeshStandardMaterial({
      map: facadeSignTex,
      emissiveMap: facadeSignTex,
      emissive: 0xffd27d,
      emissiveIntensity: 0.52,
      roughness: 0.35,
    }),
  );
  facadeSignFace.position.set(0, 2.94, 4.67);
  wallGroup.add(facadeSignBrass, facadeSignFrame, facadeSignFace);

  for (let b = -4; b <= 4; b++) {
    const bulbTop = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), marqueeBulbMat);
    bulbTop.position.set(b * 0.4, 3.39, 4.66);
    const bulbBot = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), marqueeBulbMat);
    bulbBot.position.set(b * 0.4, 2.49, 4.66);
    wallGroup.add(bulbTop, bulbBot);
  }

  // Cartel luminoso Abierto / Cerrado colgado en pilar derecho de la puerta
  const openSignMat = new THREE.MeshStandardMaterial({
    color: 0x16b97c,
    emissive: 0x16b97c,
    emissiveIntensity: 0.75,
    roughness: 0.3,
  });
  const openSignFrame = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.3, 0.05), brassMat);
  openSignFrame.position.set(1.18, 1.56, 4.67);
  const openSignMesh = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.23, 0.06), openSignMat);
  openSignMesh.position.set(1.18, 1.56, 4.69);
  wallGroup.add(
    doorPostL,
    doorPostR,
    doorHeader,
    awning,
    openSignFrame,
    openSignMesh,
  );

  // Lámparas colgantes de cobre/latón sobre las vitrinas
  const pendantPositions: Array<[number, number]> = [
    [-1.85, 0.75],
    [0.55, 0.75],
    [2.75, 0.75],
  ];
  for (const [lx, lz] of pendantPositions) {
    const pendant = new THREE.Group();
    pendant.position.set(lx, 2.85, lz);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 6), ironMat);
    cord.position.y = 0.25;
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.16, 14, 1, true), copperMat);
    shade.material.side = THREE.DoubleSide;
    const rimRing = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.014, 6, 16), brassMat);
    rimRing.rotation.x = Math.PI / 2;
    rimRing.position.y = -0.08;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), warmLedMat);
    bulb.position.y = -0.05;
    pendant.add(cord, shade, rimRing, bulb);
    wallGroup.add(pendant);
  }

  // Jardineras exteriores con arbustos frondosos y flores de colores vivos
  const planterPositions: Array<[number, number]> = [
    [-2.45, 4.9],
    [2.45, 4.9],
    [-4.55, 4.9],
    [4.55, 4.9],
  ];
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3eb44c, roughness: 0.72 });
  const leafLightMat = new THREE.MeshStandardMaterial({ color: 0x5ed166, roughness: 0.72 });
  const flowerPalette = [0xff5e73, 0xffcf40, 0x38d9c8, 0xc084fc];
  planterPositions.forEach(([px, pz], pIdx) => {
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.44, 0.5), oakMat);
    box.position.set(px, 0.22, pz);
    box.castShadow = true;
    box.receiveShadow = true;
    const boxTrim = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.07, 0.55), darkWoodMat);
    boxTrim.position.set(px, 0.42, pz);
    wallGroup.add(box, boxTrim);
    for (let k = -1; k <= 1; k++) {
      const bush = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.24, 1),
        k === 0 ? leafLightMat : leafMat,
      );
      bush.position.set(px + k * 0.32, 0.56 + (k === 0 ? 0.06 : 0), pz);
      bush.castShadow = true;
      wallGroup.add(bush);
      const flMat = new THREE.MeshStandardMaterial({
        color: flowerPalette[(pIdx + k + 4) % flowerPalette.length],
        roughness: 0.5,
      });
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), flMat);
      fl.position.set(px + k * 0.32 + 0.06, 0.74 + (k === 0 ? 0.07 : 0), pz + 0.14);
      wallGroup.add(fl);
    }
  });

  // Plantas decorativas interiores en esquinas (acompañan la expansión del local)
  const indoorPlantA = createDecorativePottedPlant(0.95, 0xff6b7a);
  indoorPlantA.position.set(4.85, 0.07, -3.75);
  const indoorPlantB = createDecorativePottedPlant(0.88, 0xffcf40);
  indoorPlantB.position.set(-4.85, 0.07, 3.8);
  const indoorPlantC = createDecorativePottedPlant(0.76, 0x38d9c8);
  indoorPlantC.position.set(4.85, 0.07, 3.85);
  wallGroup.add(indoorPlantA, indoorPlantB, indoorPlantC);

  scene.add(wallGroup);

  // 3. Hornos de Ladrillo y Cobre (2 estaciones en pared trasera)
  const ovenEmbers: THREE.MeshStandardMaterial[] = [];
  const ovenUpperDecks: THREE.Group[] = [];

  BAKERY_LAYOUT.ovens.forEach((pos) => {
    const oven = new THREE.Group();
    oven.position.set(pos.x, 0, pos.z);

    const base = new THREE.Mesh(new THREE.BoxGeometry(1.85, 1.15, 1.25), brickMat);
    base.position.y = 0.575;
    base.castShadow = true;
    base.receiveShadow = true;
    oven.add(base);

    // Moldura inferior de latón en horno
    const basePlinth = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.1, 1.32), darkWoodMat);
    basePlinth.position.y = 0.05;
    oven.add(basePlinth);

    const slab = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.11, 1.36), marbleMat);
    slab.position.y = 1.18;
    slab.castShadow = true;
    oven.add(slab);

    const dome = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.74, 1.12), copperMat);
    dome.position.y = 1.6;
    dome.castShadow = true;
    oven.add(dome);

    const emberMat = new THREE.MeshStandardMaterial({
      color: 0x3b1e12,
      emissive: 0xff6b1a,
      emissiveIntensity: 0.28,
      roughness: 0.38,
    });
    ovenEmbers.push(emberMat);
    const hearth = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.44, 0.1), emberMat);
    hearth.position.set(0, 1.56, 0.54);
    oven.add(hearth);

    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.54, 0.06), ironMat);
    doorFrame.position.set(0, 1.56, 0.51);
    oven.add(doorFrame);

    const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.85, 14), copperMat);
    chimney.position.set(0, 2.38, -0.2);
    chimney.castShadow = true;
    const chimneyRing = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.025, 8, 16), brassMat);
    chimneyRing.rotation.x = Math.PI / 2;
    chimneyRing.position.set(0, 2.02, -0.2);
    oven.add(chimney, chimneyRing);

    const gauge = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 14), brassMat);
    gauge.rotation.x = Math.PI / 2;
    gauge.position.set(0.68, 1.76, 0.58);
    oven.add(gauge);

    const upperDeck = new THREE.Group();
    const deckBox = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.42, 0.95), ironMat);
    deckBox.position.y = 2.18;
    deckBox.castShadow = true;
    const deckGlow = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.22, 0.06), emberMat);
    deckGlow.position.set(0, 2.18, 0.47);
    upperDeck.add(deckBox, deckGlow);
    upperDeck.visible = false;
    ovenUpperDecks.push(upperDeck);
    oven.add(upperDeck);

    tagStation(oven, 'oven', clickTargets);
    scene.add(oven);
  });

  // 4. Vitrinas de Pan Iluminadas con molduras de roble, barra LED cálida y panes 3D visibles
  const displayBreadMeshes: Record<CoreProductId, THREE.Object3D[]> = {
    baguette: [],
    croissant: [],
    hogaza: [],
    brioche: [],
    tarta: [],
    canela: [],
  };

  const displayConfigs: Array<{ x: number; z: number; items: CoreProductId[] }> = [
    { x: -1.85, z: 0.75, items: ['baguette', 'croissant', 'brioche'] },
    { x: 0.55, z: 0.75, items: ['hogaza', 'tarta', 'canela'] },
  ];

  displayConfigs.forEach((dc) => {
    const vitrine = new THREE.Group();
    vitrine.position.set(dc.x, 0, dc.z);

    // Zoclo inferior oscuro de la vitrina
    const toeKick = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.1, 0.92), darkWoodMat);
    toeKick.position.y = 0.05;
    vitrine.add(toeKick);

    // Base de roble miel
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.72, 0.96), oakMat);
    base.position.y = 0.44;
    base.castShadow = true;
    base.receiveShadow = true;
    vitrine.add(base);

    // Paneles moldurados decorativos en el frente de la vitrina
    for (const px of [-0.68, 0, 0.68]) {
      const panelFrame = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.44, 0.04), darkWoodMat);
      panelFrame.position.set(px, 0.44, 0.48);
      const panelInlay = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.34, 0.05), creamMoldingMat);
      panelInlay.position.set(px, 0.44, 0.485);
      vitrine.add(panelFrame, panelInlay);
    }

    // Encimera de mármol con filo dorado de latón
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.24, 0.08, 1.04), marbleMat);
    shelf.position.y = 0.84;
    shelf.receiveShadow = true;
    const brassEdge = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.03, 1.06), brassMat);
    brassEdge.position.y = 0.805;
    vitrine.add(shelf, brassEdge);

    // Bandeja intermedia luminosa con borde de latón
    const midTray = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.04, 0.62), oakMat);
    midTray.position.set(0, 1.14, -0.08);
    const midBrass = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.025, 0.04), brassMat);
    midBrass.position.set(0, 1.14, 0.23);
    vitrine.add(midTray, midBrass);

    // Postes y marco superior de latón
    for (const sx of [-1.02, 1.02]) {
      for (const sz of [-0.44, 0.44]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.64, 8), brassMat);
        post.position.set(sx, 1.18, sz);
        vitrine.add(post);
      }
    }
    const topCanopyRim = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.04, 0.94), brassMat);
    topCanopyRim.position.set(0, 1.5, 0);
    vitrine.add(topCanopyRim);

    // Barras LED interiores cálidas que iluminan los panes de la vitrina
    const ledUpper = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.03, 0.06), warmLedMat);
    ledUpper.position.set(0, 1.46, 0.26);
    const ledMid = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.025, 0.045), warmLedMat);
    ledMid.position.set(0, 1.11, 0.16);
    vitrine.add(ledUpper, ledMid);

    // Pequeñas etiquetas de precio frente a cada sección de pan
    for (const sx of [-0.65, 0, 0.65]) {
      const tagCard = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.09, 0.02), darkWoodMat);
      tagCard.position.set(sx, 0.92, 0.4);
      tagCard.rotation.x = -0.35;
      vitrine.add(tagCard);
    }

    // Techo de cristal transparente limpio
    const glassHood = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.62, 0.92), glassMat);
    glassHood.position.y = 1.18;
    glassHood.renderOrder = 5;
    vitrine.add(glassHood);

    // Poblar con panes 3D detallados (visibilidad controlada por stock real)
    dc.items.forEach((prodId, slotIdx) => {
      const sideX = (slotIdx - 1) * 0.65;
      for (let b = 0; b < 4; b++) {
        const col = b % 2;
        const row = Math.floor(b / 2);
        const bread = createBreadPiece(prodId);
        const yPos = row === 0 ? 0.88 : 1.16;
        const zPos = col === 0 ? -0.14 : 0.16;
        bread.position.set(sideX + (col === 0 ? -0.06 : 0.06), yPos, zPos);
        bread.rotation.y = ((b % 3) - 1) * 0.15;
        vitrine.add(bread);
        displayBreadMeshes[prodId].push(bread);
      }
    });

    tagStation(vitrine, 'display', clickTargets);
    scene.add(vitrine);
  });

  // 5. Mostrador de Ventas Moldurado y Caja Registradora Vintage
  const counter = new THREE.Group();
  counter.position.set(2.75, 0, 0.75);

  const counterPlinth = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.1, 0.92), darkWoodMat);
  counterPlinth.position.y = 0.05;
  const counterBody = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.86, 0.96), oakMat);
  counterBody.position.y = 0.49;
  counterBody.castShadow = true;
  counterBody.receiveShadow = true;
  const counterPanel = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.5, 0.05), creamMoldingMat);
  counterPanel.position.set(0, 0.5, 0.48);
  const counterFrame = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.58, 0.03), darkWoodMat);
  counterFrame.position.set(0, 0.5, 0.475);
  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.08, 1.06), marbleMat);
  counterTop.position.y = 0.96;
  counterTop.castShadow = true;
  const counterBrass = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.03, 1.08), brassMat);
  counterBrass.position.y = 0.92;

  const regBase = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.4), brassMat);
  regBase.position.set(0, 1.08, 0);
  regBase.castShadow = true;
  const regBody = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.32), brassMat);
  regBody.position.set(0, 1.26, -0.03);
  regBody.castShadow = true;
  const regDisplay = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.06), ironMat);
  regDisplay.position.set(0, 1.44, -0.05);

  // Pequeña maceta florida de mostrador + bolsas kraft apiladas
  const bagMat = new THREE.MeshStandardMaterial({ color: 0xd9ad73, roughness: 0.86 });
  const bags = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.22), bagMat);
  bags.position.set(-0.62, 1.07, 0.1);
  const counterMiniPlant = createDecorativePottedPlant(0.36, 0xff5e73);
  counterMiniPlant.position.set(0.68, 1.0, 0.14);

  counter.add(
    counterPlinth,
    counterBody,
    counterFrame,
    counterPanel,
    counterTop,
    counterBrass,
    regBase,
    regBody,
    regDisplay,
    bags,
    counterMiniPlant,
  );

  tagStation(counter, 'register', clickTargets);
  scene.add(counter);

  // 6. Almacén y Estantería de Sacos de Harina
  const rack = new THREE.Group();
  rack.position.set(BAKERY_LAYOUT.flourRack.x, 0, BAKERY_LAYOUT.flourRack.z);

  const pallet = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.12, 2.2), darkWoodMat);
  pallet.position.y = 0.06;
  pallet.castShadow = true;
  pallet.receiveShadow = true;
  rack.add(pallet);

  for (const pz of [-0.98, 0.98]) {
    for (const px of [-0.52, 0.52]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.65, 0.08), darkWoodMat);
      post.position.set(px, 0.825, pz);
      rack.add(post);
    }
  }
  const midShelf = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.06, 2.05), oakMat);
  midShelf.position.y = 0.95;
  rack.add(midShelf);

  const sackMat = new THREE.MeshStandardMaterial({ color: 0xf7e8cb, roughness: 0.86 });
  const tieMat = new THREE.MeshStandardMaterial({ color: 0xee4c3e, roughness: 0.7 });
  const flourSackMeshes: THREE.Object3D[] = [];

  for (let s = 0; s < 8; s++) {
    const sackGroup = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), sackMat);
    body.scale.set(1.0, 1.15, 0.85);
    body.position.y = 0.22;
    body.castShadow = true;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.12, 8), sackMat);
    neck.position.y = 0.48;
    const ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.015, 6, 12), tieMat);
    ribbon.rotation.x = Math.PI / 2;
    ribbon.position.y = 0.45;
    sackGroup.add(body, neck, ribbon);

    const row = Math.floor(s / 4);
    const idx = s % 4;
    sackGroup.position.set(
      idx % 2 === 0 ? -0.24 : 0.24,
      row === 0 ? 0.12 : 0.98,
      idx < 2 ? -0.48 : 0.48,
    );
    rack.add(sackGroup);
    flourSackMeshes.push(sackGroup);
  }

  tagStation(rack, 'flour', clickTargets);
  scene.add(rack);

  // 7. Mesas de Café y Zona de Espera (3 juegos, 1 inicial + 2 desbloqueables)
  const extraTables: THREE.Group[] = [];
  const tablePositions = [
    { x: 4.15, z: 3.1 },
    { x: -4.15, z: 3.1 },
    { x: 4.35, z: 1.4 },
  ];

  tablePositions.forEach((tp, idx) => {
    const tableGroup = new THREE.Group();
    tableGroup.position.set(tp.x, 0, tp.z);

    const legBase = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.3, 0.06, 12), ironMat);
    legBase.position.y = 0.03;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.68, 10), ironMat);
    pole.position.y = 0.37;
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.05, 16), marbleMat);
    top.position.y = 0.72;
    top.castShadow = true;
    top.receiveShadow = true;
    const topRim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.015, 6, 20), brassMat);
    topRim.rotation.x = Math.PI / 2;
    topRim.position.y = 0.72;

    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.04, 0.08, 10),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 }),
    );
    cup.position.set(0.12, 0.785, 0.06);

    // Pequeño florero alegre sobre cada mesa café
    const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.12, 10), mintAccentMat);
    vase.position.set(-0.1, 0.8, -0.08);
    const vaseFlower = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), coralAccentMat);
    vaseFlower.position.set(-0.1, 0.89, -0.08);

    const chairSeat = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 12), oakMat);
    chairSeat.position.set(idx === 1 ? 0.65 : -0.65, 0.44, 0);
    const chairBack = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.42, 0.34), oakMat);
    chairBack.position.set(idx === 1 ? 0.82 : -0.82, 0.66, 0);
    const chairLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.12, 0.42, 8), ironMat);
    chairLeg.position.set(idx === 1 ? 0.65 : -0.65, 0.21, 0);

    tableGroup.add(legBase, pole, top, topRim, cup, vase, vaseFlower, chairSeat, chairBack, chairLeg);
    tagStation(tableGroup, 'seating', clickTargets);
    scene.add(tableGroup);

    if (idx > 0) {
      tableGroup.visible = false;
      extraTables.push(tableGroup);
    }
  });

  // 8. Personal 3D mejorado: Maestro Panadero & Asistente PanBot
  const bakerGroup = new THREE.Group();
  const bakerShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.75, 0.75),
    new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, depthWrite: false }),
  );
  bakerShadow.rotation.x = -Math.PI / 2;
  bakerShadow.position.y = 0.03;

  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x353945, roughness: 0.82 });
  const apronMat = new THREE.MeshStandardMaterial({ color: 0xfffcf5, roughness: 0.72 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf4c7a3, roughness: 0.62 });
  const eyeDarkMat = new THREE.MeshStandardMaterial({ color: 0x1e1612, roughness: 0.2 });

  const bakerLeftLeg = new THREE.Group();
  bakerLeftLeg.position.set(-0.11, 0.42, 0);
  const bLegLMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.078, 0.26, 4, 8), pantsMat);
  bLegLMesh.position.y = -0.18;
  bakerLeftLeg.add(bLegLMesh);

  const bakerRightLeg = new THREE.Group();
  bakerRightLeg.position.set(0.11, 0.42, 0);
  const bLegRMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.078, 0.26, 4, 8), pantsMat);
  bLegRMesh.position.y = -0.18;
  bakerRightLeg.add(bLegRMesh);

  const bakerTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.23, 0.56, 12), apronMat);
  bakerTorso.position.y = 0.72;
  bakerTorso.castShadow = true;

  const bakerScarf = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.036, 8, 14), coralAccentMat);
  bakerScarf.rotation.x = Math.PI / 2;
  bakerScarf.position.y = 0.99;

  const bakerHead = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 12), skinMat);
  bakerHead.position.y = 1.16;
  bakerHead.castShadow = true;

  for (const ex of [-0.058, 0.058]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), eyeDarkMat);
    eye.position.set(ex, 1.18, 0.148);
    bakerGroup.add(eye);
  }

  const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 12), apronMat);
  hatBand.position.y = 1.33;
  const hatPuff = new THREE.Mesh(new THREE.SphereGeometry(0.195, 12, 10), apronMat);
  hatPuff.position.y = 1.46;

  const tray = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.03, 0.28), oakMat);
  tray.position.set(0, 0.72, 0.29);
  const trayLoaf = createBreadPiece('croissant');
  trayLoaf.scale.setScalar(0.8);
  trayLoaf.position.set(0, 0.74, 0.29);

  bakerGroup.add(
    bakerShadow,
    bakerLeftLeg,
    bakerRightLeg,
    bakerTorso,
    bakerScarf,
    bakerHead,
    hatBand,
    hatPuff,
    tray,
    trayLoaf,
  );
  bakerGroup.visible = false;
  scene.add(bakerGroup);

  // Asistente PanBot en caja
  const panBotGroup = new THREE.Group();
  panBotGroup.position.set(BAKERY_LAYOUT.cashierSpot.x, 0, BAKERY_LAYOUT.cashierSpot.z);
  const botShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.7, 0.7),
    new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, depthWrite: false }),
  );
  botShadow.rotation.x = -Math.PI / 2;
  botShadow.position.y = 0.03;

  const botEnamel = new THREE.MeshStandardMaterial({ color: 0xf6e8d2, roughness: 0.22, metalness: 0.18 });
  const botWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.22, 14), ironMat);
  botWheel.position.y = 0.11;
  const botBody = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.54, 14), copperMat);
  botBody.position.y = 0.48;
  botBody.castShadow = true;
  const botHead = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.24, 0.28), botEnamel);
  botHead.position.y = 0.92;
  botHead.castShadow = true;

  const panBotAntennaTip = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.95,
  });
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.09, 0.03), panBotAntennaTip);
  visor.position.set(0, 0.93, 0.14);
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.18, 6), brassMat);
  antenna.position.y = 1.12;
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), panBotAntennaTip);
  bulb.position.y = 1.22;

  panBotGroup.add(botShadow, botWheel, botBody, botHead, visor, antenna, bulb);
  panBotGroup.visible = false;
  scene.add(panBotGroup);

  // 9. Edificios vecinos en tonos vivos, faroles y árboles de banqueta
  const pastelRoofMat = new THREE.MeshStandardMaterial({ color: 0xe66d4c, roughness: 0.72 });
  const pastelSlateRoofMat = new THREE.MeshStandardMaterial({ color: 0x5c89ab, roughness: 0.7 });
  const creamTrimMat = new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.58 });
  const warmWindowMat = new THREE.MeshStandardMaterial({
    color: 0xffeba8,
    emissive: 0xffbc42,
    emissiveIntensity: 0.56,
    roughness: 0.2,
  });

  const neighborWallMats: THREE.MeshStandardMaterial[] = [];

  function buildPastelNeighborShop(opts: {
    x: number;
    z: number;
    width: number;
    depth: number;
    height: number;
    wallColor: number;
    signTitle: string;
    signBg: string;
    signFg: string;
    roofMat: THREE.Material;
    awningColor: number;
  }) {
    const shop = new THREE.Group();
    shop.position.set(opts.x, 0, opts.z);

    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(opts.width + 0.18, 0.55, opts.depth + 0.18),
      creamTrimMat,
    );
    plinth.position.y = 0.275;
    plinth.receiveShadow = true;
    shop.add(plinth);

    const wallMat = new THREE.MeshStandardMaterial({ color: opts.wallColor, roughness: 0.8 });
    neighborWallMats.push(wallMat);
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(opts.width, opts.height, opts.depth),
      wallMat,
    );
    body.position.y = opts.height / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    shop.add(body);

    const cornice = new THREE.Mesh(
      new THREE.BoxGeometry(opts.width + 0.28, 0.18, opts.depth + 0.28),
      creamTrimMat,
    );
    cornice.position.y = opts.height + 0.06;
    shop.add(cornice);

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(Math.max(opts.width, opts.depth) * 0.72, 1.35, 4),
      opts.roofMat,
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.y = opts.height + 0.8;
    roof.castShadow = true;
    shop.add(roof);

    const frontZ = opts.depth / 2 + 0.03;
    const shopWindow = new THREE.Mesh(
      new THREE.BoxGeometry(opts.width * 0.54, 1.35, 0.08),
      warmWindowMat,
    );
    shopWindow.position.set(-opts.width * 0.14, 1.18, frontZ);
    shop.add(shopWindow);

    const doorFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 1.85, 0.1),
      darkWoodMat,
    );
    doorFrame.position.set(opts.width * 0.28, 0.95, frontZ);
    shop.add(doorFrame);

    for (const wx of [-opts.width * 0.24, opts.width * 0.24]) {
      const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.98, 0.08), creamTrimMat);
      winFrame.position.set(wx, opts.height - 0.85, frontZ);
      const pane = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.8, 0.1), warmWindowMat);
      pane.position.set(wx, opts.height - 0.85, frontZ + 0.01);
      shop.add(winFrame, pane);
    }

    const shopAwning = new THREE.Mesh(
      new THREE.BoxGeometry(opts.width * 0.88, 0.1, 0.95),
      new THREE.MeshStandardMaterial({ color: opts.awningColor, roughness: 0.74 }),
    );
    shopAwning.position.set(0, 2.08, frontZ + 0.42);
    shopAwning.rotation.x = 0.28;
    shopAwning.castShadow = true;
    shop.add(shopAwning);

    const signTex = createNeighborSignTexture(opts.signTitle, opts.signBg, opts.signFg, maxAnisotropy);
    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(opts.width * 0.65, 0.48, 0.08),
      new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.55 }),
    );
    signBoard.position.set(0, 2.52, frontZ + 0.04);
    shop.add(signBoard);

    scene.add(shop);
    return shop;
  }

  const leftNeighborShop = buildPastelNeighborShop({
    x: -8.6,
    z: 0.2,
    width: 4.4,
    depth: 7.4,
    height: 3.9,
    wallColor: 0xb4ebca,
    signTitle: 'ATELIER FLORA',
    signBg: '#fffbf0',
    signFg: '#0d7a5f',
    roofMat: pastelRoofMat,
    awningColor: 0x1fc28e,
  });

  const rightNeighborShop = buildPastelNeighborShop({
    x: 8.6,
    z: 0.2,
    width: 4.4,
    depth: 7.4,
    height: 4.1,
    wallColor: 0xffd2a6,
    signTitle: 'CAFÉ CRÈME',
    signBg: '#5a2813',
    signFg: '#ffd966',
    roofMat: pastelSlateRoofMat,
    awningColor: 0xf25b44,
  });

  const oppositeBuildings = [
    {
      x: -10.5,
      z: 19.8,
      width: 5.2,
      depth: 4.5,
      height: 4.2,
      wallColor: 0xb5e1fc,
      signTitle: 'LIBRERÍA SOL',
      signBg: '#fffbf0',
      signFg: '#0f6285',
      roofMat: pastelSlateRoofMat,
      awningColor: 0x26a8d4,
      rotY: Math.PI,
    },
    {
      x: 0.2,
      z: 20.2,
      width: 5.6,
      depth: 4.6,
      height: 4.6,
      wallColor: 0xe3c2fa,
      signTitle: 'MAISON LAVANDE',
      signBg: '#fffaf5',
      signFg: '#6d28d9',
      roofMat: pastelRoofMat,
      awningColor: 0xa362e0,
      rotY: Math.PI,
    },
    {
      x: 10.8,
      z: 19.8,
      width: 5.2,
      depth: 4.5,
      height: 4.0,
      wallColor: 0xffe696,
      signTitle: 'QUESERÍA LUNA',
      signBg: '#5a2813',
      signFg: '#ffe066',
      roofMat: pastelSlateRoofMat,
      awningColor: 0xf5a81f,
      rotY: Math.PI,
    },
  ];

  oppositeBuildings.forEach((ob) => {
    const grp = new THREE.Group();
    grp.position.set(ob.x, 0, ob.z);
    grp.rotation.y = ob.rotY;

    const wallMat = new THREE.MeshStandardMaterial({ color: ob.wallColor, roughness: 0.82 });
    neighborWallMats.push(wallMat);
    const body = new THREE.Mesh(new THREE.BoxGeometry(ob.width, ob.height, ob.depth), wallMat);
    body.position.y = ob.height / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    grp.add(body);

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(Math.max(ob.width, ob.depth) * 0.72, 1.4, 4),
      ob.roofMat,
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.y = ob.height + 0.7;
    grp.add(roof);

    const fz = ob.depth / 2 + 0.03;
    const win = new THREE.Mesh(new THREE.BoxGeometry(ob.width * 0.56, 1.35, 0.08), warmWindowMat);
    win.position.set(0, 1.25, fz);
    grp.add(win);

    const awn = new THREE.Mesh(
      new THREE.BoxGeometry(ob.width * 0.86, 0.1, 0.9),
      new THREE.MeshStandardMaterial({ color: ob.awningColor, roughness: 0.76 }),
    );
    awn.position.set(0, 2.1, fz + 0.38);
    awn.rotation.x = 0.28;
    grp.add(awn);

    const sTex = createNeighborSignTexture(ob.signTitle, ob.signBg, ob.signFg, maxAnisotropy);
    const sMesh = new THREE.Mesh(
      new THREE.BoxGeometry(ob.width * 0.68, 0.45, 0.08),
      new THREE.MeshStandardMaterial({ map: sTex, roughness: 0.58 }),
    );
    sMesh.position.set(0, 2.58, fz + 0.04);
    grp.add(sMesh);

    scene.add(grp);
  });

  const backBuildingsGroup = new THREE.Group();
  const backBuildings = [
    { x: -7.6, z: -9.8, w: 6.4, h: 4.3, d: 4.2, color: 0xf2d7c2, roof: pastelRoofMat },
    { x: 0.4, z: -10.8, w: 7.4, h: 4.9, d: 4.4, color: 0xd1e8c5, roof: pastelSlateRoofMat },
    { x: 8.2, z: -9.8, w: 6.2, h: 4.2, d: 4.2, color: 0xf7d0c4, roof: pastelRoofMat },
  ];
  backBuildings.forEach((bb) => {
    const grp = new THREE.Group();
    grp.position.set(bb.x, 0, bb.z);
    const backWallMat = new THREE.MeshStandardMaterial({ color: bb.color, roughness: 0.82 });
    neighborWallMats.push(backWallMat);
    const body = new THREE.Mesh(new THREE.BoxGeometry(bb.w, bb.h, bb.d), backWallMat);
    body.position.y = bb.h / 2;
    body.castShadow = true;
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(Math.max(bb.w, bb.d) * 0.72, 1.45, 4),
      bb.roof,
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.y = bb.h + 0.72;
    grp.add(body, roof);
    backBuildingsGroup.add(grp);
  });
  scene.add(backBuildingsGroup);

  // Faroles clásicos y árboles en ambas banquetas (los laterales acompañan la expansión)
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfff7dc,
    emissive: 0xffcc52,
    emissiveIntensity: 1.55,
  });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x7d512d, roughness: 0.86 });
  const treeCrownMat = new THREE.MeshStandardMaterial({ color: 0x56bd50, roughness: 0.74 });

  const shiftLeftProps: Array<{ obj: THREE.Object3D; baseX: number; baseZ: number; shiftBack?: boolean }> = [];
  const shiftRightProps: Array<{ obj: THREE.Object3D; baseX: number; baseZ: number; shiftBack?: boolean }> = [];

  const lampSpots: Array<[number, number]> = [
    [-5.8, 8.3],
    [5.8, 8.3],
    [-6.2, 14.8],
    [6.2, 14.8],
  ];
  for (const [lx, lz] of lampSpots) {
    const lamp = new THREE.Group();
    lamp.position.set(lx, 0.1, lz);
    const lBase = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 0.35, 10), ironMat);
    lBase.position.y = 0.175;
    const lPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 2.35, 8), ironMat);
    lPole.position.y = 1.45;
    lPole.castShadow = true;
    const lGlobe = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), lampGlowMat);
    lGlobe.position.y = 2.75;
    const lCap = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.14, 10), ironMat);
    lCap.position.y = 2.95;
    lamp.add(lBase, lPole, lGlobe, lCap);
    scene.add(lamp);
    if (lz < 10) {
      if (lx < 0) shiftLeftProps.push({ obj: lamp, baseX: lx, baseZ: lz });
      else shiftRightProps.push({ obj: lamp, baseX: lx, baseZ: lz });
    }
  }

  const treeSpots: Array<[number, number, number]> = [
    [-11.8, 8.1, 1.0],
    [11.8, 8.1, 1.05],
    [-15.5, 7.9, 0.92],
    [15.5, 7.9, 0.95],
    [-14.5, 14.9, 1.08],
    [14.5, 14.9, 0.96],
    [-13.5, -5.2, 1.1],
    [13.5, -5.2, 1.05],
  ];
  for (const [tx, tz, sc] of treeSpots) {
    const tree = new THREE.Group();
    tree.position.set(tx, 0.1, tz);
    tree.scale.setScalar(sc);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 1.5, 8), trunkMat);
    trunk.position.y = 0.75;
    trunk.castShadow = true;
    const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85, 1), treeCrownMat);
    c1.position.set(0, 2.05, 0);
    c1.castShadow = true;
    const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.62, 1), treeCrownMat);
    c2.position.set(0.38, 1.85, 0.25);
    const c3 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.58, 1), treeCrownMat);
    c3.position.set(-0.36, 1.9, -0.2);
    tree.add(trunk, c1, c2, c3);
    scene.add(tree);
    if (tz < 12) {
      if (tx < 0) shiftLeftProps.push({ obj: tree, baseX: tx, baseZ: tz, shiftBack: tz < 0 });
      else shiftRightProps.push({ obj: tree, baseX: tx, baseZ: tz, shiftBack: tz < 0 });
    }
  }

  // Detalles urbanos: Bancas de parque, buzón postal y bicicleta de reparto
  for (const bx of [-7.8, 7.8]) {
    const bench = new THREE.Group();
    bench.position.set(bx, 0.1, 7.55);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.07, 0.45), oakMat);
    seat.position.y = 0.42;
    seat.castShadow = true;
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.42, 0.07), oakMat);
    back.position.set(0, 0.68, -0.2);
    back.rotation.x = -0.15;
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.42), ironMat);
    legL.position.set(-0.62, 0.21, 0);
    const legR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.42), ironMat);
    legR.position.set(0.62, 0.21, 0);
    bench.add(seat, back, legL, legR);
    scene.add(bench);
    if (bx < 0) shiftLeftProps.push({ obj: bench, baseX: bx, baseZ: 7.55 });
    else shiftRightProps.push({ obj: bench, baseX: bx, baseZ: 7.55 });
  }

  const postboxMat = new THREE.MeshStandardMaterial({ color: 0xec3f36, roughness: 0.42, metalness: 0.25 });
  const postbox = new THREE.Group();
  postbox.position.set(4.1, 0.1, 8.2);
  const pbBase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.9, 12), postboxMat);
  pbBase.position.y = 0.45;
  pbBase.castShadow = true;
  const pbCap = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 8), postboxMat);
  pbCap.position.y = 0.9;
  const pbBand = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.08, 12), brassMat);
  pbBand.position.y = 0.72;
  postbox.add(pbBase, pbCap, pbBand);
  scene.add(postbox);

  const bike = new THREE.Group();
  bike.position.set(-3.4, 0.1, 5.55);
  bike.rotation.y = 0.22;
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x262321, roughness: 0.7 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x16bfa8, roughness: 0.32, metalness: 0.42 });
  const w1 = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 8, 16), wheelMat);
  w1.position.set(-0.42, 0.26, 0);
  const w2 = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 8, 16), wheelMat);
  w2.position.set(0.42, 0.26, 0);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.05, 0.05), frameMat);
  bar.position.set(0, 0.52, 0);
  const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.42, 8), ironMat);
  handlebar.rotation.x = Math.PI / 2;
  handlebar.position.set(0.32, 0.72, 0);
  const basket = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.2, 0.3), oakMat);
  basket.position.set(0.42, 0.62, 0);
  bike.add(w1, w2, bar, handlebar, basket);
  scene.add(bike);

  // 10. Decoraciones 3D desbloqueables desde la Tienda de Billetes Dorados
  const decorFloralArch = new THREE.Group();
  decorFloralArch.position.set(0, 0, 4.55);
  const vineMat = new THREE.MeshStandardMaterial({ color: 0x38b44c, roughness: 0.72 });
  const flowerColors = [0xff6b7a, 0xffc947, 0x5eead4];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const x = THREE.MathUtils.lerp(-1.18, 1.18, t);
    const y = i <= 2 || i >= 8 ? (i <= 2 ? 1.5 + i * 0.45 : 1.5 + (10 - i) * 0.45) : 2.55;
    const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), vineMat);
    leaf.position.set(x, y, 0.14);
    decorFloralArch.add(leaf);
    if (i % 2 === 0) {
      const fMat = new THREE.MeshStandardMaterial({
        color: flowerColors[i % flowerColors.length],
        roughness: 0.55,
      });
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), fMat);
      fl.position.set(x + 0.05, y + 0.06, 0.24);
      decorFloralArch.add(fl);
    }
  }
  decorFloralArch.visible = false;
  scene.add(decorFloralArch);

  const decorBrassLamp = new THREE.Group();
  const chanGroup = new THREE.Group();
  chanGroup.position.set(0.5, 3.1, 0.5);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.65, 8), brassMat);
  rod.position.y = 0.3;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.035, 8, 20), brassMat);
  ring.rotation.x = Math.PI / 2;
  chanGroup.add(rod, ring);
  for (let b = 0; b < 4; b++) {
    const ang = (b / 4) * Math.PI * 2;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), lampGlowMat);
    bulb.position.set(Math.cos(ang) * 0.55, 0.08, Math.sin(ang) * 0.55);
    chanGroup.add(bulb);
  }
  const clockRim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.06, 16), brassMat);
  clockRim.rotation.x = Math.PI / 2;
  clockRim.position.set(-2.0, 2.05, -4.34);
  const clockFace = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.07, 16), marbleMat);
  clockFace.rotation.x = Math.PI / 2;
  clockFace.position.set(-2.0, 2.05, -4.33);
  decorBrassLamp.add(chanGroup, clockRim, clockFace);
  decorBrassLamp.visible = false;
  scene.add(decorBrassLamp);

  const decorGoldenMonument = new THREE.Group();
  decorGoldenMonument.position.set(-3.9, 0.1, 7.9);
  const pedBase = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.22, 0.88), marbleMat);
  pedBase.position.y = 0.11;
  pedBase.castShadow = true;
  const pedCol = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.95, 14), marbleMat);
  pedCol.position.y = 0.68;
  pedCol.castShadow = true;
  const pedTop = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.1, 0.72), brassMat);
  pedTop.position.y = 1.2;
  const goldCroissant = createBreadPiece('croissant');
  goldCroissant.scale.setScalar(2.1);
  goldCroissant.position.y = 1.28;
  goldCroissant.traverse((ch) => {
    if ((ch as THREE.Mesh).isMesh) {
      (ch as THREE.Mesh).material = brassMat;
    }
  });
  decorGoldenMonument.add(pedBase, pedCol, pedTop, goldCroissant);
  decorGoldenMonument.visible = false;
  scene.add(decorGoldenMonument);

  // 10b. Adornos 3D colocables en cuadrícula (todos centrados en 0,0,0)
  const ornamentBunting = new THREE.Group();
  const cordMat = new THREE.MeshStandardMaterial({ color: 0x7c4a21, roughness: 0.8 });
  const pennantPalette = [0xff6b7a, 0xffca3a, 0x2dd4bf, 0xfb923c, 0xa78bfa];
  for (const px of [-0.42, 0.42]) {
    const postBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.08, 10), darkWoodMat);
    postBase.position.set(px, 0.04, 0);
    const postPole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 1.48, 8), oakMat);
    postPole.position.set(px, 0.78, 0);
    postPole.castShadow = true;
    const postFinial = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), brassMat);
    postFinial.position.set(px, 1.54, 0);
    ornamentBunting.add(postBase, postPole, postFinial);
  }
  const buntingPoints: THREE.Vector3[] = [];
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    const x = THREE.MathUtils.lerp(-0.42, 0.42, t);
    const sag = Math.sin(t * Math.PI) * 0.22;
    buntingPoints.push(new THREE.Vector3(x, 1.46 - sag, 0));
  }
  const cordCurve = new THREE.CatmullRomCurve3(buntingPoints);
  const cordMesh = new THREE.Mesh(new THREE.TubeGeometry(cordCurve, 16, 0.014, 6, false), cordMat);
  ornamentBunting.add(cordMesh);
  for (let i = 1; i < buntingPoints.length - 1; i++) {
    const pt = buntingPoints[i];
    const pMat = new THREE.MeshStandardMaterial({
      color: pennantPalette[i % pennantPalette.length],
      roughness: 0.55,
      side: THREE.DoubleSide,
    });
    const flag = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.2, 3), pMat);
    flag.position.set(pt.x, pt.y - 0.1, pt.z);
    flag.rotation.x = Math.PI;
    flag.rotation.y = Math.PI / 6;
    ornamentBunting.add(flag);
  }
  ornamentBunting.visible = false;
  scene.add(ornamentBunting);
  tagShopItem(ornamentBunting, 'ornamentBunting', shopItemClickTargets);

  const ornamentChalkEasel = new THREE.Group();
  const easelWoodMat = new THREE.MeshStandardMaterial({ color: 0x8b4c24, roughness: 0.68 });
  const easelBoardMat = new THREE.MeshStandardMaterial({
    map: createChalkboardTexture(
      'MENÚ DEL DÍA',
      ['Pan Caliente', 'Croissant · Café', '¡Bienvenidos!'],
      maxAnisotropy,
    ),
    roughness: 0.85,
  });
  const frontFrame = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.96, 0.05), easelWoodMat);
  frontFrame.position.set(0, 0.5, 0.16);
  frontFrame.rotation.x = -0.18;
  frontFrame.castShadow = true;
  const frontSlate = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.82), easelBoardMat);
  frontSlate.position.set(0, 0.51, 0.19);
  frontSlate.rotation.x = -0.18;
  const backFrame = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.96, 0.05), easelWoodMat);
  backFrame.position.set(0, 0.5, -0.16);
  backFrame.rotation.x = 0.18;
  backFrame.castShadow = true;
  const crossTie = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.04, 0.36), easelWoodMat);
  crossTie.position.set(0, 0.22, 0);
  ornamentChalkEasel.add(frontFrame, frontSlate, backFrame, crossTie);
  ornamentChalkEasel.visible = false;
  scene.add(ornamentChalkEasel);
  tagShopItem(ornamentChalkEasel, 'ornamentChalkEasel', shopItemClickTargets);

  const ornamentDeluxePlanters = new THREE.Group();
  const urnBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.25, 0.46, 12), marbleMat);
  urnBase.position.y = 0.23;
  urnBase.castShadow = true;
  const urnBand = new THREE.Mesh(new THREE.CylinderGeometry(0.345, 0.345, 0.065, 12), brassMat);
  urnBand.position.y = 0.43;
  const urnBush = createDecorativePottedPlant(1.08, 0xff6b8b);
  urnBush.position.y = 0.26;
  ornamentDeluxePlanters.add(urnBase, urnBand, urnBush);
  ornamentDeluxePlanters.visible = false;
  scene.add(ornamentDeluxePlanters);
  tagShopItem(ornamentDeluxePlanters, 'ornamentDeluxePlanters', shopItemClickTargets);

  const ornamentWallLanterns = new THREE.Group();
  const lampFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.14, 12), ironMat);
  lampFoot.position.y = 0.07;
  lampFoot.castShadow = true;
  const lampPost = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.058, 1.32, 10), brassMat);
  lampPost.position.y = 0.78;
  lampPost.castShadow = true;
  const lampCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.08, 10), brassMat);
  lampCollar.position.y = 1.44;
  const lampGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.28, 8), lampGlowMat);
  lampGlass.position.y = 1.62;
  const lampRoof = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.16, 8), brassMat);
  lampRoof.position.y = 1.83;
  const lampFinial = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), brassMat);
  lampFinial.position.y = 1.94;
  ornamentWallLanterns.add(lampFoot, lampPost, lampCollar, lampGlass, lampRoof, lampFinial);
  ornamentWallLanterns.visible = false;
  scene.add(ornamentWallLanterns);
  tagShopItem(ornamentWallLanterns, 'ornamentWallLanterns', shopItemClickTargets);

  // 10c. Herramientas Artesanales 3D colocables en cuadrícula (centradas en 0,0,0)
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xd5dce3,
    roughness: 0.28,
    metalness: 0.78,
  });
  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x3b4450,
    roughness: 0.42,
    metalness: 0.65,
  });
  const machineAccentMat = new THREE.MeshStandardMaterial({
    color: 0xe64d3d,
    roughness: 0.35,
    metalness: 0.22,
  });
  const doughMat = new THREE.MeshStandardMaterial({ color: 0xf7e3b5, roughness: 0.78 });
  const flourMoundMat = new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.94 });
  const greenLedMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x22c55e,
    emissiveIntensity: 1.4,
    roughness: 0.25,
  });

  function createWorkbenchBase(width = 0.76, depth = 0.66, height = 0.78): THREE.Group {
    const bench = new THREE.Group();
    const top = new THREE.Mesh(new THREE.BoxGeometry(width, 0.08, depth), marbleMat);
    top.position.y = height;
    top.castShadow = true;
    top.receiveShadow = true;
    const apron = new THREE.Mesh(new THREE.BoxGeometry(width - 0.06, 0.14, depth - 0.06), oakMat);
    apron.position.y = height - 0.1;
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(width - 0.1, 0.05, depth - 0.1), oakMat);
    shelf.position.y = 0.22;
    bench.add(top, apron, shelf);
    for (const lx of [-(width / 2 - 0.07), width / 2 - 0.07]) {
      for (const lz of [-(depth / 2 - 0.07), depth / 2 - 0.07]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, height - 0.04, 0.07), darkWoodMat);
        leg.position.set(lx, (height - 0.04) / 2, lz);
        leg.castShadow = true;
        bench.add(leg);
      }
    }
    return bench;
  }

  // Herramienta 1: Báscula de Precisión sobre mesa de mármol
  const toolPrecisionScale = new THREE.Group();
  toolPrecisionScale.add(createWorkbenchBase(0.76, 0.64, 0.76));
  const scaleFoot = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, 0.2), brassMat);
  scaleFoot.position.set(0, 0.84, 0);
  const scalePost = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.032, 0.34, 10), brassMat);
  scalePost.position.set(0, 1.03, 0);
  const scaleBeam = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.028, 0.032), brassMat);
  scaleBeam.position.set(0, 1.18, 0);
  for (const sx of [-0.18, 0.18]) {
    const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.035, 12), copperMat);
    pan.position.set(sx, 1.03, 0);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.15, 6), brassMat);
    stem.position.set(sx, 1.1, 0);
    toolPrecisionScale.add(pan, stem);
  }
  const scaleDough = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), doughMat);
  scaleDough.position.set(-0.18, 1.08, 0);
  toolPrecisionScale.add(scaleFoot, scalePost, scaleBeam, scaleDough);
  toolPrecisionScale.visible = false;
  scene.add(toolPrecisionScale);
  tagShopItem(toolPrecisionScale, 'toolPrecisionScale', shopItemClickTargets);

  // Herramienta 2: Soporte de Palas Térmicas de Horno
  const toolThermalPeels = new THREE.Group();
  const peelBase = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.1, 0.42), darkWoodMat);
  peelBase.position.y = 0.05;
  peelBase.castShadow = true;
  const peelRackBack = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.08, 0.06), oakMat);
  peelRackBack.position.set(0, 0.6, -0.14);
  peelRackBack.castShadow = true;
  const peelBar = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.05, 0.06), brassMat);
  peelBar.position.set(0, 0.92, 0.06);
  toolThermalPeels.add(peelBase, peelRackBack, peelBar);
  [-0.18, 0, 0.18].forEach((px, idx) => {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.32, 8), oakMat);
    handle.position.set(px, 0.72, 0.02);
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.24, 0.02),
      idx === 1 ? copperMat : steelMat,
    );
    blade.position.set(px, 1.36, 0.02);
    blade.castShadow = true;
    toolThermalPeels.add(handle, blade);
  });
  toolThermalPeels.visible = false;
  scene.add(toolThermalPeels);
  tagShopItem(toolThermalPeels, 'toolThermalPeels', shopItemClickTargets);

  // Herramienta 3: Tamizador de Harina Fina
  const toolFlourSieve = new THREE.Group();
  toolFlourSieve.add(createWorkbenchBase(0.76, 0.66, 0.74));
  const hopper = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.14, 0.34, 14), steelMat);
  hopper.position.set(0, 0.98, 0);
  hopper.castShadow = true;
  const flourTop = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 12), flourMoundMat);
  flourTop.position.set(0, 1.14, 0);
  const crankArm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.03), brassMat);
  crankArm.position.set(0.28, 0.98, 0);
  const crankKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.1, 8), darkWoodMat);
  crankKnob.position.set(0.35, 1.03, 0);
  const flourTray = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.38), creamMoldingMat);
  flourTray.position.set(0, 0.8, 0);
  toolFlourSieve.add(hopper, flourTop, crankArm, crankKnob, flourTray);
  toolFlourSieve.visible = false;
  scene.add(toolFlourSieve);
  tagShopItem(toolFlourSieve, 'toolFlourSieve', shopItemClickTargets);

  // Herramienta 4: Estante de Moldes Artesanales de Cobre
  const toolArtisanMolds = new THREE.Group();
  toolArtisanMolds.add(createWorkbenchBase(0.78, 0.64, 0.74));
  const moldUpperRack = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.045, 0.36), oakMat);
  moldUpperRack.position.set(0, 1.18, -0.06);
  for (const sx of [-0.32, 0.32]) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.46, 8), brassMat);
    rod.position.set(sx, 0.97, -0.06);
    toolArtisanMolds.add(rod);
  }
  for (let m = -1; m <= 1; m++) {
    const tartMold = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.075, 0.08, 12), copperMat);
    tartMold.position.set(m * 0.22, 0.82, 0.08);
    tartMold.castShadow = true;
    const briocheMold = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.06, 0.1, 10), brassMat);
    briocheMold.position.set(m * 0.21, 1.25, -0.06);
    toolArtisanMolds.add(tartMold, briocheMold);
  }
  toolArtisanMolds.add(moldUpperRack);
  toolArtisanMolds.visible = false;
  scene.add(toolArtisanMolds);
  tagShopItem(toolArtisanMolds, 'toolArtisanMolds', shopItemClickTargets);

  // 10d. Maquinaria Industrial 3D desbloqueable en la Tienda (centrada en 0,0,0)
  // Máquina 1: Amasadora Espiral Industrial
  const machineDoughMixer = new THREE.Group();
  const mixerBase = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.2, 0.92), darkSteelMat);
  mixerBase.position.y = 0.1;
  mixerBase.castShadow = true;
  const mixerPillar = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.15, 0.38), steelMat);
  mixerPillar.position.set(0, 0.68, -0.26);
  mixerPillar.castShadow = true;
  const mixerHead = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.32, 0.76), machineAccentMat);
  mixerHead.position.set(0, 1.24, -0.02);
  mixerHead.castShadow = true;
  const mixerBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.3, 0.48, 16), steelMat);
  mixerBowl.position.set(0, 0.44, 0.14);
  mixerBowl.castShadow = true;
  const doughBall = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), doughMat);
  doughBall.scale.set(1.1, 0.75, 1.0);
  doughBall.position.set(0, 0.56, 0.14);
  const machineDoughHook = new THREE.Group();
  machineDoughHook.position.set(0, 1.04, 0.14);
  const hookShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.42, 8), darkSteelMat);
  hookShaft.position.y = -0.2;
  const hookSpiral = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.024, 6, 12, Math.PI * 1.4), darkSteelMat);
  hookSpiral.position.set(0.04, -0.36, 0);
  machineDoughHook.add(hookShaft, hookSpiral);
  const mixerLed = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), greenLedMat);
  mixerLed.position.set(0.18, 1.26, 0.37);
  machineDoughMixer.add(
    mixerBase,
    mixerPillar,
    mixerHead,
    mixerBowl,
    doughBall,
    machineDoughHook,
    mixerLed,
  );
  machineDoughMixer.visible = false;
  scene.add(machineDoughMixer);
  tagShopItem(machineDoughMixer, 'machineDoughMixer', shopItemClickTargets);

  // Máquina 2: Horno Industrial de Convección
  const machineConvectionOven = new THREE.Group();
  const convStand = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.54, 0.88), darkSteelMat);
  convStand.position.y = 0.27;
  convStand.castShadow = true;
  const convBody = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.18, 0.92), steelMat);
  convBody.position.y = 1.13;
  convBody.castShadow = true;
  const convWindowMat = new THREE.MeshStandardMaterial({
    color: 0xffb347,
    emissive: 0xf97316,
    emissiveIntensity: 0.95,
    roughness: 0.18,
    metalness: 0.2,
  });
  const convWinTop = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.34, 0.05), convWindowMat);
  convWinTop.position.set(-0.08, 1.38, 0.46);
  const convWinBot = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.34, 0.05), convWindowMat);
  convWinBot.position.set(-0.08, 0.9, 0.46);
  const convPanel = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.96, 0.06), darkSteelMat);
  convPanel.position.set(0.35, 1.14, 0.46);
  const convLed = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.055, 0.02), greenLedMat);
  convLed.position.set(0.35, 1.48, 0.5);
  const convHood = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.2, 0.96), darkSteelMat);
  convHood.position.y = 1.82;
  const convVent = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.55, 10), steelMat);
  convVent.position.set(0, 2.2, -0.14);
  machineConvectionOven.add(
    convStand,
    convBody,
    convWinTop,
    convWinBot,
    convPanel,
    convLed,
    convHood,
    convVent,
  );
  machineConvectionOven.visible = false;
  scene.add(machineConvectionOven);
  tagShopItem(machineConvectionOven, 'machineConvectionOven', shopItemClickTargets);

  // Máquina 3: Laminadora Industrial de Masa
  const machineDoughSheeter = new THREE.Group();
  const sheetTable = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.08, 0.68), steelMat);
  sheetTable.position.y = 0.84;
  sheetTable.castShadow = true;
  const beltMat = new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.75 });
  const sheetBelt = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.025, 0.52), beltMat);
  sheetBelt.position.y = 0.895;
  const sheetDough = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.022, 0.32), doughMat);
  sheetDough.position.set(0, 0.92, 0);
  [
    [-0.42, -0.26],
    [0.42, -0.26],
    [-0.42, 0.26],
    [0.42, 0.26],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.84, 8), darkSteelMat);
    leg.position.set(lx, 0.42, lz);
    machineDoughSheeter.add(leg);
  });
  const archL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.4, 0.08), machineAccentMat);
  archL.position.set(0, 1.07, 0.3);
  const archR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.4, 0.08), machineAccentMat);
  archR.position.set(0, 1.07, -0.3);
  const archTop = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.09, 0.68), steelMat);
  archTop.position.set(0, 1.28, 0);
  const machineSheeterRoller = new THREE.Mesh(
    new THREE.CylinderGeometry(0.062, 0.062, 0.56, 12),
    steelMat,
  );
  machineSheeterRoller.rotation.x = Math.PI / 2;
  machineSheeterRoller.position.set(0, 1.02, 0);
  machineDoughSheeter.add(
    sheetTable,
    sheetBelt,
    sheetDough,
    archL,
    archR,
    archTop,
    machineSheeterRoller,
  );
  machineDoughSheeter.visible = false;
  scene.add(machineDoughSheeter);
  tagShopItem(machineDoughSheeter, 'machineDoughSheeter', shopItemClickTargets);

  // Máquina 4: Estante de Enfriamiento Rápido
  const machineCoolingRack = new THREE.Group();
  [
    [-0.36, -0.24],
    [0.36, -0.24],
    [-0.36, 0.24],
    [0.36, 0.24],
  ].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.68, 8), steelMat);
    post.position.set(px, 0.84, pz);
    post.castShadow = true;
    machineCoolingRack.add(post);
  });
  const rackLevels = [0.34, 0.7, 1.06, 1.42];
  rackLevels.forEach((ry, idx) => {
    const tray = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.035, 0.5), darkSteelMat);
    tray.position.y = ry;
    tray.castShadow = true;
    machineCoolingRack.add(tray);
    const kind: CoreProductId =
      idx === 0 ? 'baguette' : idx === 1 ? 'croissant' : idx === 2 ? 'hogaza' : 'brioche';
    for (let k = -1; k <= 1; k += 2) {
      const loaf = createBreadPiece(kind);
      loaf.scale.setScalar(0.82);
      loaf.position.set(k * 0.17, ry + 0.02, 0);
      machineCoolingRack.add(loaf);
    }
  });
  machineCoolingRack.visible = false;
  scene.add(machineCoolingRack);
  tagShopItem(machineCoolingRack, 'machineCoolingRack', shopItemClickTargets);

  const shopItemGroups: Record<ShopItemId, THREE.Group> = {
    toolPrecisionScale,
    toolThermalPeels,
    toolFlourSieve,
    toolArtisanMolds,
    ornamentBunting,
    ornamentChalkEasel,
    ornamentDeluxePlanters,
    ornamentWallLanterns,
    machineDoughMixer,
    machineCoolingRack,
    machineConvectionOven,
    machineDoughSheeter,
  };

  // Controlador de expansión progresiva del local 3D (sin colisiones con edificios vecinos)
  const updateExpansion = (extraHalfW: number, extraBackZ: number) => {
    const safeW = Math.max(0, extraHalfW);
    const safeD = Math.max(0, extraBackZ);
    const totalW = 11.0 + safeW * 2;
    const totalD = 9.0 + safeD;
    const scaleW = totalW / 11.0;
    const scaleD = totalD / 9.0;
    const centerZ = -safeD / 2;

    interiorFloor.scale.set(scaleW, 1, scaleD);
    interiorFloor.position.set(0, 0.04, centerZ);
    tileTex.repeat.set(baseTileRepeatX * scaleW, baseTileRepeatY * scaleD);

    // Pared trasera retrocede y se ensancha limpiamente
    backWallGroup.position.z = -4.5 - safeD;
    backStretchGroup.scale.x = scaleW;
    backLeftPilaster.position.x = -5.42 - safeW;
    backRightPilaster.position.x = 5.42 + safeW;

    // Paredes laterales se separan y alargan hacia atrás
    leftWallGroup.position.set(-5.5 - safeW, 0, centerZ);
    leftStretchGroup.scale.z = scaleD;
    rightWallGroup.position.set(5.5 + safeW, 0, centerZ);
    rightStretchGroup.scale.z = scaleD;

    // Alas frontales se ensanchan desde los pilares de la puerta hacia las esquinas
    const wingW = 4.4 + safeW;
    const wingScaleX = wingW / 4.4;
    const wingCenter = 1.1 + wingW / 2;
    frontLeftWing.scale.x = wingScaleX;
    frontLeftWing.position.x = -wingCenter;
    frontRightWing.scale.x = wingScaleX;
    frontRightWing.position.x = wingCenter;

    // Plantas interiores en esquinas siguen las esquinas reales
    indoorPlantA.position.set(4.85 + safeW, 0.07, -3.75 - safeD);
    indoorPlantB.position.set(-4.85 - safeW, 0.07, 3.8);
    indoorPlantC.position.set(4.85 + safeW, 0.07, 3.85);

    // Edificios vecinos, banqueta y mobiliario urbano se desplazan hacia afuera sin traslaparse
    leftNeighborShop.position.x = -8.6 - safeW;
    rightNeighborShop.position.x = 8.6 + safeW;
    backBuildingsGroup.position.z = -safeD * 1.15;

    const sidewalkScale = (48 + safeW * 2.4) / 48;
    sidewalk.scale.x = sidewalkScale;
    curb.scale.x = sidewalkScale;

    for (let i = 0; i < shiftLeftProps.length; i++) {
      const p = shiftLeftProps[i];
      p.obj.position.x = p.baseX - safeW;
      if (p.shiftBack) p.obj.position.z = p.baseZ - safeD;
    }
    for (let i = 0; i < shiftRightProps.length; i++) {
      const p = shiftRightProps[i];
      p.obj.position.x = p.baseX + safeW;
      if (p.shiftBack) p.obj.position.z = p.baseZ - safeD;
    }
  };

  // 11. Título 3D reservado (oculto para evitar duplicidad con la placa tipográfica)
  const title3DGroup = new THREE.Group();
  title3DGroup.position.set(0, 4.75, 0.6);
  const titleFaceTex = create3DTitleTexture(maxAnisotropy);
  const titleSignBack = new THREE.Mesh(new THREE.BoxGeometry(8.5, 2.25, 0.34), darkWoodMat);
  const titleFrontPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(8.15, 2.0),
    new THREE.MeshStandardMaterial({ map: titleFaceTex, roughness: 0.35, metalness: 0.22 }),
  );
  titleFrontPlane.position.z = 0.18;
  title3DGroup.add(titleSignBack, titleFrontPlane);
  title3DGroup.visible = false;
  scene.add(title3DGroup);

  return {
    ovenEmbers,
    ovenUpperDecks,
    displayBreadMeshes,
    flourSackMeshes,
    openSignMesh,
    openSignMat,
    extraTables,
    bakerGroup,
    bakerLeftLeg,
    bakerRightLeg,
    panBotGroup,
    panBotAntennaTip,
    title3DGroup,
    decorFloralArch,
    decorBrassLamp,
    decorGoldenMonument,
    ornamentBunting,
    ornamentChalkEasel,
    ornamentDeluxePlanters,
    ornamentWallLanterns,
    machineDoughMixer,
    machineDoughHook,
    machineCoolingRack,
    machineConvectionOven,
    machineDoughSheeter,
    machineSheeterRoller,
    shopItemGroups,
    shopItemClickTargets,
    updateExpansion,
    clickTargets,
    contactShadowTex,
    plasterMat,
    brickMat,
    pastelRoofMat,
    pastelSlateRoofMat,
    neighborWallMats,
    treeCrownMat,
    marqueeBulbMat,
  };
}

export interface CustomerRig {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  headGroup: THREE.Group;
  torso: THREE.Mesh;
  carriedBread: THREE.Group;
  bakeryBag: THREE.Group;
  moodBadge: THREE.Mesh;
  moodMat: THREE.MeshBasicMaterial;
  payBadge: THREE.Group;
  vipStar: THREE.Mesh | null;
  animSeed: number;
  walkAmp: number;
}

const SKIN_TONES = [0xf6cfb0, 0xebc09a, 0xd9a177, 0xb87b52, 0xf9dac0];
const PANTS_COLORS = [0x2f4363, 0x3b3533, 0x5c4632, 0x2f5a4f, 0x52344d, 0x4b5563];
const SCARF_COLORS = [0xffcf40, 0x38d9c8, 0xff6b7a, 0xfff5e0, 0xa78bfa, 0xf97316];
const SHOE_COLORS = [0x4a2c18, 0x242120, 0x7a3420, 0x2c4257];
const HAT_COLORS = [0xee5a4f, 0x18a89a, 0xf4b942, 0x7c4dff, 0x2b6cb0];

/**
 * Crea un cliente/transeúnte 3D estilizado y articulado con cabeza expresiva,
 * rasgos faciales, peinados/sombreros variados, vestimenta en capas vibrantes
 * y bolsa artesanal de pan al salir.
 */
export function createCustomerRig(
  coatColor: number,
  hairColor: number,
  tier: CustomerTier,
  contactShadowTex: THREE.CanvasTexture,
): CustomerRig {
  const group = new THREE.Group();
  const seed = ((coatColor ^ (hairColor * 3)) >>> 0) % 997;

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.72, 0.72),
    new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;

  const skinColor = SKIN_TONES[seed % SKIN_TONES.length];
  const pantsColor = PANTS_COLORS[(seed >> 2) % PANTS_COLORS.length];
  const scarfColor = SCARF_COLORS[(seed >> 3) % SCARF_COLORS.length];
  const shoeColor = SHOE_COLORS[(seed >> 4) % SHOE_COLORS.length];

  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.82 });
  const coatMat = new THREE.MeshStandardMaterial({ color: coatColor, roughness: 0.62 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.72 });
  const scarfMat = new THREE.MeshStandardMaterial({ color: scarfColor, roughness: 0.68 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: shoeColor, roughness: 0.55 });
  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.58 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.78 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1e1612, roughness: 0.18 });
  const eyeShineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const blushMat = new THREE.MeshStandardMaterial({ color: 0xf48c8c, roughness: 0.7 });
  const mouthMat = new THREE.MeshStandardMaterial({ color: 0x9b3b34, roughness: 0.5 });

  // Piernas articuladas desde la cadera (y = 0.44) con calzado contrastante
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.095, 0.44, 0);
  const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.24, 4, 8), pantsMat);
  legL.position.y = -0.17;
  legL.castShadow = true;
  const shoeL = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.075, 0.17), shoeMat);
  shoeL.position.set(0, -0.37, 0.03);
  leftLeg.add(legL, shoeL);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.095, 0.44, 0);
  const legR = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.24, 4, 8), pantsMat);
  legR.position.y = -0.17;
  legR.castShadow = true;
  const shoeR = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.075, 0.17), shoeMat);
  shoeR.position.set(0, -0.37, 0.03);
  rightLeg.add(legR, shoeR);

  // Pivote superior del cuerpo (respira y rebota suavemente al caminar)
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.44;

  // Torso en capas: abrigo vibrante + solapa interior + bufanda/cuello alegre + cinturón
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.215, 0.5, 14), coatMat);
  torso.position.y = 0.26;
  torso.castShadow = true;

  const shirtFront = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.26, 0.06), shirtMat);
  shirtFront.position.set(0, 0.34, 0.155);

  const collarScarf = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.04, 8, 16), scarfMat);
  collarScarf.rotation.x = Math.PI / 2;
  collarScarf.position.y = 0.49;

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.208, 0.055, 14), shoeMat);
  belt.position.y = 0.12;

  bodyPivot.add(torso, shirtFront, collarScarf, belt);

  // Brazos articulados desde los hombros con mangas y manos
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.225, 0.44, 0);
  const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.22, 4, 8), coatMat);
  armL.position.y = -0.15;
  armL.castShadow = true;
  const handL = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), skinMat);
  handL.position.y = -0.3;
  leftArm.add(armL, handL);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.225, 0.44, 0);
  const armR = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.22, 4, 8), coatMat);
  armR.position.y = -0.15;
  armR.castShadow = true;
  const handR = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), skinMat);
  handR.position.y = -0.3;

  // Bolsa artesanal de pan en la mano derecha al salir contento
  const bakeryBag = createBakeryPaperBag();
  bakeryBag.position.set(0.02, -0.36, 0.08);
  bakeryBag.visible = false;
  rightArm.add(armR, handR, bakeryBag);

  bodyPivot.add(leftArm, rightArm);

  // Cabeza articulada con rostro expresivo (ojos con brillo, cejas, mejillas y sonrisa)
  const headGroup = new THREE.Group();
  headGroup.position.y = 0.56;

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.165, 16, 14), skinMat);
  head.position.y = 0.14;
  head.castShadow = true;
  headGroup.add(head);

  // Ojos, brillos, cejas y mejillas sonrosadas
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), eyeMat);
    eye.position.set(side * 0.056, 0.155, 0.145);

    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 6), eyeShineMat);
    shine.position.set(side * 0.05 + 0.008, 0.165, 0.165);

    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.012, 0.016), hairMat);
    brow.position.set(side * 0.056, 0.195, 0.145);
    brow.rotation.z = side * -0.08;

    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), blushMat);
    cheek.scale.set(1.2, 0.72, 0.45);
    cheek.position.set(side * 0.088, 0.118, 0.132);

    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), skinMat);
    ear.position.set(side * 0.158, 0.135, 0);

    headGroup.add(eye, shine, brow, cheek, ear);
  }

  // Pequeña nariz y sonrisa amigable
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), skinMat);
  nose.position.set(0, 0.13, 0.165);
  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.032, 0.008, 6, 12, Math.PI),
    mouthMat,
  );
  smile.rotation.z = Math.PI;
  smile.position.set(0, 0.098, 0.152);
  headGroup.add(nose, smile);

  // Peinados variados + sombreros alegres (6 estilos distintos para regulares, especiales para VIP)
  const hairStyle = seed % 6;
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.174, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairMat,
  );
  hairCap.position.y = 0.158;
  headGroup.add(hairCap);

  if (hairStyle === 0 || hairStyle === 4) {
    // Flequillo y melena bob lateral
    const bangs = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.055, 0.07), hairMat);
    bangs.position.set(0, 0.245, 0.125);
    const backBob = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.18, 0.16), hairMat);
    backBob.position.set(0, 0.11, -0.075);
    headGroup.add(bangs, backBob);
  } else if (hairStyle === 1) {
    // Moño alto recogido
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.082, 10, 8), hairMat);
    bun.position.set(0, 0.34, -0.05);
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.015, 6, 12), scarfMat);
    tie.rotation.x = Math.PI / 2;
    tie.position.set(0, 0.305, -0.045);
    headGroup.add(bun, tie);
  } else if (hairStyle === 2) {
    // Rizos voluminosos alegres
    for (let k = -1; k <= 1; k++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), hairMat);
      puff.position.set(k * 0.095, 0.285, -0.02);
      headGroup.add(puff);
    }
  } else if (hairStyle === 3) {
    // Copete moderno con raya lateral
    const quiff = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), hairMat);
    quiff.scale.set(1.25, 0.7, 1.1);
    quiff.position.set(0.03, 0.295, 0.075);
    headGroup.add(quiff);
  }

  let vipStar: THREE.Mesh | null = null;
  if (tier === 'critic' || tier === 'frequent') {
    const hatColor = tier === 'critic' ? 0x6b1735 : 0xf4b62a;
    const hatMat = new THREE.MeshStandardMaterial({
      color: hatColor,
      roughness: 0.38,
      metalness: tier === 'frequent' ? 0.5 : 0.15,
    });
    const ribbonMat = new THREE.MeshStandardMaterial({
      color: tier === 'critic' ? 0xffd15c : 0x0f766e,
      roughness: 0.35,
    });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.035, 16), hatMat);
    brim.position.y = 0.295;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.158, 0.145, 16), hatMat);
    crown.position.y = 0.375;
    const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.162, 0.038, 16), ribbonMat);
    hatBand.position.y = 0.325;
    headGroup.add(brim, crown, hatBand);

    if (tier === 'critic') {
      // Pluma dorada de crítico gastronómico
      const feather = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.16, 6), ribbonMat);
      feather.position.set(0.14, 0.44, 0.02);
      feather.rotation.z = -0.35;
      headGroup.add(feather);
    }

    const starMat = new THREE.MeshStandardMaterial({
      color: 0xffd15c,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.7,
      roughness: 0.2,
      metalness: 0.85,
    });
    vipStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.105, 0), starMat);
    vipStar.position.y = 1.72;
    group.add(vipStar);
  } else if (hairStyle === 4 || hairStyle === 5) {
    // Boina francesa o gorra casual colorida para variar transeúntes y clientes
    const casualHatMat = new THREE.MeshStandardMaterial({
      color: HAT_COLORS[seed % HAT_COLORS.length],
      roughness: 0.6,
    });
    if (hairStyle === 4) {
      const beret = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.15, 0.075, 14), casualHatMat);
      beret.position.set(0.02, 0.31, -0.01);
      beret.rotation.z = -0.18;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.04, 6), casualHatMat);
      stem.position.set(0.04, 0.355, -0.01);
      headGroup.add(beret, stem);
    } else {
      const capDome = new THREE.Mesh(
        new THREE.SphereGeometry(0.172, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
        casualHatMat,
      );
      capDome.position.y = 0.22;
      const capVisor = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.025, 0.13), casualHatMat);
      capVisor.position.set(0, 0.24, 0.16);
      headGroup.add(capDome, capVisor);
    }
  }

  bodyPivot.add(headGroup);

  // Pan en manos mientras espera en fila/caja (antes de embolsar)
  const carriedBread = createBreadPiece('baguette');
  carriedBread.scale.setScalar(0.84);
  carriedBread.position.set(0, 0.24, 0.26);
  carriedBread.visible = false;
  bodyPivot.add(carriedBread);

  const moodMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
  const moodBadge = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), moodMat);
  moodBadge.position.y = tier === 'regular' ? 1.56 : 1.94;
  moodBadge.visible = false;

  const payBadge = new THREE.Group();
  payBadge.position.y = tier === 'regular' ? 1.6 : 1.98;
  const coinMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.032, 16),
    new THREE.MeshStandardMaterial({
      color: 0xfcd34d,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.65,
      metalness: 0.8,
      roughness: 0.2,
    }),
  );
  coinMesh.rotation.x = Math.PI / 2;
  const ringMesh = new THREE.Mesh(
    new THREE.TorusGeometry(0.155, 0.018, 8, 22),
    new THREE.MeshBasicMaterial({ color: 0x34d399 }),
  );
  payBadge.add(coinMesh, ringMesh);
  payBadge.visible = false;

  group.add(shadow, leftLeg, rightLeg, bodyPivot, moodBadge, payBadge);

  return {
    group,
    bodyPivot,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    headGroup,
    torso,
    carriedBread,
    bakeryBag,
    moodBadge,
    moodMat,
    payBadge,
    vipStar,
    animSeed: (seed % 100) * 0.0628,
    walkAmp: 0,
  };
}
