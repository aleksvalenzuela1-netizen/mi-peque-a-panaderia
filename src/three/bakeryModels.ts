/**
 * @file bakeryModels.ts
 * @description Constructores de modelos 3D compuestos (3-12 partes por sujeto)
 * con pivotes en el centro inferior (y = 0), arquitectura artesanal detallada
 * (molduras, zoclos, vitrinas iluminadas, letreros luminosos, plantas),
 * materiales PBR calibrados y personajes NPC articulados con rasgos faciales,
 * sombreros/peinados variados y bolsas de pan.
 */

import * as THREE from 'three';
import {
  AWNING_STYLES_CATALOG,
  AwningStyleConfig,
  BAKERY_LAYOUT,
  BakeryFloorZoneId,
  CoreProductId,
  CustomerTier,
  FLOOR_ZONES_CATALOG,
  getBaseMovableId,
  MovableObjectId,
  PromoterSkinId,
  ShopItemId,
  StationId,
} from '../types/bakery';
import {
  CityLandmarkStyle,
  CityVegetationStyle,
} from '../data/worldCities';
import {
  ChefOutfitConfig,
  FacadePlanterStyleConfig,
  FacadeSignStyleConfig,
  getFacadeSignStyleConfig,
} from '../services/chefStyleService';
import {
  create3DTitleTexture,
  createAwningTexture,
  createBakeryCeramicWallNormalTexture,
  createBakeryCeramicWallTexture,
  createBakeryTileTexture,
  createBrickNormalTexture,
  createBrickTexture,
  createChalkboardTexture,
  createClayRoofTileNormalTexture,
  createClayRoofTileTexture,
  createCobbleNormalTexture,
  createCobbleTexture,
  createContactShadowTexture,
  createGlowingSignTexture,
  createNeighborSignTexture,
  createOakWoodTexture,
  createRusticBlockNormalTexture,
  createRusticBlockTexture,
  createSidewalkFlagstoneTexture,
  createSidewalkNormalTexture,
  createStreetTexture,
  createStuccoNormalTexture,
  createStuccoPlasterTexture,
  createRadialLightPoolTexture,
  createHeadlightBeamTexture,
  createWindowWoodFrameTexture,
  createWindowPaneTexture,
  createWarmInteriorWindowTexture,
  createWoodNormalTexture,
  paintAwningCanvas,
  paintChalkboardCanvas,
  paintGlowingSignCanvas,
} from './proceduralTextures';
import { createExtraShopItemModels } from './shopItemModels';
import {
  addStylizedHair,
  buildStylizedArms,
  buildStylizedBowTie,
  buildStylizedHead,
  buildStylizedLegs,
  CHAR_APRON_FULL_GEO,
  CHAR_APRON_WAIST_GEO,
  CHAR_BEANIE_GEO,
  CHAR_BELT_GEO,
  CHAR_BERET_GEO,
  CHAR_BLUSH_MAT,
  CHAR_BRASS_MAT,
  CHAR_BUTTON_GEO,
  CHAR_CAP_CROWN_GEO,
  CHAR_CAP_VISOR_GEO,
  CHAR_CHEEK_GEO,
  CHAR_COLLAR_V_GEO,
  CHAR_CREAM_SHIRT_MAT,
  CHAR_EPAULETTE_GEO,
  CHAR_EYE_GEO,
  CHAR_EYE_MAT,
  CHAR_EYE_SHINE_GEO,
  CHAR_EYE_SHINE_MAT,
  CHAR_FEATHER_GEO,
  CHAR_HAIR_BACK_GEO,
  CHAR_HAIR_DOME_GEO,
  CHAR_HAIR_PUFF_GEO,
  CHAR_HAIR_SIDE_LOCK_GEO,
  CHAR_HAT_RIBBON_GEO,
  CHAR_HEAD_GEO,
  CHAR_LEATHER_BELT_MAT,
  CHAR_SCARF_RING_GEO,
  CHAR_SCARF_TAIL_GEO,
  CHAR_SHOE_DARK_MAT,
  CHAR_SHOULDER_GEO,
  CHAR_SMILE_GEO,
  CHAR_SMILE_MAT,
  CHAR_SOLE_CREAM_MAT,
  CHAR_TOQUE_GEO,
  CHAR_TORSO_COAT_GEO,
  CHAR_TORSO_DRESS_GEO,
  CHAR_TORSO_SLIM_GEO,
  CHAR_TORSO_TUNIC_GEO,
  CHAR_VIP_HAT_GEO,
  STYLIZED_SHARED_GEOS,
  STYLIZED_SHARED_MATS,
} from './stylizedCharacterKit';

export interface FloorZoneSceneNode {
  id: BakeryFloorZoneId;
  plotGroup: THREE.Group;
  structureGroup: THREE.Group;
  badgeSprite: THREE.Sprite;
  badgeCanvas: HTMLCanvasElement;
  badgeTex: THREE.CanvasTexture;
  borderMat: THREE.MeshBasicMaterial;
  lastBadgeKey: string;
}

export interface BakerySceneRefs {
  ovenEmbers: THREE.MeshStandardMaterial[];
  ovenUpperDecks: THREE.Group[];
  ovenGroups: THREE.Group[];
  ovenTrayStacks: THREE.Object3D[][];
  displayGroups: THREE.Group[];
  counterGroup: THREE.Group;
  displayBreadMeshes: Record<CoreProductId, THREE.Object3D[]>;
  secondaryDisplayBreadMeshes: Partial<Record<CoreProductId, THREE.Object3D[]>>;
  coldPastryMeshes: THREE.Object3D[];
  coffeeBarDrinkMeshes: THREE.Object3D[];
  counterPastryMeshes: THREE.Object3D[];
  flourSackMeshes: THREE.Object3D[];
  openSignMesh: THREE.Mesh;
  openSignMat: THREE.MeshStandardMaterial;
  extraTables: THREE.Group[];
  bakerGroup: THREE.Group;
  bakerHeadGroup: THREE.Group;
  bakerLeftArm: THREE.Object3D;
  bakerRightArm: THREE.Object3D;
  bakerTrayGroup: THREE.Group;
  bakerTrayStackMeshes: THREE.Object3D[];
  bakerLeftLeg: THREE.Object3D;
  bakerRightLeg: THREE.Object3D;
  bakerApronMat: THREE.MeshStandardMaterial;
  bakerHatMat: THREE.MeshStandardMaterial;
  bakerScarfMat: THREE.MeshStandardMaterial;
  bakerVipAuraGroup: THREE.Group;
  panBotGroup: THREE.Group;
  panBotHeadGroup: THREE.Group;
  panBotLeftArm: THREE.Object3D;
  panBotRightArm: THREE.Object3D;
  panBotBodyMat: THREE.MeshStandardMaterial;
  panBotHeadMat: THREE.MeshStandardMaterial;
  panBotAntennaTip: THREE.MeshStandardMaterial;
  serverGroup: THREE.Group;
  serverLeftLeg: THREE.Object3D;
  serverRightLeg: THREE.Object3D;
  serverLeftArm: THREE.Object3D;
  serverRightArm: THREE.Object3D;
  serverTrayGroup: THREE.Group;
  cleanerGroup: THREE.Group;
  cleanerLeftLeg: THREE.Object3D;
  cleanerRightLeg: THREE.Object3D;
  cleanerLeftArm: THREE.Object3D;
  cleanerRightArm: THREE.Object3D;
  cleanerBroomGroup: THREE.Group;
  baristaGroup: THREE.Group;
  baristaLeftLeg: THREE.Object3D;
  baristaRightLeg: THREE.Object3D;
  baristaLeftArm: THREE.Object3D;
  baristaRightArm: THREE.Object3D;
  promoterGroup: THREE.Group;
  promoterLeftArm: THREE.Object3D;
  promoterRightArm: THREE.Object3D;
  promoterVariantGroups: Record<PromoterSkinId, THREE.Group>;
  nightGuardGroup: THREE.Group;
  nightGuardLeftLeg: THREE.Object3D;
  nightGuardRightLeg: THREE.Object3D;
  nightGuardLeftArm: THREE.Object3D;
  nightGuardRightArm: THREE.Object3D;
  nightGuardFlashlightMat: THREE.MeshStandardMaterial;
  thiefGroup: THREE.Group;
  thiefBodyPivot: THREE.Group;
  thiefLeftLeg: THREE.Object3D;
  thiefRightLeg: THREE.Object3D;
  thiefLeftArm: THREE.Object3D;
  thiefRightArm: THREE.Object3D;
  thiefAlertBeacon: THREE.Group;
  title3DGroup: THREE.Group;
  decorFloralArch: THREE.Group;
  decorBrassLamp: THREE.Group;
  decorGoldenMonument: THREE.Group;
  ornamentBunting: THREE.Group;
  ornamentChalkEasel: THREE.Group;
  easelBoardMat: THREE.MeshStandardMaterial;
  exteriorSpecialBoard: THREE.Group;
  exteriorSpecialBoardMat: THREE.MeshStandardMaterial;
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
  movableGroups: Record<MovableObjectId, THREE.Group>;
  movableClickTargets: THREE.Object3D[];
  updateExpansion: (extraHalfW: number, extraBackZ: number) => void;
  setOutdoorZones: (patioLeft: boolean, patioRight: boolean, parking: boolean) => void;
  setFloorStyleMap: (tex: THREE.CanvasTexture) => void;
  setAwningStyle: (style: AwningStyleConfig, bakeryName: string, lang?: 'es' | 'en') => void;
  setChefOutfit: (outfit: ChefOutfitConfig) => void;
  setFacadeSignStyle: (
    signStyle: FacadeSignStyleConfig,
    bakeryName: string,
    lang?: 'es' | 'en',
  ) => void;
  setFacadePlanterStyle: (style: FacadePlanterStyleConfig) => void;
  setFrontWallCutaway: (cutaway: boolean) => void;
  setPerimeterWallFinish: (wallItemId: ShopItemId | null) => void;
  floorGrimeSpots: THREE.Object3D[];
  updateBakerySignName: (bakeryName: string, lang?: 'es' | 'en') => void;
  floorZones: Record<BakeryFloorZoneId, FloorZoneSceneNode>;
  floorZoneClickTargets: THREE.Object3D[];
  updateFloorZoneBadge: (
    zoneId: BakeryFloorZoneId,
    label: string,
    costText: string,
    affordable: boolean,
  ) => void;
  clickTargets: THREE.Object3D[];
  contactShadowTex: THREE.CanvasTexture;
  plasterMat: THREE.MeshStandardMaterial;
  wainscotMat: THREE.MeshStandardMaterial;
  floorMat: THREE.MeshStandardMaterial;
  brickMat: THREE.MeshStandardMaterial;
  pastelRoofMat: THREE.MeshStandardMaterial;
  pastelSlateRoofMat: THREE.MeshStandardMaterial;
  neighborWallMats: THREE.MeshStandardMaterial[];
  treeCrownMat: THREE.MeshStandardMaterial;
  cityShutterMat: THREE.MeshStandardMaterial;
  cityTrimMat: THREE.MeshStandardMaterial;
  marqueeBulbMat: THREE.MeshStandardMaterial;
  lampGlowMat: THREE.MeshStandardMaterial;
  lampPoolMat: THREE.MeshBasicMaterial;
  warmWindowMat: THREE.MeshStandardMaterial;
  bakeryWarmGlowMat: THREE.MeshStandardMaterial;
  warmLedMat: THREE.MeshStandardMaterial;
  vehicleHeadlightMat: THREE.MeshStandardMaterial;
  treeAccentMat: THREE.MeshStandardMaterial;
  trunkMat: THREE.MeshStandardMaterial;
  groundMat: THREE.MeshStandardMaterial;
  sidewalkMat: THREE.MeshStandardMaterial;
  curbMat: THREE.MeshStandardMaterial;
  streetMat: THREE.MeshStandardMaterial;
  crosswalkStripeMat: THREE.MeshBasicMaterial;
  regionalLanternMat: THREE.MeshStandardMaterial;
  setCityEnvironmentStyle: (
    vegStyle: CityVegetationStyle,
    landmarkStyle: CityLandmarkStyle,
  ) => void;
  vehicleHeadlightBeamMat: THREE.MeshBasicMaterial;
  vehicleTaillightMat: THREE.MeshStandardMaterial;
  setCityTrafficStyle: (vehicleColors: [number, number, number], streetPace: number) => void;
  updateTraffic: (dt: number, speedScale: number) => void;
  updateAmbientLife: (dt: number, speedScale: number, isNight: boolean, isRain: boolean) => void;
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

function tagMovable(obj: THREE.Object3D, movableId: MovableObjectId, targets: THREE.Object3D[]) {
  obj.userData.movableId = movableId;
  obj.traverse((child) => {
    child.userData.movableId = movableId;
  });
  targets.push(obj);
}

function markSharedMat<T extends THREE.Material>(mat: T): T {
  mat.userData = { ...(mat.userData ?? {}), sharedResource: true };
  return mat;
}

function markSharedGeo<T extends THREE.BufferGeometry>(geo: T): T {
  geo.userData = { ...(geo.userData ?? {}), sharedResource: true };
  return geo;
}

// Pool compartido de materiales y geometrías para panes 3D (cero recreación GPU por pieza/clon)
const BREAD_SHARED_MATS = {
  baguetteCrust: markSharedMat(new THREE.MeshStandardMaterial({ color: 0xf09c2b, roughness: 0.44, metalness: 0.04 })),
  baguetteTip: markSharedMat(new THREE.MeshStandardMaterial({ color: 0xd9791a, roughness: 0.48 })),
  baguetteSlash: markSharedMat(new THREE.MeshStandardMaterial({ color: 0xfff0be, roughness: 0.62 })),
  croissantPastry: markSharedMat(new THREE.MeshStandardMaterial({ color: 0xf7a824, roughness: 0.36, metalness: 0.05 })),
  croissantGlaze: markSharedMat(new THREE.MeshStandardMaterial({ color: 0xffd24d, roughness: 0.24, metalness: 0.06 })),
  croissantRidge: markSharedMat(new THREE.MeshStandardMaterial({ color: 0xd97d16, roughness: 0.45 })),
  hogazaCrust: markSharedMat(new THREE.MeshStandardMaterial({ color: 0xd46b24, roughness: 0.62 })),
  hogazaRim: markSharedMat(new THREE.MeshStandardMaterial({ color: 0xe88b35, roughness: 0.52 })),
  hogazaFlour: markSharedMat(new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.84 })),
  briocheBody: markSharedMat(new THREE.MeshStandardMaterial({ color: 0xf4aa24, roughness: 0.36, metalness: 0.04 })),
  briocheGlaze: markSharedMat(new THREE.MeshStandardMaterial({ color: 0xffe074, roughness: 0.22, metalness: 0.06 })),
  briochePaper: markSharedMat(new THREE.MeshStandardMaterial({ color: 0xfff8ec, roughness: 0.75 })),
  canelaDough: markSharedMat(new THREE.MeshStandardMaterial({ color: 0xf0a038, roughness: 0.52 })),
  canelaSwirl: markSharedMat(new THREE.MeshStandardMaterial({ color: 0x994014, roughness: 0.62 })),
  canelaIcing: markSharedMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2, metalness: 0.05 })),
  tartShell: markSharedMat(new THREE.MeshStandardMaterial({ color: 0xf0ad3e, roughness: 0.48 })),
  tartCream: markSharedMat(new THREE.MeshStandardMaterial({ color: 0xfffcf2, roughness: 0.28 })),
  tartBerry: markSharedMat(new THREE.MeshStandardMaterial({ color: 0xe62942, roughness: 0.22, metalness: 0.06 })),
  tartBlueberry: markSharedMat(new THREE.MeshStandardMaterial({ color: 0x3b52e8, roughness: 0.26 })),
  tartMint: markSharedMat(new THREE.MeshStandardMaterial({ color: 0x1fc768, roughness: 0.42 })),
};

const BREAD_SHARED_GEOS = {
  baguetteBody: markSharedGeo(new THREE.CapsuleGeometry(0.076, 0.37, 6, 12)),
  baguetteTip: markSharedGeo(new THREE.SphereGeometry(0.058, 8, 8)),
  baguetteSlash: markSharedGeo(new THREE.BoxGeometry(0.056, 0.026, 0.096)),
  croissantCenter: markSharedGeo(new THREE.SphereGeometry(0.098, 12, 10)),
  croissantRidge: markSharedGeo(new THREE.TorusGeometry(0.082, 0.012, 6, 12, Math.PI)),
  croissantMid: markSharedGeo(new THREE.SphereGeometry(0.076, 10, 8)),
  croissantHorn: markSharedGeo(new THREE.ConeGeometry(0.056, 0.15, 8)),
  hogazaLoaf: markSharedGeo(new THREE.SphereGeometry(0.158, 14, 12)),
  hogazaBelly: markSharedGeo(new THREE.CylinderGeometry(0.165, 0.155, 0.048, 14)),
  hogazaDust: markSharedGeo(new THREE.CylinderGeometry(0.096, 0.118, 0.022, 12)),
  hogazaScoreA: markSharedGeo(new THREE.BoxGeometry(0.175, 0.022, 0.028)),
  hogazaScoreB: markSharedGeo(new THREE.BoxGeometry(0.028, 0.022, 0.155)),
  briocheWrapper: markSharedGeo(new THREE.CylinderGeometry(0.122, 0.094, 0.064, 12)),
  briocheBase: markSharedGeo(new THREE.CylinderGeometry(0.124, 0.098, 0.095, 12)),
  briocheDome: markSharedGeo(new THREE.SphereGeometry(0.12, 14, 10)),
  briocheKnot: markSharedGeo(new THREE.SphereGeometry(0.058, 10, 8)),
  canelaRoll: markSharedGeo(new THREE.CylinderGeometry(0.124, 0.122, 0.096, 14)),
  canelaSwirlOuter: markSharedGeo(new THREE.TorusGeometry(0.078, 0.016, 6, 16)),
  canelaSwirlInner: markSharedGeo(new THREE.TorusGeometry(0.04, 0.014, 6, 12)),
  canelaGlaze: markSharedGeo(new THREE.CylinderGeometry(0.088, 0.106, 0.024, 14)),
  canelaDripA: markSharedGeo(new THREE.SphereGeometry(0.024, 8, 6)),
  canelaDripB: markSharedGeo(new THREE.SphereGeometry(0.022, 8, 6)),
  tartBase: markSharedGeo(new THREE.CylinderGeometry(0.156, 0.132, 0.082, 16)),
  tartRim: markSharedGeo(new THREE.TorusGeometry(0.148, 0.016, 6, 16)),
  tartFill: markSharedGeo(new THREE.CylinderGeometry(0.134, 0.134, 0.026, 16)),
  tartBerry: markSharedGeo(new THREE.SphereGeometry(0.034, 8, 8)),
  tartBlueberry: markSharedGeo(new THREE.SphereGeometry(0.024, 8, 8)),
  tartLeaf: markSharedGeo(new THREE.BoxGeometry(0.056, 0.01, 0.03)),
};

/** Crea una pieza de pan 3D estilizada, voluminosa y apetitosa estilo tycoon isométrico */
export function createBreadPiece(productId: CoreProductId): THREE.Group {
  const g = new THREE.Group();
  if (productId === 'baguette') {
    const body = new THREE.Mesh(BREAD_SHARED_GEOS.baguetteBody, BREAD_SHARED_MATS.baguetteCrust);
    body.rotation.z = Math.PI / 2;
    body.position.y = 0.076;
    body.castShadow = true;
    g.add(body);
    for (const sx of [-0.21, 0.21]) {
      const tip = new THREE.Mesh(BREAD_SHARED_GEOS.baguetteTip, BREAD_SHARED_MATS.baguetteTip);
      tip.scale.set(1.25, 0.9, 0.9);
      tip.position.set(sx, 0.072, 0);
      g.add(tip);
    }
    for (let i = -1.5; i <= 1.5; i += 1) {
      const cut = new THREE.Mesh(BREAD_SHARED_GEOS.baguetteSlash, BREAD_SHARED_MATS.baguetteSlash);
      cut.position.set(i * 0.094, 0.136, 0);
      cut.rotation.y = 0.48;
      g.add(cut);
    }
  } else if (productId === 'croissant') {
    const center = new THREE.Mesh(BREAD_SHARED_GEOS.croissantCenter, BREAD_SHARED_MATS.croissantGlaze);
    center.scale.set(1.28, 0.92, 0.96);
    center.position.y = 0.082;
    center.castShadow = true;
    const ridge = new THREE.Mesh(BREAD_SHARED_GEOS.croissantRidge, BREAD_SHARED_MATS.croissantRidge);
    ridge.rotation.y = Math.PI / 2;
    ridge.position.set(0, 0.084, 0);
    const midL = new THREE.Mesh(BREAD_SHARED_GEOS.croissantMid, BREAD_SHARED_MATS.croissantPastry);
    midL.position.set(-0.084, 0.07, 0.02);
    midL.castShadow = true;
    const midR = new THREE.Mesh(BREAD_SHARED_GEOS.croissantMid, BREAD_SHARED_MATS.croissantPastry);
    midR.position.set(0.084, 0.07, 0.02);
    midR.castShadow = true;
    const leftHorn = new THREE.Mesh(BREAD_SHARED_GEOS.croissantHorn, BREAD_SHARED_MATS.croissantPastry);
    leftHorn.rotation.z = Math.PI * 0.6;
    leftHorn.rotation.y = 0.54;
    leftHorn.position.set(-0.145, 0.052, 0.05);
    const rightHorn = new THREE.Mesh(BREAD_SHARED_GEOS.croissantHorn, BREAD_SHARED_MATS.croissantPastry);
    rightHorn.rotation.z = -Math.PI * 0.6;
    rightHorn.rotation.y = -0.54;
    rightHorn.position.set(0.145, 0.052, 0.05);
    g.add(center, ridge, midL, midR, leftHorn, rightHorn);
  } else if (productId === 'hogaza') {
    const loaf = new THREE.Mesh(BREAD_SHARED_GEOS.hogazaLoaf, BREAD_SHARED_MATS.hogazaCrust);
    loaf.scale.set(1.2, 0.78, 1.04);
    loaf.position.y = 0.106;
    loaf.castShadow = true;
    const belly = new THREE.Mesh(BREAD_SHARED_GEOS.hogazaBelly, BREAD_SHARED_MATS.hogazaRim);
    belly.position.y = 0.042;
    const dust = new THREE.Mesh(BREAD_SHARED_GEOS.hogazaDust, BREAD_SHARED_MATS.hogazaFlour);
    dust.position.y = 0.204;
    const scoreA = new THREE.Mesh(BREAD_SHARED_GEOS.hogazaScoreA, BREAD_SHARED_MATS.hogazaFlour);
    scoreA.position.y = 0.214;
    const scoreB = new THREE.Mesh(BREAD_SHARED_GEOS.hogazaScoreB, BREAD_SHARED_MATS.hogazaFlour);
    scoreB.position.y = 0.214;
    g.add(loaf, belly, dust, scoreA, scoreB);
  } else if (productId === 'brioche') {
    const wrapper = new THREE.Mesh(BREAD_SHARED_GEOS.briocheWrapper, BREAD_SHARED_MATS.briochePaper);
    wrapper.position.y = 0.032;
    const base = new THREE.Mesh(BREAD_SHARED_GEOS.briocheBase, BREAD_SHARED_MATS.briocheBody);
    base.position.y = 0.064;
    base.castShadow = true;
    const dome = new THREE.Mesh(BREAD_SHARED_GEOS.briocheDome, BREAD_SHARED_MATS.briocheGlaze);
    dome.position.y = 0.122;
    dome.castShadow = true;
    const knot = new THREE.Mesh(BREAD_SHARED_GEOS.briocheKnot, BREAD_SHARED_MATS.briocheGlaze);
    knot.position.y = 0.222;
    g.add(wrapper, base, dome, knot);
  } else if (productId === 'canela') {
    const roll = new THREE.Mesh(BREAD_SHARED_GEOS.canelaRoll, BREAD_SHARED_MATS.canelaDough);
    roll.position.y = 0.048;
    roll.castShadow = true;
    const swirlOuter = new THREE.Mesh(BREAD_SHARED_GEOS.canelaSwirlOuter, BREAD_SHARED_MATS.canelaSwirl);
    swirlOuter.rotation.x = Math.PI / 2;
    swirlOuter.position.y = 0.098;
    const swirlInner = new THREE.Mesh(BREAD_SHARED_GEOS.canelaSwirlInner, BREAD_SHARED_MATS.canelaSwirl);
    swirlInner.rotation.x = Math.PI / 2;
    swirlInner.position.y = 0.102;
    const glaze = new THREE.Mesh(BREAD_SHARED_GEOS.canelaGlaze, BREAD_SHARED_MATS.canelaIcing);
    glaze.position.y = 0.11;
    const dripA = new THREE.Mesh(BREAD_SHARED_GEOS.canelaDripA, BREAD_SHARED_MATS.canelaIcing);
    dripA.position.set(0.09, 0.086, 0.04);
    const dripB = new THREE.Mesh(BREAD_SHARED_GEOS.canelaDripB, BREAD_SHARED_MATS.canelaIcing);
    dripB.position.set(-0.085, 0.084, -0.045);
    g.add(roll, swirlOuter, swirlInner, glaze, dripA, dripB);
  } else {
    // Tarta de frutas estilizada vibrante con fresas rubí, arándanos, crema y hoja fresca de menta
    const base = new THREE.Mesh(BREAD_SHARED_GEOS.tartBase, BREAD_SHARED_MATS.tartShell);
    base.position.y = 0.041;
    base.castShadow = true;
    const rim = new THREE.Mesh(BREAD_SHARED_GEOS.tartRim, BREAD_SHARED_MATS.tartShell);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.08;
    const fill = new THREE.Mesh(BREAD_SHARED_GEOS.tartFill, BREAD_SHARED_MATS.tartCream);
    fill.position.y = 0.082;
    g.add(base, rim, fill);
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2;
      const b = new THREE.Mesh(BREAD_SHARED_GEOS.tartBerry, BREAD_SHARED_MATS.tartBerry);
      b.scale.set(1, 1.15, 1);
      b.position.set(Math.cos(ang) * 0.064, 0.108, Math.sin(ang) * 0.064);
      const bb = new THREE.Mesh(BREAD_SHARED_GEOS.tartBlueberry, BREAD_SHARED_MATS.tartBlueberry);
      bb.position.set(Math.cos(ang + 0.78) * 0.078, 0.102, Math.sin(ang + 0.78) * 0.078);
      g.add(b, bb);
    }
    const leaf = new THREE.Mesh(BREAD_SHARED_GEOS.tartLeaf, BREAD_SHARED_MATS.tartMint);
    leaf.position.set(0, 0.106, 0);
    leaf.rotation.y = 0.6;
    g.add(leaf);
  }
  return g;
}

// Geometrías y materiales compartidos para bolsas de pan de clientes (cero recreación GPU por NPC)
const BAG_KRAFT_MAT = markSharedMat(new THREE.MeshStandardMaterial({ color: 0xe3b374, roughness: 0.74 }));
const BAG_CUFF_MAT = markSharedMat(new THREE.MeshStandardMaterial({ color: 0xcf9752, roughness: 0.78 }));
const BAG_STICKER_MAT = markSharedMat(new THREE.MeshStandardMaterial({ color: 0xd9383a, roughness: 0.42 }));
const BAG_HANDLE_MAT = markSharedMat(new THREE.MeshStandardMaterial({ color: 0x8f5524, roughness: 0.65 }));
const BAG_CRUST_MAT = markSharedMat(new THREE.MeshStandardMaterial({ color: 0xf4a428, roughness: 0.44 }));
const BAG_BODY_GEO = markSharedGeo(new THREE.BoxGeometry(0.17, 0.23, 0.12));
const BAG_CUFF_GEO = markSharedGeo(new THREE.BoxGeometry(0.178, 0.04, 0.126));
const BAG_STICKER_GEO = markSharedGeo(new THREE.CylinderGeometry(0.038, 0.038, 0.01, 12));
const BAG_HANDLE_GEO = markSharedGeo(new THREE.TorusGeometry(0.045, 0.009, 6, 12, Math.PI));
const BAG_MINI_BAGUETTE_GEO = markSharedGeo(new THREE.CapsuleGeometry(0.028, 0.13, 5, 8));

/** Bolsa artesanal de papel kraft estilizada con sello carmesí y baguette dorada asomando */
function createBakeryPaperBag(): THREE.Group {
  const bag = new THREE.Group();

  const body = new THREE.Mesh(BAG_BODY_GEO, BAG_KRAFT_MAT);
  body.position.y = 0.0;
  body.castShadow = true;

  const cuff = new THREE.Mesh(BAG_CUFF_GEO, BAG_CUFF_MAT);
  cuff.position.y = 0.102;

  const sticker = new THREE.Mesh(BAG_STICKER_GEO, BAG_STICKER_MAT);
  sticker.rotation.x = Math.PI / 2;
  sticker.position.set(0, 0.01, 0.062);

  const handle = new THREE.Mesh(BAG_HANDLE_GEO, BAG_HANDLE_MAT);
  handle.position.set(0, 0.12, 0);

  const miniBaguette = new THREE.Mesh(BAG_MINI_BAGUETTE_GEO, BAG_CRUST_MAT);
  miniBaguette.position.set(0.036, 0.158, 0);
  miniBaguette.rotation.z = -0.26;

  bag.add(body, cuff, sticker, handle, miniBaguette);
  return bag;
}

const PLANT_SHARED_GEOS = {
  pot: markSharedGeo(new THREE.CylinderGeometry(0.24, 0.17, 0.36, 12)),
  rim: markSharedGeo(new THREE.CylinderGeometry(0.268, 0.258, 0.065, 12)),
  soil: markSharedGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.02, 12)),
  stem: markSharedGeo(new THREE.CylinderGeometry(0.03, 0.04, 0.34, 8)),
  frond: markSharedGeo(new THREE.BoxGeometry(0.14, 0.035, 0.36)),
  crown: markSharedGeo(new THREE.DodecahedronGeometry(0.22, 1)),
  bloom: markSharedGeo(new THREE.SphereGeometry(0.048, 8, 8)),
};

const PLANT_SHARED_MATS = {
  pot: markSharedMat(new THREE.MeshStandardMaterial({ color: 0xfff8ee, roughness: 0.42 })),
  potRim: markSharedMat(new THREE.MeshStandardMaterial({ color: 0xd9563c, roughness: 0.56 })),
  soil: markSharedMat(new THREE.MeshStandardMaterial({ color: 0x4d311f, roughness: 0.92 })),
  leafDark: markSharedMat(new THREE.MeshStandardMaterial({ color: 0x169c50, roughness: 0.54 })),
  leafBright: markSharedMat(new THREE.MeshStandardMaterial({ color: 0x2fd16c, roughness: 0.5 })),
};
const PLANT_BLOOM_MAT_CACHE = new Map<number, THREE.MeshStandardMaterial>();

function getPlantBloomMat(colorHex: number): THREE.MeshStandardMaterial {
  let mat = PLANT_BLOOM_MAT_CACHE.get(colorHex);
  if (!mat) {
    mat = markSharedMat(new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.42 }));
    PLANT_BLOOM_MAT_CACHE.set(colorHex, mat);
  }
  return mat;
}

/** Planta decorativa estilizada en maceta blanca/terracota con follaje verde vibrante en capas */
function createDecorativePottedPlant(scale = 1, blossomColor = 0xf24b59): THREE.Group {
  const g = new THREE.Group();
  g.scale.setScalar(scale);

  const bloomMat = getPlantBloomMat(blossomColor);

  const pot = new THREE.Mesh(PLANT_SHARED_GEOS.pot, PLANT_SHARED_MATS.pot);
  pot.position.y = 0.18;
  pot.castShadow = true;
  pot.receiveShadow = true;

  const rim = new THREE.Mesh(PLANT_SHARED_GEOS.rim, PLANT_SHARED_MATS.potRim);
  rim.position.y = 0.35;

  const soil = new THREE.Mesh(PLANT_SHARED_GEOS.soil, PLANT_SHARED_MATS.soil);
  soil.position.y = 0.375;

  const stem = new THREE.Mesh(PLANT_SHARED_GEOS.stem, PLANT_SHARED_MATS.soil);
  stem.position.y = 0.52;

  g.add(pot, rim, soil, stem);

  // Frondas estilizadas vibrantes en abanico estilo tycoon isométrico
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const frond = new THREE.Mesh(
      PLANT_SHARED_GEOS.frond,
      i % 2 === 0 ? PLANT_SHARED_MATS.leafBright : PLANT_SHARED_MATS.leafDark,
    );
    frond.position.set(Math.cos(ang) * 0.17, 0.66 + (i % 2) * 0.1, Math.sin(ang) * 0.17);
    frond.rotation.y = -ang + Math.PI / 2;
    frond.rotation.x = 0.42;
    frond.castShadow = true;
    g.add(frond);
  }

  const crownTop = new THREE.Mesh(PLANT_SHARED_GEOS.crown, PLANT_SHARED_MATS.leafBright);
  crownTop.position.set(0, 0.88, 0);
  crownTop.castShadow = true;
  g.add(crownTop);

  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2 + 0.4;
    const bl = new THREE.Mesh(PLANT_SHARED_GEOS.bloom, bloomMat);
    bl.position.set(Math.cos(ang) * 0.2, 0.82 + (i % 2) * 0.12, Math.sin(ang) * 0.2);
    g.add(bl);
  }

  return g;
}

// Materiales compartidos para vehículos (coches urbanos y motonetas de reparto)
export const SHARED_VEHICLE_HEADLIGHT_MAT = new THREE.MeshStandardMaterial({
  color: 0xfffff0,
  emissive: 0xffea85,
  emissiveIntensity: 0.1,
  roughness: 0.15,
});

export const SHARED_VEHICLE_TAILLIGHT_MAT = new THREE.MeshStandardMaterial({
  color: 0xff2200,
  emissive: 0xff1100,
  emissiveIntensity: 0.1,
  roughness: 0.2,
});

let sharedHeadlightBeamMat: THREE.MeshBasicMaterial | null = null;
export function getSharedVehicleHeadlightBeamMat(): THREE.MeshBasicMaterial {
  if (!sharedHeadlightBeamMat) {
    const tex = createHeadlightBeamTexture();
    sharedHeadlightBeamMat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
  }
  return sharedHeadlightBeamMat;
}

/** Construye todo el entorno físico y mobiliario arquitectónico de la panadería */
export function buildBakeryWorld(
  scene: THREE.Scene,
  maxAnisotropy: number,
  isSoftwareGl: boolean,
): BakerySceneRefs {
  const tileTex = createBakeryTileTexture(maxAnisotropy);
  const woodTex = createOakWoodTexture(maxAnisotropy);
  const woodNormalTex = createWoodNormalTexture(maxAnisotropy);
  const brickTex = createBrickTexture(maxAnisotropy);
  const brickNormalTex = createBrickNormalTexture(maxAnisotropy);
  const clayRoofTex = createClayRoofTileTexture(maxAnisotropy);
  const clayRoofNormalTex = createClayRoofTileNormalTexture(maxAnisotropy);
  const stuccoTex = createStuccoPlasterTexture(maxAnisotropy);
  const stuccoNormalTex = createStuccoNormalTexture(maxAnisotropy);
  const sidewalkTex = createSidewalkFlagstoneTexture(maxAnisotropy);
  const sidewalkNormalTex = createSidewalkNormalTexture(maxAnisotropy);
  const cobbleTex = createCobbleTexture(maxAnisotropy);
  const cobbleNormalTex = createCobbleNormalTexture(maxAnisotropy);
  const awningTex = createAwningTexture(maxAnisotropy);
  const windowWoodTex = createWindowWoodFrameTexture(maxAnisotropy);
  const windowPaneTex = createWindowPaneTexture(maxAnisotropy);
  const warmInteriorWinTex = createWarmInteriorWindowTexture(maxAnisotropy);
  const contactShadowTex = createContactShadowTexture();

  // Materiales compartidos PBR estilizados, cálidos y táctiles (ladrillo cocido, roble, barro, latón)
  const oakMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    normalMap: woodNormalTex,
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughness: 0.46,
    metalness: 0.04,
  });
  const darkWoodMat = new THREE.MeshStandardMaterial({
    color: 0x5c3017,
    normalMap: woodNormalTex,
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughness: 0.5,
    metalness: 0.05,
  });
  const windowFrameWoodMat = new THREE.MeshStandardMaterial({
    map: windowWoodTex,
    normalMap: woodNormalTex,
    normalScale: new THREE.Vector2(0.28, 0.28),
    roughness: 0.38,
    metalness: 0.06,
  });
  const windowMetalTrimMat = new THREE.MeshStandardMaterial({
    color: 0x2b2421,
    roughness: 0.3,
    metalness: 0.76,
  });
  const terracottaTrimMat = new THREE.MeshStandardMaterial({
    color: 0xc95239,
    roughness: 0.62,
    metalness: 0.03,
  });
  const bakeryClayEaveMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: clayRoofTex,
    normalMap: clayRoofNormalTex,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.68,
    metalness: 0.04,
  });
  const crimsonBakeryMat = new THREE.MeshStandardMaterial({
    color: 0xc93b36,
    roughness: 0.48,
    metalness: 0.04,
  });
  const creamClothMat = new THREE.MeshStandardMaterial({
    color: 0xfff5e3,
    roughness: 0.62,
    metalness: 0.02,
  });
  const porcelainMat = new THREE.MeshStandardMaterial({
    color: 0xfffdf8,
    roughness: 0.2,
    metalness: 0.04,
  });
  const creamMoldingMat = new THREE.MeshStandardMaterial({ color: 0xf8eedc, roughness: 0.48, metalness: 0.02 });
  const wainscotMat = new THREE.MeshStandardMaterial({ color: 0xeddcc2, roughness: 0.58, metalness: 0.02 });
  const plasterMat = new THREE.MeshStandardMaterial({
    color: 0xfff5e2,
    map: stuccoTex,
    normalMap: stuccoNormalTex,
    normalScale: new THREE.Vector2(0.35, 0.35),
    roughness: 0.74,
    metalness: 0.0,
  });
  const brickMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: brickTex,
    normalMap: brickNormalTex,
    normalScale: new THREE.Vector2(0.82, 0.82),
    roughness: 0.78,
    metalness: 0.02,
  });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xeeb943, roughness: 0.22, metalness: 0.86 });
  const copperMat = new THREE.MeshStandardMaterial({ color: 0xd96e34, roughness: 0.26, metalness: 0.8 });
  const marbleMat = new THREE.MeshStandardMaterial({ color: 0xfcf7ed, roughness: 0.22, metalness: 0.04 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x2f2b2a, roughness: 0.38, metalness: 0.74 });
  const mintAccentMat = new THREE.MeshStandardMaterial({ color: 0x1e9b85, roughness: 0.46, metalness: 0.05 });
  const coralAccentMat = new THREE.MeshStandardMaterial({ color: 0xd94e3f, roughness: 0.48, metalness: 0.04 });
  const furnitureShadowMat = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const addFurnitureShadow = (parent: THREE.Group, w: number, d: number, y = 0.072) => {
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), furnitureShadowMat);
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = y;
    parent.add(sh);
  };

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xdcf4ff,
    roughness: 0.04,
    metalness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.5,
    transmission: isSoftwareGl ? 0 : 0.78,
    transparent: true,
    opacity: isSoftwareGl ? 0.24 : 1,
    thickness: 0.1,
    ior: 1.48,
    depthWrite: false,
  });

  const storefrontGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xdff6ff,
    roughness: 0.04,
    metalness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.6,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
  });

  const glassSheenMat = new THREE.MeshBasicMaterial({
    map: windowPaneTex,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const bakeryWarmGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffe4a0,
    emissive: 0xffb347,
    emissiveIntensity: 0.16,
    roughness: 0.3,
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
  const movableClickTargets: THREE.Object3D[] = [];

  // 1. Terreno extendido exterior, banquetas de piedra arenisca cálida y calle frontal
  const groundMat = new THREE.MeshStandardMaterial({
    map: cobbleTex,
    normalMap: cobbleNormalTex,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.86,
    metalness: 0.0,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(110, 110), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0;
  ground.receiveShadow = true;
  scene.add(ground);

  const sidewalkMat = new THREE.MeshStandardMaterial({
    color: 0xd8cab6,
    map: sidewalkTex,
    normalMap: sidewalkNormalTex,
    normalScale: new THREE.Vector2(0.5, 0.5),
    roughness: 0.82,
    metalness: 0.02,
  });
  const curbMat = new THREE.MeshStandardMaterial({ color: 0xc2b29b, roughness: 0.68, metalness: 0.02 });

  const sidewalk = new THREE.Mesh(new THREE.BoxGeometry(58, 0.1, 4.4), sidewalkMat);
  sidewalk.position.set(0, 0.05, 6.7);
  sidewalk.receiveShadow = true;
  scene.add(sidewalk);

  const curb = new THREE.Mesh(new THREE.BoxGeometry(58, 0.12, 0.24), curbMat);
  curb.position.set(0, 0.06, 8.92);
  curb.receiveShadow = true;
  scene.add(curb);

  const farSidewalk = new THREE.Mesh(new THREE.BoxGeometry(62, 0.1, 4.6), sidewalkMat);
  farSidewalk.position.set(0, 0.05, 16.5);
  farSidewalk.receiveShadow = true;
  scene.add(farSidewalk);

  const farCurb = new THREE.Mesh(new THREE.BoxGeometry(62, 0.12, 0.24), curbMat);
  farCurb.position.set(0, 0.06, 14.25);
  farCurb.receiveShadow = true;
  scene.add(farCurb);

  const streetTex = createStreetTexture(maxAnisotropy);
  streetTex.repeat.set(4, 1);
  streetTex.wrapS = THREE.RepeatWrapping;
  const streetMat = new THREE.MeshStandardMaterial({
    map: streetTex,
    roughness: 0.88,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const street = new THREE.Mesh(
    new THREE.PlaneGeometry(72, 5.3),
    streetMat,
  );
  street.rotation.x = -Math.PI / 2;
  street.position.set(0, 0.025, 11.6);
  street.receiveShadow = true;
  scene.add(street);

  // Pasos peatonales ligeros en los extremos de la calle frontal (lejos de la puerta y del estacionamiento)
  const crosswalkStripeGeo = new THREE.PlaneGeometry(1.55, 0.34);
  crosswalkStripeGeo.rotateX(-Math.PI / 2);
  const crosswalkStripeMat = new THREE.MeshBasicMaterial({
    color: 0xfef9ec,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  for (const cwX of [-5.2, 12.8]) {
    for (let s = 0; s < 6; s++) {
      const stripe = new THREE.Mesh(crosswalkStripeGeo, crosswalkStripeMat);
      stripe.position.set(cwX, 0.032, 9.45 + s * 0.84);
      scene.add(stripe);
    }
  }

  // Suelo interior de azulejo artesanal expandible progresivamente al subir de nivel
  const baseTileRepeatX = tileTex.repeat.x;
  const baseTileRepeatY = tileTex.repeat.y;
  let activeFloorMap: THREE.CanvasTexture = tileTex;
  let curFloorScaleW = 1;
  let curFloorScaleD = 1;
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

  // Manchas/migas visuales interactivas en suelo, mesas y estaciones (0 GC en runtime)
  const grimeSpotGeo = new THREE.CircleGeometry(0.32, 9);
  grimeSpotGeo.rotateX(-Math.PI / 2);
  const grimeSpotMat = new THREE.MeshBasicMaterial({
    color: 0x7c4d26,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const grimeCrumbGeo = new THREE.CircleGeometry(0.11, 6);
  grimeCrumbGeo.rotateX(-Math.PI / 2);
  const grimeCrumbMat = new THREE.MeshBasicMaterial({
    color: 0xd99b52,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  const grimePositions: Array<[number, number, number]> = [
    [-1.35, 1.35, 0.95], // Pasillo mostrador
    [1.15, 1.65, 1.05],  // Zona mesas frente
    [-0.2, 2.35, 0.95],  // Entrada pasillo
    [2.15, -0.35, 1.0],  // Zona mesa derecha
    [-2.25, -0.25, 0.92],// Zona vitrinas
    [0.55, 0.55, 1.05],  // Centro caja/vitrina
    [2.65, 1.75, 0.95],  // Mesa salón 1
    [2.85, 2.95, 0.88],  // Mesa salón 2
    [-2.75, -2.1, 0.95], // Estación horno izquierdo
    [-0.75, -2.05, 0.92],// Estación horno derecho
    [-3.15, 2.55, 0.88], // Zona sacos de harina
    [0.95, 3.15, 0.9],   // Pasillo salida
  ];
  const floorGrimeSpots: THREE.Object3D[] = grimePositions.map(([gx, gz, sc]) => {
    const spotGroup = new THREE.Group();
    spotGroup.position.set(gx, 0.076, gz);
    spotGroup.scale.setScalar(sc);
    const baseSpot = new THREE.Mesh(grimeSpotGeo, grimeSpotMat);
    const crumbA = new THREE.Mesh(grimeCrumbGeo, grimeCrumbMat);
    crumbA.position.set(0.11, 0.004, -0.07);
    const crumbB = new THREE.Mesh(grimeCrumbGeo, grimeCrumbMat);
    crumbB.position.set(-0.09, 0.004, 0.09);
    crumbB.scale.setScalar(0.75);
    spotGroup.add(baseSpot, crumbA, crumbB);
    spotGroup.visible = false;
    spotGroup.userData.isGrimeSpot = true;
    spotGroup.traverse((ch) => {
      ch.userData.isGrimeSpot = true;
    });
    scene.add(spotGroup);
    return spotGroup;
  });

  // Tapete acogedor de entrada ampliado para puerta doble
  const welcomeMat = new THREE.Mesh(
    new THREE.BoxGeometry(2.9, 0.03, 0.78),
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
  const backLower = new THREE.Mesh(new THREE.BoxGeometry(11.2, 1.32, 0.24), wainscotMat);
  backLower.position.set(0, 0.66, 0);
  backLower.castShadow = true;
  backLower.receiveShadow = true;

  const backUpper = new THREE.Mesh(new THREE.BoxGeometry(11.2, 1.24, 0.22), plasterMat);
  backUpper.position.set(0, 1.94, 0);
  backUpper.castShadow = true;
  backUpper.receiveShadow = true;

  const backBaseboard = new THREE.Mesh(new THREE.BoxGeometry(10.85, 0.16, 0.07), darkWoodMat);
  backBaseboard.position.set(0, 0.14, 0.15);

  const backChairRail = new THREE.Mesh(new THREE.BoxGeometry(11.24, 0.09, 0.3), creamMoldingMat);
  backChairRail.position.set(0, 1.34, 0.02);

  const backTrim = new THREE.Mesh(new THREE.BoxGeometry(11.38, 0.12, 0.34), darkWoodMat);
  backTrim.position.set(0, 2.6, 0);
  const backBrassLine = new THREE.Mesh(new THREE.BoxGeometry(11.32, 0.035, 0.36), brassMat);
  backBrassLine.position.set(0, 2.53, 0);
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
    const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.52, 0.3), creamMoldingMat);
    pilaster.castShadow = true;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.09, 0.35), darkWoodMat);
    if (holder) {
      pilaster.position.set(0, 1.28, 0);
      cap.position.set(0, 2.52, 0);
      holder.add(pilaster, cap);
      backWallGroup.add(holder);
    } else {
      pilaster.position.set(px, 1.28, 0.02);
      cap.position.set(px, 2.52, 0.02);
      backWallGroup.add(pilaster, cap);
    }
  }

  // Pizarra de menú artesanal en pared trasera con iluminación propia suave para lectura nítida
  const menuGroup = new THREE.Group();
  menuGroup.position.set(2.9, 1.9, 0.17);
  const menuTex = createChalkboardTexture(
    'MIGA MÍA',
    ['Baguette · Croissant', 'Hogaza Masa Madre', 'Horneado Cada Día'],
    maxAnisotropy,
  );
  const menuFrame = new THREE.Mesh(new THREE.BoxGeometry(3.02, 1.32, 0.09), darkWoodMat);
  const menuBrass = new THREE.Mesh(new THREE.BoxGeometry(3.12, 1.4, 0.05), brassMat);
  menuBrass.position.z = -0.02;
  const menuBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(2.78, 1.12),
    new THREE.MeshStandardMaterial({
      map: menuTex,
      emissiveMap: menuTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.24,
      roughness: 0.72,
    }),
  );
  menuBoard.position.z = 0.06;
  const menuLightBar = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.045, 0.06), warmLedMat);
  menuLightBar.position.set(0, 0.64, 0.1);
  menuGroup.add(menuBrass, menuFrame, menuBoard, menuLightBar);
  backWallGroup.add(menuGroup);

  // Letrero luminoso interior estilo neón cálido sobre los hornos ("PAN CALIENTE")
  const neonGroup = new THREE.Group();
  neonGroup.position.set(-3.7, 2.04, 0.17);
  const neonTex = createGlowingSignTexture('PAN CALIENTE', 'FRESH BAKED', maxAnisotropy);
  const neonBox = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.56, 0.08), coralAccentMat);
  const neonFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.66, 0.46),
    new THREE.MeshStandardMaterial({
      map: neonTex,
      emissiveMap: neonTex,
      emissive: 0xffc966,
      emissiveIntensity: 0.82,
      roughness: 0.25,
    }),
  );
  neonFace.position.z = 0.05;
  neonGroup.add(neonBox, neonFace);
  backWallGroup.add(neonGroup);

  // Ventana artesanal de patio trasero en pared trasera (entre pilastras centrales sin tapar letreros)
  const backWindowGroup = new THREE.Group();
  backWindowGroup.position.set(-0.32, 1.9, 0.13);
  const bwCreamOuter = new THREE.Mesh(new THREE.BoxGeometry(1.88, 1.18, 0.05), creamMoldingMat);
  const bwWoodFrame = new THREE.Mesh(new THREE.BoxGeometry(1.76, 1.06, 0.08), windowFrameWoodMat);
  bwWoodFrame.castShadow = true;
  const bwMetalInner = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.92, 0.09), windowMetalTrimMat);
  const bwSill = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.08, 0.18), terracottaTrimMat);
  bwSill.position.set(0, -0.56, 0.05);
  const bwHeader = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.09, 0.14), windowFrameWoodMat);
  bwHeader.position.set(0, 0.56, 0.03);
  const bwWarmPane = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.82, 0.04), bakeryWarmGlowMat);
  bwWarmPane.position.z = 0.038;
  const bwGlassSheen = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.8), glassSheenMat);
  bwGlassSheen.position.z = 0.065;
  const bwMullionV = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.88, 0.06), windowFrameWoodMat);
  bwMullionV.position.z = 0.065;
  const bwMullionH = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.05, 0.06), windowFrameWoodMat);
  bwMullionH.position.set(0, 0.08, 0.065);
  backWindowGroup.add(
    bwCreamOuter,
    bwWoodFrame,
    bwMetalInner,
    bwSill,
    bwHeader,
    bwWarmPane,
    bwGlassSheen,
    bwMullionV,
    bwMullionH,
  );
  backWallGroup.add(backWindowGroup);
  wallGroup.add(backWallGroup);

  // 2b. Pared izquierda expandible (x = -5.5 - extraHalfW, z = -extraBackZ / 2)
  const leftWallGroup = new THREE.Group();
  leftWallGroup.position.set(-5.5, 0, 0);
  const leftStretchGroup = new THREE.Group();
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.65, 9.0), plasterMat);
  leftWall.position.set(0, 0.825, 0);
  leftWall.castShadow = true;
  leftWall.receiveShadow = true;
  const leftWainscot = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.85, 8.8), wainscotMat);
  leftWainscot.position.set(0.14, 0.48, 0);
  const leftBaseboard = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.16, 8.84), darkWoodMat);
  leftBaseboard.position.set(0.15, 0.14, 0);
  const leftChairRail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 8.86), creamMoldingMat);
  leftChairRail.position.set(0.15, 0.92, 0);
  const leftCap = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, 9.14), darkWoodMat);
  leftCap.position.set(0, 1.7, 0);
  leftStretchGroup.add(leftWall, leftWainscot, leftBaseboard, leftChairRail, leftCap);
  leftWallGroup.add(leftStretchGroup);

  // Ventanas altas en pared izquierda con marco de madera, bisel bronce y reflejo sutil
  for (const wz of [1.0, 2.95]) {
    const lwGroup = new THREE.Group();
    lwGroup.position.set(0, 1.29, wz);
    const lwOuter = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.56, 1.46), creamMoldingMat);
    const lwWood = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.5, 1.38), windowFrameWoodMat);
    const lwMetal = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.42, 1.28), windowMetalTrimMat);
    const lwSill = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 1.52), terracottaTrimMat);
    lwSill.position.y = -0.27;
    const lwPane = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.36, 1.22), bakeryWarmGlowMat);
    const lwMullion = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.44, 0.05), windowFrameWoodMat);
    const lwSheenIn = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.34), glassSheenMat);
    lwSheenIn.rotation.y = Math.PI / 2;
    lwSheenIn.position.x = 0.175;
    const lwSheenOut = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.34), glassSheenMat);
    lwSheenOut.rotation.y = -Math.PI / 2;
    lwSheenOut.position.x = -0.175;
    lwGroup.add(lwOuter, lwWood, lwMetal, lwSill, lwPane, lwMullion, lwSheenIn, lwSheenOut);
    leftWallGroup.add(lwGroup);
  }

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
  const rightWainscot = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.72, 8.8), wainscotMat);
  rightWainscot.position.set(-0.14, 0.42, 0);
  const rightBaseboard = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.16, 8.84), darkWoodMat);
  rightBaseboard.position.set(-0.15, 0.14, 0);
  const rightCap = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, 9.14), darkWoodMat);
  rightCap.position.set(0, 1.1, 0);
  rightStretchGroup.add(rightWall, rightWainscot, rightBaseboard, rightCap);
  rightWallGroup.add(rightStretchGroup);
  wallGroup.add(rightWallGroup);

  // 2d. Fachada frontal con alas laterales expandibles, ventanales panorámicos sin obstrucción y puerta amplia
  const frontUpperCutawayNodes: THREE.Object3D[] = [];
  const frontLowerCutawayGroups: THREE.Object3D[] = [];

  function createFrontWing(centerX: number): THREE.Group {
    const wing = new THREE.Group();
    wing.position.set(centerX, 0, 4.5);
    const lowerBaseGroup = new THREE.Group();
    const upperCutawayGroup = new THREE.Group();

    const wall = new THREE.Mesh(new THREE.BoxGeometry(3.75, 1.15, 0.24), brickMat);
    wall.position.set(0, 0.575, 0);
    wall.castShadow = true;
    wall.receiveShadow = true;
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(3.81, 0.2, 0.3), creamMoldingMat);
    plinth.position.set(0, 0.1, 0);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(3.85, 0.09, 0.38), marbleMat);
    sill.position.set(0, 1.18, 0);
    const sillUnderAccent = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 0.055, 0.32),
      terracottaTrimMat,
    );
    sillUnderAccent.position.set(0, 1.12, 0);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(3.65, 0.05, 0.08), mintAccentMat);
    trim.position.set(0, 1.06, 0.12);

    // Ventanal panorámico de fachada: marco de madera nogal, bisel bronce oscuro, parteluces delgados y cristal transparente
    const winPostL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.08, 0.2), windowFrameWoodMat);
    winPostL.position.set(-1.76, 1.76, 0);
    winPostL.castShadow = true;
    const winPostR = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.08, 0.2), windowFrameWoodMat);
    winPostR.position.set(1.76, 1.76, 0);
    winPostR.castShadow = true;
    const winTopLint = new THREE.Mesh(new THREE.BoxGeometry(3.82, 0.12, 0.26), windowFrameWoodMat);
    winTopLint.position.set(0, 2.31, 0);
    winTopLint.castShadow = true;
    const winTopMetal = new THREE.Mesh(new THREE.BoxGeometry(3.64, 0.04, 0.22), windowMetalTrimMat);
    winTopMetal.position.set(0, 2.23, 0);
    const winBotBead = new THREE.Mesh(new THREE.BoxGeometry(3.54, 0.045, 0.16), windowMetalTrimMat);
    winBotBead.position.set(0, 1.24, 0);
    const winCenterMullion = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.98, 0.14),
      windowFrameWoodMat,
    );
    winCenterMullion.position.set(0, 1.74, 0);
    const winTransomBar = new THREE.Mesh(
      new THREE.BoxGeometry(3.48, 0.045, 0.14),
      windowMetalTrimMat,
    );
    winTransomBar.position.set(0, 1.98, 0);

    // Cristal panorámico ultratransparente para no tapar jamás el interior
    const bayGlass = new THREE.Mesh(
      new THREE.BoxGeometry(3.44, 0.96, 0.024),
      storefrontGlassMat,
    );
    bayGlass.position.set(0, 1.74, 0);
    bayGlass.renderOrder = 6;
    const baySheen = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.92), glassSheenMat);
    baySheen.position.set(0, 1.74, 0.025);
    baySheen.renderOrder = 7;

    // Tira cálida interior en el alféizar + repisa escaparate con panes dorados visibles desde la calle
    const innerSillGlow = new THREE.Mesh(
      new THREE.BoxGeometry(3.38, 0.028, 0.08),
      warmLedMat,
    );
    innerSillGlow.position.set(0, 1.24, -0.09);

    const showcaseLedge = new THREE.Mesh(new THREE.BoxGeometry(3.26, 0.055, 0.42), oakMat);
    showcaseLedge.position.set(0, 1.24, -0.26);
    showcaseLedge.receiveShadow = true;
    upperCutawayGroup.add(showcaseLedge);

    const displayBreadOrder: Array<{ id: CoreProductId; x: number; rotY: number; scale: number }> =
      centerX < 0
        ? [
            { id: 'baguette', x: -1.05, rotY: 0.28, scale: 1.08 },
            { id: 'croissant', x: -0.35, rotY: -0.25, scale: 1.12 },
            { id: 'hogaza', x: 0.42, rotY: 0.15, scale: 1.08 },
            { id: 'brioche', x: 1.08, rotY: 0.35, scale: 1.06 },
          ]
        : [
            { id: 'hogaza', x: -1.02, rotY: -0.2, scale: 1.08 },
            { id: 'croissant', x: -0.32, rotY: 0.3, scale: 1.12 },
            { id: 'baguette', x: 0.44, rotY: -0.32, scale: 1.08 },
            { id: 'tarta', x: 1.06, rotY: 0.12, scale: 0.96 },
          ];
    for (const item of displayBreadOrder) {
      const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.21, 0.035, 12), brassMat);
      tray.position.set(item.x, 1.28, -0.26);
      const pastry = createBreadPiece(item.id);
      pastry.position.set(item.x, 1.305, -0.26);
      pastry.rotation.y = item.rotY;
      pastry.scale.setScalar(item.scale);
      upperCutawayGroup.add(tray, pastry);
    }

    // Alero inclinado de tejas de barro artesanal sobre cada ventanal panorámico
    const eaveRoof = new THREE.Mesh(new THREE.BoxGeometry(3.96, 0.11, 0.88), bakeryClayEaveMat);
    eaveRoof.position.set(0, 2.48, 0.28);
    eaveRoof.rotation.x = 0.32;
    eaveRoof.castShadow = true;
    eaveRoof.receiveShadow = true;
    const eaveFascia = new THREE.Mesh(new THREE.BoxGeometry(3.98, 0.08, 0.07), darkWoodMat);
    eaveFascia.position.set(0, 2.34, 0.7);
    upperCutawayGroup.add(eaveRoof, eaveFascia);

    // Jardinera exterior de terracota con follaje suave y flores cálidas bajo el ventanal
    const planterBox = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.24, 0.28), terracottaTrimMat);
    planterBox.position.set(0, 1.01, 0.26);
    planterBox.castShadow = true;
    const planterRim = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.055, 0.33), creamMoldingMat);
    planterRim.position.set(0, 1.13, 0.26);
    const planterFoliageMat = new THREE.MeshStandardMaterial({ color: 0x5c9652, roughness: 0.78 });
    const planterBloomA = new THREE.MeshStandardMaterial({ color: 0xf47a55, roughness: 0.52 });
    const planterBloomB = new THREE.MeshStandardMaterial({ color: 0xf7c948, roughness: 0.52 });
    const planterSoil = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.14, 0.22), planterFoliageMat);
    planterSoil.position.set(0, 1.18, 0.26);
    lowerBaseGroup.add(planterBox, planterRim, planterSoil);
    for (let f = -3; f <= 3; f++) {
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11 + (Math.abs(f) % 2) * 0.025, 0), planterFoliageMat);
      bush.position.set(f * 0.32, 1.24, 0.27 + (f % 2) * 0.04);
      const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.048, 7, 6), f % 2 === 0 ? planterBloomA : planterBloomB);
      bloom.position.set(f * 0.32 + 0.05, 1.32, 0.31);
      lowerBaseGroup.add(bush, bloom);
    }

    lowerBaseGroup.add(
      wall,
      plinth,
      sill,
      sillUnderAccent,
      trim,
    );
    upperCutawayGroup.add(
      winPostL,
      winPostR,
      winTopLint,
      winTopMetal,
      winBotBead,
      winCenterMullion,
      winTransomBar,
      bayGlass,
      baySheen,
      innerSillGlow,
    );
    wing.add(lowerBaseGroup, upperCutawayGroup);
    frontLowerCutawayGroups.push(lowerBaseGroup);
    frontUpperCutawayNodes.push(upperCutawayGroup);
    return wing;
  }

  const frontLeftWing = createFrontWing(-3.625);
  const frontRightWing = createFrontWing(3.625);
  wallGroup.add(frontLeftWing, frontRightWing);

  // Pilares moldurados del marco de puerta ancha (~3.34m libres) + dintel con montante acristalado y hojas abiertas
  const doorPostL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.52, 0.34), windowFrameWoodMat);
  doorPostL.position.set(-1.78, 1.26, 4.5);
  doorPostL.castShadow = true;
  const doorPostR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.52, 0.34), windowFrameWoodMat);
  doorPostR.position.set(1.78, 1.26, 4.5);
  doorPostR.castShadow = true;
  const doorInnerTrimL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.38, 0.36), windowMetalTrimMat);
  doorInnerTrimL.position.set(-1.65, 1.24, 4.5);
  const doorInnerTrimR = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.38, 0.36), windowMetalTrimMat);
  doorInnerTrimR.position.set(1.65, 1.24, 4.5);

  const doorHeader = new THREE.Mesh(new THREE.BoxGeometry(3.98, 0.34, 0.38), windowFrameWoodMat);
  doorHeader.position.set(0, 2.56, 4.5);
  doorHeader.castShadow = true;
  const doorHeaderCrown = new THREE.Mesh(
    new THREE.BoxGeometry(4.06, 0.08, 0.42),
    terracottaTrimMat,
  );
  doorHeaderCrown.position.set(0, 2.75, 4.5);

  // Montante acristalado luminoso sobre el dintel de entrada
  const transomFrame = new THREE.Mesh(new THREE.BoxGeometry(3.22, 0.22, 0.2), windowMetalTrimMat);
  transomFrame.position.set(0, 2.54, 4.56);
  const transomGlass = new THREE.Mesh(new THREE.BoxGeometry(3.12, 0.16, 0.14), bakeryWarmGlowMat);
  transomGlass.position.set(0, 2.54, 4.59);
  wallGroup.add(doorInnerTrimL, doorInnerTrimR, doorHeaderCrown, transomFrame, transomGlass);
  frontUpperCutawayNodes.push(
    doorPostL,
    doorPostR,
    doorInnerTrimL,
    doorInnerTrimR,
    doorHeader,
    doorHeaderCrown,
    transomFrame,
    transomGlass,
  );
  for (const mx of [-0.78, 0, 0.78]) {
    const tBar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.19, 0.18), brassMat);
    tBar.position.set(mx, 2.54, 4.6);
    wallGroup.add(tBar);
    frontUpperCutawayNodes.push(tBar);
  }

  // Hojas francesas acristaladas abiertas hacia afuera sin invadir el paso de entrada
  for (const side of [-1, 1] as const) {
    const doorLeaf = new THREE.Group();
    doorLeaf.position.set(side * 1.66, 0, 4.58);
    doorLeaf.rotation.y = side * -1.16;
    const dStileL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.18, 0.06), windowFrameWoodMat);
    dStileL.position.set(-side * 0.04, 1.1, 0);
    const dStileR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.18, 0.06), windowFrameWoodMat);
    dStileR.position.set(-side * 0.64, 1.1, 0);
    const dKick = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.72, 0.05), terracottaTrimMat);
    dKick.position.set(-side * 0.34, 0.4, 0);
    const dMidRail = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.08, 0.065), windowFrameWoodMat);
    dMidRail.position.set(-side * 0.34, 0.78, 0);
    const dTopRail = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.09, 0.065), windowFrameWoodMat);
    dTopRail.position.set(-side * 0.34, 2.14, 0);
    const dPane = new THREE.Mesh(new THREE.BoxGeometry(0.52, 1.28, 0.02), storefrontGlassMat);
    dPane.position.set(-side * 0.34, 1.46, 0);
    dPane.renderOrder = 6;
    const dSheen = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 1.24), glassSheenMat);
    dSheen.position.set(-side * 0.34, 1.46, 0.02);
    dSheen.renderOrder = 7;
    const dHandle = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.22, 0.08), brassMat);
    dHandle.position.set(-side * 0.56, 1.02, 0.05);
    doorLeaf.add(dStileL, dStileR, dKick, dMidRail, dTopRail, dPane, dSheen, dHandle);
    wallGroup.add(doorLeaf);
    frontLowerCutawayGroups.push(doorLeaf);
  }

  for (const dx of [-1.78, 1.78]) {
    const pBase = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.38), creamMoldingMat);
    pBase.position.set(dx, 0.11, 4.5);
    const pCollar = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.06, 0.38), brassMat);
    pCollar.position.set(dx, 2.34, 4.5);
    wallGroup.add(pBase, pCollar);
    frontUpperCutawayNodes.push(pCollar);
  }

  // Toldo rayado vivo exterior sobre entrada amplia (personalizable por sucursal) con cenefa ondulada y ménsulas de hierro
  let activeAwningStyle: AwningStyleConfig = AWNING_STYLES_CATALOG[0];
  const awningMat = new THREE.MeshStandardMaterial({ map: awningTex, roughness: 0.76 });
  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(5.5, 0.09, 1.24),
    awningMat,
  );
  awning.position.set(0, 2.32, 5.08);
  awning.rotation.x = 0.28;
  awning.castShadow = true;

  // Cenefa festoneada cálida y ménsulas de hierro forjado + faroles de latón junto a la entrada
  const awningValanceGroup = new THREE.Group();
  for (let s = -5; s <= 5; s++) {
    const scallop = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.045, 10),
      s % 2 === 0 ? terracottaTrimMat : creamClothMat,
    );
    scallop.rotation.x = Math.PI / 2;
    scallop.position.set(s * 0.49, 2.09, 5.66);
    awningValanceGroup.add(scallop);
  }
  for (const bx of [-2.45, 2.45]) {
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.1), ironMat);
    bracket.position.set(bx, 2.15, 5.06);
    bracket.rotation.x = -0.32;
    awningValanceGroup.add(bracket);
  }
  // Faroles artesanales de latón cálido flanqueando la puerta de entrada
  for (const sx of [-2.02, 2.02]) {
    const sconce = new THREE.Group();
    sconce.position.set(sx, 1.88, 4.68);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.22), ironMat);
    arm.position.set(0, 0.08, 0.06);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.12, 6), brassMat);
    cap.position.set(0, 0.16, 0.14);
    const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.068, 0.19, 8), warmLedMat);
    bulb.position.set(0, 0.02, 0.14);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.036, 6, 6), brassMat);
    finial.position.set(0, -0.1, 0.14);
    sconce.add(arm, cap, bulb, finial);
    wallGroup.add(sconce);
    frontUpperCutawayNodes.push(sconce);
  }
  // Dos macetas de terracota con olivo/laurel frondoso flanqueando los pilares de entrada
  for (const px of [-2.12, 2.12]) {
    const entryPlant = createDecorativePottedPlant(0.92, px < 0 ? 0xf27954 : 0xf4c443);
    entryPlant.position.set(px, 0.1, 4.95);
    addFurnitureShadow(entryPlant, 0.72, 0.72, 0.015);
    wallGroup.add(entryPlant);
  }
  wallGroup.add(awningValanceGroup);

  // Letrero luminoso de marquesina elevado y ligeramente inclinado para leer el nombre del local con claridad
  const facadeSignGroup = new THREE.Group();
  facadeSignGroup.position.set(0, 3.04, 4.64);
  facadeSignGroup.rotation.x = -0.14;
  const facadeSignTex = createGlowingSignTexture(
    'MIGA MÍA',
    '★ HORNO ARTESANAL ★',
    maxAnisotropy,
  );
  const facadeSignFrameMat = darkWoodMat.clone();
  const facadeSignFrame = new THREE.Mesh(
    new THREE.BoxGeometry(3.76, 0.92, 0.16),
    facadeSignFrameMat,
  );
  facadeSignFrame.castShadow = true;
  const facadeSignBrass = new THREE.Mesh(new THREE.BoxGeometry(3.86, 1.0, 0.1), brassMat);
  facadeSignBrass.position.z = -0.03;
  const facadeSignMat = new THREE.MeshStandardMaterial({
    map: facadeSignTex,
    emissiveMap: facadeSignTex,
    emissive: 0xffd78c,
    emissiveIntensity: 0.68,
    roughness: 0.3,
  });
  const facadeSignFace = new THREE.Mesh(
    new THREE.PlaneGeometry(3.58, 0.78),
    facadeSignMat,
  );
  facadeSignFace.position.z = 0.09;
  facadeSignGroup.add(facadeSignBrass, facadeSignFrame, facadeSignFace);
  let activeFacadeSignStyle: FacadeSignStyleConfig = getFacadeSignStyleConfig('artisan_warm');

  for (let b = -4; b <= 4; b++) {
    const bulbTop = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), marqueeBulbMat);
    bulbTop.position.set(b * 0.43, 0.48, 0.09);
    const bulbBot = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), marqueeBulbMat);
    bulbBot.position.set(b * 0.43, -0.48, 0.09);
    facadeSignGroup.add(bulbTop, bulbBot);
  }
  wallGroup.add(facadeSignGroup);

  // Cartel luminoso Abierto / Cerrado colgado en pilar derecho de la puerta ancha
  const openSignMat = new THREE.MeshStandardMaterial({
    color: 0x16b97c,
    emissive: 0x16b97c,
    emissiveIntensity: 0.75,
    roughness: 0.3,
  });
  const openSignFrame = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.3, 0.05), brassMat);
  openSignFrame.position.set(1.84, 1.56, 4.67);
  const openSignMesh = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.23, 0.06), openSignMat);
  openSignMesh.position.set(1.84, 1.56, 4.69);
  wallGroup.add(
    doorPostL,
    doorPostR,
    doorHeader,
    awning,
    openSignFrame,
    openSignMesh,
  );
  frontUpperCutawayNodes.push(
    awning,
    awningValanceGroup,
    facadeSignGroup,
    openSignFrame,
    openSignMesh,
  );

  // Pizarra exterior editable "Especial del Día" en la acera frente al local (siempre visible y clickeable)
  const exteriorSpecialBoard = new THREE.Group();
  exteriorSpecialBoard.position.set(-2.35, 0, 5.18);
  exteriorSpecialBoard.rotation.y = 0.18;
  const specialWoodMat = new THREE.MeshStandardMaterial({ color: 0x5d341a, roughness: 0.62 });
  const exteriorSpecialBoardMat = new THREE.MeshStandardMaterial({
    map: createChalkboardTexture(
      'ESPECIAL DEL DÍA',
      ['Baguette Artesanal', 'Oferta -15% · Atrae'],
      maxAnisotropy,
    ),
    emissive: 0xffffff,
    emissiveIntensity: 0.14,
    roughness: 0.84,
  });
  exteriorSpecialBoardMat.emissiveMap = exteriorSpecialBoardMat.map;
  const spFrontFrame = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.12, 0.055), specialWoodMat);
  spFrontFrame.position.set(0, 0.57, 0.17);
  spFrontFrame.rotation.x = -0.18;
  spFrontFrame.castShadow = true;
  const spBrassBorder = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.98, 0.04), brassMat);
  spBrassBorder.position.set(0, 0.58, 0.185);
  spBrassBorder.rotation.x = -0.18;
  const spSlate = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.88), exteriorSpecialBoardMat);
  spSlate.position.set(0, 0.58, 0.212);
  spSlate.rotation.x = -0.18;
  const spBackFrame = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.12, 0.055), specialWoodMat);
  spBackFrame.position.set(0, 0.57, -0.17);
  spBackFrame.rotation.x = 0.18;
  spBackFrame.castShadow = true;
  const spCrossTie = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.045, 0.36), specialWoodMat);
  spCrossTie.position.set(0, 0.24, 0);
  const spLampBar = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.04, 0.07), warmLedMat);
  spLampBar.position.set(0, 1.07, 0.12);
  exteriorSpecialBoard.add(
    spFrontFrame,
    spBrassBorder,
    spSlate,
    spBackFrame,
    spCrossTie,
    spLampBar,
  );
  exteriorSpecialBoard.userData.stationBoard = 'daily_special';
  exteriorSpecialBoard.traverse((child) => {
    child.userData.stationBoard = 'daily_special';
  });
  scene.add(exteriorSpecialBoard);
  clickTargets.push(exteriorSpecialBoard);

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
    frontUpperCutawayNodes.push(pendant);
  }

  let frontWallCutawayActive = false;
  const setFrontWallCutaway = (cutaway: boolean) => {
    if (frontWallCutawayActive === cutaway) return;
    frontWallCutawayActive = cutaway;
    for (let i = 0; i < frontUpperCutawayNodes.length; i++) {
      frontUpperCutawayNodes[i].visible = !cutaway;
    }
    const targetScaleY = cutaway ? 0.34 : 1.0;
    for (let i = 0; i < frontLowerCutawayGroups.length; i++) {
      frontLowerCutawayGroups[i].scale.y = targetScaleY;
    }
  };

  let activePerimeterFinish: ShopItemId | null = null;
  const setPerimeterWallFinish = (wallItemId: ShopItemId | null) => {
    const baseId = wallItemId ? (getBaseMovableId(wallItemId) as ShopItemId) : null;
    if (activePerimeterFinish === baseId) return;
    activePerimeterFinish = baseId;
    if (baseId === 'wallRusticBlock') {
      plasterMat.map = createRusticBlockTexture(maxAnisotropy);
      plasterMat.normalMap = createRusticBlockNormalTexture(maxAnisotropy);
      plasterMat.normalScale.set(0.72, 0.72);
      plasterMat.roughness = 0.84;
    } else if (baseId === 'wallArtisanBrick' || baseId === 'wallWindowCounter') {
      plasterMat.map = brickTex;
      plasterMat.normalMap = brickNormalTex;
      plasterMat.normalScale.set(0.68, 0.68);
      plasterMat.roughness = 0.68;
    } else if (baseId === 'wallBakeryTile') {
      plasterMat.map = createBakeryCeramicWallTexture(maxAnisotropy);
      plasterMat.normalMap = createBakeryCeramicWallNormalTexture(maxAnisotropy);
      plasterMat.normalScale.set(0.55, 0.55);
      plasterMat.roughness = 0.28;
    } else {
      plasterMat.map = stuccoTex;
      plasterMat.normalMap = stuccoNormalTex;
      plasterMat.normalScale.set(0.38, 0.38);
      plasterMat.roughness = 0.68;
    }
    plasterMat.needsUpdate = true;
  };

  // Jardineras exteriores con arbustos frondosos y flores de colores vivos (personalizables en Apariencia y Estilo)
  const planterPositions: Array<[number, number]> = [
    [-2.95, 4.9],
    [2.95, 4.9],
    [-4.8, 4.9],
    [4.8, 4.9],
  ];
  const entrancePlanterBoxMat = oakMat.clone();
  const entrancePlanterTrimMat = darkWoodMat.clone();
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3eb44c, roughness: 0.72 });
  const leafLightMat = new THREE.MeshStandardMaterial({ color: 0x5ed166, roughness: 0.72 });
  const flowerPalette = [0xff5e73, 0xffcf40, 0x38d9c8, 0xc084fc];
  const entranceFlowerMats: THREE.MeshStandardMaterial[] = flowerPalette.map(
    (col) => new THREE.MeshStandardMaterial({ color: col, roughness: 0.48 }),
  );
  planterPositions.forEach(([px, pz], pIdx) => {
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.44, 0.5), entrancePlanterBoxMat);
    box.position.set(px, 0.22, pz);
    box.castShadow = true;
    box.receiveShadow = true;
    const boxTrim = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.07, 0.55), entrancePlanterTrimMat);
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
      const flMat = entranceFlowerMats[(pIdx + k + 4) % entranceFlowerMats.length];
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), flMat);
      fl.position.set(px + k * 0.32 + 0.06, 0.74 + (k === 0 ? 0.07 : 0), pz + 0.14);
      wallGroup.add(fl);
    }
  });

  // Plantas decorativas interiores (totalmente movibles en la cuadrícula)
  const indoorPlantA = createDecorativePottedPlant(0.95, 0xff6b7a);
  indoorPlantA.position.set(4.0, 0.07, -3.0);
  tagMovable(indoorPlantA, 'station_plant_a', movableClickTargets);
  const indoorPlantB = createDecorativePottedPlant(0.88, 0xffcf40);
  indoorPlantB.position.set(-4.0, 0.07, 3.0);
  tagMovable(indoorPlantB, 'station_plant_b', movableClickTargets);
  const indoorPlantC = createDecorativePottedPlant(0.76, 0x38d9c8);
  indoorPlantC.position.set(4.0, 0.07, 2.0);
  tagMovable(indoorPlantC, 'station_plant_c', movableClickTargets);
  scene.add(indoorPlantA, indoorPlantB, indoorPlantC);

  scene.add(wallGroup);

  // 3. Hornos Artesanales Isométricos de Ladrillo Terracota, Crema y Cobre (2 estaciones movibles)
  const ovenEmbers: THREE.MeshStandardMaterial[] = [];
  const ovenUpperDecks: THREE.Group[] = [];
  const ovenGroups: THREE.Group[] = [];
  const ovenTrayStacks: THREE.Object3D[][] = [];

  BAKERY_LAYOUT.ovens.forEach((pos, ovenIdx) => {
    const oven = new THREE.Group();
    oven.position.set(pos.x, 0, pos.z);
    addFurnitureShadow(oven, 2.35, 1.72);

    // Zoclo firme con moldura crema limpia estilo tycoon
    const basePlinth = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.12, 1.34), darkWoodMat);
    basePlinth.position.y = 0.06;
    basePlinth.receiveShadow = true;
    oven.add(basePlinth);

    const base = new THREE.Mesh(new THREE.BoxGeometry(1.86, 1.06, 1.26), brickMat);
    base.position.y = 0.62;
    base.castShadow = true;
    base.receiveShadow = true;
    oven.add(base);

    // Nicho frontal para leña artesanal en la base del horno
    const woodArchBg = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.48, 0.08), ironMat);
    woodArchBg.position.set(0, 0.44, 0.61);
    const woodArchTrim = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.07, 0.1), creamMoldingMat);
    woodArchTrim.position.set(0, 0.7, 0.62);
    oven.add(woodArchBg, woodArchTrim);
    for (let l = -1; l <= 1; l++) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.28, 8), oakMat);
      log.rotation.x = Math.PI / 2;
      log.position.set(l * 0.22, 0.3, 0.56);
      oven.add(log);
    }

    // Repisa sobresaliente de mármol crema con filete dorado
    const slabTrim = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.035, 1.4), brassMat);
    slabTrim.position.y = 1.14;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.11, 1.38), marbleMat);
    slab.position.y = 1.21;
    slab.castShadow = true;
    slab.receiveShadow = true;
    oven.add(slabTrim, slab);

    // Cuerpo principal del horno con cubierta biselada en cobre cálido y cenefa crema
    const dome = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.72, 1.14), copperMat);
    dome.position.y = 1.62;
    dome.castShadow = true;
    dome.receiveShadow = true;
    const domeCap = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.12, 1.02), terracottaTrimMat);
    domeCap.position.y = 2.02;
    domeCap.castShadow = true;
    const domeBrassBand = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.04, 1.18), brassMat);
    domeBrassBand.position.y = 1.96;
    oven.add(dome, domeCap, domeBrassBand);

    const emberMat = new THREE.MeshStandardMaterial({
      color: 0x451d0d,
      emissive: 0xff751a,
      emissiveIntensity: 0.36,
      roughness: 0.34,
    });
    ovenEmbers.push(emberMat);

    // Marco arqueado y boca luminosa del horno con manija metálica y hogazas dorándose dentro
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.56, 0.08), ironMat);
    doorFrame.position.set(0, 1.58, 0.55);
    const doorTopTrim = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.06, 0.1), brassMat);
    doorTopTrim.position.set(0, 1.88, 0.56);
    const hearth = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.44, 0.09), emberMat);
    hearth.position.set(0, 1.58, 0.565);
    const hearthLedge = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.05, 0.18), marbleMat);
    hearthLedge.position.set(0, 1.32, 0.62);
    const doorHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.36, 8), brassMat);
    doorHandle.rotation.z = Math.PI / 2;
    doorHandle.position.set(0, 1.41, 0.65);
    oven.add(doorFrame, doorTopTrim, hearth, hearthLedge, doorHandle);

    // Chimenea esmaltada con collarín dorado
    const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.85, 14), ironMat);
    chimney.position.set(0, 2.42, -0.2);
    chimney.castShadow = true;
    const chimneyRing = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.028, 8, 16), brassMat);
    chimneyRing.rotation.x = Math.PI / 2;
    chimneyRing.position.set(0, 2.08, -0.2);
    const chimneyCap = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.06, 14), copperMat);
    chimneyCap.position.set(0, 2.86, -0.2);
    oven.add(chimney, chimneyRing, chimneyCap);

    // Termómetro analógico limpio con carátula blanca y aguja roja
    const gaugeRim = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.055, 14), brassMat);
    gaugeRim.rotation.x = Math.PI / 2;
    gaugeRim.position.set(0.68, 1.78, 0.58);
    const gaugeFace = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.062, 14), porcelainMat);
    gaugeFace.rotation.x = Math.PI / 2;
    gaugeFace.position.set(0.68, 1.78, 0.585);
    const gaugeNeedle = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.062, 0.014), crimsonBakeryMat);
    gaugeNeedle.position.set(0.695, 1.8, 0.62);
    gaugeNeedle.rotation.z = -0.45;
    oven.add(gaugeRim, gaugeFace, gaugeNeedle);

    // Cubierta superior desbloqueable al mejorar el horno
    const upperDeck = new THREE.Group();
    const deckBox = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.44, 0.96), ironMat);
    deckBox.position.y = 2.24;
    deckBox.castShadow = true;
    const deckTrim = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.05, 1.02), brassMat);
    deckTrim.position.y = 2.47;
    const deckGlow = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.24, 0.07), emberMat);
    deckGlow.position.set(0, 2.24, 0.48);
    upperDeck.add(deckBox, deckTrim, deckGlow);
    upperDeck.visible = false;
    ovenUpperDecks.push(upperDeck);
    oven.add(upperDeck);

    // Charola de salida con panes apilados físicamente al ras de la repisa frontal del horno
    const ovenCoolingTray = new THREE.Group();
    ovenCoolingTray.position.set(0.62, 1.283, 0.44);
    const coolingBoard = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.03, 0.34), oakMat);
    const coolingRim = new THREE.Mesh(new THREE.BoxGeometry(0.59, 0.018, 0.37), brassMat);
    coolingRim.position.y = -0.008;
    ovenCoolingTray.add(coolingBoard, coolingRim);
    const trayStackItems: THREE.Object3D[] = [];
    const ovenStackProducts: CoreProductId[] = ['croissant', 'brioche', 'baguette', 'canela'];
    for (let s = 0; s < 4; s++) {
      const tier = Math.floor(s / 2);
      const side = s % 2 === 0 ? -0.125 : 0.125;
      const piece = createBreadPiece(ovenStackProducts[(ovenIdx + s) % ovenStackProducts.length]);
      piece.scale.setScalar(tier === 0 ? 0.68 : 0.64);
      piece.position.set(
        side * (tier === 0 ? 1 : 0.58),
        0.022 + tier * 0.1,
        tier === 0 ? 0.015 : -0.01,
      );
      piece.rotation.y = (s - 1.5) * 0.16;
      piece.visible = false;
      ovenCoolingTray.add(piece);
      trayStackItems.push(piece);
    }
    ovenTrayStacks.push(trayStackItems);
    oven.add(ovenCoolingTray);

    tagStation(oven, 'oven', clickTargets);
    if (ovenIdx === 0) {
      tagShopItem(oven, 'machArtisanOven', shopItemClickTargets);
      tagMovable(oven, 'machArtisanOven', movableClickTargets);
    } else {
      tagMovable(oven, 'station_oven_1', movableClickTargets);
      oven.visible = false;
    }
    ovenGroups.push(oven);
    scene.add(oven);
  });

  // 4. Vitrina Artesanal Iluminada Isométrica (paneles crema/carmesí, latón dorado y panes voluminosos)
  const displayBreadMeshes: Record<CoreProductId, THREE.Object3D[]> = {
    baguette: [],
    croissant: [],
    hogaza: [],
    brioche: [],
    tarta: [],
    canela: [],
  };
  const secondaryDisplayBreadMeshes: Partial<Record<CoreProductId, THREE.Object3D[]>> = {};

  const displayConfigs: Array<{ x: number; z: number; items: CoreProductId[] }> = [
    {
      x: -1.85,
      z: 0.75,
      items: ['baguette', 'croissant', 'hogaza', 'brioche', 'tarta', 'canela'],
    },
    { x: 0.55, z: 0.75, items: ['hogaza', 'tarta', 'canela'] },
  ];
  const displayGroups: THREE.Group[] = [];

  displayConfigs.forEach((dc, dispIdx) => {
    const vitrine = new THREE.Group();
    vitrine.position.set(dc.x, 0, dc.z);
    addFurnitureShadow(vitrine, 2.55, 1.38);

    // Zoclo inferior nítido
    const toeKick = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.11, 0.94), darkWoodMat);
    toeKick.position.y = 0.055;
    vitrine.add(toeKick);

    // Cuerpo principal en roble cálido con franja decorativa carmesí/crema estilo tycoon limpio
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.72, 0.98), oakMat);
    base.position.y = 0.45;
    base.castShadow = true;
    base.receiveShadow = true;
    const creamBand = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.06, 1.0), creamMoldingMat);
    creamBand.position.y = 0.74;
    vitrine.add(base, creamBand);

    // Paneles frontales esculpidos en color carmesí artesanal con marco crema
    for (const px of [-0.68, 0, 0.68]) {
      const panelFrame = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.44, 0.045), creamMoldingMat);
      panelFrame.position.set(px, 0.42, 0.49);
      const panelInlay = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.055), crimsonBakeryMat);
      panelInlay.position.set(px, 0.42, 0.496);
      vitrine.add(panelFrame, panelInlay);
    }

    // Encimera de mármol luminoso con ribete dorado
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.08, 1.06), marbleMat);
    shelf.position.y = 0.84;
    shelf.receiveShadow = true;
    const brassEdge = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.032, 1.08), brassMat);
    brassEdge.position.y = 0.805;
    vitrine.add(shelf, brassEdge);

    // Charolas cerámicas limpias en la base para resaltar los panes
    for (const sx of [-0.65, 0, 0.65]) {
      const trayPlatter = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.024, 0.68), porcelainMat);
      trayPlatter.position.set(sx, 0.892, 0.02);
      trayPlatter.receiveShadow = true;
      vitrine.add(trayPlatter);
    }

    // Bandeja intermedia luminosa con borde dorado
    const midTray = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.042, 0.62), porcelainMat);
    midTray.position.set(0, 1.15, -0.08);
    const midBrass = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.028, 0.045), brassMat);
    midBrass.position.set(0, 1.15, 0.235);
    vitrine.add(midTray, midBrass);

    // Postes limpios en crema/latón para una lectura isométrica brillante
    for (const sx of [-1.03, 1.03]) {
      for (const sz of [-0.45, 0.45]) {
        const outerPost = new THREE.Mesh(
          new THREE.BoxGeometry(0.058, 0.66, 0.058),
          creamMoldingMat,
        );
        outerPost.position.set(sx, 1.19, sz);
        const brassBead = new THREE.Mesh(
          new THREE.CylinderGeometry(0.02, 0.02, 0.66, 8),
          brassMat,
        );
        brassBead.position.set(sx * 0.985, 1.19, sz * 0.975);
        vitrine.add(outerPost, brassBead);
      }
    }
    const topCanopyRim = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.06, 1.0),
      creamMoldingMat,
    );
    topCanopyRim.position.set(0, 1.52, 0);
    const topBrassFillet = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.028, 0.94), brassMat);
    topBrassFillet.position.set(0, 1.49, 0);
    const frontMidMullion = new THREE.Mesh(
      new THREE.BoxGeometry(0.032, 0.61, 0.032),
      brassMat,
    );
    frontMidMullion.position.set(0, 1.19, 0.455);
    const botGlassTrim = new THREE.Mesh(
      new THREE.BoxGeometry(2.14, 0.03, 0.94),
      brassMat,
    );
    botGlassTrim.position.set(0, 0.89, 0);
    vitrine.add(topCanopyRim, topBrassFillet, frontMidMullion, botGlassTrim);

    // Barras LED interiores cálidas
    const ledUpper = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.032, 0.06), warmLedMat);
    ledUpper.position.set(0, 1.46, 0.26);
    const ledMid = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.025, 0.045), warmLedMat);
    ledMid.position.set(0, 1.12, 0.16);
    vitrine.add(ledUpper, ledMid);

    // Etiquetas de precio limpias con acento dorado frente a cada sección
    for (const sx of [-0.65, 0, 0.65]) {
      const tagCard = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.095, 0.022), darkWoodMat);
      tagCard.position.set(sx, 0.93, 0.41);
      tagCard.rotation.x = -0.35;
      const tagFace = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.055, 0.026), porcelainMat);
      tagFace.position.set(sx, 0.935, 0.415);
      tagFace.rotation.x = -0.35;
      vitrine.add(tagCard, tagFace);
    }

    // Cubierta de cristal limpio y transparente
    const glassHood = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.61, 0.88), glassMat);
    glassHood.position.y = 1.19;
    glassHood.renderOrder = 5;
    const frontGlassSheen = new THREE.Mesh(new THREE.PlaneGeometry(2.02, 0.56), glassSheenMat);
    frontGlassSheen.position.set(0, 1.19, 0.452);
    frontGlassSheen.renderOrder = 6;
    vitrine.add(glassHood, frontGlassSheen);

    // Panes 3D apilados físicamente en pirámide sobre charolas (crecen y se vacían con el stock real)
    dc.items.forEach((prodId, slotIdx) => {
      const colSlot = slotIdx % 3;
      const shelfTier = Math.floor(slotIdx / 3);
      const sideX = (colSlot - 1) * 0.65;
      const baseShelfY = shelfTier === 0 ? 0.905 : 1.175;
      const stackOffsets: Array<[number, number, number, number]> =
        dc.items.length > 3
          ? [
              [-0.12, 0.0, 0.14, 0.08],
              [0.12, 0.0, 0.14, -0.08],
              [-0.12, 0.0, -0.14, -0.12],
              [0.12, 0.0, -0.14, 0.12],
              [-0.04, 0.115, 0.02, 0.16],
              [0.05, 0.21, -0.02, -0.14],
            ]
          : [
              [-0.12, 0.0, 0.15, 0.1],
              [0.12, 0.0, 0.15, -0.1],
              [-0.12, 0.0, -0.14, -0.1],
              [0.12, 0.0, -0.14, 0.1],
              [0.0, 0.115, 0.02, 0.06],
              [0.0, 0.21, -0.02, -0.08],
            ];
      for (let b = 0; b < stackOffsets.length; b++) {
        const [ox, oy, oz, rot] = stackOffsets[b];
        const bread = createBreadPiece(prodId);
        bread.scale.setScalar(b >= 4 ? 0.94 : 1.02);
        bread.position.set(sideX + ox, baseShelfY + oy, oz);
        bread.rotation.y = rot;
        bread.userData.displayProductId = prodId;
        bread.userData.displaySlotIdx = b;
        vitrine.add(bread);
        if (dispIdx === 0) {
          displayBreadMeshes[prodId].push(bread);
        } else {
          if (!secondaryDisplayBreadMeshes[prodId]) {
            secondaryDisplayBreadMeshes[prodId] = [];
          }
          secondaryDisplayBreadMeshes[prodId]!.push(bread);
        }
      }
    });

    tagStation(vitrine, 'display', clickTargets);
    if (dispIdx === 0) {
      tagShopItem(vitrine, 'machArtisanDisplay', shopItemClickTargets);
      tagMovable(vitrine, 'machArtisanDisplay', movableClickTargets);
    } else {
      tagMovable(vitrine, 'station_display_1', movableClickTargets);
      vitrine.visible = false;
    }
    displayGroups.push(vitrine);
    scene.add(vitrine);
  });

  // 5. Mostrador de Atención Isométrico (estilo recepción tycoon carmesí/crema + caja moderna + timbre)
  const counter = new THREE.Group();
  counter.position.set(2.75, 0, 0.75);
  addFurnitureShadow(counter, 2.38, 1.42);

  const counterPlinth = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.11, 0.94), darkWoodMat);
  counterPlinth.position.y = 0.055;
  const counterBody = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.86, 0.98), crimsonBakeryMat);
  counterBody.position.y = 0.5;
  counterBody.castShadow = true;
  counterBody.receiveShadow = true;
  // Franja horizontal blanca limpia y paneles en relieve como en el mostrador de referencia
  const counterWhiteStripe = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.075, 1.02), porcelainMat);
  counterWhiteStripe.position.y = 0.78;
  const counterLowStripe = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.055, 1.01), creamMoldingMat);
  counterLowStripe.position.y = 0.18;
  const counterFrame = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.44, 0.045), creamMoldingMat);
  counterFrame.position.set(0, 0.47, 0.49);
  const counterPanel = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.34, 0.055), oakMat);
  counterPanel.position.set(0, 0.47, 0.496);
  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.09, 1.08), marbleMat);
  counterTop.position.y = 0.97;
  counterTop.castShadow = true;
  counterTop.receiveShadow = true;
  const counterBrass = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.032, 1.1), brassMat);
  counterBrass.position.y = 0.925;

  // Caja registradora / terminal TPV estilizada con pantalla luminosa turquesa y timbre de servicio
  const posStand = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.15, 0.42), creamMoldingMat);
  posStand.position.set(0, 1.09, 0.02);
  posStand.castShadow = true;
  const posNeck = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, 0.12), ironMat);
  posNeck.position.set(0, 1.24, -0.05);
  const posMonitor = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.3, 0.1), creamMoldingMat);
  posMonitor.position.set(0, 1.38, -0.04);
  posMonitor.rotation.x = -0.14;
  posMonitor.castShadow = true;
  const posScreenMat = new THREE.MeshStandardMaterial({
    color: 0x2dd4bf,
    emissive: 0x14b8a6,
    emissiveIntensity: 0.65,
    roughness: 0.2,
  });
  const posScreen = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.03), posScreenMat);
  posScreen.position.set(0, 1.38, 0.01);
  posScreen.rotation.x = -0.14;

  // Timbre dorado de atención + bolsas kraft apiladas + maceta vibrante
  const serviceBellBase = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.078, 0.024, 12), ironMat);
  serviceBellBase.position.set(0.38, 1.03, 0.24);
  const serviceBellDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
    brassMat,
  );
  serviceBellDome.position.set(0.38, 1.04, 0.24);

  const bagMat = new THREE.MeshStandardMaterial({ color: 0xe3b374, roughness: 0.78 });
  const bags = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 0.24), bagMat);
  bags.position.set(-0.64, 1.09, 0.1);
  bags.castShadow = true;
  const bagRibbon = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.04, 0.25), crimsonBakeryMat);
  bagRibbon.position.set(-0.64, 1.12, 0.1);
  const counterMiniPlant = createDecorativePottedPlant(0.38, 0xf24b59);
  counterMiniPlant.position.set(0.7, 1.01, 0.08);

  // Bandeja de mostrador con especialidades y piezas listas para entregar (visible en tiempo real)
  const counterPastryMeshes: THREE.Object3D[] = [];
  const counterTrayPlatter = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.026, 0.44),
    porcelainMat,
  );
  counterTrayPlatter.position.set(-0.36, 1.028, 0.25);
  counterTrayPlatter.receiveShadow = true;
  const counterTrayRim = new THREE.Mesh(
    new THREE.BoxGeometry(0.59, 0.016, 0.47),
    brassMat,
  );
  counterTrayRim.position.set(-0.36, 1.019, 0.25);

  const counterShowcaseSpecs: Array<{
    kind: CoreProductId | 'choco_bun' | 'pretzel' | 'concha';
    ox: number;
    oz: number;
    rot: number;
  }> = [
    { kind: 'croissant', ox: -0.5, oz: 0.16, rot: 0.14 },
    { kind: 'choco_bun', ox: -0.36, oz: 0.16, rot: -0.1 },
    { kind: 'pretzel', ox: -0.22, oz: 0.16, rot: 0.18 },
    { kind: 'concha', ox: -0.5, oz: 0.34, rot: -0.15 },
    { kind: 'brioche', ox: -0.36, oz: 0.34, rot: 0.08 },
    { kind: 'tarta', ox: -0.22, oz: 0.34, rot: -0.12 },
  ];
  const chocoBunMat = new THREE.MeshStandardMaterial({ color: 0x5c2f18, roughness: 0.36 });
  const chocoDrizzleMat = new THREE.MeshStandardMaterial({ color: 0x3b1a09, roughness: 0.24 });
  const pretzelMat = new THREE.MeshStandardMaterial({ color: 0xc57428, roughness: 0.42 });
  const conchaCrustMat = new THREE.MeshStandardMaterial({ color: 0xffd7ba, roughness: 0.48 });

  counterShowcaseSpecs.forEach((spec) => {
    let piece: THREE.Group;
    if (spec.kind === 'choco_bun') {
      piece = new THREE.Group();
      const bun = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.12), BREAD_SHARED_MATS.croissantPastry);
      bun.position.y = 0.04;
      bun.castShadow = true;
      const top = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.025, 0.1), chocoBunMat);
      top.position.y = 0.086;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.014, 0.045), chocoDrizzleMat);
      bar.position.y = 0.1;
      piece.add(bun, top, bar);
    } else if (spec.kind === 'pretzel') {
      piece = new THREE.Group();
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.022, 7, 14), pretzelMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.024;
      ring.castShadow = true;
      const knot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.024, 0.028), pretzelMat);
      knot.position.y = 0.032;
      knot.rotation.y = 0.4;
      const salt = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.012, 0.02), porcelainMat);
      salt.position.set(0.03, 0.048, 0.03);
      piece.add(ring, knot, salt);
    } else if (spec.kind === 'concha') {
      piece = new THREE.Group();
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.082, 10, 8), BREAD_SHARED_MATS.briocheBody);
      bun.scale.set(1.08, 0.72, 1.08);
      bun.position.y = 0.048;
      bun.castShadow = true;
      const shell = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), conchaCrustMat);
      shell.scale.set(1.06, 0.5, 1.06);
      shell.position.y = 0.078;
      piece.add(bun, shell);
    } else {
      piece = createBreadPiece(spec.kind);
      piece.scale.setScalar(0.56);
    }
    piece.position.set(spec.ox, 1.042, spec.oz);
    piece.rotation.y = spec.rot;
    piece.visible = false;
    counter.add(piece);
    counterPastryMeshes.push(piece);
  });

  counter.add(
    counterPlinth,
    counterBody,
    counterWhiteStripe,
    counterLowStripe,
    counterFrame,
    counterPanel,
    counterTop,
    counterBrass,
    posStand,
    posNeck,
    posMonitor,
    posScreen,
    serviceBellBase,
    serviceBellDome,
    bags,
    bagRibbon,
    counterMiniPlant,
    counterTrayRim,
    counterTrayPlatter,
  );

  tagStation(counter, 'register', clickTargets);
  tagMovable(counter, 'station_register', movableClickTargets);
  scene.add(counter);

  // 6. Almacén y Estantería Limpia de Sacos de Harina
  const rack = new THREE.Group();
  rack.position.set(BAKERY_LAYOUT.flourRack.x, 0, BAKERY_LAYOUT.flourRack.z);
  addFurnitureShadow(rack, 1.56, 2.52);

  const pallet = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.12, 2.22), oakMat);
  pallet.position.y = 0.06;
  pallet.castShadow = true;
  pallet.receiveShadow = true;
  rack.add(pallet);

  for (const pz of [-0.98, 0.98]) {
    for (const px of [-0.52, 0.52]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.085, 1.68, 0.085), darkWoodMat);
      post.position.set(px, 0.84, pz);
      post.castShadow = true;
      rack.add(post);
    }
  }
  const midShelf = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.065, 2.08), oakMat);
  midShelf.position.y = 0.95;
  midShelf.receiveShadow = true;
  const topCap = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.065, 2.12), creamMoldingMat);
  topCap.position.y = 1.66;
  rack.add(midShelf, topCap);

  const sackMat = new THREE.MeshStandardMaterial({ color: 0xfff3db, roughness: 0.78 });
  const tieMat = new THREE.MeshStandardMaterial({ color: 0xd9383c, roughness: 0.55 });
  const flourSackMeshes: THREE.Object3D[] = [];

  for (let s = 0; s < 8; s++) {
    const sackGroup = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.245, 12, 10), sackMat);
    body.scale.set(1.02, 1.15, 0.86);
    body.position.y = 0.22;
    body.castShadow = true;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.105, 0.13, 8), sackMat);
    neck.position.y = 0.48;
    const ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.017, 6, 12), tieMat);
    ribbon.rotation.x = Math.PI / 2;
    ribbon.position.y = 0.45;
    sackGroup.add(body, neck, ribbon);

    const row = Math.floor(s / 4);
    const idx = s % 4;
    sackGroup.position.set(
      idx % 2 === 0 ? -0.24 : 0.24,
      row === 0 ? 0.12 : 0.985,
      idx < 2 ? -0.48 : 0.48,
    );
    rack.add(sackGroup);
    flourSackMeshes.push(sackGroup);
  }

  tagStation(rack, 'flour', clickTargets);
  tagMovable(rack, 'station_flour', movableClickTargets);
  scene.add(rack);

  // 7. Mesas de Café Estilo Tycoon Isométrico con Mantel Crema + Cubremantel Carmesí y Sillas Acolchadas
  const extraTables: THREE.Group[] = [];
  const tableGroups: THREE.Group[] = [];
  const tablePositions = [
    { x: 4.15, z: 3.1 },
    { x: -4.15, z: 3.1 },
    { x: 4.35, z: 1.4 },
  ];

  tablePositions.forEach((tp, idx) => {
    const tableGroup = new THREE.Group();
    tableGroup.position.set(tp.x, 0, tp.z);
    addFurnitureShadow(tableGroup, 1.72, 1.38);

    // Base sólida + mantel crema drapeado + cubremantel rojo vibrante (directamente inspirado en la referencia)
    const legBase = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.28, 0.06, 12), darkWoodMat);
    legBase.position.y = 0.03;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.64, 10), darkWoodMat);
    pole.position.y = 0.35;
    const clothSkirt = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.46, 0.84), creamClothMat);
    clothSkirt.position.y = 0.5;
    clothSkirt.castShadow = true;
    clothSkirt.receiveShadow = true;
    const redOverlay = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.14, 0.88), crimsonBakeryMat);
    redOverlay.position.y = 0.68;
    redOverlay.castShadow = true;
    redOverlay.receiveShadow = true;
    const tableTopTrim = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.025, 0.82), creamClothMat);
    tableTopTrim.position.y = 0.745;

    // Vajilla limpia: plato de porcelana, mini croissant dorado, taza y jarrita/florero turquesa
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.022, 14), porcelainMat);
    plate.position.set(-0.14, 0.768, 0.1);
    const miniPastry = createBreadPiece('croissant');
    miniPastry.scale.setScalar(0.45);
    miniPastry.position.set(-0.14, 0.778, 0.1);

    const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.065, 0.015, 12), porcelainMat);
    saucer.position.set(0.18, 0.764, 0.12);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.04, 0.075, 10), porcelainMat);
    cup.position.set(0.18, 0.805, 0.12);

    const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.052, 0.13, 10), mintAccentMat);
    vase.position.set(0.04, 0.82, -0.16);
    const vaseFlower = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), coralAccentMat);
    vaseFlower.position.set(0.04, 0.915, -0.16);

    // Silla acolchada roja vibrante a juego (mantiene posición exacta de asiento x = ±0.65)
    const chairSide = idx === 1 ? 1 : -1;
    const cx = chairSide * 0.65;
    const bx = chairSide * 0.81;
    const chairSeatBase = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 0.38), darkWoodMat);
    chairSeatBase.position.set(cx, 0.42, 0);
    chairSeatBase.castShadow = true;
    const chairCushion = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.36), crimsonBakeryMat);
    chairCushion.position.set(cx, 0.48, 0);
    chairCushion.castShadow = true;
    const chairBack = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.46, 0.36), crimsonBakeryMat);
    chairBack.position.set(bx, 0.69, 0);
    chairBack.castShadow = true;
    const chairBackTrim = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.38), creamMoldingMat);
    chairBackTrim.position.set(bx, 0.92, 0);
    for (const lx of [-0.14, 0.14]) {
      for (const lz of [-0.14, 0.14]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.02, 0.4, 6), darkWoodMat);
        leg.position.set(cx + lx, 0.2, lz);
        tableGroup.add(leg);
      }
    }

    tableGroup.add(
      legBase,
      pole,
      clothSkirt,
      redOverlay,
      tableTopTrim,
      plate,
      miniPastry,
      saucer,
      cup,
      vase,
      vaseFlower,
      chairSeatBase,
      chairCushion,
      chairBack,
      chairBackTrim,
    );
    tagStation(tableGroup, 'seating', clickTargets);
    if (idx === 0) {
      tagShopItem(tableGroup, 'objCafeTable', shopItemClickTargets);
      tagMovable(tableGroup, 'objCafeTable', movableClickTargets);
    } else {
      const tableMovableId: MovableObjectId = idx === 1 ? 'station_table_1' : 'station_table_2';
      tagMovable(tableGroup, tableMovableId, movableClickTargets);
    }
    tableGroups.push(tableGroup);
    scene.add(tableGroup);

    if (idx > 0) {
      tableGroup.visible = false;
      extraTables.push(tableGroup);
    }
  });

  // 8. Personal 3D Estilizado Artesanal (siluetas esculpidas cohesivas, cero bloques rígidos)
  const staffShoeMat = CHAR_SHOE_DARK_MAT;
  const staffBeltMat = CHAR_LEATHER_BELT_MAT;
  const staffButtonMat = CHAR_BRASS_MAT;

  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x2f3645, roughness: 0.74 });
  const bakerApronMat = new THREE.MeshStandardMaterial({ color: 0xfffdf9, roughness: 0.66 });
  const bakerBibTintMat = new THREE.MeshStandardMaterial({ color: 0xf7efe2, roughness: 0.72 });
  const bakerHatMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
  const bakerScarfMat = new THREE.MeshStandardMaterial({ color: 0xd93b48, roughness: 0.56 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf5c8a4, roughness: 0.52 });
  const bakerHairMat = new THREE.MeshStandardMaterial({ color: 0x4b2f1d, roughness: 0.72 });

  // Maestro Panadero: filipina esculpida cruzada, delantal curvo, pañoleta carmesí, mangas arremangadas y toque francés
  const bakerGroup = new THREE.Group();
  const bakerShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.84, 0.84),
    new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, depthWrite: false }),
  );
  bakerShadow.rotation.x = -Math.PI / 2;
  bakerShadow.position.y = 0.025;

  const { leftLeg: bakerLeftLeg, rightLeg: bakerRightLeg } = buildStylizedLegs(
    pantsMat,
    staffShoeMat,
    CHAR_SOLE_CREAM_MAT,
  );

  const bakerTorso = new THREE.Mesh(CHAR_TORSO_TUNIC_GEO, bakerApronMat);
  bakerTorso.position.y = 0.45;
  bakerTorso.castShadow = true;

  const bakerApronWrap = new THREE.Mesh(CHAR_APRON_FULL_GEO, bakerBibTintMat);
  bakerApronWrap.position.y = 0.445;

  const bakerBelt = new THREE.Mesh(CHAR_BELT_GEO, bakerScarfMat);
  bakerBelt.position.y = 0.67;

  const bakerButtons: THREE.Mesh[] = [];
  for (const bx of [-0.055, 0.055]) {
    for (const by of [0.76, 0.84, 0.91]) {
      const btn = new THREE.Mesh(CHAR_BUTTON_GEO, staffButtonMat);
      btn.position.set(bx, by, 0.162);
      bakerButtons.push(btn);
    }
  }

  const bakerScarfRing = new THREE.Mesh(CHAR_SCARF_RING_GEO, bakerScarfMat);
  bakerScarfRing.position.set(0, 0.99, 0.005);
  const bakerScarfTail = new THREE.Mesh(CHAR_SCARF_TAIL_GEO, bakerScarfMat);
  bakerScarfTail.position.set(0.032, 0.935, 0.142);
  bakerScarfTail.rotation.z = -0.25;
  bakerScarfTail.rotation.x = -0.2;

  const bakerHeadGroup = buildStylizedHead({
    skinMat,
    browMat: bakerHairMat,
    expression: 'warm',
    mustache: true,
    blush: true,
  });
  bakerHeadGroup.position.y = 1.155;

  const bakerHairBack = new THREE.Mesh(CHAR_HAIR_BACK_GEO, bakerHairMat);
  bakerHairBack.position.set(0, 0.015, -0.072);
  bakerHairBack.scale.set(0.92, 0.72, 0.85);
  const bakerHairL = new THREE.Mesh(CHAR_HAIR_SIDE_LOCK_GEO, bakerHairMat);
  bakerHairL.position.set(-0.132, 0.03, -0.015);
  bakerHairL.scale.set(0.75, 0.56, 0.78);
  const bakerHairR = bakerHairL.clone();
  bakerHairR.position.x = 0.132;
  bakerHeadGroup.add(bakerHairBack, bakerHairL, bakerHairR);

  // Toque francés esculpido (LatheGeometry + banda carmesí + corona esponjosa)
  const bakerToque = new THREE.Mesh(CHAR_TOQUE_GEO, bakerHatMat);
  bakerToque.position.set(0, 0.108, -0.01);
  bakerToque.rotation.x = -0.08;
  bakerToque.castShadow = true;
  const bakerHatRibbonMat = bakerScarfMat.clone();
  const bakerHatRibbon = new THREE.Mesh(CHAR_HAT_RIBBON_GEO, bakerHatRibbonMat);
  bakerHatRibbon.position.set(0, 0.135, -0.008);
  bakerHatRibbon.scale.set(0.94, 0.78, 0.96);
  const bakerPuffL = new THREE.Mesh(CHAR_HAIR_PUFF_GEO, bakerHatMat);
  bakerPuffL.position.set(-0.105, 0.36, -0.02);
  bakerPuffL.scale.setScalar(1.38);
  const bakerPuffR = bakerPuffL.clone();
  bakerPuffR.position.x = 0.105;
  const bakerPuffTop = new THREE.Mesh(CHAR_HAIR_PUFF_GEO, bakerHatMat);
  bakerPuffTop.position.set(0, 0.405, -0.025);
  bakerPuffTop.scale.setScalar(1.52);
  bakerHeadGroup.add(bakerToque, bakerHatRibbon, bakerPuffL, bakerPuffR, bakerPuffTop);

  const { leftArm: bakerLeftArm, rightArm: bakerRightArm } = buildStylizedArms(
    bakerApronMat,
    skinMat,
    { rolledSleeves: true, cuffMat: bakerBibTintMat, shoulderX: 0.22, shoulderY: 0.91 },
  );

  const bakerTrayGroup = new THREE.Group();
  bakerTrayGroup.position.set(0, 0.74, 0.31);
  const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.03, 16), oakMat);
  tray.scale.set(1.1, 1.0, 0.76);
  const trayRim = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.014, 6, 18), brassMat);
  trayRim.rotation.x = Math.PI / 2;
  trayRim.scale.set(1.1, 0.76, 1.0);
  trayRim.position.y = 0.008;
  bakerTrayGroup.add(tray, trayRim);
  const bakerTrayStackMeshes: THREE.Object3D[] = [];
  const bakerStackSpecs: Array<{ prod: CoreProductId; x: number; y: number; z: number }> = [
    { prod: 'croissant', x: -0.09, y: 0.025, z: 0.02 },
    { prod: 'brioche', x: 0.09, y: 0.025, z: -0.02 },
    { prod: 'baguette', x: 0, y: 0.135, z: 0 },
    { prod: 'canela', x: -0.06, y: 0.235, z: 0.01 },
    { prod: 'hogaza', x: 0.05, y: 0.33, z: -0.01 },
  ];
  for (let i = 0; i < bakerStackSpecs.length; i++) {
    const sp = bakerStackSpecs[i];
    const loaf = createBreadPiece(sp.prod);
    loaf.scale.setScalar(0.76);
    loaf.position.set(sp.x, sp.y, sp.z);
    loaf.rotation.y = (i % 2 === 0 ? 1 : -1) * 0.16;
    loaf.visible = i < 2;
    bakerTrayGroup.add(loaf);
    bakerTrayStackMeshes.push(loaf);
  }

  // Aura orbital dorada 3D para skins VIP con partículas (p. ej. Chef Imperial)
  const bakerVipAuraGroup = new THREE.Group();
  bakerVipAuraGroup.position.set(0, 1.05, 0);
  const vipSparkMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.5,
    roughness: 0.15,
    metalness: 0.85,
  });
  const vipSparkGeo = new THREE.OctahedronGeometry(0.042, 0);
  for (let spIdx = 0; spIdx < 8; spIdx++) {
    const angle = (spIdx / 8) * Math.PI * 2;
    const spark = new THREE.Mesh(vipSparkGeo, vipSparkMat);
    spark.position.set(
      Math.cos(angle) * 0.44,
      Math.sin(spIdx * 1.4) * 0.28,
      Math.sin(angle) * 0.44,
    );
    bakerVipAuraGroup.add(spark);
  }
  bakerVipAuraGroup.visible = false;

  bakerGroup.add(
    bakerShadow,
    bakerLeftLeg,
    bakerRightLeg,
    bakerTorso,
    bakerApronWrap,
    bakerBelt,
    ...bakerButtons,
    bakerScarfRing,
    bakerScarfTail,
    bakerHeadGroup,
    bakerLeftArm,
    bakerRightArm,
    bakerTrayGroup,
    bakerVipAuraGroup,
  );
  bakerGroup.visible = false;
  scene.add(bakerGroup);

  // Asistente PanBot en caja (autómata espresso retro-boutique de porcelana curva y latón)
  const panBotGroup = new THREE.Group();
  panBotGroup.position.set(BAKERY_LAYOUT.cashierSpot.x, 0, BAKERY_LAYOUT.cashierSpot.z);
  const botShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.78, 0.78),
    new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, depthWrite: false }),
  );
  botShadow.rotation.x = -Math.PI / 2;
  botShadow.position.y = 0.025;

  const panBotHeadMat = new THREE.MeshStandardMaterial({
    color: 0xfff8eb,
    roughness: 0.22,
    metalness: 0.12,
  });
  const panBotBodyMat = new THREE.MeshStandardMaterial({
    color: 0xd96638,
    roughness: 0.3,
    metalness: 0.36,
  });
  const panBotAntennaTip = new THREE.MeshStandardMaterial({
    color: 0x38e8f5,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.15,
    roughness: 0.15,
  });

  // Base curva de latón y goma deslizante
  const botBaseGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.001, 0.0),
      new THREE.Vector2(0.18, 0.0),
      new THREE.Vector2(0.225, 0.06),
      new THREE.Vector2(0.21, 0.14),
      new THREE.Vector2(0.14, 0.21),
    ],
    16,
  );
  const botWheel = new THREE.Mesh(botBaseGeo, ironMat);
  botWheel.castShadow = true;

  const botWaistRing = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.02, 8, 16), brassMat);
  botWaistRing.rotation.x = Math.PI / 2;
  botWaistRing.position.y = 0.215;

  // Chasis tipo gota esmaltada (retro-espresso)
  const botBodyGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.14, 0.21),
      new THREE.Vector2(0.215, 0.32),
      new THREE.Vector2(0.235, 0.5),
      new THREE.Vector2(0.215, 0.68),
      new THREE.Vector2(0.165, 0.78),
      new THREE.Vector2(0.1, 0.81),
    ],
    16,
  );
  const botBody = new THREE.Mesh(botBodyGeo, panBotBodyMat);
  botBody.scale.set(1.04, 1.0, 0.92);
  botBody.castShadow = true;

  const botChestMedallion = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 14, 10),
    panBotHeadMat,
  );
  botChestMedallion.scale.set(1.08, 0.95, 0.35);
  botChestMedallion.position.set(0, 0.51, 0.195);

  const botChestRim = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.014, 6, 16), brassMat);
  botChestRim.position.set(0, 0.51, 0.21);
  botChestRim.scale.set(1.05, 0.94, 1.0);

  const botBowTie = buildStylizedBowTie(crimsonBakeryMat);
  botBowTie.position.set(0, 0.72, 0.195);
  botBowTie.scale.setScalar(1.3);

  const panBotHeadGroup = new THREE.Group();
  panBotHeadGroup.position.y = 0.99;

  const botNeckCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.105, 0.08, 12), brassMat);
  botNeckCollar.position.y = -0.15;

  const botHead = new THREE.Mesh(new THREE.SphereGeometry(0.195, 16, 12), panBotHeadMat);
  botHead.scale.set(1.06, 0.88, 0.94);
  botHead.castShadow = true;

  const botEarL = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.064, 0.05, 12), brassMat);
  botEarL.rotation.z = Math.PI / 2;
  botEarL.position.set(-0.21, 0, 0);
  const botEarR = botEarL.clone();
  botEarR.position.x = 0.21;

  // Visor curvo de cristal oscuro con ojos LED expresivos
  const visorFrame = new THREE.Mesh(
    new THREE.CylinderGeometry(0.192, 0.192, 0.125, 16, 1, false, -Math.PI * 0.34, Math.PI * 0.68),
    ironMat,
  );
  visorFrame.scale.set(1.06, 1.0, 0.94);
  visorFrame.position.set(0, 0.005, 0.01);

  const botEyeL = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), panBotAntennaTip);
  botEyeL.scale.set(0.95, 1.25, 0.5);
  botEyeL.position.set(-0.068, 0.012, 0.184);
  const botEyeR = botEyeL.clone();
  botEyeR.position.x = 0.068;

  const botSmile = new THREE.Mesh(
    new THREE.TorusGeometry(0.03, 0.007, 6, 10, Math.PI * 0.72),
    panBotAntennaTip,
  );
  botSmile.position.set(0, -0.015, 0.186);
  botSmile.rotation.z = Math.PI + Math.PI * 0.14;

  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.022, 0.16, 8), brassMat);
  antenna.position.y = 0.225;
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 8), panBotAntennaTip);
  bulb.position.y = 0.325;

  panBotHeadGroup.add(
    botNeckCollar,
    botHead,
    botEarL,
    botEarR,
    visorFrame,
    botEyeL,
    botEyeR,
    botSmile,
    antenna,
    bulb,
  );

  const makeBotArm = (side: -1 | 1): THREE.Group => {
    const grp = new THREE.Group();
    grp.position.set(side * 0.255, 0.69, 0);
    const joint = new THREE.Mesh(CHAR_SHOULDER_GEO, brassMat);
    const tube = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.15, 5, 10), panBotBodyMat);
    tube.position.y = -0.115;
    tube.castShadow = true;
    const mitt = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), brassMat);
    mitt.position.y = -0.245;
    grp.add(joint, tube, mitt);
    return grp;
  };
  const panBotLeftArm = makeBotArm(-1);
  const panBotRightArm = makeBotArm(1);

  panBotGroup.add(
    botShadow,
    botWheel,
    botWaistRing,
    botBody,
    botChestMedallion,
    botChestRim,
    botBowTie,
    panBotHeadGroup,
    panBotLeftArm,
    panBotRightArm,
  );
  panBotGroup.visible = false;
  scene.add(panBotGroup);

  // Mesero de Salón NPC (chaleco entallado, delantal bistró burdeos, moño esculpido y charola plateada)
  const serverGroup = new THREE.Group();
  const serverShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.8, 0.8),
    new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, depthWrite: false }),
  );
  serverShadow.rotation.x = -Math.PI / 2;
  serverShadow.position.y = 0.025;

  const serverVestMat = new THREE.MeshStandardMaterial({ color: 0x242838, roughness: 0.68 });
  const serverShirtMat = CHAR_CREAM_SHIRT_MAT;
  const serverHairMat = new THREE.MeshStandardMaterial({ color: 0x261a14, roughness: 0.72 });
  const serverTrayMat = new THREE.MeshStandardMaterial({
    color: 0xe6e8ec,
    roughness: 0.2,
    metalness: 0.72,
  });

  const { leftLeg: serverLeftLeg, rightLeg: serverRightLeg } = buildStylizedLegs(
    pantsMat,
    staffShoeMat,
    CHAR_SOLE_CREAM_MAT,
  );

  const serverTorso = new THREE.Mesh(CHAR_TORSO_SLIM_GEO, serverVestMat);
  serverTorso.position.y = 0.45;
  serverTorso.castShadow = true;

  const serverShirtCollar = new THREE.Mesh(CHAR_COLLAR_V_GEO, serverShirtMat);
  serverShirtCollar.position.set(0, 0.925, 0.115);
  serverShirtCollar.rotation.x = Math.PI;

  const serverApronWrap = new THREE.Mesh(CHAR_APRON_WAIST_GEO, crimsonBakeryMat);
  serverApronWrap.position.y = 0.445;

  const serverBelt = new THREE.Mesh(CHAR_BELT_GEO, crimsonBakeryMat);
  serverBelt.position.y = 0.695;

  const serverBowTie = buildStylizedBowTie(crimsonBakeryMat);
  serverBowTie.position.set(0, 0.96, 0.135);

  const serverNameBadge = new THREE.Mesh(CHAR_BUTTON_GEO, staffButtonMat);
  serverNameBadge.scale.set(2.2, 1.15, 0.7);
  serverNameBadge.position.set(-0.085, 0.85, 0.145);

  const serverHeadGroup = buildStylizedHead({
    skinMat,
    browMat: serverHairMat,
    expression: 'warm',
    blush: true,
  });
  serverHeadGroup.position.y = 1.15;
  addStylizedHair(serverHeadGroup, serverHairMat, crimsonBakeryMat, 2);

  const { leftArm: serverLeftArm, rightArm: serverRightArm } = buildStylizedArms(
    serverShirtMat,
    skinMat,
    { cuffMat: serverVestMat, shoulderX: 0.21, shoulderY: 0.905 },
  );

  const serverTrayGroup = new THREE.Group();
  serverTrayGroup.position.set(0.18, 0.91, 0.29);
  const sTrayPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.185, 0.024, 16), serverTrayMat);
  const sTrayRim = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.011, 6, 16), brassMat);
  sTrayRim.rotation.x = Math.PI / 2;
  sTrayRim.position.y = 0.01;
  const sTrayPastry = createBreadPiece('croissant');
  sTrayPastry.scale.setScalar(0.58);
  sTrayPastry.position.set(-0.05, 0.022, 0);
  const sTraySaucer = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.052, 0.014, 12), porcelainMat);
  sTraySaucer.position.set(0.085, 0.018, 0.03);
  const sTrayCup = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.036, 0.088, 12), porcelainMat);
  sTrayCup.position.set(0.085, 0.062, 0.03);
  serverTrayGroup.add(sTrayPlate, sTrayRim, sTrayPastry, sTraySaucer, sTrayCup);

  serverGroup.add(
    serverShadow,
    serverLeftLeg,
    serverRightLeg,
    serverTorso,
    serverShirtCollar,
    serverApronWrap,
    serverBelt,
    serverBowTie,
    serverNameBadge,
    serverHeadGroup,
    serverLeftArm,
    serverRightArm,
    serverTrayGroup,
  );
  serverGroup.visible = false;
  scene.add(serverGroup);

  // Personal de Aseo NPC (casaca turquesa esculpida, gorra curva y escoba artesanal)
  const cleanerGroup = new THREE.Group();
  const cleanerShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.8, 0.8),
    new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, depthWrite: false }),
  );
  cleanerShadow.rotation.x = -Math.PI / 2;
  cleanerShadow.position.y = 0.025;

  const cleanerApronMat = new THREE.MeshStandardMaterial({ color: 0x16a89a, roughness: 0.66 });
  const cleanerShirtMat = new THREE.MeshStandardMaterial({ color: 0xf4fffd, roughness: 0.68 });
  const cleanerHairMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.72 });

  const { leftLeg: cleanerLeftLeg, rightLeg: cleanerRightLeg } = buildStylizedLegs(
    pantsMat,
    staffShoeMat,
    CHAR_SOLE_CREAM_MAT,
  );

  const cleanerTorso = new THREE.Mesh(CHAR_TORSO_TUNIC_GEO, cleanerShirtMat);
  cleanerTorso.position.y = 0.45;
  cleanerTorso.castShadow = true;

  const cleanerSmock = new THREE.Mesh(CHAR_APRON_FULL_GEO, cleanerApronMat);
  cleanerSmock.position.y = 0.445;

  const cleanerBelt = new THREE.Mesh(CHAR_BELT_GEO, cleanerApronMat);
  cleanerBelt.position.y = 0.68;

  const cleanerCollar = new THREE.Mesh(CHAR_SCARF_RING_GEO, cleanerShirtMat);
  cleanerCollar.position.set(0, 0.985, 0);
  cleanerCollar.scale.set(0.95, 0.72, 0.95);

  const cleanerHeadGroup = buildStylizedHead({
    skinMat,
    browMat: cleanerHairMat,
    expression: 'warm',
    blush: true,
  });
  cleanerHeadGroup.position.y = 1.15;

  const cleanerHairBack = new THREE.Mesh(CHAR_HAIR_BACK_GEO, cleanerHairMat);
  cleanerHairBack.position.set(0, -0.015, -0.078);
  cleanerHairBack.scale.set(0.88, 0.85, 0.85);
  const cleanerCapCrown = new THREE.Mesh(CHAR_CAP_CROWN_GEO, cleanerApronMat);
  cleanerCapCrown.position.set(0, 0.055, -0.005);
  const cleanerCapVisor = new THREE.Mesh(CHAR_CAP_VISOR_GEO, cleanerApronMat);
  cleanerCapVisor.position.set(0, 0.088, 0.085);
  cleanerCapVisor.rotation.x = 0.08;
  const cleanerCapBand = new THREE.Mesh(CHAR_HAT_RIBBON_GEO, cleanerShirtMat);
  cleanerCapBand.position.set(0, 0.072, -0.004);
  cleanerCapBand.scale.set(1.02, 0.65, 1.04);
  cleanerHeadGroup.add(cleanerHairBack, cleanerCapCrown, cleanerCapVisor, cleanerCapBand);

  const { leftArm: cleanerLeftArm, rightArm: cleanerRightArm } = buildStylizedArms(
    cleanerShirtMat,
    skinMat,
    { rolledSleeves: true, cuffMat: cleanerApronMat, shoulderX: 0.215, shoulderY: 0.905 },
  );

  const cleanerBroomGroup = new THREE.Group();
  cleanerBroomGroup.position.set(0.18, 0.65, 0.24);
  cleanerBroomGroup.rotation.x = 0.32;
  const broomHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.025, 1.18, 8), oakMat);
  const broomCap = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), crimsonBakeryMat);
  broomCap.position.y = 0.59;
  const broomCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.092, 0.09, 10), crimsonBakeryMat);
  broomCollar.position.y = -0.46;
  broomCollar.scale.set(1.3, 1.0, 0.72);
  const broomStrawMat = new THREE.MeshStandardMaterial({ color: 0xeec452, roughness: 0.82 });
  const broomHead = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.22, 12), broomStrawMat);
  broomHead.position.y = -0.57;
  broomHead.scale.set(1.18, 1.0, 0.52);
  cleanerBroomGroup.add(broomHandle, broomCap, broomCollar, broomHead);

  cleanerGroup.add(
    cleanerShadow,
    cleanerLeftLeg,
    cleanerRightLeg,
    cleanerTorso,
    cleanerSmock,
    cleanerBelt,
    cleanerCollar,
    cleanerHeadGroup,
    cleanerLeftArm,
    cleanerRightArm,
    cleanerBroomGroup,
  );
  cleanerGroup.visible = false;
  scene.add(cleanerGroup);

  // Barista / Encargado de Cafetería NPC (camisa crema, mandil espresso de cuero, boina parisina y taza latte)
  const baristaGroup = new THREE.Group();
  const baristaShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.8, 0.8),
    new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, depthWrite: false }),
  );
  baristaShadow.rotation.x = -Math.PI / 2;
  baristaShadow.position.y = 0.025;

  const baristaApronMat = new THREE.MeshStandardMaterial({ color: 0x6b361c, roughness: 0.48 });
  const baristaShirtMat = new THREE.MeshStandardMaterial({ color: 0xfff5de, roughness: 0.72 });
  const baristaCapMat = new THREE.MeshStandardMaterial({ color: 0x3b1e10, roughness: 0.64 });
  const baristaCupMat = new THREE.MeshStandardMaterial({ color: 0xfffdf9, roughness: 0.22 });
  const baristaCremaMat = new THREE.MeshStandardMaterial({ color: 0xc68642, roughness: 0.42 });

  const { leftLeg: baristaLeftLeg, rightLeg: baristaRightLeg } = buildStylizedLegs(
    pantsMat,
    staffBeltMat,
    CHAR_SOLE_CREAM_MAT,
  );

  const baristaTorso = new THREE.Mesh(CHAR_TORSO_SLIM_GEO, baristaShirtMat);
  baristaTorso.position.y = 0.45;
  baristaTorso.castShadow = true;

  const baristaApron = new THREE.Mesh(CHAR_APRON_FULL_GEO, baristaApronMat);
  baristaApron.position.y = 0.445;

  const baristaBelt = new THREE.Mesh(CHAR_BELT_GEO, staffBeltMat);
  baristaBelt.position.y = 0.675;

  const baristaRivetL = new THREE.Mesh(CHAR_BUTTON_GEO, staffButtonMat);
  baristaRivetL.position.set(-0.088, 0.875, 0.145);
  const baristaRivetR = baristaRivetL.clone();
  baristaRivetR.position.x = 0.088;

  const baristaHeadGroup = buildStylizedHead({
    skinMat,
    browMat: baristaCapMat,
    expression: 'warm',
    blush: true,
  });
  baristaHeadGroup.position.y = 1.15;

  const baristaHairDome = new THREE.Mesh(CHAR_HAIR_DOME_GEO, baristaCapMat);
  baristaHairDome.position.set(0, 0.02, -0.01);
  const baristaLockL = new THREE.Mesh(CHAR_HAIR_SIDE_LOCK_GEO, baristaCapMat);
  baristaLockL.position.set(-0.132, -0.01, -0.01);
  baristaLockL.scale.setScalar(0.8);
  const baristaLockR = baristaLockL.clone();
  baristaLockR.position.x = 0.132;
  const baristaBeret = new THREE.Mesh(CHAR_BERET_GEO, baristaCapMat);
  baristaBeret.position.set(0.02, 0.118, -0.01);
  baristaBeret.rotation.z = -0.2;
  baristaBeret.rotation.x = -0.1;
  const baristaBeretStem = new THREE.Mesh(CHAR_BUTTON_GEO, baristaCapMat);
  baristaBeretStem.position.set(0.045, 0.242, -0.025);
  baristaHeadGroup.add(baristaHairDome, baristaLockL, baristaLockR, baristaBeret, baristaBeretStem);

  const { leftArm: baristaLeftArm, rightArm: baristaRightArm } = buildStylizedArms(
    baristaShirtMat,
    skinMat,
    { rolledSleeves: true, cuffMat: baristaApronMat, shoulderX: 0.21, shoulderY: 0.905 },
  );

  const bEspressoCup = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.04, 0.095, 12), baristaCupMat);
  bEspressoCup.position.set(0, -0.285, 0.092);
  const bCupHandle = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.008, 6, 10), baristaCupMat);
  bCupHandle.position.set(0.052, -0.285, 0.092);
  const bCupFoam = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 6), baristaCremaMat);
  bCupFoam.scale.set(1.0, 0.32, 1.0);
  bCupFoam.position.set(0, -0.238, 0.092);
  baristaRightArm.add(bEspressoCup, bCupHandle, bCupFoam);

  baristaGroup.add(
    baristaShadow,
    baristaLeftLeg,
    baristaRightLeg,
    baristaTorso,
    baristaApron,
    baristaBelt,
    baristaRivetL,
    baristaRivetR,
    baristaHeadGroup,
    baristaLeftArm,
    baristaRightArm,
  );
  baristaGroup.visible = false;
  scene.add(baristaGroup);

  // Promotor Exterior con Botarga (4 estilos esculpidos intercambiables, clicable en escena)
  const promoterGroup = new THREE.Group();
  const promoterShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.92, 0.92),
    new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, depthWrite: false }),
  );
  promoterShadow.rotation.x = -Math.PI / 2;
  promoterShadow.position.y = 0.025;

  const { leftLeg: promoterLegL, rightLeg: promoterLegR } = buildStylizedLegs(
    pantsMat,
    staffShoeMat,
    CHAR_SOLE_CREAM_MAT,
  );
  const { leftArm: promoterLeftArm, rightArm: promoterRightArm } = buildStylizedArms(
    bakerScarfMat,
    skinMat,
    { cuffMat: brassMat, shoulderX: 0.28, shoulderY: 0.91 },
  );

  // Variante 1: Promotor Clásico con pizarra artesanal redondeada
  const promoClassic = new THREE.Group();
  const pcTorso = new THREE.Mesh(CHAR_TORSO_COAT_GEO, bakerScarfMat);
  pcTorso.position.y = 0.45;
  pcTorso.castShadow = true;
  const pcBelt = new THREE.Mesh(CHAR_BELT_GEO, brassMat);
  pcBelt.position.y = 0.68;
  const pcHeadGrp = buildStylizedHead({
    skinMat,
    browMat: bakerHairMat,
    expression: 'warm',
    blush: true,
  });
  pcHeadGrp.position.y = 1.15;
  const pcCapCrown = new THREE.Mesh(CHAR_CAP_CROWN_GEO, brassMat);
  pcCapCrown.position.set(0, 0.055, -0.005);
  const pcCapVisor = new THREE.Mesh(CHAR_CAP_VISOR_GEO, bakerScarfMat);
  pcCapVisor.position.set(0, 0.088, 0.085);
  pcHeadGrp.add(pcCapCrown, pcCapVisor);

  const promoBoardMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.78 });
  const pcBoardFrame = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.04, 16), oakMat);
  pcBoardFrame.rotation.x = Math.PI / 2;
  pcBoardFrame.scale.set(0.95, 1.0, 1.04);
  pcBoardFrame.position.set(0, 0.76, 0.225);
  const pcBoardFront = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.235, 0.046, 16), promoBoardMat);
  pcBoardFront.rotation.x = Math.PI / 2;
  pcBoardFront.scale.set(0.95, 1.0, 1.04);
  pcBoardFront.position.set(0, 0.76, 0.232);
  const pcBoardChalk = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.012, 6, 12), CHAR_CREAM_SHIRT_MAT);
  pcBoardChalk.position.set(0, 0.78, 0.258);
  promoClassic.add(pcTorso, pcBelt, pcHeadGrp, pcBoardFrame, pcBoardFront, pcBoardChalk);

  // Variante 2: Botarga Taza Café (silueta curva de porcelana con espuma batida y rostro expresivo)
  const promoCoffee = new THREE.Group();
  const coffeeCupMat = new THREE.MeshStandardMaterial({ color: 0xfff8eb, roughness: 0.3 });
  const coffeeSleeveMat = new THREE.MeshStandardMaterial({ color: 0x8c3f18, roughness: 0.68 });
  const coffeeCremaMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.34 });
  const cupBody = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.255, 0.76, 18), coffeeCupMat);
  cupBody.position.y = 0.83;
  cupBody.castShadow = true;
  const cupRim = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.028, 8, 18), coffeeCupMat);
  cupRim.rotation.x = Math.PI / 2;
  cupRim.position.y = 1.21;
  const cupSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.325, 0.292, 0.3, 18), coffeeSleeveMat);
  cupSleeve.position.y = 0.8;
  const cupCrema = new THREE.Mesh(
    new THREE.SphereGeometry(0.33, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
    coffeeCremaMat,
  );
  cupCrema.position.y = 1.21;
  const cupSwirl = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.16, 10), coffeeCremaMat);
  cupSwirl.position.set(0.02, 1.54, 0);
  cupSwirl.rotation.z = -0.18;
  promoCoffee.add(cupBody, cupRim, cupSleeve, cupCrema, cupSwirl);
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(CHAR_EYE_GEO, CHAR_EYE_MAT);
    eye.scale.setScalar(1.55);
    eye.position.set(side * 0.1, 1.05, 0.315);
    const shine = new THREE.Mesh(CHAR_EYE_SHINE_GEO, CHAR_EYE_SHINE_MAT);
    shine.scale.setScalar(1.5);
    shine.position.set(side * 0.1 + 0.012, 1.064, 0.332);
    const cheek = new THREE.Mesh(CHAR_CHEEK_GEO, CHAR_BLUSH_MAT);
    cheek.scale.setScalar(1.45);
    cheek.position.set(side * 0.165, 1.0, 0.285);
    promoCoffee.add(eye, shine, cheek);
  }
  const cupSmile = new THREE.Mesh(CHAR_SMILE_GEO, CHAR_SMILE_MAT);
  cupSmile.scale.setScalar(1.55);
  cupSmile.position.set(0, 0.99, 0.32);
  cupSmile.rotation.z = Math.PI + Math.PI * 0.14;
  promoCoffee.add(cupSmile);
  promoCoffee.visible = false;

  // Variante 3: Botarga Bollo Brioche Dorado (esculpido con copete glaseado y cara simpática)
  const promoBread = new THREE.Group();
  const breadSuitMat = new THREE.MeshStandardMaterial({ color: 0xeb9b2d, roughness: 0.42 });
  const breadCrownMat = new THREE.MeshStandardMaterial({ color: 0xffdf8e, roughness: 0.52 });
  const bunBody = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 12), breadSuitMat);
  bunBody.scale.set(1.06, 1.08, 0.95);
  bunBody.position.y = 0.85;
  bunBody.castShadow = true;
  const bunTopKnot = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), breadCrownMat);
  bunTopKnot.scale.set(1.08, 0.85, 1.08);
  bunTopKnot.position.set(0, 1.31, 0);
  const bunCollar = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.045, 8, 14), breadCrownMat);
  bunCollar.rotation.x = Math.PI / 2;
  bunCollar.position.y = 1.2;
  promoBread.add(bunBody, bunTopKnot, bunCollar);
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(CHAR_EYE_GEO, CHAR_EYE_MAT);
    eye.scale.setScalar(1.55);
    eye.position.set(side * 0.105, 0.96, 0.345);
    const shine = new THREE.Mesh(CHAR_EYE_SHINE_GEO, CHAR_EYE_SHINE_MAT);
    shine.scale.setScalar(1.5);
    shine.position.set(side * 0.105 + 0.012, 0.974, 0.362);
    const cheek = new THREE.Mesh(CHAR_CHEEK_GEO, CHAR_BLUSH_MAT);
    cheek.scale.setScalar(1.45);
    cheek.position.set(side * 0.175, 0.91, 0.315);
    promoBread.add(eye, shine, cheek);
  }
  const bunSmile = new THREE.Mesh(CHAR_SMILE_GEO, CHAR_SMILE_MAT);
  bunSmile.scale.setScalar(1.55);
  bunSmile.position.set(0, 0.9, 0.352);
  bunSmile.rotation.z = Math.PI + Math.PI * 0.14;
  promoBread.add(bunSmile);
  promoBread.visible = false;

  // Variante 4: Uniforme de Temporada Festiva (levita elegante con charreteras, shako y estandarte)
  const promoSeasonal = new THREE.Group();
  const festRedMat = new THREE.MeshStandardMaterial({ color: 0xd93545, roughness: 0.56 });
  const festGoldMat = CHAR_BRASS_MAT;
  const fCoat = new THREE.Mesh(CHAR_TORSO_COAT_GEO, festRedMat);
  fCoat.position.y = 0.45;
  fCoat.scale.set(1.06, 1.06, 1.06);
  fCoat.castShadow = true;
  const fBelt = new THREE.Mesh(CHAR_BELT_GEO, festGoldMat);
  fBelt.position.y = 0.7;
  const fEpL = new THREE.Mesh(CHAR_EPAULETTE_GEO, festGoldMat);
  fEpL.position.set(-0.18, 0.985, 0);
  const fEpR = fEpL.clone();
  fEpR.position.x = 0.18;
  const fHeadGrp = buildStylizedHead({
    skinMat,
    browMat: bakerHairMat,
    expression: 'warm',
    mustache: true,
    blush: true,
  });
  fHeadGrp.position.y = 1.18;
  const fHat = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.15, 0.22, 14), festRedMat);
  fHat.position.y = 0.21;
  const fHatBand = new THREE.Mesh(CHAR_HAT_RIBBON_GEO, festGoldMat);
  fHatBand.position.y = 0.12;
  const fPlume = new THREE.Mesh(CHAR_FEATHER_GEO, festGoldMat);
  fPlume.scale.setScalar(1.4);
  fPlume.position.set(0, 0.37, 0.04);
  fHeadGrp.add(fHat, fHatBand, fPlume);
  const fFlagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 1.28, 8), festGoldMat);
  fFlagPole.position.set(-0.34, 1.05, 0.12);
  const fFlagFinial = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), festGoldMat);
  fFlagFinial.position.set(-0.34, 1.7, 0.12);
  const fFlagBanner = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.36, 4), festGoldMat);
  fFlagBanner.rotation.z = Math.PI / 2;
  fFlagBanner.scale.set(1.0, 1.0, 0.18);
  fFlagBanner.position.set(-0.52, 1.54, 0.12);
  promoSeasonal.add(fCoat, fBelt, fEpL, fEpR, fHeadGrp, fFlagPole, fFlagFinial, fFlagBanner);
  promoSeasonal.visible = false;

  const promoterVariantGroups: Record<PromoterSkinId, THREE.Group> = {
    classic_flyer: promoClassic,
    coffee_mascot: promoCoffee,
    bread_mascot: promoBread,
    seasonal_uniform: promoSeasonal,
  };

  promoterGroup.add(
    promoterShadow,
    promoterLegL,
    promoterLegR,
    promoterLeftArm,
    promoterRightArm,
    promoClassic,
    promoCoffee,
    promoBread,
    promoSeasonal,
  );
  promoterGroup.visible = false;
  promoterGroup.userData.isPromoterNpc = true;
  promoterGroup.traverse((ch) => {
    ch.userData.isPromoterNpc = true;
  });
  scene.add(promoterGroup);

  // Velador / Guardia Nocturno NPC (patrulla nocturna 21:00–05:00, uniforme azul marino esculpido y linterna)
  const nightGuardGroup = new THREE.Group();
  const guardShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.82, 0.82),
    new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, depthWrite: false }),
  );
  guardShadow.rotation.x = -Math.PI / 2;
  guardShadow.position.y = 0.025;

  const guardNavyMat = new THREE.MeshStandardMaterial({ color: 0x1d3f6e, roughness: 0.66 });
  const guardDarkPantsMat = new THREE.MeshStandardMaterial({ color: 0x161d2b, roughness: 0.76 });
  const guardGoldMat = CHAR_BRASS_MAT;
  const nightGuardFlashlightMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfde047,
    emissiveIntensity: 1.4,
  });

  const { leftLeg: nightGuardLeftLeg, rightLeg: nightGuardRightLeg } = buildStylizedLegs(
    guardDarkPantsMat,
    staffShoeMat,
    guardDarkPantsMat,
  );

  const guardTorso = new THREE.Mesh(CHAR_TORSO_TUNIC_GEO, guardNavyMat);
  guardTorso.position.y = 0.45;
  guardTorso.castShadow = true;

  const guardBelt = new THREE.Mesh(CHAR_BELT_GEO, guardDarkPantsMat);
  guardBelt.position.y = 0.66;
  const guardBuckle = new THREE.Mesh(CHAR_BUTTON_GEO, guardGoldMat);
  guardBuckle.scale.set(2.4, 1.8, 1.0);
  guardBuckle.position.set(0, 0.66, 0.152);

  const guardEpL = new THREE.Mesh(CHAR_EPAULETTE_GEO, guardGoldMat);
  guardEpL.position.set(-0.165, 0.96, 0);
  const guardEpR = guardEpL.clone();
  guardEpR.position.x = 0.165;

  const guardBadge = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.016, 6), guardGoldMat);
  guardBadge.rotation.x = Math.PI / 2;
  guardBadge.position.set(0.09, 0.85, 0.155);

  const guardHeadGrp = buildStylizedHead({
    skinMat,
    browMat: guardDarkPantsMat,
    expression: 'focused',
    mustache: true,
    blush: false,
  });
  guardHeadGrp.position.y = 1.15;

  const guardCapCrown = new THREE.Mesh(CHAR_CAP_CROWN_GEO, guardNavyMat);
  guardCapCrown.position.set(0, 0.062, -0.005);
  guardCapCrown.scale.set(1.06, 1.15, 1.06);
  const guardCapBand = new THREE.Mesh(CHAR_HAT_RIBBON_GEO, guardGoldMat);
  guardCapBand.position.set(0, 0.072, -0.005);
  guardCapBand.scale.set(1.03, 0.72, 1.04);
  const guardCapVisor = new THREE.Mesh(CHAR_CAP_VISOR_GEO, guardDarkPantsMat);
  guardCapVisor.position.set(0, 0.082, 0.088);
  const guardCapCrest = new THREE.Mesh(CHAR_BUTTON_GEO, guardGoldMat);
  guardCapCrest.scale.setScalar(1.35);
  guardCapCrest.position.set(0, 0.132, 0.155);
  guardHeadGrp.add(guardCapCrown, guardCapBand, guardCapVisor, guardCapCrest);

  const { leftArm: nightGuardLeftArm, rightArm: nightGuardRightArm } = buildStylizedArms(
    guardNavyMat,
    skinMat,
    { cuffMat: guardGoldMat, shoulderX: 0.218, shoulderY: 0.905 },
  );

  // Linterna sostenida limpiamente en la mano derecha
  const flashlightBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.026, 0.21, 10),
    guardDarkPantsMat,
  );
  flashlightBody.rotation.x = Math.PI / 2;
  flashlightBody.position.set(0, -0.275, 0.11);
  const flashlightLens = new THREE.Mesh(
    new THREE.SphereGeometry(0.036, 10, 8),
    nightGuardFlashlightMat,
  );
  flashlightLens.position.set(0, -0.275, 0.22);
  const flashlightBeam = new THREE.Mesh(
    new THREE.ConeGeometry(0.24, 0.92, 12, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  flashlightBeam.rotation.x = -Math.PI / 2;
  flashlightBeam.position.set(0, -0.285, 0.67);
  nightGuardRightArm.add(flashlightBody, flashlightLens, flashlightBeam);

  nightGuardGroup.add(
    guardShadow,
    nightGuardLeftLeg,
    nightGuardRightLeg,
    guardTorso,
    guardBelt,
    guardBuckle,
    guardEpL,
    guardEpR,
    guardBadge,
    guardHeadGrp,
    nightGuardLeftArm,
    nightGuardRightArm,
  );
  nightGuardGroup.visible = false;
  scene.add(nightGuardGroup);

  // Ladrón Nocturno 3D (postura encorvada sigilosa, suéter a rayas, antifaz curvo, saco y baliza carmesí de alerta)
  const thiefGroup = new THREE.Group();
  const thiefShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.8, 0.8),
    new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, depthWrite: false }),
  );
  thiefShadow.rotation.x = -Math.PI / 2;
  thiefShadow.position.y = 0.025;

  const thiefClothMat = new THREE.MeshStandardMaterial({ color: 0x1c1f28, roughness: 0.78 });
  const thiefStripeMat = new THREE.MeshStandardMaterial({ color: 0xe8ecf2, roughness: 0.72 });
  const thiefMaskMat = new THREE.MeshStandardMaterial({ color: 0x121318, roughness: 0.45 });
  const thiefSackMat = new THREE.MeshStandardMaterial({ color: 0xb98a5f, roughness: 0.86 });
  const thiefAlertRedMat = new THREE.MeshStandardMaterial({
    color: 0xff2b44,
    emissive: 0xef1b34,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });

  const { leftLeg: thiefLeftLeg, rightLeg: thiefRightLeg } = buildStylizedLegs(
    thiefClothMat,
    thiefMaskMat,
    thiefStripeMat,
  );

  const thiefBodyPivot = new THREE.Group();
  thiefBodyPivot.position.y = 0.45;
  thiefBodyPivot.rotation.x = 0.14; // Inclinación sigilosa característica

  const thiefTorso = new THREE.Mesh(CHAR_TORSO_SLIM_GEO, thiefClothMat);
  thiefTorso.castShadow = true;

  // Franjas curvas ceñidas al suéter
  const thiefStripeA = new THREE.Mesh(CHAR_BELT_GEO, thiefStripeMat);
  thiefStripeA.position.y = 0.34;
  thiefStripeA.scale.set(1.06, 1.35, 1.04);
  const thiefStripeB = new THREE.Mesh(CHAR_BELT_GEO, thiefStripeMat);
  thiefStripeB.position.y = 0.21;
  thiefStripeB.scale.set(0.96, 1.3, 0.96);

  const thiefHeadGroup = buildStylizedHead({
    skinMat,
    browMat: thiefClothMat,
    expression: 'sneaky',
    blush: false,
  });
  thiefHeadGroup.position.y = 0.695;

  // Antifaz curvo que abraza el rostro sin tapar ojos
  const thiefMask = new THREE.Mesh(
    new THREE.CylinderGeometry(0.158, 0.158, 0.068, 14, 1, false, -Math.PI * 0.38, Math.PI * 0.76),
    thiefMaskMat,
  );
  thiefMask.scale.set(0.95, 1.0, 0.96);
  thiefMask.position.set(0, 0.012, 0.008);

  // Gorro tejido ajustado
  const thiefBeanie = new THREE.Mesh(CHAR_BEANIE_GEO, thiefClothMat);
  thiefBeanie.position.set(0, 0.065, -0.016);
  thiefBeanie.rotation.x = -0.14;
  thiefHeadGroup.add(thiefMask, thiefBeanie);

  const { leftArm: thiefLeftArm, rightArm: thiefRightArm } = buildStylizedArms(
    thiefClothMat,
    thiefMaskMat,
    { cuffMat: thiefStripeMat, shoulderX: 0.21, shoulderY: 0.45 },
  );

  // Saco de botín abultado con atadura y monedas asomando
  const thiefSackGroup = new THREE.Group();
  thiefSackGroup.position.set(-0.22, 0.36, -0.16);
  thiefSackGroup.rotation.z = 0.25;
  const thiefSackBag = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10), thiefSackMat);
  thiefSackBag.scale.set(0.96, 1.18, 0.92);
  thiefSackBag.castShadow = true;
  const thiefSackNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.045, 0.12, 10), thiefSackMat);
  thiefSackNeck.position.y = 0.24;
  const thiefSackTie = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.014, 6, 10), staffBeltMat);
  thiefSackTie.rotation.x = Math.PI / 2;
  thiefSackTie.position.y = 0.195;
  const thiefCoinGlint = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), CHAR_BRASS_MAT);
  thiefCoinGlint.position.set(0.02, 0.285, 0.01);
  thiefSackGroup.add(thiefSackBag, thiefSackNeck, thiefSackTie, thiefCoinGlint);

  thiefBodyPivot.add(
    thiefTorso,
    thiefStripeA,
    thiefStripeB,
    thiefHeadGroup,
    thiefLeftArm,
    thiefRightArm,
    thiefSackGroup,
  );

  // Baliza limpia de alerta de robo (diamante carmesí + aro) legible al instante en vista isométrica y x1
  const thiefAlertBeacon = new THREE.Group();
  thiefAlertBeacon.position.set(0, 1.82, 0);
  const alertGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.115, 0), thiefAlertRedMat);
  alertGem.scale.set(0.9, 1.3, 0.9);
  const alertRing = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.018, 6, 16), thiefAlertRedMat);
  alertRing.rotation.x = Math.PI / 2;
  thiefAlertBeacon.add(alertGem, alertRing);

  thiefGroup.add(
    thiefShadow,
    thiefLeftLeg,
    thiefRightLeg,
    thiefBodyPivot,
    thiefAlertBeacon,
  );
  thiefGroup.visible = false;
  scene.add(thiefGroup);

  // 9. Entorno urbano rediseñado: edificios vecinos, casas acogedoras, aceras, faroles y árboles
  // Materiales compartidos con texturas PBR artesanales (tejas de barro, estuco suave, follaje natural)
  const pastelRoofMat = new THREE.MeshStandardMaterial({
    color: 0xf4a07c,
    map: clayRoofTex,
    normalMap: clayRoofNormalTex,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.72,
    metalness: 0.03,
  });
  const pastelSlateRoofMat = new THREE.MeshStandardMaterial({
    color: 0x6f94ae,
    map: clayRoofTex,
    normalMap: clayRoofNormalTex,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: 0.68,
    metalness: 0.06,
  });
  const creamTrimMat = new THREE.MeshStandardMaterial({ color: 0xf9f0df, roughness: 0.58 });
  const cityShutterMat = new THREE.MeshStandardMaterial({ color: 0x3b6d7c, roughness: 0.65 });
  const cityTrimMat = new THREE.MeshStandardMaterial({ color: 0xf6ebd8, roughness: 0.62 });
  const chimneyBrickMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: brickTex,
    normalMap: brickNormalTex,
    normalScale: new THREE.Vector2(0.65, 0.65),
    roughness: 0.82,
  });
  const flowerBlossomMatA = new THREE.MeshStandardMaterial({ color: 0xf06b5c, roughness: 0.55 });
  const flowerBlossomMatB = new THREE.MeshStandardMaterial({ color: 0xf5c443, roughness: 0.55 });
  const warmWindowMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: warmInteriorWinTex,
    emissiveMap: warmInteriorWinTex,
    emissive: 0xffb342,
    emissiveIntensity: 0.95,
    roughness: 0.2,
  });
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfff5d4,
    emissive: 0xffc448,
    emissiveIntensity: 2.2,
  });
  const lampPoolTex = createRadialLightPoolTexture();
  const lampPoolMat = new THREE.MeshBasicMaterial({
    map: lampPoolTex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6f4728, roughness: 0.86 });
  const treeCrownMat = new THREE.MeshStandardMaterial({ color: 0x5d9d54, roughness: 0.78 });

  const neighborWallMats: THREE.MeshStandardMaterial[] = [];

  // Geometrías arquitectónicas reutilizables para ventanas con doble marco, parteluces, bisel y cristal con reflejo
  const sharedWinOuterFrameGeo = new THREE.BoxGeometry(1.0, 1.06, 0.06);
  const sharedWinFrameGeo = new THREE.BoxGeometry(0.92, 0.98, 0.09);
  const sharedWinInnerBezelGeo = new THREE.BoxGeometry(0.8, 0.86, 0.1);
  const sharedWinPaneGeo = new THREE.BoxGeometry(0.72, 0.78, 0.11);
  const sharedWinSheenGeo = new THREE.PlaneGeometry(0.7, 0.76);
  const sharedWinMullionVGeo = new THREE.BoxGeometry(0.045, 0.8, 0.125);
  const sharedWinMullionHGeo = new THREE.BoxGeometry(0.74, 0.045, 0.125);
  const sharedWinLintelGeo = new THREE.BoxGeometry(1.04, 0.09, 0.14);
  const sharedWinSillGeo = new THREE.BoxGeometry(1.06, 0.075, 0.16);
  const sharedShutterGeo = new THREE.BoxGeometry(0.22, 0.94, 0.06);
  const sharedFlowerBoxGeo = new THREE.BoxGeometry(0.96, 0.16, 0.2);
  const sharedFlowerFoliageGeo = new THREE.BoxGeometry(0.88, 0.14, 0.16);
  const sharedFlowerDotGeo = new THREE.SphereGeometry(0.055, 6, 6);
  const sharedChimneyBodyGeo = new THREE.BoxGeometry(0.46, 0.92, 0.46);
  const sharedChimneyCapGeo = new THREE.BoxGeometry(0.56, 0.1, 0.56);
  const sharedBalconyRailGeo = new THREE.BoxGeometry(1.18, 0.34, 0.14);
  const sharedHouseDoorGeo = new THREE.BoxGeometry(0.88, 1.72, 0.1);
  const sharedDoorStepGeo = new THREE.BoxGeometry(1.16, 0.14, 0.36);

  function addWindowWithShuttersAndFlowerBox(
    parent: THREE.Group,
    wx: number,
    wy: number,
    wz: number,
    withFlowers = true,
    flowerAlt = false,
  ) {
    const winOuter = new THREE.Mesh(sharedWinOuterFrameGeo, cityTrimMat);
    winOuter.position.set(wx, wy, wz - 0.005);
    const winFrame = new THREE.Mesh(sharedWinFrameGeo, windowFrameWoodMat);
    winFrame.position.set(wx, wy, wz);
    const winBezel = new THREE.Mesh(sharedWinInnerBezelGeo, windowMetalTrimMat);
    winBezel.position.set(wx, wy, wz + 0.004);
    const pane = new THREE.Mesh(sharedWinPaneGeo, warmWindowMat);
    pane.position.set(wx, wy, wz + 0.012);
    const sheen = new THREE.Mesh(sharedWinSheenGeo, glassSheenMat);
    sheen.position.set(wx, wy, wz + 0.07);
    const mullionV = new THREE.Mesh(sharedWinMullionVGeo, windowFrameWoodMat);
    mullionV.position.set(wx, wy, wz + 0.015);
    const mullionH = new THREE.Mesh(sharedWinMullionHGeo, windowFrameWoodMat);
    mullionH.position.set(wx, wy + 0.04, wz + 0.015);
    const lintel = new THREE.Mesh(sharedWinLintelGeo, terracottaTrimMat);
    lintel.position.set(wx, wy + 0.52, wz + 0.02);
    const sill = new THREE.Mesh(sharedWinSillGeo, cityTrimMat);
    sill.position.set(wx, wy - 0.5, wz + 0.03);
    const shutterL = new THREE.Mesh(sharedShutterGeo, cityShutterMat);
    shutterL.position.set(wx - 0.58, wy, wz + 0.01);
    const shutterR = new THREE.Mesh(sharedShutterGeo, cityShutterMat);
    shutterR.position.set(wx + 0.58, wy, wz + 0.01);
    parent.add(
      winOuter,
      winFrame,
      winBezel,
      pane,
      sheen,
      mullionV,
      mullionH,
      lintel,
      sill,
      shutterL,
      shutterR,
    );

    if (withFlowers) {
      const fBox = new THREE.Mesh(sharedFlowerBoxGeo, oakMat);
      fBox.position.set(wx, wy - 0.59, wz + 0.09);
      const fGreen = new THREE.Mesh(sharedFlowerFoliageGeo, treeCrownMat);
      fGreen.position.set(wx, wy - 0.49, wz + 0.09);
      const flA = new THREE.Mesh(
        sharedFlowerDotGeo,
        flowerAlt ? flowerBlossomMatB : flowerBlossomMatA,
      );
      flA.position.set(wx - 0.22, wy - 0.41, wz + 0.13);
      const flB = new THREE.Mesh(
        sharedFlowerDotGeo,
        flowerAlt ? flowerBlossomMatA : flowerBlossomMatB,
      );
      flB.position.set(wx + 0.22, wy - 0.41, wz + 0.13);
      parent.add(fBox, fGreen, flA, flB);
    }
  }

  function addRoofChimney(parent: THREE.Group, cx: number, cy: number, cz: number) {
    const chim = new THREE.Mesh(sharedChimneyBodyGeo, chimneyBrickMat);
    chim.position.set(cx, cy, cz);
    const cap = new THREE.Mesh(sharedChimneyCapGeo, cityTrimMat);
    cap.position.set(cx, cy + 0.48, cz);
    parent.add(chim, cap);
  }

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
    rotY?: number;
  }) {
    const shop = new THREE.Group();
    shop.position.set(opts.x, 0, opts.z);
    if (opts.rotY) shop.rotation.y = opts.rotY;

    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(opts.width + 0.18, 0.55, opts.depth + 0.18),
      cityTrimMat,
    );
    plinth.position.y = 0.275;
    plinth.receiveShadow = true;
    shop.add(plinth);

    const wallMat = new THREE.MeshStandardMaterial({
      color: opts.wallColor,
      map: stuccoTex,
      normalMap: stuccoNormalTex,
      normalScale: new THREE.Vector2(0.32, 0.32),
      roughness: 0.82,
    });
    neighborWallMats.push(wallMat);
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(opts.width, opts.height, opts.depth),
      wallMat,
    );
    body.position.y = opts.height / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    shop.add(body);

    const midBelt = new THREE.Mesh(
      new THREE.BoxGeometry(opts.width + 0.14, 0.1, opts.depth + 0.14),
      cityTrimMat,
    );
    midBelt.position.y = 2.28;
    shop.add(midBelt);

    const cornice = new THREE.Mesh(
      new THREE.BoxGeometry(opts.width + 0.28, 0.18, opts.depth + 0.28),
      cityTrimMat,
    );
    cornice.position.y = opts.height + 0.06;
    shop.add(cornice);

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(Math.max(opts.width, opts.depth) * 0.72, 1.38, 4),
      opts.roofMat,
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.y = opts.height + 0.8;
    roof.castShadow = true;
    shop.add(roof);

    addRoofChimney(shop, opts.width * 0.26, opts.height + 0.82, -opts.depth * 0.18);

    const frontZ = opts.depth / 2 + 0.03;
    const shopWindowOuter = new THREE.Mesh(
      new THREE.BoxGeometry(opts.width * 0.59, 1.5, 0.05),
      cityTrimMat,
    );
    shopWindowOuter.position.set(-opts.width * 0.14, 1.18, frontZ - 0.02);
    const shopWindowFrame = new THREE.Mesh(
      new THREE.BoxGeometry(opts.width * 0.55, 1.42, 0.08),
      windowFrameWoodMat,
    );
    shopWindowFrame.position.set(-opts.width * 0.14, 1.18, frontZ - 0.005);
    const shopWindowBezel = new THREE.Mesh(
      new THREE.BoxGeometry(opts.width * 0.51, 1.34, 0.09),
      windowMetalTrimMat,
    );
    shopWindowBezel.position.set(-opts.width * 0.14, 1.18, frontZ);
    const shopWindow = new THREE.Mesh(
      new THREE.BoxGeometry(opts.width * 0.47, 1.26, 0.1),
      warmWindowMat,
    );
    shopWindow.position.set(-opts.width * 0.14, 1.18, frontZ + 0.01);
    const shopWindowSheen = new THREE.Mesh(
      new THREE.PlaneGeometry(opts.width * 0.45, 1.22),
      glassSheenMat,
    );
    shopWindowSheen.position.set(-opts.width * 0.14, 1.18, frontZ + 0.068);
    const shopWindowSill = new THREE.Mesh(
      new THREE.BoxGeometry(opts.width * 0.61, 0.08, 0.16),
      terracottaTrimMat,
    );
    shopWindowSill.position.set(-opts.width * 0.14, 0.44, frontZ + 0.03);
    const shopWinMullionV = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 1.3, 0.11),
      windowFrameWoodMat,
    );
    shopWinMullionV.position.set(-opts.width * 0.14, 1.18, frontZ + 0.015);
    const shopWinTransom = new THREE.Mesh(
      new THREE.BoxGeometry(opts.width * 0.5, 0.05, 0.11),
      windowFrameWoodMat,
    );
    shopWinTransom.position.set(-opts.width * 0.14, 1.54, frontZ + 0.015);
    shop.add(
      shopWindowOuter,
      shopWindowFrame,
      shopWindowBezel,
      shopWindow,
      shopWindowSheen,
      shopWindowSill,
      shopWinMullionV,
      shopWinTransom,
    );

    const doorFrame = new THREE.Mesh(sharedHouseDoorGeo, darkWoodMat);
    doorFrame.position.set(opts.width * 0.28, 0.92, frontZ);
    const doorStep = new THREE.Mesh(sharedDoorStepGeo, creamTrimMat);
    doorStep.position.set(opts.width * 0.28, 0.08, frontZ + 0.12);
    shop.add(doorFrame, doorStep);

    for (const [wIdx, wx] of [-opts.width * 0.24, opts.width * 0.24].entries()) {
      addWindowWithShuttersAndFlowerBox(
        shop,
        wx,
        opts.height - 0.82,
        frontZ,
        true,
        wIdx % 2 === 1,
      );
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

  /**
   * Construye una casa vecinal acogedora de 1.5 a 2 pisos con techo a cuatro aguas,
   * buhardilla/chimenea, contraventanas pintadas y jardineras floridas.
   * Reutiliza geometrías compartidas y se adapta automáticamente a la paleta de la ciudad actual.
   */
  function buildCozyNeighborhoodHouse(opts: {
    x: number;
    z: number;
    width: number;
    depth: number;
    height: number;
    wallColor: number;
    roofMat: THREE.Material;
    rotY?: number;
    hasBalcony?: boolean;
    hasDormer?: boolean;
    hasGardenHedge?: boolean;
    parent?: THREE.Group;
  }): THREE.Group {
    const house = new THREE.Group();
    house.position.set(opts.x, 0, opts.z);
    if (opts.rotY) house.rotation.y = opts.rotY;

    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(opts.width + 0.16, 0.46, opts.depth + 0.16),
      cityTrimMat,
    );
    plinth.position.y = 0.23;
    plinth.receiveShadow = true;
    house.add(plinth);

    const wallMat = new THREE.MeshStandardMaterial({
      color: opts.wallColor,
      map: stuccoTex,
      normalMap: stuccoNormalTex,
      normalScale: new THREE.Vector2(0.32, 0.32),
      roughness: 0.84,
    });
    neighborWallMats.push(wallMat);
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(opts.width, opts.height, opts.depth),
      wallMat,
    );
    body.position.y = opts.height / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    house.add(body);

    const cornice = new THREE.Mesh(
      new THREE.BoxGeometry(opts.width + 0.26, 0.16, opts.depth + 0.26),
      cityTrimMat,
    );
    cornice.position.y = opts.height + 0.05;
    house.add(cornice);

    const roofH = 1.32;
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(Math.max(opts.width, opts.depth) * 0.73, roofH, 4),
      opts.roofMat,
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.y = opts.height + roofH * 0.54;
    roof.castShadow = true;
    house.add(roof);

    addRoofChimney(house, -opts.width * 0.25, opts.height + 0.72, -opts.depth * 0.16);

    const frontZ = opts.depth / 2 + 0.03;

    // Puerta principal acogedora con escalón y pequeño tejadillo
    const door = new THREE.Mesh(sharedHouseDoorGeo, darkWoodMat);
    door.position.set(0, 0.9, frontZ);
    const step = new THREE.Mesh(sharedDoorStepGeo, cityTrimMat);
    step.position.set(0, 0.08, frontZ + 0.12);
    const porchCanopy = new THREE.Mesh(
      new THREE.BoxGeometry(1.36, 0.1, 0.56),
      opts.roofMat,
    );
    porchCanopy.position.set(0, 1.92, frontZ + 0.22);
    porchCanopy.rotation.x = 0.22;
    house.add(door, step, porchCanopy);

    // Ventanas en planta baja a los lados de la puerta
    if (opts.width >= 4.2) {
      addWindowWithShuttersAndFlowerBox(house, -opts.width * 0.31, 1.24, frontZ, true, false);
      addWindowWithShuttersAndFlowerBox(house, opts.width * 0.31, 1.24, frontZ, true, true);
    }

    // Ventanas en planta alta
    if (opts.height >= 3.4) {
      const upperY = opts.height - 0.82;
      addWindowWithShuttersAndFlowerBox(house, -opts.width * 0.26, upperY, frontZ, true, true);
      addWindowWithShuttersAndFlowerBox(house, opts.width * 0.26, upperY, frontZ, true, false);

      if (opts.hasBalcony) {
        const rail = new THREE.Mesh(sharedBalconyRailGeo, ironMat);
        rail.position.set(0, upperY - 0.32, frontZ + 0.14);
        house.add(rail);
      }
    }

    // Buhardilla luminosa opcional en el tejado con marco en madera y bisel
    if (opts.hasDormer) {
      const dormerBody = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.82, 0.86), wallMat);
      dormerBody.position.set(0, opts.height + 0.48, frontZ - 0.58);
      const dormerFrame = new THREE.Mesh(
        new THREE.BoxGeometry(0.74, 0.62, 0.08),
        windowFrameWoodMat,
      );
      dormerFrame.position.set(0, opts.height + 0.48, frontZ - 0.16);
      const dormerPane = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.48, 0.09), warmWindowMat);
      dormerPane.position.set(0, opts.height + 0.48, frontZ - 0.14);
      const dormerMullion = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, 0.5, 0.1),
        windowFrameWoodMat,
      );
      dormerMullion.position.set(0, opts.height + 0.48, frontZ - 0.13);
      const dormerCap = new THREE.Mesh(new THREE.ConeGeometry(0.84, 0.48, 4), opts.roofMat);
      dormerCap.rotation.y = Math.PI / 4;
      dormerCap.position.set(0, opts.height + 1.05, frontZ - 0.58);
      house.add(dormerBody, dormerFrame, dormerPane, dormerMullion, dormerCap);
    }

    // Seto frontal de jardín opcional
    if (opts.hasGardenHedge) {
      for (const hx of [-opts.width * 0.32, opts.width * 0.32]) {
        const hedge = new THREE.Mesh(
          new THREE.BoxGeometry(opts.width * 0.28, 0.48, 0.42),
          treeCrownMat,
        );
        hedge.position.set(hx, 0.28, frontZ + 0.34);
        house.add(hedge);
      }
    }

    if (opts.parent) {
      opts.parent.add(house);
    } else {
      scene.add(house);
    }
    return house;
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

  // 9b. Patios exteriores desbloqueables en los lotes contiguos (izquierdo y derecho) - Césped natural y barandales perimetrales
  const patioGrassMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.88 });
  const patioFenceMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.72 });

  function buildPatioTerrace(side: 'left' | 'right'): THREE.Group {
    const patio = new THREE.Group();
    const xSign = side === 'left' ? -1 : 1;
    const xCenter = xSign * 10.0;
    patio.position.set(xCenter, 0, 0.0);

    // Generar césped celda por celda usando exactamente las coordenadas de la cuadrícula (-12..-8 o 8..12, z: -3..3)
    const minGx = side === 'left' ? -12 : 8;
    const maxGx = side === 'left' ? -8 : 12;
    const minGz = -3;
    const maxGz = 3;

    for (let gx = minGx; gx <= maxGx; gx++) {
      for (let gz = minGz; gz <= maxGz; gz++) {
        const localX = gx - (side === 'left' ? -10.0 : 10.0);
        const localZ = gz;
        const tile = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.06, 0.98), patioGrassMat);
        tile.position.set(localX, 0.04, localZ);
        tile.receiveShadow = true;
        patio.add(tile);
      }
    }

    // Postes en las 4 esquinas exactas del perímetro exterior de las celdas
    for (const px of [-2.5, 2.5]) {
      for (const pz of [-3.5, 3.5]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.75, 0.12), patioFenceMat);
        post.position.set(px, 0.4, pz);
        patio.add(post);
      }
    }

    // Barandales laterales y traseros exactamente en la orilla
    const sideRailL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.45, 7.0), patioFenceMat);
    sideRailL.position.set(-2.5, 0.35, 0);
    const sideRailR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.45, 7.0), patioFenceMat);
    sideRailR.position.set(2.5, 0.35, 0);

    const backRail = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.45, 0.08), patioFenceMat);
    backRail.position.set(0, 0.35, -3.5);

    // Barandal frontal con apertura central para paso
    for (const fx of [-1.65, 1.65]) {
      const fRail = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.45, 0.08), patioFenceMat);
      fRail.position.set(fx, 0.35, 3.5);
      patio.add(fRail);
    }

    patio.add(sideRailL, sideRailR, backRail);
    patio.visible = false;
    scene.add(patio);
    return patio;
  }

  const leftPatioGroup = buildPatioTerrace('left');
  const rightPatioGroup = buildPatioTerrace('right');

  // 9c. Estacionamiento de reparto desbloqueable al frente derecho sobre la calle
  const parkingLotGroup = new THREE.Group();
  parkingLotGroup.position.set(5.2, 0, 9.85);
  const parkingPadMat = new THREE.MeshStandardMaterial({ color: 0x3b4250, roughness: 0.85 });
  const parkingStripeMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  const parkingPad = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.024, 2.35), parkingPadMat);
  parkingPad.position.y = 0.022;
  parkingPad.receiveShadow = true;
  parkingLotGroup.add(parkingPad);

  for (const sx of [-2.4, 0, 2.4]) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.028, 2.15), parkingStripeMat);
    line.position.set(sx, 0.026, 0.05);
    parkingLotGroup.add(line);
  }
  for (const stopX of [-1.2, 1.2]) {
    const wheelStop = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 0.16), parkingStripeMat);
    wheelStop.position.set(stopX, 0.06, -0.82);
    parkingLotGroup.add(wheelStop);
  }
  const deliverySignTex = createNeighborSignTexture('REPARTO', '#f59e0b', '#2b1407', maxAnisotropy);
  const signPost = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 1.45, 8), ironMat);
  signPost.position.set(-2.55, 0.72, -1.08);
  const signPlate = new THREE.Mesh(
    new THREE.BoxGeometry(1.05, 0.42, 0.06),
    new THREE.MeshStandardMaterial({ map: deliverySignTex, roughness: 0.45 }),
  );
  signPlate.position.set(-2.55, 1.38, -1.08);
  parkingLotGroup.add(signPost, signPlate);
  parkingLotGroup.visible = false;
  scene.add(parkingLotGroup);

  const shiftLeftProps: Array<{ obj: THREE.Object3D; baseX: number; baseZ: number; shiftBack?: boolean }> = [];
  const shiftRightProps: Array<{ obj: THREE.Object3D; baseX: number; baseZ: number; shiftBack?: boolean }> = [];

  // 9d. Casas acogedoras laterales que enmarcan la panadería y los patios (siempre fuera de límites jugables)
  const outerFlankingHouses: Array<{
    side: 'left' | 'right';
    x: number;
    z: number;
    w: number;
    d: number;
    h: number;
    color: number;
    roofMat: THREE.Material;
    hasBalcony: boolean;
    hasDormer: boolean;
    hasGardenHedge: boolean;
  }> = [
    {
      side: 'left',
      x: -16.8,
      z: 0.3,
      w: 4.6,
      d: 6.8,
      h: 4.1,
      color: 0xf4d8ba,
      roofMat: pastelSlateRoofMat,
      hasBalcony: true,
      hasDormer: true,
      hasGardenHedge: true,
    },
    {
      side: 'left',
      x: -22.5,
      z: 0.6,
      w: 4.4,
      d: 6.2,
      h: 3.6,
      color: 0xc7d8e8,
      roofMat: pastelRoofMat,
      hasBalcony: false,
      hasDormer: true,
      hasGardenHedge: true,
    },
    {
      side: 'right',
      x: 16.8,
      z: 0.3,
      w: 4.6,
      d: 6.8,
      h: 4.0,
      color: 0xdfd0e8,
      roofMat: pastelRoofMat,
      hasBalcony: true,
      hasDormer: true,
      hasGardenHedge: true,
    },
    {
      side: 'right',
      x: 22.5,
      z: 0.6,
      w: 4.4,
      d: 6.2,
      h: 3.7,
      color: 0xf4e3b8,
      roofMat: pastelSlateRoofMat,
      hasBalcony: false,
      hasDormer: true,
      hasGardenHedge: true,
    },
  ];

  outerFlankingHouses.forEach((fh) => {
    const house = buildCozyNeighborhoodHouse({
      x: fh.x,
      z: fh.z,
      width: fh.w,
      depth: fh.d,
      height: fh.h,
      wallColor: fh.color,
      roofMat: fh.roofMat,
      hasBalcony: fh.hasBalcony,
      hasDormer: fh.hasDormer,
      hasGardenHedge: fh.hasGardenHedge,
    });
    if (fh.side === 'left') {
      shiftLeftProps.push({ obj: house, baseX: fh.x, baseZ: fh.z });
    } else {
      shiftRightProps.push({ obj: house, baseX: fh.x, baseZ: fh.z });
    }
  });

  // 9e. Manzana frontal al otro lado de la avenida: comercios locales + casas vecinales
  const oppositeBuildings = [
    {
      x: -10.8,
      z: 19.8,
      width: 5.0,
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
      x: 0.0,
      z: 20.2,
      width: 5.4,
      depth: 4.6,
      height: 4.5,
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
      width: 5.0,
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
    buildPastelNeighborShop(ob);
  });

  // Casas residenciales intercaladas en la acera opuesta para completar el horizonte urbano
  const oppositeHouses = [
    { x: -16.4, z: 20.0, w: 4.6, d: 4.4, h: 3.7, color: 0xf2d7c2, roof: pastelRoofMat, dormer: true },
    { x: -5.4, z: 20.1, w: 4.4, d: 4.3, h: 3.8, color: 0xd1e8c5, roof: pastelRoofMat, dormer: false },
    { x: 5.4, z: 20.1, w: 4.4, d: 4.3, h: 3.8, color: 0xf7d0c4, roof: pastelSlateRoofMat, dormer: false },
    { x: 16.4, z: 20.0, w: 4.6, d: 4.4, h: 3.7, color: 0xc5d8c0, roof: pastelRoofMat, dormer: true },
  ];
  oppositeHouses.forEach((oh) => {
    buildCozyNeighborhoodHouse({
      x: oh.x,
      z: oh.z,
      width: oh.w,
      depth: oh.d,
      height: oh.h,
      wallColor: oh.color,
      roofMat: oh.roof,
      rotY: Math.PI,
      hasBalcony: true,
      hasDormer: oh.dormer,
      hasGardenHedge: true,
    });
  });

  // 9f. Vecindario trasero (callejón adoquinado, casas y edificios residenciales que retroceden al ampliar)
  const backBuildingsGroup = new THREE.Group();
  const rearWalkway = new THREE.Mesh(new THREE.BoxGeometry(44, 0.08, 2.2), sidewalkMat);
  rearWalkway.position.set(0, 0.04, -6.5);
  rearWalkway.receiveShadow = true;
  backBuildingsGroup.add(rearWalkway);

  const backBuildings = [
    { x: -14.8, z: -10.2, w: 5.2, h: 3.9, d: 4.2, color: 0xf4e3b8, roof: pastelSlateRoofMat, dormer: true },
    { x: -7.8, z: -10.0, w: 6.0, h: 4.3, d: 4.2, color: 0xf2d7c2, roof: pastelRoofMat, dormer: false },
    { x: 0.2, z: -10.8, w: 7.0, h: 4.8, d: 4.4, color: 0xd1e8c5, roof: pastelSlateRoofMat, dormer: true },
    { x: 8.0, z: -10.0, w: 5.8, h: 4.2, d: 4.2, color: 0xf7d0c4, roof: pastelRoofMat, dormer: false },
    { x: 14.8, z: -10.2, w: 5.2, h: 3.8, d: 4.2, color: 0xc7d8e8, roof: pastelSlateRoofMat, dormer: true },
  ];
  backBuildings.forEach((bb) => {
    buildCozyNeighborhoodHouse({
      x: bb.x,
      z: bb.z,
      width: bb.w,
      depth: bb.d,
      height: bb.h,
      wallColor: bb.color,
      roofMat: bb.roof,
      hasBalcony: true,
      hasDormer: bb.dormer,
      hasGardenHedge: true,
      parent: backBuildingsGroup,
    });
  });
  scene.add(backBuildingsGroup);

  // 9g. Faroles clásicos y árboles en ambas banquetas y callejón trasero (geometrías compartidas)
  const sharedLampBaseGeo = new THREE.CylinderGeometry(0.12, 0.18, 0.35, 10);
  const sharedLampPoleGeo = new THREE.CylinderGeometry(0.05, 0.07, 2.35, 8);
  const sharedLampGlobeGeo = new THREE.SphereGeometry(0.2, 10, 8);
  const sharedLampCapGeo = new THREE.ConeGeometry(0.22, 0.14, 10);

  const lampSpots: Array<[number, number]> = [
    [-5.8, 8.3],
    [5.8, 8.3],
    [-12.6, 8.3],
    [12.6, 8.3],
    [-6.2, 14.8],
    [6.2, 14.8],
    [-13.4, 14.8],
    [13.4, 14.8],
    [-10.8, -6.2],
    [10.8, -6.2],
  ];
  const lampPoolGeo = new THREE.PlaneGeometry(4.2, 4.2);
  lampPoolGeo.rotateX(-Math.PI / 2);
  for (const [lx, lz] of lampSpots) {
    const lamp = new THREE.Group();
    lamp.position.set(lx, 0.1, lz);
    const lBase = new THREE.Mesh(sharedLampBaseGeo, ironMat);
    lBase.position.y = 0.175;
    const lPole = new THREE.Mesh(sharedLampPoleGeo, ironMat);
    lPole.position.y = 1.45;
    lPole.castShadow = true;
    const lGlobe = new THREE.Mesh(sharedLampGlobeGeo, lampGlowMat);
    lGlobe.position.y = 2.75;
    const lCap = new THREE.Mesh(sharedLampCapGeo, ironMat);
    lCap.position.y = 2.95;
    lamp.add(lBase, lPole, lGlobe, lCap);
    scene.add(lamp);

    // Charco de luz suave en el suelo bajo cada farola
    const pool = new THREE.Mesh(lampPoolGeo, lampPoolMat);
    pool.position.set(lx, lz < 10 ? 0.11 : 0.038, lz);
    scene.add(pool);

    if (lz < 10) {
      if (lx < 0) {
        shiftLeftProps.push({ obj: lamp, baseX: lx, baseZ: lz, shiftBack: lz < 0 });
        shiftLeftProps.push({ obj: pool, baseX: lx, baseZ: lz, shiftBack: lz < 0 });
      } else {
        shiftRightProps.push({ obj: lamp, baseX: lx, baseZ: lz, shiftBack: lz < 0 });
        shiftRightProps.push({ obj: pool, baseX: lx, baseZ: lz, shiftBack: lz < 0 });
      }
    }
  }

  const sharedTreeTrunkGeo = new THREE.CylinderGeometry(0.14, 0.2, 1.5, 8);
  const sharedTreeCrownMainGeo = new THREE.DodecahedronGeometry(0.85, 1);
  const sharedTreeCrownSideGeoA = new THREE.DodecahedronGeometry(0.62, 1);
  const sharedTreeCrownSideGeoB = new THREE.DodecahedronGeometry(0.58, 1);
  const sharedTreeCurbRingGeo = new THREE.CylinderGeometry(0.42, 0.44, 0.08, 10);

  // Geometrías y materiales compartidos para siluetas vegetales propias por ciudad (0 alocaciones al viajar)
  const treeAccentMat = new THREE.MeshStandardMaterial({
    color: 0xe87a38,
    roughness: 0.78,
    metalness: 0.02,
  });
  const sharedSakuraAccentGeo = new THREE.DodecahedronGeometry(0.42, 0);
  const sharedCypressLowGeo = new THREE.ConeGeometry(0.48, 1.7, 9);
  const sharedCypressMidGeo = new THREE.ConeGeometry(0.38, 1.55, 9);
  const sharedCypressTopGeo = new THREE.ConeGeometry(0.24, 1.1, 9);
  const sharedPalmTrunkLowGeo = new THREE.CylinderGeometry(0.11, 0.17, 1.35, 8);
  const sharedPalmTrunkTopGeo = new THREE.CylinderGeometry(0.08, 0.11, 1.25, 8);
  const sharedPalmFrondGeo = new THREE.BoxGeometry(0.24, 0.05, 1.22);
  const sharedPineLowGeo = new THREE.ConeGeometry(0.92, 1.2, 8);
  const sharedPineMidGeo = new THREE.ConeGeometry(0.72, 1.1, 8);
  const sharedPineTopGeo = new THREE.ConeGeometry(0.48, 0.92, 8);
  const sharedPineCapGeo = new THREE.ConeGeometry(0.34, 0.45, 8);

  const treeStyleBuckets: Record<CityVegetationStyle, THREE.Group[]> = {
    broadleaf: [],
    sakura: [],
    cypress: [],
    palm: [],
    pine: [],
  };

  const treeSpots: Array<[number, number, number]> = [
    [-11.8, 8.1, 1.0],
    [11.8, 8.1, 1.05],
    [-16.8, 8.0, 0.94],
    [16.8, 8.0, 0.96],
    [-22.2, 7.8, 1.02],
    [22.2, 7.8, 0.98],
    [-8.2, 14.9, 0.94],
    [8.2, 14.9, 0.95],
    [-14.5, 14.9, 1.08],
    [14.5, 14.9, 0.96],
    [-20.2, 15.0, 1.0],
    [20.2, 15.0, 1.02],
    [-12.2, -5.8, 1.08],
    [12.2, -5.8, 1.05],
    [-18.2, -5.8, 0.96],
    [18.2, -5.8, 0.98],
  ];
  for (let tIdx = 0; tIdx < treeSpots.length; tIdx++) {
    const [tx, tz, sc] = treeSpots[tIdx];
    const tree = new THREE.Group();
    tree.position.set(tx, 0.1, tz);
    tree.scale.setScalar(sc);
    const ring = new THREE.Mesh(sharedTreeCurbRingGeo, curbMat);
    ring.position.y = 0.04;
    tree.add(ring);

    // 1) Broadleaf (clásico urbano)
    const broadleafG = new THREE.Group();
    const bTrunk = new THREE.Mesh(sharedTreeTrunkGeo, trunkMat);
    bTrunk.position.y = 0.75;
    bTrunk.castShadow = true;
    const bC1 = new THREE.Mesh(sharedTreeCrownMainGeo, treeCrownMat);
    bC1.position.set(0, 2.05, 0);
    bC1.castShadow = true;
    const bC2 = new THREE.Mesh(sharedTreeCrownSideGeoA, treeCrownMat);
    bC2.position.set(0.38, 1.85, 0.25);
    const bC3 = new THREE.Mesh(sharedTreeCrownSideGeoB, treeCrownMat);
    bC3.position.set(-0.36, 1.9, -0.2);
    broadleafG.add(bTrunk, bC1, bC2, bC3);
    tree.add(broadleafG);
    treeStyleBuckets.broadleaf.push(broadleafG);

    // 2) Sakura (copa ancha floral con racimos de pétalos)
    const sakuraG = new THREE.Group();
    sakuraG.visible = false;
    const sTrunk = new THREE.Mesh(sharedTreeTrunkGeo, trunkMat);
    sTrunk.position.y = 0.78;
    sTrunk.rotation.z = tIdx % 2 === 0 ? 0.06 : -0.06;
    sTrunk.castShadow = true;
    const sC1 = new THREE.Mesh(sharedTreeCrownMainGeo, treeCrownMat);
    sC1.position.set(0, 2.02, 0);
    sC1.scale.set(1.22, 0.78, 1.18);
    sC1.castShadow = true;
    const sC2 = new THREE.Mesh(sharedTreeCrownSideGeoA, treeCrownMat);
    sC2.position.set(0.55, 1.78, 0.2);
    sC2.scale.set(1.1, 0.76, 1.05);
    const sC3 = new THREE.Mesh(sharedTreeCrownSideGeoB, treeCrownMat);
    sC3.position.set(-0.52, 1.84, -0.18);
    sC3.scale.set(1.08, 0.78, 1.04);
    const sAccent1 = new THREE.Mesh(sharedSakuraAccentGeo, treeAccentMat);
    sAccent1.position.set(0.28, 2.28, 0.34);
    const sAccent2 = new THREE.Mesh(sharedSakuraAccentGeo, treeAccentMat);
    sAccent2.position.set(-0.34, 2.18, -0.28);
    sakuraG.add(sTrunk, sC1, sC2, sC3, sAccent1, sAccent2);
    tree.add(sakuraG);
    treeStyleBuckets.sakura.push(sakuraG);

    // 3) Cypress (ciprés mediterráneo alto y esbelto)
    const cypressG = new THREE.Group();
    cypressG.visible = false;
    const cyTrunk = new THREE.Mesh(sharedTreeTrunkGeo, trunkMat);
    cyTrunk.position.y = 0.48;
    cyTrunk.scale.set(0.75, 0.65, 0.75);
    const cyLow = new THREE.Mesh(sharedCypressLowGeo, treeCrownMat);
    cyLow.position.y = 1.55;
    cyLow.castShadow = true;
    const cyMid = new THREE.Mesh(sharedCypressMidGeo, treeCrownMat);
    cyMid.position.y = 2.48;
    cyMid.castShadow = true;
    const cyTop = new THREE.Mesh(sharedCypressTopGeo, treeAccentMat);
    cyTop.position.y = 3.25;
    cypressG.add(cyTrunk, cyLow, cyMid, cyTop);
    tree.add(cypressG);
    treeStyleBuckets.cypress.push(cypressG);

    // 4) Palm (palmera costera/desértica con hojas arqueadas radiales)
    const palmG = new THREE.Group();
    palmG.visible = false;
    const pTilt = tIdx % 2 === 0 ? 0.08 : -0.08;
    const pLow = new THREE.Mesh(sharedPalmTrunkLowGeo, trunkMat);
    pLow.position.set(pTilt * 0.6, 0.68, 0);
    pLow.rotation.z = -pTilt;
    pLow.castShadow = true;
    const pTop = new THREE.Mesh(sharedPalmTrunkTopGeo, trunkMat);
    pTop.position.set(pTilt * 1.8, 1.88, 0);
    pTop.rotation.z = -pTilt * 1.4;
    pTop.castShadow = true;
    const crownAnchor = new THREE.Group();
    crownAnchor.position.set(pTilt * 2.5, 2.48, 0);
    for (let f = 0; f < 6; f++) {
      const frondPivot = new THREE.Group();
      frondPivot.rotation.y = (f / 6) * Math.PI * 2 + (tIdx % 3) * 0.35;
      const frond = new THREE.Mesh(
        sharedPalmFrondGeo,
        f % 2 === 0 ? treeCrownMat : treeAccentMat,
      );
      frond.position.set(0, -0.08, 0.56);
      frond.rotation.x = 0.36;
      frondPivot.add(frond);
      crownAnchor.add(frondPivot);
    }
    palmG.add(pLow, pTop, crownAnchor);
    tree.add(palmG);
    treeStyleBuckets.palm.push(palmG);

    // 5) Pine (pino alpino/nórdico escalonado con corona de escarcha/brote)
    const pineG = new THREE.Group();
    pineG.visible = false;
    const piTrunk = new THREE.Mesh(sharedTreeTrunkGeo, trunkMat);
    piTrunk.position.y = 0.52;
    piTrunk.scale.set(0.85, 0.72, 0.85);
    const piLow = new THREE.Mesh(sharedPineLowGeo, treeCrownMat);
    piLow.position.y = 1.38;
    piLow.castShadow = true;
    const piMid = new THREE.Mesh(sharedPineMidGeo, treeCrownMat);
    piMid.position.y = 2.08;
    piMid.castShadow = true;
    const piTop = new THREE.Mesh(sharedPineTopGeo, treeCrownMat);
    piTop.position.y = 2.7;
    const piCap = new THREE.Mesh(sharedPineCapGeo, treeAccentMat);
    piCap.position.y = 3.06;
    pineG.add(piTrunk, piLow, piMid, piTop, piCap);
    tree.add(pineG);
    treeStyleBuckets.pine.push(pineG);

    scene.add(tree);
    if (tz < 12) {
      if (tx < 0) shiftLeftProps.push({ obj: tree, baseX: tx, baseZ: tz, shiftBack: tz < 0 });
      else shiftRightProps.push({ obj: tree, baseX: tx, baseZ: tz, shiftBack: tz < 0 });
    }
  }

  // 9h. Identidad urbana y monumentos/detalles callejeros por región (7 estilos compuestos, 0 alocaciones al cambiar ciudad)
  const regionalLanternMat = new THREE.MeshStandardMaterial({
    color: 0xffd27d,
    emissive: 0xffa834,
    emissiveIntensity: 0.75,
    roughness: 0.32,
  });
  const regionalTerracottaMat = new THREE.MeshStandardMaterial({ color: 0xc25e3b, roughness: 0.78 });
  const regionalStoneMat = new THREE.MeshStandardMaterial({ color: 0xe6dcc8, roughness: 0.82 });
  const regionalVermilionMat = new THREE.MeshStandardMaterial({ color: 0xb83227, roughness: 0.45 });
  const regionalTimberMat = new THREE.MeshStandardMaterial({ color: 0x5c3d28, roughness: 0.72 });
  const regionalTealMat = new THREE.MeshStandardMaterial({ color: 0x1a968c, roughness: 0.48 });
  const regionalGoldMat = new THREE.MeshStandardMaterial({ color: 0xd9a136, roughness: 0.32, metalness: 0.55 });
  const regionalCoralMat = new THREE.MeshStandardMaterial({ color: 0xe85d4a, roughness: 0.5 });
  const regionalMarigoldMat = new THREE.MeshStandardMaterial({ color: 0xf4b233, roughness: 0.48 });
  const regionalAgaveMat = new THREE.MeshStandardMaterial({ color: 0x4f8a5b, roughness: 0.72 });
  const regionalSnowCapMat = new THREE.MeshStandardMaterial({ color: 0xf2f7fc, roughness: 0.75 });

  const cityLandmarkBuckets: Record<CityLandmarkStyle, THREE.Group[]> = {
    fiesta: [],
    parisian: [],
    sakura_lane: [],
    mediterranean: [],
    bazaar: [],
    tropical: [],
    nordic: [],
  };

  // Posiciones seguras sobre banquetas exteriores (nunca bloquean puerta x∈[-2,2] ni estacionamiento)
  const regionalLandmarkAnchors: Array<[number, number, number]> = [
    [-6.95, 8.15, 0],
    [6.95, 8.15, 0],
    [-9.6, 15.1, Math.PI],
    [9.6, 15.1, Math.PI],
  ];

  const regPostGeo = new THREE.CylinderGeometry(0.055, 0.068, 2.35, 8);
  const regPotGeo = new THREE.CylinderGeometry(0.32, 0.22, 0.44, 10);
  const regBannerGeo = new THREE.BoxGeometry(0.24, 0.24, 0.03);
  const regLanternGeo = new THREE.SphereGeometry(0.18, 10, 8);
  const regAmphoraGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.1, 0),
      new THREE.Vector2(0.22, 0.24),
      new THREE.Vector2(0.18, 0.46),
      new THREE.Vector2(0.09, 0.56),
      new THREE.Vector2(0.14, 0.66),
    ],
    10,
  );

  const ambientSwayProps: Array<{
    obj: THREE.Object3D;
    group: THREE.Object3D;
    phase: number;
    amp: number;
    axis: 'x' | 'z';
  }> = [];

  for (let aIdx = 0; aIdx < regionalLandmarkAnchors.length; aIdx++) {
    const [ax, az, rotY] = regionalLandmarkAnchors[aIdx];
    const anchorGroup = new THREE.Group();
    anchorGroup.position.set(ax, 0.1, az);
    anchorGroup.rotation.y = rotY;
    scene.add(anchorGroup);

    if (az < 10) {
      if (ax < 0) shiftLeftProps.push({ obj: anchorGroup, baseX: ax, baseZ: az });
      else shiftRightProps.push({ obj: anchorGroup, baseX: ax, baseZ: az });
    }

    // 1) Fiesta (México / Andes / Porteño): macetón de barro con agave + arco ligero de papel picado
    const fiestaG = new THREE.Group();
    const fPot = new THREE.Mesh(regPotGeo, regionalTerracottaMat);
    fPot.position.set(0, 0.22, 0);
    fiestaG.add(fPot);
    for (let l = 0; l < 5; l++) {
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.46, 5), regionalAgaveMat);
      const ang = (l / 5) * Math.PI * 2;
      leaf.position.set(Math.cos(ang) * 0.12, 0.54, Math.sin(ang) * 0.12);
      leaf.rotation.z = -Math.cos(ang) * 0.55;
      leaf.rotation.x = Math.sin(ang) * 0.55;
      fiestaG.add(leaf);
    }
    const fPostL = new THREE.Mesh(regPostGeo, regionalTimberMat);
    fPostL.position.set(-0.78, 1.18, -0.15);
    const fPostR = new THREE.Mesh(regPostGeo, regionalTimberMat);
    fPostR.position.set(0.78, 1.18, -0.15);
    const fCross = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.05, 0.05), regionalTimberMat);
    fCross.position.set(0, 2.28, -0.15);
    fiestaG.add(fPostL, fPostR, fCross);
    const flagMats = [regionalCoralMat, regionalMarigoldMat, regionalTealMat, regionalCoralMat, regionalMarigoldMat];
    for (let fl = 0; fl < 5; fl++) {
      const flag = new THREE.Mesh(regBannerGeo, flagMats[fl]);
      flag.position.set(-0.56 + fl * 0.28, 2.1 - Math.abs(fl - 2) * 0.04, -0.15);
      fiestaG.add(flag);
      ambientSwayProps.push({
        obj: flag,
        group: fiestaG,
        phase: aIdx * 1.4 + fl * 0.65,
        amp: 0.14,
        axis: 'x',
      });
    }
    anchorGroup.add(fiestaG);
    cityLandmarkBuckets.fiesta.push(fiestaG);

    // 2) Parisian (París / Barcelona / Lisboa / Londres): atril bistró de hierro + jardinera floral
    const parisianG = new THREE.Group();
    parisianG.visible = false;
    const pBox = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.36, 0.36), ironMat);
    pBox.position.set(0, 0.18, 0);
    const pRim = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.06, 0.42), regionalGoldMat);
    pRim.position.set(0, 0.38, 0);
    const pBushL = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), regionalAgaveMat);
    pBushL.position.set(-0.32, 0.48, 0);
    const pBushC = new THREE.Mesh(new THREE.DodecahedronGeometry(0.26, 0), regionalCoralMat);
    pBushC.position.set(0, 0.52, 0);
    const pBushR = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), regionalAgaveMat);
    pBushR.position.set(0.32, 0.48, 0);
    const pEasel = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.84, 0.08), ironMat);
    pEasel.position.set(0.82, 0.52, -0.1);
    pEasel.rotation.x = -0.16;
    const pMenu = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.68, 0.09), regionalStoneMat);
    pMenu.position.set(0.82, 0.54, -0.1);
    pMenu.rotation.x = -0.16;
    parisianG.add(pBox, pRim, pBushL, pBushC, pBushR, pEasel, pMenu);
    anchorGroup.add(parisianG);
    cityLandmarkBuckets.parisian.push(parisianG);

    // 3) Sakura Lane (Tokio / Seúl): pórtico bermellón con farol chochin luminoso + piedra jardín
    const sakuraLaneG = new THREE.Group();
    sakuraLaneG.visible = false;
    const jPostL = new THREE.Mesh(regPostGeo, regionalVermilionMat);
    jPostL.position.set(-0.62, 1.18, 0);
    const jPostR = new THREE.Mesh(regPostGeo, regionalVermilionMat);
    jPostR.position.set(0.62, 1.18, 0);
    const jTopBeam = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.14, 0.16), regionalVermilionMat);
    jTopBeam.position.set(0, 2.34, 0);
    const jSubBeam = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.09, 0.1), regionalTimberMat);
    jSubBeam.position.set(0, 2.04, 0);
    const jLanternL = new THREE.Mesh(regLanternGeo, regionalLanternMat);
    jLanternL.scale.set(0.85, 1.35, 0.85);
    jLanternL.position.set(-0.34, 1.76, 0);
    const jLanternR = new THREE.Mesh(regLanternGeo, regionalLanternMat);
    jLanternR.scale.set(0.85, 1.35, 0.85);
    jLanternR.position.set(0.34, 1.76, 0);
    ambientSwayProps.push(
      { obj: jLanternL, group: sakuraLaneG, phase: aIdx * 1.1, amp: 0.09, axis: 'z' },
      { obj: jLanternR, group: sakuraLaneG, phase: aIdx * 1.1 + 1.2, amp: 0.09, axis: 'z' },
    );
    const jStoneBase = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.46), regionalStoneMat);
    jStoneBase.position.set(0, 0.12, 0);
    sakuraLaneG.add(jPostL, jPostR, jTopBeam, jSubBeam, jLanternL, jLanternR, jStoneBase);
    anchorGroup.add(sakuraLaneG);
    cityLandmarkBuckets.sakura_lane.push(sakuraLaneG);

    // 4) Mediterranean (Roma / Atenas / Estambul): columna travertino con ánfora de terracota
    const medG = new THREE.Group();
    medG.visible = false;
    const mPlinth = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.18, 0.64), regionalStoneMat);
    mPlinth.position.y = 0.09;
    const mCol = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.23, 0.92, 10), regionalStoneMat);
    mCol.position.y = 0.62;
    const mCap = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.56), regionalStoneMat);
    mCap.position.y = 1.12;
    const mAmphora = new THREE.Mesh(regAmphoraGeo, regionalTerracottaMat);
    mAmphora.position.y = 1.18;
    const mOlive = new THREE.Mesh(new THREE.DodecahedronGeometry(0.26, 0), regionalAgaveMat);
    mOlive.position.set(0.66, 0.62, 0);
    const mOlivePot = new THREE.Mesh(regPotGeo, regionalTerracottaMat);
    mOlivePot.position.set(0.66, 0.22, 0);
    medG.add(mPlinth, mCol, mCap, mAmphora, mOlive, mOlivePot);
    anchorGroup.add(medG);
    cityLandmarkBuckets.mediterranean.push(medG);

    // 5) Bazaar (Marrakech / Jaipur / Bangkok): pilar ocre con mosaico y farol colgante de latón
    const bazaarG = new THREE.Group();
    bazaarG.visible = false;
    const bzBase = new THREE.Mesh(new THREE.BoxGeometry(0.52, 1.55, 0.52), regionalTerracottaMat);
    bzBase.position.y = 0.78;
    const bzTrim = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.56), regionalTealMat);
    bzTrim.position.y = 1.38;
    const bzDome = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), regionalGoldMat);
    bzDome.position.y = 1.64;
    const bzArm = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.06, 0.06), regionalGoldMat);
    bzArm.position.set(0.32, 1.52, 0);
    const bzLantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), regionalLanternMat);
    bzLantern.position.set(0.6, 1.32, 0);
    ambientSwayProps.push({
      obj: bzLantern,
      group: bazaarG,
      phase: aIdx * 1.7,
      amp: 0.11,
      axis: 'z',
    });
    bazaarG.add(bzBase, bzTrim, bzDome, bzArm, bzLantern);
    anchorGroup.add(bazaarG);
    cityLandmarkBuckets.bazaar.push(bazaarG);

    // 6) Tropical (Río / Sídney): sombrilla playera a rayas + farol bambú
    const tropicalG = new THREE.Group();
    tropicalG.visible = false;
    const trBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.16, 10), regionalStoneMat);
    trBase.position.y = 0.08;
    const trPole = new THREE.Mesh(regPostGeo, regionalTimberMat);
    trPole.position.y = 1.15;
    const trCanopy = new THREE.Mesh(new THREE.ConeGeometry(1.08, 0.42, 8), regionalTealMat);
    trCanopy.position.y = 2.28;
    const trStripe = new THREE.Mesh(new THREE.ConeGeometry(0.72, 0.32, 8), regionalMarigoldMat);
    trStripe.position.y = 2.38;
    const trFlowerPot = new THREE.Mesh(regPotGeo, regionalTerracottaMat);
    trFlowerPot.position.set(0.68, 0.22, 0.18);
    const trFlower = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), regionalCoralMat);
    trFlower.position.set(0.68, 0.54, 0.18);
    tropicalG.add(trBase, trPole, trCanopy, trStripe, trFlowerPot, trFlower);
    anchorGroup.add(tropicalG);
    cityLandmarkBuckets.tropical.push(tropicalG);

    // 7) Nordic (Múnich / Montreal / Estocolmo): poste alpino con tejado nevado + jardinera de pino
    const nordicG = new THREE.Group();
    nordicG.visible = false;
    const nPost = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.2, 0.16), regionalTimberMat);
    nPost.position.y = 1.1;
    const nRoof = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.32, 4), regionalTimberMat);
    nRoof.position.y = 2.32;
    nRoof.rotation.y = Math.PI / 4;
    const nSnow = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.16, 4), regionalSnowCapMat);
    nSnow.position.y = 2.42;
    nSnow.rotation.y = Math.PI / 4;
    const nLantern = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.22), regionalLanternMat);
    nLantern.position.y = 2.02;
    const nTrough = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.34, 0.42), regionalTimberMat);
    nTrough.position.set(0.66, 0.17, 0);
    const nPineA = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.58, 7), regionalAgaveMat);
    nPineA.position.set(0.46, 0.56, 0);
    const nPineB = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.52, 7), regionalAgaveMat);
    nPineB.position.set(0.86, 0.54, 0);
    nordicG.add(nPost, nRoof, nSnow, nLantern, nTrough, nPineA, nPineB);
    anchorGroup.add(nordicG);
    cityLandmarkBuckets.nordic.push(nordicG);
  }

  let activeVegStyle: CityVegetationStyle = 'broadleaf';
  let activeLandmarkStyle: CityLandmarkStyle = 'fiesta';
  const setCityEnvironmentStyle = (
    vegStyle: CityVegetationStyle,
    landmarkStyle: CityLandmarkStyle,
  ) => {
    if (activeVegStyle !== vegStyle) {
      activeVegStyle = vegStyle;
      (Object.keys(treeStyleBuckets) as CityVegetationStyle[]).forEach((styleKey) => {
        const list = treeStyleBuckets[styleKey];
        const show = styleKey === vegStyle;
        for (let i = 0; i < list.length; i++) {
          list[i].visible = show;
        }
      });
    }
    if (activeLandmarkStyle !== landmarkStyle) {
      activeLandmarkStyle = landmarkStyle;
      (Object.keys(cityLandmarkBuckets) as CityLandmarkStyle[]).forEach((styleKey) => {
        const list = cityLandmarkBuckets[styleKey];
        const show = styleKey === landmarkStyle;
        for (let i = 0; i < list.length; i++) {
          list[i].visible = show;
        }
      });
    }
  };

  // Detalles urbanos: Bancas de parque, bolardos clásicos, buzón postal y bicicleta de reparto
  const sharedBenchSeatGeo = new THREE.BoxGeometry(1.45, 0.07, 0.45);
  const sharedBenchBackGeo = new THREE.BoxGeometry(1.45, 0.42, 0.07);
  const sharedBenchLegGeo = new THREE.BoxGeometry(0.08, 0.42, 0.42);
  for (const [bx, bz, rotY] of [
    [-7.8, 7.55, 0],
    [7.8, 7.55, 0],
    [-3.1, 15.6, Math.PI],
    [3.1, 15.6, Math.PI],
  ] as Array<[number, number, number]>) {
    const bench = new THREE.Group();
    bench.position.set(bx, 0.1, bz);
    bench.rotation.y = rotY;
    const seat = new THREE.Mesh(sharedBenchSeatGeo, oakMat);
    seat.position.y = 0.42;
    seat.castShadow = true;
    const back = new THREE.Mesh(sharedBenchBackGeo, oakMat);
    back.position.set(0, 0.68, -0.2);
    back.rotation.x = -0.15;
    const legL = new THREE.Mesh(sharedBenchLegGeo, ironMat);
    legL.position.set(-0.62, 0.21, 0);
    const legR = new THREE.Mesh(sharedBenchLegGeo, ironMat);
    legR.position.set(0.62, 0.21, 0);
    bench.add(seat, back, legL, legR);
    scene.add(bench);
    if (bz < 10) {
      if (bx < 0) shiftLeftProps.push({ obj: bench, baseX: bx, baseZ: bz });
      else shiftRightProps.push({ obj: bench, baseX: bx, baseZ: bz });
    }
  }

  // Bolardos ornamentales de hierro forjado en bordes exteriores de la banqueta (lejos de pasos de NPCs)
  const bollardBodyGeo = new THREE.CylinderGeometry(0.055, 0.075, 0.56, 8);
  const bollardCapGeo = new THREE.SphereGeometry(0.068, 8, 6);
  for (const [blX, blZ] of [
    [-9.4, 8.65],
    [-14.2, 8.65],
    [11.2, 8.65],
    [15.2, 8.65],
  ] as Array<[number, number]>) {
    const bollard = new THREE.Group();
    bollard.position.set(blX, 0.1, blZ);
    const bBody = new THREE.Mesh(bollardBodyGeo, ironMat);
    bBody.position.y = 0.28;
    const bCap = new THREE.Mesh(bollardCapGeo, brassMat);
    bCap.position.y = 0.58;
    bollard.add(bBody, bCap);
    scene.add(bollard);
    if (blX < 0) shiftLeftProps.push({ obj: bollard, baseX: blX, baseZ: blZ });
    else shiftRightProps.push({ obj: bollard, baseX: blX, baseZ: blZ });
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

  // Bicicleta vintage artesanal de reparto (modelo compuesto con radios, guardabarros, cesta de mimbre y baguettes)
  const bike = new THREE.Group();
  bike.position.set(-3.55, 0.1, 5.55);
  bike.rotation.y = 0.24;
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x26211e, roughness: 0.78 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x248f7d, roughness: 0.32, metalness: 0.45 });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x783e1c, roughness: 0.62, metalness: 0.04 });
  const wickerMat = new THREE.MeshStandardMaterial({ color: 0xc99252, map: woodTex, roughness: 0.84 });
  for (const wx of [-0.46, 0.46]) {
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.036, 8, 18), wheelMat);
    tire.position.set(wx, 0.28, 0);
    tire.castShadow = true;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.012, 6, 16), brassMat);
    rim.position.set(wx, 0.28, 0);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.08, 8), ironMat);
    hub.rotation.x = Math.PI / 2;
    hub.position.set(wx, 0.28, 0);
    const spokeA = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.01, 0.01), brassMat);
    spokeA.position.set(wx, 0.28, 0);
    const spokeB = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.42, 0.01), brassMat);
    spokeB.position.set(wx, 0.28, 0);
    const fender = new THREE.Mesh(
      new THREE.TorusGeometry(0.295, 0.022, 6, 12, Math.PI * 0.78),
      frameMat,
    );
    fender.position.set(wx, 0.28, 0);
    fender.rotation.z = Math.PI * 0.11;
    bike.add(tire, rim, hub, spokeA, spokeB, fender);
  }
  const topTube = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.66, 8), frameMat);
  topTube.rotation.z = Math.PI / 2 - 0.08;
  topTube.position.set(0.02, 0.56, 0);
  const downTube = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.72, 8), frameMat);
  downTube.rotation.z = 0.72;
  downTube.position.set(0.14, 0.41, 0);
  const seatTube = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.56, 8), frameMat);
  seatTube.rotation.z = 0.2;
  seatTube.position.set(-0.22, 0.48, 0);
  const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.58, 8), frameMat);
  fork.rotation.z = -0.22;
  fork.position.set(0.39, 0.5, 0);
  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.055, 0.14), leatherMat);
  saddle.position.set(-0.26, 0.76, 0);
  const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.48, 8), brassMat);
  handlebar.rotation.x = Math.PI / 2;
  handlebar.position.set(0.33, 0.77, 0);
  const gripL = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.1, 8), leatherMat);
  gripL.rotation.x = Math.PI / 2;
  gripL.position.set(0.33, 0.77, 0.21);
  const gripR = gripL.clone();
  gripR.position.z = -0.21;
  const basket = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.34), wickerMat);
  basket.position.set(0.49, 0.65, 0);
  basket.castShadow = true;
  const bikeBaguetteA = createBreadPiece('baguette');
  bikeBaguetteA.position.set(0.5, 0.82, 0.06);
  bikeBaguetteA.rotation.set(0.2, 0.15, -0.58);
  bikeBaguetteA.scale.setScalar(0.95);
  const bikeBaguetteB = createBreadPiece('baguette');
  bikeBaguetteB.position.set(0.48, 0.8, -0.07);
  bikeBaguetteB.rotation.set(-0.18, 0.2, -0.45);
  bikeBaguetteB.scale.setScalar(0.88);
  const rearCrate = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.26), oakMat);
  rearCrate.position.set(-0.46, 0.62, 0);
  rearCrate.castShadow = true;
  addFurnitureShadow(bike, 1.35, 0.58, 0.014);
  bike.add(
    topTube,
    downTube,
    seatTube,
    fork,
    saddle,
    handlebar,
    gripL,
    gripR,
    basket,
    bikeBaguetteA,
    bikeBaguetteB,
    rearCrate,
  );
  scene.add(bike);

  // Mesita bistró artesanal exterior en el borde derecho de la fachada (sin estorbar el paso de clientes)
  const bistroSet = new THREE.Group();
  bistroSet.position.set(3.85, 0.1, 5.48);
  const bTableBase = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 0.05, 12), ironMat);
  bTableBase.position.y = 0.025;
  const bTableStem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.68, 10), ironMat);
  bTableStem.position.y = 0.37;
  const bTableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.05, 18), marbleMat);
  bTableTop.position.y = 0.72;
  bTableTop.castShadow = true;
  bTableTop.receiveShadow = true;
  const bTableRim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.018, 8, 22), brassMat);
  bTableRim.rotation.x = Math.PI / 2;
  bTableRim.position.y = 0.72;
  const bPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.02, 12), porcelainMat);
  bPlate.position.set(-0.1, 0.76, 0.05);
  const bCroissant = createBreadPiece('croissant');
  bCroissant.position.set(-0.1, 0.785, 0.05);
  bCroissant.scale.setScalar(0.82);
  const bCup = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.08, 10), porcelainMat);
  bCup.position.set(0.14, 0.785, -0.06);
  bistroSet.add(bTableBase, bTableStem, bTableTop, bTableRim, bPlate, bCroissant, bCup);
  for (const side of [-1, 1] as const) {
    const chair = new THREE.Group();
    chair.position.set(side * 0.64, 0, 0.06);
    chair.rotation.y = side * -Math.PI * 0.46;
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.2, 0.04, 12), oakMat);
    seat.position.y = 0.44;
    seat.castShadow = true;
    const backLoop = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.018, 6, 14, Math.PI), ironMat);
    backLoop.position.set(0, 0.68, -0.17);
    for (const [lx, lz] of [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.44, 6), ironMat);
      leg.position.set(lx, 0.22, lz);
      chair.add(leg);
    }
    chair.add(seat, backLoop);
    bistroSet.add(chair);
  }
  addFurnitureShadow(bistroSet, 1.72, 1.05, 0.015);
  scene.add(bistroSet);

  // 9h. Tráfico urbano muy ligero y sereno: 2 autos + 1 motocarro compacto con colores locales por ciudad
  const trafficWheelGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.16, 8);
  trafficWheelGeo.rotateZ(Math.PI / 2);
  const trafficWheelMat = new THREE.MeshStandardMaterial({ color: 0x1f2429, roughness: 0.8 });
  const trafficWindowMat = new THREE.MeshStandardMaterial({ color: 0x243242, roughness: 0.2, metalness: 0.6 });

  interface TrafficCar {
    group: THREE.Group;
    bodyMat: THREE.MeshStandardMaterial;
    direction: number;
    baseSpeed: number;
    waitTimer: number;
  }

  const trafficCars: TrafficCar[] = [];
  const carConfigs = [
    { color: 0xf5eedb, length: 2.75, width: 1.32, height: 0.95, z: 12.8, dir: 1, initX: -24, speed: 3.6, initWait: 0, isCompactVan: false },
    { color: 0x38bdf8, length: 2.25, width: 1.24, height: 0.92, z: 10.4, dir: -1, initX: 40, speed: 3.9, initWait: 6.5, isCompactVan: false },
    { color: 0xfbbf24, length: 1.72, width: 0.94, height: 0.98, z: 13.35, dir: 1, initX: -38, speed: 4.3, initWait: 13.5, isCompactVan: true },
  ];

  const carBeamGeo = new THREE.PlaneGeometry(2.4, 4.8);
  carBeamGeo.rotateX(-Math.PI / 2);
  const carHeadlightGeo = new THREE.SphereGeometry(0.08, 6, 6);
  const carTaillightGeo = new THREE.BoxGeometry(0.14, 0.08, 0.04);

  for (const cfg of carConfigs) {
    const carGroup = new THREE.Group();
    carGroup.position.set(cfg.initX, 0.03, cfg.z);
    carGroup.rotation.y = cfg.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    carGroup.visible = cfg.initWait <= 0;

    const bodyMat = new THREE.MeshStandardMaterial({ color: cfg.color, roughness: 0.45, metalness: 0.15 });
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(cfg.width, 0.42, cfg.length), bodyMat);
    chassis.position.y = 0.32;
    chassis.castShadow = !cfg.isCompactVan;
    carGroup.add(chassis);

    const cabinLen = cfg.isCompactVan ? cfg.length * 0.44 : cfg.length * 0.58;
    const cabinH = cfg.height * 0.52;
    const cabinOffsetZ = cfg.isCompactVan ? cfg.length * 0.14 : -cfg.length * 0.06;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(cfg.width * 0.88, cabinH, cabinLen), trafficWindowMat);
    cabin.position.set(0, 0.32 + 0.21 + cabinH * 0.5, cabinOffsetZ);
    carGroup.add(cabin);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(cfg.width * 0.86, 0.05, cabinLen * 0.96), bodyMat);
    roof.position.set(0, 0.32 + 0.21 + cabinH + 0.025, cabinOffsetZ);
    carGroup.add(roof);

    if (cfg.isCompactVan) {
      const cargoBox = new THREE.Mesh(
        new THREE.BoxGeometry(cfg.width * 0.92, cabinH * 0.96, cfg.length * 0.46),
        creamClothMat,
      );
      cargoBox.position.set(0, 0.32 + 0.21 + cabinH * 0.48, -cfg.length * 0.24);
      carGroup.add(cargoBox);
    }

    const wheelOffsetZ = cfg.length * 0.32;
    const wheelOffsetX = cfg.width * 0.52;
    for (const sx of [-wheelOffsetX, wheelOffsetX]) {
      for (const sz of [-wheelOffsetZ, wheelOffsetZ]) {
        const w = new THREE.Mesh(trafficWheelGeo, trafficWheelMat);
        w.position.set(sx, 0.24, sz);
        carGroup.add(w);
      }
    }

    const frontZ = cfg.length * 0.5 + 0.02;
    for (const hx of [-cfg.width * 0.35, cfg.width * 0.35]) {
      const hl = new THREE.Mesh(carHeadlightGeo, SHARED_VEHICLE_HEADLIGHT_MAT);
      hl.position.set(hx, 0.36, frontZ);
      carGroup.add(hl);
    }

    const beam = new THREE.Mesh(carBeamGeo, getSharedVehicleHeadlightBeamMat());
    beam.position.set(0, 0.015, frontZ + 2.4);
    carGroup.add(beam);

    const backZ = -cfg.length * 0.5 - 0.02;
    for (const tx of [-cfg.width * 0.36, cfg.width * 0.36]) {
      const tl = new THREE.Mesh(carTaillightGeo, SHARED_VEHICLE_TAILLIGHT_MAT);
      tl.position.set(tx, 0.38, backZ);
      carGroup.add(tl);
    }

    scene.add(carGroup);
    trafficCars.push({
      group: carGroup,
      bodyMat,
      direction: cfg.dir,
      baseSpeed: cfg.speed,
      waitTimer: cfg.initWait,
    });
  }

  let trafficPaceMult = 1.0;
  const setCityTrafficStyle = (
    vehicleColors: [number, number, number],
    streetPace: number,
  ) => {
    trafficPaceMult = Math.max(0.75, Math.min(1.28, streetPace));
    for (let i = 0; i < trafficCars.length; i++) {
      trafficCars[i].bodyMat.color.setHex(vehicleColors[i % vehicleColors.length]);
    }
  };

  const updateTraffic = (dt: number, speedScale: number) => {
    const activeSpd = Math.max(0, speedScale);
    if (activeSpd === 0) return;
    const effSpd = activeSpd * trafficPaceMult;
    for (let cIdx = 0; cIdx < trafficCars.length; cIdx++) {
      const car = trafficCars[cIdx];
      if (car.waitTimer > 0) {
        car.waitTimer -= effSpd * dt;
        if (car.waitTimer <= 0) {
          car.group.visible = true;
        }
        continue;
      }
      car.group.position.x += car.direction * car.baseSpeed * effSpd * dt;
      if (car.direction > 0 && car.group.position.x > 42) {
        car.group.position.x = -42;
        car.group.visible = false;
        car.waitTimer = (9 + Math.random() * 11) / Math.max(0.85, trafficPaceMult);
      } else if (car.direction < 0 && car.group.position.x < -42) {
        car.group.position.x = 42;
        car.group.visible = false;
        car.waitTimer = (9 + Math.random() * 11) / Math.max(0.85, trafficPaceMult);
      }
    }
  };

  // 9i. Aves lejanas planeando sobre el horizonte del barrio (ultraligeras, sin sombras, solo de día despejado)
  const birdBodyGeo = new THREE.BoxGeometry(0.16, 0.05, 0.08);
  const birdWingGeo = new THREE.BoxGeometry(0.06, 0.02, 0.24);
  const birdFeatherMat = new THREE.MeshLambertMaterial({ color: 0xf8f6f0 });
  const ambientBirds: Array<{
    group: THREE.Group;
    leftWing: THREE.Group;
    rightWing: THREE.Group;
    x: number;
    baseY: number;
    z: number;
    dir: 1 | -1;
    speed: number;
    phase: number;
  }> = [];

  for (const bCfg of [
    { x: -16, y: 9.2, z: -11.4, dir: 1 as const, speed: 2.05, phase: 0.4 },
    { x: -13.6, y: 9.6, z: -12.2, dir: 1 as const, speed: 2.15, phase: 1.9 },
    { x: 14.5, y: 10.3, z: -13.6, dir: -1 as const, speed: 1.85, phase: 3.2 },
  ]) {
    const birdG = new THREE.Group();
    birdG.position.set(bCfg.x, bCfg.y, bCfg.z);
    birdG.rotation.y = bCfg.dir > 0 ? 0 : Math.PI;
    const body = new THREE.Mesh(birdBodyGeo, birdFeatherMat);
    const lPivot = new THREE.Group();
    lPivot.position.set(0, 0.01, -0.04);
    const lWing = new THREE.Mesh(birdWingGeo, birdFeatherMat);
    lWing.position.z = -0.11;
    lPivot.add(lWing);
    const rPivot = new THREE.Group();
    rPivot.position.set(0, 0.01, 0.04);
    const rWing = new THREE.Mesh(birdWingGeo, birdFeatherMat);
    rWing.position.z = 0.11;
    rPivot.add(rWing);
    birdG.add(body, lPivot, rPivot);
    scene.add(birdG);
    ambientBirds.push({
      group: birdG,
      leftWing: lPivot,
      rightWing: rPivot,
      x: bCfg.x,
      baseY: bCfg.y,
      z: bCfg.z,
      dir: bCfg.dir,
      speed: bCfg.speed,
      phase: bCfg.phase,
    });
  }

  let ambientLifeClock = 0;
  const updateAmbientLife = (
    dt: number,
    speedScale: number,
    isNight: boolean,
    isRain: boolean,
  ) => {
    const clampedScale = Math.max(0, Math.min(2.0, speedScale));
    if (dt <= 0 || clampedScale === 0) return;
    ambientLifeClock += dt * clampedScale;

    for (let i = 0; i < ambientSwayProps.length; i++) {
      const sp = ambientSwayProps[i];
      if (!sp.group.visible) continue;
      const sway = Math.sin(ambientLifeClock * 2.1 + sp.phase) * sp.amp;
      if (sp.axis === 'x') {
        sp.obj.rotation.x = sway;
      } else {
        sp.obj.rotation.z = sway;
      }
    }

    const showBirds = !isNight && !isRain;
    for (let i = 0; i < ambientBirds.length; i++) {
      const bird = ambientBirds[i];
      if (bird.group.visible !== showBirds) {
        bird.group.visible = showBirds;
      }
      if (!showBirds) continue;
      bird.x += bird.dir * bird.speed * dt * clampedScale;
      if (bird.dir > 0 && bird.x > 24) bird.x = -24;
      else if (bird.dir < 0 && bird.x < -24) bird.x = 24;
      const flap = Math.sin(ambientLifeClock * 6.4 + bird.phase);
      bird.leftWing.rotation.x = flap * 0.55;
      bird.rightWing.rotation.x = -flap * 0.55;
      bird.group.position.set(
        bird.x,
        bird.baseY + Math.sin(ambientLifeClock * 1.4 + bird.phase) * 0.22,
        bird.z,
      );
    }
  };

  // 10. Decoraciones 3D desbloqueables desde la Tienda de Billetes Dorados (100% movibles)
  const decorFloralArch = new THREE.Group();
  const archPostMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.72 });
  const vineMat = new THREE.MeshStandardMaterial({ color: 0x38b44c, roughness: 0.72 });
  const flowerColors = [0xff6b7a, 0xffc947, 0x5eead4];
  for (const sx of [-0.82, 0.82]) {
    const potBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.24, 10), archPostMat);
    potBase.position.set(sx, 0.12, 0);
    potBase.castShadow = true;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 1.65, 8), archPostMat);
    post.position.set(sx, 0.92, 0);
    post.castShadow = true;
    decorFloralArch.add(potBase, post);
  }
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const x = THREE.MathUtils.lerp(-0.88, 0.88, t);
    const y = i <= 2 || i >= 8 ? (i <= 2 ? 1.38 + i * 0.34 : 1.38 + (10 - i) * 0.34) : 2.15;
    const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.13, 0), vineMat);
    leaf.position.set(x, y, 0);
    leaf.castShadow = true;
    decorFloralArch.add(leaf);
    if (i % 2 === 0) {
      const fMat = new THREE.MeshStandardMaterial({
        color: flowerColors[i % flowerColors.length],
        roughness: 0.55,
      });
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), fMat);
      fl.position.set(x + 0.03, y + 0.05, 0.09);
      decorFloralArch.add(fl);
    }
  }
  decorFloralArch.visible = false;
  tagMovable(decorFloralArch, 'decorFloralArch', movableClickTargets);
  scene.add(decorFloralArch);

  // Lámpara de pie / candelabro artesanal de latón con medallón de reloj (centrada en 0,0,0)
  const decorBrassLamp = new THREE.Group();
  const lampStandBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 0.12, 14), brassMat);
  lampStandBase.position.y = 0.06;
  lampStandBase.castShadow = true;
  const lampStandPole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 2.05, 10), brassMat);
  lampStandPole.position.y = 1.1;
  lampStandPole.castShadow = true;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.03, 8, 20), brassMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 2.08;
  decorBrassLamp.add(lampStandBase, lampStandPole, ring);
  for (let b = 0; b < 4; b++) {
    const ang = (b / 4) * Math.PI * 2;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.072, 8, 8), lampGlowMat);
    bulb.position.set(Math.cos(ang) * 0.36, 2.15, Math.sin(ang) * 0.36);
    decorBrassLamp.add(bulb);
  }
  const clockRim = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.05, 14), brassMat);
  clockRim.rotation.x = Math.PI / 2;
  clockRim.position.set(0, 1.48, 0.05);
  const clockFace = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.056, 14), marbleMat);
  clockFace.rotation.x = Math.PI / 2;
  clockFace.position.set(0, 1.48, 0.056);
  decorBrassLamp.add(clockRim, clockFace);
  decorBrassLamp.visible = false;
  tagMovable(decorBrassLamp, 'decorBrassLamp', movableClickTargets);
  scene.add(decorBrassLamp);

  const decorGoldenMonument = new THREE.Group();
  decorGoldenMonument.position.set(0, 0.07, 0);
  const pedBase = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.22, 0.84), marbleMat);
  pedBase.position.y = 0.11;
  pedBase.castShadow = true;
  const pedCol = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 0.92, 14), marbleMat);
  pedCol.position.y = 0.66;
  pedCol.castShadow = true;
  const pedTop = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.1, 0.68), brassMat);
  pedTop.position.y = 1.16;
  const goldCroissant = createBreadPiece('croissant');
  goldCroissant.scale.setScalar(2.0);
  goldCroissant.position.y = 1.24;
  goldCroissant.traverse((ch) => {
    if ((ch as THREE.Mesh).isMesh) {
      (ch as THREE.Mesh).material = brassMat;
    }
  });
  decorGoldenMonument.add(pedBase, pedCol, pedTop, goldCroissant);
  decorGoldenMonument.visible = false;
  tagMovable(decorGoldenMonument, 'decorGoldenMonument', movableClickTargets);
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

  // Herramienta 1: Báscula de Precisión (Sobremesa)
  const toolPrecisionScale = new THREE.Group();
  const scalePlinth = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.34), marbleMat);
  scalePlinth.position.set(0, 0.025, 0);
  scalePlinth.castShadow = true;
  const scaleFoot = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.07, 0.2), brassMat);
  scaleFoot.position.set(0, 0.085, 0);
  const scalePost = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.032, 0.32, 10), brassMat);
  scalePost.position.set(0, 0.26, 0);
  const scaleBeam = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.028, 0.032), brassMat);
  scaleBeam.position.set(0, 0.41, 0);
  for (const sx of [-0.18, 0.18]) {
    const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.035, 12), copperMat);
    pan.position.set(sx, 0.27, 0);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.14, 6), brassMat);
    stem.position.set(sx, 0.34, 0);
    toolPrecisionScale.add(pan, stem);
  }
  const scaleDough = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), doughMat);
  scaleDough.position.set(-0.18, 0.31, 0);
  toolPrecisionScale.add(scalePlinth, scaleFoot, scalePost, scaleBeam, scaleDough);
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

  // Herramienta 4: Estante de Moldes Artesanales de Cobre (Sobremesa)
  const toolArtisanMolds = new THREE.Group();
  const moldTrayBase = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.045, 0.38), darkWoodMat);
  moldTrayBase.position.set(0, 0.022, 0);
  moldTrayBase.castShadow = true;
  const moldUpperRack = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.04, 0.3), oakMat);
  moldUpperRack.position.set(0, 0.34, -0.03);
  for (const sx of [-0.24, 0.24]) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.32, 8), brassMat);
    rod.position.set(sx, 0.18, -0.03);
    toolArtisanMolds.add(rod);
  }
  for (let m = -1; m <= 1; m++) {
    const tartMold = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.068, 0.075, 12), copperMat);
    tartMold.position.set(m * 0.17, 0.08, 0.05);
    tartMold.castShadow = true;
    const briocheMold = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.055, 0.09, 10), brassMat);
    briocheMold.position.set(m * 0.17, 0.4, -0.03);
    toolArtisanMolds.add(tartMold, briocheMold);
  }
  toolArtisanMolds.add(moldTrayBase, moldUpperRack);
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

  const extraShopItemGroups = createExtraShopItemModels(
    scene,
    {
      oakMat,
      darkWoodMat,
      marbleMat,
      creamMoldingMat,
      brassMat,
      copperMat,
      ironMat,
      steelMat,
      darkSteelMat,
      machineAccentMat,
      doughMat,
      flourMoundMat,
      greenLedMat,
      lampGlowMat,
      glassMat,
    },
    (grp, id) => tagShopItem(grp, id, shopItemClickTargets),
  );

  const shopItemGroups: Record<ShopItemId, THREE.Group> = {
    machArtisanOven: ovenGroups[0],
    machArtisanDisplay: displayGroups[0],
    objCafeTable: tableGroups[0],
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
    ...extraShopItemGroups,
  };

  (Object.keys(shopItemGroups) as ShopItemId[]).forEach((shopId) => {
    tagMovable(shopItemGroups[shopId], shopId, movableClickTargets);
  });

  const legacyOvenAlias = new THREE.Group();
  legacyOvenAlias.visible = false;
  const legacyDisplayAlias = new THREE.Group();
  legacyDisplayAlias.visible = false;
  const legacyTableAlias = new THREE.Group();
  legacyTableAlias.visible = false;

  const partialMovableGroups: Partial<Record<MovableObjectId, THREE.Group>> = {
    station_oven_0: legacyOvenAlias,
    station_oven_1: ovenGroups[1],
    station_display_0: legacyDisplayAlias,
    station_display_1: displayGroups[1],
    station_register: counter,
    station_flour: rack,
    station_table_0: legacyTableAlias,
    station_table_1: tableGroups[1],
    station_table_2: tableGroups[2],
    station_plant_a: indoorPlantA,
    station_plant_b: indoorPlantB,
    station_plant_c: indoorPlantC,
    decorFloralArch,
    decorBrassLamp,
    decorGoldenMonument,
    ...shopItemGroups,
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

    curFloorScaleW = scaleW;
    curFloorScaleD = scaleD;
    interiorFloor.scale.set(scaleW, 1, scaleD);
    interiorFloor.position.set(0, 0.04, centerZ);
    activeFloorMap.repeat.set(baseTileRepeatX * scaleW, baseTileRepeatY * scaleD);

    // Pared trasera retrocede y se ensancha limpiamente
    backWallGroup.position.z = -4.5 - safeD;
    backStretchGroup.scale.x = scaleW;
    backLeftPilaster.position.x = -5.42 - safeW;
    backRightPilaster.position.x = 5.42 + safeW;
    menuGroup.position.x = 2.9 + safeW * 0.3;
    neonGroup.position.x = -3.7 - safeW * 0.35;
    backWindowGroup.position.x = -0.32;

    // Paredes laterales se separan y alargan hacia atrás
    leftWallGroup.position.set(-5.5 - safeW, 0, centerZ);
    leftStretchGroup.scale.z = scaleD;
    rightWallGroup.position.set(5.5 + safeW, 0, centerZ);
    rightStretchGroup.scale.z = scaleD;

    // Alas frontales se ensanchan desde los pilares de la puerta ancha hacia las esquinas
    const wingW = 3.75 + safeW;
    const wingScaleX = wingW / 3.75;
    const wingCenter = 1.75 + wingW / 2;
    frontLeftWing.scale.x = wingScaleX;
    frontLeftWing.position.x = -wingCenter;
    frontRightWing.scale.x = wingScaleX;
    frontRightWing.position.x = wingCenter;

    // Edificios vecinos, estacionamiento, banqueta y mobiliario urbano acompañan la expansión interior
    leftNeighborShop.position.x = -8.6 - safeW;
    rightNeighborShop.position.x = 8.6 + safeW;
    leftPatioGroup.position.set(-10.0, 0, centerZ);
    leftPatioGroup.scale.set(1, 1, scaleD);
    rightPatioGroup.position.set(10.0, 0, centerZ);
    rightPatioGroup.scale.set(1, 1, scaleD);
    parkingLotGroup.position.x = 5.2 + safeW * 0.35;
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

  let curPatioL = false;
  let curPatioR = false;
  let curParking = false;
  const setOutdoorZones = (patioLeft: boolean, patioRight: boolean, parking: boolean) => {
    curPatioL = patioLeft;
    curPatioR = patioRight;
    curParking = parking;
    leftNeighborShop.visible = !curPatioL;
    leftPatioGroup.visible = curPatioL;
    rightNeighborShop.visible = !curPatioR;
    rightPatioGroup.visible = curPatioR;
    parkingLotGroup.visible = curParking;
  };

  // 10.5 Zonas Desbloqueables en el Piso (Barra Café de Olla/Espresso, 2º Horno, Pasteles Fríos y Mesas VIP)
  const floorZoneClickTargets: THREE.Object3D[] = [];
  const coldPastryMeshes: THREE.Object3D[] = [];

  const createPlotFloorTexture = (icon: string, accentHex: number): THREE.CanvasTexture => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, 256, 256);
    const hexStr = `#${accentHex.toString(16).padStart(6, '0')}`;
    ctx.fillStyle = `${hexStr}26`;
    ctx.beginPath();
    ctx.roundRect(14, 14, 228, 228, 28);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 8;
    ctx.setLineDash([22, 14]);
    ctx.beginPath();
    ctx.roundRect(18, 18, 220, 220, 24);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = 'bold 78px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(icon, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    return tex;
  };

  const paintFloorZoneBadge = (
    canvas: HTMLCanvasElement,
    label: string,
    costText: string,
    affordable: boolean,
  ) => {
    const ctx = canvas.getContext('2d')!;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Sombra suave inferior
    ctx.fillStyle = 'rgba(20, 12, 6, 0.34)';
    ctx.beginPath();
    ctx.roundRect(14, 18, w - 28, h - 24, 28);
    ctx.fill();

    // Fondo vibrante estilo tycoon (verde esmeralda cuando alcanza el dinero, ámbar cálido mientras ahorra)
    const grad = ctx.createLinearGradient(0, 8, 0, h - 12);
    if (affordable) {
      grad.addColorStop(0, '#10b981');
      grad.addColorStop(1, '#047857');
    } else {
      grad.addColorStop(0, '#5a2b14');
      grad.addColorStop(1, '#3b190b');
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(10, 10, w - 20, h - 24, 26);
    ctx.fill();

    ctx.lineWidth = 5;
    ctx.strokeStyle = affordable ? '#d1fae5' : '#f5b841';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff9ef';
    ctx.font = '800 30px system-ui, -apple-system, sans-serif';
    ctx.fillText(label, w / 2, 46);

    // Pastilla inferior con costo claro
    ctx.fillStyle = affordable ? '#ecfdf5' : '#fef3c7';
    ctx.beginPath();
    ctx.roundRect(w / 2 - 92, 68, 184, 42, 16);
    ctx.fill();

    ctx.fillStyle = affordable ? '#065f46' : '#92400e';
    ctx.font = '900 30px system-ui, -apple-system, sans-serif';
    ctx.fillText(costText, w / 2, 90);
  };

  const coffeeBarDrinkMeshes: THREE.Object3D[] = [];

  const buildCoffeeBarStructure = (): THREE.Group => {
    const g = new THREE.Group();
    addFurnitureShadow(g, 2.05, 1.38);

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.1, 1.02), darkWoodMat);
    plinth.position.y = 0.05;
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.78, 0.96), oakMat);
    body.position.y = 0.48;
    body.castShadow = true;
    body.receiveShadow = true;
    const frontAccent = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.44, 0.05), crimsonBakeryMat);
    frontAccent.position.set(0, 0.47, 0.475);
    const frontFrame = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.52, 0.04), creamMoldingMat);
    frontFrame.position.set(0, 0.47, 0.47);
    const topSlab = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.09, 1.08), marbleMat);
    topSlab.position.y = 0.91;
    topSlab.castShadow = true;
    topSlab.receiveShadow = true;
    const brassTrim = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.03, 1.1), brassMat);
    brassTrim.position.y = 0.86;
    g.add(plinth, body, frontFrame, frontAccent, brassTrim, topSlab);

    // Máquina de espresso en cobre y cromo (izquierda de la barra)
    const espBase = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.44, 0.44), copperMat);
    espBase.position.set(-0.36, 1.17, -0.1);
    espBase.castShadow = true;
    const espChrome = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.46), ironMat);
    espChrome.position.set(-0.36, 1.06, -0.08);
    const espCap = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.06, 0.46), brassMat);
    espCap.position.set(-0.36, 1.41, -0.1);
    const espGauge = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 12), porcelainMat);
    espGauge.rotation.x = Math.PI / 2;
    espGauge.position.set(-0.36, 1.28, 0.12);
    g.add(espBase, espChrome, espCap, espGauge);

    // Olla de barro artesanal para Café de Olla (derecha de la barra)
    const clayMat = new THREE.MeshStandardMaterial({
      color: 0xb8522d,
      roughness: 0.46,
      metalness: 0.04,
    });
    const ollaBody = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), clayMat);
    ollaBody.scale.set(1.06, 0.92, 1.06);
    ollaBody.position.set(0.38, 1.15, -0.02);
    ollaBody.castShadow = true;
    const ollaNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.12, 12), clayMat);
    ollaNeck.position.set(0.38, 1.35, -0.02);
    const ollaLid = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.04, 12), terracottaTrimMat);
    ollaLid.position.set(0.38, 1.42, -0.02);
    const ollaKnob = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), brassMat);
    ollaKnob.position.set(0.38, 1.46, -0.02);

    // Tazas y bebidas preparadas visibles en tiempo real sobre charola frontal de la barra
    const coasterStrip = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.02, 0.28), oakMat);
    coasterStrip.position.set(-0.02, 0.964, 0.31);
    g.add(coasterStrip);

    const espressoLiquidMat = new THREE.MeshStandardMaterial({ color: 0x3b1f0f, roughness: 0.18 });
    const foamMat = new THREE.MeshStandardMaterial({ color: 0xfff3de, roughness: 0.34 });
    const matchaLiquidMat = new THREE.MeshStandardMaterial({ color: 0x4d9c48, roughness: 0.24 });

    const drinkSpecs: Array<{ x: number; z: number; kind: 'espresso' | 'cappuccino' | 'matcha' }> = [
      { x: -0.46, z: 0.31, kind: 'espresso' },
      { x: -0.28, z: 0.32, kind: 'espresso' },
      { x: -0.09, z: 0.31, kind: 'cappuccino' },
      { x: 0.1, z: 0.32, kind: 'cappuccino' },
      { x: 0.29, z: 0.31, kind: 'matcha' },
      { x: 0.46, z: 0.32, kind: 'matcha' },
    ];
    drinkSpecs.forEach((ds) => {
      const cupGrp = new THREE.Group();
      cupGrp.position.set(ds.x, 0.974, ds.z);
      const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.056, 0.016, 10), porcelainMat);
      saucer.position.y = 0.008;
      const cupH = ds.kind === 'espresso' ? 0.075 : 0.105;
      const cupMat = ds.kind === 'espresso' ? clayMat : porcelainMat;
      const cupBody = new THREE.Mesh(
        new THREE.CylinderGeometry(0.054, 0.04, cupH, 10),
        cupMat,
      );
      cupBody.position.y = 0.016 + cupH * 0.5;
      cupBody.castShadow = true;
      const liquidMat =
        ds.kind === 'matcha'
          ? matchaLiquidMat
          : ds.kind === 'cappuccino'
            ? foamMat
            : espressoLiquidMat;
      const liquid = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.046, 0.014, 10), liquidMat);
      liquid.position.y = 0.016 + cupH - 0.004;
      cupGrp.add(saucer, cupBody, liquid);
      if (ds.kind === 'cappuccino') {
        const foam = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), foamMat);
        foam.scale.set(1, 0.45, 1);
        foam.position.y = 0.016 + cupH + 0.006;
        cupGrp.add(foam);
      }
      cupGrp.visible = false;
      g.add(cupGrp);
      coffeeBarDrinkMeshes.push(cupGrp);
    });

    g.add(ollaBody, ollaNeck, ollaLid, ollaKnob);
    tagStation(g, 'display', clickTargets);
    return g;
  };

  const buildColdPastryCaseStructure = (): THREE.Group => {
    const g = new THREE.Group();
    addFurnitureShadow(g, 2.05, 1.36);

    const coolTrimMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.38,
      roughness: 0.25,
    });
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.1, 0.98), darkWoodMat);
    plinth.position.y = 0.05;
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.66, 0.92), creamMoldingMat);
    base.position.y = 0.42;
    base.castShadow = true;
    base.receiveShadow = true;
    const mintBand = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.14, 0.94), mintAccentMat);
    mintBand.position.y = 0.42;
    const shelfBot = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.07, 0.98), marbleMat);
    shelfBot.position.y = 0.78;
    const shelfMid = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.035, 0.56), porcelainMat);
    shelfMid.position.set(0, 1.12, -0.06);
    const coolLed = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.03, 0.05), coolTrimMat);
    coolLed.position.set(0, 1.43, 0.24);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.06, 0.94), creamMoldingMat);
    canopy.position.y = 1.48;
    const glassDome = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.64, 0.84), glassMat);
    glassDome.position.y = 1.14;
    glassDome.renderOrder = 5;
    g.add(plinth, base, mintBand, shelfBot, shelfMid, coolLed, canopy, glassDome);

    // Pasteles fríos artesanales en 2 niveles bien centrados sobre cada repisa
    const cakeSpecs = [
      { x: -0.48, y: 0.827, z: 0.05, baseCol: 0xfff1f2, icingCol: 0xf43f5e, berryCol: 0xbe123c },
      { x: 0.0, y: 0.827, z: 0.05, baseCol: 0x451a03, icingCol: 0x78350f, berryCol: 0xfbbf24 },
      { x: 0.48, y: 0.827, z: 0.05, baseCol: 0xfef9c3, icingCol: 0xfacc15, berryCol: 0x16a34a },
      { x: -0.42, y: 1.149, z: -0.05, baseCol: 0xfce7f3, icingCol: 0xec4899, berryCol: 0xfff1f2 },
      { x: 0.0, y: 1.149, z: -0.05, baseCol: 0xfef3c7, icingCol: 0xd97706, berryCol: 0x78350f },
      { x: 0.42, y: 1.149, z: -0.05, baseCol: 0xe0f2fe, icingCol: 0x38bdf8, berryCol: 0x1d4ed8 },
    ];
    cakeSpecs.forEach((ck) => {
      const cakeGrp = new THREE.Group();
      cakeGrp.position.set(ck.x, ck.y, ck.z);
      const platter = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.022, 14), porcelainMat);
      const layer1 = new THREE.Mesh(
        new THREE.CylinderGeometry(0.15, 0.155, 0.11, 14),
        new THREE.MeshStandardMaterial({ color: ck.baseCol, roughness: 0.45 }),
      );
      layer1.position.y = 0.066;
      layer1.castShadow = true;
      const frosting = new THREE.Mesh(
        new THREE.CylinderGeometry(0.155, 0.145, 0.04, 14),
        new THREE.MeshStandardMaterial({ color: ck.icingCol, roughness: 0.25 }),
      );
      frosting.position.y = 0.135;
      const topper = new THREE.Mesh(
        new THREE.SphereGeometry(0.038, 8, 8),
        new THREE.MeshStandardMaterial({ color: ck.berryCol, roughness: 0.25 }),
      );
      topper.position.y = 0.175;
      cakeGrp.add(platter, layer1, frosting, topper);
      g.add(cakeGrp);
      coldPastryMeshes.push(cakeGrp);
    });

    tagStation(g, 'display', clickTargets);
    return g;
  };

  const buildVipTablesZoneStructure = (): THREE.Group => {
    const g = new THREE.Group();
    // Alfombra VIP carmesí con marco dorado sobre el suelo
    const rugBorder = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.022, 1.66), brassMat);
    rugBorder.position.y = 0.072;
    const rugCenter = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.028, 1.54), crimsonBakeryMat);
    rugCenter.position.y = 0.076;
    rugCenter.receiveShadow = true;
    g.add(rugBorder, rugCenter);

    // Mesa VIP redonda con mantel blanco, cubremantel carmesí y torre dorada de postres
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.22, 0.68, 12), brassMat);
    leg.position.y = 0.36;
    const cloth = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.54, 0.44, 16), creamClothMat);
    cloth.position.y = 0.52;
    cloth.castShadow = true;
    const redCap = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.49, 0.1, 16), crimsonBakeryMat);
    redCap.position.y = 0.72;
    const goldRim = new THREE.Mesh(new THREE.TorusGeometry(0.49, 0.022, 8, 20), brassMat);
    goldRim.rotation.x = Math.PI / 2;
    goldRim.position.y = 0.77;
    // Torre de postres dorada
    const standPole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.035, 0.28, 8), brassMat);
    standPole.position.y = 0.91;
    const tierBot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.02, 14), porcelainMat);
    tierBot.position.y = 0.84;
    const tierTop = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.02, 14), porcelainMat);
    tierTop.position.y = 0.98;
    const vipPastry = createBreadPiece('tarta');
    vipPastry.scale.setScalar(0.5);
    vipPastry.position.y = 1.0;
    g.add(leg, cloth, redCap, goldRim, standPole, tierBot, tierTop, vipPastry);

    // 2 sillones VIP acolchados enfrentados
    for (const side of [-1, 1]) {
      const chair = new THREE.Group();
      chair.position.set(0, 0, side * 0.62);
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.11, 0.4), crimsonBakeryMat);
      seat.position.y = 0.44;
      seat.castShadow = true;
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.44, 0.09), crimsonBakeryMat);
      back.position.set(0, 0.66, side * 0.18);
      back.castShadow = true;
      const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.045, 0.1), brassMat);
      goldTrim.position.set(0, 0.88, side * 0.18);
      for (const lx of [-0.15, 0.15]) {
        for (const lz of [-0.14, 0.14]) {
          const cLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.018, 0.38, 6), brassMat);
          cLeg.position.set(lx, 0.21, lz);
          chair.add(cLeg);
        }
      }
      chair.add(seat, back, goldTrim);
      g.add(chair);
    }

    // Postes dorados VIP en el borde derecho hacia el pasillo
    for (const pz of [-0.52, 0.52]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.032, 0.68, 8), brassMat);
      post.position.set(0.76, 0.36, pz);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), brassMat);
      ball.position.set(0.76, 0.72, pz);
      g.add(post, ball);
    }
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.04, 8), crimsonBakeryMat);
    rope.rotation.x = Math.PI / 2;
    rope.position.set(0.76, 0.58, 0);
    g.add(rope);

    tagStation(g, 'seating', clickTargets);
    return g;
  };

  const floorZones = {} as Record<BakeryFloorZoneId, FloorZoneSceneNode>;

  FLOOR_ZONES_CATALOG.forEach((cfg) => {
    const plotGroup = new THREE.Group();
    plotGroup.position.set(cfg.x, 0, cfg.z);

    const floorTex = createPlotFloorTexture(cfg.icon, cfg.accentHex);
    const borderMat = new THREE.MeshBasicMaterial({
      map: floorTex,
      transparent: true,
      opacity: 0.94,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const plotPlane = new THREE.Mesh(new THREE.PlaneGeometry(cfg.width, cfg.depth), borderMat);
    plotPlane.rotation.x = -Math.PI / 2;
    plotPlane.position.y = 0.088;
    plotGroup.add(plotPlane);

    // Hitbox invisible ligeramente más amplia y elevada para clic/toque súper preciso en móvil y escritorio
    const hitBox = new THREE.Mesh(
      new THREE.BoxGeometry(cfg.width + 0.24, 0.88, cfg.depth + 0.24),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    hitBox.position.y = 0.44;
    plotGroup.add(hitBox);

    const badgeCanvas = document.createElement('canvas');
    badgeCanvas.width = 420;
    badgeCanvas.height = 132;
    paintFloorZoneBadge(badgeCanvas, `${cfg.icon} ${cfg.shortNameEs}`, `$${cfg.cost}`, false);
    const badgeTex = new THREE.CanvasTexture(badgeCanvas);
    badgeTex.colorSpace = THREE.SRGBColorSpace;
    const badgeMat = new THREE.SpriteMaterial({
      map: badgeTex,
      transparent: true,
      depthTest: false,
    });
    const badgeSprite = new THREE.Sprite(badgeMat);
    badgeSprite.position.set(0, 1.05, 0);
    badgeSprite.scale.set(1.75, 0.56, 1);
    badgeSprite.renderOrder = 18;
    plotGroup.add(badgeSprite);

    plotGroup.traverse((ch) => {
      ch.userData.floorZoneId = cfg.id;
    });
    floorZoneClickTargets.push(plotGroup);
    scene.add(plotGroup);

    let structureGroup: THREE.Group;
    if (cfg.id === 'second_oven') {
      structureGroup = ovenGroups[1];
    } else if (cfg.id === 'coffee_bar') {
      structureGroup = buildCoffeeBarStructure();
      structureGroup.position.set(cfg.x, 0, cfg.z);
      structureGroup.visible = false;
      tagMovable(structureGroup, 'zone_coffee_bar', movableClickTargets);
      scene.add(structureGroup);
    } else if (cfg.id === 'cold_pastry_case') {
      structureGroup = buildColdPastryCaseStructure();
      structureGroup.position.set(cfg.x, 0, cfg.z);
      structureGroup.visible = false;
      tagMovable(structureGroup, 'zone_cold_pastry_case', movableClickTargets);
      scene.add(structureGroup);
    } else {
      structureGroup = buildVipTablesZoneStructure();
      structureGroup.position.set(cfg.x, 0, cfg.z);
      structureGroup.visible = false;
      tagMovable(structureGroup, 'zone_vip_tables', movableClickTargets);
      scene.add(structureGroup);
    }

    floorZones[cfg.id] = {
      id: cfg.id,
      plotGroup,
      structureGroup,
      badgeSprite,
      badgeCanvas,
      badgeTex,
      borderMat,
      lastBadgeKey: '',
    };
  });

  const movableGroups: Record<MovableObjectId, THREE.Group> = {
    ...(partialMovableGroups as Record<MovableObjectId, THREE.Group>),
    zone_coffee_bar: floorZones.coffee_bar.structureGroup,
    zone_cold_pastry_case: floorZones.cold_pastry_case.structureGroup,
    zone_vip_tables: floorZones.vip_tables_zone.structureGroup,
  };

  const updateFloorZoneBadge = (
    zoneId: BakeryFloorZoneId,
    label: string,
    costText: string,
    affordable: boolean,
  ) => {
    const node = floorZones[zoneId];
    if (!node) return;
    const key = `${label}|${costText}|${affordable ? 1 : 0}`;
    if (node.lastBadgeKey === key) return;
    node.lastBadgeKey = key;
    paintFloorZoneBadge(node.badgeCanvas, label, costText, affordable);
    node.badgeTex.needsUpdate = true;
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
    ovenGroups,
    ovenTrayStacks,
    displayGroups,
    counterGroup: counter,
    displayBreadMeshes,
    secondaryDisplayBreadMeshes,
    coldPastryMeshes,
    coffeeBarDrinkMeshes,
    counterPastryMeshes,
    flourSackMeshes,
    openSignMesh,
    openSignMat,
    extraTables,
    bakerGroup,
    bakerHeadGroup,
    bakerLeftArm,
    bakerRightArm,
    bakerTrayGroup,
    bakerTrayStackMeshes,
    bakerLeftLeg,
    bakerRightLeg,
    bakerApronMat,
    bakerHatMat,
    bakerScarfMat,
    bakerVipAuraGroup,
    panBotGroup,
    panBotHeadGroup,
    panBotLeftArm,
    panBotRightArm,
    panBotBodyMat,
    panBotHeadMat,
    panBotAntennaTip,
    serverGroup,
    serverLeftLeg,
    serverRightLeg,
    serverLeftArm,
    serverRightArm,
    serverTrayGroup,
    cleanerGroup,
    cleanerLeftLeg,
    cleanerRightLeg,
    cleanerLeftArm,
    cleanerRightArm,
    cleanerBroomGroup,
    baristaGroup,
    baristaLeftLeg,
    baristaRightLeg,
    baristaLeftArm,
    baristaRightArm,
    promoterGroup,
    promoterLeftArm,
    promoterRightArm,
    promoterVariantGroups,
    nightGuardGroup,
    nightGuardLeftLeg,
    nightGuardRightLeg,
    nightGuardLeftArm,
    nightGuardRightArm,
    nightGuardFlashlightMat,
    thiefGroup,
    thiefBodyPivot,
    thiefLeftLeg,
    thiefRightLeg,
    thiefLeftArm,
    thiefRightArm,
    thiefAlertBeacon,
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
    movableGroups,
    movableClickTargets,
    updateExpansion,
    setOutdoorZones,
    setFloorStyleMap: (tex: THREE.CanvasTexture) => {
      activeFloorMap = tex;
      activeFloorMap.repeat.set(
        baseTileRepeatX * curFloorScaleW,
        baseTileRepeatY * curFloorScaleD,
      );
      activeFloorMap.needsUpdate = true;
      floorMat.map = activeFloorMap;
      floorMat.needsUpdate = true;
    },
    setAwningStyle: (style: AwningStyleConfig, bakeryName: string, lang: 'es' | 'en' = 'es') => {
      activeAwningStyle = style;
      if (awningTex.image instanceof HTMLCanvasElement) {
        paintAwningCanvas(awningTex.image, style);
        awningTex.needsUpdate = true;
      }
      // Si el letrero está en modo clásico, sincronizar con el toldo; si tiene estilo propio, mantener estilo propio
      if (activeFacadeSignStyle.id === 'artisan_warm') {
        facadeSignFrameMat.color.setHex(style.signFrameHexNum);
        const displayTitle = (bakeryName.trim() || 'Miga Mía').toUpperCase();
        const facadeSubtitle =
          lang === 'en' ? '★ ARTISAN BAKERY ★' : '★ HORNO ARTESANAL ★';
        if (facadeSignTex.image instanceof HTMLCanvasElement) {
          paintGlowingSignCanvas(facadeSignTex.image, displayTitle, facadeSubtitle, style);
          facadeSignTex.needsUpdate = true;
        }
      }
    },
    setChefOutfit: (outfit: ChefOutfitConfig) => {
      bakerApronMat.color.setHex(outfit.jacketHex);
      bakerApronMat.roughness = outfit.jacketRoughness;
      bakerApronMat.needsUpdate = true;

      bakerBibTintMat.color.setHex(outfit.apronHex);
      bakerBibTintMat.roughness = outfit.apronRoughness;
      bakerBibTintMat.metalness = outfit.apronMetalness;
      bakerBibTintMat.needsUpdate = true;

      bakerScarfMat.color.setHex(outfit.scarfHex);
      if (outfit.emissiveHex !== undefined && outfit.emissiveIntensity) {
        bakerScarfMat.emissive.setHex(outfit.emissiveHex);
        bakerScarfMat.emissiveIntensity = outfit.emissiveIntensity * 0.7;
      } else {
        bakerScarfMat.emissive.setHex(0x000000);
        bakerScarfMat.emissiveIntensity = 0;
      }
      bakerScarfMat.needsUpdate = true;

      bakerHatMat.color.setHex(outfit.hatHex);
      bakerHatMat.metalness = outfit.hatMetalness;
      bakerHatMat.roughness = outfit.hatRoughness;
      if (outfit.emissiveHex !== undefined && outfit.emissiveIntensity) {
        bakerHatMat.emissive.setHex(outfit.emissiveHex);
        bakerHatMat.emissiveIntensity = outfit.emissiveIntensity;
      } else {
        bakerHatMat.emissive.setHex(0x000000);
        bakerHatMat.emissiveIntensity = 0;
      }
      bakerHatMat.needsUpdate = true;

      bakerHatRibbonMat.color.setHex(outfit.hatBandHex);
      bakerHatRibbonMat.needsUpdate = true;

      pantsMat.color.setHex(outfit.pantsHex);
      pantsMat.needsUpdate = true;

      bakerVipAuraGroup.visible = Boolean(outfit.hasParticles);
    },
    setFacadeSignStyle: (
      signStyle: FacadeSignStyleConfig,
      bakeryName: string,
      lang: 'es' | 'en' = 'es',
    ) => {
      activeFacadeSignStyle = signStyle;
      facadeSignFrameMat.color.setHex(
        signStyle.id === 'artisan_warm'
          ? activeAwningStyle.signFrameHexNum
          : signStyle.frameHexNum,
      );
      facadeSignFrameMat.needsUpdate = true;
      facadeSignMat.emissive.setHex(signStyle.emissiveHexNum);
      facadeSignMat.emissiveIntensity = signStyle.emissiveIntensity;
      facadeSignMat.needsUpdate = true;
      marqueeBulbMat.color.set(signStyle.bulbHex);
      marqueeBulbMat.emissive.set(signStyle.bulbHex);
      marqueeBulbMat.needsUpdate = true;

      const displayTitle = (bakeryName.trim() || 'Miga Mía').toUpperCase();
      const facadeSubtitle =
        lang === 'en' ? '★ ARTISAN BAKERY ★' : '★ HORNO ARTESANAL ★';
      if (facadeSignTex.image instanceof HTMLCanvasElement) {
        const palette =
          signStyle.id === 'artisan_warm'
            ? activeAwningStyle
            : {
                signBgTopHex: signStyle.bgTopHex,
                signBgBottomHex: signStyle.bgBottomHex,
                signBorderHex: signStyle.borderHex,
                signSubtitleHex: signStyle.subtitleHex,
                signTextHex: signStyle.textHex,
              };
        paintGlowingSignCanvas(facadeSignTex.image, displayTitle, facadeSubtitle, palette);
        facadeSignTex.needsUpdate = true;
      }
    },
    setFacadePlanterStyle: (style: FacadePlanterStyleConfig) => {
      entrancePlanterBoxMat.color.setHex(style.boxHex);
      entrancePlanterBoxMat.needsUpdate = true;
      entrancePlanterTrimMat.color.setHex(style.trimHex);
      entrancePlanterTrimMat.needsUpdate = true;
      leafMat.color.setHex(style.leafDarkHex);
      leafMat.needsUpdate = true;
      leafLightMat.color.setHex(style.leafLightHex);
      leafLightMat.needsUpdate = true;
      for (let i = 0; i < entranceFlowerMats.length; i++) {
        entranceFlowerMats[i].color.setHex(style.flowerPalette[i % style.flowerPalette.length]);
        entranceFlowerMats[i].needsUpdate = true;
      }
    },
    setFrontWallCutaway,
    setPerimeterWallFinish,
    floorGrimeSpots,
    updateBakerySignName: (bakeryName: string, lang: 'es' | 'en' = 'es') => {
      const displayTitle = (bakeryName.trim() || 'Miga Mía').toUpperCase();
      const facadeSubtitle =
        lang === 'en' ? '★ ARTISAN BAKERY ★' : '★ HORNO ARTESANAL ★';
      const menuLines =
        lang === 'en'
          ? ['Baguette · Croissant', 'Sourdough Loaf', 'Fresh Baked Daily']
          : ['Baguette · Croissant', 'Hogaza Masa Madre', 'Horneado Cada Día'];

      if (facadeSignTex.image instanceof HTMLCanvasElement) {
        const palette =
          activeFacadeSignStyle.id === 'artisan_warm'
            ? activeAwningStyle
            : {
                signBgTopHex: activeFacadeSignStyle.bgTopHex,
                signBgBottomHex: activeFacadeSignStyle.bgBottomHex,
                signBorderHex: activeFacadeSignStyle.borderHex,
                signSubtitleHex: activeFacadeSignStyle.subtitleHex,
                signTextHex: activeFacadeSignStyle.textHex,
              };
        paintGlowingSignCanvas(facadeSignTex.image, displayTitle, facadeSubtitle, palette);
        facadeSignTex.needsUpdate = true;
      }
      if (menuTex.image instanceof HTMLCanvasElement) {
        paintChalkboardCanvas(menuTex.image, displayTitle, menuLines);
        menuTex.needsUpdate = true;
      }
    },
    floorZones,
    floorZoneClickTargets,
    updateFloorZoneBadge,
    easelBoardMat,
    exteriorSpecialBoard,
    exteriorSpecialBoardMat,
    clickTargets,
    contactShadowTex,
    plasterMat,
    wainscotMat,
    floorMat,
    brickMat,
    pastelRoofMat,
    pastelSlateRoofMat,
    neighborWallMats,
    treeCrownMat,
    treeAccentMat,
    trunkMat,
    groundMat,
    sidewalkMat,
    curbMat,
    streetMat,
    crosswalkStripeMat,
    regionalLanternMat,
    setCityEnvironmentStyle,
    cityShutterMat,
    cityTrimMat,
    marqueeBulbMat,
    lampGlowMat,
    lampPoolMat,
    warmWindowMat,
    bakeryWarmGlowMat,
    warmLedMat,
    vehicleHeadlightMat: SHARED_VEHICLE_HEADLIGHT_MAT,
    vehicleHeadlightBeamMat: getSharedVehicleHeadlightBeamMat(),
    vehicleTaillightMat: SHARED_VEHICLE_TAILLIGHT_MAT,
    setCityTrafficStyle,
    updateTraffic,
    updateAmbientLife,
  };
}

const EVO_COPPER_MAT = new THREE.MeshStandardMaterial({
  color: 0xc26c38,
  roughness: 0.32,
  metalness: 0.62,
});
const EVO_BRASS_MAT = new THREE.MeshStandardMaterial({
  color: 0xd9a038,
  roughness: 0.28,
  metalness: 0.72,
});
const EVO_GOLD_MAT = new THREE.MeshStandardMaterial({
  color: 0xfbbf24,
  emissive: 0x92400e,
  emissiveIntensity: 0.22,
  roughness: 0.22,
  metalness: 0.84,
});
const EVO_DARK_IRON_MAT = new THREE.MeshStandardMaterial({
  color: 0x262930,
  roughness: 0.5,
  metalness: 0.55,
});
const EVO_WARM_GEM_MAT = new THREE.MeshStandardMaterial({
  color: 0xfef08a,
  emissive: 0xf59e0b,
  emissiveIntensity: 1.15,
  roughness: 0.2,
});
const EVO_PIP_LIT_MAT = new THREE.MeshStandardMaterial({
  color: 0xfef08a,
  emissive: 0xf59e0b,
  emissiveIntensity: 1.35,
  roughness: 0.22,
});
const EVO_PIP_DIM_MAT = new THREE.MeshStandardMaterial({
  color: 0x44403c,
  roughness: 0.75,
});
const EVO_BOX_PROBE = new THREE.Box3();
const EVO_SIZE_PROBE = new THREE.Vector3();
const EVO_CENTER_PROBE = new THREE.Vector3();

/**
 * Actualiza visualmente cada objeto/horno 3D según su nivel (Nv. 1..25)
 * agregando acabados de cobre, latón, galgas, luces piloto, coronas y barra de nivel.
 * Solo reconstruye cuando el nivel cambia (0 trabajo por frame).
 */
export function syncObjectVisualEvolution(
  id: MovableObjectId,
  grp: THREE.Group,
  level: number,
): void {
  const safeLv = Math.max(1, Math.min(25, Math.floor(level || 1)));
  if (grp.userData.renderedEvoLevel === safeLv) return;

  if (!grp.userData.evoBox) {
    const prevX = grp.position.x;
    const prevY = grp.position.y;
    const prevZ = grp.position.z;
    const prevRot = grp.rotation.y;
    grp.position.set(0, 0, 0);
    grp.rotation.y = 0;
    grp.updateMatrixWorld(true);
    EVO_BOX_PROBE.setFromObject(grp);
    EVO_BOX_PROBE.getSize(EVO_SIZE_PROBE);
    EVO_BOX_PROBE.getCenter(EVO_CENTER_PROBE);
    grp.position.set(prevX, prevY, prevZ);
    grp.rotation.y = prevRot;
    grp.userData.evoBox = {
      sx: Math.max(0.32, Math.min(2.3, EVO_SIZE_PROBE.x)),
      sy: Math.max(0.28, Math.min(2.8, EVO_SIZE_PROBE.y)),
      sz: Math.max(0.32, Math.min(2.1, EVO_SIZE_PROBE.z)),
      cx: Math.max(-0.4, Math.min(0.4, EVO_CENTER_PROBE.x)),
      cz: Math.max(-0.4, Math.min(0.4, EVO_CENTER_PROBE.z)),
    };
  }

  let evoGroup = grp.getObjectByName('__evoDecor') as THREE.Group | undefined;
  if (evoGroup) {
    evoGroup.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
      }
    });
    evoGroup.clear();
  } else {
    evoGroup = new THREE.Group();
    evoGroup.name = '__evoDecor';
    grp.add(evoGroup);
  }

  grp.userData.renderedEvoLevel = safeLv;
  if (safeLv <= 1) return;

  const box = grp.userData.evoBox as {
    sx: number;
    sy: number;
    sz: number;
    cx: number;
    cz: number;
  };
  const baseId = getBaseMovableId(id);
  const isOven =
    baseId === 'machArtisanOven' ||
    baseId === 'station_oven_0' ||
    baseId === 'station_oven_1' ||
    baseId === 'machineConvectionOven' ||
    baseId === 'machStoneDeckOven' ||
    baseId === 'machSteamRotaryOven';

  const trimMat =
    safeLv >= 16 ? EVO_GOLD_MAT : safeLv >= 6 ? EVO_BRASS_MAT : EVO_COPPER_MAT;

  // 1) Moldura inferior evolutiva envolviendo el perímetro
  const baseTrim = new THREE.Mesh(
    new THREE.BoxGeometry(box.sx + 0.06, 0.045, box.sz + 0.06),
    trimMat,
  );
  baseTrim.position.set(box.cx, 0.028, box.cz);
  evoGroup.add(baseTrim);

  // 2) Barra frontal de progreso de nivel (5 indicadores iluminados dentro del tier actual)
  const tierPips = ((safeLv - 1) % 5) + 1;
  const pipSpan = Math.min(0.46, box.sx * 0.55);
  const barBacking = new THREE.Mesh(
    new THREE.BoxGeometry(pipSpan + 0.06, 0.042, 0.032),
    EVO_DARK_IRON_MAT,
  );
  const barY = isOven ? 1.12 : Math.min(box.sy * 0.35, 0.36);
  const frontZ = box.cz + box.sz * 0.5 + 0.025;
  barBacking.position.set(box.cx, barY, frontZ);
  evoGroup.add(barBacking);
  for (let p = 0; p < 5; p++) {
    const px = box.cx + (p - 2) * (pipSpan / 5);
    const pip = new THREE.Mesh(
      new THREE.BoxGeometry(pipSpan / 7, 0.022, 0.04),
      p < tierPips ? EVO_PIP_LIT_MAT : EVO_PIP_DIM_MAT,
    );
    pip.position.set(px, barY, frontZ + 0.004);
    evoGroup.add(pip);
  }

  // 3) Detalles progresivos por nivel (Nv. 3+, 6+, 10+, 15+, 20+)
  if (safeLv >= 3) {
    if (isOven) {
      const copperRail = new THREE.Mesh(
        new THREE.BoxGeometry(box.sx * 0.86, 0.045, 0.045),
        EVO_COPPER_MAT,
      );
      copperRail.position.set(box.cx, 1.32, frontZ + 0.01);
      evoGroup.add(copperRail);
    } else {
      const collar = new THREE.Mesh(
        new THREE.BoxGeometry(box.sx + 0.04, 0.03, box.sz + 0.04),
        trimMat,
      );
      collar.position.set(box.cx, Math.max(0.18, box.sy * 0.52), box.cz);
      evoGroup.add(collar);
    }
  }

  if (safeLv >= 6) {
    if (isOven) {
      const chimneyCap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.19, 0.07, 12),
        trimMat,
      );
      chimneyCap.position.set(box.cx, 2.82, box.cz - 0.2);
      const leftGauge = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.09, 0.05, 12),
        EVO_BRASS_MAT,
      );
      leftGauge.rotation.x = Math.PI / 2;
      leftGauge.position.set(box.cx - 0.68, 1.76, box.cz + 0.58);
      evoGroup.add(chimneyCap, leftGauge);
    } else {
      const cornerOffsets: Array<[number, number]> = [
        [-box.sx * 0.46, -box.sz * 0.46],
        [box.sx * 0.46, -box.sz * 0.46],
        [-box.sx * 0.46, box.sz * 0.46],
        [box.sx * 0.46, box.sz * 0.46],
      ];
      for (const [ox, oz] of cornerOffsets) {
        const stud = new THREE.Mesh(
          new THREE.BoxGeometry(0.045, Math.min(box.sy * 0.72, 0.65), 0.045),
          trimMat,
        );
        stud.position.set(box.cx + ox, Math.min(box.sy * 0.36, 0.33), box.cz + oz);
        evoGroup.add(stud);
      }
    }
  }

  if (safeLv >= 10) {
    const pilotGem = new THREE.Mesh(
      new THREE.OctahedronGeometry(isOven ? 0.075 : 0.045, 0),
      EVO_WARM_GEM_MAT,
    );
    pilotGem.position.set(
      box.cx,
      isOven ? 1.98 : Math.min(box.sy + 0.05, 1.4),
      isOven ? box.cz + 0.56 : box.cz,
    );
    evoGroup.add(pilotGem);
  }

  if (safeLv >= 15) {
    const crownBand = new THREE.Mesh(
      new THREE.BoxGeometry(box.sx * 0.72, 0.055, box.sz * 0.72),
      EVO_GOLD_MAT,
    );
    crownBand.position.set(box.cx, isOven ? 2.02 : box.sy * 0.88, box.cz);
    evoGroup.add(crownBand);
  }

  if (safeLv >= 20) {
    const royalFinial = new THREE.Mesh(
      new THREE.OctahedronGeometry(isOven ? 0.11 : 0.065, 1),
      EVO_GOLD_MAT,
    );
    royalFinial.position.set(box.cx, isOven ? 2.94 : box.sy + 0.12, isOven ? box.cz - 0.2 : box.cz);
    const frontCrest = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.09, 0.025, 8),
      EVO_GOLD_MAT,
    );
    frontCrest.rotation.x = Math.PI / 2;
    frontCrest.position.set(box.cx, isOven ? 0.68 : box.sy * 0.58, frontZ + 0.02);
    evoGroup.add(royalFinial, frontCrest);
  }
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
  dineInTray: THREE.Group;
  visitModeBadge: THREE.Sprite;
  visitModeKind: 'express_takeaway' | 'dine_in' | null;
  moodBadge: THREE.Mesh;
  moodMat: THREE.MeshBasicMaterial;
  patienceGroup: THREE.Group;
  patienceFill: THREE.Mesh;
  patienceFillMat: THREE.MeshBasicMaterial;
  reactionBubble: THREE.Sprite;
  reactionKind: string | null;
  payBadge: THREE.Group;
  vipStar: THREE.Mesh | null;
  vipBadge: THREE.Sprite | null;
  animSeed: number;
  walkAmp: number;
}

// Geometrías y material compartidos para la barra de paciencia y distintivos VIP/Crítico (mínimo costo GPU en Android gama baja)
const PATIENCE_BAR_BG_GEO = new THREE.PlaneGeometry(0.56, 0.088);
const PATIENCE_BAR_FILL_GEO = new THREE.PlaneGeometry(0.5, 0.052);
const PATIENCE_BAR_BG_MAT = new THREE.MeshBasicMaterial({
  color: 0x1e130c,
  transparent: true,
  opacity: 0.78,
  depthTest: false,
  depthWrite: false,
});
const REACTION_PLACEHOLDER_MAT = new THREE.SpriteMaterial({
  transparent: true,
  opacity: 0,
  depthTest: false,
  depthWrite: false,
});

function createVipBadgeSpriteMaterial(kind: 'frequent' | 'critic'): THREE.SpriteMaterial {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 64, 64);

    // Sombra suave inferior
    ctx.fillStyle = 'rgba(30, 14, 5, 0.28)';
    ctx.beginPath();
    ctx.arc(32, 34, 24, 0, Math.PI * 2);
    ctx.fill();

    // Medallón circular con borde dorado de alto contraste
    const grad = ctx.createLinearGradient(10, 8, 54, 56);
    if (kind === 'critic') {
      grad.addColorStop(0, '#be123c');
      grad.addColorStop(1, '#7f1d1d');
    } else {
      grad.addColorStop(0, '#fde047');
      grad.addColorStop(1, '#d97706');
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(32, 31, 23, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineWidth = 3.5;
    ctx.strokeStyle = kind === 'critic' ? '#fde047' : '#fffbeb';
    ctx.stroke();

    if (kind === 'critic') {
      // Gorro de chef / crítico en blanco nítido con cinta dorada
      ctx.fillStyle = '#fffdf7';
      ctx.beginPath();
      ctx.arc(23, 25, 8.5, 0, Math.PI * 2);
      ctx.arc(32, 21, 9.5, 0, Math.PI * 2);
      ctx.arc(41, 25, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(21, 27, 22, 13);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(21, 36, 22, 4);
      // Pequeña estrella dorada en el centro del gorro
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? 5.2 : 2.3;
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const px = 32 + Math.cos(a) * r;
        const py = 27 + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    } else {
      // Estrella VIP nítida con contorno cálido
      ctx.fillStyle = '#fffef5';
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? 14.5 : 6.4;
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const px = 32 + Math.cos(a) * r;
        const py = 31 + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
}

const VIP_BADGE_STAR_MAT = createVipBadgeSpriteMaterial('frequent');
const CRITIC_BADGE_HAT_MAT = createVipBadgeSpriteMaterial('critic');

const SKIN_TONES = [0xf9d5b6, 0xf0c49b, 0xdda57a, 0xbc7e54, 0xfce0c8];
const PANTS_COLORS = [0x25497a, 0x2c3240, 0x5c4632, 0x1f6b60, 0x5d3560, 0x3b4859];
const SCARF_COLORS = [0xffcf33, 0x22d3be, 0xf04e5e, 0xfff7e6, 0x9b72f2, 0xff7b29];
const SHOE_COLORS = [0x452815, 0x201e22, 0x7d3622, 0x243b55];
const HAT_COLORS = [0xe63946, 0x16b8a6, 0xf5b82e, 0x7c4dff, 0x2563eb];

// Geometrías y materiales compartidos de clientes (reutiliza stylizedCharacterKit para máximos FPS)
const CUST_SHADOW_GEO = new THREE.PlaneGeometry(0.8, 0.8);
const CUST_VIP_STAR_GEO = new THREE.OctahedronGeometry(0.105, 0);
const CUST_MOOD_GEO = new THREE.OctahedronGeometry(0.09, 0);
const CUST_COIN_GEO = new THREE.CylinderGeometry(0.11, 0.11, 0.032, 16);
const CUST_RING_GEO = new THREE.TorusGeometry(0.155, 0.018, 8, 22);

const CUST_SHIRT_MAT = CHAR_CREAM_SHIRT_MAT;
const CUST_CRITIC_HAT_MAT = new THREE.MeshStandardMaterial({
  color: 0x8f1d45,
  roughness: 0.42,
  metalness: 0.12,
});
const CUST_VIP_HAT_MAT = new THREE.MeshStandardMaterial({
  color: 0xf2b52c,
  roughness: 0.34,
  metalness: 0.46,
});
const CUST_CRITIC_RIBBON_MAT = new THREE.MeshStandardMaterial({
  color: 0xffd15c,
  roughness: 0.28,
  metalness: 0.42,
});
const CUST_VIP_RIBBON_MAT = new THREE.MeshStandardMaterial({
  color: 0x16a89a,
  roughness: 0.38,
});
const CUST_VIP_STAR_MAT = new THREE.MeshStandardMaterial({
  color: 0xffd15c,
  emissive: 0xf59e0b,
  emissiveIntensity: 0.72,
  roughness: 0.2,
  metalness: 0.85,
});
const CUST_MOOD_MAT = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
const CUST_COIN_MAT = new THREE.MeshStandardMaterial({
  color: 0xfcd34d,
  emissive: 0xf59e0b,
  emissiveIntensity: 0.65,
  metalness: 0.8,
  roughness: 0.2,
});
const CUST_RING_MAT = new THREE.MeshBasicMaterial({ color: 0x34d399 });

const CUST_SKIN_MATS = SKIN_TONES.map(
  (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.52 }),
);
const CUST_PANTS_MATS = PANTS_COLORS.map(
  (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.74 }),
);
const CUST_SCARF_MATS = SCARF_COLORS.map(
  (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.62 }),
);
const CUST_SHOE_MATS = SHOE_COLORS.map(
  (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.38 }),
);
const CUST_HAT_MATS = HAT_COLORS.map(
  (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.58 }),
);
const CUST_HAIR_MAT_CACHE = new Map<number, THREE.MeshStandardMaterial>();
const CUST_SHADOW_MAT_CACHE = new WeakMap<THREE.CanvasTexture, THREE.MeshBasicMaterial>();

// Recursos compartidos para bandeja de consumo en local (charola redondeada + taza + pastel) y distintivo Llevar vs Salón
const DINE_TRAY_BASE_GEO = new THREE.CylinderGeometry(0.185, 0.17, 0.022, 14);
DINE_TRAY_BASE_GEO.scale(1.12, 1.0, 0.78);
const DINE_TRAY_RIM_GEO = new THREE.TorusGeometry(0.182, 0.011, 6, 16);
DINE_TRAY_RIM_GEO.rotateX(Math.PI / 2);
DINE_TRAY_RIM_GEO.scale(1.12, 1.0, 0.78);
const DINE_CUP_GEO = new THREE.CylinderGeometry(0.044, 0.034, 0.085, 10);
const DINE_COFFEE_GEO = new THREE.CylinderGeometry(0.038, 0.038, 0.012, 10);
const DINE_SAUCER_GEO = new THREE.CylinderGeometry(0.068, 0.056, 0.014, 10);
const DINE_PASTRY_GEO = new THREE.CylinderGeometry(0.058, 0.064, 0.064, 10);
const DINE_ICING_GEO = new THREE.SphereGeometry(0.056, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55);

const DINE_TRAY_WOOD_MAT = new THREE.MeshStandardMaterial({ color: 0x8b5228, roughness: 0.45 });
const DINE_CUP_PORCELAIN_MAT = new THREE.MeshStandardMaterial({ color: 0xfffaf2, roughness: 0.22 });
const DINE_COFFEE_MAT = new THREE.MeshStandardMaterial({ color: 0x3b1f10, roughness: 0.25 });
const DINE_PASTRY_MAT = new THREE.MeshStandardMaterial({ color: 0xe7a34f, roughness: 0.56 });
const DINE_ICING_MAT = new THREE.MeshStandardMaterial({ color: 0xfff3d6, roughness: 0.35 });

function createVisitModeBadgeSpriteMaterial(
  mode: 'express_takeaway' | 'dine_in',
): THREE.SpriteMaterial {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 64, 64);
    ctx.fillStyle = 'rgba(20, 12, 6, 0.26)';
    ctx.beginPath();
    ctx.arc(32, 34, 22, 0, Math.PI * 2);
    ctx.fill();

    const grad = ctx.createLinearGradient(12, 10, 52, 54);
    if (mode === 'express_takeaway') {
      grad.addColorStop(0, '#10b981');
      grad.addColorStop(1, '#047857');
    } else {
      grad.addColorStop(0, '#f59e0b');
      grad.addColorStop(1, '#b45309');
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(32, 31, 21, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineWidth = 3;
    ctx.strokeStyle = '#fff9ec';
    ctx.stroke();

    if (mode === 'express_takeaway') {
      ctx.strokeStyle = '#fff9ec';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(32, 23, 6.5, Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(21, 24, 22, 20);
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2;
      ctx.strokeRect(21, 24, 22, 20);
      ctx.fillStyle = '#047857';
      ctx.beginPath();
      ctx.moveTo(33, 27);
      ctx.lineTo(28, 35);
      ctx.lineTo(32, 35);
      ctx.lineTo(30, 41);
      ctx.lineTo(36, 33);
      ctx.lineTo(32, 33);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = '#fff9ec';
      ctx.beginPath();
      ctx.roundRect(21, 25, 19, 14, [2, 2, 7, 7]);
      ctx.fill();
      ctx.strokeStyle = '#fff9ec';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(41, 31, 4.5, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.stroke();
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.roundRect(18, 40, 26, 4.5, 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 249, 236, 0.9)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(27, 22);
      ctx.quadraticCurveTo(25, 18, 28, 15);
      ctx.moveTo(34, 22);
      ctx.quadraticCurveTo(32, 18, 35, 15);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
}

export const EXPRESS_TAKEAWAY_BADGE_MAT = createVisitModeBadgeSpriteMaterial('express_takeaway');
export const DINE_IN_BADGE_MAT = createVisitModeBadgeSpriteMaterial('dine_in');

const SHARED_CUSTOMER_GEOS = new Set<THREE.BufferGeometry>([
  ...STYLIZED_SHARED_GEOS,
  PATIENCE_BAR_BG_GEO,
  PATIENCE_BAR_FILL_GEO,
  BAG_BODY_GEO,
  BAG_CUFF_GEO,
  BAG_STICKER_GEO,
  BAG_HANDLE_GEO,
  BAG_MINI_BAGUETTE_GEO,
  DINE_TRAY_BASE_GEO,
  DINE_TRAY_RIM_GEO,
  DINE_CUP_GEO,
  DINE_COFFEE_GEO,
  DINE_SAUCER_GEO,
  DINE_PASTRY_GEO,
  DINE_ICING_GEO,
  CUST_SHADOW_GEO,
  CUST_VIP_STAR_GEO,
  CUST_MOOD_GEO,
  CUST_COIN_GEO,
  CUST_RING_GEO,
]);
const SHARED_CUSTOMER_MATS = new Set<THREE.Material>([
  ...STYLIZED_SHARED_MATS,
  PATIENCE_BAR_BG_MAT,
  REACTION_PLACEHOLDER_MAT,
  VIP_BADGE_STAR_MAT,
  CRITIC_BADGE_HAT_MAT,
  EXPRESS_TAKEAWAY_BADGE_MAT,
  DINE_IN_BADGE_MAT,
  DINE_TRAY_WOOD_MAT,
  DINE_CUP_PORCELAIN_MAT,
  DINE_COFFEE_MAT,
  DINE_PASTRY_MAT,
  DINE_ICING_MAT,
  BAG_KRAFT_MAT,
  BAG_CUFF_MAT,
  BAG_STICKER_MAT,
  BAG_HANDLE_MAT,
  BAG_CRUST_MAT,
  CUST_SHIRT_MAT,
  CUST_CRITIC_HAT_MAT,
  CUST_VIP_HAT_MAT,
  CUST_CRITIC_RIBBON_MAT,
  CUST_VIP_RIBBON_MAT,
  CUST_VIP_STAR_MAT,
  CUST_MOOD_MAT,
  CUST_COIN_MAT,
  CUST_RING_MAT,
  ...CUST_SKIN_MATS,
  ...CUST_PANTS_MATS,
  ...CUST_SCARF_MATS,
  ...CUST_SHOE_MATS,
  ...CUST_HAT_MATS,
]);

function getSharedHairMat(hairColor: number): THREE.MeshStandardMaterial {
  let mat = CUST_HAIR_MAT_CACHE.get(hairColor);
  if (!mat) {
    mat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.72 });
    CUST_HAIR_MAT_CACHE.set(hairColor, mat);
    SHARED_CUSTOMER_MATS.add(mat);
  }
  return mat;
}

function getSharedCustomerShadowMat(contactShadowTex: THREE.CanvasTexture): THREE.MeshBasicMaterial {
  let mat = CUST_SHADOW_MAT_CACHE.get(contactShadowTex);
  if (!mat) {
    mat = new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
    });
    CUST_SHADOW_MAT_CACHE.set(contactShadowTex, mat);
    SHARED_CUSTOMER_MATS.add(mat);
  }
  return mat;
}

/**
 * Crea un cliente/transeúnte 3D esculpido con proporciones suaves y armoniosas,
 * siluetas diferenciadas (abrigo entallado, vestido-abrigo o chaqueta café),
 * cabeza ovalada expresiva, peinados/sombreros estilizados e identidad clara para VIP y Crítico.
 */
export function createCustomerRig(
  coatColor: number,
  hairColor: number,
  tier: CustomerTier,
  contactShadowTex: THREE.CanvasTexture,
): CustomerRig {
  const group = new THREE.Group();
  const seed = ((coatColor ^ (hairColor * 3)) >>> 0) % 997;

  const shadow = new THREE.Mesh(CUST_SHADOW_GEO, getSharedCustomerShadowMat(contactShadowTex));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;

  const pantsMat = CUST_PANTS_MATS[(seed >> 2) % CUST_PANTS_MATS.length];
  // coatMat se mantiene por instancia para permitir cambios de paleta en peatones al cambiar de ciudad
  const coatMat = new THREE.MeshStandardMaterial({ color: coatColor, roughness: 0.66 });
  const scarfMat =
    tier === 'critic'
      ? CUST_CRITIC_HAT_MAT
      : tier === 'frequent'
        ? CUST_VIP_HAT_MAT
        : CUST_SCARF_MATS[(seed >> 3) % CUST_SCARF_MATS.length];
  const shoeMat = CUST_SHOE_MATS[(seed >> 4) % CUST_SHOE_MATS.length];
  const skinMat = CUST_SKIN_MATS[seed % CUST_SKIN_MATS.length];
  const hairMat = getSharedHairMat(hairColor);

  // Piernas orgánicas con calzado redondeado (pivote cadera y = 0.48, suela en y = 0)
  const { leftLeg, rightLeg } = buildStylizedLegs(pantsMat, shoeMat, CHAR_SOLE_CREAM_MAT);

  // Pivote superior del cuerpo (respira y rebota suavemente al caminar)
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.45;

  // 3 siluetas esculpidas de vestimenta para variedad orgánica entre clientes
  const outfitStyle = tier !== 'regular' ? 0 : seed % 3;
  const torsoGeo =
    outfitStyle === 1
      ? CHAR_TORSO_DRESS_GEO
      : outfitStyle === 2
        ? CHAR_TORSO_SLIM_GEO
        : CHAR_TORSO_COAT_GEO;

  const torso = new THREE.Mesh(torsoGeo, coatMat);
  torso.castShadow = true;

  const collarV = new THREE.Mesh(CHAR_COLLAR_V_GEO, CUST_SHIRT_MAT);
  collarV.position.set(0, 0.485, 0.115);
  collarV.rotation.x = Math.PI;

  const belt = new THREE.Mesh(CHAR_BELT_GEO, tier === 'frequent' ? CHAR_BRASS_MAT : shoeMat);
  belt.position.y = 0.235;

  bodyPivot.add(torso, collarV, belt);

  // Bufanda/cuello drapeado y detalles de prestigio para VIP/Crítico
  if (tier !== 'regular' || seed % 2 === 0) {
    const scarfRing = new THREE.Mesh(CHAR_SCARF_RING_GEO, scarfMat);
    scarfRing.position.set(0, 0.535, 0.005);
    bodyPivot.add(scarfRing);

    if (tier !== 'regular') {
      const scarfTail = new THREE.Mesh(CHAR_SCARF_TAIL_GEO, scarfMat);
      scarfTail.position.set(0.048, 0.455, 0.138);
      scarfTail.rotation.z = -0.22;
      scarfTail.rotation.x = -0.18;
      const epL = new THREE.Mesh(
        CHAR_EPAULETTE_GEO,
        tier === 'critic' ? CUST_CRITIC_RIBBON_MAT : CHAR_BRASS_MAT,
      );
      epL.position.set(-0.165, 0.505, 0);
      const epR = epL.clone();
      epR.position.x = 0.165;
      bodyPivot.add(scarfTail, epL, epR);
    }
  }

  // Botones de latón sutiles en abrigos
  if (outfitStyle === 0 || tier !== 'regular') {
    for (const by of [0.31, 0.4]) {
      const btn = new THREE.Mesh(CHAR_BUTTON_GEO, CHAR_BRASS_MAT);
      btn.position.set(0, by, 0.152);
      bodyPivot.add(btn);
    }
  }

  // Brazos articulados con hombros esféricos, puños limpios y manos redondeadas
  const { leftArm, rightArm } = buildStylizedArms(coatMat, skinMat, {
    cuffMat: tier === 'frequent' ? CHAR_BRASS_MAT : CUST_SHIRT_MAT,
    shoulderX: 0.212,
    shoulderY: 0.455,
  });

  // Bolsa artesanal de pan en la mano derecha al salir contento
  const bakeryBag = createBakeryPaperBag();
  bakeryBag.position.set(0.02, -0.35, 0.09);
  bakeryBag.visible = false;
  rightArm.add(bakeryBag);

  bodyPivot.add(leftArm, rightArm);

  // Cabeza ovalada esculpida con rostro cálido y expresivo
  const hasMustache = tier === 'critic' || (tier === 'regular' && seed % 7 === 0);
  const headGroup = buildStylizedHead({
    skinMat,
    browMat: hairMat,
    expression: tier === 'critic' ? 'focused' : 'warm',
    mustache: hasMustache,
    blush: tier !== 'critic',
  });
  headGroup.position.y = 0.705;

  const hairStyle = seed % 6;
  const casualHatMat = CUST_HAT_MATS[seed % CUST_HAT_MATS.length];

  let vipStar: THREE.Mesh | null = null;
  let vipBadge: THREE.Sprite | null = null;

  if (tier === 'critic' || tier === 'frequent') {
    // Base de cabello elegante + sombrero boutique de ala ancha (VIP oro / Crítico burdeos con pluma)
    addStylizedHair(headGroup, hairMat, scarfMat, seed % 2 === 0 ? 0 : 2);
    const hatMat = tier === 'critic' ? CUST_CRITIC_HAT_MAT : CUST_VIP_HAT_MAT;
    const ribbonMat = tier === 'critic' ? CUST_CRITIC_RIBBON_MAT : CUST_VIP_RIBBON_MAT;

    const vipHat = new THREE.Mesh(CHAR_VIP_HAT_GEO, hatMat);
    vipHat.position.set(0, 0.118, -0.008);
    vipHat.rotation.x = -0.06;
    vipHat.castShadow = true;

    const hatBand = new THREE.Mesh(CHAR_HAT_RIBBON_GEO, ribbonMat);
    hatBand.position.set(0, 0.155, -0.008);
    headGroup.add(vipHat, hatBand);

    if (tier === 'critic') {
      const feather = new THREE.Mesh(CHAR_FEATHER_GEO, ribbonMat);
      feather.position.set(0.145, 0.255, 0.02);
      feather.rotation.z = -0.38;
      headGroup.add(feather);
    }

    vipStar = new THREE.Mesh(CUST_VIP_STAR_GEO, CUST_VIP_STAR_MAT);
    vipStar.position.y = 1.76;
    group.add(vipStar);

    vipBadge = new THREE.Sprite(tier === 'critic' ? CRITIC_BADGE_HAT_MAT : VIP_BADGE_STAR_MAT);
    vipBadge.position.y = 2.55;
    vipBadge.scale.set(0.46, 0.46, 1);
    vipBadge.renderOrder = 18;
    group.add(vipBadge);
  } else {
    // Peinados y sombreros esculpidos variados (6 estilos suaves)
    addStylizedHair(headGroup, hairMat, hairStyle >= 4 ? casualHatMat : scarfMat, hairStyle);
  }

  bodyPivot.add(headGroup);

  // Pan en manos mientras espera en fila/caja (antes de embolsar)
  const carriedBread = createBreadPiece('baguette');
  carriedBread.scale.setScalar(0.86);
  carriedBread.position.set(0, 0.27, 0.27);
  carriedBread.visible = false;
  bodyPivot.add(carriedBread);

  // Bandeja de Consumo en Local (charola ovalada + taza de café + pastel glaseado)
  const dineInTray = new THREE.Group();
  const trayBase = new THREE.Mesh(DINE_TRAY_BASE_GEO, DINE_TRAY_WOOD_MAT);
  const trayRim = new THREE.Mesh(DINE_TRAY_RIM_GEO, DINE_TRAY_WOOD_MAT);
  trayRim.position.y = 0.01;
  const traySaucer = new THREE.Mesh(DINE_SAUCER_GEO, DINE_CUP_PORCELAIN_MAT);
  traySaucer.position.set(-0.075, 0.018, 0.0);
  const trayCup = new THREE.Mesh(DINE_CUP_GEO, DINE_CUP_PORCELAIN_MAT);
  trayCup.position.set(-0.075, 0.066, 0.0);
  const trayCoffee = new THREE.Mesh(DINE_COFFEE_GEO, DINE_COFFEE_MAT);
  trayCoffee.position.set(-0.075, 0.106, 0.0);
  const trayPastry = new THREE.Mesh(DINE_PASTRY_GEO, DINE_PASTRY_MAT);
  trayPastry.position.set(0.075, 0.044, 0.005);
  const trayIcing = new THREE.Mesh(DINE_ICING_GEO, DINE_ICING_MAT);
  trayIcing.position.set(0.075, 0.072, 0.005);
  dineInTray.add(trayBase, trayRim, traySaucer, trayCup, trayCoffee, trayPastry, trayIcing);
  dineInTray.position.set(0, 0.25, 0.33);
  dineInTray.visible = false;
  bodyPivot.add(dineInTray);

  // Indicador ligero de modo de visita (Bolsa Rápida vs Taza de Salón)
  const visitModeBadge = new THREE.Sprite(EXPRESS_TAKEAWAY_BADGE_MAT);
  visitModeBadge.position.set(0.24, tier === 'regular' ? 1.54 : 1.9, 0);
  visitModeBadge.scale.set(0.28, 0.28, 1);
  visitModeBadge.renderOrder = 15;
  visitModeBadge.visible = false;

  const moodBadge = new THREE.Mesh(CUST_MOOD_GEO, CUST_MOOD_MAT);
  moodBadge.position.y = tier === 'regular' ? 1.72 : 2.1;
  moodBadge.visible = false;

  // Barra ligera de paciencia sobre la cabeza (2 planos sin iluminación ni sombras)
  const patienceGroup = new THREE.Group();
  patienceGroup.position.y = tier === 'regular' ? 1.5 : 1.88;
  const patienceBg = new THREE.Mesh(PATIENCE_BAR_BG_GEO, PATIENCE_BAR_BG_MAT);
  patienceBg.renderOrder = 12;
  const patienceFillMat = new THREE.MeshBasicMaterial({
    color: 0x22c55e,
    depthTest: false,
    depthWrite: false,
  });
  const patienceFill = new THREE.Mesh(PATIENCE_BAR_FILL_GEO, patienceFillMat);
  patienceFill.position.z = 0.004;
  patienceFill.renderOrder = 13;
  patienceGroup.add(patienceBg, patienceFill);
  patienceGroup.visible = false;

  // Burbuja ligera de reacción (comparte texturas/materiales globales para no gastar memoria)
  const reactionBubble = new THREE.Sprite(REACTION_PLACEHOLDER_MAT);
  reactionBubble.position.y = tier === 'regular' ? 1.84 : 2.22;
  reactionBubble.scale.set(0.42, 0.42, 1);
  reactionBubble.renderOrder = 16;
  reactionBubble.visible = false;

  const payBadge = new THREE.Group();
  payBadge.position.y = tier === 'regular' ? 1.78 : 2.16;
  const coinMesh = new THREE.Mesh(CUST_COIN_GEO, CUST_COIN_MAT);
  coinMesh.rotation.x = Math.PI / 2;
  const ringMesh = new THREE.Mesh(CUST_RING_GEO, CUST_RING_MAT);
  payBadge.add(coinMesh, ringMesh);
  payBadge.visible = false;

  group.add(
    shadow,
    leftLeg,
    rightLeg,
    bodyPivot,
    moodBadge,
    patienceGroup,
    reactionBubble,
    payBadge,
    visitModeBadge,
  );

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
    dineInTray,
    visitModeBadge,
    visitModeKind: 'express_takeaway',
    moodBadge,
    moodMat: CUST_MOOD_MAT,
    patienceGroup,
    patienceFill,
    patienceFillMat,
    reactionBubble,
    reactionKind: null,
    payBadge,
    vipStar,
    vipBadge,
    animSeed: (seed % 100) * 0.0628,
    walkAmp: 0,
  };
}

/**
 * Libera con seguridad geometrías y materiales propios de un cliente al salir,
 * respetando recursos compartidos (kit estilizado, barra de paciencia y burbujas).
 */
export function disposeCustomerRig(rig: CustomerRig): void {
  rig.group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      if (!SHARED_CUSTOMER_GEOS.has(obj.geometry)) {
        obj.geometry.dispose();
      }
      if (Array.isArray(obj.material)) {
        obj.material.forEach((m) => {
          if (!SHARED_CUSTOMER_MATS.has(m)) m.dispose();
        });
      } else if (!SHARED_CUSTOMER_MATS.has(obj.material)) {
        obj.material.dispose();
      }
    }
  });
}

export interface DeliveryRiderRig {
  group: THREE.Group;
  frontWheel: THREE.Mesh;
  rearWheel: THREE.Mesh;
  cargoBox: THREE.Mesh;
  riderTorso: THREE.Mesh;
}

const DELIVERY_TIRE_GEO = new THREE.TorusGeometry(0.22, 0.06, 6, 12);
const DELIVERY_WHEEL_MAT = new THREE.MeshStandardMaterial({ color: 0x1f2328, roughness: 0.78 });
const DELIVERY_SCOOTER_BODY_MAT = new THREE.MeshStandardMaterial({ color: 0xfff8eb, roughness: 0.35 });
const DELIVERY_CHROME_MAT = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.25, metalness: 0.8 });
const DELIVERY_SKIN_MAT = new THREE.MeshStandardMaterial({ color: 0xf2c6a0, roughness: 0.54 });
const DELIVERY_HEADLIGHT_MAT = new THREE.MeshBasicMaterial({ color: 0xfef08a });
const DELIVERY_LID_MAT = new THREE.MeshStandardMaterial({ color: 0x5a2813, roughness: 0.5 });

const SHARED_DELIVERY_GEOS = new Set<THREE.BufferGeometry>([
  ...STYLIZED_SHARED_GEOS,
  DELIVERY_TIRE_GEO,
]);
const SHARED_DELIVERY_MATS = new Set<THREE.Material>([
  ...STYLIZED_SHARED_MATS,
  DELIVERY_WHEEL_MAT,
  DELIVERY_SCOOTER_BODY_MAT,
  DELIVERY_CHROME_MAT,
  DELIVERY_SKIN_MAT,
  DELIVERY_HEADLIGHT_MAT,
  DELIVERY_LID_MAT,
]);

/**
 * Motoneta de reparto con repartidor estilizado coherente (geometrías/materiales compartidos,
 * optimizada para móviles Android de gama baja).
 */
export function createDeliveryRiderRig(accentColor: number): DeliveryRiderRig {
  const group = new THREE.Group();
  const accentMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.42 });

  const rearWheel = new THREE.Mesh(DELIVERY_TIRE_GEO, DELIVERY_WHEEL_MAT);
  rearWheel.rotation.y = Math.PI / 2;
  rearWheel.position.set(0, 0.24, -0.45);

  const frontWheel = new THREE.Mesh(DELIVERY_TIRE_GEO, DELIVERY_WHEEL_MAT);
  frontWheel.rotation.y = Math.PI / 2;
  frontWheel.position.set(0, 0.24, 0.48);

  const chassis = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.68, 5, 10), DELIVERY_SCOOTER_BODY_MAT);
  chassis.rotation.x = Math.PI / 2;
  chassis.scale.set(1.15, 1.0, 0.62);
  chassis.position.set(0, 0.36, 0);

  const frontShield = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 0.54, 12), accentMat);
  frontShield.scale.set(1.05, 1.0, 0.55);
  frontShield.position.set(0, 0.64, 0.42);
  frontShield.rotation.x = -0.16;

  const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.48, 8), DELIVERY_CHROME_MAT);
  handlebar.rotation.z = Math.PI / 2;
  handlebar.position.set(0, 0.94, 0.36);

  const headlight = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), SHARED_VEHICLE_HEADLIGHT_MAT);
  headlight.position.set(0, 0.78, 0.5);

  const taillight = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), SHARED_VEHICLE_TAILLIGHT_MAT);
  taillight.position.set(0, 0.65, -0.7);

  const headlightBeamGeo = new THREE.PlaneGeometry(1.6, 3.4);
  headlightBeamGeo.rotateX(-Math.PI / 2);
  const headlightBeam = new THREE.Mesh(headlightBeamGeo, getSharedVehicleHeadlightBeamMat());
  headlightBeam.position.set(0, 0.03, 1.8);

  const cargoBox = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.36, 0.42), accentMat);
  cargoBox.position.set(0, 0.68, -0.46);
  const cargoLid = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.44), DELIVERY_LID_MAT);
  cargoLid.position.set(0, 0.88, -0.46);

  // Repartidor con torso esculpido, bufanda, casco redondeado y visor curvo
  const riderTorso = new THREE.Mesh(CHAR_TORSO_SLIM_GEO, accentMat);
  riderTorso.position.set(0, 0.52, 0.04);
  riderTorso.rotation.x = 0.16;

  const riderScarf = new THREE.Mesh(CHAR_SCARF_RING_GEO, DELIVERY_SCOOTER_BODY_MAT);
  riderScarf.position.set(0, 1.03, 0.11);

  const riderHead = new THREE.Mesh(CHAR_HEAD_GEO, DELIVERY_SKIN_MAT);
  riderHead.scale.setScalar(0.86);
  riderHead.position.set(0, 1.15, 0.12);

  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.162, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.66),
    DELIVERY_SCOOTER_BODY_MAT,
  );
  helmet.position.set(0, 1.16, 0.11);
  helmet.rotation.x = -0.18;

  const visor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.155, 0.155, 0.068, 12, 1, false, -Math.PI * 0.36, Math.PI * 0.72),
    DELIVERY_WHEEL_MAT,
  );
  visor.position.set(0, 1.16, 0.13);

  group.add(
    rearWheel,
    frontWheel,
    chassis,
    frontShield,
    handlebar,
    headlight,
    headlightBeam,
    taillight,
    cargoBox,
    cargoLid,
    riderTorso,
    riderScarf,
    riderHead,
    helmet,
    visor,
  );
  group.visible = false;

  return { group, frontWheel, rearWheel, cargoBox, riderTorso };
}

export function disposeDeliveryRiderRig(rig: DeliveryRiderRig): void {
  rig.group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      if (!SHARED_DELIVERY_GEOS.has(obj.geometry)) {
        obj.geometry.dispose();
      }
      if (Array.isArray(obj.material)) {
        obj.material.forEach((m) => {
          if (!SHARED_DELIVERY_MATS.has(m)) m.dispose();
        });
      } else if (!SHARED_DELIVERY_MATS.has(obj.material)) {
        obj.material.dispose();
      }
    }
  });
}
