/**
 * @file BakeryViewport.tsx
 * @description Viewport 3D isométrico aislado con Three.js, iluminación de estudio (RoomEnvironment),
 * detección de WebGL por software (afterDraw), controles OrbitControls suaves, raycasting
 * sobre estaciones de la panadería y partículas de vapor/eventos.
 */

import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {
  createNextGenPostPipeline,
  createVolumetricFireMaterial,
  createVolumetricGodRayMaterial,
  NextGenPostPipeline,
} from './nextGenPbrEngine';
import { BakerySimulation } from '../game/BakerySimulation';
import { platformBridge } from '../services/platformBridge';
import {
  getChefOutfitConfig,
  getFacadePlanterStyleConfig,
  getFacadeSignStyleConfig,
} from '../services/chefStyleService';
import {
  getCityEnvironmentProfile,
  getCityMapInteriorBounds,
  getCityMarketProfile,
  getWorldCityByCode,
  WeatherKind,
} from '../data/worldCities';
import {
  getBakerySkinConfig,
  PrincipalBakerId,
  resolveBakerUniformPalette,
} from '../data/expansionV11';
import { formatCompactCurrency } from '../utils/inventorySafe';
import { getProductText, Language, UI_TEXT } from '../i18n/translations';
import {
  BakeryFloorZoneId,
  CORE_MOVABLE_IDS,
  CoreProductId,
  CustomerReaction,
  DEFAULT_MOVABLE_PLACEMENTS,
  FLOOR_ZONES_CATALOG,
  FloatingLabelScale,
  FloorStyleId,
  GamePhase,
  getAwningStyleConfig,
  getBakeryExpansionMetrics,
  getBaseMovableId,
  getFloatingLabelScaleMultiplier,
  getObjectFootprintCells,
  getObjectWorldCenter,
  getPatioGridBounds,
  getSidewalkGridBounds,
  getTableSurfaceHeight,
  getOvenBatchStage,
  getWallColorConfig,
  GraphicsSettings,
  isDoorReservedCell,
  isShopItemId,
  isSidewalkBlockedCell,
  isTabletopMovable,
  MovableObjectId,
  PlacementValidationReason,
  ProductId,
  PromoterSkinId,
  SHOP_ITEMS_CATALOG,
  ShopItemId,
  StationId,
} from '../types/bakery';
import {
  buildBakeryWorld,
  createCustomerRig,
  createDeliveryRiderRig,
  CustomerRig,
  DeliveryRiderRig,
  DINE_IN_BADGE_MAT,
  EXPRESS_TAKEAWAY_BADGE_MAT,
  disposeCustomerRig,
  disposeDeliveryRiderRig,
  syncObjectVisualEvolution,
} from './bakeryModels';
import {
  createFloatingBadgeTexture,
  createFloorStyleTexture,
  paintChalkboardCanvas,
  prewarmSharedWorldTextures,
} from './proceduralTextures';
import { soundEngine } from '../audio/soundEngine';
import { FirstPersonPerspective } from '../components/FirstPersonOverlay';
import { runWithTapGuard } from '../utils/tapGuard';

export interface BakeryCameraHandle {
  rotateBy: (radians: number) => void;
  zoomBy: (factor: number) => void;
  resetView: () => void;
  setFpMoveInput: (forward: number, right: number, turn: number) => void;
  recenterFpView: () => void;
}

export interface ViewportMoneyEvent {
  amount: number;
  screenX: number;
  screenY: number;
  kind: 'sale' | 'tip';
}

export type PlacementCameraView = 'top' | 'iso' | 'side';

export interface PlacementDraft {
  itemId: MovableObjectId;
  gx: number;
  gz: number;
  rotSteps: number;
  origGx?: number;
  origGz?: number;
  origRotSteps?: number;
  isNewPlacement?: boolean;
  parentTableId?: MovableObjectId | null;
  surfaceY?: number;
}

interface BakeryViewportProps {
  simRef: React.MutableRefObject<BakerySimulation>;
  phase: GamePhase;
  lang: Language;
  graphicsSettings: GraphicsSettings;
  reducedCameraMotion?: boolean;
  floatingLabelScale?: FloatingLabelScale;
  editMode: boolean;
  firstPersonMode?: boolean;
  firstPersonPerspective?: FirstPersonPerspective;
  placementDraft: PlacementDraft | null;
  placementView?: PlacementCameraView;
  wallCutaway?: boolean;
  hasModalOpen?: boolean;
  guidedTarget?: 'oven' | 'display' | 'counter' | 'clean' | null;
  onSyncHud: () => void;
  onSelectStation: (station: StationId) => void;
  onSelectPlacedItem: (itemId: MovableObjectId, anchor?: { x: number; y: number }) => void;
  onSelectEmployee?: (employeeId: PrincipalBakerId, anchor?: { x: number; y: number }) => void;
  onServeCounterCustomer?: (customerId?: string) => void;
  onServeTableCustomer?: (customerId?: string) => void;
  onCleanBakery?: (targetTableId?: MovableObjectId) => void;
  onSelectPromoter?: () => void;
  onCatchThief?: () => void;
  onClaimPerfectBake?: () => void;
  onPullOvenBatch?: (ovenIndex?: number) => void;
  onUnlockFloorZone?: (zoneId: BakeryFloorZoneId) => void;
  onCollectCashPile?: (pileId: string) => void;
  onSelectMovableObject: (id: MovableObjectId) => void;
  onPlacementCellPick: (gx: number, gz: number) => void;
  onPlacementDragCommit: (id: MovableObjectId, gx: number, gz: number, rotSteps: number) => void;
  onOpenDailySpecialBoard?: () => void;
  onMoneyEvent?: (evt: ViewportMoneyEvent) => void;
  onReady?: () => void;
  cameraRef: React.RefObject<BakeryCameraHandle | null>;
}

interface FloatingSprite {
  sprite: THREE.Sprite;
  mat: THREE.SpriteMaterial;
  active: boolean;
  age: number;
  maxAge: number;
  vy: number;
}

interface SteamPuff {
  sprite: THREE.Sprite;
  mat: THREE.SpriteMaterial;
  active: boolean;
  kind: 'steam' | 'flour';
  age: number;
  maxAge: number;
  vy: number;
  vx: number;
  vz: number;
  baseScale: number;
  swaySeed: number;
}

interface WorldStatusCue {
  sprite: THREE.Sprite;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  tex: THREE.CanvasTexture;
  mat: THREE.SpriteMaterial;
  lastKey: string;
}

interface SparkParticle {
  sprite: THREE.Sprite;
  mat: THREE.SpriteMaterial;
  active: boolean;
  age: number;
  maxAge: number;
  vx: number;
  vy: number;
  vz: number;
  baseScale: number;
}

interface TitlePedestrian {
  rig: CustomerRig;
  x: number;
  z: number;
  dir: 1 | -1;
  speed: number;
  walkPhase: number;
  pauseTimer: number;
  canWindowShop: boolean;
  hasPausedThisPass: boolean;
  windowX: number;
}

const DEFAULT_ISO_POS = new THREE.Vector3(10.6, 13.4, 11.0);
const DEFAULT_TARGET = new THREE.Vector3(0, 0.52, -0.25);
const TITLE_TARGET = new THREE.Vector3(0, 1.4, 1.5);
const ALL_MOVABLE_IDS: MovableObjectId[] = Object.keys(
  DEFAULT_MOVABLE_PLACEMENTS,
) as MovableObjectId[];
const MAX_GRID_CELLS = 1024;
const _offsetVec = new THREE.Vector3();
const _targetColor = new THREE.Color();
const _whiteColor = new THREE.Color(0xffffff);
const _projVec = new THREE.Vector3();
const _hsl = { h: 0, s: 0, l: 0 };
const _gridPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _planeHit = new THREE.Vector3();
const _gridDummy = new THREE.Object3D();
const _gridColorFree = new THREE.Color(0x34d399);
const _gridColorHover = new THREE.Color(0xfbbf24);
const _gridColorSelected = new THREE.Color(0x10b981);
const _gridColorBlocked = new THREE.Color(0xf87171);
const _invQuat = new THREE.Quaternion();
const _skyDayColor = new THREE.Color();
const _skyTargetColor = new THREE.Color();
const _sunTargetColor = new THREE.Color();
const _hemiSkyTargetColor = new THREE.Color();
const _hemiGroundTargetColor = new THREE.Color();
const _goldenSunTint = new THREE.Color(0xffd79b);
const _goldenHorizonTint = new THREE.Color(0xf0cba0);
const _nightSkyColor = new THREE.Color(0x0c1324);
const _sunsetSkyColor = new THREE.Color(0x7c4330);
const _dawnSkyColor = new THREE.Color(0x945b52);
const _nightMoonColor = new THREE.Color(0x5c7cb8);
const _sunsetSunColor = new THREE.Color(0xff963d);
const _dawnSunColor = new THREE.Color(0xffb885);
const _nightHemiSkyColor = new THREE.Color(0x182442);
const _nightHemiGroundColor = new THREE.Color(0x090e18);

function dampAngle(current: number, target: number, lambda: number, dt: number): number {
  let diff = (target - current) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * (1 - Math.exp(-lambda * dt));
}

function disposeObject3DTree(root: THREE.Object3D): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();

  const collectMaterial = (mat: THREE.Material) => {
    if (mat.userData?.sharedResource || materials.has(mat)) return;
    materials.add(mat);
    const record = mat as unknown as Record<string, unknown>;
    for (const key in record) {
      const val = record[key];
      if (
        val &&
        typeof val === 'object' &&
        'isTexture' in val &&
        (val as THREE.Texture).isTexture &&
        !(val as THREE.Texture).userData?.sharedResource
      ) {
        textures.add(val as THREE.Texture);
      }
    }
  };

  root.traverse((obj) => {
    const meshLike = obj as {
      geometry?: THREE.BufferGeometry;
      material?: THREE.Material | THREE.Material[];
    };
    if (
      meshLike.geometry &&
      typeof meshLike.geometry.dispose === 'function' &&
      !meshLike.geometry.userData?.sharedResource
    ) {
      geometries.add(meshLike.geometry);
    }
    if (Array.isArray(meshLike.material)) {
      for (let i = 0; i < meshLike.material.length; i++) {
        if (meshLike.material[i]) collectMaterial(meshLike.material[i]);
      }
    } else if (meshLike.material) {
      collectMaterial(meshLike.material);
    }
  });

  textures.forEach((tex) => tex.dispose());
  materials.forEach((mat) => mat.dispose());
  geometries.forEach((geo) => geo.dispose());
}

function setLivelyColor(
  target: THREE.Color,
  hex: number,
  satBoost: number,
  lightDelta = 0,
): THREE.Color {
  target.setHex(hex);
  target.getHSL(_hsl);
  const nextS = Math.min(0.84, _hsl.s + satBoost);
  const nextL = THREE.MathUtils.clamp(_hsl.l + lightDelta, 0.18, 0.89);
  target.setHSL(_hsl.h, nextS, nextL);
  return target;
}

function createWeatherParticleTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 32;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(16, 16, 2, 16, 16, 15);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.55, 'rgba(255,255,255,0.8)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 32, 32);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSteamPuffTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const puffs = [
    { x: 32, y: 34, r: 24, a: 0.55 },
    { x: 24, y: 30, r: 17, a: 0.4 },
    { x: 40, y: 29, r: 18, a: 0.4 },
    { x: 32, y: 24, r: 16, a: 0.35 },
  ];
  puffs.forEach((p) => {
    const grad = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.r);
    grad.addColorStop(0, `rgba(255, 252, 248, ${p.a})`);
    grad.addColorStop(0.55, `rgba(255, 250, 244, ${p.a * 0.48})`);
    grad.addColorStop(1, 'rgba(255, 250, 244, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSparkTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 32;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.35, 'rgba(255, 240, 180, 0.9)');
  grad.addColorStop(1, 'rgba(255, 210, 90, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 32, 32);

  // Destello en cruz sutil
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.fillRect(14.5, 4, 3, 24);
  ctx.fillRect(4, 14.5, 24, 3);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const REACTION_KINDS: CustomerReaction[] = [
  'order',
  'impatient',
  'celebrate',
  'angry',
  'returning',
];

/**
 * Genera una burbuja de reacción 64x64 procedural ultracompacta para compartirla
 * entre todos los clientes (cero asignaciones de textura por NPC).
 */
function createReactionBubbleTexture(kind: CustomerReaction): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;

  const palette: Record<
    CustomerReaction,
    { fill: string; stroke: string; accent: string }
  > = {
    order: { fill: '#fffaf0', stroke: '#d97706', accent: '#b45309' },
    impatient: { fill: '#fef3c7', stroke: '#ea580c', accent: '#c2410c' },
    celebrate: { fill: '#ecfdf5', stroke: '#10b981', accent: '#047857' },
    angry: { fill: '#fee2e2', stroke: '#dc2626', accent: '#b91c1c' },
    returning: { fill: '#fff1f2', stroke: '#e11d48', accent: '#be123c' },
  };
  const p = palette[kind];

  // Burbuja redondeada con pequeña cola inferior
  ctx.beginPath();
  ctx.arc(32, 27, 21, 0, Math.PI * 2);
  ctx.fillStyle = p.fill;
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = p.stroke;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(25, 45);
  ctx.lineTo(32, 57);
  ctx.lineTo(39, 45);
  ctx.closePath();
  ctx.fillStyle = p.fill;
  ctx.fill();
  ctx.strokeStyle = p.stroke;
  ctx.lineWidth = 2.6;
  ctx.stroke();
  // Suavizar unión interior de la cola
  ctx.beginPath();
  ctx.arc(32, 27, 19, 0, Math.PI * 2);
  ctx.fillStyle = p.fill;
  ctx.fill();

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (kind === 'order') {
    // Ícono sencillo de pan/croissant dorado
    ctx.fillStyle = '#e59a3a';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(32, 28, 12, 7.5, -0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#fffbeb';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(26, 28);
    ctx.lineTo(29, 24);
    ctx.moveTo(32, 29);
    ctx.lineTo(35, 25);
    ctx.moveTo(37, 27);
    ctx.lineTo(39, 24);
    ctx.stroke();
  } else if (kind === 'impatient') {
    // Reloj de alerta / poca paciencia
    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(32, 27, 11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(32, 21);
    ctx.lineTo(32, 27);
    ctx.lineTo(37, 30);
    ctx.stroke();
  } else if (kind === 'celebrate') {
    // Estrella dorada + signo positivo de propina/alegría
    ctx.fillStyle = '#f59e0b';
    ctx.strokeStyle = '#047857';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI) / 5;
      const rad = i % 2 === 0 ? 12 : 5.5;
      const px = 32 + Math.cos(ang) * rad;
      const py = 27 + Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (kind === 'angry') {
    // Símbolo de molestia (!)
    ctx.fillStyle = p.accent;
    ctx.beginPath();
    ctx.roundRect(29, 16, 6, 14, 3);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(32, 36, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'returning') {
    // Corazón cálido de cliente recurrente
    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.moveTo(32, 37);
    ctx.bezierCurveTo(19, 29, 19, 19, 26, 18);
    ctx.bezierCurveTo(29.5, 17.5, 31.5, 20.5, 32, 22);
    ctx.bezierCurveTo(32.5, 20.5, 34.5, 17.5, 38, 18);
    ctx.bezierCurveTo(45, 19, 45, 29, 32, 37);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

export const BakeryViewport: React.FC<BakeryViewportProps> = ({
  simRef,
  phase,
  lang,
  graphicsSettings,
  reducedCameraMotion = false,
  floatingLabelScale = 'normal',
  editMode,
  firstPersonMode = false,
  firstPersonPerspective = 'eye',
  placementDraft,
  placementView = 'top',
  wallCutaway = true,
  hasModalOpen = false,
  guidedTarget = null,
  onSyncHud,
  onSelectStation,
  onSelectPlacedItem,
  onSelectEmployee,
  onServeCounterCustomer,
  onServeTableCustomer,
  onCleanBakery,
  onSelectPromoter,
  onCatchThief,
  onClaimPerfectBake,
  onPullOvenBatch,
  onUnlockFloorZone,
  onCollectCashPile,
  onSelectMovableObject,
  onPlacementCellPick,
  onPlacementDragCommit,
  onOpenDailySpecialBoard,
  onMoneyEvent,
  onReady,
  cameraRef,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const phaseRef = useRef<GamePhase>(phase);
  const langRef = useRef<Language>(lang);
  const graphicsSettingsRef = useRef<GraphicsSettings>(graphicsSettings);
  const reducedCameraMotionRef = useRef<boolean>(reducedCameraMotion);
  const floatingLabelScaleRef = useRef<FloatingLabelScale>(floatingLabelScale);
  const editModeRef = useRef<boolean>(editMode);
  const wallCutawayRef = useRef<boolean>(wallCutaway);
  const firstPersonModeRef = useRef<boolean>(firstPersonMode);
  const firstPersonPerspectiveRef = useRef<FirstPersonPerspective>(firstPersonPerspective);
  const placementDraftRef = useRef<PlacementDraft | null>(placementDraft);
  const placementViewRef = useRef<PlacementCameraView>(placementView);
  const hasModalOpenRef = useRef<boolean>(hasModalOpen);
  const guidedTargetRef = useRef<'oven' | 'display' | 'counter' | 'clean' | null>(guidedTarget);
  const onSyncHudRef = useRef(onSyncHud);
  const onSelectStationRef = useRef(onSelectStation);
  const onSelectPlacedItemRef = useRef(onSelectPlacedItem);
  const onSelectEmployeeRef = useRef(onSelectEmployee);
  const onServeCounterCustomerRef = useRef(onServeCounterCustomer);
  const onServeTableCustomerRef = useRef(onServeTableCustomer);
  const onCleanBakeryRef = useRef(onCleanBakery);
  const onSelectPromoterRef = useRef(onSelectPromoter);
  const onCatchThiefRef = useRef(onCatchThief);
  const onClaimPerfectBakeRef = useRef(onClaimPerfectBake);
  const onPullOvenBatchRef = useRef(onPullOvenBatch);
  const onUnlockFloorZoneRef = useRef(onUnlockFloorZone);
  const onCollectCashPileRef = useRef(onCollectCashPile);
  const onSelectMovableObjectRef = useRef(onSelectMovableObject);
  const onPlacementCellPickRef = useRef(onPlacementCellPick);
  const onPlacementDragCommitRef = useRef(onPlacementDragCommit);
  const onOpenDailySpecialBoardRef = useRef(onOpenDailySpecialBoard);
  const onMoneyEventRef = useRef(onMoneyEvent);
  const onReadyRef = useRef(onReady);
  const applyGraphicsSettingsRef = useRef<((settings: GraphicsSettings) => void) | null>(null);
  const fpUiInputRef = useRef<{ forward: number; right: number; turn: number }>({
    forward: 0,
    right: 0,
    turn: 0,
  });
  const fpRecenterRequestedRef = useRef(false);
  const [contextLost, setContextLost] = useState(false);

  phaseRef.current = phase;
  langRef.current = lang;
  graphicsSettingsRef.current = graphicsSettings;
  reducedCameraMotionRef.current = reducedCameraMotion;
  floatingLabelScaleRef.current = floatingLabelScale;
  editModeRef.current = editMode;
  wallCutawayRef.current = wallCutaway;
  firstPersonModeRef.current = firstPersonMode;
  firstPersonPerspectiveRef.current = firstPersonPerspective;
  placementDraftRef.current = placementDraft;
  placementViewRef.current = placementView;
  hasModalOpenRef.current = hasModalOpen;
  guidedTargetRef.current = guidedTarget;
  onSyncHudRef.current = onSyncHud;
  onSelectStationRef.current = onSelectStation;
  onSelectPlacedItemRef.current = onSelectPlacedItem;
  onSelectEmployeeRef.current = onSelectEmployee;
  onServeCounterCustomerRef.current = onServeCounterCustomer;
  onServeTableCustomerRef.current = onServeTableCustomer;
  onCleanBakeryRef.current = onCleanBakery;
  onSelectPromoterRef.current = onSelectPromoter;
  onCatchThiefRef.current = onCatchThief;
  onClaimPerfectBakeRef.current = onClaimPerfectBake;
  onPullOvenBatchRef.current = onPullOvenBatch;
  onUnlockFloorZoneRef.current = onUnlockFloorZone;
  onCollectCashPileRef.current = onCollectCashPile;
  onSelectMovableObjectRef.current = onSelectMovableObject;
  onPlacementCellPickRef.current = onPlacementCellPick;
  onPlacementDragCommitRef.current = onPlacementDragCommit;
  onOpenDailySpecialBoardRef.current = onOpenDailySpecialBoard;
  onMoneyEventRef.current = onMoneyEvent;
  onReadyRef.current = onReady;

  // Aplicar cambios de rendimiento en tiempo real sin reconstruir la escena 3D
  useEffect(() => {
    applyGraphicsSettingsRef.current?.(graphicsSettings);
  }, [graphicsSettings]);

  // Estado de transición suave de cámara
  const camTransitionRef = useRef<{
    active: boolean;
    desiredAzimuthDelta: number;
    desiredZoom: number | null;
    resetToDefault: boolean;
  }>({
    active: false,
    desiredAzimuthDelta: 0,
    desiredZoom: null,
    resetToDefault: false,
  });

  useImperativeHandle(cameraRef, () => ({
    rotateBy(radians: number) {
      camTransitionRef.current.active = true;
      camTransitionRef.current.resetToDefault = false;
      camTransitionRef.current.desiredAzimuthDelta += radians;
    },
    zoomBy(factor: number) {
      camTransitionRef.current.active = true;
      camTransitionRef.current.resetToDefault = false;
      const cur = camTransitionRef.current.desiredZoom ?? 1;
      camTransitionRef.current.desiredZoom = THREE.MathUtils.clamp(cur * factor, 0.65, 2.1);
    },
    resetView() {
      camTransitionRef.current.active = true;
      camTransitionRef.current.resetToDefault = true;
      camTransitionRef.current.desiredAzimuthDelta = 0;
      camTransitionRef.current.desiredZoom = 1.0;
    },
    setFpMoveInput(forward: number, right: number, turn: number) {
      fpUiInputRef.current.forward = forward;
      fpUiInputRef.current.right = right;
      fpUiInputRef.current.turn = turn;
    },
    recenterFpView() {
      fpRecenterRequestedRef.current = true;
    },
  }));

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // 1. Detectar WebGL por software (SwiftShader, llvmpipe, WARP)
    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    // 2. Renderer con pipeline sRGB + ACESFilmic
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.87;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    // 3. Escena cálida de atardecer artesanal + niebla atmosférica controlada + RoomEnvironment PBR
    const scene = new THREE.Scene();
    const bgHex = 0xe8cfb1;
    scene.background = new THREE.Color(bgHex);
    const baseFog = new THREE.FogExp2(bgHex, 0.0068);
    scene.fog = baseFog;

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envScene = new RoomEnvironment();
    const envRT = pmremGenerator.fromScene(envScene, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.52;
    envScene.dispose();
    pmremGenerator.dispose();

    // 4. Cámara Isométrica Ortográfica + OrbitControls
    const frustumSize = 14.5;
    const aspect = container.clientWidth / Math.max(1, container.clientHeight);
    const camera = new THREE.OrthographicCamera(
      (-frustumSize * aspect) / 2,
      (frustumSize * aspect) / 2,
      frustumSize / 2,
      -frustumSize / 2,
      0.1,
      90,
    );
    camera.position.copy(DEFAULT_ISO_POS);
    camera.zoom = 1.0;
    camera.updateProjectionMatrix();

    // 4b. Cámara de Primera Persona (recorrido interior del local, disponible en 1x)
    const fpCamera = new THREE.PerspectiveCamera(65, aspect, 0.08, 75);
    fpCamera.rotation.order = 'YXZ';
    const fpPos = new THREE.Vector3(0, 1.46, 2.6);
    let fpYaw = 0;
    let fpTargetYaw = 0;
    let fpPitch = -0.05;
    let fpTargetPitch = -0.05;
    let fpEyeHeight = 1.46;
    let fpWalkPhase = 0;
    let fpVelX = 0;
    let fpVelZ = 0;
    const fpReduceMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let wasFirstPersonActive = false;
    let fpWalkTarget: { x: number; z: number } | null = null;
    const fpKeys = {
      forward: false,
      backward: false,
      left: false,
      right: false,
      turnLeft: false,
      turnRight: false,
    };
    let fpLookDrag: {
      pointerId: number;
      startX: number;
      startY: number;
      lastX: number;
      lastY: number;
      pointerType: string;
      moved: boolean;
    } | null = null;

    const getInteriorFpBounds = (expLevel: number, countryCode?: string) => {
      return getCityMapInteriorBounds(
        countryCode ?? simRef.current.currentCountryCode,
        expLevel,
      );
    };

    let fpObstaclesCacheKey = '';
    let fpObstacleBoxes: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }> = [];

    const getFpObstacleBoxes = () => {
      const sim = simRef.current;
      const key = `${sim.currentCountryCode}:${sim.placementVersion}:${sim.expansionLevel}`;
      if (fpObstaclesCacheKey !== key) {
        fpObstaclesCacheKey = key;
        const navBoxes = sim.getNavigationObstacleBoxes();
        const nextBoxes: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }> = [];
        for (let i = 0; i < navBoxes.length; i++) {
          const nb = navBoxes[i];
          nextBoxes.push({
            minX: nb.minX + 0.06,
            maxX: nb.maxX - 0.06,
            minZ: nb.minZ + 0.06,
            maxZ: nb.maxZ - 0.06,
          });
        }
        fpObstacleBoxes = nextBoxes;
      }
      return fpObstacleBoxes;
    };

    const resolveFpCollisions = (
      nextX: number,
      nextZ: number,
      prevX: number,
      prevZ: number,
      bounds: { minX: number; maxX: number; minZ: number; maxZ: number },
    ): { x: number; z: number } => {
      const boxes = getFpObstacleBoxes();
      const playerRad = 0.2;
      let rx = THREE.MathUtils.clamp(nextX, bounds.minX, bounds.maxX);
      let rz = THREE.MathUtils.clamp(prevZ, bounds.minZ, bounds.maxZ);

      for (let i = 0; i < boxes.length; i++) {
        const b = boxes[i];
        const minX = b.minX - playerRad;
        const maxX = b.maxX + playerRad;
        const minZ = b.minZ - playerRad;
        const maxZ = b.maxZ + playerRad;
        if (rx > minX && rx < maxX && rz > minZ && rz < maxZ) {
          rx = Math.abs(rx - minX) < Math.abs(maxX - rx) ? minX : maxX;
        }
      }

      rz = THREE.MathUtils.clamp(nextZ, bounds.minZ, bounds.maxZ);
      for (let i = 0; i < boxes.length; i++) {
        const b = boxes[i];
        const minX = b.minX - playerRad;
        const maxX = b.maxX + playerRad;
        const minZ = b.minZ - playerRad;
        const maxZ = b.maxZ + playerRad;
        if (rx > minX && rx < maxX && rz > minZ && rz < maxZ) {
          rz = Math.abs(rz - minZ) < Math.abs(maxZ - rz) ? minZ : maxZ;
        }
      }

      return {
        x: THREE.MathUtils.clamp(rx, bounds.minX, bounds.maxX),
        z: THREE.MathUtils.clamp(rz, bounds.minZ, bounds.maxZ),
      };
    };

    const findSafeInteriorFpSpawn = () => {
      const sim = simRef.current;
      const m = getBakeryExpansionMetrics(sim.expansionLevel);
      const b = getInteriorFpBounds(sim.expansionLevel, sim.currentCountryCode);
      // Celdas ocupadas solo por mobiliario fijo/colocado (se ignoran por completo los NPCs)
      const occupied = new Set<string>();
      for (const [id, tf] of sim.placedObjects.entries()) {
        const cells = getObjectFootprintCells(id, tf);
        for (let i = 0; i < cells.length; i++) {
          occupied.add(`${cells[i].gx},${cells[i].gz}`);
        }
      }
      const preferred: Array<[number, number]> = [
        [0, 3],
        [0, 2],
        [1, 3],
        [-1, 3],
        [1, 2],
        [-1, 2],
        [2, 3],
        [-2, 3],
        [0, 1],
        [0, 0],
        [1, 1],
        [-1, 1],
      ];
      for (let i = 0; i < preferred.length; i++) {
        const [gx, gz] = preferred[i];
        if (
          gx >= m.minGx &&
          gx <= m.maxGx &&
          gz >= m.minGz &&
          gz <= m.maxGz &&
          !occupied.has(`${gx},${gz}`)
        ) {
          return {
            x: THREE.MathUtils.clamp(gx, b.minX, b.maxX),
            z: THREE.MathUtils.clamp(gz, b.minZ, b.maxZ),
            defaultYaw: b.defaultYaw,
          };
        }
      }
      for (let gz = m.maxGz; gz >= m.minGz; gz--) {
        for (let gx = m.minGx; gx <= m.maxGx; gx++) {
          if (!occupied.has(`${gx},${gz}`)) {
            return {
              x: THREE.MathUtils.clamp(gx, b.minX, b.maxX),
              z: THREE.MathUtils.clamp(gz, b.minZ, b.maxZ),
              defaultYaw: b.defaultYaw,
            };
          }
        }
      }
      return {
        x: THREE.MathUtils.clamp(0, b.minX, b.maxX),
        z: THREE.MathUtils.clamp(2.4, b.minZ, b.maxZ),
        defaultYaw: b.defaultYaw,
      };
    };

    const resetFpKeys = () => {
      fpKeys.forward = false;
      fpKeys.backward = false;
      fpKeys.left = false;
      fpKeys.right = false;
      fpKeys.turnLeft = false;
      fpKeys.turnRight = false;
      fpUiInputRef.current.forward = 0;
      fpUiInputRef.current.right = 0;
      fpUiInputRef.current.turn = 0;
      fpWalkTarget = null;
      fpVelX = 0;
      fpVelZ = 0;
    };

    const onFpKeyDown = (e: KeyboardEvent) => {
      if (
        !firstPersonModeRef.current ||
        phaseRef.current !== 'playing' ||
        hasModalOpenRef.current ||
        simRef.current.speed !== 1
      ) {
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const targetEl = e.target as HTMLElement | null;
      const tag = targetEl?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || targetEl?.isContentEditable) {
        return;
      }
      switch (e.code) {
        case 'KeyW':
        case 'ArrowUp':
          fpKeys.forward = true;
          fpWalkTarget = null;
          e.preventDefault();
          break;
        case 'KeyS':
        case 'ArrowDown':
          fpKeys.backward = true;
          fpWalkTarget = null;
          e.preventDefault();
          break;
        case 'KeyA':
        case 'ArrowLeft':
          fpKeys.left = true;
          fpWalkTarget = null;
          e.preventDefault();
          break;
        case 'KeyD':
        case 'ArrowRight':
          fpKeys.right = true;
          fpWalkTarget = null;
          e.preventDefault();
          break;
        case 'KeyQ':
          fpKeys.turnLeft = true;
          break;
        case 'KeyE':
          fpKeys.turnRight = true;
          break;
      }
    };

    const onFpKeyUp = (e: KeyboardEvent) => {
      switch (e.code) {
        case 'KeyW':
        case 'ArrowUp':
          fpKeys.forward = false;
          break;
        case 'KeyS':
        case 'ArrowDown':
          fpKeys.backward = false;
          break;
        case 'KeyA':
        case 'ArrowLeft':
          fpKeys.left = false;
          break;
        case 'KeyD':
        case 'ArrowRight':
          fpKeys.right = false;
          break;
        case 'KeyQ':
          fpKeys.turnLeft = false;
          break;
        case 'KeyE':
          fpKeys.turnRight = false;
          break;
      }
    };

    window.addEventListener('keydown', onFpKeyDown);
    window.addEventListener('keyup', onFpKeyUp);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(DEFAULT_TARGET);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.085;
    controls.enableRotate = true;
    controls.rotateSpeed = 0.72;
    controls.enableZoom = true;
    controls.zoomSpeed = 0.9;
    controls.enablePan = true;
    controls.panSpeed = 0.85;
    controls.screenSpacePanning = false;
    controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN,
    };
    controls.minZoom = 0.42;
    controls.maxZoom = 2.15;
    controls.minPolarAngle = 0.35;
    controls.maxPolarAngle = Math.PI / 2.25;
    controls.update();

    let titleOrbitPauseTimer = 0;
    const savedIsoPos = DEFAULT_ISO_POS.clone();
    const savedIsoTarget = DEFAULT_TARGET.clone();
    let savedIsoZoom = 1.0;
    const savedFpIsoPos = DEFAULT_ISO_POS.clone();
    const savedFpIsoTarget = DEFAULT_TARGET.clone();
    let savedFpIsoZoom = 1.0;
    let wasPlacementActive = false;
    let restoringFromPlacement = false;
    let placementCamTransitionActive = false;
    let lastPlacementView: PlacementCameraView = placementViewRef.current;

    // Protección estricta gesto vs toque: evita que orbitar, hacer zoom o pellizcar active compras o mueva muebles
    const activePointers = new Map<number, { startX: number; startY: number; pointerType: string }>();
    let multiTouchGestureActive = false;
    let cameraMovedDuringPointer = false;
    let lastCameraGestureTs = 0;
    const camSnapPos = new THREE.Vector3();
    const camSnapTarget = new THREE.Vector3();
    let camSnapZoom = 1.0;

    controls.addEventListener('start', () => {
      camTransitionRef.current.active = false;
      camTransitionRef.current.resetToDefault = false;
      camTransitionRef.current.desiredAzimuthDelta = 0;
      camTransitionRef.current.desiredZoom = null;
      restoringFromPlacement = false;
      placementCamTransitionActive = false;
      if (phaseRef.current === 'title' || phaseRef.current === 'intro') {
        titleOrbitPauseTimer = 2.4;
      }
    });

    controls.addEventListener('change', () => {
      if (activePointers.size > 0) {
        const posDelta = camera.position.distanceTo(camSnapPos);
        const tgtDelta = controls.target.distanceTo(camSnapTarget);
        const zoomDelta = Math.abs(camera.zoom - camSnapZoom);
        if (posDelta > 0.04 || tgtDelta > 0.04 || zoomDelta > 0.008) {
          cameraMovedDuringPointer = true;
          lastCameraGestureTs = performance.now();
        }
      }
    });

    // 5. Iluminación cálida de atardecer/horno artesanal calibrada sin sobreexposición ni velos blancos
    const hemiLight = new THREE.HemisphereLight(0xdce8fa, 0xb87e52, 0.50);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffe4b5, 1.42);
    keyLight.position.set(13.5, 12.2, 8.8);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 48;
    const d = 12.0;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.radius = 2.4;
    keyLight.shadow.bias = -0.00035;
    keyLight.shadow.normalBias = 0.022;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xc8dffa, 0.42);
    rimLight.position.set(-10, 9.5, -10);
    scene.add(rimLight);

    // Luz interior dorada cálida para envolver muebles, vitrinas y personajes sin quemar superficies claras
    const interiorWarmLight = new THREE.PointLight(0xffdfa8, 1.35, 16, 1.45);
    interiorWarmLight.position.set(0, 3.25, -0.25);
    scene.add(interiorWarmLight);

    // Luz focal ámbar sobre las vitrinas iluminadas de pan
    const vitrineGlowLight = new THREE.PointLight(0xffcf78, 1.05, 8.5, 1.75);
    vitrineGlowLight.position.set(-0.6, 2.05, 0.9);
    scene.add(vitrineGlowLight);

    const ovenGlowLight = new THREE.PointLight(0xff7d28, 1.55, 9.2, 1.85);
    ovenGlowLight.position.set(-2.0, 1.65, -2.2);
    scene.add(ovenGlowLight);

    // Luz cálida de escaparate y faroles de fachada que baña la entrada, toldo, bicicleta y jardineras
    const facadeLanternLight = new THREE.PointLight(0xffb85c, 1.05, 9.5, 1.75);
    facadeLanternLight.position.set(0, 2.35, 5.25);
    scene.add(facadeLanternLight);

    // 5b. Iluminación Next-Gen: Softboxes RectAreaLight (reflejos especulares realistas en acero y mármol)
    const softboxLights: THREE.RectAreaLight[] = [];
    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const skySoftbox = new THREE.RectAreaLight(0xfff4df, 0.30, 7.5, 4.2);
      skySoftbox.position.set(0.4, 5.4, 0.8);
      skySoftbox.lookAt(0, 0.6, 0.2);
      scene.add(skySoftbox);
      softboxLights.push(skySoftbox);

      const hearthSoftbox = new THREE.RectAreaLight(0xff9b42, 0.90, 3.2, 1.5);
      hearthSoftbox.position.set(-2.4, 1.9, -2.1);
      hearthSoftbox.lookAt(0, 1.0, 0.5);
      scene.add(hearthSoftbox);
      softboxLights.push(hearthSoftbox);
    }

    // 5c. Rayos de luz volumétricos (God Rays) y resplandor vivo de fuego del horno
    const godRayMaterials: THREE.ShaderMaterial[] = [];
    const godRayGroup = new THREE.Group();
    const godRayGeo = new THREE.CylinderGeometry(0.45, 2.15, 7.2, 16, 1, true);
    const godRaySpecs: Array<{ pos: [number, number, number]; rot: [number, number, number]; color: number; opacity: number }> = [
      { pos: [1.8, 3.4, 2.2], rot: [0.34, 0.15, 0.42], color: 0xffe4a3, opacity: 0.045 },
      { pos: [-1.4, 3.5, 1.5], rot: [0.3, 0.08, 0.38], color: 0xffd786, opacity: 0.038 },
      { pos: [-2.1, 2.8, -1.9], rot: [0.22, -0.1, 0.28], color: 0xff9f45, opacity: 0.065 },
    ];
    for (let i = 0; i < godRaySpecs.length; i++) {
      const spec = godRaySpecs[i];
      const mat = createVolumetricGodRayMaterial(spec.color, spec.opacity);
      godRayMaterials.push(mat);
      const cone = new THREE.Mesh(godRayGeo, mat);
      cone.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);
      cone.rotation.set(spec.rot[0], spec.rot[1], spec.rot[2]);
      cone.renderOrder = 6;
      godRayGroup.add(cone);
    }
    scene.add(godRayGroup);

    // Fuego volumétrico animado sobre el horno artesanal
    const ovenVolFireMat = createVolumetricFireMaterial(false);
    const ovenVolFireGeo = new THREE.PlaneGeometry(0.95, 0.65, 6, 8);
    const ovenVolFireMesh = new THREE.Mesh(ovenVolFireGeo, ovenVolFireMat);
    ovenVolFireMesh.position.set(-2.3, 1.25, -2.05);
    ovenVolFireMesh.rotation.y = Math.PI * 0.18;
    ovenVolFireMesh.renderOrder = 7;
    scene.add(ovenVolFireMesh);

    // 5d. Partículas 3D instanciadas Next-Gen: polvo de harina flotando en 3D + chispas de horno
    const NEXTGEN_MOTE_COUNT = 72;
    const moteGeo = new THREE.IcosahedronGeometry(0.036, 0);
    const moteMat = new THREE.MeshStandardMaterial({
      color: 0xfff5db,
      emissive: 0xffb347,
      emissiveIntensity: 0.65,
      roughness: 0.35,
      metalness: 0.1,
      transparent: true,
      opacity: 0.86,
    });
    const nextGenMotesMesh = new THREE.InstancedMesh(moteGeo, moteMat, NEXTGEN_MOTE_COUNT);
    nextGenMotesMesh.frustumCulled = false;
    const moteSeeds = new Float32Array(NEXTGEN_MOTE_COUNT * 5);
    const _moteDummy = new THREE.Object3D();
    const _moteColor = new THREE.Color();
    for (let i = 0; i < NEXTGEN_MOTE_COUNT; i++) {
      const isEmber = i < 22;
      moteSeeds[i * 5 + 0] = isEmber ? -2.2 + (Math.random() - 0.5) * 1.9 : (Math.random() - 0.5) * 9.5;
      moteSeeds[i * 5 + 1] = isEmber ? 0.9 + Math.random() * 2.2 : 0.6 + Math.random() * 4.0;
      moteSeeds[i * 5 + 2] = isEmber ? -2.1 + (Math.random() - 0.5) * 1.8 : (Math.random() - 0.5) * 8.2;
      moteSeeds[i * 5 + 3] = 0.4 + Math.random() * 1.1; // velocidad
      moteSeeds[i * 5 + 4] = Math.random() * Math.PI * 2; // fase
      _moteColor.setHex(isEmber ? (i % 2 === 0 ? 0xff7b29 : 0xffd257) : 0xfff7e6);
      nextGenMotesMesh.setColorAt(i, _moteColor);
    }
    if (nextGenMotesMesh.instanceColor) {
      nextGenMotesMesh.instanceColor.needsUpdate = true;
    }
    scene.add(nextGenMotesMesh);

    // 5e. Pipeline de post-procesamiento cinematográfico Next-Gen (SSAO + Bloom + DOF en duelos + Lens Flare + ACES)
    const postPipeline: NextGenPostPipeline | null = isSoftwareGl
      ? null
      : createNextGenPostPipeline(
          renderer,
          scene,
          camera,
          Math.max(1, container.clientWidth),
          Math.max(1, container.clientHeight),
          {
            enableSsao: false,
            enableDof: true,
            bloomStrength: 0.06,
            bloomRadius: 0.22,
            bloomThreshold: 1.52,
            flareStrength: 0.03,
            vignetteDarkness: 0.14,
            contrast: 1.04,
            saturation: 1.08,
          },
        );
    const _prevCamPosForMotion = new THREE.Vector3().copy(camera.position);

    // 6. Precalentar caché de texturas estáticas y construir mundo 3D de la panadería
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    prewarmSharedWorldTextures(maxAniso);
    const world = buildBakeryWorld(scene, maxAniso, isSoftwareGl);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // 7. Mapas de entidades dinámicas (clientes, piscina de sprites flotantes + caché LRU de texturas, vapor y burbujas compartidas)
    const customerRigs = new Map<string, CustomerRig>();
    const _activeCustomerIds = new Set<string>();
    const _draftFootprintKeys = new Set<string>();
    const _ovenBusyFlags = [false, false, false, false];
    const displayProductIds = Object.keys(world.displayBreadMeshes) as CoreProductId[];
    const clonedDisplayMeshes = new Map<string, Record<CoreProductId, THREE.Object3D[]>>();

    // Marcador 3D sutil para los primeros 60 segundos guiados (flecha dorada + aro en el suelo)
    const guidedMarkerGroup = new THREE.Group();
    const guidedArrowMat = new THREE.MeshStandardMaterial({
      color: 0x14b8a6,
      emissive: 0x0d9488,
      emissiveIntensity: 0.72,
      roughness: 0.28,
    });
    const guidedRingMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const guidedConeGeo = new THREE.ConeGeometry(0.22, 0.34, 12);
    const guidedStemGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.24, 10);
    const guidedRingGeo = new THREE.RingGeometry(0.55, 0.72, 24);
    const guidedCone = new THREE.Mesh(guidedConeGeo, guidedArrowMat);
    guidedCone.rotation.x = Math.PI;
    guidedCone.position.y = 0.17;
    const guidedStem = new THREE.Mesh(guidedStemGeo, guidedArrowMat);
    guidedStem.position.y = 0.42;
    const guidedArrowPivot = new THREE.Group();
    guidedArrowPivot.position.y = 2.35;
    guidedArrowPivot.add(guidedCone, guidedStem);
    const guidedRing = new THREE.Mesh(guidedRingGeo, guidedRingMat);
    guidedRing.rotation.x = -Math.PI / 2;
    guidedRing.position.y = 0.115;
    guidedMarkerGroup.add(guidedArrowPivot, guidedRing);
    guidedMarkerGroup.visible = false;
    scene.add(guidedMarkerGroup);
    const deliveryPool: DeliveryRiderRig[] = [
      createDeliveryRiderRig(0xf97316),
      createDeliveryRiderRig(0x0ea5e9),
    ];
    deliveryPool.forEach((rig) => {
      rig.group.visible = false;
      scene.add(rig.group);
    });
    const FLOATING_POOL_SIZE = 16;
    const FLOATING_TEX_CACHE_MAX = 48;
    const floatingBadgeTexCache = new Map<string, THREE.CanvasTexture>();
    const getOrCreateFloatingBadgeTexture = (
      text: string,
      bg: string,
      fg: string,
    ): THREE.CanvasTexture => {
      const key = `${text}|${bg}|${fg}`;
      const cached = floatingBadgeTexCache.get(key);
      if (cached) {
        // Refrescar orden LRU
        floatingBadgeTexCache.delete(key);
        floatingBadgeTexCache.set(key, cached);
        return cached;
      }
      if (floatingBadgeTexCache.size >= FLOATING_TEX_CACHE_MAX) {
        const oldestKey = floatingBadgeTexCache.keys().next().value;
        if (oldestKey !== undefined) {
          const oldTex = floatingBadgeTexCache.get(oldestKey);
          floatingBadgeTexCache.delete(oldestKey);
          if (oldTex) {
            // Desvincular si algún sprite inactivo aún lo referencia antes de liberar GPU
            for (let i = 0; i < floatingSpritePool.length; i++) {
              if (floatingSpritePool[i].mat.map === oldTex) {
                floatingSpritePool[i].active = false;
                floatingSpritePool[i].sprite.visible = false;
                floatingSpritePool[i].mat.map = null;
              }
            }
            oldTex.dispose();
          }
        }
      }
      const tex = createFloatingBadgeTexture(text, bg, fg);
      floatingBadgeTexCache.set(key, tex);
      return tex;
    };
    const disposeFloatingBadgeTexCache = (keepMax = 0) => {
      if (keepMax <= 0) {
        for (let i = 0; i < floatingSpritePool.length; i++) {
          floatingSpritePool[i].active = false;
          floatingSpritePool[i].sprite.visible = false;
          floatingSpritePool[i].mat.opacity = 0;
          floatingSpritePool[i].mat.map = null;
        }
        floatingBadgeTexCache.forEach((tex) => tex.dispose());
        floatingBadgeTexCache.clear();
        return;
      }
      while (floatingBadgeTexCache.size > keepMax) {
        const oldestKey = floatingBadgeTexCache.keys().next().value;
        if (oldestKey === undefined) break;
        const oldTex = floatingBadgeTexCache.get(oldestKey);
        floatingBadgeTexCache.delete(oldestKey);
        if (oldTex) {
          for (let i = 0; i < floatingSpritePool.length; i++) {
            if (floatingSpritePool[i].mat.map === oldTex) {
              floatingSpritePool[i].active = false;
              floatingSpritePool[i].sprite.visible = false;
              floatingSpritePool[i].mat.opacity = 0;
              floatingSpritePool[i].mat.map = null;
            }
          }
          oldTex.dispose();
        }
      }
    };
    const floatingSpritePool: FloatingSprite[] = [];
    for (let i = 0; i < FLOATING_POOL_SIZE; i++) {
      const mat = new THREE.SpriteMaterial({
        transparent: true,
        opacity: 0,
        depthTest: false,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      sprite.renderOrder = 20;
      scene.add(sprite);
      floatingSpritePool.push({
        sprite,
        mat,
        active: false,
        age: 0,
        maxAge: 1.5,
        vy: 0.9,
      });
    }
    const reactionTextures = {} as Record<CustomerReaction, THREE.CanvasTexture>;
    const reactionMaterials = {} as Record<CustomerReaction, THREE.SpriteMaterial>;
    REACTION_KINDS.forEach((kind) => {
      const tex = createReactionBubbleTexture(kind);
      reactionTextures[kind] = tex;
      reactionMaterials[kind] = new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        depthTest: false,
        depthWrite: false,
      });
    });
    const steamTex = createSteamPuffTexture();
    const STEAM_POOL_SIZE = 36;
    const steamPool: SteamPuff[] = [];
    for (let i = 0; i < STEAM_POOL_SIZE; i++) {
      const mat = new THREE.SpriteMaterial({
        map: steamTex,
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      sprite.renderOrder = 14;
      scene.add(sprite);
      steamPool.push({
        sprite,
        mat,
        active: false,
        kind: 'steam',
        age: 0,
        maxAge: 1.6,
        vy: 0.75,
        vx: 0,
        vz: 0,
        baseScale: 0.42,
        swaySeed: Math.random() * Math.PI * 2,
      });
    }
    let steamCursor = 0;
    let coffeeSteamAccum = 0;

    function emitOvenSteam(ovenIndex: number) {
      if (!graphicsSettingsRef.current.particlesEnabled) return;
      const slot = steamPool[steamCursor];
      steamCursor = (steamCursor + 1) % STEAM_POOL_SIZE;
      const ovenPos = simRef.current.getOvenWorldPos(ovenIndex);
      const isChimney = Math.random() < 0.65;
      const x = ovenPos.x + (Math.random() - 0.5) * 0.3;
      const y = isChimney ? 2.62 : 1.56;
      const z = ovenPos.z + (isChimney ? -0.18 : 0.36) + (Math.random() - 0.5) * 0.12;

      slot.active = true;
      slot.kind = 'steam';
      slot.age = 0;
      slot.maxAge = 1.45 + Math.random() * 0.5;
      slot.vy = 0.68 + Math.random() * 0.28;
      slot.vx = (Math.random() - 0.5) * 0.18;
      slot.vz = (isChimney ? -0.04 : 0.12) + (Math.random() - 0.5) * 0.1;
      slot.baseScale = isChimney ? 0.42 : 0.34;
      slot.swaySeed = Math.random() * Math.PI * 2;
      slot.sprite.position.set(x, y, z);
      slot.sprite.scale.setScalar(slot.baseScale);
      slot.mat.color.setHex(0xffffff);
      slot.mat.opacity = 0;
      slot.sprite.visible = true;
    }

    function emitCoffeeSteam(x: number, y: number, z: number) {
      if (
        !graphicsSettingsRef.current.particlesEnabled ||
        graphicsSettingsRef.current.quality === 'low'
      ) {
        return;
      }
      const slot = steamPool[steamCursor];
      steamCursor = (steamCursor + 1) % STEAM_POOL_SIZE;
      slot.active = true;
      slot.kind = 'steam';
      slot.age = 0;
      slot.maxAge = 1.15 + Math.random() * 0.35;
      slot.vy = 0.46 + Math.random() * 0.18;
      slot.vx = (Math.random() - 0.5) * 0.1;
      slot.vz = (Math.random() - 0.5) * 0.08;
      slot.baseScale = 0.24;
      slot.swaySeed = Math.random() * Math.PI * 2;
      slot.sprite.position.set(x + (Math.random() - 0.5) * 0.26, y, z + (Math.random() - 0.5) * 0.14);
      slot.sprite.scale.setScalar(slot.baseScale);
      slot.mat.color.setHex(0xfff7ed);
      slot.mat.opacity = 0;
      slot.sprite.visible = true;
    }

    function emitFlourPuff(x: number, y: number, z: number, count = 4) {
      if (!graphicsSettingsRef.current.particlesEnabled) return;
      const clamped = graphicsSettingsRef.current.quality === 'low' ? Math.min(2, count) : count;
      for (let k = 0; k < clamped; k++) {
        const slot = steamPool[steamCursor];
        steamCursor = (steamCursor + 1) % STEAM_POOL_SIZE;
        const angle = (k / Math.max(1, clamped)) * Math.PI * 2 + Math.random() * 0.45;
        const spd = 0.32 + Math.random() * 0.32;
        slot.active = true;
        slot.kind = 'flour';
        slot.age = 0;
        slot.maxAge = 0.62 + Math.random() * 0.26;
        slot.vy = 0.28 + Math.random() * 0.24;
        slot.vx = Math.cos(angle) * spd;
        slot.vz = Math.sin(angle) * spd;
        slot.baseScale = 0.24 + Math.random() * 0.12;
        slot.swaySeed = Math.random() * Math.PI * 2;
        slot.sprite.position.set(x, y, z);
        slot.sprite.scale.setScalar(slot.baseScale);
        slot.mat.color.setHex(0xfff8eb);
        slot.mat.opacity = 0;
        slot.sprite.visible = true;
      }
    }

    // Estela ligera de movimiento rápido (reutilizando textura suave de vapor, 0 draw calls extra en reposo)
    const TRAIL_POOL_SIZE = 24;
    interface SpeedTrailParticle {
      sprite: THREE.Sprite;
      mat: THREE.SpriteMaterial;
      active: boolean;
      age: number;
      maxAge: number;
      baseScale: number;
    }
    const speedTrailPool: SpeedTrailParticle[] = [];
    for (let i = 0; i < TRAIL_POOL_SIZE; i++) {
      const mat = new THREE.SpriteMaterial({
        map: steamTex,
        color: 0xffe8b5,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      sprite.renderOrder = 12;
      scene.add(sprite);
      speedTrailPool.push({
        sprite,
        mat,
        active: false,
        age: 0,
        maxAge: 0.34,
        baseScale: 0.24,
      });
    }
    let trailCursor = 0;
    let trailEmitAccum = 0;
    const prevStaffPos = {
      bakerX: 0,
      bakerZ: 0,
      cashierX: 0,
      cashierZ: 0,
      serverX: 0,
      serverZ: 0,
      baristaX: 0,
      baristaZ: 0,
      cleanerX: 0,
      cleanerZ: 0,
      initialized: false,
    };

    function emitSpeedTrail(x: number, z: number, colorHex = 0xffe8b5) {
      if (
        !graphicsSettingsRef.current.particlesEnabled ||
        graphicsSettingsRef.current.quality === 'low'
      ) {
        return;
      }
      const tr = speedTrailPool[trailCursor];
      trailCursor = (trailCursor + 1) % TRAIL_POOL_SIZE;
      tr.active = true;
      tr.age = 0;
      tr.maxAge = 0.32;
      tr.baseScale = 0.24;
      tr.mat.color.setHex(colorHex);
      tr.mat.opacity = 0.32;
      tr.sprite.position.set(x, 0.13, z);
      tr.sprite.scale.set(tr.baseScale * 1.15, tr.baseScale * 0.72, 1);
      tr.sprite.visible = true;
    }

    // Pilas físicas de billetes y monedas (geometrías compartidas, sin costo extra de sombras)
    const billGeo = new THREE.BoxGeometry(0.22, 0.02, 0.12);
    const billBandGeo = new THREE.BoxGeometry(0.05, 0.023, 0.125);
    const coinGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.018, 10);
    const billGreenMat = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      roughness: 0.36,
      metalness: 0.06,
    });
    const billBandMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      roughness: 0.4,
      metalness: 0.05,
    });
    const coinGoldMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      roughness: 0.24,
      metalness: 0.65,
    });
    const cashHitMat = new THREE.MeshBasicMaterial({ visible: false });
    const cashHitGeo = new THREE.BoxGeometry(0.92, 0.84, 0.82);

    interface CashPileVisualSlot {
      group: THREE.Group;
      bills: THREE.Group[];
      coins: THREE.Mesh[];
      pileId: string | null;
      lastBillCount: number;
      bounceTimer: number;
    }
    const CASH_PILE_POOL_SIZE = 10;
    const cashPilePool: CashPileVisualSlot[] = [];
    const cashPileClickTargets: THREE.Object3D[] = [];
    for (let i = 0; i < CASH_PILE_POOL_SIZE; i++) {
      const group = new THREE.Group();
      group.visible = false;
      const hitBox = new THREE.Mesh(cashHitGeo, cashHitMat);
      hitBox.position.y = 0.34;
      group.add(hitBox);

      const bills: THREE.Group[] = [];
      for (let b = 0; b < 14; b++) {
        const bg = new THREE.Group();
        const leaf = new THREE.Mesh(billGeo, billGreenMat);
        const band = new THREE.Mesh(billBandGeo, billBandMat);
        bg.add(leaf, band);
        const col = b % 2;
        const tier = Math.floor(b / 2);
        bg.position.set(
          col === 0 ? -0.105 : 0.105,
          0.012 + tier * 0.025,
          col === 0 ? 0.015 : -0.025,
        );
        bg.rotation.y = (col === 0 ? 0.1 : -0.12) + ((tier % 3) - 1) * 0.04;
        bg.visible = false;
        group.add(bg);
        bills.push(bg);
      }

      const coins: THREE.Mesh[] = [];
      for (let c = 0; c < 4; c++) {
        const coin = new THREE.Mesh(coinGeo, coinGoldMat);
        coin.position.set(0.22, 0.01 + c * 0.021, 0.095);
        coin.visible = false;
        group.add(coin);
        coins.push(coin);
      }

      scene.add(group);
      cashPileClickTargets.push(group);
      cashPilePool.push({
        group,
        bills,
        coins,
        pileId: null,
        lastBillCount: 0,
        bounceTimer: 0,
      });
    }

    // Indicadores visuales discretos en el local (horno listo, falta pan, mesa por atender, ladrón)
    function createWorldStatusCue(): WorldStatusCue {
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 74;
      const ctx = canvas.getContext('2d')!;
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      const mat = new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
        depthTest: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      sprite.scale.set(1.16, 0.34, 1);
      sprite.renderOrder = 19;
      scene.add(sprite);
      return { sprite, canvas, ctx, tex, mat, lastKey: '' };
    }

    function updateWorldCueGraphic(
      cue: WorldStatusCue,
      label: string,
      bgHex: string,
      borderHex: string,
      textHex: string,
    ) {
      const key = `${label}|${bgHex}|${borderHex}|${textHex}`;
      if (cue.lastKey === key) return;
      cue.lastKey = key;
      const { ctx, canvas } = cue;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const padX = 10;
      const padY = 10;
      const w = canvas.width - padX * 2;
      const h = canvas.height - padY * 2;
      const r = h / 2;
      ctx.save();
      ctx.shadowColor = 'rgba(28, 12, 4, 0.32)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 3;
      ctx.beginPath();
      ctx.roundRect(padX, padY, w, h, r);
      ctx.fillStyle = bgHex;
      ctx.fill();
      ctx.restore();

      ctx.beginPath();
      ctx.roundRect(padX, padY, w, h, r);
      ctx.lineWidth = 4;
      ctx.strokeStyle = borderHex;
      ctx.stroke();

      ctx.fillStyle = textHex;
      ctx.font = '800 25px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, canvas.width / 2, canvas.height / 2 + 1, w - 22);
      cue.tex.needsUpdate = true;
    }

    const ovenReadyCues: WorldStatusCue[] = [
      createWorldStatusCue(),
      createWorldStatusCue(),
      createWorldStatusCue(),
      createWorldStatusCue(),
    ];
    const ovenReadyCueTimers = [0, 0, 0, 0];
    const lowDisplayCue = createWorldStatusCue();
    lowDisplayCue.sprite.userData.cueAction = 'low_display';
    const tableReadyCues: WorldStatusCue[] = [
      createWorldStatusCue(),
      createWorldStatusCue(),
      createWorldStatusCue(),
      createWorldStatusCue(),
    ];
    const thiefAlertCue = createWorldStatusCue();
    thiefAlertCue.sprite.userData.cueAction = 'catch_thief';
    const allWorldCues: WorldStatusCue[] = [
      ...ovenReadyCues,
      lowDisplayCue,
      ...tableReadyCues,
      thiefAlertCue,
    ];
    const interactiveCueSprites: THREE.Sprite[] = [
      thiefAlertCue.sprite,
      ...tableReadyCues.map((c) => c.sprite),
      lowDisplayCue.sprite,
      ...ovenReadyCues.map((c) => c.sprite),
    ];
    ovenReadyCues.forEach((c) => {
      c.sprite.userData.cueAction = 'oven_ready';
    });

    // Pool de billetes voladores animados al recoger una pila de dinero
    interface FlyingBillParticle {
      mesh: THREE.Group;
      active: boolean;
      age: number;
      duration: number;
      sx: number;
      sy: number;
      sz: number;
      tx: number;
      ty: number;
      tz: number;
      arcHeight: number;
      spinY: number;
    }
    const FLYING_BILL_POOL_SIZE = 24;
    const flyingBillPool: FlyingBillParticle[] = [];
    for (let i = 0; i < FLYING_BILL_POOL_SIZE; i++) {
      const m = new THREE.Group();
      const leaf = new THREE.Mesh(billGeo, billGreenMat);
      const band = new THREE.Mesh(billBandGeo, billBandMat);
      m.add(leaf, band);
      m.visible = false;
      scene.add(m);
      flyingBillPool.push({
        mesh: m,
        active: false,
        age: 0,
        duration: 0.48,
        sx: 0,
        sy: 0,
        sz: 0,
        tx: 0,
        ty: 0,
        tz: 0,
        arcHeight: 0.9,
        spinY: 8,
      });
    }
    let flyingBillCursor = 0;

    // Pool reutilizable de desorden 3D sobre mesas sucias (sin allocs por frame)
    const messClothGeo = new THREE.BoxGeometry(0.42, 0.014, 0.34);
    const messCupGeo = new THREE.CylinderGeometry(0.052, 0.042, 0.11, 7);
    const messCrumbGeo = new THREE.DodecahedronGeometry(0.032, 0);
    const messClothMat = new THREE.MeshStandardMaterial({
      color: 0xd6b48a,
      roughness: 0.9,
      metalness: 0.02,
    });
    const messCupMat = new THREE.MeshStandardMaterial({
      color: 0xfff7ed,
      roughness: 0.5,
      metalness: 0.05,
    });
    const messCrumbMat = new THREE.MeshStandardMaterial({
      color: 0x92400e,
      roughness: 0.88,
      metalness: 0.02,
    });
    const TABLE_MESS_POOL_SIZE = 10;
    const tableMessPool: Array<{ group: THREE.Group; tableId: MovableObjectId | null }> = [];
    for (let mi = 0; mi < TABLE_MESS_POOL_SIZE; mi++) {
      const group = new THREE.Group();
      group.visible = false;
      const cloth = new THREE.Mesh(messClothGeo, messClothMat);
      cloth.position.set(0.05, 0.01, -0.02);
      cloth.rotation.y = 0.25 + mi * 0.4;
      group.add(cloth);
      const cup = new THREE.Mesh(messCupGeo, messCupMat);
      cup.position.set(-0.11, 0.055, 0.08);
      cup.rotation.z = 1.25;
      cup.rotation.y = mi * 0.8;
      group.add(cup);
      const crumbA = new THREE.Mesh(messCrumbGeo, messCrumbMat);
      crumbA.position.set(0.12, 0.028, 0.07);
      group.add(crumbA);
      const crumbB = new THREE.Mesh(messCrumbGeo, messCrumbMat);
      crumbB.position.set(-0.04, 0.026, -0.1);
      group.add(crumbB);
      scene.add(group);
      tableMessPool.push({ group, tableId: null });
    }

    function launchFlyingBills(
      sx: number,
      sy: number,
      sz: number,
      tx: number,
      tz: number,
      count = 4,
    ) {
      const n = Math.max(2, Math.min(7, count));
      for (let k = 0; k < n; k++) {
        const fb = flyingBillPool[flyingBillCursor];
        flyingBillCursor = (flyingBillCursor + 1) % FLYING_BILL_POOL_SIZE;
        fb.active = true;
        fb.age = -k * 0.045;
        fb.duration = 0.42 + Math.random() * 0.14;
        fb.sx = sx + (Math.random() - 0.5) * 0.25;
        fb.sy = sy + k * 0.04;
        fb.sz = sz + (Math.random() - 0.5) * 0.25;
        fb.tx = tx;
        fb.ty = 1.15;
        fb.tz = tz;
        fb.arcHeight = 0.72 + Math.random() * 0.45;
        fb.spinY = (Math.random() < 0.5 ? -1 : 1) * (6 + Math.random() * 6);
        fb.mesh.position.set(fb.sx, fb.sy, fb.sz);
        fb.mesh.scale.setScalar(1.05);
        fb.mesh.visible = false;
      }
    }

    // Temporizadores ligeros de rebote de impacto (vitrinas, caja, empleados y zonas desbloqueadas)
    let displayBounceTimer = 0;
    let coldCaseBounceTimer = 0;
    let coffeeBarBounceTimer = 0;
    let counterBounceTimer = 0;
    let bakerBounceTimer = 0;
    let cashierBounceTimer = 0;
    let serverBounceTimer = 0;
    let baristaBounceTimer = 0;
    const prevDisplayVisibleCount: Record<CoreProductId, number> = {
      baguette: 0,
      croissant: 0,
      hogaza: 0,
      brioche: 0,
      tarta: 0,
      canela: 0,
    };
    const breadPopTimers: Record<CoreProductId, number> = {
      baguette: 0,
      croissant: 0,
      hogaza: 0,
      brioche: 0,
      tarta: 0,
      canela: 0,
    };
    let prevColdPastryVisibleCount = 0;
    let prevCoffeeDrinkVisibleCount = 0;
    let prevCounterPastryVisibleCount = 0;
    const floorZoneUnlockBounce: Partial<Record<BakeryFloorZoneId, number>> = {};
    const prevUnlockedFloorZones = new Set<BakeryFloorZoneId>();

    const sparkTex = createSparkTexture();
    const SPARK_POOL_SIZE = 28;
    const sparkPool: SparkParticle[] = [];
    for (let i = 0; i < SPARK_POOL_SIZE; i++) {
      const mat = new THREE.SpriteMaterial({
        map: sparkTex,
        color: 0xfbbf24,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      sprite.renderOrder = 16;
      scene.add(sprite);
      sparkPool.push({
        sprite,
        mat,
        active: false,
        age: 0,
        maxAge: 0.55,
        vx: 0,
        vy: 1.6,
        vz: 0,
        baseScale: 0.24,
      });
    }
    let sparkCursor = 0;
    const ovenBounceTimers = [0, 0, 0, 0];

    function emitSparkBurst(x: number, y: number, z: number, colorHex: number, count = 5) {
      if (!graphicsSettingsRef.current.particlesEnabled) return;
      for (let i = 0; i < count; i++) {
        const slot = sparkPool[sparkCursor];
        sparkCursor = (sparkCursor + 1) % SPARK_POOL_SIZE;
        const angle = (Math.PI * 2 * i) / Math.max(1, count) + (Math.random() - 0.5) * 0.5;
        const radial = 0.65 + Math.random() * 0.85;
        slot.active = true;
        slot.age = 0;
        slot.maxAge = 0.42 + Math.random() * 0.25;
        slot.vx = Math.cos(angle) * radial;
        slot.vy = 1.45 + Math.random() * 1.1;
        slot.vz = Math.sin(angle) * radial;
        slot.baseScale = 0.2 + Math.random() * 0.12;
        slot.mat.color.setHex(colorHex);
        slot.mat.opacity = 1;
        slot.sprite.position.set(x, y, z);
        slot.sprite.scale.setScalar(slot.baseScale);
        slot.sprite.visible = true;
      }
    }

    // 7a. Peatones ambientales exclusivos de la pantalla de portada (sin afectar la simulación)
    const TITLE_PEDESTRIAN_SPECS: Array<{
      x: number;
      z: number;
      dir: 1 | -1;
      speed: number;
      coat: number;
      hair: number;
      tier: 'regular' | 'frequent' | 'critic';
      hasBread: boolean;
      canWindowShop: boolean;
      windowX: number;
    }> = [
      { x: -11.5, z: 6.15, dir: 1, speed: 1.05, coat: 0xee5a4f, hair: 0x3b2618, tier: 'regular', hasBread: false, canWindowShop: true, windowX: -1.1 },
      { x: -3.2, z: 7.35, dir: 1, speed: 0.92, coat: 0x2299d4, hair: 0x1f1916, tier: 'frequent', hasBread: true, canWindowShop: false, windowX: 0 },
      { x: 5.4, z: 6.45, dir: -1, speed: 0.98, coat: 0x20b57c, hair: 0x6b4226, tier: 'regular', hasBread: false, canWindowShop: true, windowX: 1.45 },
      { x: 12.2, z: 7.8, dir: -1, speed: 0.88, coat: 0xd9385a, hair: 0x2c1d13, tier: 'critic', hasBread: true, canWindowShop: false, windowX: 0 },
      { x: -9.8, z: 15.15, dir: 1, speed: 0.85, coat: 0x9358d9, hair: 0x4a2f1d, tier: 'regular', hasBread: false, canWindowShop: false, windowX: 0 },
      { x: 2.6, z: 15.85, dir: -1, speed: 0.95, coat: 0xf2a524, hair: 0x261c16, tier: 'regular', hasBread: true, canWindowShop: false, windowX: 0 },
      { x: 10.6, z: 15.35, dir: -1, speed: 0.82, coat: 0x16b5a3, hair: 0x78502e, tier: 'frequent', hasBread: false, canWindowShop: false, windowX: 0 },
    ];

    const titlePedestrians: TitlePedestrian[] = TITLE_PEDESTRIAN_SPECS.map((spec, idx) => {
      const rig = createCustomerRig(spec.coat, spec.hair, spec.tier, world.contactShadowTex);
      rig.carriedBread.visible = false;
      rig.bakeryBag.visible = spec.hasBread;
      rig.group.position.set(spec.x, 0.1, spec.z);
      rig.group.rotation.y = spec.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      rig.group.visible = phaseRef.current === 'title';
      scene.add(rig.group);
      return {
        rig,
        x: spec.x,
        z: spec.z,
        dir: spec.dir,
        speed: spec.speed,
        walkPhase: idx * 1.3,
        pauseTimer: 0,
        canWindowShop: spec.canWindowShop,
        hasPausedThisPass: false,
        windowX: spec.windowX,
      };
    });
    let titleSteamAccum = 0;

    // 7b. Sistema ligero de clima ambiental 3D (pétalos, lluvia, nieve o brisa dorada)
    const WEATHER_COUNT = 95;
    const weatherPositions = new Float32Array(WEATHER_COUNT * 3);
    const weatherSeeds = new Float32Array(WEATHER_COUNT);
    for (let i = 0; i < WEATHER_COUNT; i++) {
      weatherPositions[i * 3] = (Math.random() - 0.5) * 26;
      weatherPositions[i * 3 + 1] = 0.6 + Math.random() * 10.5;
      weatherPositions[i * 3 + 2] = -8 + Math.random() * 24;
      weatherSeeds[i] = Math.random() * Math.PI * 2;
    }
    const weatherGeo = new THREE.BufferGeometry();
    weatherGeo.setAttribute('position', new THREE.BufferAttribute(weatherPositions, 3));
    const weatherTex = createWeatherParticleTexture();
    const weatherMat = new THREE.PointsMaterial({
      size: 0.28,
      map: weatherTex,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      color: 0xffffff,
    });
    const weatherPoints = new THREE.Points(weatherGeo, weatherMat);
    weatherPoints.visible = false;
    weatherPoints.frustumCulled = false;
    scene.add(weatherPoints);
    let activeWeather: WeatherKind = 'clear';
    let lastImmediateCountry = '';
    let lastCityTransitionNonce = -1;
    let lastDayNumberSeen = 0;
    let activeWeatherCount = WEATHER_COUNT;

    // Destello 3D dorado para QTE opcional "Horneo Perfecto" sobre el horno listo
    const perfectBakeGroup = new THREE.Group();
    perfectBakeGroup.visible = false;
    const perfectRingGeo = new THREE.TorusGeometry(0.62, 0.075, 10, 28);
    const perfectRingMat = new THREE.MeshStandardMaterial({
      color: 0xffd166,
      emissive: 0xff9f1c,
      emissiveIntensity: 1.4,
      roughness: 0.25,
      metalness: 0.65,
    });
    const perfectRingMesh = new THREE.Mesh(perfectRingGeo, perfectRingMat);
    perfectRingMesh.rotation.x = Math.PI / 2;
    perfectBakeGroup.add(perfectRingMesh);

    const perfectStarGeo = new THREE.OctahedronGeometry(0.28, 0);
    const perfectStarMat = new THREE.MeshStandardMaterial({
      color: 0xfff3b0,
      emissive: 0xffb703,
      emissiveIntensity: 1.85,
      roughness: 0.18,
      metalness: 0.72,
    });
    const perfectStarMesh = new THREE.Mesh(perfectStarGeo, perfectStarMat);
    perfectStarMesh.position.y = 0.42;
    perfectBakeGroup.add(perfectStarMesh);
    scene.add(perfectBakeGroup);

    const _rainSkyColor = new THREE.Color(0x6d7f94);
    const _skinTargetColor = new THREE.Color();
    let lastAppliedSkinId = '';
    let lastAppliedUniformKey = '';
    let maxTitlePedestrians = titlePedestrians.length;
    let maxFloatingSprites = graphicsSettingsRef.current.quality === 'low' ? 6 : 14;

    const clearTransientEffects = () => {
      for (let i = 0; i < floatingSpritePool.length; i++) {
        floatingSpritePool[i].active = false;
        floatingSpritePool[i].sprite.visible = false;
        floatingSpritePool[i].mat.opacity = 0;
      }
      for (let i = 0; i < steamPool.length; i++) {
        steamPool[i].active = false;
        steamPool[i].sprite.visible = false;
        steamPool[i].mat.opacity = 0;
      }
      for (let i = 0; i < sparkPool.length; i++) {
        sparkPool[i].active = false;
        sparkPool[i].sprite.visible = false;
        sparkPool[i].mat.opacity = 0;
      }
      for (let i = 0; i < speedTrailPool.length; i++) {
        speedTrailPool[i].active = false;
        speedTrailPool[i].sprite.visible = false;
        speedTrailPool[i].mat.opacity = 0;
      }
      for (let i = 0; i < flyingBillPool.length; i++) {
        flyingBillPool[i].active = false;
        flyingBillPool[i].mesh.visible = false;
      }
      displayBounceTimer = 0;
      coldCaseBounceTimer = 0;
      coffeeBarBounceTimer = 0;
      counterBounceTimer = 0;
      prevColdPastryVisibleCount = 0;
      prevCoffeeDrinkVisibleCount = 0;
      prevCounterPastryVisibleCount = 0;
      bakerBounceTimer = 0;
      cashierBounceTimer = 0;
      serverBounceTimer = 0;
      baristaBounceTimer = 0;
      for (let i = 0; i < ovenBounceTimers.length; i++) {
        ovenBounceTimers[i] = 0;
      }
      for (let i = 0; i < ovenReadyCueTimers.length; i++) {
        ovenReadyCueTimers[i] = 0;
      }
      for (let i = 0; i < allWorldCues.length; i++) {
        allWorldCues[i].sprite.visible = false;
      }
      worldCuesWereVisible = false;
      lastGridSignature = '';
      for (const k of Object.keys(floorZoneUnlockBounce) as BakeryFloorZoneId[]) {
        delete floorZoneUnlockBounce[k];
      }
      for (const k of Object.keys(objectUpgradeBounceTimers)) {
        delete objectUpgradeBounceTimers[k];
      }
      fpWalkTarget = null;
      fpVelX = 0;
      fpVelZ = 0;
      fpWalkPhase = 0;
      fpUiInputRef.current.forward = 0;
      fpUiInputRef.current.right = 0;
      fpUiInputRef.current.turn = 0;
      resetFpKeys();
    };

    const navHardware = typeof navigator !== 'undefined'
      ? (navigator as Navigator & { deviceMemory?: number })
      : undefined;
    const isMidRangeHardware =
      (typeof navHardware?.hardwareConcurrency === 'number' && navHardware.hardwareConcurrency <= 4) ||
      (typeof navHardware?.deviceMemory === 'number' && navHardware.deviceMemory <= 4) ||
      platformBridge.isMobileTouchDevice();

    // Aplicador en tiempo real de los ajustes de rendimiento (portada y partida sincronizadas)
    const applyGraphicsSettings = (settings: GraphicsSettings) => {
      maxFloatingSprites = settings.quality === 'low' ? 6 : 14;
      const maxDprCap = isSoftwareGl
        ? 1
        : settings.quality === 'low'
          ? 1.25
          : settings.quality === 'medium' || isMidRangeHardware
            ? 1.5
            : 2;
      const baseDpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, maxDprCap);
      const scaledDpr = Math.max(0.5, Math.min(maxDprCap, baseDpr * settings.resolutionScale));
      renderer.setPixelRatio(scaledDpr);
      const safeW = Math.max(1, container.clientWidth);
      const safeH = Math.max(1, container.clientHeight);
      renderer.setSize(safeW, safeH);
      if (postPipeline) {
        postPipeline.setSize(safeW, safeH);
        postPipeline.setQualityLevel(settings.quality);
      }
      godRayGroup.visible = settings.quality !== 'low';
      nextGenMotesMesh.visible = settings.particlesEnabled;
      ovenVolFireMesh.visible = settings.particlesEnabled;
      for (let i = 0; i < softboxLights.length; i++) {
        softboxLights[i].visible = settings.quality !== 'low';
      }

      const wantShadows = !isSoftwareGl && settings.shadowsEnabled;
      const targetShadowSize =
        settings.quality === 'low'
          ? 512
          : settings.quality === 'medium'
            ? 1024
            : isMidRangeHardware
              ? 1536
              : 2048;
      const targetShadowRadius =
        settings.quality === 'low' ? 1 : settings.quality === 'medium' ? 2 : 2.8;

      const shadowsChanged = renderer.shadowMap.enabled !== wantShadows;
      const shadowSizeChanged =
        keyLight.shadow.mapSize.width !== targetShadowSize ||
        keyLight.shadow.mapSize.height !== targetShadowSize;

      renderer.shadowMap.enabled = wantShadows;
      renderer.shadowMap.autoUpdate = wantShadows;
      keyLight.castShadow = wantShadows;
      keyLight.shadow.radius = targetShadowRadius;

      if (!wantShadows || shadowSizeChanged) {
        if (keyLight.shadow.map) {
          keyLight.shadow.map.dispose();
          keyLight.shadow.map = null;
        }
        keyLight.shadow.mapSize.set(targetShadowSize, targetShadowSize);
      }
      if (wantShadows) {
        renderer.shadowMap.needsUpdate = true;
      }

      const targetEnv = settings.quality === 'low' ? null : envRT.texture;
      const envChanged = scene.environment !== targetEnv;
      scene.environment = targetEnv;

      if (shadowsChanged || envChanged) {
        scene.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            if (Array.isArray(obj.material)) {
              obj.material.forEach((m) => {
                m.needsUpdate = true;
              });
            } else if (obj.material) {
              obj.material.needsUpdate = true;
            }
          }
        });
      }

      if (settings.quality === 'low') {
        rimLight.visible = false;
        vitrineGlowLight.visible = false;
        ovenGlowLight.visible = false;
        hemiLight.intensity = 0.62;
        scene.fog = null;
        renderer.toneMappingExposure = 0.89;
        activeWeatherCount = 32;
        maxTitlePedestrians = 2;
        maxFloatingSprites = 6;
      } else if (settings.quality === 'medium') {
        rimLight.visible = true;
        vitrineGlowLight.visible = false;
        ovenGlowLight.visible = true;
        hemiLight.intensity = 0.54;
        scene.fog = baseFog;
        renderer.toneMappingExposure = 0.87;
        activeWeatherCount = 64;
        maxTitlePedestrians = 4;
        maxFloatingSprites = 10;
      } else {
        rimLight.visible = true;
        vitrineGlowLight.visible = true;
        ovenGlowLight.visible = true;
        hemiLight.intensity = 0.50;
        scene.fog = baseFog;
        renderer.toneMappingExposure = 0.87;
        activeWeatherCount = WEATHER_COUNT;
        maxTitlePedestrians = titlePedestrians.length;
        maxFloatingSprites = 14;
      }

      weatherGeo.setDrawRange(0, activeWeatherCount);

      // Recortar sprites flotantes excedentes si el usuario baja la calidad en caliente
      let activeFloatCount = 0;
      for (let i = 0; i < floatingSpritePool.length; i++) {
        if (floatingSpritePool[i].active) {
          activeFloatCount++;
          if (activeFloatCount > maxFloatingSprites) {
            floatingSpritePool[i].active = false;
            floatingSpritePool[i].sprite.visible = false;
            floatingSpritePool[i].mat.opacity = 0;
          }
        }
      }

      if (!settings.particlesEnabled) {
        weatherPoints.visible = false;
        for (let i = 0; i < steamPool.length; i++) {
          steamPool[i].active = false;
          steamPool[i].sprite.visible = false;
          steamPool[i].mat.opacity = 0;
        }
        for (let i = 0; i < sparkPool.length; i++) {
          sparkPool[i].active = false;
          sparkPool[i].sprite.visible = false;
          sparkPool[i].mat.opacity = 0;
        }
      } else {
        weatherPoints.visible = activeWeather !== 'clear';
      }
    };

    applyGraphicsSettingsRef.current = applyGraphicsSettings;
    applyGraphicsSettings(graphicsSettingsRef.current);

    // 7c. Cuadrícula de colocación vista cenital (InstancedMesh reutilizable + marco de selección)
    const gridTileGeo = new THREE.PlaneGeometry(0.9, 0.9);
    gridTileGeo.rotateX(-Math.PI / 2);
    const gridTileMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const gridMesh = new THREE.InstancedMesh(gridTileGeo, gridTileMat, MAX_GRID_CELLS);
    gridMesh.frustumCulled = false;
    gridMesh.visible = false;
    gridMesh.renderOrder = 4;
    gridMesh.count = 0;
    scene.add(gridMesh);

    const selectionRingGeo = new THREE.RingGeometry(0.42, 0.52, 4);
    selectionRingGeo.rotateX(-Math.PI / 2);
    selectionRingGeo.rotateY(Math.PI / 4);
    const selectionRingMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const selectionRing = new THREE.Mesh(selectionRingGeo, selectionRingMat);
    selectionRing.position.y = 0.1;
    selectionRing.visible = false;
    selectionRing.renderOrder = 6;
    scene.add(selectionRing);

    const hoveredCell = { gx: 0, gz: 0, active: false };
    let lastHoverTs = 0;
    let cachedGridValidityKey = '';
    const cachedGridValidity = new Map<string, PlacementValidationReason>();

    const getCachedCellValidity = (
      gx: number,
      gz: number,
      itemId: MovableObjectId,
      rotSteps: number,
    ): PlacementValidationReason => {
      const sim = simRef.current;
      const key = `${sim.placementVersion}:${sim.expansionLevel}:${sim.patioLeftUnlocked ? 1 : 0}:${sim.patioRightUnlocked ? 1 : 0}:${itemId}:${rotSteps}`;
      if (cachedGridValidityKey !== key) {
        cachedGridValidityKey = key;
        cachedGridValidity.clear();
        const zones: Array<{ minGx: number; maxGx: number; minGz: number; maxGz: number }> = [
          getBakeryExpansionMetrics(sim.expansionLevel),
          getSidewalkGridBounds(sim.expansionLevel),
        ];
        if (sim.patioLeftUnlocked) zones.push(getPatioGridBounds(sim.expansionLevel, 'left'));
        if (sim.patioRightUnlocked) zones.push(getPatioGridBounds(sim.expansionLevel, 'right'));
        for (const b of zones) {
          for (let z = b.minGz; z <= b.maxGz; z++) {
            for (let x = b.minGx; x <= b.maxGx; x++) {
              cachedGridValidity.set(`${x},${z}`, sim.validatePlacementCell(x, z, itemId, rotSteps));
            }
          }
        }
      }
      return cachedGridValidity.get(`${gx},${gz}`) ?? 'out_of_bounds';
    };

    const pickGridCellFromPlaneHit = (
      px: number,
      pz: number,
      clampNearest: boolean,
    ): { gx: number; gz: number } | null => {
      const sim = simRef.current;
      const gx = Math.round(px);
      const gz = Math.round(pz);
      if (sim.getGridZone(gx, gz) !== null) {
        return { gx, gz };
      }
      if (!clampNearest) return null;
      const zones: Array<{ minGx: number; maxGx: number; minGz: number; maxGz: number }> = [
        getBakeryExpansionMetrics(sim.expansionLevel),
        getSidewalkGridBounds(sim.expansionLevel),
      ];
      if (sim.patioLeftUnlocked) zones.push(getPatioGridBounds(sim.expansionLevel, 'left'));
      if (sim.patioRightUnlocked) zones.push(getPatioGridBounds(sim.expansionLevel, 'right'));
      let best: { gx: number; gz: number } | null = null;
      let bestDist = Infinity;
      for (const b of zones) {
        const cx = Math.max(b.minGx, Math.min(b.maxGx, gx));
        const cz = Math.max(b.minGz, Math.min(b.maxGz, gz));
        const d = Math.hypot(cx - px, cz - pz);
        if (d < bestDist) {
          bestDist = d;
          best = { gx: cx, gz: cz };
        }
      }
      return best;
    };

    // Raycasting para seleccionar estaciones, objetos movibles, arrastrar en Modo Edición y celdas de cuadrícula
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };
    let activeDrag: {
      pointerId: number;
      pointerType: string;
      startX: number;
      startY: number;
      itemId: MovableObjectId;
      rotSteps: number;
      curGx: number;
      curGz: number;
      grabOffsetX: number;
      grabOffsetZ: number;
      didMove: boolean;
    } | null = null;

    const findUserDataUp = <T = string>(
      obj: THREE.Object3D | null | undefined,
      key: string,
    ): T | undefined => {
      let node: THREE.Object3D | null | undefined = obj;
      while (node) {
        const val = node.userData?.[key] as T | undefined;
        if (val !== undefined && val !== null) return val;
        node = node.parent;
      }
      return undefined;
    };

    const updateNdcFromEvent = (e: PointerEvent): boolean => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return false;
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      return true;
    };

    const releaseDragCapture = (pointerId: number) => {
      try {
        if (renderer.domElement.hasPointerCapture?.(pointerId)) {
          renderer.domElement.releasePointerCapture(pointerId);
        }
      } catch {
        // Ignorar si el puntero ya fue liberado por el navegador móvil
      }
    };

    const getVisibleMovableRoots = () =>
      world.movableClickTargets.filter((obj) => obj.visible);

    const onCanvasWheel = () => {
      if (hasModalOpenRef.current) return;
      lastCameraGestureTs = performance.now();
      camTransitionRef.current.active = false;
      camTransitionRef.current.resetToDefault = false;
      camTransitionRef.current.desiredZoom = null;
      restoringFromPlacement = false;
      placementCamTransitionActive = false;
    };

    const onTouchShield = (e: TouchEvent) => {
      if (hasModalOpenRef.current || e.target !== renderer.domElement) {
        if (hasModalOpenRef.current) {
          e.preventDefault();
          e.stopPropagation();
        }
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      // Ignorar punteros si hay un modal abierto o no tocaron directamente el canvas 3D
      if (hasModalOpenRef.current || e.target !== renderer.domElement) return;
      activePointers.set(e.pointerId, {
        startX: e.clientX,
        startY: e.clientY,
        pointerType: e.pointerType,
      });

      // Si entran 2 o más dedos (pinch-zoom o paneo táctil), priorizar el gesto de cámara y jamás disparar un clic/arrastre accidental
      if (activePointers.size >= 2) {
        multiTouchGestureActive = true;
        cameraMovedDuringPointer = true;
        lastCameraGestureTs = performance.now();
        if (activeDrag && !activeDrag.didMove) {
          releaseDragCapture(activeDrag.pointerId);
          activeDrag = null;
          controls.enabled = !firstPersonModeRef.current && !hasModalOpenRef.current;
        }
        if (fpLookDrag) {
          releaseDragCapture(fpLookDrag.pointerId);
          fpLookDrag = null;
        }
        return;
      }

      // Primer puntero activo: guardar referencia exacta de cámara para detectar si realmente orbitó/paneó
      cameraMovedDuringPointer = false;
      camSnapPos.copy(camera.position);
      camSnapTarget.copy(controls.target);
      camSnapZoom = camera.zoom;

      // Evitar conflicto si ya hay un arrastre activo con otro dedo
      if (activeDrag && activeDrag.pointerId !== e.pointerId) return;
      pointerDownPos = { x: e.clientX, y: e.clientY };

      if (phaseRef.current !== 'playing') return;

      // En modo Primera Persona: arrastrar con ratón o dedo gira suavemente la mirada 360°
      if (
        firstPersonModeRef.current &&
        simRef.current.speed === 1 &&
        !editModeRef.current &&
        placementDraftRef.current === null &&
        !hasModalOpenRef.current
      ) {
        if (!fpLookDrag) {
          fpLookDrag = {
            pointerId: e.pointerId,
            startX: e.clientX,
            startY: e.clientY,
            lastX: e.clientX,
            lastY: e.clientY,
            pointerType: e.pointerType,
            moved: false,
          };
          try {
            renderer.domElement.setPointerCapture?.(e.pointerId);
          } catch {
            // Opcional en entornos táctiles
          }
        }
        return;
      }

      const isEditing = editModeRef.current || placementDraftRef.current !== null;
      if (!isEditing || hasModalOpenRef.current) return;
      // En ratón solo iniciar arrastre de mueble con botón principal (deja clic derecho/central libre para cámara)
      if (e.pointerType === 'mouse' && e.button !== 0) return;

      if (!updateNdcFromEvent(e)) return;
      raycaster.setFromCamera(pointerNdc, camera);
      const visibleMovables = getVisibleMovableRoots();
      if (visibleMovables.length === 0) return;

      const hits = raycaster.intersectObjects(visibleMovables, true);
      if (hits.length > 0) {
        const movableId =
          findUserDataUp<MovableObjectId>(hits[0].object, 'movableId') ??
          findUserDataUp<MovableObjectId>(hits[0].object, 'shopItemId');
        if (movableId && simRef.current.isMovableObjectActive(movableId)) {
          const curDraft = placementDraftRef.current;
          const tf =
            curDraft && curDraft.itemId === movableId
              ? curDraft
              : simRef.current.getMovablePlacement(movableId);
          let grabOffsetX = 0;
          let grabOffsetZ = 0;
          if (raycaster.ray.intersectPlane(_gridPlane, _planeHit)) {
            grabOffsetX = _planeHit.x - tf.gx;
            grabOffsetZ = _planeHit.z - tf.gz;
          }
          activeDrag = {
            pointerId: e.pointerId,
            pointerType: e.pointerType,
            startX: e.clientX,
            startY: e.clientY,
            itemId: movableId,
            rotSteps: tf.rotSteps,
            curGx: tf.gx,
            curGz: tf.gz,
            grabOffsetX,
            grabOffsetZ,
            didMove: false,
          };
          try {
            renderer.domElement.setPointerCapture?.(e.pointerId);
          } catch {
            // Opcional en entornos táctiles sin captura sintética
          }
          controls.enabled = false;
          if (!curDraft || curDraft.itemId !== movableId) {
            onSelectMovableObjectRef.current(movableId);
          }
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (phaseRef.current !== 'playing') {
        hoveredCell.active = false;
        return;
      }

      if (fpLookDrag && e.pointerId === fpLookDrag.pointerId) {
        const dragThreshold = fpLookDrag.pointerType === 'touch' ? 10 : 5;
        if (!fpLookDrag.moved) {
          if (Math.hypot(e.clientX - fpLookDrag.startX, e.clientY - fpLookDrag.startY) <= dragThreshold) {
            return;
          }
          // Cruzar el umbral sin micro-salto inicial en la cámara
          fpLookDrag.moved = true;
          fpLookDrag.lastX = e.clientX;
          fpLookDrag.lastY = e.clientY;
          return;
        }
        const dx = THREE.MathUtils.clamp(e.clientX - fpLookDrag.lastX, -90, 90);
        const dy = THREE.MathUtils.clamp(e.clientY - fpLookDrag.lastY, -90, 90);
        fpLookDrag.lastX = e.clientX;
        fpLookDrag.lastY = e.clientY;
        const sensitivity = e.pointerType === 'touch' ? 0.0044 : 0.0036;
        fpTargetYaw -= dx * sensitivity;
        fpTargetPitch = THREE.MathUtils.clamp(fpTargetPitch - dy * sensitivity, -0.55, 0.48);
        return;
      }

      if (firstPersonModeRef.current) {
        hoveredCell.active = false;
        return;
      }

      if (activeDrag) {
        if (e.pointerId !== activeDrag.pointerId) return;
        const startThreshold = activeDrag.pointerType === 'touch' ? 9 : 4;
        if (
          !activeDrag.didMove &&
          Math.hypot(e.clientX - activeDrag.startX, e.clientY - activeDrag.startY) < startThreshold
        ) {
          return;
        }
        if (!updateNdcFromEvent(e)) return;
        raycaster.setFromCamera(pointerNdc, camera);
        if (raycaster.ray.intersectPlane(_gridPlane, _planeHit)) {
          const picked = pickGridCellFromPlaneHit(
            _planeHit.x - activeDrag.grabOffsetX,
            _planeHit.z - activeDrag.grabOffsetZ,
            true,
          );
          if (picked) {
            hoveredCell.gx = picked.gx;
            hoveredCell.gz = picked.gz;
            hoveredCell.active = true;
            if (picked.gx !== activeDrag.curGx || picked.gz !== activeDrag.curGz) {
              activeDrag.curGx = picked.gx;
              activeDrag.curGz = picked.gz;
              activeDrag.didMove = true;
              onPlacementCellPickRef.current(picked.gx, picked.gz);
            }
          }
        }
        return;
      }

      const isEditing = editModeRef.current || placementDraftRef.current !== null;
      if (!isEditing || hasModalOpenRef.current || multiTouchGestureActive) {
        hoveredCell.active = false;
        return;
      }
      const ts = performance.now();
      if (ts - lastHoverTs < 30) return;
      lastHoverTs = ts;

      if (!updateNdcFromEvent(e)) return;
      raycaster.setFromCamera(pointerNdc, camera);
      if (raycaster.ray.intersectPlane(_gridPlane, _planeHit)) {
        const picked = pickGridCellFromPlaneHit(_planeHit.x, _planeHit.z, false);
        if (picked) {
          hoveredCell.gx = picked.gx;
          hoveredCell.gz = picked.gz;
          hoveredCell.active = true;
          return;
        }
      }
      hoveredCell.active = false;
    };

    const finishDragIfActive = (pointerId?: number) => {
      if (!activeDrag) return false;
      if (pointerId !== undefined && activeDrag.pointerId !== pointerId) return false;
      const finished = activeDrag;
      activeDrag = null;
      releaseDragCapture(finished.pointerId);
      controls.enabled = !firstPersonModeRef.current && !hasModalOpenRef.current;
      if (finished.didMove) {
        const latestDraft = placementDraftRef.current;
        const rot = latestDraft && latestDraft.itemId === finished.itemId
          ? latestDraft.rotSteps
          : finished.rotSteps;
        onPlacementDragCommitRef.current(finished.itemId, finished.curGx, finished.curGz, rot);
      }
      return true;
    };

    const onPointerUp = (e: PointerEvent) => {
      const pointerInfo = activePointers.get(e.pointerId);
      activePointers.delete(e.pointerId);

      // Si veníamos de un gesto multi-touch (pinch-zoom o paneo de 2 dedos), absorber todos los pointerup sin disparar clics
      if (multiTouchGestureActive) {
        lastCameraGestureTs = performance.now();
        if (activePointers.size === 0) {
          multiTouchGestureActive = false;
          cameraMovedDuringPointer = false;
        }
        if (activeDrag && activeDrag.pointerId === e.pointerId) {
          releaseDragCapture(activeDrag.pointerId);
          activeDrag = null;
          controls.enabled = !firstPersonModeRef.current && !hasModalOpenRef.current;
        }
        if (fpLookDrag && fpLookDrag.pointerId === e.pointerId) {
          releaseDragCapture(fpLookDrag.pointerId);
          fpLookDrag = null;
        }
        return;
      }

      if (fpLookDrag && e.pointerId === fpLookDrag.pointerId) {
        const wasDrag = fpLookDrag.moved;
        const pid = fpLookDrag.pointerId;
        fpLookDrag = null;
        releaseDragCapture(pid);
        if (wasDrag || phaseRef.current !== 'playing') return;

        // Toque limpio en modo Primera Persona: interactuar primero con elementos clave y si no, caminar hacia el piso interior
        if (!updateNdcFromEvent(e)) return;
        raycaster.setFromCamera(pointerNdc, fpCamera);
        if (perfectBakeGroup.visible && simRef.current.perfectBakeOpportunity) {
          if (raycaster.intersectObject(perfectBakeGroup, true).length > 0) {
            runWithTapGuard('3d_claim_perfect_bake', () => onClaimPerfectBakeRef.current?.(), 280);
            return;
          }
        }
        if (world.thiefGroup.visible) {
          const thiefHits = raycaster.intersectObject(world.thiefGroup, true);
          if (thiefHits.length > 0) {
            runWithTapGuard('3d_catch_thief', () => onCatchThiefRef.current?.(), 280);
            return;
          }
        }
        if (world.exteriorSpecialBoard.visible) {
          const boardHits = raycaster.intersectObject(world.exteriorSpecialBoard, true);
          if (boardHits.length > 0) {
            runWithTapGuard(
              '3d_open_daily_special',
              () => onOpenDailySpecialBoardRef.current?.(),
              320,
            );
            return;
          }
        }
        const activeCashGroups = cashPilePool
          .filter((slot) => slot.group.visible && slot.pileId !== null)
          .map((slot) => slot.group);
        if (activeCashGroups.length > 0) {
          const cashHits = raycaster.intersectObjects(activeCashGroups, true);
          if (cashHits.length > 0) {
            const pId = findUserDataUp<string>(cashHits[0].object, 'cashPileId');
            if (pId) {
              runWithTapGuard(`3d_cash_${pId}`, () => onCollectCashPileRef.current?.(pId), 260);
              return;
            }
          }
        }
        const fpWaitingPaying = simRef.current.customers.filter((c) => c.state === 'paying');
        if (fpWaitingPaying.length > 0 && !simRef.current.staff.cashierActive) {
          const waitingRoots = fpWaitingPaying
            .map((c) => {
              const rig = customerRigs.get(c.id);
              return rig && rig.group.visible ? { id: c.id, group: rig.group } : null;
            })
            .filter((x): x is { id: string; group: THREE.Group } => x !== null);
          if (waitingRoots.length > 0) {
            const custHits = raycaster.intersectObjects(
              waitingRoots.map((w) => w.group),
              true,
            );
            if (custHits.length > 0) {
              let obj: THREE.Object3D | null = custHits[0].object;
              let matchedId: string | undefined;
              while (obj) {
                const found = waitingRoots.find((w) => w.group === obj);
                if (found) {
                  matchedId = found.id;
                  break;
                }
                obj = obj.parent;
              }
              onServeCounterCustomerRef.current?.(matchedId);
              return;
            }
          }
        }
        if (!simRef.current.staff.serverActive) {
          const seatedWaiting = simRef.current.customers.filter(
            (c) =>
              c.state === 'sitting' &&
              c.seatedTableId &&
              !c.hasWaitedInSeat &&
              Math.hypot(c.targetX - c.x, c.targetZ - c.z) <= 0.4,
          );
          if (seatedWaiting.length > 0) {
            const seatRoots = seatedWaiting
              .map((c) => {
                const rig = customerRigs.get(c.id);
                return rig && rig.group.visible ? { id: c.id, group: rig.group } : null;
              })
              .filter((x): x is { id: string; group: THREE.Group } => x !== null);
            if (seatRoots.length > 0) {
              const seatHits = raycaster.intersectObjects(
                seatRoots.map((s) => s.group),
                true,
              );
              if (seatHits.length > 0) {
                let obj: THREE.Object3D | null = seatHits[0].object;
                let matchedId: string | undefined;
                while (obj) {
                  const found = seatRoots.find((s) => s.group === obj);
                  if (found) {
                    matchedId = found.id;
                    break;
                  }
                  obj = obj.parent;
                }
                onServeTableCustomerRef.current?.(matchedId);
                return;
              }
            }
          }
        }
        const fpVisiblePlots = world.floorZoneClickTargets.filter((p) => p.visible);
        if (fpVisiblePlots.length > 0) {
          const plotHits = raycaster.intersectObjects(fpVisiblePlots, true);
          if (plotHits.length > 0) {
            const zId = findUserDataUp<BakeryFloorZoneId>(plotHits[0].object, 'floorZoneId');
            if (zId) {
              onUnlockFloorZoneRef.current?.(zId);
              return;
            }
          }
        }
        const fpVisibleTableMess = tableMessPool
          .filter((slot) => slot.group.visible && slot.tableId !== null)
          .map((slot) => slot.group);
        if (fpVisibleTableMess.length > 0) {
          const tableMessHits = raycaster.intersectObjects(fpVisibleTableMess, true);
          if (tableMessHits.length > 0) {
            const tid = findUserDataUp<MovableObjectId>(tableMessHits[0].object, 'dirtyTableId');
            onCleanBakeryRef.current?.(tid ?? undefined);
            return;
          }
        }
        const fpVisibleGrime = world.floorGrimeSpots.filter((s) => s.visible);
        if (fpVisibleGrime.length > 0 && raycaster.intersectObjects(fpVisibleGrime, true).length > 0) {
          onCleanBakeryRef.current?.();
          return;
        }
        if (raycaster.ray.intersectPlane(_gridPlane, _planeHit)) {
          const b = getInteriorFpBounds(
            simRef.current.expansionLevel,
            simRef.current.currentCountryCode,
          );
          // Solo aceptar caminatas hacia el interior real (nunca hacia la calle ni a través de puertas)
          if (
            _planeHit.x >= b.minX - 0.5 &&
            _planeHit.x <= b.maxX + 0.5 &&
            _planeHit.z >= b.minZ - 0.5 &&
            _planeHit.z <= b.maxZ + 0.55
          ) {
            fpWalkTarget = {
              x: THREE.MathUtils.clamp(_planeHit.x, b.minX, b.maxX),
              z: THREE.MathUtils.clamp(_planeHit.z, b.minZ, b.maxZ),
            };
          }
        }
        return;
      }

      if (activeDrag) {
        if (e.pointerId === activeDrag.pointerId) {
          finishDragIfActive(e.pointerId);
        }
        return;
      }
      if (phaseRef.current !== 'playing') return;
      // En ratón, ignorar clic derecho/central (usados para pan/rotación de cámara)
      if (e.pointerType === 'mouse' && e.button !== 0) return;

      const startX = pointerInfo ? pointerInfo.startX : pointerDownPos.x;
      const startY = pointerInfo ? pointerInfo.startY : pointerDownPos.y;
      const moved = Math.hypot(e.clientX - startX, e.clientY - startY);
      const tapMaxMove = e.pointerType === 'touch' ? 14 : 7;
      if (
        moved > tapMaxMove ||
        cameraMovedDuringPointer ||
        performance.now() - lastCameraGestureTs < 180
      ) {
        return; // Fue un gesto de cámara (orbitar, paneo o zoom): jamás activar compras ni mover muebles
      }

      if (!updateNdcFromEvent(e)) return;
      const isFpPointerNow =
        firstPersonModeRef.current &&
        simRef.current.speed === 1 &&
        !editModeRef.current &&
        placementDraftRef.current === null &&
        !hasModalOpenRef.current;
      raycaster.setFromCamera(pointerNdc, isFpPointerNow ? fpCamera : camera);

      const isEditing = editModeRef.current || placementDraftRef.current !== null;
      if (isEditing) {
        const draft = placementDraftRef.current;
        // Si ya hay un objeto en modo colocación (+ Mover) y el toque cae sobre una casilla válida (verde),
        // colocarlo inmediatamente sin que el raycast de otros objetos cercanos intercepte el clic
        if (draft && raycaster.ray.intersectPlane(_gridPlane, _planeHit)) {
          const picked = pickGridCellFromPlaneHit(_planeHit.x, _planeHit.z, true);
          if (
            picked &&
            (picked.gx !== draft.gx || picked.gz !== draft.gz) &&
            simRef.current.validatePlacementCell(
              picked.gx,
              picked.gz,
              draft.itemId,
              draft.rotSteps,
            ) === 'ok'
          ) {
            onPlacementCellPickRef.current(picked.gx, picked.gz);
            return;
          }
        }

        // Comprobar si el jugador tocó otro objeto movible para seleccionarlo
        const visibleMovables = getVisibleMovableRoots();
        if (visibleMovables.length > 0) {
          const hits = raycaster.intersectObjects(visibleMovables, true);
          if (hits.length > 0) {
            const movableId =
              findUserDataUp<MovableObjectId>(hits[0].object, 'movableId') ??
              findUserDataUp<MovableObjectId>(hits[0].object, 'shopItemId');
            if (movableId && simRef.current.isMovableObjectActive(movableId)) {
              onSelectMovableObjectRef.current(movableId);
              return;
            }
          }
        }
        // Si ya hay un objeto seleccionado, tocar cualquier casilla del suelo actualiza la celda candidata
        if (draft && raycaster.ray.intersectPlane(_gridPlane, _planeHit)) {
          const picked = pickGridCellFromPlaneHit(_planeHit.x, _planeHit.z, true);
          if (picked) {
            onPlacementCellPickRef.current(picked.gx, picked.gz);
          }
        }
        return;
      }

      // Modo juego normal: sin edición activa, jamás se mueven objetos por accidente
      // 0) Comprobar si el jugador tocó el destello dorado de "Horneo Perfecto" (QTE opcional)
      if (perfectBakeGroup.visible && simRef.current.perfectBakeOpportunity) {
        const qteHits = raycaster.intersectObject(perfectBakeGroup, true);
        if (qteHits.length > 0) {
          onClaimPerfectBakeRef.current?.();
          return;
        }
      }

      // 0b) Comprobar si el jugador tocó directamente al ladrón 3D para atraparlo
      if (world.thiefGroup.visible) {
        const thiefHits = raycaster.intersectObject(world.thiefGroup, true);
        if (thiefHits.length > 0) {
          onCatchThiefRef.current?.();
          return;
        }
      }

      // 1) Comprobar si el jugador tocó a un cliente esperando en caja para cobrarle manualmente
      const waitingPaying = simRef.current.customers.filter((c) => c.state === 'paying');
      if (waitingPaying.length > 0 && !simRef.current.staff.cashierActive) {
        const waitingRoots: Array<{ id: string; group: THREE.Object3D }> = [];
        for (const c of waitingPaying) {
          const rig = customerRigs.get(c.id);
          if (rig && rig.group.visible) {
            waitingRoots.push({ id: c.id, group: rig.group });
          }
        }
        if (waitingRoots.length > 0) {
          const custHits = raycaster.intersectObjects(
            waitingRoots.map((w) => w.group),
            true,
          );
          if (custHits.length > 0) {
            let obj: THREE.Object3D | null = custHits[0].object;
            let matchedId: string | undefined;
            while (obj) {
              const found = waitingRoots.find((w) => w.group === obj);
              if (found) {
                matchedId = found.id;
                break;
              }
              obj = obj.parent;
            }
            onServeCounterCustomerRef.current?.(matchedId);
            return;
          }
        }
      }

      // 1a) Comprobar si tocó un invitado sentado esperando servicio manual de mesa (sin Mesero)
      if (!simRef.current.staff.serverActive) {
        const seatedWaiting = simRef.current.customers.filter(
          (c) =>
            c.state === 'sitting' &&
            c.seatedTableId &&
            !c.hasWaitedInSeat &&
            Math.hypot(c.targetX - c.x, c.targetZ - c.z) <= 0.4,
        );
        if (seatedWaiting.length > 0) {
          const seatRoots: Array<{ id: string; group: THREE.Object3D }> = [];
          for (const c of seatedWaiting) {
            const rig = customerRigs.get(c.id);
            if (rig && rig.group.visible) seatRoots.push({ id: c.id, group: rig.group });
          }
          if (seatRoots.length > 0) {
            const seatHits = raycaster.intersectObjects(
              seatRoots.map((s) => s.group),
              true,
            );
            if (seatHits.length > 0) {
              let obj: THREE.Object3D | null = seatHits[0].object;
              let matchedId: string | undefined;
              while (obj) {
                const found = seatRoots.find((s) => s.group === obj);
                if (found) {
                  matchedId = found.id;
                  break;
                }
                obj = obj.parent;
              }
              onServeTableCustomerRef.current?.(matchedId);
              return;
            }
          }
        }
      }

      // 1a-pre) Comprobar si el jugador tocó un indicador visual discreto del local (ladrón, mesa por servir, vitrina baja u horno listo)
      const visibleCueSprites = interactiveCueSprites.filter((s) => s.visible);
      if (visibleCueSprites.length > 0) {
        const cueHits = raycaster.intersectObjects(visibleCueSprites, false);
        if (cueHits.length > 0) {
          const hitCue = cueHits[0].object;
          const action = hitCue.userData?.cueAction as string | undefined;
          if (action === 'catch_thief') {
            runWithTapGuard('3d_catch_thief', () => onCatchThiefRef.current?.(), 280);
            return;
          }
          if (action === 'serve_table' && typeof hitCue.userData?.serveCustomerId === 'string') {
            const sid = hitCue.userData.serveCustomerId as string;
            runWithTapGuard(`3d_serve_table_${sid}`, () => onServeTableCustomerRef.current?.(sid), 280);
            return;
          }
          if (action === 'low_display') {
            runWithTapGuard('3d_open_display', () => onSelectStationRef.current('display'), 280);
            return;
          }
          if (action === 'oven_pull') {
            const oi =
              typeof hitCue.userData?.ovenIndex === 'number'
                ? hitCue.userData.ovenIndex
                : undefined;
            runWithTapGuard(`3d_oven_pull_${oi ?? 'any'}`, () => onPullOvenBatchRef.current?.(oi), 260);
            return;
          }
          if (action === 'oven_ready') {
            runWithTapGuard('3d_open_oven', () => onSelectStationRef.current('oven'), 280);
            return;
          }
        }
      }

      // 1a0) Comprobar si el jugador tocó una pila física de billetes/monedas para recogerla al instante
      const visibleCashSlots = cashPilePool.filter((s) => s.group.visible && s.pileId);
      if (visibleCashSlots.length > 0) {
        const cashHits = raycaster.intersectObjects(
          visibleCashSlots.map((s) => s.group),
          true,
        );
        if (cashHits.length > 0) {
          const matchedPileId = findUserDataUp<string>(cashHits[0].object, 'cashPileId');
          if (matchedPileId) {
            runWithTapGuard(`3d_cash_${matchedPileId}`, () => onCollectCashPileRef.current?.(matchedPileId), 260);
            return;
          }
        }
      }

      // 1a1) Comprobar si el jugador tocó una parcela desbloqueable del piso (café, 2º horno, pasteles fríos, mesas VIP)
      const visibleFloorPlots = world.floorZoneClickTargets.filter((p) => p.visible);
      if (visibleFloorPlots.length > 0) {
        const plotHits = raycaster.intersectObjects(visibleFloorPlots, true);
        if (plotHits.length > 0) {
          const zId = findUserDataUp<BakeryFloorZoneId>(plotHits[0].object, 'floorZoneId');
          if (zId) {
            onUnlockFloorZoneRef.current?.(zId);
            return;
          }
        }
      }

      // 1aa) Comprobar si el jugador tocó una mesa sucia o mancha del piso para limpiar manualmente
      const visibleTableMess = tableMessPool
        .filter((slot) => slot.group.visible && slot.tableId !== null)
        .map((slot) => slot.group);
      if (visibleTableMess.length > 0) {
        const tableMessHits = raycaster.intersectObjects(visibleTableMess, true);
        if (tableMessHits.length > 0) {
          const tid = findUserDataUp<MovableObjectId>(tableMessHits[0].object, 'dirtyTableId');
          onCleanBakeryRef.current?.(tid ?? undefined);
          return;
        }
      }
      const visibleGrime = world.floorGrimeSpots.filter((s) => s.visible);
      if (visibleGrime.length > 0) {
        const grimeHits = raycaster.intersectObjects(visibleGrime, true);
        if (grimeHits.length > 0) {
          onCleanBakeryRef.current?.();
          return;
        }
      }

      // 1ab) Comprobar si tocó al Promotor Exterior con Botarga para personalizar/gestionar
      if (world.promoterGroup.visible) {
        const promoHits = raycaster.intersectObject(world.promoterGroup, true);
        if (promoHits.length > 0) {
          onSelectPromoterRef.current?.();
          return;
        }
      }

      // 1b) Comprobar si el jugador tocó al Panadero de Hornos o al Cajero 3D (cuando están contratados)
      if (world.bakerGroup.visible) {
        const bakerHits = raycaster.intersectObject(world.bakerGroup, true);
        if (bakerHits.length > 0) {
          const rect = renderer.domElement.getBoundingClientRect();
          _projVec
            .set(world.bakerGroup.position.x, 1.45, world.bakerGroup.position.z)
            .project(camera);
          const screenX = rect.left + (_projVec.x * 0.5 + 0.5) * rect.width;
          const screenY = rect.top + (-_projVec.y * 0.5 + 0.5) * rect.height;
          onSelectEmployeeRef.current?.('master_baker', { x: screenX, y: screenY });
          return;
        }
      }

      if (world.panBotGroup.visible) {
        const cashierHits = raycaster.intersectObject(world.panBotGroup, true);
        if (cashierHits.length > 0) {
          const rect = renderer.domElement.getBoundingClientRect();
          _projVec
            .set(world.panBotGroup.position.x, 1.35, world.panBotGroup.position.z)
            .project(camera);
          const screenX = rect.left + (_projVec.x * 0.5 + 0.5) * rect.width;
          const screenY = rect.top + (-_projVec.y * 0.5 + 0.5) * rect.height;
          onSelectEmployeeRef.current?.('master_cashier', { x: screenX, y: screenY });
          return;
        }
      }

      if (world.baristaGroup.visible) {
        const baristaHits = raycaster.intersectObject(world.baristaGroup, true);
        if (baristaHits.length > 0) {
          const rect = renderer.domElement.getBoundingClientRect();
          _projVec
            .set(world.baristaGroup.position.x, 1.35, world.baristaGroup.position.z)
            .project(camera);
          const screenX = rect.left + (_projVec.x * 0.5 + 0.5) * rect.width;
          const screenY = rect.top + (-_projVec.y * 0.5 + 0.5) * rect.height;
          onSelectEmployeeRef.current?.('master_barista', { x: screenX, y: screenY });
          return;
        }
      }

      // 2) Comprobar si el jugador tocó CUALQUIER objeto 3D colocado (mesa, silla, horno, vitrina, adorno, máquina)
      const visibleMovables = getVisibleMovableRoots();
      if (visibleMovables.length > 0) {
        const movableHits = raycaster.intersectObjects(visibleMovables, true);
        if (movableHits.length > 0) {
          const hitObj = movableHits[0].object;
          const movableId =
            findUserDataUp<MovableObjectId>(hitObj, 'movableId') ??
            findUserDataUp<MovableObjectId>(hitObj, 'shopItemId');
          if (movableId && simRef.current.isMovableObjectActive(movableId)) {
            // Si toca un horno mientras brilla el QTE de Horneo Perfecto, reclama el bono al instante
            const baseMovId = getBaseMovableId(movableId);
            if (
              baseMovId === 'machArtisanOven' ||
              baseMovId === 'station_oven_0' ||
              baseMovId === 'station_oven_1'
            ) {
              if (simRef.current.perfectBakeOpportunity) {
                onClaimPerfectBakeRef.current?.();
                return;
              }
              if (simRef.current.activeBatches.some((b) => b.elapsed >= b.duration)) {
                onPullOvenBatchRef.current?.();
                return;
              }
            }
            // Si toca la caja registradora habiendo clientes esperando cobro manual, cobra al instante
            if (
              movableId === 'station_register' &&
              waitingPaying.length > 0 &&
              !simRef.current.staff.cashierActive
            ) {
              onServeCounterCustomerRef.current?.();
              return;
            }
            const rect = renderer.domElement.getBoundingClientRect();
            const tf = simRef.current.getMovablePlacement(movableId);
            const center = getObjectWorldCenter(movableId, tf);
            _projVec.set(center.x, 1.35, center.z).project(camera);
            const screenX = rect.left + (_projVec.x * 0.5 + 0.5) * rect.width;
            const screenY = rect.top + (-_projVec.y * 0.5 + 0.5) * rect.height;
            onSelectPlacedItemRef.current(movableId, { x: screenX, y: screenY });
            return;
          }
        }
      }

      // 3) Comprobar estaciones (horno, vitrina, caja, harina, mesas) y Pizarra de Especial del Día
      const hits = raycaster.intersectObjects(world.clickTargets, true);
      if (hits.length > 0) {
        const boardTag = findUserDataUp<string>(hits[0].object, 'stationBoard');
        if (boardTag === 'daily_special') {
          runWithTapGuard(
            '3d_open_daily_special',
            () => onOpenDailySpecialBoardRef.current?.(),
            320,
          );
          return;
        }
        const station = findUserDataUp<StationId>(hits[0].object, 'station');
        if (station) {
          if (
            station === 'oven' &&
            simRef.current.activeBatches.some((b) => b.elapsed >= b.duration)
          ) {
            runWithTapGuard('3d_oven_pull_station', () => onPullOvenBatchRef.current?.(), 260);
            return;
          }
          if (
            station === 'register' &&
            waitingPaying.length > 0 &&
            !simRef.current.staff.cashierActive
          ) {
            runWithTapGuard('3d_serve_counter_station', () => onServeCounterCustomerRef.current?.(), 260);
            return;
          }
          runWithTapGuard(`3d_station_${station}`, () => onSelectStationRef.current(station), 280);
        }
      }
    };

    const cancelActiveDrag = () => {
      activePointers.clear();
      multiTouchGestureActive = false;
      cameraMovedDuringPointer = false;
      if (activeDrag) {
        const pid = activeDrag.pointerId;
        activeDrag = null;
        releaseDragCapture(pid);
        controls.enabled = !firstPersonModeRef.current && !hasModalOpenRef.current;
      }
      if (fpLookDrag) {
        const pid = fpLookDrag.pointerId;
        fpLookDrag = null;
        releaseDragCapture(pid);
      }
      resetFpKeys();
      hoveredCell.active = false;
    };

    const onPointerCancel = (e?: PointerEvent) => {
      if (e) {
        activePointers.delete(e.pointerId);
        if (activePointers.size === 0) {
          multiTouchGestureActive = false;
          cameraMovedDuringPointer = false;
        }
      }
      if (e && fpLookDrag && e.pointerId === fpLookDrag.pointerId) {
        const pid = fpLookDrag.pointerId;
        fpLookDrag = null;
        releaseDragCapture(pid);
      }
      if (e && activeDrag && e.pointerId !== activeDrag.pointerId) return;
      cancelActiveDrag();
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointercancel', onPointerCancel);
    renderer.domElement.addEventListener('lostpointercapture', onPointerCancel);
    renderer.domElement.addEventListener('touchstart', onTouchShield, { passive: false });
    renderer.domElement.addEventListener('touchmove', onTouchShield, { passive: false });
    renderer.domElement.addEventListener('wheel', onCanvasWheel, { passive: true });

    // Resize & orientation listener (gestionado por platformBridge con reajuste tras girar pantalla móvil)
    const handleResize = () => {
      if (!container || disposed) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      const asp = w / h;
      camera.left = (-frustumSize * asp) / 2;
      camera.right = (frustumSize * asp) / 2;
      camera.top = frustumSize / 2;
      camera.bottom = -frustumSize / 2;
      camera.updateProjectionMatrix();
      fpCamera.aspect = asp;
      fpCamera.updateProjectionMatrix();
      applyGraphicsSettings(graphicsSettingsRef.current);
    };

    // 8. Loop principal 30/60 FPS + afterDraw para SwiftShader + pausa automática en segundo plano
    let frameId = 0;
    let disposed = false;
    let isPageHidden = typeof document !== 'undefined' ? document.hidden : false;
    let lastTime = performance.now();
    let lastRenderMs = 0;
    let hudSyncAccum = 0;
    let steamAccum0 = 0;
    let prevPhase: GamePhase = phaseRef.current;
    let wasModalOpen = hasModalOpenRef.current;
    let prevSimSpeed: number = simRef.current.speed;
    let curExtraHalfW = -1;
    let curExtraBackZ = -1;
    let lastRenderedSignKey = '';
    let lastRenderedSpecialBoardKey = '';
    let lastAppliedWallColor = '';
    let lastAppliedFloorStyle = '';
    let lastAppliedAwningKey = '';
    let lastAppliedChefOutfit = '';
    let lastAppliedFacadeSignKey = '';
    let lastAppliedPlanterStyle = '';
    let lastGridSignature = '';
    let worldCuesWereVisible = false;
    const floorTexCache = new Map<FloorStyleId, THREE.CanvasTexture>();
    let lastPatioL: boolean | null = null;
    let lastPatioR: boolean | null = null;
    let lastParking: boolean | null = null;
    const lastRenderedObjectLevels: Record<string, number> = {};
    const objectUpgradeBounceTimers: Record<string, number> = {};
    let lastLevelCityCode = '';
    let lastSimInstance: BakerySimulation | null = null;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function spawnFloatingBadge(
      text: string,
      bg: string,
      fg: string,
      x: number,
      y: number,
      z: number,
      essential = true,
    ) {
      if (!graphicsSettingsRef.current.particlesEnabled && !essential) return;
      const cap = Math.min(
        FLOATING_POOL_SIZE,
        graphicsSettingsRef.current.particlesEnabled
          ? maxFloatingSprites
          : Math.min(4, maxFloatingSprites),
      );
      let slot: FloatingSprite | null = null;
      let activeCount = 0;
      let oldestSlot = floatingSpritePool[0];
      for (let i = 0; i < FLOATING_POOL_SIZE; i++) {
        const cur = floatingSpritePool[i];
        if (cur.active) {
          activeCount++;
          if (!oldestSlot.active || cur.age > oldestSlot.age) {
            oldestSlot = cur;
          }
        } else if (!slot) {
          slot = cur;
        }
      }
      if (!slot || activeCount >= cap) {
        slot = oldestSlot;
      }
      const tex = getOrCreateFloatingBadgeTexture(text, bg, fg);
      if (slot.mat.map !== tex) {
        slot.mat.map = tex;
        slot.mat.needsUpdate = true;
      }
      slot.mat.opacity = 1;
      const lm = getFloatingLabelScaleMultiplier(floatingLabelScaleRef.current);
      slot.sprite.position.set(x, y, z);
      slot.sprite.scale.set(1.35 * lm, 0.52 * lm, 1);
      slot.sprite.visible = !hasModalOpenRef.current && phaseRef.current === 'playing';
      slot.active = true;
      slot.age = 0;
      slot.maxAge = 1.5;
      slot.vy = 0.9;
    }
    let lastAppliedWorldLabelScale: FloatingLabelScale | null = null;

    const unsubscribeViewportLifecycle = platformBridge.subscribeAppLifecycle({
      onSuspend: () => {
        if (disposed) return;
        cancelActiveDrag();
        fpUiInputRef.current.forward = 0;
        fpUiInputRef.current.right = 0;
        fpUiInputRef.current.turn = 0;
        fpWalkTarget = null;
        fpVelX = 0;
        fpVelZ = 0;
      },
      onVisibilityHidden: (hidden) => {
        if (disposed) return;
        isPageHidden = hidden;
        if (isPageHidden) {
          cancelActiveDrag();
          fpUiInputRef.current.forward = 0;
          fpUiInputRef.current.right = 0;
          fpUiInputRef.current.turn = 0;
          fpWalkTarget = null;
          fpVelX = 0;
          fpVelZ = 0;
          cancelAnimationFrame(frameId);
          clearTimeout(frameId);
          frameId = 0;
        } else {
          lastTime = performance.now();
          lastRenderMs = 0;
          hudSyncAccum = 0;
          handleResize();
          controls.enabled = !wasFirstPersonActive && !activeDrag && !hasModalOpenRef.current;
          if (frameId === 0) {
            frameId = requestAnimationFrame(tick);
          }
        }
      },
      onViewportChange: () => {
        handleResize();
      },
    });

    function tick() {
      if (disposed || isPageHidden) {
        frameId = 0;
        return;
      }
      const now = performance.now();
      const fpsLimit = graphicsSettingsRef.current.fpsLimit;
      if (!isSoftwareGl && fpsLimit <= 30 && lastRenderMs > 0 && now - lastRenderMs < 31.5) {
        frameId = requestAnimationFrame(tick);
        return;
      }
      lastRenderMs = now;
      const rawDt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const sim = simRef.current;
      const curPhase = phaseRef.current;

      if (
        (prevPhase === 'title' || prevPhase === 'naming' || prevPhase === 'intro') &&
        curPhase === 'playing'
      ) {
        camTransitionRef.current.active = true;
        camTransitionRef.current.resetToDefault = true;
        camTransitionRef.current.desiredAzimuthDelta = 0;
        camTransitionRef.current.desiredZoom = 1.0;
      } else if (prevPhase !== 'title' && curPhase === 'title') {
        // Limpiar efectos transitorios y arrastres al volver a portada
        clearTransientEffects();
        cancelActiveDrag();
      }
      prevPhase = curPhase;

      const curModalOpen = hasModalOpenRef.current;
      if (curModalOpen && !wasModalOpen) {
        // Al abrir cualquier modal (tienda, edición, resumen del día, novedades), cancelar arrastres,
        // purgar inercia de OrbitControls, transiciones pendientes de cámara e inputs táctiles/FP
        cancelActiveDrag();
        const prevDamp = controls.enableDamping;
        controls.enableDamping = false;
        controls.enabled = false;
        controls.update();
        controls.enableDamping = prevDamp;
        camTransitionRef.current.active = false;
        camTransitionRef.current.resetToDefault = false;
        camTransitionRef.current.desiredAzimuthDelta = 0;
        camTransitionRef.current.desiredZoom = null;
        restoringFromPlacement = false;
        fpUiInputRef.current.forward = 0;
        fpUiInputRef.current.right = 0;
        fpUiInputRef.current.turn = 0;
        fpWalkTarget = null;
        fpVelX = 0;
        fpVelZ = 0;
        for (let i = 0; i < floatingSpritePool.length; i++) {
          floatingSpritePool[i].active = false;
          floatingSpritePool[i].sprite.visible = false;
          floatingSpritePool[i].mat.opacity = 0;
        }
        for (let i = 0; i < speedTrailPool.length; i++) {
          speedTrailPool[i].active = false;
          speedTrailPool[i].sprite.visible = false;
          speedTrailPool[i].mat.opacity = 0;
        }
        for (let i = 0; i < flyingBillPool.length; i++) {
          flyingBillPool[i].active = false;
          flyingBillPool[i].mesh.visible = false;
        }
        for (let i = 0; i < sparkPool.length; i++) {
          sparkPool[i].active = false;
          sparkPool[i].sprite.visible = false;
          sparkPool[i].mat.opacity = 0;
        }
      }
      wasModalOpen = curModalOpen;

      if (sim.speed !== prevSimSpeed) {
        trailEmitAccum = 0;
        if (sim.speed === 0) {
          for (let i = 0; i < speedTrailPool.length; i++) {
            speedTrailPool[i].active = false;
            speedTrailPool[i].sprite.visible = false;
            speedTrailPool[i].mat.opacity = 0;
          }
          for (let i = 0; i < flyingBillPool.length; i++) {
            flyingBillPool[i].active = false;
            flyingBillPool[i].mesh.visible = false;
          }
        }
      }
      prevSimSpeed = sim.speed;

      if (activeDrag && (curPhase !== 'playing' || (!editModeRef.current && placementDraftRef.current === null))) {
        cancelActiveDrag();
      }

      // Ocultar siempre el letrero 3D sobre el techo para evitar doble título con la placa tipográfica
      world.title3DGroup.visible = false;

      const reduceCamMotion = fpReduceMotion || reducedCameraMotionRef.current;
      controls.dampingFactor = reduceCamMotion ? 0.24 : 0.085;
      const desiredLabelScale = floatingLabelScaleRef.current;
      if (lastAppliedWorldLabelScale !== desiredLabelScale) {
        lastAppliedWorldLabelScale = desiredLabelScale;
        const lm = getFloatingLabelScaleMultiplier(desiredLabelScale);
        for (let i = 0; i < allWorldCues.length; i++) {
          allWorldCues[i].sprite.scale.set(1.16 * lm, 0.34 * lm, 1);
        }
      }

      // Avanzar simulación solo cuando estamos jugando
      if (curPhase === 'playing') {
        sim.update(rawDt);
      } else if (curPhase === 'title' || curPhase === 'naming' || curPhase === 'intro') {
        if (titleOrbitPauseTimer > 0) {
          titleOrbitPauseTimer = Math.max(0, titleOrbitPauseTimer - rawDt);
        } else {
          // Órbita suave y encuadre equilibrado para mostrar panadería, vecinos y calle viva
          controls.target.x = THREE.MathUtils.damp(controls.target.x, TITLE_TARGET.x, 4.5, rawDt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, TITLE_TARGET.y, 4.5, rawDt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, TITLE_TARGET.z, 4.5, rawDt);
          camera.zoom = THREE.MathUtils.damp(
            camera.zoom,
            curPhase === 'title' || curPhase === 'naming' ? 0.92 : 0.86,
            4.5,
            rawDt,
          );
          camera.updateProjectionMatrix();

          if (!reduceCamMotion) {
            _offsetVec.copy(camera.position).sub(controls.target);
            const orbitSpeed = curPhase === 'intro' ? 0.08 : 0.11;
            const angle = rawDt * orbitSpeed;
            const cosA = Math.cos(angle);
            const sinA = Math.sin(angle);
            const nx = _offsetVec.x * cosA - _offsetVec.z * sinA;
            const nz = _offsetVec.x * sinA + _offsetVec.z * cosA;
            _offsetVec.x = nx;
            _offsetVec.z = nz;
            camera.position.copy(controls.target).add(_offsetVec);
          }
        }
      }

      // Peatones ambientales: aceras completas en portada y transeúntes lejanos (z >= 15) al jugar
      const showTitleWalkers = curPhase === 'title' || curPhase === 'naming';
      const showFarStreetWalkers = curPhase === 'playing';
      const maxFarStreetWalkers = maxTitlePedestrians <= 2 ? 1 : maxTitlePedestrians <= 4 ? 2 : 3;
      const activeCityMarket = getCityMarketProfile(sim.currentCountryCode);
      const farWalkerPace =
        sim.speed === 0 ? 0 : Math.min(1.5, Math.max(0.5, sim.speed)) * activeCityMarket.streetPace;
      const nowSec = now * 0.001;
      for (let i = 0; i < titlePedestrians.length; i++) {
        const tp = titlePedestrians[i];
        const isFarSidewalk = i >= 4;
        const visibleForPhase = showTitleWalkers
          ? i < maxTitlePedestrians
          : showFarStreetWalkers && isFarSidewalk && i < 4 + maxFarStreetWalkers;
        tp.rig.group.visible = visibleForPhase;
        if (!visibleForPhase) continue;

        const walkerDt = showTitleWalkers ? rawDt : rawDt * farWalkerPace;
        const isPaused = tp.pauseTimer > 0 || (!showTitleWalkers && farWalkerPace === 0);
        if (isPaused && tp.pauseTimer <= 0 && tp.rig.walkAmp < 0.005) {
          continue;
        }
        tp.rig.walkAmp = THREE.MathUtils.damp(tp.rig.walkAmp, isPaused ? 0 : 1, 9, rawDt);

        if (tp.pauseTimer > 0) {
          tp.pauseTimer -= walkerDt;
          tp.rig.group.rotation.y = dampAngle(tp.rig.group.rotation.y, Math.PI, 6.5, rawDt);
          // Mirar con curiosidad la vitrina iluminada mientras respira suavemente
          tp.rig.headGroup.rotation.y = THREE.MathUtils.damp(
            tp.rig.headGroup.rotation.y,
            Math.sin(nowSec * 1.9 + tp.rig.animSeed) * 0.28,
            6,
            rawDt,
          );
          tp.rig.headGroup.rotation.x = THREE.MathUtils.damp(
            tp.rig.headGroup.rotation.x,
            0.08,
            6,
            rawDt,
          );
        } else if (walkerDt > 0) {
          tp.x += tp.dir * tp.speed * walkerDt;
          tp.walkPhase += walkerDt * (tp.speed * 5.8);
          const travelRot = tp.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
          tp.rig.group.rotation.y = dampAngle(tp.rig.group.rotation.y, travelRot, 8, rawDt);
          tp.rig.headGroup.rotation.y = THREE.MathUtils.damp(
            tp.rig.headGroup.rotation.y,
            Math.sin(nowSec * 1.1 + tp.rig.animSeed) * 0.1,
            5,
            rawDt,
          );
          tp.rig.headGroup.rotation.x = THREE.MathUtils.damp(
            tp.rig.headGroup.rotation.x,
            0,
            6,
            rawDt,
          );

          if (
            showTitleWalkers &&
            tp.canWindowShop &&
            !tp.hasPausedThisPass &&
            Math.abs(tp.x - tp.windowX) < 0.22
          ) {
            tp.hasPausedThisPass = true;
            tp.pauseTimer = 1.9;
          }

          if (tp.dir > 0 && tp.x > 16.5) {
            tp.x = -16.5;
            tp.hasPausedThisPass = false;
          } else if (tp.dir < 0 && tp.x < -16.5) {
            tp.x = 16.5;
            tp.hasPausedThisPass = false;
          }
        }

        const stride = Math.sin(tp.walkPhase) * tp.rig.walkAmp;
        const bounce = Math.abs(Math.sin(tp.walkPhase)) * 0.038 * tp.rig.walkAmp;
        const breath = Math.sin(nowSec * 2.4 + tp.rig.animSeed) * 0.008;
        tp.rig.leftLeg.rotation.x = stride * 0.48;
        tp.rig.rightLeg.rotation.x = -stride * 0.48;
        tp.rig.leftArm.rotation.x = -stride * 0.36;
        tp.rig.rightArm.rotation.x = tp.rig.bakeryBag.visible
          ? -0.22 + stride * 0.14
          : stride * 0.36;
        tp.rig.bodyPivot.position.y = 0.44 + bounce + breath;
        tp.rig.bodyPivot.rotation.z = stride * 0.035;

        tp.rig.group.position.set(tp.x, 0.1, tp.z);
        if (tp.rig.vipStar) {
          tp.rig.vipStar.rotation.y += rawDt * 2.0;
        }
        if (tp.rig.vipBadge) {
          tp.rig.vipBadge.visible = false;
        }
      }

      // Transición de cámara cenital para Modo Edición / Colocación en cuadrícula
      const activeDraft = curPhase === 'playing' ? placementDraftRef.current : null;
      const isPlacementActive =
        curPhase === 'playing' && (editModeRef.current || activeDraft !== null);
      const expMetrics = getBakeryExpansionMetrics(sim.expansionLevel);
      const targetMinZoom = Math.max(0.28, 0.42 - sim.expansionLevel * 0.012);
      if (controls.minZoom !== targetMinZoom) {
        controls.minZoom = targetMinZoom;
      }

      const syncExpansionLightingAndShadows = (hw: number, bz: number) => {
        const shadowSpan = 11.5 + Math.max(hw, bz * 0.85);
        keyLight.shadow.camera.left = -shadowSpan;
        keyLight.shadow.camera.right = shadowSpan;
        keyLight.shadow.camera.top = shadowSpan;
        keyLight.shadow.camera.bottom = -shadowSpan;
        keyLight.shadow.camera.updateProjectionMatrix();
        interiorWarmLight.position.set(0, 3.25, -0.25 - bz * 0.45);
      };

      // 0) Tema visual, identidad urbana y sincronización inmediata al cambiar de ciudad (ANTES de cámara y FP para cero parpadeos)
      const cityTheme = getWorldCityByCode(sim.currentCountryCode).theme3D;
      const cityEnv = getCityEnvironmentProfile(sim.currentCountryCode);
      const isInitialCountry = lastImmediateCountry === '';
      const didSimSwap = lastSimInstance !== null && lastSimInstance !== sim;
      lastSimInstance = sim;
      const didCitySwitch =
        didSimSwap ||
        (!isInitialCountry &&
          (lastImmediateCountry !== sim.currentCountryCode ||
            lastCityTransitionNonce !== sim.cityTransitionNonce));
      const snapCityNow = isInitialCountry || didCitySwitch;
      const blend = snapCityNow ? 1 : 1 - Math.exp(-3.2 * rawDt);

      if (snapCityNow) {
        lastImmediateCountry = sim.currentCountryCode;
        lastCityTransitionNonce = sim.cityTransitionNonce;
        world.setCityEnvironmentStyle(cityEnv.vegetationStyle, cityEnv.landmarkStyle);
        world.setCityTrafficStyle(activeCityMarket.vehicleColors, activeCityMarket.streetPace);
        for (let pIdx = 4; pIdx < titlePedestrians.length; pIdx++) {
          const coatMat = titlePedestrians[pIdx].rig.torso.material;
          if (coatMat instanceof THREE.MeshStandardMaterial) {
            coatMat.color.setHex(
              activeCityMarket.pedestrianCoats[(pIdx - 4) % activeCityMarket.pedestrianCoats.length],
            );
          }
        }

        if (didCitySwitch) {
          // Limpiar escena anterior (partículas, efectos, drags, NPCs fantasmas, pilas, ladrón y texturas cacheadas)
          clearTransientEffects();
          disposeFloatingBadgeTexCache(0);
          cachedGridValidity.clear();
          cachedGridValidityKey = '';
          fpObstaclesCacheKey = '';
          cancelActiveDrag();
          hoveredCell.active = false;
          selectionRing.visible = false;
          perfectBakeGroup.visible = false;
          world.thiefGroup.visible = false;
          for (const k of Object.keys(lastRenderedObjectLevels)) {
            delete lastRenderedObjectLevels[k];
          }
          lastLevelCityCode = sim.currentCountryCode;
          lastDayNumberSeen = sim.dayNumber;

          const liveCustomerIds = new Set(sim.customers.map((c) => c.id));
          customerRigs.forEach((rig, id) => {
            if (!liveCustomerIds.has(id)) {
              disposeCustomerRig(rig);
              scene.remove(rig.group);
              customerRigs.delete(id);
            }
          });
          for (let i = 0; i < deliveryPool.length; i++) {
            deliveryPool[i].group.visible = false;
          }
          for (let i = 0; i < cashPilePool.length; i++) {
            cashPilePool[i].group.visible = false;
            cashPilePool[i].pileId = null;
            cashPilePool[i].lastBillCount = 0;
          }

          // Re-sembrar clima ambiental en el mapa destino sin residuos del anterior
          const posAttrReset = weatherGeo.getAttribute('position') as THREE.BufferAttribute;
          const arrReset = posAttrReset.array as Float32Array;
          for (let i = 0; i < WEATHER_COUNT; i++) {
            arrReset[i * 3] = (Math.random() - 0.5) * 26;
            arrReset[i * 3 + 1] = 1.2 + Math.random() * 10;
            arrReset[i * 3 + 2] = -8 + Math.random() * 24;
          }
          posAttrReset.needsUpdate = true;

          // Sincronizar de inmediato expansión, patios, estacionamiento y estilos del mapa destino
          curExtraHalfW = expMetrics.extraHalfW;
          curExtraBackZ = expMetrics.extraBackZ;
          world.updateExpansion(curExtraHalfW, curExtraBackZ);
          syncExpansionLightingAndShadows(curExtraHalfW, curExtraBackZ);
          lastPatioL = sim.patioLeftUnlocked;
          lastPatioR = sim.patioRightUnlocked;
          lastParking = sim.parkingUnlocked;
          world.setOutdoorZones(
            sim.patioLeftUnlocked,
            sim.patioRightUnlocked,
            sim.parkingUnlocked,
          );
          lastAppliedSkinId = '';
          lastAppliedUniformKey = '';
          lastAppliedWallColor = '';
          lastAppliedFloorStyle = '';
          lastAppliedAwningKey = '';
          lastRenderedSignKey = '';

          // Reencuadrar de inmediato la cámara de entrada limpia hacia la sucursal destino (sin parpadeo ni inercia)
          camTransitionRef.current.active = false;
          camTransitionRef.current.resetToDefault = false;
          restoringFromPlacement = false;
          placementCamTransitionActive = false;
          if (curPhase !== 'title' && curPhase !== 'naming' && curPhase !== 'intro') {
            const expPull = Math.min(2.4, Math.max(expMetrics.extraHalfW, expMetrics.extraBackZ) * 0.42);
            const targetCenterZ = DEFAULT_TARGET.z - expMetrics.extraBackZ * 0.35;
            const prevDamping = controls.enableDamping;
            controls.enableDamping = false;
            controls.target.set(DEFAULT_TARGET.x, DEFAULT_TARGET.y, targetCenterZ);
            camera.position.set(
              DEFAULT_ISO_POS.x + cityEnv.isoCamOffsetX + expPull * 0.75,
              DEFAULT_ISO_POS.y + expPull * 0.65,
              DEFAULT_ISO_POS.z + cityEnv.isoCamOffsetZ + expPull * 0.75,
            );
            camera.zoom = Math.max(0.76, 1.0 - sim.expansionLevel * 0.032);
            camera.updateProjectionMatrix();
            controls.update();
            controls.enableDamping = prevDamping;
            savedIsoPos.copy(camera.position);
            savedIsoTarget.copy(controls.target);
            savedIsoZoom = camera.zoom;
            savedFpIsoPos.copy(camera.position);
            savedFpIsoTarget.copy(controls.target);
            savedFpIsoZoom = camera.zoom;
          }
          const fpEntry = findSafeInteriorFpSpawn();
          fpPos.set(fpEntry.x, fpEyeHeight, fpEntry.z);
          fpYaw = fpEntry.defaultYaw;
          fpTargetYaw = fpEntry.defaultYaw;
          fpPitch = -0.05;
          fpTargetPitch = -0.05;
          fpCamera.position.copy(fpPos);
          fpCamera.rotation.set(fpPitch, fpYaw, 0, 'YXZ');
        }
      }

      if (lastDayNumberSeen !== sim.dayNumber) {
        const hadPrevDay = lastDayNumberSeen > 0;
        lastDayNumberSeen = sim.dayNumber;
        if (hadPrevDay && !didCitySwitch) {
          disposeFloatingBadgeTexCache(12);
          for (const k of Object.keys(objectUpgradeBounceTimers)) {
            if ((objectUpgradeBounceTimers[k] ?? 0) <= 0) {
              delete objectUpgradeBounceTimers[k];
            }
          }
        }
      }

      // Expansión progresiva suave del local 3D al comprar etapas de ampliación
      if (curExtraHalfW < 0) {
        curExtraHalfW = expMetrics.extraHalfW;
        curExtraBackZ = expMetrics.extraBackZ;
        world.updateExpansion(curExtraHalfW, curExtraBackZ);
        syncExpansionLightingAndShadows(curExtraHalfW, curExtraBackZ);
      } else {
        const nextW = THREE.MathUtils.damp(curExtraHalfW, expMetrics.extraHalfW, 4.5, rawDt);
        const nextD = THREE.MathUtils.damp(curExtraBackZ, expMetrics.extraBackZ, 4.5, rawDt);
        if (Math.abs(nextW - curExtraHalfW) > 0.0005 || Math.abs(nextD - curExtraBackZ) > 0.0005) {
          curExtraHalfW = nextW;
          curExtraBackZ = nextD;
          world.updateExpansion(curExtraHalfW, curExtraBackZ);
          syncExpansionLightingAndShadows(curExtraHalfW, curExtraBackZ);
        }
      }

      if (isPlacementActive && !wasPlacementActive) {
        savedIsoPos.copy(camera.position);
        savedIsoTarget.copy(controls.target);
        savedIsoZoom = camera.zoom;
        camTransitionRef.current.active = false;
        restoringFromPlacement = false;
        lastPlacementView = placementViewRef.current;
        placementCamTransitionActive = true;
      } else if (isPlacementActive && placementViewRef.current !== lastPlacementView) {
        lastPlacementView = placementViewRef.current;
        placementCamTransitionActive = true;
      } else if (!isPlacementActive && wasPlacementActive) {
        restoringFromPlacement = true;
        placementCamTransitionActive = false;
        controls.enableRotate = true;
        controls.minPolarAngle = 0.35;
        hoveredCell.active = false;
      }
      wasPlacementActive = isPlacementActive;

      if (isPlacementActive) {
        const curView = placementViewRef.current;
        controls.enableRotate = curView !== 'top';
        controls.minPolarAngle = curView === 'top' ? 0.01 : 0.25;

        if (placementCamTransitionActive) {
          const targetZ = expMetrics.centerZ;
          const targetCenterX =
            (sim.patioRightUnlocked ? 2.6 : 0) - (sim.patioLeftUnlocked ? 2.6 : 0);
          const totalEditWidth =
            expMetrics.floorWidth +
            (sim.patioLeftUnlocked ? 5.6 : 0) +
            (sim.patioRightUnlocked ? 5.6 : 0);
          const desiredTopZoom = THREE.MathUtils.clamp(
            11.8 / Math.max(totalEditWidth * 0.58, expMetrics.floorDepth + 1.8),
            0.34,
            0.98,
          );
          const desiredAngledZoom = THREE.MathUtils.clamp(
            12.0 / Math.max(totalEditWidth * 0.66, expMetrics.floorDepth + 2.4),
            0.38,
            1.04,
          );

          let goalPosX = targetCenterX;
          let goalPosY = 22;
          let goalPosZ = targetZ + 0.14;
          let goalTargetY = 0.1;
          let goalZoom = desiredTopZoom;

          if (curView === 'iso') {
            goalPosX = targetCenterX + 12.2;
            goalPosY = 11.8;
            goalPosZ = targetZ + 12.2;
            goalTargetY = 0.55;
            goalZoom = desiredAngledZoom;
          } else if (curView === 'side') {
            goalPosX = targetCenterX - 13.6;
            goalPosY = 8.6;
            goalPosZ = targetZ + 9.2;
            goalTargetY = 0.55;
            goalZoom = desiredAngledZoom;
          }

          camera.position.x = THREE.MathUtils.damp(camera.position.x, goalPosX, 7.5, rawDt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, goalPosY, 7.5, rawDt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, goalPosZ, 7.5, rawDt);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, targetCenterX, 7.5, rawDt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, goalTargetY, 7.5, rawDt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, targetZ, 7.5, rawDt);
          camera.zoom = THREE.MathUtils.damp(camera.zoom, goalZoom, 7.5, rawDt);
          camera.updateProjectionMatrix();

          if (
            Math.hypot(
              camera.position.x - goalPosX,
              camera.position.y - goalPosY,
              camera.position.z - goalPosZ,
            ) < 0.08 &&
            Math.abs(camera.zoom - goalZoom) < 0.01
          ) {
            camera.position.set(goalPosX, goalPosY, goalPosZ);
            controls.target.set(targetCenterX, goalTargetY, targetZ);
            camera.zoom = goalZoom;
            camera.updateProjectionMatrix();
            placementCamTransitionActive = false;
          }
        }
      } else if (restoringFromPlacement && curPhase === 'playing') {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, savedIsoPos.x, 7.5, rawDt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, savedIsoPos.y, 7.5, rawDt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, savedIsoPos.z, 7.5, rawDt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, savedIsoTarget.x, 7.5, rawDt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, savedIsoTarget.y, 7.5, rawDt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, savedIsoTarget.z, 7.5, rawDt);
        camera.zoom = THREE.MathUtils.damp(camera.zoom, savedIsoZoom, 7.5, rawDt);
        camera.updateProjectionMatrix();
        if (
          camera.position.distanceTo(savedIsoPos) < 0.08 &&
          Math.abs(camera.zoom - savedIsoZoom) < 0.01
        ) {
          camera.position.copy(savedIsoPos);
          controls.target.copy(savedIsoTarget);
          camera.zoom = savedIsoZoom;
          camera.updateProjectionMatrix();
          restoringFromPlacement = false;
        }
      }

      // Modo Primera Persona dentro del local (solo activo jugando en velocidad 1x, sin modal ni modo edición)
      const isFpActive =
        curPhase === 'playing' &&
        firstPersonModeRef.current &&
        sim.speed === 1 &&
        !isPlacementActive &&
        !hasModalOpenRef.current;

      // Transiciones suaves de cámara desde controles HUD/teclado
      const ct = camTransitionRef.current;
      if (
        ct.active &&
        !isFpActive &&
        !isPlacementActive &&
        curPhase !== 'title' &&
        curPhase !== 'naming' &&
        curPhase !== 'intro'
      ) {
        if (ct.resetToDefault) {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, DEFAULT_ISO_POS.x, 8.5, rawDt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, DEFAULT_ISO_POS.y, 8.5, rawDt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, DEFAULT_ISO_POS.z, 8.5, rawDt);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, DEFAULT_TARGET.x, 8.5, rawDt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, DEFAULT_TARGET.y, 8.5, rawDt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, DEFAULT_TARGET.z, 8.5, rawDt);
          camera.zoom = THREE.MathUtils.damp(camera.zoom, 1.0, 8.5, rawDt);
          camera.updateProjectionMatrix();
          if (
            camera.position.distanceTo(DEFAULT_ISO_POS) < 0.05 &&
            Math.abs(camera.zoom - 1.0) < 0.01
          ) {
            camera.position.copy(DEFAULT_ISO_POS);
            controls.target.copy(DEFAULT_TARGET);
            camera.zoom = 1.0;
            camera.updateProjectionMatrix();
            ct.active = false;
            ct.resetToDefault = false;
          }
        } else {
          if (Math.abs(ct.desiredAzimuthDelta) > 0.002) {
            const step = THREE.MathUtils.damp(0, ct.desiredAzimuthDelta, 9.5, rawDt);
            ct.desiredAzimuthDelta -= step;
            _offsetVec.copy(camera.position).sub(controls.target);
            const c = Math.cos(step);
            const s = Math.sin(step);
            const nx = _offsetVec.x * c - _offsetVec.z * s;
            const nz = _offsetVec.x * s + _offsetVec.z * c;
            _offsetVec.x = nx;
            _offsetVec.z = nz;
            camera.position.copy(controls.target).add(_offsetVec);
          }
          if (ct.desiredZoom !== null) {
            camera.zoom = THREE.MathUtils.damp(camera.zoom, ct.desiredZoom, 9.5, rawDt);
            camera.updateProjectionMatrix();
            if (Math.abs(camera.zoom - ct.desiredZoom) < 0.005) {
              camera.zoom = ct.desiredZoom;
              camera.updateProjectionMatrix();
              ct.desiredZoom = null;
            }
          }
          if (Math.abs(ct.desiredAzimuthDelta) <= 0.002 && ct.desiredZoom === null) {
            ct.desiredAzimuthDelta = 0;
            ct.active = false;
          }
        }
      }

      // Sincronizar patios contiguos y estacionamiento con las compras del jugador
      if (
        lastPatioL !== sim.patioLeftUnlocked ||
        lastPatioR !== sim.patioRightUnlocked ||
        lastParking !== sim.parkingUnlocked
      ) {
        lastPatioL = sim.patioLeftUnlocked;
        lastPatioR = sim.patioRightUnlocked;
        lastParking = sim.parkingUnlocked;
        world.setOutdoorZones(
          sim.patioLeftUnlocked,
          sim.patioRightUnlocked,
          sim.parkingUnlocked,
        );
      }

      if (isFpActive && !wasFirstPersonActive) {
        cancelActiveDrag();
        savedFpIsoPos.copy(camera.position);
        savedFpIsoTarget.copy(controls.target);
        savedFpIsoZoom = camera.zoom;
        camTransitionRef.current.active = false;
        camTransitionRef.current.resetToDefault = false;
        restoringFromPlacement = false;
        placementCamTransitionActive = false;
        const entryPersp = firstPersonPerspectiveRef.current;
        const entryHeight = entryPersp === 'low' ? 1.14 : entryPersp === 'wide' ? 1.52 : 1.46;
        const entryFov = entryPersp === 'wide' ? 82 : entryPersp === 'low' ? 68 : 65;
        const spawn = findSafeInteriorFpSpawn();
        const fpEntryBounds = getInteriorFpBounds(sim.expansionLevel, sim.currentCountryCode);
        fpPos.set(
          THREE.MathUtils.clamp(spawn.x, fpEntryBounds.minX, fpEntryBounds.maxX),
          entryHeight,
          THREE.MathUtils.clamp(spawn.z, fpEntryBounds.minZ, fpEntryBounds.maxZ),
        );
        fpYaw = spawn.defaultYaw;
        fpTargetYaw = spawn.defaultYaw;
        fpPitch = -0.05;
        fpTargetPitch = -0.05;
        fpEyeHeight = entryHeight;
        fpWalkPhase = 0;
        fpVelX = 0;
        fpVelZ = 0;
        fpWalkTarget = null;
        fpCamera.fov = entryFov;
        fpCamera.position.copy(fpPos);
        fpCamera.rotation.set(fpPitch, fpYaw, 0, 'YXZ');
        fpCamera.updateProjectionMatrix();
        controls.enabled = false;
      } else if (!isFpActive && wasFirstPersonActive) {
        resetFpKeys();
        fpWalkTarget = null;
        fpVelX = 0;
        fpVelZ = 0;
        fpWalkPhase = 0;
        fpUiInputRef.current.forward = 0;
        fpUiInputRef.current.right = 0;
        fpUiInputRef.current.turn = 0;
        if (fpLookDrag) {
          releaseDragCapture(fpLookDrag.pointerId);
          fpLookDrag = null;
        }
        fpCamera.fov = 65;
        fpCamera.updateProjectionMatrix();
        // Restaurar instantáneamente la cámara isométrica previa sin deriva ni parpadeo (salvo cambio de ciudad o modo edición)
        if (!didCitySwitch && !isPlacementActive && curPhase !== 'title' && curPhase !== 'naming' && curPhase !== 'intro') {
          const prevDamping = controls.enableDamping;
          controls.enableDamping = false;
          camera.position.copy(savedFpIsoPos);
          controls.target.copy(savedFpIsoTarget);
          camera.zoom = savedFpIsoZoom;
          camera.updateProjectionMatrix();
          controls.update();
          controls.enableDamping = prevDamping;
        }
        controls.enabled = !activeDrag && !curModalOpen;
      }
      wasFirstPersonActive = isFpActive;
      controls.enabled = !isFpActive && !activeDrag && !curModalOpen;
      if (!isFpActive && (fpKeys.forward || fpKeys.backward || fpKeys.left || fpKeys.right || fpKeys.turnLeft || fpKeys.turnRight)) {
        resetFpKeys();
      }

      if (isFpActive) {
        controls.enabled = false;
        const fpBounds = getInteriorFpBounds(sim.expansionLevel, sim.currentCountryCode);

        if (fpRecenterRequestedRef.current) {
          fpRecenterRequestedRef.current = false;
          fpTargetYaw = fpBounds.defaultYaw;
          fpTargetPitch = -0.05;
        }

        // Perspectiva elegida (altura de ojos + campo de visión suave)
        const persp = firstPersonPerspectiveRef.current;
        const goalHeight = persp === 'low' ? 1.14 : persp === 'wide' ? 1.52 : 1.46;
        const goalFov = persp === 'wide' ? 82 : persp === 'low' ? 68 : 65;
        fpEyeHeight = THREE.MathUtils.damp(fpEyeHeight, goalHeight, 8.5, rawDt);
        if (Math.abs(fpCamera.fov - goalFov) > 0.05) {
          fpCamera.fov = THREE.MathUtils.damp(fpCamera.fov, goalFov, 8.5, rawDt);
          fpCamera.updateProjectionMatrix();
        }

        // Giro de mirada por teclado (Q/E) o botones táctiles con amortiguación sedosa
        const turnInput =
          (fpKeys.turnLeft ? 1 : 0) -
          (fpKeys.turnRight ? 1 : 0) +
          fpUiInputRef.current.turn;
        if (turnInput !== 0) {
          fpTargetYaw += turnInput * 1.9 * rawDt;
        }

        fpYaw = THREE.MathUtils.damp(fpYaw, fpTargetYaw, 14, rawDt);
        fpPitch = THREE.MathUtils.damp(fpPitch, fpTargetPitch, 14, rawDt);

        // Movimiento interior amortiguado (WASD / Flechas / Pad táctil / Toque en el piso) — sin colisión con NPCs
        const fwdInput =
          (fpKeys.forward ? 1 : 0) -
          (fpKeys.backward ? 1 : 0) +
          fpUiInputRef.current.forward;
        const rightInput =
          (fpKeys.right ? 1 : 0) -
          (fpKeys.left ? 1 : 0) +
          fpUiInputRef.current.right;

        let desiredVelX = 0;
        let desiredVelZ = 0;
        const walkSpeed = 2.7;

        if (Math.abs(fwdInput) > 0.01 || Math.abs(rightInput) > 0.01) {
          fpWalkTarget = null;
          const sinY = Math.sin(fpYaw);
          const cosY = Math.cos(fpYaw);
          // En Three.js con yaw=0 la cámara mira hacia -Z
          const forwardX = -sinY;
          const forwardZ = -cosY;
          const rightX = cosY;
          const rightZ = -sinY;
          let dirX = forwardX * fwdInput + rightX * rightInput;
          let dirZ = forwardZ * fwdInput + rightZ * rightInput;
          const len = Math.hypot(dirX, dirZ);
          if (len > 0.001) {
            dirX /= len;
            dirZ /= len;
            desiredVelX = dirX * walkSpeed;
            desiredVelZ = dirZ * walkSpeed;
          }
        } else if (fpWalkTarget) {
          fpWalkTarget.x = THREE.MathUtils.clamp(fpWalkTarget.x, fpBounds.minX, fpBounds.maxX);
          fpWalkTarget.z = THREE.MathUtils.clamp(fpWalkTarget.z, fpBounds.minZ, fpBounds.maxZ);
          const dx = fpWalkTarget.x - fpPos.x;
          const dz = fpWalkTarget.z - fpPos.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.14) {
            fpWalkTarget = null;
          } else {
            const slowFactor = Math.min(1, dist / 0.65);
            desiredVelX = (dx / dist) * walkSpeed * slowFactor;
            desiredVelZ = (dz / dist) * walkSpeed * slowFactor;
          }
        }

        fpVelX = THREE.MathUtils.damp(fpVelX, desiredVelX, 11, rawDt);
        fpVelZ = THREE.MathUtils.damp(fpVelZ, desiredVelZ, 11, rawDt);

        // Aplicar límites físicos del interior y colisiones dinámicas con estaciones/muebles (sin colisión con NPCs)
        const prevX = fpPos.x;
        const prevZ = fpPos.z;
        const resolved = resolveFpCollisions(
          fpPos.x + fpVelX * rawDt,
          fpPos.z + fpVelZ * rawDt,
          prevX,
          prevZ,
          fpBounds,
        );
        fpPos.x = resolved.x;
        fpPos.z = resolved.z;

        const actualStep = Math.hypot(fpPos.x - prevX, fpPos.z - prevZ);
        if (actualStep > 0.0015) {
          fpWalkPhase += actualStep * 5.6;
        }
        const speedRatio = Math.min(1, Math.hypot(fpVelX, fpVelZ) / walkSpeed);
        const headBob =
          !reduceCamMotion && speedRatio > 0.08 ? Math.sin(fpWalkPhase) * 0.018 * speedRatio : 0;
        fpPos.y = fpEyeHeight + headBob;

        fpCamera.position.copy(fpPos);
        fpCamera.rotation.set(fpPitch, fpYaw, 0, 'YXZ');
      } else {
        // Limitar paneo de OrbitControls con amortiguación suave dentro del vecindario expandido
        if (curPhase !== 'title' && curPhase !== 'naming' && !isPlacementActive) {
          const patioPanBonus = sim.patioLeftUnlocked || sim.patioRightUnlocked ? 4.4 : 0;
          const panX = 4.5 + Math.max(0, curExtraHalfW) + patioPanBonus;
          const panMinZ = -3.5 - Math.max(0, curExtraBackZ);
          const panMaxZ = sim.parkingUnlocked ? 7.6 : 5.2;
          const clampedX = THREE.MathUtils.clamp(controls.target.x, -panX, panX);
          const clampedZ = THREE.MathUtils.clamp(controls.target.z, panMinZ, panMaxZ);
          const clampedY = THREE.MathUtils.clamp(controls.target.y, 0.2, 1.9);
          if (controls.target.x !== clampedX) {
            controls.target.x = THREE.MathUtils.damp(controls.target.x, clampedX, 16, rawDt);
          }
          if (controls.target.z !== clampedZ) {
            controls.target.z = THREE.MathUtils.damp(controls.target.z, clampedZ, 16, rawDt);
          }
          if (controls.target.y !== clampedY) {
            controls.target.y = THREE.MathUtils.damp(controls.target.y, clampedY, 16, rawDt);
          }
        }
        controls.update();
      }
      const activeCamera: THREE.Camera = isFpActive ? fpCamera : camera;

      // Actualizar visibilidad y colores de la cuadrícula de edición/colocación SOLO cuando cambia algo (cero trabajo redundante al abrir tienda/paneles)
      if (isPlacementActive) {
        gridMesh.visible = true;
        const draftReason: PlacementValidationReason = activeDraft
          ? getCachedCellValidity(
              activeDraft.gx,
              activeDraft.gz,
              activeDraft.itemId,
              activeDraft.rotSteps,
            )
          : 'ok';
        const gridSig = `${sim.currentCountryCode}|${sim.placementVersion}|${sim.expansionLevel}|${sim.patioLeftUnlocked ? 1 : 0}|${sim.patioRightUnlocked ? 1 : 0}|${hoveredCell.active && !curModalOpen ? `${hoveredCell.gx},${hoveredCell.gz}` : 'n'}|${activeDraft ? `${activeDraft.itemId}:${activeDraft.gx},${activeDraft.gz}:${activeDraft.rotSteps}:${draftReason}` : 'none'}`;

        if (gridSig !== lastGridSignature) {
          lastGridSignature = gridSig;
          _draftFootprintKeys.clear();
          if (activeDraft) {
            const fpCells = getObjectFootprintCells(activeDraft.itemId, activeDraft);
            for (let f = 0; f < fpCells.length; f++) {
              _draftFootprintKeys.add(`${fpCells[f].gx},${fpCells[f].gz}`);
            }
          }

          const sidewalkBounds = getSidewalkGridBounds(sim.expansionLevel);
          const gridZones: Array<{ minGx: number; maxGx: number; minGz: number; maxGz: number; tileY: number }> = [
            { ...expMetrics, tileY: 0.085 },
            { ...sidewalkBounds, tileY: 0.115 },
          ];
          if (sim.patioLeftUnlocked) {
            gridZones.push({ ...getPatioGridBounds(sim.expansionLevel, 'left'), tileY: 0.085 });
          }
          if (sim.patioRightUnlocked) {
            gridZones.push({ ...getPatioGridBounds(sim.expansionLevel, 'right'), tileY: 0.085 });
          }

          let idx = 0;
          for (const zb of gridZones) {
            for (let gz = zb.minGz; gz <= zb.maxGz; gz++) {
              for (let gx = zb.minGx; gx <= zb.maxGx; gx++) {
                if (idx >= MAX_GRID_CELLS) break;
                _gridDummy.position.set(gx, zb.tileY, gz);
                _gridDummy.rotation.set(0, 0, 0);
                _gridDummy.scale.set(1, 1, 1);
                _gridDummy.updateMatrix();
                gridMesh.setMatrixAt(idx, _gridDummy.matrix);

                const cellKey = `${gx},${gz}`;
                const isHovered =
                  !curModalOpen &&
                  hoveredCell.active &&
                  hoveredCell.gx === gx &&
                  hoveredCell.gz === gz;

                if (activeDraft) {
                  const inFootprint = _draftFootprintKeys.has(cellKey);
                  const cellReason = getCachedCellValidity(
                    gx,
                    gz,
                    activeDraft.itemId,
                    activeDraft.rotSteps,
                  );
                  if (inFootprint) {
                    gridMesh.setColorAt(
                      idx,
                      draftReason === 'ok' ? _gridColorSelected : _gridColorBlocked,
                    );
                  } else if (cellReason !== 'ok') {
                    gridMesh.setColorAt(idx, _gridColorBlocked);
                  } else if (isHovered) {
                    gridMesh.setColorAt(idx, _gridColorHover);
                  } else {
                    gridMesh.setColorAt(idx, _gridColorFree);
                  }
                } else {
                  const occupied =
                    sim.isCellOccupied(gx, gz) ||
                    isDoorReservedCell(gx, gz) ||
                    isSidewalkBlockedCell(gx, gz);
                  if (occupied) {
                    gridMesh.setColorAt(idx, _gridColorBlocked);
                  } else if (isHovered) {
                    gridMesh.setColorAt(idx, _gridColorHover);
                  } else {
                    gridMesh.setColorAt(idx, _gridColorFree);
                  }
                }
                idx++;
              }
            }
          }
          gridMesh.count = idx;
          gridMesh.instanceMatrix.needsUpdate = true;
          if (gridMesh.instanceColor) {
            gridMesh.instanceColor.needsUpdate = true;
          }
        }

        if (activeDraft) {
          const fpCells = getObjectFootprintCells(activeDraft.itemId, activeDraft);
          let minX = Infinity;
          let maxX = -Infinity;
          let minZ = Infinity;
          let maxZ = -Infinity;
          for (let f = 0; f < fpCells.length; f++) {
            if (fpCells[f].gx < minX) minX = fpCells[f].gx;
            if (fpCells[f].gx > maxX) maxX = fpCells[f].gx;
            if (fpCells[f].gz < minZ) minZ = fpCells[f].gz;
            if (fpCells[f].gz > maxZ) maxZ = fpCells[f].gz;
          }
          const spanX = Math.max(1, maxX - minX + 1);
          const spanZ = Math.max(1, maxZ - minZ + 1);
          const worldCenter = getObjectWorldCenter(activeDraft.itemId, activeDraft);
          selectionRingMat.color.setHex(draftReason === 'ok' ? 0x34d399 : 0xef4444);
          selectionRing.visible = true;
          let ringY = 0.1;
          if (isTabletopMovable(activeDraft.itemId)) {
            const draftTableId = sim.findTableSurfaceAtCell(
              activeDraft.gx,
              activeDraft.gz,
              activeDraft.itemId,
            );
            ringY = draftTableId ? getTableSurfaceHeight(draftTableId) + 0.02 : 0.78;
          }
          selectionRing.position.set(worldCenter.x, ringY, worldCenter.z);
          const ringPulse =
            curModalOpen || reduceCamMotion ? 1 : 1 + Math.sin(nowSec * 5.5) * 0.04;
          selectionRing.scale.set(spanX * ringPulse, 1, spanZ * ringPulse);
        } else {
          selectionRing.visible = false;
        }
      } else {
        if (gridMesh.visible) {
          gridMesh.visible = false;
          lastGridSignature = '';
        }
        selectionRing.visible = false;
      }

      // Ciclo horario continuo (0.00 a 24.00h): transiciones atmosféricas ricas y nítidas
      const hour = sim.getInGameHour ? sim.getInGameHour() : 12;

      let nightMix = 0;
      let sunsetMix = 0;
      let dawnMix = 0;

      if (hour >= 20 || hour < 5.33) {
        // Noche profunda y madrugada (20:00 - 05:20)
        nightMix = 1.0;
      } else if (hour >= 5.33 && hour < 7.0) {
        // Amanecer / Dawn (05:20 - 07:00): transición suave de noche a día
        const t = (hour - 5.33) / (7.0 - 5.33);
        const smoothT = t * t * (3 - 2 * t);
        nightMix = 1.0 - smoothT;
        dawnMix = Math.sin(t * Math.PI);
      } else if (hour >= 7.0 && hour < 16.5) {
        // Día completo (07:00 - 16:30)
        nightMix = 0.0;
      } else if (hour >= 16.5 && hour < 20.0) {
        // Tarde y ocaso (16:30 - 20:00): transición gradual de día a noche
        const t = (hour - 16.5) / (20.0 - 16.5);
        const smoothT = t * t * (3 - 2 * t);
        nightMix = smoothT;
        sunsetMix = Math.sin(t * Math.PI);
      }

      // Potencia de las luces de la ciudad (farolas, ventanas cálidas de edificios, coches, furgoneta) y calidez interior en lluvia
      const rainWarmBoost = sim.weatherId === 'rain' ? 0.52 : 0;
      const lampPower = Math.min(1, Math.max(0, nightMix * 1.1 + sunsetMix * 0.42 + dawnMix * 0.35));
      const windowWarmPower = Math.min(1, Math.max(lampPower, rainWarmBoost));

      // Sincronizar materiales emisivos de iluminación nocturna de la vía pública y vehículos
      if (world.lampGlowMat) {
        _targetColor.setHex(cityEnv.lampGlowHex);
        world.lampGlowMat.emissive.lerp(_targetColor, blend);
        world.lampGlowMat.emissiveIntensity = THREE.MathUtils.lerp(0.05, 3.8, lampPower);
      }
      if (world.regionalLanternMat) {
        _targetColor.setHex(cityEnv.lampGlowHex);
        world.regionalLanternMat.emissive.lerp(_targetColor, blend);
        world.regionalLanternMat.emissiveIntensity = THREE.MathUtils.lerp(0.42, 2.4, lampPower);
      }
      if (world.lampPoolMat) {
        world.lampPoolMat.opacity = THREE.MathUtils.lerp(0.0, 0.85, lampPower);
      }
      if (world.warmWindowMat) {
        world.warmWindowMat.emissiveIntensity = THREE.MathUtils.lerp(0.45, 2.05, windowWarmPower);
      }
      if (world.bakeryWarmGlowMat) {
        world.bakeryWarmGlowMat.emissiveIntensity = THREE.MathUtils.lerp(
          sim.isOpen ? 0.48 : 0.16,
          sim.isOpen ? 1.65 : 0.78,
          windowWarmPower,
        );
      }
      if (world.warmLedMat) {
        world.warmLedMat.emissiveIntensity = THREE.MathUtils.lerp(
          1.75,
          2.75,
          windowWarmPower,
        );
      }
      facadeLanternLight.intensity = THREE.MathUtils.lerp(
        sim.isOpen ? 1.85 : 0.8,
        sim.isOpen ? 3.2 : 1.5,
        windowWarmPower,
      );
      if (world.vehicleHeadlightMat) {
        world.vehicleHeadlightMat.emissiveIntensity = THREE.MathUtils.lerp(0.08, 3.4, lampPower);
      }
      if (world.vehicleHeadlightBeamMat) {
        world.vehicleHeadlightBeamMat.opacity = THREE.MathUtils.lerp(0.0, 0.82, lampPower);
      }
      if (world.vehicleTaillightMat) {
        world.vehicleTaillightMat.emissiveIntensity = THREE.MathUtils.lerp(0.08, 2.8, lampPower);
      }

      // Tráfico animado de vehículos retro y vida ambiental del entorno
      if (world.updateTraffic) {
        world.updateTraffic(rawDt, curPhase === 'playing' ? sim.speed : 1);
      }
      if (world.updateAmbientLife) {
        world.updateAmbientLife(
          rawDt,
          curPhase === 'playing' ? sim.speed : 1,
          nightMix > 0.65,
          sim.weatherId === 'rain',
        );
      }

      // Color de cielo y niebla cálidos de atardecer artesanal con profundidad controlada
      setLivelyColor(_skyDayColor, cityTheme.skyHex, 0.14, 0.0);
      _skyDayColor.lerp(_goldenHorizonTint, 0.24);
      _skyTargetColor.copy(_skyDayColor);
      if (sunsetMix > 0.001) {
        _skyTargetColor.lerp(_sunsetSkyColor, sunsetMix * 0.85);
      }
      if (dawnMix > 0.001) {
        _skyTargetColor.lerp(_dawnSkyColor, dawnMix * 0.82);
      }
      if (nightMix > 0.001) {
        _skyTargetColor.lerp(_nightSkyColor, nightMix);
      }

      // Aplicar atmósfera de lluvia dinámica (ligero tinte nublado sin perder claridad)
      if (sim.weatherId === 'rain') {
        _skyTargetColor.lerp(_rainSkyColor, 0.36);
      }

      if (scene.background instanceof THREE.Color) {
        scene.background.lerp(_skyTargetColor, blend);
      }
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.lerp(_skyTargetColor, blend);
        const rainFogBoost = sim.weatherId === 'rain' ? 1.15 : 1.0;
        const targetFogDensity = cityTheme.fogDensity * (0.42 + nightMix * 0.2) * rainFogBoost;
        scene.fog.density = THREE.MathUtils.lerp(scene.fog.density, targetFogDensity, blend);
      }

      // Skins visuales v1.1 + estilo de suelo personalizado + pistas 3D de limpieza
      const skinCfg = getBakerySkinConfig(sim.activeSkinId);
      const isCustomSkin = skinCfg.id !== 'classic_brick';
      const wallCfg = getWallColorConfig(sim.wallColorId);
      const floorStyleId = sim.floorStyleId;
      const skinKey = `${skinCfg.id}:${wallCfg.id}:${floorStyleId}`;

      if (floorStyleId !== lastAppliedFloorStyle) {
        lastAppliedFloorStyle = floorStyleId;
        let floorTex = floorTexCache.get(floorStyleId);
        if (!floorTex) {
          floorTex = createFloorStyleTexture(floorStyleId, renderer.capabilities.getMaxAnisotropy());
          floorTexCache.set(floorStyleId, floorTex);
        }
        world.setFloorStyleMap(floorTex);
      }

      // Modo corte de pared (cutaway) para ver con total nitidez muebles, mostrador, vitrinas, mesas y hornos
      const shouldCutawayFrontWall =
        curPhase !== 'title' &&
        curPhase !== 'intro' &&
        !firstPersonModeRef.current &&
        (wallCutawayRef.current || editModeRef.current || Boolean(placementDraftRef.current));
      world.setFrontWallCutaway(shouldCutawayFrontWall);

      const awningKey = `${sim.awningStyleId}:${sim.bakeryName}:${langRef.current}`;
      if (awningKey !== lastAppliedAwningKey) {
        lastAppliedAwningKey = awningKey;
        world.setAwningStyle(
          getAwningStyleConfig(sim.awningStyleId),
          sim.bakeryName,
          langRef.current,
        );
      }

      const chefOutfitKey = sim.chefOutfitId;
      if (chefOutfitKey !== lastAppliedChefOutfit) {
        lastAppliedChefOutfit = chefOutfitKey;
        world.setChefOutfit(getChefOutfitConfig(sim.chefOutfitId));
      }

      const facadeSignKey = `${sim.facadeSignStyleId}:${sim.awningStyleId}:${sim.bakeryName}:${langRef.current}`;
      if (facadeSignKey !== lastAppliedFacadeSignKey) {
        lastAppliedFacadeSignKey = facadeSignKey;
        world.setFacadeSignStyle(
          getFacadeSignStyleConfig(sim.facadeSignStyleId),
          sim.bakeryName,
          langRef.current,
        );
      }

      const planterStyleKey = sim.facadePlanterStyleId;
      if (planterStyleKey !== lastAppliedPlanterStyle) {
        lastAppliedPlanterStyle = planterStyleKey;
        world.setFacadePlanterStyle(getFacadePlanterStyleConfig(sim.facadePlanterStyleId));
      }

      const visibleGrimeCount =
        sim.cleanliness >= 92
          ? 0
          : Math.min(
              world.floorGrimeSpots.length,
              Math.max(
                1,
                Math.ceil(((92 - sim.cleanliness) / 76) * world.floorGrimeSpots.length),
              ),
            );
      for (let gIdx = 0; gIdx < world.floorGrimeSpots.length; gIdx++) {
        world.floorGrimeSpots[gIdx].visible = gIdx < visibleGrimeCount;
      }

      const dirtyTableIds = sim.getDirtyTableIds();
      for (let mi = 0; mi < tableMessPool.length; mi++) {
        const slot = tableMessPool[mi];
        const tid = dirtyTableIds[mi];
        if (tid) {
          const tf = sim.getMovablePlacement(tid);
          const center = getObjectWorldCenter(tid, tf);
          const surfY = getTableSurfaceHeight(tid);
          slot.tableId = tid;
          slot.group.userData.dirtyTableId = tid;
          slot.group.traverse((child) => {
            child.userData.dirtyTableId = tid;
          });
          slot.group.position.set(center.x, surfY + 0.008, center.z);
          slot.group.visible = true;
        } else {
          slot.tableId = null;
          slot.group.visible = false;
        }
      }

      if (isCustomSkin) {
        const pal = skinCfg.palette;
        if (lastAppliedSkinId !== skinKey) {
          lastAppliedSkinId = skinKey;
          lastAppliedWallColor = wallCfg.id;
          world.plasterMat.color.setHex(pal.plasterHex);
          world.wainscotMat.color.setHex(pal.wainscotHex);
          world.floorMat.color.setHex(
            floorStyleId === 'classic_checker' ? pal.floorTintHex : 0xffffff,
          );
          world.marqueeBulbMat.color.setHex(pal.marqueeColorHex);
          world.marqueeBulbMat.emissive.setHex(pal.marqueeEmissiveHex);
        }
        _skinTargetColor.setHex(pal.brickHex);
        world.brickMat.color.lerp(_skinTargetColor, blend);
        _skinTargetColor.setHex(pal.roofMainHex);
        world.pastelRoofMat.color.lerp(_skinTargetColor, blend);
        _skinTargetColor.setHex(pal.roofAltHex);
        world.pastelSlateRoofMat.color.lerp(_skinTargetColor, blend);
        _skinTargetColor.setHex(pal.roofAltHex);
        world.cityShutterMat.color.lerp(_skinTargetColor, blend);
        _skinTargetColor.setHex(pal.trimHex);
        world.cityTrimMat.color.lerp(_skinTargetColor, blend);
      } else {
        if (lastAppliedSkinId !== skinKey || lastAppliedWallColor !== wallCfg.id) {
          lastAppliedSkinId = skinKey;
          lastAppliedWallColor = wallCfg.id;
          world.plasterMat.color.setHex(wallCfg.hexNum);
          world.wainscotMat.color.setHex(0xf1e5cf);
          world.floorMat.color.setHex(0xffffff);
          world.marqueeBulbMat.color.setHex(0xffe9a3);
          world.marqueeBulbMat.emissive.setHex(0xffb84d);
        }
        // Mantener la textura de ladrillo artesanal viva y rica en terracota sin blanquearla
        setLivelyColor(_targetColor, cityTheme.brickHex, 0.18, 0.04);
        _targetColor.lerp(_whiteColor, 0.22);
        world.brickMat.color.lerp(_targetColor, blend);
        setLivelyColor(_targetColor, cityTheme.roofMainHex, 0.22, 0.03);
        world.pastelRoofMat.color.lerp(_targetColor, blend);
        setLivelyColor(_targetColor, cityTheme.roofAltHex, 0.16, 0.03);
        world.pastelSlateRoofMat.color.lerp(_targetColor, blend);
        setLivelyColor(_targetColor, cityTheme.roofAltHex, 0.28, -0.06);
        world.cityShutterMat.color.lerp(_targetColor, blend);
        setLivelyColor(_targetColor, cityTheme.plasterHex, 0.08, 0.05);
        world.cityTrimMat.color.lerp(_targetColor, blend);
      }

      if (skinCfg.palette.neonBoost > 0 || sim.weatherId === 'festival') {
        const festBoost = sim.weatherId === 'festival' ? 0.55 : 0;
        const neonPulse = 0.88 + Math.sin(now * 0.005) * 0.18;
        world.marqueeBulbMat.emissiveIntensity = Math.max(
          world.marqueeBulbMat.emissiveIntensity,
          (1.25 + skinCfg.palette.neonBoost * 1.4 + festBoost) * neonPulse,
        );
      }

      setLivelyColor(_targetColor, cityTheme.foliageHex, 0.14, -0.02);
      world.treeCrownMat.color.lerp(_targetColor, blend);
      _targetColor.setHex(cityEnv.treeAccentHex);
      world.treeAccentMat.color.lerp(_targetColor, blend);
      _targetColor.setHex(cityEnv.trunkTintHex);
      world.trunkMat.color.lerp(_targetColor, blend);
      _targetColor.setHex(cityEnv.groundTintHex);
      world.groundMat.color.lerp(_targetColor, blend);
      _targetColor.setHex(cityEnv.sidewalkTintHex);
      world.sidewalkMat.color.lerp(_targetColor, blend);
      _targetColor.setHex(cityEnv.curbTintHex);
      world.curbMat.color.lerp(_targetColor, blend);
      _targetColor.setHex(cityEnv.streetTintHex);
      world.streetMat.color.lerp(_targetColor, blend);
      _targetColor.setHex(cityEnv.crosswalkTintHex);
      world.crosswalkStripeMat.color.lerp(_targetColor, blend);
      for (let mIdx = 0; mIdx < world.neighborWallMats.length; mIdx++) {
        setLivelyColor(
          _targetColor,
          cityTheme.neighborWalls[mIdx % cityTheme.neighborWalls.length],
          0.22,
          0.02,
        );
        world.neighborWallMats[mIdx].color.lerp(_targetColor, blend);
      }

      // Luz solar dorada lateral (Key Light) con elevación de hora dorada para sombras arquitectónicas definidas
      const sunRad = (cityEnv.sunAzimuthDeg * Math.PI) / 180;
      const sunRadius = 15.8;
      const targetSunX = Math.cos(sunRad) * sunRadius;
      const targetSunZ = Math.sin(sunRad) * sunRadius;
      const goldenElevation = Math.max(9.5, Math.min(13.2, cityEnv.sunElevation * 0.78));
      keyLight.position.x = THREE.MathUtils.lerp(keyLight.position.x, targetSunX, blend);
      keyLight.position.y = THREE.MathUtils.lerp(keyLight.position.y, goldenElevation, blend);
      keyLight.position.z = THREE.MathUtils.lerp(keyLight.position.z, targetSunZ, blend);

      setLivelyColor(_sunTargetColor, cityTheme.sunHex, 0.12, 0.0);
      _sunTargetColor.lerp(_goldenSunTint, 0.38);
      if (sunsetMix > 0.001) {
        _sunTargetColor.lerp(_sunsetSunColor, sunsetMix * 0.85);
      }
      if (dawnMix > 0.001) {
        _sunTargetColor.lerp(_dawnSunColor, dawnMix * 0.75);
      }
      if (nightMix > 0.001) {
        _sunTargetColor.lerp(_nightMoonColor, nightMix);
      }
      keyLight.color.lerp(_sunTargetColor, blend);
      const rainSunDim = sim.weatherId === 'rain' ? 0.82 : 1.0;
      const daySunIntensity = Math.min(1.45, cityTheme.sunIntensity * 0.78) * rainSunDim;
      const nightMoonIntensity = 0.28;
      const targetSunIntensity = THREE.MathUtils.lerp(daySunIntensity, nightMoonIntensity, nightMix);
      keyLight.intensity = THREE.MathUtils.lerp(keyLight.intensity, targetSunIntensity, blend);

      // Luz ambiental hemisférica equilibrada (cielo fresco suave vs. rebote terracota cálido)
      setLivelyColor(_hemiSkyTargetColor, cityTheme.hemiSkyHex, 0.12, 0.0);
      setLivelyColor(_hemiGroundTargetColor, cityTheme.hemiGroundHex, 0.18, 0.02);
      if (nightMix > 0.001) {
        _hemiSkyTargetColor.lerp(_nightHemiSkyColor, nightMix);
        _hemiGroundTargetColor.lerp(_nightHemiGroundColor, nightMix);
      }
      hemiLight.color.lerp(_hemiSkyTargetColor, blend);
      hemiLight.groundColor.lerp(_hemiGroundTargetColor, blend);
      const baseHemi = graphicsSettingsRef.current.quality === 'low' ? 0.62 : 0.50;
      const targetHemiIntensity = THREE.MathUtils.lerp(baseHemi, 0.22, nightMix);
      hemiLight.intensity = THREE.MathUtils.lerp(hemiLight.intensity, targetHemiIntensity, blend);

      if (rimLight) {
        _targetColor.setHex(cityEnv.rimLightHex);
        rimLight.color.lerp(_targetColor, blend);
        const targetRimIntensity = THREE.MathUtils.lerp(0.42, 0.18, nightMix);
        rimLight.intensity = THREE.MathUtils.lerp(rimLight.intensity, targetRimIntensity, blend);
      }

      const particlesOn = graphicsSettingsRef.current.particlesEnabled;
      const desiredWeather: WeatherKind =
        sim.weatherId === 'rain'
          ? 'rain'
          : sim.weatherId === 'festival'
            ? 'golden'
            : cityTheme.weather;
      if (activeWeather !== desiredWeather) {
        activeWeather = desiredWeather;
        if (activeWeather === 'petals') {
          weatherMat.color.setHex(0xffc2d4);
          weatherMat.size = 0.28;
          weatherMat.opacity = 0.85;
        } else if (activeWeather === 'snow') {
          weatherMat.color.setHex(0xffffff);
          weatherMat.size = 0.26;
          weatherMat.opacity = 0.82;
        } else if (activeWeather === 'rain') {
          weatherMat.color.setHex(0x9ec5eb);
          weatherMat.size = 0.24;
          weatherMat.opacity = 0.72;
        } else if (activeWeather === 'golden') {
          weatherMat.color.setHex(0xffd66b);
          weatherMat.size = 0.28;
          weatherMat.opacity = 0.74;
        }
      }
      weatherPoints.visible = particlesOn && activeWeather !== 'clear';

      const weatherShouldAnimate =
        weatherPoints.visible && !(curPhase === 'playing' && sim.speed === 0);
      if (weatherShouldAnimate) {
        const posAttr = weatherGeo.getAttribute('position') as THREE.BufferAttribute;
        const arr = posAttr.array as Float32Array;
        const timeSec = now * 0.001;
        for (let i = 0; i < activeWeatherCount; i++) {
          const i3 = i * 3;
          const seed = weatherSeeds[i];
          if (activeWeather === 'rain') {
            arr[i3] -= 1.2 * rawDt;
            arr[i3 + 1] -= 7.4 * rawDt;
            if (arr[i3 + 1] < 0.3) {
              arr[i3] = (Math.random() - 0.5) * 26;
              arr[i3 + 1] = 10.5 + Math.random() * 2;
              arr[i3 + 2] = -8 + Math.random() * 24;
            }
          } else if (activeWeather === 'golden') {
            arr[i3] += Math.sin(timeSec * 0.8 + seed) * 0.25 * rawDt;
            arr[i3 + 1] += 0.22 * rawDt;
            if (arr[i3 + 1] > 10.5) {
              arr[i3] = (Math.random() - 0.5) * 24;
              arr[i3 + 1] = 0.6;
              arr[i3 + 2] = -7 + Math.random() * 22;
            }
          } else {
            const fallSpeed = activeWeather === 'snow' ? 1.35 : 1.05;
            const sway = activeWeather === 'petals' ? 0.9 : 0.45;
            arr[i3] += Math.sin(timeSec * 1.4 + seed) * sway * rawDt;
            arr[i3 + 1] -= fallSpeed * rawDt;
            arr[i3 + 2] += Math.cos(timeSec * 1.1 + seed) * (sway * 0.5) * rawDt;
            if (arr[i3 + 1] < 0.3) {
              arr[i3] = (Math.random() - 0.5) * 26;
              arr[i3 + 1] = 10.5 + Math.random() * 1.5;
              arr[i3 + 2] = -8 + Math.random() * 24;
            }
          }
        }
        posAttr.needsUpdate = true;
      }

      // A) Hornos y brasas (soporta de 1 a 4 Hornos Artesanales unificados) + Punto Dorado / riesgo de pasarse
      const anyOvenBusy = sim.activeBatches.length > 0;
      const anyOverbaking = sim.activeBatches.some(
        (b) => b.elapsed >= b.duration && getOvenBatchStage(b) === 'overbaking',
      );
      const anyGoldenReady = sim.activeBatches.some(
        (b) => b.elapsed >= b.duration && getOvenBatchStage(b) === 'golden',
      );
      const pulse = anyOverbaking
        ? 0.9 + Math.abs(Math.sin(now * 0.016)) * 0.75
        : anyGoldenReady
          ? 1.0 + Math.sin(now * 0.01) * 0.35
          : 0.8 + Math.sin(now * 0.008) * 0.25;
      const emberBoost = 1 + nightMix * 0.35;
      const emberHex = anyOverbaking ? 0xef4444 : anyGoldenReady ? 0xfbbf24 : 0xff6b2c;
      if (world.ovenEmbers[0]) {
        world.ovenEmbers[0].emissive.setHex(emberHex);
        world.ovenEmbers[0].emissiveIntensity = (anyOvenBusy ? 1.85 * pulse : 0.28) * emberBoost;
      }
      if (world.ovenEmbers[1]) {
        world.ovenEmbers[1].emissive.setHex(emberHex);
        world.ovenEmbers[1].emissiveIntensity = (anyOvenBusy ? 1.85 * pulse : 0.28) * emberBoost;
      }
      const baseOvenIntensity = anyOverbaking
        ? 3.1 * pulse
        : anyGoldenReady
          ? 2.85 * pulse
          : anyOvenBusy
            ? 2.45 * pulse
            : 0.75;
      ovenGlowLight.intensity = baseOvenIntensity * THREE.MathUtils.lerp(1.0, 1.35, nightMix);

      if (sim.perfectBakeOpportunity && phaseRef.current === 'playing' && !hasModalOpenRef.current) {
        const qteOvenPos = sim.getOvenWorldPos(sim.perfectBakeOpportunity.ovenIndex);
        const qtePulse = 1 + Math.sin(now * 0.014) * 0.16;
        perfectBakeGroup.visible = true;
        perfectBakeGroup.position.set(
          qteOvenPos.x,
          1.72 + Math.sin(now * 0.008) * 0.14,
          qteOvenPos.z,
        );
        perfectRingMesh.scale.setScalar(qtePulse);
        perfectStarMesh.rotation.y += rawDt * 3.4;
        perfectStarMesh.rotation.x = Math.sin(now * 0.006) * 0.35;
      } else {
        perfectBakeGroup.visible = false;
      }

      const mainOvenItemLv = sim.cityItemLevels[sim.currentCountryCode]?.['machArtisanOven'] ?? 1;
      world.ovenUpperDecks.forEach((deck) => {
        deck.visible = sim.upgrades.ovenSpeed >= 2 || mainOvenItemLv >= 4;
      });

      _ovenBusyFlags[0] = false;
      _ovenBusyFlags[1] = false;
      _ovenBusyFlags[2] = false;
      _ovenBusyFlags[3] = false;
      for (let bi = 0; bi < sim.activeBatches.length; bi++) {
        const oIdx = sim.activeBatches[bi].ovenIndex;
        if (oIdx >= 0 && oIdx < 4) _ovenBusyFlags[oIdx] = true;
      }

      for (let oi = 0; oi < ovenBounceTimers.length; oi++) {
        if (ovenBounceTimers[oi] > 0) {
          ovenBounceTimers[oi] = Math.max(0, ovenBounceTimers[oi] - rawDt);
        }
      }
      for (let oi = 0; oi < world.ovenGroups.length; oi++) {
        const og = world.ovenGroups[oi];
        if (!og) continue;
        const ovenBusy = _ovenBusyFlags[oi] === true;
        const popT = ovenBounceTimers[oi] ?? 0;
        const popOffset = popT > 0 ? Math.sin((popT / 0.42) * Math.PI) * 0.085 : 0;
        const pulseScale = ovenBusy && sim.speed > 0 ? Math.sin(nowSec * 12 + oi * 1.4) * 0.014 : 0;
        const scaleY = 1 + pulseScale + popOffset;
        const scaleXZ = 1 - popOffset * 0.42 + pulseScale * 0.5;
        og.scale.set(scaleXZ, scaleY, scaleXZ);
      }

      // Vapor blanco suave saliendo de cada horno activo mientras hornea un lote
      if (phaseRef.current === 'playing' && sim.speed > 0) {
        const steamStep = rawDt * Math.min(2.0, 0.8 + sim.speed * 0.4);
        if (anyOvenBusy) {
          steamAccum0 += steamStep;
          if (steamAccum0 >= 0.22) {
            steamAccum0 = 0;
            for (let bIdx = 0; bIdx < sim.activeBatches.length; bIdx++) {
              emitOvenSteam(sim.activeBatches[bIdx].ovenIndex);
            }
          }
        }
      } else if (curPhase === 'title' || curPhase === 'naming') {
        // Vapor acogedor y espaciado en la portada para dar vida al horno
        titleSteamAccum += rawDt;
        if (titleSteamAccum >= 0.78) {
          titleSteamAccum = 0;
          emitOvenSteam(0);
        }
      }

      // Vapor ligero de café de olla/espresso cuando la barra de café está activa
      if (
        curPhase === 'playing' &&
        sim.speed > 0 &&
        sim.isOpen &&
        sim.isFloorZoneUnlocked('coffee_bar')
      ) {
        coffeeSteamAccum += rawDt;
        if (coffeeSteamAccum >= 1.05) {
          coffeeSteamAccum = 0;
          const coffeeCenter = getObjectWorldCenter(
            'zone_coffee_bar',
            sim.getMovablePlacement('zone_coffee_bar'),
          );
          emitCoffeeSteam(coffeeCenter.x, 1.38, coffeeCenter.z - 0.12);
        }
      }

      // B) Panes apilados físicamente en vitrinas, mostrador, barra de café, charolas y vitrina fría en tiempo real
      const maxStockPerProd = Math.max(1, sim.getMaxStockPerProduct());
      for (let pi = 0; pi < displayProductIds.length; pi++) {
        const pid = displayProductIds[pi];
        const meshes = world.displayBreadMeshes[pid];
        const stock = sim.products[pid].unlocked ? sim.products[pid].stock : 0;
        const ratio = stock / maxStockPerProd;
        const visibleCount = stock === 0 ? 0 : Math.max(1, Math.ceil(ratio * meshes.length));
        if (visibleCount > prevDisplayVisibleCount[pid]) {
          breadPopTimers[pid] = 0.26;
        }
        prevDisplayVisibleCount[pid] = visibleCount;
        if (breadPopTimers[pid] > 0) {
          breadPopTimers[pid] = Math.max(0, breadPopTimers[pid] - rawDt);
        }
        const popMult =
          breadPopTimers[pid] > 0 ? 1 + Math.sin((breadPopTimers[pid] / 0.26) * Math.PI) * 0.14 : 1;
        for (let idx = 0; idx < meshes.length; idx++) {
          const m = meshes[idx];
          const vis = idx < visibleCount;
          m.visible = vis;
          if (vis) {
            const baseSc = idx >= 4 ? 0.94 : 1.02;
            const itemSc = idx === visibleCount - 1 ? baseSc * popMult : baseSc;
            m.scale.setScalar(itemSc);
          }
        }
        const secMeshes = world.secondaryDisplayBreadMeshes[pid];
        if (secMeshes) {
          const secVisible = stock === 0 ? 0 : Math.max(1, Math.ceil(ratio * secMeshes.length));
          for (let si = 0; si < secMeshes.length; si++) {
            secMeshes[si].visible = si < secVisible;
          }
        }
      }

      // Sincronizar también vitrinas adicionales compradas/clonadas (machArtisanDisplay__2..4)
      clonedDisplayMeshes.forEach((breadMap, cloneId) => {
        const cloneGrp = world.movableGroups[cloneId as MovableObjectId];
        if (!cloneGrp || !cloneGrp.visible) return;
        for (let pi = 0; pi < displayProductIds.length; pi++) {
          const pid = displayProductIds[pi];
          const cMeshes = breadMap[pid];
          if (!cMeshes) continue;
          const stock = sim.products[pid].unlocked ? sim.products[pid].stock : 0;
          const ratio = stock / maxStockPerProd;
          const visCount = stock === 0 ? 0 : Math.max(1, Math.ceil(ratio * cMeshes.length));
          for (let ci = 0; ci < cMeshes.length; ci++) {
            cMeshes[ci].visible = ci < visCount;
          }
        }
      });

      // Especialidades, recetas por país y piezas listas en la charola del mostrador principal
      const totalStockNow = sim.getTotalOrderableStock();
      const chocoStock = sim.products.pan_chocolate?.stock ?? 0;
      const pretzelStock = sim.products.pretzel_artesanal?.stock ?? 0;
      const activeCountryRecipeId = `recipe_${sim.currentCountryCode}` as ProductId;
      const regionalStock = sim.products[activeCountryRecipeId]?.stock ?? 0;
      const leagueRecipeStock =
        (sim.products.league_masa_madre?.stock ?? 0) +
        (sim.products.league_croissant_oro?.stock ?? 0) +
        (sim.products.league_milhojas_vainilla?.stock ?? 0) +
        (sim.products.league_pastel_opera?.stock ?? 0);
      const bakeryBreadStock =
        (sim.products.baguette?.stock ?? 0) +
        (sim.products.croissant?.stock ?? 0) +
        (sim.products.hogaza?.stock ?? 0) +
        (sim.products.brioche?.stock ?? 0) +
        (sim.products.tarta?.stock ?? 0) +
        (sim.products.canela?.stock ?? 0) +
        leagueRecipeStock;

      let counterVisibleNow = 0;
      const counterSlotActive = [
        (sim.products.croissant?.stock ?? 0) > 0 || (sim.products.league_croissant_oro?.stock ?? 0) > 0 || bakeryBreadStock >= 4,
        chocoStock > 0 || (sim.products.league_masa_madre?.stock ?? 0) > 0 || bakeryBreadStock >= 8,
        pretzelStock > 0 || (sim.products.league_milhojas_vainilla?.stock ?? 0) > 0 || bakeryBreadStock >= 12,
        regionalStock > 0 || leagueRecipeStock > 0 || totalStockNow >= 14,
        (sim.products.brioche?.stock ?? 0) > 0 || totalStockNow >= 6,
        (sim.products.tarta?.stock ?? 0) > 0 || (sim.products.league_pastel_opera?.stock ?? 0) > 0 || totalStockNow >= 18,
      ];
      for (let i = 0; i < world.counterPastryMeshes.length; i++) {
        const showSlot = totalStockNow > 0 && Boolean(counterSlotActive[i]);
        world.counterPastryMeshes[i].visible = showSlot;
        if (showSlot) counterVisibleNow++;
      }
      if (counterVisibleNow > prevCounterPastryVisibleCount) {
        counterBounceTimer = Math.max(counterBounceTimer, 0.24);
      }
      prevCounterPastryVisibleCount = counterVisibleNow;

      // Bebidas preparadas en tiempo real sobre la Barra de Café
      const espStock = sim.products.cafe_espresso?.stock ?? 0;
      const capStock = sim.products.cappuccino?.stock ?? 0;
      const matStock = sim.products.matcha_latte?.stock ?? 0;
      const drinkSlotCounts = [
        espStock >= 1,
        espStock >= 4,
        capStock >= 1,
        capStock >= 3,
        matStock >= 1,
        matStock >= 3,
      ];
      let coffeeVisibleNow = 0;
      for (let i = 0; i < world.coffeeBarDrinkMeshes.length; i++) {
        const showCup = Boolean(drinkSlotCounts[i]);
        world.coffeeBarDrinkMeshes[i].visible = showCup;
        if (showCup) coffeeVisibleNow++;
      }
      if (coffeeVisibleNow > prevCoffeeDrinkVisibleCount) {
        coffeeBarBounceTimer = 0.28;
      }
      prevCoffeeDrinkVisibleCount = coffeeVisibleNow;
      if (coffeeBarBounceTimer > 0) {
        coffeeBarBounceTimer = Math.max(0, coffeeBarBounceTimer - rawDt);
      }

      // Charolas físicas de salida en cada horno según cocción en curso / Punto Dorado / stock recién horneado
      for (let oi = 0; oi < world.ovenTrayStacks.length; oi++) {
        const trayItems = world.ovenTrayStacks[oi];
        const batchHere = sim.activeBatches.find((b) => b.ovenIndex === oi);
        const ovenBusy = _ovenBusyFlags[oi] === true;
        let visibleTrayCount = 0;
        if (batchHere && batchHere.elapsed >= batchHere.duration) {
          visibleTrayCount = trayItems.length;
        } else if (ovenBusy) {
          visibleTrayCount = totalStockNow > 0 ? Math.min(trayItems.length, 2) : 1;
        } else if (totalStockNow > 0) {
          visibleTrayCount = Math.min(trayItems.length, Math.max(1, Math.ceil(totalStockNow / 5)));
        }
        for (let k = 0; k < trayItems.length; k++) {
          trayItems[k].visible = k < visibleTrayCount;
        }
      }

      // Pasteles fríos visibles dentro de la Vitrina de Pasteles Fríos según existencias dulces
      const coldStock =
        (sim.products.tarta?.stock ?? 0) +
        (sim.products.brioche?.stock ?? 0) +
        (sim.products.canela?.stock ?? 0) +
        (sim.products.pan_chocolate?.stock ?? 0);
      const coldVisibleCount =
        coldStock <= 0
          ? 0
          : Math.min(world.coldPastryMeshes.length, Math.max(1, Math.ceil(coldStock / 3)));
      if (coldVisibleCount > prevColdPastryVisibleCount) {
        coldCaseBounceTimer = 0.28;
      }
      prevColdPastryVisibleCount = coldVisibleCount;
      for (let i = 0; i < world.coldPastryMeshes.length; i++) {
        world.coldPastryMeshes[i].visible = i < coldVisibleCount;
      }

      // Rebotes suaves de vitrina, vitrina fría y mostrador al colocar pan o cobrar
      if (displayBounceTimer > 0) {
        displayBounceTimer = Math.max(0, displayBounceTimer - rawDt);
        const dp = Math.sin((displayBounceTimer / 0.32) * Math.PI) * 0.055;
        for (let di = 0; di < world.displayGroups.length; di++) {
          world.displayGroups[di].scale.set(1 - dp * 0.38, 1 + dp, 1 - dp * 0.38);
        }
      } else {
        for (let di = 0; di < world.displayGroups.length; di++) {
          world.displayGroups[di].scale.set(1, 1, 1);
        }
      }
      if (counterBounceTimer > 0) {
        counterBounceTimer = Math.max(0, counterBounceTimer - rawDt);
        const cp = Math.sin((counterBounceTimer / 0.26) * Math.PI) * 0.045;
        world.counterGroup.scale.set(1 - cp * 0.35, 1 + cp, 1 - cp * 0.35);
      } else {
        world.counterGroup.scale.set(1, 1, 1);
      }

      // B2) Zonas desbloqueables en el piso con costo flotante y aparición con rebote al desbloquear
      const curLangZones = langRef.current;
      for (let zi = 0; zi < FLOOR_ZONES_CATALOG.length; zi++) {
        const cfg = FLOOR_ZONES_CATALOG[zi];
        const node = world.floorZones[cfg.id];
        if (!node) continue;
        const unlocked = sim.isFloorZoneUnlocked(cfg.id);
        if (unlocked && !prevUnlockedFloorZones.has(cfg.id)) {
          prevUnlockedFloorZones.add(cfg.id);
          floorZoneUnlockBounce[cfg.id] = 0.52;
        } else if (!unlocked && prevUnlockedFloorZones.has(cfg.id)) {
          prevUnlockedFloorZones.delete(cfg.id);
        }

        const showPlot = !unlocked && curPhase === 'playing';
        node.plotGroup.visible = showPlot;
        if (showPlot) {
          const affordable = sim.money >= cfg.cost;
          const label = `${cfg.icon} ${curLangZones === 'en' ? cfg.shortNameEn : cfg.shortNameEs}`;
          const costText = affordable
            ? `${curLangZones === 'en' ? 'UNLOCK' : 'ABRIR'} $${cfg.cost}`
            : `$${cfg.cost}`;
          world.updateFloorZoneBadge(cfg.id, label, costText, affordable);
          node.badgeSprite.visible = !editModeRef.current && !hasModalOpenRef.current;
          node.badgeSprite.position.y = 1.08 + Math.sin(nowSec * 2.8 + zi * 1.1) * 0.065;
          node.borderMat.opacity = affordable
            ? 0.85 + Math.sin(nowSec * 4.5 + zi) * 0.14
            : 0.65;
        }

        if (cfg.id === 'second_oven') {
          const secondOvenId = 'machArtisanOven__2' as ShopItemId;
          const ownsSecondArtisan =
            sim.ownedShopItems.has(secondOvenId) ||
            sim.placedObjects.has(secondOvenId) ||
            sim.storedShopItems.includes(secondOvenId);
          if (ownsSecondArtisan) {
            node.structureGroup.visible = false;
          } else if (unlocked) {
            node.structureGroup.visible = true;
          }
        }

        const curZoneBounce = floorZoneUnlockBounce[cfg.id] ?? 0;
        if (curZoneBounce > 0) {
          floorZoneUnlockBounce[cfg.id] = Math.max(0, curZoneBounce - rawDt);
        }
        if (cfg.id === 'cold_pastry_case' && coldCaseBounceTimer > 0) {
          coldCaseBounceTimer = Math.max(0, coldCaseBounceTimer - rawDt);
        }
      }

      // B2b) Señales visuales discretas en el local (horno listo, vitrina sin pan, mesas por atender y alerta de robo)
      const showWorldCues =
        curPhase === 'playing' &&
        !editModeRef.current &&
        !hasModalOpenRef.current &&
        !firstPersonModeRef.current;
      const cueBobAmp = reduceCamMotion ? 0 : 1;
      if (!showWorldCues) {
        if (worldCuesWereVisible) {
          for (let ci = 0; ci < allWorldCues.length; ci++) {
            allWorldCues[ci].sprite.visible = false;
          }
          for (let ti = 0; ti < tableReadyCues.length; ti++) {
            tableReadyCues[ti].sprite.userData.serveCustomerId = undefined;
          }
          worldCuesWereVisible = false;
        }
      } else {
        let anyCueVisibleNow = false;
        for (let oi = 0; oi < ovenReadyCues.length; oi++) {
          if (ovenReadyCueTimers[oi] > 0 && sim.speed > 0 && !curModalOpen) {
            ovenReadyCueTimers[oi] = Math.max(0, ovenReadyCueTimers[oi] - rawDt);
          }
          const cue = ovenReadyCues[oi];
          const batchHere = sim.activeBatches.find((b) => b.ovenIndex === oi);
          const ovenBusy = Boolean(batchHere);
          const hasQteHere =
            sim.perfectBakeOpportunity !== null && sim.perfectBakeOpportunity.ovenIndex === oi;
          if (batchHere && batchHere.elapsed >= batchHere.duration && !hasQteHere) {
            const stg = getOvenBatchStage(batchHere);
            const op = sim.getOvenWorldPos(oi);
            cue.sprite.userData.cueAction = 'oven_pull';
            cue.sprite.userData.ovenIndex = oi;
            if (stg === 'overbaking') {
              updateWorldCueGraphic(
                cue,
                curLangZones === 'en' ? '🔥 Overbaking! Pull' : '🔥 ¡Se pasa! Sacar',
                'rgba(254, 226, 226, 0.98)',
                '#dc2626',
                '#991b1b',
              );
              cue.sprite.position.set(
                op.x,
                2.44 + Math.sin(nowSec * 6.5 + oi) * 0.075 * cueBobAmp,
                op.z,
              );
            } else {
              updateWorldCueGraphic(
                cue,
                curLangZones === 'en' ? '✨ Golden Bake!' : '✨ ¡Punto Dorado!',
                'rgba(255, 251, 235, 0.98)',
                '#d97706',
                '#78350f',
              );
              cue.sprite.position.set(
                op.x,
                2.4 + Math.sin(nowSec * 4.4 + oi) * 0.06 * cueBobAmp,
                op.z,
              );
            }
            cue.mat.opacity = 1;
            cue.sprite.visible = true;
            anyCueVisibleNow = true;
          } else if (ovenReadyCueTimers[oi] > 0 && !ovenBusy && !hasQteHere) {
            const op = sim.getOvenWorldPos(oi);
            cue.sprite.userData.cueAction = 'oven_ready';
            cue.sprite.userData.ovenIndex = oi;
            updateWorldCueGraphic(
              cue,
              curLangZones === 'en' ? '🔥 Fresh & ready!' : '🔥 ¡Pan listo!',
              'rgba(255, 251, 235, 0.96)',
              '#f59e0b',
              '#92400e',
            );
            cue.sprite.position.set(
              op.x,
              2.38 + Math.sin(nowSec * 3.8 + oi) * 0.055 * cueBobAmp,
              op.z,
            );
            cue.mat.opacity = Math.min(1, ovenReadyCueTimers[oi] / 0.55);
            cue.sprite.visible = true;
            anyCueVisibleNow = true;
          } else {
            cue.sprite.visible = false;
          }
        }

        const showLowDisplayCue =
          sim.isOpen &&
          totalStockNow <= 2 &&
          (totalStockNow === 0 || sim.activeBatches.length === 0);
        if (showLowDisplayCue) {
          const dp0 = sim.getDisplayWorldPos(0);
          updateWorldCueGraphic(
            lowDisplayCue,
            totalStockNow === 0
              ? curLangZones === 'en'
                ? '🥐 Empty display'
                : '🥐 Falta pan'
              : curLangZones === 'en'
                ? '🥐 Running low'
                : '🥐 Poco pan',
            'rgba(255, 245, 242, 0.95)',
            '#ea580c',
            '#9a3412',
          );
          lowDisplayCue.sprite.position.set(
            dp0.x,
            1.96 + Math.sin(nowSec * 3.1) * 0.05 * cueBobAmp,
            dp0.z,
          );
          lowDisplayCue.mat.opacity = 0.95;
          lowDisplayCue.sprite.visible = true;
          anyCueVisibleNow = true;
        } else {
          lowDisplayCue.sprite.visible = false;
        }

        let tableCueCount = 0;
        for (let ci = 0; ci < sim.customers.length && tableCueCount < tableReadyCues.length; ci++) {
          const guest = sim.customers[ci];
          if (
            guest.state === 'sitting' &&
            guest.seatedTableId &&
            !guest.hasWaitedInSeat &&
            Math.hypot(guest.targetX - guest.x, guest.targetZ - guest.z) <= 0.42
          ) {
            const cue = tableReadyCues[tableCueCount];
            updateWorldCueGraphic(
              cue,
              curLangZones === 'en' ? '🍽️ Serve table' : '🍽️ Atender mesa',
              'rgba(240, 253, 250, 0.96)',
              '#0d9488',
              '#115e59',
            );
            cue.sprite.userData.cueAction = 'serve_table';
            cue.sprite.userData.serveCustomerId = guest.id;
            cue.sprite.position.set(
              guest.x,
              1.92 + Math.sin(nowSec * 3.6 + tableCueCount * 0.9) * 0.05 * cueBobAmp,
              guest.z,
            );
            cue.mat.opacity = 0.96;
            cue.sprite.visible = true;
            anyCueVisibleNow = true;
            tableCueCount++;
          }
        }
        for (let ti = tableCueCount; ti < tableReadyCues.length; ti++) {
          tableReadyCues[ti].sprite.visible = false;
          tableReadyCues[ti].sprite.userData.serveCustomerId = undefined;
        }

        if (sim.activeThief && sim.activeThief.state === 'stealing') {
          updateWorldCueGraphic(
            thiefAlertCue,
            curLangZones === 'en' ? '🚨 Tap thief!' : '🚨 ¡Atrápalo!',
            'rgba(220, 38, 38, 0.96)',
            '#fef08a',
            '#ffffff',
          );
          thiefAlertCue.sprite.position.set(
            sim.activeThief.x,
            2.08 + Math.sin(nowSec * 7.5) * 0.07 * cueBobAmp,
            sim.activeThief.z,
          );
          thiefAlertCue.mat.opacity = 1;
          thiefAlertCue.sprite.visible = true;
          anyCueVisibleNow = true;
        } else {
          thiefAlertCue.sprite.visible = false;
        }
        worldCuesWereVisible = anyCueVisibleNow;
      }

      // B2c) Marcador 3D discreto del onboarding guiado (primeros 60 segundos)
      const activeGuidedTarget = guidedTargetRef.current;
      if (
        activeGuidedTarget &&
        curPhase === 'playing' &&
        !editModeRef.current &&
        !hasModalOpenRef.current &&
        !firstPersonModeRef.current
      ) {
        let gx = 0;
        let gz = 0;
        let arrowBaseY = 2.45;
        if (activeGuidedTarget === 'oven') {
          const op = sim.getOvenWorldPos(0);
          gx = op.x;
          gz = op.z;
          arrowBaseY = 2.95;
        } else if (activeGuidedTarget === 'display') {
          const dp = getObjectWorldCenter(
            'machArtisanDisplay',
            sim.getMovablePlacement('machArtisanDisplay'),
          );
          gx = dp.x;
          gz = dp.z;
          arrowBaseY = 2.25;
        } else if (activeGuidedTarget === 'counter') {
          if (sim.cashPiles.length > 0) {
            gx = sim.cashPiles[0].x;
            gz = sim.cashPiles[0].z;
            arrowBaseY = 1.95;
          } else {
            const rp = getObjectWorldCenter(
              'station_register',
              sim.getMovablePlacement('station_register'),
            );
            gx = rp.x;
            gz = rp.z;
            arrowBaseY = 2.2;
          }
        } else {
          const grime = world.floorGrimeSpots.find((g) => g.visible);
          if (grime) {
            gx = grime.position.x;
            gz = grime.position.z;
          } else {
            gx = 0;
            gz = 1.65;
          }
          arrowBaseY = 1.55;
        }
        guidedMarkerGroup.visible = true;
        guidedMarkerGroup.position.set(gx, 0, gz);
        guidedArrowPivot.position.y = arrowBaseY + Math.sin(nowSec * 4.5) * 0.14 * cueBobAmp;
        guidedArrowPivot.rotation.y = nowSec * 1.8;
        const ringPulse = 1 + Math.sin(nowSec * 3.8) * 0.1 * cueBobAmp;
        guidedRing.scale.setScalar(ringPulse);
        guidedRingMat.opacity = 0.62 + Math.sin(nowSec * 4.2) * 0.22;
      } else {
        guidedMarkerGroup.visible = false;
      }

      // B3) Pilas físicas de billetes y monedas sobre mostrador y mesas (actualización diferencial limpia)
      for (let i = 0; i < cashPilePool.length; i++) {
        const slot = cashPilePool[i];
        const pile = sim.cashPiles[i];
        if (!pile) {
          if (slot.group.visible) {
            slot.group.visible = false;
            slot.pileId = null;
            slot.lastBillCount = 0;
          }
          continue;
        }
        slot.group.visible = true;
        slot.group.position.set(pile.x, pile.y, pile.z);
        if (slot.pileId !== pile.id || slot.lastBillCount !== pile.billCount) {
          const idChanged = slot.pileId !== pile.id;
          slot.pileId = pile.id;
          slot.lastBillCount = pile.billCount;
          slot.bounceTimer = reduceCamMotion ? 0 : 0.26;
          if (idChanged) {
            slot.group.traverse((ch) => {
              ch.userData.cashPileId = pile.id;
            });
          }
          const visibleBills = Math.max(1, Math.min(slot.bills.length, pile.billCount));
          for (let b = 0; b < slot.bills.length; b++) {
            slot.bills[b].visible = b < visibleBills;
          }
          const visibleCoins = Math.min(slot.coins.length, Math.max(1, Math.ceil(pile.billCount / 3)));
          for (let c = 0; c < slot.coins.length; c++) {
            slot.coins[c].visible = c < visibleCoins;
          }
        }
        if (slot.bounceTimer > 0) {
          slot.bounceTimer = Math.max(0, slot.bounceTimer - rawDt);
          const bp = Math.sin((slot.bounceTimer / 0.26) * Math.PI) * 0.2;
          slot.group.scale.set(1 - bp * 0.28, 1 + bp, 1 - bp * 0.28);
        } else if (!curModalOpen && !reduceCamMotion) {
          const gentlePulse = 1 + Math.sin(nowSec * 3.2 + i) * 0.018;
          slot.group.scale.set(gentlePulse, gentlePulse, gentlePulse);
        } else {
          slot.group.scale.set(1, 1, 1);
        }
      }

      // C) Sacos de harina visibles según harinaKg
      const sackRatio = sim.flourKg / Math.max(1, sim.maxFlourKg);
      const visibleSacks =
        sim.flourKg <= 0 ? 0 : Math.max(1, Math.ceil(sackRatio * world.flourSackMeshes.length));
      world.flourSackMeshes.forEach((s, idx) => {
        s.visible = idx < visibleSacks;
      });

      // D) Cartel luminoso Abierto / Cerrado, marquesina, pizarra exterior Especial del Día y letrero personalizado
      const desiredSignKey = `${sim.bakeryName}::${langRef.current}`;
      if (desiredSignKey !== lastRenderedSignKey) {
        lastRenderedSignKey = desiredSignKey;
        world.updateBakerySignName(sim.bakeryName, langRef.current);
      }
      const boardState = sim.getDailySpecialBoardState();
      const boardKey = `${boardState.productIds.join(',')}:${boardState.promoMode}:${langRef.current}:${boardState.productIds
        .map((pid) => sim.products[pid]?.stock ?? 0)
        .join(',')}`;
      if (boardKey !== lastRenderedSpecialBoardKey) {
        lastRenderedSpecialBoardKey = boardKey;
        const isEn = langRef.current === 'en';
        const boardTitle = isEn ? 'DAILY SPECIAL' : 'ESPECIAL DEL DÍA';
        const prodLines = boardState.productIds.map((pid) => {
          const pName = getProductText(pid, langRef.current).shortName;
          const stCount = sim.products[pid]?.stock ?? 0;
          return `${pName} (${stCount})`;
        });
        const promoLine =
          boardState.promoMode === 'combo_bonus'
            ? isEn
              ? 'Combo 2nd Item · +Tip'
              : 'Combo 2ª Pieza · +Propina'
            : isEn
              ? '-15% Quick Deal!'
              : '¡Oferta -15% Hoy!';
        const finalLines = [...prodLines.slice(0, 2), promoLine];
        const boardTex = world.exteriorSpecialBoardMat.map;
        if (boardTex && boardTex.image instanceof HTMLCanvasElement) {
          paintChalkboardCanvas(boardTex.image, boardTitle, finalLines);
          boardTex.needsUpdate = true;
        }
        const easelTex = world.easelBoardMat.map;
        if (easelTex && easelTex.image instanceof HTMLCanvasElement) {
          paintChalkboardCanvas(easelTex.image, boardTitle, finalLines);
          easelTex.needsUpdate = true;
        }
      }
      const openHex = sim.isOpen ? 0x16b97c : 0xe54842;
      world.openSignMat.color.setHex(openHex);
      const marqueeNightBoost = THREE.MathUtils.lerp(1.0, 1.35, Math.max(lampPower, rainWarmBoost * 0.65));
      world.marqueeBulbMat.emissiveIntensity = (1.48 + Math.sin(nowSec * 3.4) * 0.22) * marqueeNightBoost;
      const interiorNightBoost = THREE.MathUtils.lerp(1.0, 1.32, Math.max(nightMix, rainWarmBoost * 0.75));
      interiorWarmLight.intensity = (sim.isOpen ? 1.35 : 0.85) * interiorNightBoost;
      vitrineGlowLight.intensity = (sim.isOpen ? 1.05 : 0.60) * interiorNightBoost;
      interiorWarmLight.color.setHex(
        nightMix > 0.35 || sim.weatherId === 'rain' ? 0xffdb9c : 0xffe9c8,
      );

      // E) Arco floral (fachada) y sincronización unificada de TODOS los objetos movibles de la panadería
      if (lastLevelCityCode !== sim.currentCountryCode) {
        lastLevelCityCode = sim.currentCountryCode;
        for (const k of Object.keys(lastRenderedObjectLevels)) {
          delete lastRenderedObjectLevels[k];
        }
      }
      const curCityItemLevels = sim.cityItemLevels[sim.currentCountryCode] ?? {};

      for (let i = 0; i < ALL_MOVABLE_IDS.length; i++) {
        const id = ALL_MOVABLE_IDS[i];
        const isDraftItem = activeDraft !== null && activeDraft.itemId === id;
        const isActive = sim.isMovableObjectActive(id);
        let grp = world.movableGroups[id];
        if (!grp && (isActive || isDraftItem)) {
          const baseId = getBaseMovableId(id);
          const baseGroup = world.movableGroups[baseId];
          if (baseGroup) {
            grp = baseGroup.clone(true);
            grp.traverse((child) => {
              child.userData = {
                ...child.userData,
                movableId: id,
                ...(isShopItemId(id) ? { shopItemId: id } : {}),
              };
            });
            world.movableGroups[id] = grp;
            world.movableClickTargets.push(grp);
            if (isShopItemId(id)) {
              world.shopItemClickTargets.push(grp);
            }
            if (baseId === 'machArtisanDisplay') {
              const cloneMap: Record<CoreProductId, THREE.Object3D[]> = {
                baguette: [],
                croissant: [],
                hogaza: [],
                brioche: [],
                tarta: [],
                canela: [],
              };
              grp.traverse((ch) => {
                const dPid = ch.userData?.displayProductId as CoreProductId | undefined;
                if (dPid && cloneMap[dPid]) {
                  cloneMap[dPid].push(ch);
                }
              });
              clonedDisplayMeshes.set(id, cloneMap);
            }
            scene.add(grp);
          }
        }
        if (!grp) continue;
        grp.visible = isActive || isDraftItem;
        if (!grp.visible) continue;

        const tf = isDraftItem ? activeDraft : sim.getMovablePlacement(id);
        const worldCenter = getObjectWorldCenter(id, tf);
        const placedZone = sim.getGridZone(tf.gx, tf.gz);
        const isOnSidewalk = placedZone === 'sidewalk';
        let baseY = id.startsWith('zone_')
          ? 0
          : isOnSidewalk
            ? 0.105
            : isShopItemId(id) ||
                id === 'station_plant_a' ||
                id === 'station_plant_b' ||
                id === 'station_plant_c' ||
                id === 'decorFloralArch' ||
                id === 'decorBrassLamp' ||
                id === 'decorGoldenMonument'
              ? 0.07
              : 0.04;
        if (isTabletopMovable(id)) {
          const parentTableId =
            sim.findTableSurfaceAtCell(tf.gx, tf.gz, id) ?? tf.parentTableId ?? null;
          if (parentTableId) {
            const surfaceY = getTableSurfaceHeight(parentTableId);
            baseY = surfaceY + (isOnSidewalk ? 0.045 : 0.01);
          } else if (tf.surfaceY && tf.surfaceY > 0.2) {
            baseY = tf.surfaceY + (isOnSidewalk ? 0.045 : 0.01);
          }
        }
        const liftY = isDraftItem ? baseY + 0.09 + Math.sin(nowSec * 6.0) * 0.035 : baseY;
        grp.position.set(worldCenter.x, liftY, worldCenter.z);
        grp.rotation.y = worldCenter.rotY;

        const objLv = curCityItemLevels[id] ?? 1;
        syncObjectVisualEvolution(id, grp, objLv);
        const prevLv = lastRenderedObjectLevels[id];
        if (prevLv !== undefined && objLv > prevLv) {
          objectUpgradeBounceTimers[id] = 0.46;
          emitSparkBurst(worldCenter.x, baseY + 0.95, worldCenter.z, 0xfbbf24, 7);
        }
        lastRenderedObjectLevels[id] = objLv;

        if (!world.ovenGroups.includes(grp)) {
          const bounceT = objectUpgradeBounceTimers[id] ?? 0;
          const zoneKey =
            id === 'zone_coffee_bar'
              ? 'coffee_bar'
              : id === 'zone_cold_pastry_case'
                ? 'cold_pastry_case'
                : id === 'zone_vip_tables'
                  ? 'vip_tables_zone'
                  : null;
          const zBounce = zoneKey ? (floorZoneUnlockBounce[zoneKey] ?? 0) : 0;
          if (zBounce > 0) {
            const tNorm = 1 - zBounce / 0.52;
            const overshoot = 1 + Math.sin(tNorm * Math.PI) * 0.16;
            const s = THREE.MathUtils.lerp(0.35, 1, Math.min(1, tNorm * 1.35)) * overshoot;
            grp.scale.set(s, s, s);
          } else if (id === 'zone_cold_pastry_case' && coldCaseBounceTimer > 0) {
            const cb = Math.sin((coldCaseBounceTimer / 0.28) * Math.PI) * 0.055;
            grp.scale.set(1 - cb * 0.35, 1 + cb, 1 - cb * 0.35);
          } else if (id === 'zone_coffee_bar' && coffeeBarBounceTimer > 0) {
            const cfb = Math.sin((coffeeBarBounceTimer / 0.28) * Math.PI) * 0.05;
            grp.scale.set(1 - cfb * 0.35, 1 + cfb, 1 - cfb * 0.35);
          } else if (bounceT > 0) {
            const nextT = Math.max(0, bounceT - rawDt);
            objectUpgradeBounceTimers[id] = nextT;
            const pop = Math.sin((nextT / 0.46) * Math.PI) * 0.14;
            grp.scale.set(1 - pop * 0.35, 1 + pop, 1 - pop * 0.35);
          } else {
            grp.scale.set(1, 1, 1);
          }
        }
      }

      // Actualizar luces focales de hornos y vitrinas siguiendo sus posiciones actuales
      const oven0Pos = sim.getOvenWorldPos(0);
      ovenGlowLight.position.set(oven0Pos.x + 1.1, 1.65, oven0Pos.z + 0.8);
      const disp0Center = getObjectWorldCenter(
        'machArtisanDisplay',
        sim.getMovablePlacement('machArtisanDisplay'),
      );
      vitrineGlowLight.position.set(disp0Center.x + 0.8, 2.0, disp0Center.z + 0.15);

      if (world.machineDoughMixer.visible && sim.speed > 0) {
        world.machineDoughHook.rotation.y += rawDt * 4.2 * sim.speed;
      }
      if (world.machineDoughSheeter.visible && sim.speed > 0) {
        world.machineSheeterRoller.rotation.y += rawDt * 3.5 * sim.speed;
      }

      // F) Personal 3D (2 Panaderos Principales: Maestro Panadero & Maestro Cajero + Uniformes en vivo)
      const uniformKey = `${sim.activeSkinId}:${sim.principalBakers.master_baker.uniformStyle}:${sim.principalBakers.master_cashier.uniformStyle}`;
      if (lastAppliedUniformKey !== uniformKey) {
        lastAppliedUniformKey = uniformKey;
        const bakerPal = resolveBakerUniformPalette(
          sim.principalBakers.master_baker.uniformStyle,
          sim.activeSkinId,
        );
        world.bakerApronMat.color.setHex(bakerPal.apronHex);
        world.bakerHatMat.color.setHex(bakerPal.hatHex);
        world.bakerScarfMat.color.setHex(bakerPal.accentHex);

        const cashierPal = resolveBakerUniformPalette(
          sim.principalBakers.master_cashier.uniformStyle,
          sim.activeSkinId,
        );
        world.panBotBodyMat.color.setHex(cashierPal.accentHex);
        world.panBotHeadMat.color.setHex(cashierPal.hatHex);
      }

      const showPrincipalBaker = sim.staff.bakerActive;
      world.bakerGroup.visible = showPrincipalBaker;
      if (showPrincipalBaker) {
        const bakerTask = sim.staff.bakerTask;
        const bakerSitting = bakerTask === 'sitting';
        const bakerTargetY = bakerSitting
          ? -0.14
          : bakerTask === 'baking'
            ? Math.abs(Math.sin(nowSec * 6.5)) * 0.024
            : 0;
        world.bakerGroup.position.x = sim.staff.bakerX;
        world.bakerGroup.position.y = THREE.MathUtils.damp(
          world.bakerGroup.position.y,
          bakerTargetY,
          10,
          rawDt,
        );
        world.bakerGroup.position.z = sim.staff.bakerZ;
        world.bakerGroup.rotation.y = dampAngle(
          world.bakerGroup.rotation.y,
          sim.staff.bakerRotY,
          10,
          rawDt,
        );
        if (bakerSitting) {
          world.bakerLeftLeg.rotation.x = THREE.MathUtils.damp(
            world.bakerLeftLeg.rotation.x,
            -1.22,
            10,
            rawDt,
          );
          world.bakerRightLeg.rotation.x = THREE.MathUtils.damp(
            world.bakerRightLeg.rotation.x,
            -1.22,
            10,
            rawDt,
          );
        } else {
          const swing =
            bakerTask === 'idle'
              ? 0
              : Math.sin(sim.staff.bakerWalkPhase) * 0.32;
          world.bakerLeftLeg.rotation.x = THREE.MathUtils.damp(
            world.bakerLeftLeg.rotation.x,
            swing,
            10,
            rawDt,
          );
          world.bakerRightLeg.rotation.x = THREE.MathUtils.damp(
            world.bakerRightLeg.rotation.x,
            -swing,
            10,
            rawDt,
          );
        }

        const isBakingNow = bakerTask === 'baking';
        const isRestockingNow = bakerTask === 'restocking';
        world.bakerTrayGroup.visible = isRestockingNow;
        if (isRestockingNow) {
          const carryLv = Math.max(
            sim.principalBakers.master_baker.carryLevel,
            sim.hiredStaff.find((s) => s.role === 'baker')?.capacityLevel ?? 1,
          );
          const visibleStack = Math.max(
            2,
            Math.min(world.bakerTrayStackMeshes.length, 1 + Math.ceil(carryLv / 2)),
          );
          for (let bs = 0; bs < world.bakerTrayStackMeshes.length; bs++) {
            world.bakerTrayStackMeshes[bs].visible = bs < visibleStack;
          }
        }
        if (bakerBounceTimer > 0) {
          bakerBounceTimer = Math.max(0, bakerBounceTimer - rawDt);
          const bp = Math.sin((bakerBounceTimer / 0.28) * Math.PI) * 0.09;
          world.bakerGroup.scale.set(1 - bp * 0.4, 1 + bp, 1 - bp * 0.4);
        } else {
          world.bakerGroup.scale.set(1, 1, 1);
        }
        if (world.bakerVipAuraGroup.visible) {
          world.bakerVipAuraGroup.rotation.y = nowSec * 1.65;
          world.bakerVipAuraGroup.position.y = 1.05 + Math.sin(nowSec * 3.2) * 0.06;
        }
        const targetBakerHeadX = isBakingNow
          ? 0.12 + Math.sin(nowSec * 6.5) * 0.08
          : isRestockingNow
            ? -0.05
            : Math.sin(nowSec * 1.9) * 0.04;
        const targetBakerHeadY = isBakingNow
          ? Math.sin(nowSec * 3.1) * 0.14
          : Math.sin(nowSec * 1.4) * 0.18;
        world.bakerHeadGroup.rotation.x = THREE.MathUtils.damp(
          world.bakerHeadGroup.rotation.x,
          targetBakerHeadX,
          9,
          rawDt,
        );
        world.bakerHeadGroup.rotation.y = THREE.MathUtils.damp(
          world.bakerHeadGroup.rotation.y,
          targetBakerHeadY,
          8,
          rawDt,
        );

        const targetArmL = isRestockingNow
          ? -0.96
          : isBakingNow
            ? -0.85 + Math.sin(nowSec * 9.5) * 0.34
            : -Math.sin(sim.staff.bakerWalkPhase) * 0.25;
        const targetArmR = isRestockingNow
          ? -0.96
          : isBakingNow
            ? -0.85 - Math.sin(nowSec * 9.5) * 0.34
            : Math.sin(sim.staff.bakerWalkPhase) * 0.25;
        world.bakerLeftArm.rotation.x = THREE.MathUtils.damp(
          world.bakerLeftArm.rotation.x,
          targetArmL,
          12,
          rawDt,
        );
        world.bakerRightArm.rotation.x = THREE.MathUtils.damp(
          world.bakerRightArm.rotation.x,
          targetArmR,
          12,
          rawDt,
        );
      }

      const showPrincipalCashier = sim.staff.cashierActive;
      world.panBotGroup.visible = showPrincipalCashier;
      if (showPrincipalCashier) {
        const isDelivering = sim.staff.cashierTask === 'delivering';
        const isWorkingCounter = sim.staff.cashierWorking;
        const bobAmp = isDelivering ? 0.065 : isWorkingCounter ? 0.045 : 0.025;
        world.panBotGroup.position.set(
          sim.staff.cashierX,
          Math.abs(Math.sin(sim.staff.cashierBobPhase + now * 0.003)) * bobAmp,
          sim.staff.cashierZ,
        );
        world.panBotGroup.rotation.y = dampAngle(
          world.panBotGroup.rotation.y,
          sim.staff.cashierRotY,
          10,
          rawDt,
        );
        const workingHex = isDelivering
          ? 0x10b981
          : isWorkingCounter
            ? 0xf59e0b
            : 0x38bdf8;
        world.panBotAntennaTip.color.setHex(workingHex);
        world.panBotAntennaTip.emissive.setHex(workingHex);

        const targetBotHeadY = isWorkingCounter
          ? Math.sin(nowSec * 5.2) * 0.22
          : isDelivering
            ? Math.sin(nowSec * 2.5) * 0.14
            : Math.sin(nowSec * 1.4) * 0.24;
        const targetBotHeadX = isWorkingCounter ? Math.sin(nowSec * 8.5) * 0.08 : 0;
        world.panBotHeadGroup.rotation.y = THREE.MathUtils.damp(
          world.panBotHeadGroup.rotation.y,
          targetBotHeadY,
          10,
          rawDt,
        );
        world.panBotHeadGroup.rotation.x = THREE.MathUtils.damp(
          world.panBotHeadGroup.rotation.x,
          targetBotHeadX,
          10,
          rawDt,
        );
        const botArmL = isDelivering
          ? -0.82
          : isWorkingCounter
            ? -0.95 + Math.sin(nowSec * 11) * 0.36
            : Math.sin(nowSec * 2.2) * 0.12;
        const botArmR = isDelivering
          ? -0.82
          : isWorkingCounter
            ? -0.95 - Math.sin(nowSec * 11) * 0.36
            : -Math.sin(nowSec * 2.2) * 0.12;
        world.panBotLeftArm.rotation.x = THREE.MathUtils.damp(
          world.panBotLeftArm.rotation.x,
          botArmL,
          12,
          rawDt,
        );
        world.panBotRightArm.rotation.x = THREE.MathUtils.damp(
          world.panBotRightArm.rotation.x,
          botArmR,
          12,
          rawDt,
        );
      }

      // Mesero de Salón NPC (lleva charola a mesas sentadas)
      world.serverGroup.visible = sim.staff.serverActive;
      if (world.serverGroup.visible) {
        const sTask = sim.staff.serverTask;
        const sWalking = sTask === 'walking';
        const sServing = sTask === 'serving';
        const sStride = sWalking ? Math.abs(Math.sin(sim.staff.serverWalkPhase)) * 0.025 : 0;
        world.serverGroup.position.set(sim.staff.serverX, sStride, sim.staff.serverZ);
        world.serverGroup.rotation.y = dampAngle(
          world.serverGroup.rotation.y,
          sim.staff.serverRotY,
          10,
          rawDt,
        );
        const sSwing = sWalking ? Math.sin(sim.staff.serverWalkPhase) * 0.34 : 0;
        world.serverLeftLeg.rotation.x = THREE.MathUtils.damp(world.serverLeftLeg.rotation.x, sSwing, 10, rawDt);
        world.serverRightLeg.rotation.x = THREE.MathUtils.damp(world.serverRightLeg.rotation.x, -sSwing, 10, rawDt);
        const sArmTargetL = sServing ? -1.05 + Math.sin(nowSec * 8) * 0.14 : -0.75;
        const sArmTargetR = sServing ? -0.95 : -0.88;
        world.serverLeftArm.rotation.x = THREE.MathUtils.damp(world.serverLeftArm.rotation.x, sArmTargetL, 10, rawDt);
        world.serverRightArm.rotation.x = THREE.MathUtils.damp(world.serverRightArm.rotation.x, sArmTargetR, 10, rawDt);
        world.serverTrayGroup.rotation.z = sServing ? Math.sin(nowSec * 7) * 0.08 : 0;
      }

      // Personal de Aseo NPC (patrulla y barre suciedad/migas)
      world.cleanerGroup.visible = sim.staff.cleanerActive;
      if (world.cleanerGroup.visible) {
        const cTask = sim.staff.cleanerTask;
        const cPatrolling = cTask === 'patrolling';
        const cSweeping = cTask === 'cleaning';
        const cStride = cPatrolling ? Math.abs(Math.sin(sim.staff.cleanerWalkPhase)) * 0.022 : 0;
        world.cleanerGroup.position.set(sim.staff.cleanerX, cStride, sim.staff.cleanerZ);
        world.cleanerGroup.rotation.y = dampAngle(
          world.cleanerGroup.rotation.y,
          sim.staff.cleanerRotY,
          10,
          rawDt,
        );
        const cSwing = cPatrolling ? Math.sin(sim.staff.cleanerWalkPhase) * 0.32 : 0;
        world.cleanerLeftLeg.rotation.x = THREE.MathUtils.damp(world.cleanerLeftLeg.rotation.x, cSwing, 10, rawDt);
        world.cleanerRightLeg.rotation.x = THREE.MathUtils.damp(world.cleanerRightLeg.rotation.x, -cSwing, 10, rawDt);
        const sweepOsc = cSweeping ? Math.sin(nowSec * 10) * 0.42 : 0;
        world.cleanerLeftArm.rotation.x = THREE.MathUtils.damp(world.cleanerLeftArm.rotation.x, -0.65 + sweepOsc * 0.5, 12, rawDt);
        world.cleanerRightArm.rotation.x = THREE.MathUtils.damp(world.cleanerRightArm.rotation.x, -0.75 - sweepOsc * 0.5, 12, rawDt);
        world.cleanerBroomGroup.rotation.z = sweepOsc * 0.65;
      }

      // Barista / Encargado de Cafetería NPC (atiende máquina de espresso y prepara bebidas calientes)
      world.baristaGroup.visible = sim.staff.baristaActive;
      if (world.baristaGroup.visible) {
        const bTask = sim.staff.baristaTask;
        const bBrewing = bTask === 'brewing';
        const bServing = bTask === 'serving';
        const bBob = bBrewing ? Math.abs(Math.sin(nowSec * 7.5)) * 0.025 : 0;
        world.baristaGroup.position.set(sim.staff.baristaX, bBob, sim.staff.baristaZ);
        world.baristaGroup.rotation.y = dampAngle(
          world.baristaGroup.rotation.y,
          sim.staff.baristaRotY,
          10,
          rawDt,
        );
        const bSwing = Math.sin(sim.staff.baristaWalkPhase) * (bBrewing ? 0.14 : 0);
        world.baristaLeftLeg.rotation.x = THREE.MathUtils.damp(
          world.baristaLeftLeg.rotation.x,
          bSwing,
          10,
          rawDt,
        );
        world.baristaRightLeg.rotation.x = THREE.MathUtils.damp(
          world.baristaRightLeg.rotation.x,
          -bSwing,
          10,
          rawDt,
        );
        const bArmL = bBrewing
          ? -0.95 + Math.sin(nowSec * 9.5) * 0.28
          : bServing
            ? -0.85
            : -0.25;
        const bArmR = bBrewing
          ? -0.9 - Math.sin(nowSec * 9.5) * 0.28
          : bServing
            ? -1.05
            : -0.45;
        world.baristaLeftArm.rotation.x = THREE.MathUtils.damp(
          world.baristaLeftArm.rotation.x,
          bArmL,
          12,
          rawDt,
        );
        world.baristaRightArm.rotation.x = THREE.MathUtils.damp(
          world.baristaRightArm.rotation.x,
          bArmR,
          12,
          rawDt,
        );
      }

      // Rebotes de impacto en cajero, mesero y barista + estela ligera al desplazarse rápido
      if (cashierBounceTimer > 0) {
        cashierBounceTimer = Math.max(0, cashierBounceTimer - rawDt);
        const cp = Math.sin((cashierBounceTimer / 0.26) * Math.PI) * 0.085;
        world.panBotGroup.scale.set(1 - cp * 0.38, 1 + cp, 1 - cp * 0.38);
      } else {
        world.panBotGroup.scale.set(1, 1, 1);
      }
      if (serverBounceTimer > 0) {
        serverBounceTimer = Math.max(0, serverBounceTimer - rawDt);
        const sp = Math.sin((serverBounceTimer / 0.26) * Math.PI) * 0.085;
        world.serverGroup.scale.set(1 - sp * 0.38, 1 + sp, 1 - sp * 0.38);
      } else {
        world.serverGroup.scale.set(1, 1, 1);
      }
      if (baristaBounceTimer > 0) {
        baristaBounceTimer = Math.max(0, baristaBounceTimer - rawDt);
        const bp = Math.sin((baristaBounceTimer / 0.26) * Math.PI) * 0.085;
        world.baristaGroup.scale.set(1 - bp * 0.38, 1 + bp, 1 - bp * 0.38);
      } else {
        world.baristaGroup.scale.set(1, 1, 1);
      }

      if (curPhase === 'playing' && sim.speed > 0) {
        trailEmitAccum += rawDt;
        if (!prevStaffPos.initialized) {
          prevStaffPos.bakerX = sim.staff.bakerX;
          prevStaffPos.bakerZ = sim.staff.bakerZ;
          prevStaffPos.cashierX = sim.staff.cashierX;
          prevStaffPos.cashierZ = sim.staff.cashierZ;
          prevStaffPos.serverX = sim.staff.serverX;
          prevStaffPos.serverZ = sim.staff.serverZ;
          prevStaffPos.baristaX = sim.staff.baristaX;
          prevStaffPos.baristaZ = sim.staff.baristaZ;
          prevStaffPos.cleanerX = sim.staff.cleanerX;
          prevStaffPos.cleanerZ = sim.staff.cleanerZ;
          prevStaffPos.initialized = true;
        } else if (trailEmitAccum >= 0.13) {
          const dtTrail = Math.max(0.05, trailEmitAccum) * Math.max(1, sim.speed);
          trailEmitAccum = 0;
          const speedThreshold = 1.85;
          if (sim.staff.bakerActive) {
            const v = Math.hypot(sim.staff.bakerX - prevStaffPos.bakerX, sim.staff.bakerZ - prevStaffPos.bakerZ) / dtTrail;
            if (v >= speedThreshold) emitSpeedTrail(sim.staff.bakerX, sim.staff.bakerZ, 0xfff3d6);
          }
          if (sim.staff.cashierActive) {
            const v = Math.hypot(sim.staff.cashierX - prevStaffPos.cashierX, sim.staff.cashierZ - prevStaffPos.cashierZ) / dtTrail;
            if (v >= speedThreshold) emitSpeedTrail(sim.staff.cashierX, sim.staff.cashierZ, 0xd1fae5);
          }
          if (sim.staff.serverActive) {
            const v = Math.hypot(sim.staff.serverX - prevStaffPos.serverX, sim.staff.serverZ - prevStaffPos.serverZ) / dtTrail;
            if (v >= speedThreshold) emitSpeedTrail(sim.staff.serverX, sim.staff.serverZ, 0xe0f2fe);
          }
          if (sim.staff.baristaActive) {
            const v = Math.hypot(sim.staff.baristaX - prevStaffPos.baristaX, sim.staff.baristaZ - prevStaffPos.baristaZ) / dtTrail;
            if (v >= speedThreshold) emitSpeedTrail(sim.staff.baristaX, sim.staff.baristaZ, 0xfef3c7);
          }
          if (sim.staff.cleanerActive) {
            const v = Math.hypot(sim.staff.cleanerX - prevStaffPos.cleanerX, sim.staff.cleanerZ - prevStaffPos.cleanerZ) / dtTrail;
            if (v >= speedThreshold) emitSpeedTrail(sim.staff.cleanerX, sim.staff.cleanerZ, 0xe0f2fe);
          }
          prevStaffPos.bakerX = sim.staff.bakerX;
          prevStaffPos.bakerZ = sim.staff.bakerZ;
          prevStaffPos.cashierX = sim.staff.cashierX;
          prevStaffPos.cashierZ = sim.staff.cashierZ;
          prevStaffPos.serverX = sim.staff.serverX;
          prevStaffPos.serverZ = sim.staff.serverZ;
          prevStaffPos.baristaX = sim.staff.baristaX;
          prevStaffPos.baristaZ = sim.staff.baristaZ;
          prevStaffPos.cleanerX = sim.staff.cleanerX;
          prevStaffPos.cleanerZ = sim.staff.cleanerZ;
        }
      }

      // Promotor Exterior con Botarga (anima en banqueta exterior + skin equipada)
      world.promoterGroup.visible = sim.staff.promoterActive;
      if (world.promoterGroup.visible) {
        const pHop =
          sim.staff.promoterTask === 'promoting' ? Math.abs(Math.sin(nowSec * 3.8)) * 0.042 : 0;
        world.promoterGroup.position.set(sim.staff.promoterX, pHop, sim.staff.promoterZ);
        world.promoterGroup.rotation.y = dampAngle(
          world.promoterGroup.rotation.y,
          sim.staff.promoterRotY,
          8,
          rawDt,
        );
        const wave = sim.staff.promoterTask === 'promoting' ? Math.sin(nowSec * 5.2) * 0.55 : 0.1;
        world.promoterLeftArm.rotation.z = 0.25 + Math.abs(wave) * 0.65;
        world.promoterRightArm.rotation.z = -0.25 - Math.abs(wave) * 0.65;
        const activeSkinId = sim.staff.promoterSkinId;
        (Object.keys(world.promoterVariantGroups) as PromoterSkinId[]).forEach((sk) => {
          world.promoterVariantGroups[sk].visible = sk === activeSkinId;
        });
      }

      // Velador / Guardia Nocturno NPC (patrulla visible 21:00–05:00 o al interceptar ladrón)
      world.nightGuardGroup.visible = sim.staff.guardActive && sim.staff.guardOnDuty;
      if (world.nightGuardGroup.visible) {
        world.nightGuardGroup.position.set(sim.staff.guardX, 0, sim.staff.guardZ);
        world.nightGuardGroup.rotation.y = dampAngle(
          world.nightGuardGroup.rotation.y,
          sim.staff.guardRotY,
          12,
          rawDt,
        );
        const isAlert = sim.staff.guardTask === 'intercepting';
        world.nightGuardGroup.rotation.z = THREE.MathUtils.damp(
          world.nightGuardGroup.rotation.z,
          isAlert ? Math.sin(nowSec * 12) * 0.06 : 0,
          10,
          rawDt,
        );
        const gSwing =
          sim.staff.guardTask === 'idle'
            ? 0
            : Math.sin(sim.staff.guardWalkPhase) * (isAlert ? 0.55 : 0.34);
        world.nightGuardLeftLeg.rotation.x = THREE.MathUtils.damp(
          world.nightGuardLeftLeg.rotation.x,
          gSwing,
          10,
          rawDt,
        );
        world.nightGuardRightLeg.rotation.x = THREE.MathUtils.damp(
          world.nightGuardRightLeg.rotation.x,
          -gSwing,
          10,
          rawDt,
        );
        world.nightGuardLeftArm.rotation.x = THREE.MathUtils.damp(
          world.nightGuardLeftArm.rotation.x,
          -gSwing * 0.72,
          10,
          rawDt,
        );
        world.nightGuardRightArm.rotation.x = THREE.MathUtils.damp(
          world.nightGuardRightArm.rotation.x,
          isAlert ? -0.82 : -0.58 + Math.sin(nowSec * 2.4) * 0.08,
          10,
          rawDt,
        );
        world.nightGuardRightArm.rotation.y = THREE.MathUtils.damp(
          world.nightGuardRightArm.rotation.y,
          isAlert ? 0 : Math.sin(nowSec * 1.9) * 0.24,
          8,
          rawDt,
        );
        world.nightGuardFlashlightMat.emissive.setHex(isAlert ? 0xf97316 : 0xfde047);
        world.nightGuardFlashlightMat.emissiveIntensity = isAlert ? 2.2 : 1.3;
      }

      // Ladrón nocturno 3D (postura encorvada sigilosa + baliza carmesí de alerta)
      const activeThief = sim.activeThief;
      world.thiefGroup.visible = Boolean(activeThief && activeThief.state === 'stealing');
      if (world.thiefGroup.visible && activeThief) {
        const tdx = activeThief.targetX - activeThief.x;
        const tdz = activeThief.targetZ - activeThief.z;
        const thiefStepBounce = Math.abs(Math.sin(nowSec * 8.5)) * 0.035;
        world.thiefGroup.position.set(activeThief.x, thiefStepBounce, activeThief.z);
        if (Math.hypot(tdx, tdz) > 0.1) {
          world.thiefGroup.rotation.y = dampAngle(
            world.thiefGroup.rotation.y,
            Math.atan2(tdx, tdz),
            10,
            rawDt,
          );
        }
        const tSwing = Math.sin(nowSec * 8.5) * 0.44;
        world.thiefLeftLeg.rotation.x = tSwing;
        world.thiefRightLeg.rotation.x = -tSwing;
        // Brazo izquierdo sujeta el saco, brazo derecho se desliza sigiloso
        world.thiefLeftArm.rotation.x = THREE.MathUtils.damp(
          world.thiefLeftArm.rotation.x,
          -0.62 + Math.sin(nowSec * 8.5) * 0.08,
          10,
          rawDt,
        );
        world.thiefRightArm.rotation.x = THREE.MathUtils.damp(
          world.thiefRightArm.rotation.x,
          -0.48 - tSwing * 0.45,
          10,
          rawDt,
        );
        world.thiefBodyPivot.rotation.x = 0.16 + Math.abs(Math.sin(nowSec * 8.5)) * 0.06;
        world.thiefBodyPivot.rotation.z = Math.sin(nowSec * 8.5) * 0.055;
        // Baliza carmesí giratoria y pulsante para lectura inmediata en isométrica y x1
        world.thiefAlertBeacon.position.y = 1.82 + Math.sin(nowSec * 6.5) * 0.07;
        world.thiefAlertBeacon.rotation.y = nowSec * 3.2;
        const beaconPulse = 1 + Math.sin(nowSec * 9.5) * 0.14;
        world.thiefAlertBeacon.scale.setScalar(beaconPulse);
      }

      // G) Sincronizar clientes 3D activos con animaciones articuladas suaves y bolsa de pan al salir
      _activeCustomerIds.clear();
      const showGameplayCustomers = curPhase !== 'title' && curPhase !== 'naming';
      const hideFloatingOverlays = curPhase !== 'playing' || hasModalOpenRef.current;
      const isSimPausedNow = curPhase === 'playing' && sim.speed === 0;
      for (let ci = 0; ci < sim.customers.length; ci++) {
        const c = sim.customers[ci];
        _activeCustomerIds.add(c.id);
        let rig = customerRigs.get(c.id);
        if (!rig) {
          rig = createCustomerRig(c.coatColor, c.hairColor, c.tier, world.contactShadowTex);
          rig.group.position.set(c.x, 0, c.z);
          rig.group.rotation.y = c.rotY;
          scene.add(rig.group);
          customerRigs.set(c.id, rig);
        }
        rig.group.visible = showGameplayCustomers;
        if (!showGameplayCustomers) continue;
        if (isSimPausedNow) {
          if (hideFloatingOverlays) {
            rig.payBadge.visible = false;
            rig.patienceGroup.visible = false;
            rig.reactionBubble.visible = false;
            rig.visitModeBadge.visible = false;
            if (rig.vipStar) rig.vipStar.visible = false;
            if (rig.vipBadge) rig.vipBadge.visible = false;
          }
          continue;
        }

        const hasPendingPath = Boolean(c.path && c.path.length > 1);
        const distToTarget = hasPendingPath ? 999 : Math.hypot(c.targetX - c.x, c.targetZ - c.z);
        const isSitting = c.state === 'sitting' && distToTarget <= 0.24;
        const targetY = isSitting ? (c.seatYOffset ?? -0.14) : 0;
        rig.group.position.x = c.x;
        rig.group.position.y = THREE.MathUtils.damp(rig.group.position.y, targetY, 10, rawDt);
        rig.group.position.z = c.z;
        rig.group.rotation.y = dampAngle(rig.group.rotation.y, c.rotY, 10, rawDt);

        const isMoving = distToTarget > 0.14 && !isSitting;
        const isPayingAtCounter = c.state === 'paying' && distToTarget <= 0.16;
        const isWaitingInQueue = c.state === 'queuing' && !isMoving;
        const isBrowsing = c.state === 'browsing' && !isMoving;
        const visitMode = c.visitMode === 'dine_in' ? 'dine_in' : 'express_takeaway';
        const isDineInGuest = visitMode === 'dine_in';
        const carriesDineInTray =
          isDineInGuest && c.carriedProduct !== null && c.state === 'sitting';
        const carriesTakeawayBag =
          c.carriedProduct !== null && c.state === 'leaving_happy';
        const holdsUnpackedBread =
          c.carriedProduct !== null && !carriesTakeawayBag && !carriesDineInTray;

        rig.walkAmp = THREE.MathUtils.damp(rig.walkAmp, isMoving ? 1 : 0, 10, rawDt);
        const stride = Math.sin(c.walkPhase) * rig.walkAmp;
        const strideBounce = Math.abs(Math.sin(c.walkPhase)) * 0.042 * rig.walkAmp;
        const idleBreath = Math.sin(nowSec * 2.6 + rig.animSeed) * 0.01;

        rig.carriedBread.visible = holdsUnpackedBread;
        rig.bakeryBag.visible = carriesTakeawayBag && !isSitting;
        rig.dineInTray.visible = carriesDineInTray;
        if (carriesDineInTray) {
          rig.dineInTray.position.y = isSitting ? 0.18 : 0.23;
          rig.dineInTray.position.z = isSitting ? 0.36 : 0.33;
        }

        // Piernas: caminata suave desde la cadera, postura sentada o golpecito impaciente
        if (isSitting) {
          rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, -1.25, 10, rawDt);
          rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, -1.25, 10, rawDt);
        } else if (isWaitingInQueue && c.mood === 'impatient') {
          rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, 0, 10, rawDt);
          rig.rightLeg.rotation.x = Math.sin(nowSec * 9.5 + rig.animSeed) * 0.14;
        } else {
          rig.leftLeg.rotation.x = stride * 0.5;
          rig.rightLeg.rotation.x = -stride * 0.5;
        }

        // Brazos: balanceo natural al caminar, degustando sentado, llevando bandeja de salón o bolsa kraft rápida
        if (isSitting) {
          const eatMotion = c.waitingForBake
            ? -0.35 + Math.sin(nowSec * 2.2 + rig.animSeed) * 0.05
            : -0.78 + Math.sin(nowSec * 4.2 + rig.animSeed) * 0.12;
          rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, -0.42, 9, rawDt);
          rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, eatMotion, 9, rawDt);
        } else if (carriesDineInTray || holdsUnpackedBread) {
          const carryAngle = -0.72 + Math.sin(nowSec * 3.5 + rig.animSeed) * 0.03;
          rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, carryAngle, 9, rawDt);
          rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, carryAngle, 9, rawDt);
        } else if (carriesTakeawayBag) {
          rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, -stride * 0.38, 10, rawDt);
          rig.rightArm.rotation.x = THREE.MathUtils.damp(
            rig.rightArm.rotation.x,
            -0.24 + stride * 0.15,
            10,
            rawDt,
          );
        } else {
          rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, -stride * 0.38, 10, rawDt);
          rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, stride * 0.38, 10, rawDt);
        }

        // Cabeza y torso expresivos según estado (pagando, sentado degustando, mirando vitrina, esperando o caminando)
        let targetHeadY = 0;
        let targetHeadX = 0;
        let extraBodyY = 0;
        let targetBodyZ = stride * 0.04;

        if (isPayingAtCounter) {
          rig.payBadge.visible = !hideFloatingOverlays;
          rig.payBadge.rotation.y += rawDt * 4.5;
          const pulse = 1 + Math.sin(now * 0.012) * 0.14;
          rig.payBadge.scale.setScalar(pulse);
          extraBodyY = Math.sin(nowSec * 6.5 + rig.animSeed) * 0.022;
          targetHeadX = Math.sin(nowSec * 5.2 + rig.animSeed) * 0.12;
          targetHeadY = Math.sin(nowSec * 2.4 + rig.animSeed) * 0.1;
          targetBodyZ = Math.sin(nowSec * 3.2 + rig.animSeed) * 0.03;
        } else {
          rig.payBadge.visible = false;
          if (isSitting) {
            targetHeadX = c.waitingForBake
              ? Math.sin(nowSec * 1.8 + rig.animSeed) * 0.06
              : 0.08 + Math.sin(nowSec * 4.2 + rig.animSeed) * 0.07;
            targetHeadY = Math.sin(nowSec * 1.5 + rig.animSeed) * 0.16;
          } else if (isBrowsing) {
            targetHeadY = Math.sin(nowSec * 2.3 + rig.animSeed) * 0.32;
            targetHeadX = 0.14;
          } else if (isWaitingInQueue) {
            targetHeadY =
              c.mood === 'impatient'
                ? Math.sin(nowSec * 4.8 + rig.animSeed) * 0.28
                : Math.sin(nowSec * 1.4 + rig.animSeed) * 0.22;
            targetBodyZ = Math.sin(nowSec * 1.5 + rig.animSeed) * 0.025;
          } else if (c.state === 'leaving_happy') {
            targetHeadX = -0.05 + Math.sin(c.walkPhase * 2) * 0.04;
            if (c.reaction === 'celebrate') {
              extraBodyY = Math.abs(Math.sin(nowSec * 8.2 + rig.animSeed)) * 0.032;
            }
          } else if (c.state === 'leaving_angry') {
            targetHeadY = Math.sin(nowSec * 14 + rig.animSeed) * 0.28;
          }
        }

        rig.bodyPivot.position.y = 0.44 + strideBounce + idleBreath + extraBodyY;
        rig.bodyPivot.rotation.z = THREE.MathUtils.damp(rig.bodyPivot.rotation.z, targetBodyZ, 8, rawDt);
        rig.headGroup.rotation.y = THREE.MathUtils.damp(rig.headGroup.rotation.y, targetHeadY, 7, rawDt);
        rig.headGroup.rotation.x = THREE.MathUtils.damp(rig.headGroup.rotation.x, targetHeadX, 7, rawDt);

        if (rig.vipStar) {
          rig.vipStar.visible = !hideFloatingOverlays;
          if (!hideFloatingOverlays) {
            rig.vipStar.rotation.y += rawDt * 2.4;
          }
        }

        if (rig.vipBadge) {
          rig.vipBadge.visible = !hideFloatingOverlays;
          if (!hideFloatingOverlays) {
            rig.vipBadge.position.y = 2.58 + Math.sin(nowSec * 3.4 + rig.animSeed) * 0.045;
          }
        }

        // Distintivo ligero de 'Caja Rápida / Llevar' vs 'Consumo en Local' (sin encimar alertas ni caja)
        const showVisitBadge =
          !hideFloatingOverlays &&
          (c.state === 'entering' ||
            c.state === 'browsing' ||
            c.state === 'queuing' ||
            c.state === 'paying' ||
            c.state === 'sitting');
        rig.visitModeBadge.visible = showVisitBadge;
        if (showVisitBadge) {
          if (rig.visitModeKind !== visitMode) {
            rig.visitModeKind = visitMode;
            rig.visitModeBadge.material =
              visitMode === 'dine_in' ? DINE_IN_BADGE_MAT : EXPRESS_TAKEAWAY_BADGE_MAT;
          }
          const badgeScale = 0.27 * getFloatingLabelScaleMultiplier(floatingLabelScaleRef.current);
          rig.visitModeBadge.scale.set(badgeScale, badgeScale, 1);
          const baseBadgeY = c.tier === 'regular' ? 1.54 : 1.9;
          rig.visitModeBadge.position.y =
            baseBadgeY + Math.sin(nowSec * 2.8 + rig.animSeed) * 0.025;
        }

        // Indicador ligero de paciencia sobre clientes con pedido activo (browsing / queuing / paying)
        const showPatienceBar =
          !hideFloatingOverlays &&
          (c.state === 'browsing' || c.state === 'queuing' || c.state === 'paying');
        if (showPatienceBar) {
          const patienceRatio = Math.max(
            0,
            Math.min(1, 1 - c.waitTimer / Math.max(1, c.maxPatience)),
          );
          rig.patienceGroup.visible = true;
          _invQuat.copy(rig.group.quaternion).invert();
          rig.patienceGroup.quaternion.copy(_invQuat).multiply(activeCamera.quaternion);
          const barScale = Math.max(0.02, patienceRatio);
          rig.patienceFill.scale.x = barScale;
          rig.patienceFill.position.x = -(1 - barScale) * 0.25;
          if (patienceRatio >= 0.52) {
            rig.patienceFillMat.color.setHex(0x22c55e);
          } else if (patienceRatio >= 0.28) {
            rig.patienceFillMat.color.setHex(0xf59e0b);
          } else {
            rig.patienceFillMat.color.setHex(0xef4444);
          }
        } else {
          rig.patienceGroup.visible = false;
        }

        // Burbuja ligera de reacción compartida sobre la cabeza (sin crear texturas por NPC)
        const activeReaction: CustomerReaction | null =
          c.reaction ??
          (c.mood === 'angry'
            ? 'angry'
            : c.mood === 'impatient' && showPatienceBar
              ? 'impatient'
              : showPatienceBar
                ? 'order'
                : null);

        if (!hideFloatingOverlays && activeReaction && !isPayingAtCounter) {
          if (rig.reactionKind !== activeReaction) {
            rig.reactionBubble.material = reactionMaterials[activeReaction];
            rig.reactionKind = activeReaction;
          }
          rig.reactionBubble.visible = true;
          const baseBubbleY = c.tier === 'regular' ? 1.84 : 2.22;
          const bob = Math.sin(nowSec * 4.2 + rig.animSeed) * 0.032;
          rig.reactionBubble.position.y = baseBubbleY + bob;
          const bubbleScale =
            activeReaction === 'celebrate' || activeReaction === 'returning' ? 0.48 : 0.42;
          rig.reactionBubble.scale.set(bubbleScale, bubbleScale, 1);
        } else {
          rig.reactionBubble.visible = false;
        }

        // Ocultar rombo redundante cuando se muestra la burbuja limpia de reacción
        rig.moodBadge.visible = false;
      }

      customerRigs.forEach((rig, id) => {
        if (!_activeCustomerIds.has(id)) {
          disposeCustomerRig(rig);
          scene.remove(rig.group);
          customerRigs.delete(id);
        }
      });

      // G2) Sincronizar piscina ligera de repartidores 3D en zona de estacionamiento
      for (let i = 0; i < deliveryPool.length; i++) {
        const rig = deliveryPool[i];
        const rider =
          curPhase === 'playing' && sim.parkingUnlocked ? sim.deliveryRiders[i] : undefined;
        if (!rider) {
          rig.group.visible = false;
          continue;
        }
        rig.group.visible = true;
        rig.group.position.set(rider.x, 0.02, rider.z);
        rig.group.rotation.y = dampAngle(rig.group.rotation.y, rider.rotY, 12, rawDt);
        rig.frontWheel.rotation.x = rider.wheelPhase;
        rig.rearWheel.rotation.x = rider.wheelPhase;
        rig.cargoBox.visible = rider.phase === 'leaving';
      }

      // H) Consumir eventos pendientes de simulación para sprites flotantes y monedas voladoras
      const curLang = langRef.current;
      const tViewport = UI_TEXT[curLang].viewport;
      const tCommon = UI_TEXT[curLang].common;
      const canvasRect =
        sim.pendingEvents.length > 0 ? renderer.domElement.getBoundingClientRect() : null;
      const isPlayingNow = curPhase === 'playing' && !curModalOpen;
      while (sim.pendingEvents.length > 0) {
        const evt = sim.pendingEvents.shift()!;
        if (evt.type === 'sale' && typeof evt.amount === 'number' && evt.amount > 0) {
          const isFeaturedSale = evt.eventKey === 'featured_sale';
          const amtText = formatCompactCurrency(evt.amount);
          const streakMult = Number(evt.eventParams?.mult ?? 0);
          const saleLabel =
            evt.label ??
            (evt.eventKey === 'streak_sale' && streakMult > 1
              ? `+${amtText} 🔥×${streakMult.toFixed(1)}`
              : isFeaturedSale
                ? `+${amtText} ★+35%`
                : `+${amtText}`);
          spawnFloatingBadge(
            saleLabel,
            isFeaturedSale ? '#d97706' : '#0f9f67',
            '#fffdf7',
            evt.x,
            evt.y,
            evt.z,
          );
          emitSparkBurst(evt.x, evt.y, evt.z, isFeaturedSale ? 0xf59e0b : 0xfbbf24, 5);
          if (isPlayingNow) soundEngine.playCashRegister();
          if (onMoneyEventRef.current && canvasRect) {
            _projVec.set(evt.x, evt.y + 0.15, evt.z).project(activeCamera);
            const sx = canvasRect.left + (_projVec.x * 0.5 + 0.5) * canvasRect.width;
            const sy = canvasRect.top + (-_projVec.y * 0.5 + 0.5) * canvasRect.height;
            onMoneyEventRef.current({
              amount: evt.amount,
              screenX: sx,
              screenY: sy,
              kind: 'sale',
            });
          }
        } else if (evt.type === 'vending_sale' && typeof evt.amount === 'number' && evt.amount > 0) {
          const amtText = formatCompactCurrency(evt.amount);
          spawnFloatingBadge(
            evt.label ?? `+${amtText}`,
            '#0d9488',
            '#fffdf7',
            evt.x,
            evt.y,
            evt.z,
          );
          emitSparkBurst(evt.x, evt.y, evt.z, 0x2dd4bf, 3);
          if (isPlayingNow) soundEngine.playVendingDispense();
          if (onMoneyEventRef.current && canvasRect) {
            _projVec.set(evt.x, evt.y + 0.15, evt.z).project(activeCamera);
            const sx = canvasRect.left + (_projVec.x * 0.5 + 0.5) * canvasRect.width;
            const sy = canvasRect.top + (-_projVec.y * 0.5 + 0.5) * canvasRect.height;
            onMoneyEventRef.current({
              amount: evt.amount,
              screenX: sx,
              screenY: sy,
              kind: 'sale',
            });
          }
        } else if (evt.type === 'tip' && typeof evt.amount === 'number' && evt.amount > 0) {
          const amtText = formatCompactCurrency(evt.amount);
          let tipLabel = evt.label;
          if (!tipLabel) {
            if (evt.eventKey === 'table_served_staff') {
              tipLabel =
                curLang === 'en'
                  ? `🍽️ Table served +${amtText}`
                  : `🍽️ Mesa atendida +${amtText}`;
            } else if (evt.eventKey === 'table_served_manual') {
              tipLabel =
                curLang === 'en'
                  ? `🍽️ Nice service! +${amtText}`
                  : `🍽️ ¡Mesa servida! +${amtText}`;
            } else if (evt.eventKey === 'perfect_fresh_x3') {
              tipLabel =
                curLang === 'en'
                  ? `✨ Fresh Batch ×3 +${amtText}`
                  : `✨ ¡Recién salido ×3! +${amtText}`;
            } else if (evt.eventKey === 'golden_loaf_sale') {
              tipLabel =
                curLang === 'en'
                  ? `✨ Golden Loaf (+50%) +${amtText}`
                  : `✨ Pan dorado (+50%) +${amtText}`;
            } else if (evt.eventKey === 'birthday_celebration') {
              tipLabel =
                curLang === 'en'
                  ? `🎂 Birthday Tip! +${amtText}`
                  : `🎂 ¡Cumple feliz! +${amtText}`;
            } else if (evt.eventKey === 'sweet_craving_tip') {
              tipLabel =
                curLang === 'en'
                  ? `🥐 Craving satisfied! +${amtText}`
                  : `🥐 ¡Antojo cumplido! +${amtText}`;
            } else if (evt.eventKey === 'generous_tip') {
              tipLabel =
                curLang === 'en'
                  ? `💛 Generous tip! +${amtText}`
                  : `💛 ¡Propina generosa! +${amtText}`;
            } else if (evt.eventKey === 'coffee_lover_tip') {
              tipLabel =
                curLang === 'en'
                  ? `☕ Coffee & Bread! +${amtText}`
                  : `☕ ¡Cafecito y pan! +${amtText}`;
            } else if (evt.eventKey === 'festive_streak') {
              tipLabel =
                curLang === 'en'
                  ? `🎉 Happy Rhythm! +${amtText}`
                  : `🎉 ¡Buen ritmo! +${amtText}`;
            } else if (evt.eventKey === 'salon_combo') {
              const xpVal = Number(evt.eventParams?.xp ?? 2);
              tipLabel =
                curLang === 'en'
                  ? `☕ Café Combo +${amtText} (+${xpVal} XP)`
                  : `☕ ¡Combo de mesa! +${amtText} (+${xpVal} XP)`;
            } else {
              const tipPrefix = evt.eventKey === 'fast_tip' ? tViewport.fastTip : tViewport.tip;
              tipLabel = `${tipPrefix} +${amtText}`;
            }
          }
          const isFestiveEvent =
            evt.eventKey === 'birthday_celebration' || evt.eventKey === 'festive_streak';
          spawnFloatingBadge(
            tipLabel,
            isFestiveEvent
              ? '#db2777'
              : evt.eventKey === 'fast_tip' ||
                  evt.eventKey === 'table_served_staff' ||
                  evt.eventKey === 'generous_tip'
                ? '#059669'
                : '#d97706',
            '#fffdf5',
            evt.x,
            evt.y,
            evt.z,
          );
          emitSparkBurst(
            evt.x,
            evt.y,
            evt.z,
            isFestiveEvent ? 0xfbbf24 : 0x34d399,
            isFestiveEvent ? 8 : 4,
          );
          if (isPlayingNow) soundEngine.playCashRegister();
          if (onMoneyEventRef.current && canvasRect) {
            _projVec.set(evt.x, evt.y + 0.15, evt.z).project(activeCamera);
            const sx = canvasRect.left + (_projVec.x * 0.5 + 0.5) * canvasRect.width;
            const sy = canvasRect.top + (-_projVec.y * 0.5 + 0.5) * canvasRect.height;
            onMoneyEventRef.current({
              amount: evt.amount,
              screenX: sx,
              screenY: sy,
              kind: 'tip',
            });
          }
        } else if (evt.type === 'bake_done') {
          const pid = (evt.eventParams?.productId as ProductId | undefined) ?? 'baguette';
          const count = Number(evt.eventParams?.count ?? evt.amount ?? 0);
          const ovenIdx = Math.max(0, Math.min(3, Number(evt.eventParams?.ovenIndex ?? 0)));
          const isGolden = evt.eventKey === 'bake_done_golden' || Number(evt.eventParams?.isGolden ?? 0) === 1;
          ovenBounceTimers[ovenIdx] = 0.42;
          ovenReadyCueTimers[ovenIdx] = 3.0;
          bakerBounceTimer = 0.28;
          emitSparkBurst(evt.x, evt.y - 0.15, evt.z, isGolden ? 0xfbbf24 : 0xfb923c, isGolden ? 8 : 6);
          emitFlourPuff(evt.x, evt.y - 0.1, evt.z + 0.35, 5);
          if (isPlayingNow) soundEngine.playOvenTrayReady(isGolden);
          if (count > 0) {
            const prodShort = getProductText(pid, curLang).shortName;
            const bakeLabel =
              evt.eventKey === 'bake_done_golden'
                ? curLang === 'en'
                  ? `✨ +${count} Golden ${prodShort}`
                  : `✨ +${count} ${prodShort} dorado`
                : evt.eventKey === 'bake_done'
                  ? `+${count} ${prodShort}`
                  : evt.label ?? `+${count} ${prodShort}`;
            if (bakeLabel) {
              spawnFloatingBadge(
                bakeLabel,
                isGolden ? '#d97706' : '#eb6e24',
                '#fffcf5',
                evt.x,
                evt.y,
                evt.z,
                false,
              );
            }
          }
        } else if (evt.type === 'bread_place') {
          if (evt.eventKey === 'bake_start') {
            const ovenIdx = Math.max(0, Math.min(3, Number(evt.eventParams?.ovenIndex ?? 0)));
            ovenBounceTimers[ovenIdx] = 0.26;
            bakerBounceTimer = 0.22;
            emitFlourPuff(evt.x, evt.y, evt.z, 3);
            if (isPlayingNow) soundEngine.playBakeStart();
          } else {
            if (evt.x > 2.8 && evt.z < -1.2) {
              coldCaseBounceTimer = 0.3;
            } else {
              displayBounceTimer = 0.32;
            }
            bakerBounceTimer = 0.26;
            emitFlourPuff(evt.x, evt.y, evt.z, 4);
            if (isPlayingNow) soundEngine.playBreadPlace();
          }
        } else if (evt.type === 'cash_pickup') {
          const tx = Number(evt.eventParams?.targetX ?? evt.x);
          const tz = Number(evt.eventParams?.targetZ ?? evt.z);
          const bills = Number(evt.eventParams?.billCount ?? 4);
          const role = String(evt.eventParams?.collectorRole ?? 'manual');
          const source = String(evt.eventParams?.source ?? 'register');
          launchFlyingBills(evt.x, evt.y, evt.z, tx, tz, Math.min(6, Math.max(2, bills)));
          if (source === 'register') counterBounceTimer = 0.26;
          if (role === 'cashier') cashierBounceTimer = 0.26;
          else if (role === 'server') serverBounceTimer = 0.26;
          else if (role === 'baker') bakerBounceTimer = 0.26;
          else if (role === 'barista') baristaBounceTimer = 0.26;
          emitSparkBurst(evt.x, evt.y + 0.15, evt.z, 0x34d399, 5);
          if (isPlayingNow) soundEngine.playCashPilePickup(bills);
          if (typeof evt.amount === 'number' && evt.amount > 0) {
            spawnFloatingBadge(
              `+${formatCompactCurrency(evt.amount)}`,
              '#059669',
              '#ecfdf5',
              evt.x,
              evt.y + 0.35,
              evt.z,
              false,
            );
            if (onMoneyEventRef.current && canvasRect) {
              _projVec.set(evt.x, evt.y + 0.2, evt.z).project(activeCamera);
              const sx = canvasRect.left + (_projVec.x * 0.5 + 0.5) * canvasRect.width;
              const sy = canvasRect.top + (-_projVec.y * 0.5 + 0.5) * canvasRect.height;
              onMoneyEventRef.current({
                amount: evt.amount,
                screenX: sx,
                screenY: sy,
                kind: 'sale',
              });
            }
          }
        } else if (evt.type === 'floor_zone_unlock') {
          const zId = evt.eventParams?.zoneId as BakeryFloorZoneId | undefined;
          if (zId) floorZoneUnlockBounce[zId] = 0.52;
          emitSparkBurst(evt.x, evt.y, evt.z, 0x34d399, 10);
          emitFlourPuff(evt.x, 0.9, evt.z, 5);
          const zCfg = zId ? FLOOR_ZONES_CATALOG.find((z) => z.id === zId) : undefined;
          const zoneBadge =
            evt.label ??
            (zCfg
              ? curLang === 'en'
                ? `${zCfg.icon} ${zCfg.shortNameEn}!`
                : `${zCfg.icon} ¡${zCfg.shortNameEs}!`
              : undefined);
          if (zoneBadge) {
            spawnFloatingBadge(zoneBadge, '#047857', '#ecfdf5', evt.x, evt.y + 0.2, evt.z);
          }
          if (isPlayingNow) soundEngine.playZoneUnlock();
        } else if (evt.type === 'shift_goal_complete') {
          emitSparkBurst(evt.x, evt.y, evt.z, 0xfbbf24, 10);
          const xpBonus = Number(evt.eventParams?.xp ?? 0);
          const amtText =
            evt.amount && evt.amount > 0 ? `+$${Math.round(evt.amount)}` : '';
          const xpText = xpBonus > 0 ? ` · +${xpBonus} XP` : '';
          const goalBadge =
            curLang === 'en'
              ? `✓ Shift Goal ${amtText}${xpText}`
              : `✓ Meta del turno ${amtText}${xpText}`;
          spawnFloatingBadge(goalBadge, '#047857', '#ecfdf5', evt.x, evt.y + 0.15, evt.z);
          if (isPlayingNow) soundEngine.playPerfectBake();
        } else if (evt.type === 'contract_complete') {
          emitSparkBurst(evt.x, evt.y, evt.z, 0x38bdf8, 12);
          const amtText = evt.amount && evt.amount > 0 ? `+$${Math.round(evt.amount)}` : '';
          const badge =
            curLang === 'en'
              ? `🤝 Local Contract ${amtText}`
              : `🤝 Contrato local ${amtText}`;
          spawnFloatingBadge(badge, '#0369a1', '#f0f9ff', evt.x, evt.y + 0.2, evt.z);
          if (isPlayingNow) soundEngine.playCash();
        } else if (evt.type === 'maintenance_done') {
          emitSparkBurst(evt.x, evt.y, evt.z, 0x10b981, 10);
          const badge =
            curLang === 'en' ? '🛠️ 100% Optimal' : '🛠️ Equipo 100%';
          spawnFloatingBadge(badge, '#047857', '#ecfdf5', evt.x, evt.y + 0.15, evt.z);
          if (isPlayingNow) soundEngine.playUpgrade();
        } else if (evt.type === 'angry') {
          const angryLabel =
            evt.eventKey === 'no_stock'
              ? tViewport.noStock
              : evt.eventKey === 'too_expensive'
                ? tViewport.tooExpensive
                : evt.eventKey === 'timeout'
                  ? tViewport.longWait
                  : evt.label ?? '';
          if (angryLabel) {
            spawnFloatingBadge(angryLabel, '#dc2626', '#fff5f5', evt.x, evt.y, evt.z);
          }
          if (isPlayingNow) soundEngine.playCustomerUnhappy();
        } else if (evt.type === 'restock' && evt.label) {
          spawnFloatingBadge(evt.label, '#0d9488', '#f0fdfa', evt.x, evt.y, evt.z, false);
        } else if (evt.type === 'vip_ticket') {
          const tickets = Number(evt.eventParams?.tickets ?? evt.amount ?? 0);
          if (tickets > 0) {
            const ticketLabel = `+${tickets} ${tickets > 1 ? tCommon.ticketPlural : tCommon.ticketSingular}`;
            spawnFloatingBadge(ticketLabel, '#d97706', '#fffbeb', evt.x, evt.y, evt.z);
            emitSparkBurst(evt.x, evt.y, evt.z, 0xfde047, 7);
            if (isPlayingNow) soundEngine.playGoldenTicket();
          }
        } else if (evt.type === 'level_up') {
          const lv = Number(evt.eventParams?.level ?? 1);
          const lvLabel = evt.eventKey === 'level_up'
            ? (curLang === 'en' ? `Level ${lv}!` : `¡Nivel ${lv}!`)
            : evt.label ?? '';
          if (lvLabel) {
            spawnFloatingBadge(lvLabel, '#7c3aed', '#fdf4ff', evt.x, evt.y, evt.z);
          }
          emitSparkBurst(evt.x, evt.y + 0.2, evt.z, 0xa855f7, 10);
          if (isPlayingNow) soundEngine.playLevelUp();
        } else if (evt.type === 'thief_alert') {
          const alertLabel =
            evt.label ?? (curLang === 'en' ? 'Heads up! Intruder!' : '¡Aguas! ¡Ladrón!');
          spawnFloatingBadge(alertLabel, '#dc2626', '#fff1f2', evt.x, evt.y, evt.z);
          emitSparkBurst(evt.x, evt.y, evt.z, 0xef4444, 5);
          if (isPlayingNow) soundEngine.playThiefAlert();
        } else if (evt.type === 'security_reward') {
          const amtText = typeof evt.amount === 'number' && evt.amount > 0
            ? `+${formatCompactCurrency(evt.amount)}`
            : '';
          let secLabel = evt.label;
          if (!secLabel) {
            if (evt.eventKey === 'thief_caught_guard') {
              secLabel =
                curLang === 'en'
                  ? `Guard stopped thief! ${amtText}`.trim()
                  : `¡El velador lo detuvo! ${amtText}`.trim();
            } else if (evt.eventKey === 'thief_caught_manual') {
              secLabel =
                curLang === 'en'
                  ? `Thief caught! ${amtText}`.trim()
                  : `¡Ladrón atrapado! ${amtText}`.trim();
            } else {
              secLabel =
                curLang === 'en'
                  ? `Bakery safe! ${amtText}`.trim()
                  : `¡Local a salvo! ${amtText}`.trim();
            }
          }
          spawnFloatingBadge(secLabel, '#0284c7', '#f0f9ff', evt.x, evt.y, evt.z);
          emitSparkBurst(evt.x, evt.y, evt.z, 0x38bdf8, 8);
          if (isPlayingNow) soundEngine.playSecurityReward();
        } else if (evt.type === 'recipe_unlock') {
          const recLabel =
            evt.label ?? (curLang === 'en' ? 'New Recipe!' : '¡Nueva receta!');
          spawnFloatingBadge(recLabel, '#d97706', '#fffbeb', evt.x, evt.y, evt.z);
          emitSparkBurst(evt.x, evt.y, evt.z, 0xfbbf24, 8);
          if (isPlayingNow) soundEngine.playRecipeUnlock();
        } else if (evt.type === 'achievement') {
          const achLabel =
            evt.label ?? (curLang === 'en' ? 'Achievement!' : '¡Logro!');
          spawnFloatingBadge(achLabel, '#7c3aed', '#faf5ff', evt.x, evt.y, evt.z);
          emitSparkBurst(evt.x, evt.y, evt.z, 0xc084fc, 8);
          if (isPlayingNow) soundEngine.playAchievementClaim();
        } else if (evt.type === 'clean_sparkle') {
          const cleanLabel = evt.label ?? '✨';
          spawnFloatingBadge(cleanLabel, '#0284c7', '#f0f9ff', evt.x, evt.y, evt.z);
          emitSparkBurst(evt.x, evt.y, evt.z, 0x38bdf8, 10);
          if (isPlayingNow) soundEngine.playCleanSparkle();
        } else if (evt.type === 'review_bubble' && evt.label) {
          const isNegative =
            evt.label.includes('❌') ||
            evt.label.includes('😕') ||
            evt.label.includes('🧹') ||
            evt.label.includes('⏳');
          spawnFloatingBadge(
            evt.label,
            isNegative ? '#b91c1c' : '#0f766e',
            isNegative ? '#fef2f2' : '#f0fdfa',
            evt.x,
            evt.y,
            evt.z,
            false,
          );
        }
      }

      // Actualizar piscina de sprites flotantes y vapor (ocultar badges flotantes al abrir cualquier modal)
      for (let i = 0; i < floatingSpritePool.length; i++) {
        const fs = floatingSpritePool[i];
        if (!fs.active) continue;
        fs.age += rawDt;
        if (fs.age >= fs.maxAge) {
          fs.active = false;
          fs.sprite.visible = false;
          fs.mat.opacity = 0;
          continue;
        }
        fs.sprite.position.y += fs.vy * rawDt;
        fs.sprite.visible = !hideFloatingOverlays;
        fs.mat.opacity = Math.max(0, 1 - fs.age / fs.maxAge);
      }

      const steamTime = now * 0.001;
      for (let i = 0; i < steamPool.length; i++) {
        const sp = steamPool[i];
        if (!sp.active) continue;
        sp.age += rawDt;
        const p = sp.age / sp.maxAge;
        if (p >= 1) {
          sp.active = false;
          sp.sprite.visible = false;
          sp.mat.opacity = 0;
          continue;
        }
        if (sp.kind === 'flour') {
          const drag = Math.max(0.25, 1 - p * 0.72);
          sp.sprite.position.y += sp.vy * drag * rawDt;
          sp.sprite.position.x += sp.vx * drag * rawDt;
          sp.sprite.position.z += sp.vz * drag * rawDt;
          sp.sprite.scale.setScalar(sp.baseScale + p * 0.42);
          const fadeIn = Math.min(1, p / 0.14);
          sp.mat.opacity = 0.62 * fadeIn * (1 - p);
        } else {
          sp.sprite.position.y += sp.vy * rawDt;
          sp.sprite.position.x +=
            (sp.vx + Math.sin(steamTime * 2.2 + sp.swaySeed) * 0.14) * rawDt;
          sp.sprite.position.z += sp.vz * rawDt;
          sp.sprite.scale.setScalar(sp.baseScale + p * 0.82);
          const fadeIn = Math.min(1, p / 0.18);
          const fadeOut = 1 - p;
          sp.mat.opacity = 0.52 * fadeIn * fadeOut;
        }
      }

      for (let i = 0; i < sparkPool.length; i++) {
        const sk = sparkPool[i];
        if (!sk.active) continue;
        sk.age += rawDt;
        const p = sk.age / sk.maxAge;
        if (p >= 1) {
          sk.active = false;
          sk.sprite.visible = false;
          sk.mat.opacity = 0;
          continue;
        }
        sk.vy -= 3.2 * rawDt;
        sk.sprite.position.x += sk.vx * rawDt;
        sk.sprite.position.y += sk.vy * rawDt;
        sk.sprite.position.z += sk.vz * rawDt;
        sk.sprite.visible = !hideFloatingOverlays;
        const scale = sk.baseScale * (1 - p * 0.65);
        sk.sprite.scale.setScalar(Math.max(0.03, scale));
        sk.mat.opacity = 1 - p;
      }

      // Actualizar estela ligera de movimiento rápido
      for (let i = 0; i < speedTrailPool.length; i++) {
        const tr = speedTrailPool[i];
        if (!tr.active) continue;
        tr.age += rawDt;
        const p = tr.age / tr.maxAge;
        if (p >= 1) {
          tr.active = false;
          tr.sprite.visible = false;
          tr.mat.opacity = 0;
          continue;
        }
        tr.sprite.position.y += 0.16 * rawDt;
        const sc = tr.baseScale * (1 + p * 0.48);
        tr.sprite.scale.set(sc * 1.15, sc * 0.72, 1);
        tr.mat.opacity = 0.3 * (1 - p);
      }

      // Actualizar billetes 3D volando en arco fluido hacia quien recoge el dinero
      for (let i = 0; i < flyingBillPool.length; i++) {
        const fb = flyingBillPool[i];
        if (!fb.active) continue;
        fb.age += rawDt;
        if (fb.age < 0) continue;
        const p = fb.age / fb.duration;
        if (p >= 1) {
          fb.active = false;
          fb.mesh.visible = false;
          continue;
        }
        fb.mesh.visible = true;
        const ease = 1 - Math.pow(1 - p, 2);
        const x = THREE.MathUtils.lerp(fb.sx, fb.tx, ease);
        const z = THREE.MathUtils.lerp(fb.sz, fb.tz, ease);
        const y = THREE.MathUtils.lerp(fb.sy, fb.ty, ease) + Math.sin(p * Math.PI) * fb.arcHeight;
        fb.mesh.position.set(x, y, z);
        fb.mesh.rotation.y += fb.spinY * rawDt;
        fb.mesh.rotation.x = Math.sin(p * Math.PI * 2) * 0.55;
        const sc = p > 0.78 ? THREE.MathUtils.lerp(1.05, 0.25, (p - 0.78) / 0.22) : 1.05;
        fb.mesh.scale.setScalar(sc);
      }

      // Actualizar shaders volumétricos Next-Gen (God Rays, Fuego del horno y partículas 3D instanciadas)
      const fxTime = now * 0.001;
      for (let i = 0; i < godRayMaterials.length; i++) {
        godRayMaterials[i].uniforms.uTime.value = fxTime;
      }
      ovenVolFireMat.uniforms.uTime.value = fxTime;
      ovenVolFireMat.uniforms.uIntensity.value =
        _ovenBusyFlags[0] || _ovenBusyFlags[1] || _ovenBusyFlags[2] || _ovenBusyFlags[3]
          ? 1.15 + Math.sin(fxTime * 7.5) * 0.16
          : 0.45 + Math.sin(fxTime * 4.2) * 0.08;
      ovenGlowLight.intensity =
        2.1 + Math.sin(fxTime * 9.5) * 0.35 + Math.cos(fxTime * 15.2) * 0.18;

      if (nextGenMotesMesh.visible) {
        for (let i = 0; i < NEXTGEN_MOTE_COUNT; i++) {
          const isEmber = i < 22;
          const bx = moteSeeds[i * 5 + 0];
          const by = moteSeeds[i * 5 + 1];
          const bz = moteSeeds[i * 5 + 2];
          const spd = moteSeeds[i * 5 + 3];
          const ph = moteSeeds[i * 5 + 4];
          const cyc = (fxTime * spd * (isEmber ? 0.55 : 0.16) + ph) % 1;
          const mx = bx + Math.sin(fxTime * (isEmber ? 2.8 : 0.85) + ph) * (isEmber ? 0.28 : 0.55);
          const my = isEmber ? 0.95 + cyc * 2.85 : 0.65 + ((by + fxTime * 0.14 * spd) % 3.8);
          const mz = bz + Math.cos(fxTime * (isEmber ? 2.4 : 0.72) + ph) * (isEmber ? 0.24 : 0.48);
          const sc = isEmber
            ? Math.sin(cyc * Math.PI) * 1.15
            : 0.55 + 0.45 * Math.sin(fxTime * 1.6 + ph);
          _moteDummy.position.set(mx, my, mz);
          _moteDummy.rotation.set(fxTime * spd, fxTime * 0.7 + ph, ph);
          _moteDummy.scale.setScalar(Math.max(0.01, sc));
          _moteDummy.updateMatrix();
          nextGenMotesMesh.setMatrixAt(i, _moteDummy.matrix);
        }
        nextGenMotesMesh.instanceMatrix.needsUpdate = true;
      }

      // Sincronizar HUD de React a ~10Hz para mantener UI fresca sin re-renderizar a 60fps
      hudSyncAccum += rawDt;
      if (hudSyncAccum >= 0.1) {
        hudSyncAccum = 0;
        onSyncHudRef.current();
      }

      if (postPipeline && graphicsSettingsRef.current.quality === 'high') {
        const camMotion = Math.min(1, _prevCamPosForMotion.distanceTo(activeCamera.position) * 2.2);
        _prevCamPosForMotion.copy(activeCamera.position);
        postPipeline.setActiveCamera(activeCamera);
        postPipeline.setDofActive(hasModalOpenRef.current, activeCamera === fpCamera ? 4.5 : 15.5);
        postPipeline.updateUniforms(fxTime, camMotion);
        postPipeline.render();
      } else {
        renderer.render(scene, activeCamera);
      }
      if (!didNotifyReady) {
        didNotifyReady = true;
        onReadyRef.current?.();
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    let didNotifyReady = false;
    if (isSoftwareGl) {
      renderer.render(scene, camera);
      didNotifyReady = true;
      onReadyRef.current?.();
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      applyGraphicsSettingsRef.current = null;
      unsubscribeViewportLifecycle();
      window.removeEventListener('keydown', onFpKeyDown);
      window.removeEventListener('keyup', onFpKeyUp);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointercancel', onPointerCancel);
      renderer.domElement.removeEventListener('lostpointercapture', onPointerCancel);
      renderer.domElement.removeEventListener('touchstart', onTouchShield);
      renderer.domElement.removeEventListener('touchmove', onTouchShield);
      renderer.domElement.removeEventListener('wheel', onCanvasWheel);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      if (keyLight.shadow.map) {
        keyLight.shadow.map.dispose();
        keyLight.shadow.map = null;
      }
      controls.dispose();
      titlePedestrians.forEach((tp) => {
        disposeCustomerRig(tp.rig);
        scene.remove(tp.rig.group);
      });
      customerRigs.forEach((rig) => {
        disposeCustomerRig(rig);
        scene.remove(rig.group);
      });
      customerRigs.clear();
      deliveryPool.forEach((rig) => {
        disposeDeliveryRiderRig(rig);
        scene.remove(rig.group);
      });
      floatingSpritePool.forEach((fs) => {
        scene.remove(fs.sprite);
        fs.mat.dispose();
      });
      floatingBadgeTexCache.forEach((tex) => tex.dispose());
      floatingBadgeTexCache.clear();
      REACTION_KINDS.forEach((kind) => {
        reactionMaterials[kind].dispose();
        reactionTextures[kind].dispose();
      });
      gridTileGeo.dispose();
      gridTileMat.dispose();
      selectionRingGeo.dispose();
      selectionRingMat.dispose();
      steamPool.forEach((sp) => sp.mat.dispose());
      steamTex.dispose();
      speedTrailPool.forEach((tr) => tr.mat.dispose());
      allWorldCues.forEach((cue) => {
        scene.remove(cue.sprite);
        cue.mat.dispose();
        cue.tex.dispose();
      });
      billGeo.dispose();
      billBandGeo.dispose();
      coinGeo.dispose();
      cashHitGeo.dispose();
      billGreenMat.dispose();
      billBandMat.dispose();
      coinGoldMat.dispose();
      cashHitMat.dispose();
      messClothGeo.dispose();
      messCupGeo.dispose();
      messCrumbGeo.dispose();
      messClothMat.dispose();
      messCupMat.dispose();
      messCrumbMat.dispose();
      sparkPool.forEach((sk) => sk.mat.dispose());
      sparkTex.dispose();
      weatherGeo.dispose();
      weatherMat.dispose();
      weatherTex.dispose();
      perfectRingGeo.dispose();
      perfectRingMat.dispose();
      perfectStarGeo.dispose();
      perfectStarMat.dispose();
      guidedArrowMat.dispose();
      guidedRingMat.dispose();
      guidedConeGeo.dispose();
      guidedStemGeo.dispose();
      guidedRingGeo.dispose();
      floorTexCache.forEach((tex) => tex.dispose());
      floorTexCache.clear();
      clonedDisplayMeshes.clear();
      godRayGeo.dispose();
      godRayMaterials.forEach((mat) => mat.dispose());
      ovenVolFireGeo.dispose();
      ovenVolFireMat.dispose();
      moteGeo.dispose();
      moteMat.dispose();
      postPipeline?.dispose();
      // Liberar todas las mallas, geometrías, materiales y texturas del mundo 3D (incluidos clones movibles)
      disposeObject3DTree(scene);
      world.movableClickTargets.length = 0;
      world.shopItemClickTargets.length = 0;
      scene.environment = null;
      scene.fog = null;
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [simRef]);

  return (
    <div className="relative h-full w-full overflow-hidden">
      <div ref={mountRef} className="h-full w-full cursor-grab active:cursor-grabbing" />
      {contextLost && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#f3e6d3]/95 text-[#2b1d14]">
          <div className="rounded-xl border border-[#785230]/25 bg-[#fdf8f0] px-6 py-4 text-center shadow-lg">
            <p className="font-display text-lg font-semibold">
              {UI_TEXT[lang].viewport.contextLostTitle}
            </p>
            <p className="mt-1 text-sm text-[#6b4f3a]">
              {UI_TEXT[lang].viewport.contextLostBody}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
