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
import { BakerySimulation } from '../game/BakerySimulation';
import { getWorldCityByCode, WeatherKind } from '../data/worldCities';
import { getProductText, Language, UI_TEXT } from '../i18n/translations';
import {
  CoreProductId,
  DEFAULT_SHOP_ITEM_PLACEMENTS,
  GamePhase,
  getBakeryExpansionMetrics,
  PlacementValidationReason,
  ProductId,
  SHOP_ITEMS_CATALOG,
  ShopItemId,
  StationId,
} from '../types/bakery';
import { buildBakeryWorld, createCustomerRig, CustomerRig } from './bakeryModels';
import { createFloatingBadgeTexture } from './proceduralTextures';

export interface BakeryCameraHandle {
  rotateBy: (radians: number) => void;
  zoomBy: (factor: number) => void;
  resetView: () => void;
}

export interface ViewportMoneyEvent {
  amount: number;
  screenX: number;
  screenY: number;
  kind: 'sale' | 'tip';
}

export interface PlacementDraft {
  itemId: ShopItemId;
  gx: number;
  gz: number;
  rotSteps: number;
}

interface BakeryViewportProps {
  simRef: React.MutableRefObject<BakerySimulation>;
  phase: GamePhase;
  lang: Language;
  placementDraft: PlacementDraft | null;
  onSyncHud: () => void;
  onSelectStation: (station: StationId) => void;
  onSelectPlacedItem: (itemId: ShopItemId) => void;
  onPlacementCellPick: (gx: number, gz: number) => void;
  onMoneyEvent?: (evt: ViewportMoneyEvent) => void;
  cameraRef: React.RefObject<BakeryCameraHandle | null>;
}

interface FloatingSprite {
  sprite: THREE.Sprite;
  age: number;
  maxAge: number;
  vy: number;
  tex: THREE.Texture;
}

interface SteamPuff {
  sprite: THREE.Sprite;
  mat: THREE.SpriteMaterial;
  active: boolean;
  age: number;
  maxAge: number;
  vy: number;
  vx: number;
  vz: number;
  baseScale: number;
  swaySeed: number;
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

const DEFAULT_ISO_POS = new THREE.Vector3(13.5, 11.5, 13.5);
const DEFAULT_TARGET = new THREE.Vector3(0, 0.7, 0.3);
const TITLE_TARGET = new THREE.Vector3(0, 1.3, 1.35);
const ALL_SHOP_ITEM_IDS: ShopItemId[] = SHOP_ITEMS_CATALOG.map((item) => item.id);
const MAX_GRID_CELLS = 280;
const _offsetVec = new THREE.Vector3();
const _targetColor = new THREE.Color();
const _whiteColor = new THREE.Color(0xffffff);
const _projVec = new THREE.Vector3();
const _hsl = { h: 0, s: 0, l: 0 };
const _gridPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.085);
const _planeHit = new THREE.Vector3();
const _gridDummy = new THREE.Object3D();
const _gridColorFree = new THREE.Color(0x34d399);
const _gridColorHover = new THREE.Color(0xfbbf24);
const _gridColorSelected = new THREE.Color(0x10b981);
const _gridColorBlocked = new THREE.Color(0xf87171);

function dampAngle(current: number, target: number, lambda: number, dt: number): number {
  let diff = (target - current) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * (1 - Math.exp(-lambda * dt));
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

export const BakeryViewport: React.FC<BakeryViewportProps> = ({
  simRef,
  phase,
  lang,
  placementDraft,
  onSyncHud,
  onSelectStation,
  onSelectPlacedItem,
  onPlacementCellPick,
  onMoneyEvent,
  cameraRef,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const phaseRef = useRef<GamePhase>(phase);
  const langRef = useRef<Language>(lang);
  const placementDraftRef = useRef<PlacementDraft | null>(placementDraft);
  const onSyncHudRef = useRef(onSyncHud);
  const onSelectStationRef = useRef(onSelectStation);
  const onSelectPlacedItemRef = useRef(onSelectPlacedItem);
  const onPlacementCellPickRef = useRef(onPlacementCellPick);
  const onMoneyEventRef = useRef(onMoneyEvent);
  const [contextLost, setContextLost] = useState(false);

  phaseRef.current = phase;
  langRef.current = lang;
  placementDraftRef.current = placementDraft;
  onSyncHudRef.current = onSyncHud;
  onSelectStationRef.current = onSelectStation;
  onSelectPlacedItemRef.current = onSelectPlacedItem;
  onPlacementCellPickRef.current = onPlacementCellPick;
  onMoneyEventRef.current = onMoneyEvent;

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
    renderer.toneMappingExposure = 1.18;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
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

    // 3. Escena cálida + niebla de horizonte + RoomEnvironment PBR
    const scene = new THREE.Scene();
    const bgHex = 0xe8d9c5;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.017);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envScene = new RoomEnvironment();
    const envRT = pmremGenerator.fromScene(envScene, 0.04);
    scene.environment = envRT.texture;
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

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(DEFAULT_TARGET);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.enableRotate = true;
    controls.enableZoom = true;
    controls.enablePan = true;
    controls.minZoom = 0.65;
    controls.maxZoom = 2.15;
    controls.minPolarAngle = 0.35;
    controls.maxPolarAngle = Math.PI / 2.25;
    controls.update();

    let titleOrbitPauseTimer = 0;
    const savedIsoPos = DEFAULT_ISO_POS.clone();
    const savedIsoTarget = DEFAULT_TARGET.clone();
    let savedIsoZoom = 1.0;
    let wasPlacementActive = false;
    let restoringFromPlacement = false;

    controls.addEventListener('start', () => {
      camTransitionRef.current.active = false;
      camTransitionRef.current.resetToDefault = false;
      camTransitionRef.current.desiredAzimuthDelta = 0;
      camTransitionRef.current.desiredZoom = null;
      restoringFromPlacement = false;
      if (phaseRef.current === 'title' || phaseRef.current === 'intro') {
        titleOrbitPauseTimer = 2.4;
      }
    });

    // 5. Iluminación rica: luz exterior diurna fresca con sombras suaves frente a luz interior cálida dorada
    const hemiLight = new THREE.HemisphereLight(0xdcf0ff, 0xa8784e, 0.86);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff3d8, 2.05);
    keyLight.position.set(11.5, 16.5, 9.5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 42;
    const d = 11.5;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.radius = 3.5;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.024;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xcdeaff, 0.72);
    rimLight.position.set(-10, 8.5, -10);
    scene.add(rimLight);

    // Luz cálida ambiental interior (contraste acogedor respecto a la calle soleada)
    const interiorWarmLight = new THREE.PointLight(0xffc069, 2.35, 11.5, 1.75);
    interiorWarmLight.position.set(0.2, 3.0, 0.6);
    scene.add(interiorWarmLight);

    // Luz focal cálida sobre las vitrinas iluminadas de pan
    const vitrineGlowLight = new THREE.PointLight(0xffd780, 1.65, 6.8, 2);
    vitrineGlowLight.position.set(-0.6, 2.0, 0.9);
    scene.add(vitrineGlowLight);

    const ovenGlowLight = new THREE.PointLight(0xff7f24, 1.95, 8.5, 2);
    ovenGlowLight.position.set(-2.0, 1.65, -2.2);
    scene.add(ovenGlowLight);

    // 6. Construir mundo 3D de la panadería
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const world = buildBakeryWorld(scene, maxAniso, isSoftwareGl);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // 7. Mapas de entidades dinámicas (clientes, sprites flotantes, piscina de vapor)
    const customerRigs = new Map<string, CustomerRig>();
    const floatingSprites: FloatingSprite[] = [];
    const steamTex = createSteamPuffTexture();
    const STEAM_POOL_SIZE = 28;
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

    function emitOvenSteam(ovenIndex: number) {
      const slot = steamPool[steamCursor];
      steamCursor = (steamCursor + 1) % STEAM_POOL_SIZE;
      const baseX = ovenIndex === 0 ? -3.2 : -0.7;
      const isChimney = Math.random() < 0.65;
      const x = baseX + (Math.random() - 0.5) * 0.34;
      const y = isChimney ? 2.55 : 1.55;
      const z = isChimney ? -3.32 + (Math.random() - 0.5) * 0.16 : -2.62 + (Math.random() - 0.5) * 0.14;

      slot.active = true;
      slot.age = 0;
      slot.maxAge = 1.45 + Math.random() * 0.55;
      slot.vy = 0.72 + Math.random() * 0.3;
      slot.vx = (Math.random() - 0.5) * 0.22;
      slot.vz = (isChimney ? -0.05 : 0.14) + (Math.random() - 0.5) * 0.12;
      slot.baseScale = isChimney ? 0.44 : 0.36;
      slot.swaySeed = Math.random() * Math.PI * 2;
      slot.sprite.position.set(x, y, z);
      slot.sprite.scale.setScalar(slot.baseScale);
      slot.mat.opacity = 0;
      slot.sprite.visible = true;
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
      itemId: ShopItemId,
    ): PlacementValidationReason => {
      const sim = simRef.current;
      const key = `${sim.placementVersion}:${sim.level}:${itemId}`;
      if (cachedGridValidityKey !== key) {
        cachedGridValidityKey = key;
        cachedGridValidity.clear();
        const metrics = getBakeryExpansionMetrics(sim.level);
        for (let z = metrics.minGz; z <= metrics.maxGz; z++) {
          for (let x = metrics.minGx; x <= metrics.maxGx; x++) {
            cachedGridValidity.set(`${x},${z}`, sim.validatePlacementCell(x, z, itemId));
          }
        }
      }
      return cachedGridValidity.get(`${gx},${gz}`) ?? 'out_of_bounds';
    };

    // Raycasting para seleccionar estaciones, objetos colocados y celdas de cuadrícula
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const updateNdcFromEvent = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      const draft = placementDraftRef.current;
      if (!draft || phaseRef.current !== 'playing') {
        hoveredCell.active = false;
        return;
      }
      const ts = performance.now();
      if (ts - lastHoverTs < 30) return;
      lastHoverTs = ts;

      updateNdcFromEvent(e);
      raycaster.setFromCamera(pointerNdc, camera);
      if (raycaster.ray.intersectPlane(_gridPlane, _planeHit)) {
        const gx = Math.round(_planeHit.x);
        const gz = Math.round(_planeHit.z);
        const metrics = getBakeryExpansionMetrics(simRef.current.level);
        if (
          gx >= metrics.minGx &&
          gx <= metrics.maxGx &&
          gz >= metrics.minGz &&
          gz <= metrics.maxGz
        ) {
          hoveredCell.gx = gx;
          hoveredCell.gz = gz;
          hoveredCell.active = true;
          return;
        }
      }
      hoveredCell.active = false;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (phaseRef.current !== 'playing') return;
      const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (moved > 8) return; // Fue un arrastre de cámara

      updateNdcFromEvent(e);
      raycaster.setFromCamera(pointerNdc, camera);

      const draft = placementDraftRef.current;
      if (draft) {
        if (raycaster.ray.intersectPlane(_gridPlane, _planeHit)) {
          const gx = Math.round(_planeHit.x);
          const gz = Math.round(_planeHit.z);
          const reason = getCachedCellValidity(gx, gz, draft.itemId);
          if (reason === 'ok' || reason === 'blocks_path') {
            onPlacementCellPickRef.current(gx, gz);
          }
        }
        return;
      }

      // 1) Comprobar si el jugador tocó un objeto/máquina/adorno 3D ya colocado
      const visibleShopRoots = world.shopItemClickTargets.filter((obj) => obj.visible);
      if (visibleShopRoots.length > 0) {
        const shopHits = raycaster.intersectObjects(visibleShopRoots, true);
        if (shopHits.length > 0) {
          const itemId = shopHits[0].object.userData.shopItemId as ShopItemId | undefined;
          if (itemId && simRef.current.ownedShopItems.has(itemId)) {
            onSelectPlacedItemRef.current(itemId);
            return;
          }
        }
      }

      // 2) Comprobar estaciones fijas (horno, vitrina, caja, harina, mesas)
      const hits = raycaster.intersectObjects(world.clickTargets, true);
      if (hits.length > 0) {
        const station = hits[0].object.userData.station as StationId | undefined;
        if (station) {
          onSelectStationRef.current(station);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // Resize listener
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      const asp = w / h;
      camera.left = (-frustumSize * asp) / 2;
      camera.right = (frustumSize * asp) / 2;
      camera.top = frustumSize / 2;
      camera.bottom = -frustumSize / 2;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // 8. Loop principal 60fps + afterDraw para SwiftShader
    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let hudSyncAccum = 0;
    let steamAccum0 = 0;
    let steamAccum1 = 0;
    let prevPhase: GamePhase = phaseRef.current;
    let curExtraHalfW = -1;
    let curExtraBackZ = -1;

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

    function spawnFloatingBadge(text: string, bg: string, fg: string, x: number, y: number, z: number) {
      const tex = createFloatingBadgeTexture(text, bg, fg);
      const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
      const sprite = new THREE.Sprite(mat);
      sprite.position.set(x, y, z);
      sprite.scale.set(1.35, 0.52, 1);
      sprite.renderOrder = 20;
      scene.add(sprite);
      floatingSprites.push({ sprite, age: 0, maxAge: 1.5, vy: 0.9, tex });
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const rawDt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const sim = simRef.current;
      const curPhase = phaseRef.current;

      if (
        (prevPhase === 'title' || prevPhase === 'intro') &&
        curPhase === 'playing'
      ) {
        camTransitionRef.current.active = true;
        camTransitionRef.current.resetToDefault = true;
        camTransitionRef.current.desiredAzimuthDelta = 0;
        camTransitionRef.current.desiredZoom = 1.0;
      }
      prevPhase = curPhase;

      // Ocultar siempre el letrero 3D sobre el techo para evitar doble título con la placa tipográfica
      world.title3DGroup.visible = false;

      // Avanzar simulación solo cuando estamos jugando
      if (curPhase === 'playing') {
        sim.update(rawDt);
      } else if (curPhase === 'title' || curPhase === 'intro') {
        if (titleOrbitPauseTimer > 0) {
          titleOrbitPauseTimer = Math.max(0, titleOrbitPauseTimer - rawDt);
        } else {
          // Órbita suave y encuadre equilibrado para mostrar panadería, vecinos y calle viva
          controls.target.x = THREE.MathUtils.damp(controls.target.x, TITLE_TARGET.x, 4.5, rawDt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, TITLE_TARGET.y, 4.5, rawDt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, TITLE_TARGET.z, 4.5, rawDt);
          camera.zoom = THREE.MathUtils.damp(camera.zoom, curPhase === 'title' ? 0.92 : 0.86, 4.5, rawDt);
          camera.updateProjectionMatrix();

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

      // Peatones ambientales paseando suavemente por las aceras en la pantalla de portada
      const showTitleWalkers = curPhase === 'title';
      const nowSec = now * 0.001;
      for (let i = 0; i < titlePedestrians.length; i++) {
        const tp = titlePedestrians[i];
        tp.rig.group.visible = showTitleWalkers;
        if (!showTitleWalkers) continue;

        const isPaused = tp.pauseTimer > 0;
        tp.rig.walkAmp = THREE.MathUtils.damp(tp.rig.walkAmp, isPaused ? 0 : 1, 9, rawDt);

        if (isPaused) {
          tp.pauseTimer -= rawDt;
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
        } else {
          tp.x += tp.dir * tp.speed * rawDt;
          tp.walkPhase += rawDt * (tp.speed * 5.8);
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
      }

      // Transición de cámara cenital para el modo colocación en cuadrícula
      const activeDraft = curPhase === 'playing' ? placementDraftRef.current : null;
      const isPlacementActive = activeDraft !== null;
      const expMetrics = getBakeryExpansionMetrics(sim.level);

      // Expansión progresiva suave del local 3D según nivel actual
      if (curExtraHalfW < 0) {
        curExtraHalfW = expMetrics.extraHalfW;
        curExtraBackZ = expMetrics.extraBackZ;
        world.updateExpansion(curExtraHalfW, curExtraBackZ);
      } else {
        const nextW = THREE.MathUtils.damp(curExtraHalfW, expMetrics.extraHalfW, 4.5, rawDt);
        const nextD = THREE.MathUtils.damp(curExtraBackZ, expMetrics.extraBackZ, 4.5, rawDt);
        if (Math.abs(nextW - curExtraHalfW) > 0.0005 || Math.abs(nextD - curExtraBackZ) > 0.0005) {
          curExtraHalfW = nextW;
          curExtraBackZ = nextD;
          world.updateExpansion(curExtraHalfW, curExtraBackZ);
        }
      }

      if (isPlacementActive && !wasPlacementActive) {
        savedIsoPos.copy(camera.position);
        savedIsoTarget.copy(controls.target);
        savedIsoZoom = camera.zoom;
        camTransitionRef.current.active = false;
        restoringFromPlacement = false;
        controls.enableRotate = false;
        controls.minPolarAngle = 0.01;
      } else if (!isPlacementActive && wasPlacementActive) {
        restoringFromPlacement = true;
        controls.enableRotate = true;
        controls.minPolarAngle = 0.35;
        hoveredCell.active = false;
      }
      wasPlacementActive = isPlacementActive;

      if (isPlacementActive) {
        const topTargetZ = expMetrics.centerZ;
        const topCamZ = topTargetZ + 0.14;
        const desiredTopZoom = THREE.MathUtils.clamp(
          11.8 / Math.max(expMetrics.floorWidth * 0.62, expMetrics.floorDepth + 1.8),
          0.62,
          0.98,
        );
        camera.position.x = THREE.MathUtils.damp(camera.position.x, 0, 7.5, rawDt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, 22, 7.5, rawDt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, topCamZ, 7.5, rawDt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, 0, 7.5, rawDt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, 0.1, 7.5, rawDt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, topTargetZ, 7.5, rawDt);
        camera.zoom = THREE.MathUtils.damp(camera.zoom, desiredTopZoom, 7.5, rawDt);
        camera.updateProjectionMatrix();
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
          restoringFromPlacement = false;
        }
      }

      // Transiciones suaves de cámara desde controles HUD/teclado
      const ct = camTransitionRef.current;
      if (ct.active && !isPlacementActive && curPhase !== 'title' && curPhase !== 'intro') {
        if (ct.resetToDefault) {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, DEFAULT_ISO_POS.x, 7, rawDt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, DEFAULT_ISO_POS.y, 7, rawDt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, DEFAULT_ISO_POS.z, 7, rawDt);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, DEFAULT_TARGET.x, 7, rawDt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, DEFAULT_TARGET.y, 7, rawDt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, DEFAULT_TARGET.z, 7, rawDt);
          camera.zoom = THREE.MathUtils.damp(camera.zoom, 1.0, 7, rawDt);
          camera.updateProjectionMatrix();
          if (
            camera.position.distanceTo(DEFAULT_ISO_POS) < 0.05 &&
            Math.abs(camera.zoom - 1.0) < 0.01
          ) {
            ct.active = false;
            ct.resetToDefault = false;
          }
        } else {
          if (Math.abs(ct.desiredAzimuthDelta) > 0.002) {
            const step = THREE.MathUtils.damp(0, ct.desiredAzimuthDelta, 8, rawDt);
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
            camera.zoom = THREE.MathUtils.damp(camera.zoom, ct.desiredZoom, 8, rawDt);
            camera.updateProjectionMatrix();
            if (Math.abs(camera.zoom - ct.desiredZoom) < 0.005) {
              ct.desiredZoom = null;
            }
          }
          if (Math.abs(ct.desiredAzimuthDelta) <= 0.002 && ct.desiredZoom === null) {
            ct.active = false;
          }
        }
      }

      // Limitar paneo de OrbitControls dentro del vecindario expandido
      if (curPhase !== 'title' && !isPlacementActive) {
        const panX = 4.5 + Math.max(0, curExtraHalfW);
        const panMinZ = -3.5 - Math.max(0, curExtraBackZ);
        controls.target.x = THREE.MathUtils.clamp(controls.target.x, -panX, panX);
        controls.target.z = THREE.MathUtils.clamp(controls.target.z, panMinZ, 5.2);
        controls.target.y = THREE.MathUtils.clamp(controls.target.y, 0.2, 1.9);
      }
      controls.update();

      // Actualizar visibilidad y colores de la cuadrícula de colocación sobre el suelo
      if (isPlacementActive && activeDraft) {
        gridMesh.visible = true;
        let idx = 0;
        for (let gz = expMetrics.minGz; gz <= expMetrics.maxGz; gz++) {
          for (let gx = expMetrics.minGx; gx <= expMetrics.maxGx; gx++) {
            if (idx >= MAX_GRID_CELLS) break;
            _gridDummy.position.set(gx, 0.085, gz);
            _gridDummy.rotation.set(0, 0, 0);
            _gridDummy.scale.set(1, 1, 1);
            _gridDummy.updateMatrix();
            gridMesh.setMatrixAt(idx, _gridDummy.matrix);

            const isSelected = gx === activeDraft.gx && gz === activeDraft.gz;
            const reason = getCachedCellValidity(gx, gz, activeDraft.itemId);
            const isHovered = hoveredCell.active && hoveredCell.gx === gx && hoveredCell.gz === gz;

            if (isSelected) {
              gridMesh.setColorAt(idx, reason === 'ok' ? _gridColorSelected : _gridColorBlocked);
            } else if (reason !== 'ok') {
              gridMesh.setColorAt(idx, _gridColorBlocked);
            } else if (isHovered) {
              gridMesh.setColorAt(idx, _gridColorHover);
            } else {
              gridMesh.setColorAt(idx, _gridColorFree);
            }
            idx++;
          }
        }
        gridMesh.count = idx;
        gridMesh.instanceMatrix.needsUpdate = true;
        if (gridMesh.instanceColor) {
          gridMesh.instanceColor.needsUpdate = true;
        }
        const draftReason = getCachedCellValidity(
          activeDraft.gx,
          activeDraft.gz,
          activeDraft.itemId,
        );
        selectionRingMat.color.setHex(draftReason === 'ok' ? 0xfef08a : 0xef4444);
        selectionRing.visible = true;
        selectionRing.position.set(activeDraft.gx, 0.1, activeDraft.gz);
        const ringPulse = 1 + Math.sin(nowSec * 5.5) * 0.05;
        selectionRing.scale.set(ringPulse, 1, ringPulse);
      } else {
        gridMesh.visible = false;
        selectionRing.visible = false;
      }

      // Sincronizar visuales 3D con el estado de BakerySimulation
      // 0) Tema visual y clima local del país actual (fachadas, cielo, niebla, follaje)
      const cityTheme = getWorldCityByCode(sim.currentCountryCode).theme3D;
      const isInitialCountry = lastImmediateCountry === '';
      const blend = isInitialCountry ? 1 : 1 - Math.exp(-3.2 * rawDt);
      if (isInitialCountry) {
        lastImmediateCountry = sim.currentCountryCode;
      }

      if (scene.background instanceof THREE.Color) {
        setLivelyColor(_targetColor, cityTheme.skyHex, 0.14, 0.02);
        scene.background.lerp(_targetColor, blend);
      }
      if (scene.fog instanceof THREE.FogExp2) {
        setLivelyColor(_targetColor, cityTheme.skyHex, 0.14, 0.02);
        scene.fog.color.lerp(_targetColor, blend);
        scene.fog.density = THREE.MathUtils.lerp(scene.fog.density, cityTheme.fogDensity * 0.9, blend);
      }
      setLivelyColor(_targetColor, cityTheme.plasterHex, 0.08, 0.02);
      world.plasterMat.color.lerp(_targetColor, blend);
      // Mantener la textura de ladrillo artesanal viva y luminosa mezclando suavemente el tinte regional
      setLivelyColor(_targetColor, cityTheme.brickHex, 0.18, 0.08);
      _targetColor.lerp(_whiteColor, 0.52);
      world.brickMat.color.lerp(_targetColor, blend);
      setLivelyColor(_targetColor, cityTheme.roofMainHex, 0.22, 0.03);
      world.pastelRoofMat.color.lerp(_targetColor, blend);
      setLivelyColor(_targetColor, cityTheme.roofAltHex, 0.16, 0.03);
      world.pastelSlateRoofMat.color.lerp(_targetColor, blend);
      setLivelyColor(_targetColor, cityTheme.foliageHex, 0.24, 0.04);
      world.treeCrownMat.color.lerp(_targetColor, blend);
      for (let mIdx = 0; mIdx < world.neighborWallMats.length; mIdx++) {
        setLivelyColor(
          _targetColor,
          cityTheme.neighborWalls[mIdx % cityTheme.neighborWalls.length],
          0.22,
          0.02,
        );
        world.neighborWallMats[mIdx].color.lerp(_targetColor, blend);
      }
      setLivelyColor(_targetColor, cityTheme.sunHex, 0.1, 0.01);
      keyLight.color.lerp(_targetColor, blend);
      keyLight.intensity = THREE.MathUtils.lerp(
        keyLight.intensity,
        Math.min(2.25, cityTheme.sunIntensity * 1.12),
        blend,
      );
      setLivelyColor(_targetColor, cityTheme.hemiSkyHex, 0.14, 0.02);
      hemiLight.color.lerp(_targetColor, blend);
      setLivelyColor(_targetColor, cityTheme.hemiGroundHex, 0.16, 0.04);
      hemiLight.groundColor.lerp(_targetColor, blend);

      if (activeWeather !== cityTheme.weather) {
        activeWeather = cityTheme.weather;
        weatherPoints.visible = activeWeather !== 'clear';
        if (activeWeather === 'petals') {
          weatherMat.color.setHex(0xffc2d4);
          weatherMat.size = 0.28;
          weatherMat.opacity = 0.85;
        } else if (activeWeather === 'snow') {
          weatherMat.color.setHex(0xffffff);
          weatherMat.size = 0.26;
          weatherMat.opacity = 0.82;
        } else if (activeWeather === 'rain') {
          weatherMat.color.setHex(0xa8cbe8);
          weatherMat.size = 0.22;
          weatherMat.opacity = 0.65;
        } else if (activeWeather === 'golden') {
          weatherMat.color.setHex(0xffe18d);
          weatherMat.size = 0.22;
          weatherMat.opacity = 0.55;
        }
      }

      if (weatherPoints.visible) {
        const posAttr = weatherGeo.getAttribute('position') as THREE.BufferAttribute;
        const arr = posAttr.array as Float32Array;
        const timeSec = now * 0.001;
        for (let i = 0; i < WEATHER_COUNT; i++) {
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

      // A) Hornos y brasas
      const oven0Busy = sim.activeBatches.some((b) => b.ovenIndex === 0);
      const oven1Busy = sim.activeBatches.some((b) => b.ovenIndex === 1);
      const pulse = 0.8 + Math.sin(now * 0.008) * 0.25;
      world.ovenEmbers[0].emissiveIntensity = oven0Busy ? 1.75 * pulse : 0.28;
      world.ovenEmbers[1].emissiveIntensity = oven1Busy ? 1.75 * pulse : 0.28;
      ovenGlowLight.intensity = oven0Busy || oven1Busy ? 2.45 * pulse : 0.75;

      world.ovenUpperDecks.forEach((deck) => {
        deck.visible = sim.upgrades.ovenSpeed >= 2;
      });

      // Vapor blanco suave saliendo de cada horno activo mientras hornea un lote
      if (phaseRef.current === 'playing' && sim.speed > 0) {
        const steamStep = rawDt * Math.min(2.0, 0.8 + sim.speed * 0.4);
        if (oven0Busy) {
          steamAccum0 += steamStep;
          if (steamAccum0 >= 0.22) {
            steamAccum0 = 0;
            emitOvenSteam(0);
          }
        }
        if (oven1Busy) {
          steamAccum1 += steamStep;
          if (steamAccum1 >= 0.22) {
            steamAccum1 = 0;
            emitOvenSteam(1);
          }
        }
      } else if (curPhase === 'title') {
        // Vapor acogedor y espaciado en la portada para dar vida al horno
        titleSteamAccum += rawDt;
        if (titleSteamAccum >= 0.78) {
          titleSteamAccum = 0;
          emitOvenSteam(0);
        }
      }

      // B) Panes visibles en vitrinas según stock real
      (Object.keys(world.displayBreadMeshes) as CoreProductId[]).forEach((pid) => {
        const meshes = world.displayBreadMeshes[pid];
        const stock = sim.products[pid].unlocked ? sim.products[pid].stock : 0;
        const ratio = stock / Math.max(1, sim.getMaxStockPerProduct());
        const visibleCount = stock === 0 ? 0 : Math.max(1, Math.ceil(ratio * meshes.length));
        meshes.forEach((m, idx) => {
          m.visible = idx < visibleCount;
        });
      });

      // C) Sacos de harina visibles según harinaKg
      const sackRatio = sim.flourKg / Math.max(1, sim.maxFlourKg);
      const visibleSacks =
        sim.flourKg <= 0 ? 0 : Math.max(1, Math.ceil(sackRatio * world.flourSackMeshes.length));
      world.flourSackMeshes.forEach((s, idx) => {
        s.visible = idx < visibleSacks;
      });

      // D) Cartel luminoso Abierto / Cerrado y parpadeo cálido suave de marquesina
      const openHex = sim.isOpen ? 0x16b97c : 0xe54842;
      world.openSignMat.color.setHex(openHex);
      world.openSignMat.emissive.setHex(openHex);
      world.marqueeBulbMat.emissiveIntensity = 1.48 + Math.sin(nowSec * 3.4) * 0.22;
      interiorWarmLight.intensity = sim.isOpen ? 2.35 : 1.35;
      vitrineGlowLight.intensity = sim.isOpen ? 1.65 : 0.85;

      // E) Mesas café adicionales y decoraciones 3D de Tienda Dorada
      world.extraTables.forEach((tbl, idx) => {
        tbl.visible = sim.upgrades.cafeSeating >= idx + 2;
      });
      world.decorFloralArch.visible = sim.unlockedRewards.has('decorFloralArch');
      world.decorBrassLamp.visible = sim.unlockedRewards.has('decorBrassLamp');
      world.decorGoldenMonument.visible = sim.unlockedRewards.has('decorGoldenMonument');

      // E2) Todos los objetos, adornos y maquinaria 3D de la Tienda sincronizados en cuadrícula
      for (let i = 0; i < ALL_SHOP_ITEM_IDS.length; i++) {
        const id = ALL_SHOP_ITEM_IDS[i];
        const grp = world.shopItemGroups[id];
        const isDraftItem = activeDraft !== null && activeDraft.itemId === id;
        const isOwned = sim.ownedShopItems.has(id);
        grp.visible = isOwned || isDraftItem;
        if (!grp.visible) continue;

        const tf = isDraftItem
          ? activeDraft
          : sim.placedItems[id] ?? DEFAULT_SHOP_ITEM_PLACEMENTS[id];
        const liftY = isDraftItem ? 0.13 + Math.sin(nowSec * 6.0) * 0.035 : 0.07;
        grp.position.set(tf.gx, liftY, tf.gz);
        grp.rotation.y = tf.rotSteps * (Math.PI / 2);
      }

      if (world.machineDoughMixer.visible && sim.speed > 0) {
        world.machineDoughHook.rotation.y += rawDt * 4.2 * sim.speed;
      }
      if (world.machineDoughSheeter.visible && sim.speed > 0) {
        world.machineSheeterRoller.rotation.y += rawDt * 3.5 * sim.speed;
      }

      // F) Personal 3D (Maestro Panadero & PanBot)
      world.bakerGroup.visible = sim.staff.bakerActive;
      if (sim.staff.bakerActive) {
        world.bakerGroup.position.set(sim.staff.bakerX, 0, sim.staff.bakerZ);
        world.bakerGroup.rotation.y = sim.staff.bakerRotY;
        const swing = Math.sin(sim.staff.bakerWalkPhase) * 0.32;
        world.bakerLeftLeg.rotation.x = swing;
        world.bakerRightLeg.rotation.x = -swing;
      }

      world.panBotGroup.visible = sim.staff.cashierActive;
      if (sim.staff.cashierActive) {
        world.panBotGroup.position.y = Math.sin(sim.staff.cashierBobPhase) * 0.04;
        world.panBotAntennaTip.color.setHex(sim.staff.cashierWorking ? 0xf59e0b : 0x38bdf8);
        world.panBotAntennaTip.emissive.setHex(sim.staff.cashierWorking ? 0xf59e0b : 0x38bdf8);
      }

      // G) Sincronizar clientes 3D activos con animaciones articuladas suaves y bolsa de pan al salir
      const activeIds = new Set<string>();
      sim.customers.forEach((c) => {
        activeIds.add(c.id);
        let rig = customerRigs.get(c.id);
        if (!rig) {
          rig = createCustomerRig(c.coatColor, c.hairColor, c.tier, world.contactShadowTex);
          rig.group.position.set(c.x, 0, c.z);
          rig.group.rotation.y = c.rotY;
          scene.add(rig.group);
          customerRigs.set(c.id, rig);
        }

        const isSitting = c.state === 'sitting';
        const targetY = isSitting ? -0.14 : 0;
        rig.group.position.x = c.x;
        rig.group.position.y = THREE.MathUtils.damp(rig.group.position.y, targetY, 10, rawDt);
        rig.group.position.z = c.z;
        rig.group.rotation.y = dampAngle(rig.group.rotation.y, c.rotY, 10, rawDt);

        const distToTarget = Math.hypot(c.targetX - c.x, c.targetZ - c.z);
        const isMoving = distToTarget > 0.14 && !isSitting;
        const isPayingAtCounter = c.state === 'paying' && distToTarget <= 0.16;
        const isWaitingInQueue = c.state === 'queuing' && !isMoving;
        const isBrowsing = c.state === 'browsing' && !isMoving;
        const hasPaidBag =
          c.carriedProduct !== null &&
          (c.state === 'leaving_happy' || c.state === 'sitting');
        const holdsUnpackedBread = c.carriedProduct !== null && !hasPaidBag;

        rig.walkAmp = THREE.MathUtils.damp(rig.walkAmp, isMoving ? 1 : 0, 10, rawDt);
        const stride = Math.sin(c.walkPhase) * rig.walkAmp;
        const strideBounce = Math.abs(Math.sin(c.walkPhase)) * 0.042 * rig.walkAmp;
        const idleBreath = Math.sin(nowSec * 2.6 + rig.animSeed) * 0.01;

        rig.carriedBread.visible = holdsUnpackedBread;
        rig.bakeryBag.visible = hasPaidBag;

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

        // Brazos: balanceo natural al caminar, sosteniendo pan o llevando bolsa kraft
        if (holdsUnpackedBread) {
          const carryAngle = -0.68 + Math.sin(nowSec * 3.5 + rig.animSeed) * 0.04;
          rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, carryAngle, 9, rawDt);
          rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, carryAngle, 9, rawDt);
        } else if (hasPaidBag) {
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

        // Cabeza y torso expresivos según estado (pagando, mirando vitrina, esperando o caminando)
        let targetHeadY = 0;
        let targetHeadX = 0;
        let extraBodyY = 0;
        let targetBodyZ = stride * 0.04;

        if (isPayingAtCounter) {
          rig.payBadge.visible = true;
          rig.payBadge.rotation.y += rawDt * 4.5;
          const pulse = 1 + Math.sin(now * 0.012) * 0.14;
          rig.payBadge.scale.setScalar(pulse);
          extraBodyY = Math.sin(nowSec * 6.5 + rig.animSeed) * 0.022;
          targetHeadX = Math.sin(nowSec * 5.2 + rig.animSeed) * 0.12;
          targetHeadY = Math.sin(nowSec * 2.4 + rig.animSeed) * 0.1;
          targetBodyZ = Math.sin(nowSec * 3.2 + rig.animSeed) * 0.03;
        } else {
          rig.payBadge.visible = false;
          if (isBrowsing) {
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
          }
        }

        rig.bodyPivot.position.y = 0.44 + strideBounce + idleBreath + extraBodyY;
        rig.bodyPivot.rotation.z = THREE.MathUtils.damp(rig.bodyPivot.rotation.z, targetBodyZ, 8, rawDt);
        rig.headGroup.rotation.y = THREE.MathUtils.damp(rig.headGroup.rotation.y, targetHeadY, 7, rawDt);
        rig.headGroup.rotation.x = THREE.MathUtils.damp(rig.headGroup.rotation.x, targetHeadX, 7, rawDt);

        if (rig.vipStar) {
          rig.vipStar.rotation.y += rawDt * 2.4;
        }

        if (c.mood === 'impatient') {
          rig.moodBadge.visible = true;
          rig.moodMat.color.setHex(0xf59e0b);
          rig.moodBadge.rotation.y += rawDt * 3;
        } else if (c.mood === 'angry') {
          rig.moodBadge.visible = true;
          rig.moodMat.color.setHex(0xdc2626);
          rig.moodBadge.rotation.y += rawDt * 4;
        } else {
          rig.moodBadge.visible = false;
        }
      });

      customerRigs.forEach((rig, id) => {
        if (!activeIds.has(id)) {
          scene.remove(rig.group);
          customerRigs.delete(id);
        }
      });

      // H) Consumir eventos pendientes de simulación para sprites flotantes y monedas voladoras
      const curLang = langRef.current;
      const tViewport = UI_TEXT[curLang].viewport;
      const tCommon = UI_TEXT[curLang].common;
      const canvasRect =
        sim.pendingEvents.length > 0 ? renderer.domElement.getBoundingClientRect() : null;
      while (sim.pendingEvents.length > 0) {
        const evt = sim.pendingEvents.shift()!;
        if (evt.type === 'sale' && evt.amount !== undefined) {
          spawnFloatingBadge(
            `+€${evt.amount.toFixed(2)}`,
            '#0f9f67',
            '#fffdf7',
            evt.x,
            evt.y,
            evt.z,
          );
          if (onMoneyEventRef.current && canvasRect) {
            _projVec.set(evt.x, evt.y + 0.15, evt.z).project(camera);
            const sx = canvasRect.left + (_projVec.x * 0.5 + 0.5) * canvasRect.width;
            const sy = canvasRect.top + (-_projVec.y * 0.5 + 0.5) * canvasRect.height;
            onMoneyEventRef.current({
              amount: evt.amount,
              screenX: sx,
              screenY: sy,
              kind: 'sale',
            });
          }
        } else if (evt.type === 'tip' && evt.amount !== undefined) {
          spawnFloatingBadge(
            `${tViewport.tip} +€${evt.amount.toFixed(2)}`,
            '#d97706',
            '#fffdf5',
            evt.x,
            evt.y,
            evt.z,
          );
          if (onMoneyEventRef.current && canvasRect) {
            _projVec.set(evt.x, evt.y + 0.15, evt.z).project(camera);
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
          const count = Number(evt.eventParams?.count ?? evt.amount ?? 1);
          const bakeLabel =
            evt.eventKey === 'bake_done'
              ? `+${count} ${getProductText(pid, curLang).shortName}`
              : evt.label ?? '';
          if (bakeLabel) {
            spawnFloatingBadge(bakeLabel, '#eb6e24', '#fffcf5', evt.x, evt.y, evt.z);
          }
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
        } else if (evt.type === 'restock' && evt.label) {
          spawnFloatingBadge(evt.label, '#0d9488', '#f0fdfa', evt.x, evt.y, evt.z);
        } else if (evt.type === 'vip_ticket') {
          const tickets = Number(evt.eventParams?.tickets ?? evt.amount ?? 1);
          const ticketLabel = `+${tickets} ${tickets > 1 ? tCommon.ticketPlural : tCommon.ticketSingular}`;
          spawnFloatingBadge(ticketLabel, '#d97706', '#fffbeb', evt.x, evt.y, evt.z);
        } else if (evt.type === 'level_up') {
          const lv = Number(evt.eventParams?.level ?? 1);
          const lvLabel = evt.eventKey === 'level_up'
            ? (curLang === 'en' ? `Level ${lv}!` : `¡Nivel ${lv}!`)
            : evt.label ?? '';
          if (lvLabel) {
            spawnFloatingBadge(lvLabel, '#7c3aed', '#fdf4ff', evt.x, evt.y, evt.z);
          }
        }
      }

      // Actualizar sprites flotantes y vapor
      for (let i = floatingSprites.length - 1; i >= 0; i--) {
        const fs = floatingSprites[i];
        fs.age += rawDt;
        fs.sprite.position.y += fs.vy * rawDt;
        fs.sprite.material.opacity = Math.max(0, 1 - fs.age / fs.maxAge);
        if (fs.age >= fs.maxAge) {
          scene.remove(fs.sprite);
          fs.sprite.material.dispose();
          fs.tex.dispose();
          floatingSprites.splice(i, 1);
        }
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
        sp.sprite.position.y += sp.vy * rawDt;
        sp.sprite.position.x +=
          (sp.vx + Math.sin(steamTime * 2.2 + sp.swaySeed) * 0.14) * rawDt;
        sp.sprite.position.z += sp.vz * rawDt;
        sp.sprite.scale.setScalar(sp.baseScale + p * 0.85);
        const fadeIn = Math.min(1, p / 0.18);
        const fadeOut = 1 - p;
        sp.mat.opacity = 0.56 * fadeIn * fadeOut;
      }

      // Sincronizar HUD de React a ~10Hz para mantener UI fresca sin re-renderizar a 60fps
      hudSyncAccum += rawDt;
      if (hudSyncAccum >= 0.1) {
        hudSyncAccum = 0;
        onSyncHudRef.current();
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    if (isSoftwareGl) {
      renderer.render(scene, camera);
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      controls.dispose();
      titlePedestrians.forEach((tp) => {
        scene.remove(tp.rig.group);
        tp.rig.group.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.geometry.dispose();
            if (Array.isArray(obj.material)) {
              obj.material.forEach((m) => m.dispose());
            } else {
              obj.material.dispose();
            }
          }
        });
      });
      gridTileGeo.dispose();
      gridTileMat.dispose();
      selectionRingGeo.dispose();
      selectionRingMat.dispose();
      steamPool.forEach((sp) => sp.mat.dispose());
      steamTex.dispose();
      weatherGeo.dispose();
      weatherMat.dispose();
      weatherTex.dispose();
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
