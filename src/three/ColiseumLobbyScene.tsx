/**
 * @file ColiseumLobbyScene.tsx
 * @description Fondo 3D WebGL 2 interactivo en tiempo real para la Sala Competitiva
 * ("El Coliseo de Hornos"): arquitectura monumental de mármol, cobre martillado y hierro forjado,
 * hornos con fuego volumétrico GLSL, rayos de luz (god rays), gradas con público animado 3D y
 * dos avatares 3D de Chefs con delantal/pañuelo con física de tela, pedestales por rango y
 * celebración explosiva de fuego y harina al pulsar "Listo ✓".
 */

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { BakeryRankTier } from '../services/rankedEloService';
import {
  ChefOutfitId,
  DEFAULT_CHEF_OUTFIT,
  getChefOutfitConfig,
} from '../services/chefStyleService';
import { GraphicsQuality } from '../types/bakery';
import {
  createNextGenPostPipeline,
  createVolumetricFireMaterial,
  createVolumetricGodRayMaterial,
  detectSoftwareWebGL,
  getNextGenPbrMaps,
  NextGenPostPipeline,
} from './nextGenPbrEngine';

export interface ColiseumLobbySceneProps {
  hostTier: BakeryRankTier;
  guestTier: BakeryRankTier;
  hostOutfitId?: ChefOutfitId;
  guestOutfitId?: ChefOutfitId;
  hostReady: boolean;
  guestReady: boolean;
  countdownActive: boolean;
  graphicsQuality?: GraphicsQuality;
}

interface TierVisualSpec {
  pbrKind: 'wrought_iron' | 'hammered_copper' | 'brushed_steel' | 'brushed_gold' | 'obsidian_marble';
  baseColor: number;
  trimColor: number;
  emissiveColor: number;
  gemColor: number;
  rimColor: number;
  toqueScale: number;
  hasBluePlasma: boolean;
}

const TIER_VISUAL_MAP: Record<BakeryRankTier, TierVisualSpec> = {
  masa_madre: {
    pbrKind: 'hammered_copper',
    baseColor: 0x9b5a34,
    trimColor: 0xd99b43,
    emissiveColor: 0xd99b43,
    gemColor: 0xe6b87d,
    rimColor: 0xffd28a,
    toqueScale: 0.96,
    hasBluePlasma: false,
  },
  hornero: {
    pbrKind: 'brushed_steel',
    baseColor: 0x8a95a5,
    trimColor: 0xcbd5e1,
    emissiveColor: 0x94a3b8,
    gemColor: 0xe2e8f0,
    rimColor: 0xbae6fd,
    toqueScale: 1.02,
    hasBluePlasma: false,
  },
  panadero_artesanal: {
    pbrKind: 'brushed_gold',
    baseColor: 0xe5b952,
    trimColor: 0xffe48f,
    emissiveColor: 0xffca3a,
    gemColor: 0xffe066,
    rimColor: 0xffd54f,
    toqueScale: 1.09,
    hasBluePlasma: false,
  },
  maestro_pastelero: {
    pbrKind: 'brushed_gold',
    baseColor: 0x10b981,
    trimColor: 0xfde68a,
    emissiveColor: 0x34d399,
    gemColor: 0x6ee7b7,
    rimColor: 0x34d399,
    toqueScale: 1.16,
    hasBluePlasma: false,
  },
  gran_maestro: {
    pbrKind: 'brushed_gold',
    baseColor: 0xf4c95d,
    trimColor: 0x38bdf8,
    emissiveColor: 0x38bdf8,
    gemColor: 0x67e8f9,
    rimColor: 0x38bdf8,
    toqueScale: 1.24,
    hasBluePlasma: true,
  },
};

interface ChefHeroRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  apronCloth: THREE.Mesh;
  scarfTail: THREE.Mesh;
  leftBrow: THREE.Mesh;
  rightBrow: THREE.Mesh;
  mouthMesh: THREE.Mesh;
  pedestalRingMat: THREE.MeshStandardMaterial;
  gemMesh: THREE.Mesh;
  gemMat: THREE.MeshPhysicalMaterial;
  rimLight: THREE.PointLight;
  shockRing: THREE.Mesh;
  shockRingMat: THREE.MeshBasicMaterial;
  plasmaFireMat: THREE.ShaderMaterial | null;
  vipAuraGroup: THREE.Group | null;
  readyBurst: number;
}

function buildChefHeroRig(
  side: 'host' | 'guest',
  tier: BakeryRankTier,
  outfitId: ChefOutfitId,
  maxAnisotropy: number,
  isSoftwareGl: boolean,
): ChefHeroRig {
  const spec = TIER_VISUAL_MAP[tier];
  const outfit = getChefOutfitConfig(outfitId);
  const root = new THREE.Group();
  const isHost = side === 'host';

  // --- Pedestal de rango (3 niveles metálicos PBR) ---
  const pedMaps = getNextGenPbrMaps(spec.pbrKind, maxAnisotropy, 2, 1);
  const goldMaps = getNextGenPbrMaps('brushed_gold', maxAnisotropy, 2, 1);

  const pedMat = new THREE.MeshStandardMaterial({
    color: spec.baseColor,
    map: pedMaps.map,
    normalMap: pedMaps.normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughnessMap: pedMaps.roughnessMap,
    aoMap: pedMaps.aoMap,
    metalness: spec.pbrKind === 'wrought_iron' ? 0.65 : 0.85,
    roughness: 0.34,
  });

  const trimMat = new THREE.MeshStandardMaterial({
    color: spec.trimColor,
    map: goldMaps.map,
    roughnessMap: goldMaps.roughnessMap,
    metalness: 0.9,
    roughness: 0.22,
  });

  const baseStep = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.2, 0.24, 24), pedMat);
  baseStep.position.y = 0.12;
  baseStep.receiveShadow = true;
  root.add(baseStep);

  const midStep = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.98, 0.24, 24), pedMat);
  midStep.position.y = 0.36;
  midStep.receiveShadow = true;
  root.add(midStep);

  const topDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.86, 0.1, 24), trimMat);
  topDisc.position.y = 0.53;
  topDisc.receiveShadow = true;
  root.add(topDisc);

  const pedestalRingMat = new THREE.MeshStandardMaterial({
    color: spec.emissiveColor,
    emissive: new THREE.Color(spec.emissiveColor),
    emissiveIntensity: 1.5,
    roughness: 0.25,
    metalness: 0.5,
  });
  const glowRing = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.036, 12, 36), pedestalRingMat);
  glowRing.rotation.x = Math.PI / 2;
  glowRing.position.y = 0.52;
  root.add(glowRing);

  // Onda explosiva de celebración "Listo ✓"
  const shockRingMat = new THREE.MeshBasicMaterial({
    color: 0x34d399,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const shockRing = new THREE.Mesh(new THREE.RingGeometry(0.68, 0.98, 32), shockRingMat);
  shockRing.rotation.x = -Math.PI / 2;
  shockRing.position.y = 0.6;
  root.add(shockRing);

  // Fuego azul eléctrico para Gran Maestro
  let plasmaFireMat: THREE.ShaderMaterial | null = null;
  if (spec.hasBluePlasma) {
    plasmaFireMat = createVolumetricFireMaterial(true);
    const plasmaGeo = new THREE.CylinderGeometry(0.95, 1.06, 1.35, 20, 1, true);
    const plasmaAura = new THREE.Mesh(plasmaGeo, plasmaFireMat);
    plasmaAura.position.y = 1.05;
    plasmaAura.renderOrder = 6;
    root.add(plasmaAura);
  }

  // Gema flotante de rango detrás del hombro
  const gemMat = new THREE.MeshPhysicalMaterial({
    color: spec.gemColor,
    emissive: new THREE.Color(spec.emissiveColor),
    emissiveIntensity: 0.95,
    metalness: 0.15,
    roughness: 0.12,
    clearcoat: isSoftwareGl ? 0 : 1.0,
    clearcoatRoughness: 0.08,
  });
  const gemMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), gemMat);
  gemMesh.position.set(isHost ? -0.9 : 0.9, 2.35, -0.25);
  root.add(gemMesh);

  // --- Cuerpo del Chef 3D (12+ piezas estilizadas) ---
  const bodyGroup = new THREE.Group();
  bodyGroup.position.y = 0.58;
  root.add(bodyGroup);

  const bootMat = new THREE.MeshStandardMaterial({ color: 0x261710, roughness: 0.52, metalness: 0.15 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: outfit.pantsHex, roughness: 0.78 });
  const jacketMat = new THREE.MeshStandardMaterial({
    color: outfit.jacketHex,
    roughness: outfit.jacketRoughness,
    metalness: 0.04,
  });
  const apronMat = new THREE.MeshStandardMaterial({
    color: outfit.apronHex,
    roughness: outfit.apronRoughness,
    metalness: outfit.apronMetalness,
    side: THREE.DoubleSide,
  });
  const scarfMat = new THREE.MeshStandardMaterial({
    color: outfit.scarfHex,
    roughness: 0.45,
    metalness: 0.25,
    emissive: outfit.emissiveHex !== undefined ? new THREE.Color(outfit.emissiveHex) : new THREE.Color(0x000000),
    emissiveIntensity: outfit.emissiveIntensity ? outfit.emissiveIntensity * 0.7 : 0,
    side: THREE.DoubleSide,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: isHost ? 0xf0c097 : 0xe4ae84,
    roughness: 0.54,
  });

  // Botas y piernas
  [-0.18, 0.18].forEach((lx) => {
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.3), bootMat);
    boot.position.set(lx, 0.07, 0.04);
    boot.castShadow = true;
    bodyGroup.add(boot);

    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.62, 12), pantsMat);
    leg.position.set(lx, 0.44, 0);
    leg.castShadow = true;
    bodyGroup.add(leg);
  });

  // Torso con chaquetilla cruzada de chef
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.82, 18), jacketMat);
  torso.position.y = 1.12;
  torso.scale.set(1.06, 1, 0.82);
  torso.castShadow = true;
  bodyGroup.add(torso);

  // Botones dorados en la chaquetilla
  for (let row = 0; row < 3; row++) {
    [-0.08, 0.08].forEach((bx) => {
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), trimMat);
      btn.position.set(bx, 0.96 + row * 0.16, 0.27);
      bodyGroup.add(btn);
    });
  }

  // Delantal con geometría subdividida para simulación de tela ondeando por el aire del horno
  const apronGeo = new THREE.PlaneGeometry(0.56, 0.72, 6, 8);
  apronGeo.translate(0, -0.36, 0);
  const apronCloth = new THREE.Mesh(apronGeo, apronMat);
  apronCloth.position.set(0, 0.98, 0.27);
  apronCloth.castShadow = true;
  bodyGroup.add(apronCloth);

  // Pañuelo al cuello + cola flotante animada
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.055, 10, 20), scarfMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 1.52, 0.02);
  bodyGroup.add(collar);

  const scarfGeo = new THREE.PlaneGeometry(0.18, 0.44, 3, 6);
  scarfGeo.translate(0, -0.22, 0);
  const scarfTail = new THREE.Mesh(scarfGeo, scarfMat);
  scarfTail.position.set(isHost ? 0.16 : -0.16, 1.5, -0.16);
  scarfTail.rotation.x = 0.32;
  bodyGroup.add(scarfTail);

  // --- Cabeza expresiva + Toque de Chef ---
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.8, 0.02);
  bodyGroup.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 20, 18), skinMat);
  head.scale.set(0.95, 1.05, 0.95);
  head.castShadow = true;
  headGroup.add(head);

  // Ojos + brillo especular
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x1a120e, roughness: 0.1 });
  const browMat = new THREE.MeshStandardMaterial({
    color: isHost ? 0x3b2314 : 0x1f1916,
    roughness: 0.8,
  });

  [-0.095, 0.095].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), eyeWhiteMat);
    eye.position.set(ex, 0.02, 0.23);
    headGroup.add(eye);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), pupilMat);
    pupil.position.set(ex, 0.02, 0.262);
    headGroup.add(pupil);
  });

  // Cejas animadas (rivalidad / sonrisa)
  const browGeo = new THREE.BoxGeometry(0.09, 0.022, 0.024);
  const leftBrow = new THREE.Mesh(browGeo, browMat);
  leftBrow.position.set(-0.095, 0.095, 0.245);
  leftBrow.rotation.z = -0.22;
  headGroup.add(leftBrow);

  const rightBrow = new THREE.Mesh(browGeo, browMat);
  rightBrow.position.set(0.095, 0.095, 0.245);
  rightBrow.rotation.z = 0.22;
  headGroup.add(rightBrow);

  // Boca expresiva
  const mouthMesh = new THREE.Mesh(
    new THREE.TorusGeometry(0.055, 0.012, 8, 12, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0x6b281c, roughness: 0.5 }),
  );
  mouthMesh.position.set(0, -0.07, 0.245);
  mouthMesh.rotation.z = Math.PI;
  headGroup.add(mouthMesh);

  // Gorro de chef (Toque plisado con acabado PBR del atuendo y banda de campeonato)
  const hatEmissiveColor =
    outfit.emissiveHex !== undefined
      ? new THREE.Color(outfit.emissiveHex)
      : outfit.id === 'champion_gold'
        ? new THREE.Color(0x5a3e08)
        : new THREE.Color(0x000000);
  const hatEmissiveIntensity =
    outfit.emissiveIntensity !== undefined
      ? outfit.emissiveIntensity
      : outfit.id === 'champion_gold'
        ? 0.35
        : 0;
  const toqueMat = new THREE.MeshStandardMaterial({
    color: outfit.hatHex,
    roughness: outfit.hatRoughness,
    metalness: outfit.hatMetalness,
    emissive: hatEmissiveColor,
    emissiveIntensity: hatEmissiveIntensity,
  });
  const toqueBandMat = new THREE.MeshStandardMaterial({
    color: outfit.hatBandHex,
    metalness: 0.65,
    roughness: 0.28,
  });
  const toqueBand = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.245, 0.14, 18), toqueBandMat);
  toqueBand.position.y = 0.24;
  headGroup.add(toqueBand);

  const toqueCrown = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32 * spec.toqueScale, 0.25, 0.34 * spec.toqueScale, 18),
    toqueMat,
  );
  toqueCrown.position.y = 0.44 * spec.toqueScale;
  toqueCrown.castShadow = true;
  headGroup.add(toqueCrown);

  for (let p = 0; p < 5; p++) {
    const a = (p / 5) * Math.PI * 2;
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.15 * spec.toqueScale, 12, 10), toqueMat);
    puff.position.set(
      Math.cos(a) * 0.15 * spec.toqueScale,
      0.58 * spec.toqueScale,
      Math.sin(a) * 0.15 * spec.toqueScale,
    );
    headGroup.add(puff);
  }

  // --- Brazos articulados + Utensilio de campeonato (Pala de horno / Batidor de acero) ---
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.39, 1.44, 0.02);
  bodyGroup.add(leftArm);
  const lSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.085, 0.62, 12), jacketMat);
  lSleeve.position.y = -0.26;
  leftArm.add(lSleeve);
  const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.082, 10, 10), skinMat);
  lHand.position.y = -0.6;
  leftArm.add(lHand);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.39, 1.44, 0.02);
  bodyGroup.add(rightArm);
  const rSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.085, 0.62, 12), jacketMat);
  rSleeve.position.y = -0.26;
  rightArm.add(rSleeve);
  const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.082, 10, 10), skinMat);
  rHand.position.y = -0.6;
  rightArm.add(rHand);

  // Utensilio heroico en mano dominante
  const copperMaps = getNextGenPbrMaps('hammered_copper', maxAnisotropy, 1, 1);
  const steelMaps = getNextGenPbrMaps('brushed_steel', maxAnisotropy, 1, 1);
  const toolGroup = new THREE.Group();
  toolGroup.position.set(0, -0.6, 0.12);
  toolGroup.rotation.x = -0.75;

  if (isHost) {
    // Pala de horno artesanal con borde de cobre
    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.028, 1.35, 10),
      new THREE.MeshStandardMaterial({ color: 0x6b3e21, roughness: 0.55 }),
    );
    handle.position.y = 0.25;
    toolGroup.add(handle);
    const paddle = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.52, 0.035),
      new THREE.MeshStandardMaterial({
        color: 0xd19457,
        map: copperMaps.map,
        roughnessMap: copperMaps.roughnessMap,
        metalness: 0.45,
        roughness: 0.35,
      }),
    );
    paddle.position.y = 1.02;
    toolGroup.add(paddle);
    rightArm.add(toolGroup);
    rightArm.rotation.set(-0.65, 0, -0.22);
    leftArm.rotation.set(-0.22, 0, 0.28);
  } else {
    // Batidor gigante de acero cepillado + mango de cobre
    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.032, 0.52, 12),
      new THREE.MeshStandardMaterial({
        color: 0xc2703d,
        map: copperMaps.map,
        metalness: 0.78,
        roughness: 0.28,
      }),
    );
    handle.position.y = 0.16;
    toolGroup.add(handle);
    const wireMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      map: steelMaps.map,
      metalness: 0.92,
      roughness: 0.18,
    });
    for (let w = 0; w < 4; w++) {
      const wire = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.012, 6, 18), wireMat);
      wire.scale.set(0.65, 1.45, 0.65);
      wire.position.y = 0.56;
      wire.rotation.y = (w / 4) * Math.PI;
      toolGroup.add(wire);
    }
    leftArm.add(toolGroup);
    leftArm.rotation.set(-0.68, 0, 0.22);
    rightArm.rotation.set(-0.22, 0, -0.28);
  }

  // Partículas doradas orbitales para skins VIP (p. ej. Chef Imperial con Partículas)
  let vipAuraGroup: THREE.Group | null = null;
  if (outfit.hasParticles) {
    vipAuraGroup = new THREE.Group();
    vipAuraGroup.position.set(0, 1.35, 0);
    const sparkGeo = new THREE.OctahedronGeometry(0.055, 0);
    const sparkMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.65,
      metalness: 0.85,
      roughness: 0.15,
    });
    for (let s = 0; s < 10; s++) {
      const ang = (s / 10) * Math.PI * 2;
      const m = new THREE.Mesh(sparkGeo, sparkMat);
      m.position.set(Math.cos(ang) * 0.62, Math.sin(s * 1.3) * 0.42, Math.sin(ang) * 0.62);
      vipAuraGroup.add(m);
    }
    bodyGroup.add(vipAuraGroup);
  }

  // Luz de contorno (Rim light) dedicada al chef
  const rimLight = new THREE.PointLight(spec.rimColor, 5.2, 7.5, 1.6);
  rimLight.position.set(isHost ? -1.15 : 1.15, 2.8, -1.1);
  root.add(rimLight);

  return {
    root,
    bodyGroup,
    headGroup,
    leftArm,
    rightArm,
    apronCloth,
    scarfTail,
    leftBrow,
    rightBrow,
    mouthMesh,
    pedestalRingMat,
    gemMesh,
    gemMat,
    rimLight,
    shockRing,
    shockRingMat,
    plasmaFireMat,
    vipAuraGroup,
    readyBurst: 0,
  };
}

export const ColiseumLobbyScene: React.FC<ColiseumLobbySceneProps> = ({
  hostTier,
  guestTier,
  hostOutfitId = DEFAULT_CHEF_OUTFIT,
  guestOutfitId = DEFAULT_CHEF_OUTFIT,
  hostReady,
  guestReady,
  countdownActive,
  graphicsQuality = 'high',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({
    hostReady,
    guestReady,
    countdownActive,
    prevHostReady: hostReady,
    prevGuestReady: guestReady,
  });

  useEffect(() => {
    stateRef.current.hostReady = hostReady;
    stateRef.current.guestReady = guestReady;
    stateRef.current.countdownActive = countdownActive;
  }, [hostReady, guestReady, countdownActive]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const isBalancedMode = graphicsQuality !== 'high';
    const width = Math.max(320, container.clientWidth || 760);
    const height = Math.max(240, container.clientHeight || 560);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: isBalancedMode ? 'default' : 'high-performance',
        alpha: false,
      });
    } catch {
      return;
    }

    const dprCap = isSoftwareGl ? 1 : isBalancedMode ? 1.25 : 2;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
    renderer.setSize(width, height, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.14;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const maxAnisotropy = Math.min(isBalancedMode ? 4 : 8, renderer.capabilities.getMaxAnisotropy() || 1);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x130905);
    scene.fog = new THREE.FogExp2(0x160a05, 0.044);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 60);
    camera.position.set(0, 2.95, 7.65);
    camera.lookAt(0, 1.55, -0.4);

    // GI Environment Reflections
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = isBalancedMode ? 0.58 : 0.72;
    pmrem.dispose();

    // --- Iluminación cinematográfica del Coliseo ---
    const hemi = new THREE.HemisphereLight(0xffdcb0, 0x261209, 0.78);
    scene.add(hemi);

    const keyDir = new THREE.DirectionalLight(0xffe1b5, 2.2);
    keyDir.position.set(4.5, 9.5, 6.2);
    keyDir.castShadow = !isSoftwareGl;
    keyDir.shadow.mapSize.set(isBalancedMode ? 512 : 1024, isBalancedMode ? 512 : 1024);
    keyDir.shadow.bias = -0.0005;
    keyDir.shadow.camera.near = 1;
    keyDir.shadow.camera.far = 24;
    keyDir.shadow.camera.left = -6.5;
    keyDir.shadow.camera.right = 6.5;
    keyDir.shadow.camera.top = 6.5;
    keyDir.shadow.camera.bottom = -4.5;
    scene.add(keyDir);

    const furnaceGlowLight = new THREE.PointLight(0xff7722, 12.0, 18, 1.4);
    furnaceGlowLight.position.set(0, 2.4, -4.6);
    scene.add(furnaceGlowLight);

    if (!isSoftwareGl && !isBalancedMode) {
      RectAreaLightUniformsLib.init();
      const arenaSoftboxWarm = new THREE.RectAreaLight(0xffcf87, 3.2, 6.5, 2.2);
      arenaSoftboxWarm.position.set(-2.5, 5.4, 2.2);
      arenaSoftboxWarm.lookAt(-1.6, 0.8, 0);
      scene.add(arenaSoftboxWarm);

      const arenaSoftboxCool = new THREE.RectAreaLight(0x9bd0ff, 2.4, 6.5, 2.2);
      arenaSoftboxCool.position.set(2.5, 5.4, 2.2);
      arenaSoftboxCool.lookAt(1.6, 0.8, 0);
      scene.add(arenaSoftboxCool);
    }

    // --- Suelo monumental de Mármol Obsidiana + Calacatta + Oro ---
    const obsidianMaps = getNextGenPbrMaps('obsidian_marble', maxAnisotropy, 4, 4);
    const calacattaMaps = getNextGenPbrMaps('calacatta_marble', maxAnisotropy, 3, 3);
    const copperMaps = getNextGenPbrMaps('hammered_copper', maxAnisotropy, 2, 2);
    const ironMaps = getNextGenPbrMaps('wrought_iron', maxAnisotropy, 2, 2);
    const goldMaps = getNextGenPbrMaps('brushed_gold', maxAnisotropy, 2, 2);

    const floorMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(11.5, 11.8, 0.35, 32),
      new THREE.MeshStandardMaterial({
        map: obsidianMaps.map,
        normalMap: obsidianMaps.normalMap,
        normalScale: new THREE.Vector2(0.32, 0.32),
        roughnessMap: obsidianMaps.roughnessMap,
        aoMap: obsidianMaps.aoMap,
        metalness: 0.14,
        roughness: 0.24,
      }),
    );
    floorMesh.position.y = -0.175;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const innerArenaMarble = new THREE.Mesh(
      new THREE.CylinderGeometry(4.65, 4.75, 0.06, 8),
      new THREE.MeshStandardMaterial({
        map: calacattaMaps.map,
        normalMap: calacattaMaps.normalMap,
        roughnessMap: calacattaMaps.roughnessMap,
        aoMap: calacattaMaps.aoMap,
        metalness: 0.08,
        roughness: 0.26,
      }),
    );
    innerArenaMarble.position.y = 0.03;
    innerArenaMarble.receiveShadow = true;
    scene.add(innerArenaMarble);

    const goldRingMat = new THREE.MeshStandardMaterial({
      map: goldMaps.map,
      roughnessMap: goldMaps.roughnessMap,
      metalness: 0.92,
      roughness: 0.22,
      emissive: new THREE.Color(0x5c3608),
      emissiveIntensity: 0.35,
    });
    const centerInlayRing = new THREE.Mesh(new THREE.TorusGeometry(4.68, 0.075, 10, 8), goldRingMat);
    centerInlayRing.rotation.x = Math.PI / 2;
    centerInlayRing.rotation.z = Math.PI / 8;
    centerInlayRing.position.y = 0.06;
    scene.add(centerInlayRing);

    const centerVsRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.045, 10, 32), goldRingMat);
    centerVsRing.rotation.x = Math.PI / 2;
    centerVsRing.position.y = 0.07;
    scene.add(centerVsRing);

    // --- Galería semicircular de 5 Hornos Monumentales de Cobre y Hierro Forjado ---
    const copperMat = new THREE.MeshStandardMaterial({
      map: copperMaps.map,
      normalMap: copperMaps.normalMap,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughnessMap: copperMaps.roughnessMap,
      aoMap: copperMaps.aoMap,
      metalness: 0.86,
      roughness: 0.3,
    });
    const ironMat = new THREE.MeshStandardMaterial({
      map: ironMaps.map,
      normalMap: ironMaps.normalMap,
      roughnessMap: ironMaps.roughnessMap,
      metalness: 0.72,
      roughness: 0.48,
    });
    const emberBedMat = new THREE.MeshStandardMaterial({
      color: 0xff5a1f,
      emissive: new THREE.Color(0xff4500),
      emissiveIntensity: 2.2,
      roughness: 0.7,
    });

    const fireMaterials: THREE.ShaderMaterial[] = [];
    const furnaceFireGeo = new THREE.PlaneGeometry(1.7, 1.55, 8, 8);
    const hasGrandmaster = hostTier === 'gran_maestro' || guestTier === 'gran_maestro';

    for (let i = 0; i < 5; i++) {
      const angle = -0.95 + (i / 4) * 1.9;
      const radius = 6.9;
      const fx = Math.sin(angle) * radius;
      const fz = -Math.cos(angle) * radius + 0.5;
      const furnace = new THREE.Group();
      furnace.position.set(fx, 0, fz);
      furnace.rotation.y = -angle;

      // Pilares de hierro forjado
      [-1.08, 1.08].forEach((px) => {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 4.6, 0.65), ironMat);
        pillar.position.set(px, 2.3, 0);
        furnace.add(pillar);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.22, 0.76), goldRingMat);
        cap.position.set(px, 4.62, 0);
        furnace.add(cap);
      });

      // Arco de cobre martillado del horno
      const arch = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.22, 12, 24, Math.PI), copperMat);
      arch.position.set(0, 2.25, 0.08);
      furnace.add(arch);

      // Chimenea monumental
      const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 1.15, 2.8, 12), copperMat);
      chimney.position.set(0, 4.35, -0.15);
      furnace.add(chimney);

      // Base del hogar + brasas vivas
      const hearth = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.85, 1.1), ironMat);
      hearth.position.set(0, 0.425, 0);
      furnace.add(hearth);

      const embers = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.14, 0.75), emberBedMat);
      embers.position.set(0, 0.9, 0.02);
      furnace.add(embers);

      // Fuego volumétrico GLSL
      const isCenterApex = i === 2;
      const fMat = createVolumetricFireMaterial(isCenterApex && hasGrandmaster);
      fireMaterials.push(fMat);
      const fireMesh = new THREE.Mesh(furnaceFireGeo, fMat);
      fireMesh.position.set(0, 1.62, 0.06);
      fireMesh.renderOrder = 6;
      furnace.add(fireMesh);

      scene.add(furnace);
    }

    // --- Gradas con 48 siluetas 3D animadas del público vitoreando ---
    const bleacherArc = new THREE.Mesh(
      new THREE.CylinderGeometry(9.6, 10.6, 1.4, 28, 1, true, Math.PI * 0.68, Math.PI * 0.64),
      ironMat,
    );
    bleacherArc.position.set(0, 0.7, 0.8);
    scene.add(bleacherArc);

    const CROWD_COUNT = 48;
    const crowdGeo = new THREE.CapsuleGeometry(0.18, 0.42, 4, 8);
    const crowdMat = new THREE.MeshStandardMaterial({
      color: 0x3b2418,
      roughness: 0.75,
      metalness: 0.08,
    });
    const crowdMesh = new THREE.InstancedMesh(crowdGeo, crowdMat, CROWD_COUNT);
    const crowdData: Array<{ x: number; y: number; z: number; phase: number; speed: number }> = [];
    const dummy = new THREE.Object3D();

    for (let i = 0; i < CROWD_COUNT; i++) {
      const row = i % 2;
      const t = (i / (CROWD_COUNT - 1)) * 2 - 1; // -1..1
      const angle = t * 1.15;
      const rad = 8.4 + row * 0.95;
      const x = Math.sin(angle) * rad;
      const z = -Math.cos(angle) * rad + 0.85;
      const y = 1.65 + row * 0.75;
      crowdData.push({
        x,
        y,
        z,
        phase: i * 0.73,
        speed: 2.2 + (i % 5) * 0.45,
      });
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, -angle, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      crowdMesh.setMatrixAt(i, dummy.matrix);
    }
    crowdMesh.instanceMatrix.needsUpdate = true;
    scene.add(crowdMesh);

    // --- Rayos de luz volumétricos (God Rays) ---
    const godRayMaterials: THREE.ShaderMaterial[] = [];
    const godRayGeo = new THREE.CylinderGeometry(0.42, 2.35, 8.8, 16, 1, true);
    const godRayConfigs: Array<{ pos: [number, number, number]; rot: [number, number, number]; color: number }> = [
      { pos: [-2.4, 4.5, -1.2], rot: [0.18, 0, -0.26], color: 0xffd084 },
      { pos: [2.4, 4.5, -1.2], rot: [0.18, 0, 0.26], color: 0xffd084 },
      { pos: [0, 4.9, -2.5], rot: [0.28, 0, 0], color: hasGrandmaster ? 0x67e8f9 : 0xffb347 },
    ];
    godRayConfigs.forEach((cfg) => {
      const mat = createVolumetricGodRayMaterial(cfg.color, 0.14);
      godRayMaterials.push(mat);
      const ray = new THREE.Mesh(godRayGeo, mat);
      ray.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
      ray.rotation.set(cfg.rot[0], cfg.rot[1], cfg.rot[2]);
      ray.renderOrder = 8;
      scene.add(ray);
    });

    // --- 64 Partículas 3D instanciadas: polvo de harina dorado, chispas de horno y humo ---
    const PARTICLE_COUNT = 64;
    const particleGeo = new THREE.IcosahedronGeometry(0.048, 0);
    const particleMat = new THREE.MeshStandardMaterial({
      color: 0xffe4a8,
      emissive: new THREE.Color(0xff9d2e),
      emissiveIntensity: 1.5,
      roughness: 0.3,
    });
    const particlesMesh = new THREE.InstancedMesh(particleGeo, particleMat, PARTICLE_COUNT);
    const particleState: Array<{
      x: number;
      y: number;
      z: number;
      vy: number;
      phase: number;
      scale: number;
    }> = [];
    const colorScratch = new THREE.Color();
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const a = (i / PARTICLE_COUNT) * Math.PI * 2;
      const r = 1.4 + (i % 7) * 0.9;
      particleState.push({
        x: Math.cos(a) * r,
        y: 0.4 + (i * 0.37) % 5.2,
        z: Math.sin(a) * r - 1.2,
        vy: 0.38 + (i % 5) * 0.16,
        phase: i * 1.17,
        scale: 0.6 + (i % 4) * 0.35,
      });
      colorScratch.setHex(
        i % 5 === 0 && hasGrandmaster ? 0x38bdf8 : i % 3 === 0 ? 0xff7b29 : 0xfff1cc,
      );
      particlesMesh.setColorAt(i, colorScratch);
    }
    if (particlesMesh.instanceColor) particlesMesh.instanceColor.needsUpdate = true;
    scene.add(particlesMesh);

    // --- Dos Chefs Heroicos 3D sobre pedestales de rango (con atuendos equipados) ---
    const hostRig = buildChefHeroRig(
      'host',
      hostTier,
      hostOutfitId,
      maxAnisotropy,
      isSoftwareGl,
    );
    hostRig.root.position.set(-2.15, 0, 0.35);
    hostRig.root.rotation.y = 0.36;
    scene.add(hostRig.root);

    const guestRig = buildChefHeroRig(
      'guest',
      guestTier,
      guestOutfitId,
      maxAnisotropy,
      isSoftwareGl,
    );
    guestRig.root.position.set(2.15, 0, 0.35);
    guestRig.root.rotation.y = -0.36;
    scene.add(guestRig.root);

    // --- Post-procesamiento cinematográfico (Bloom + ACES solo en Ultra Next-Gen) ---
    const postPipeline: NextGenPostPipeline | null =
      isSoftwareGl || isBalancedMode
        ? null
        : createNextGenPostPipeline(renderer, scene, camera, width, height, {
            enableSsao: false,
            enableDof: false,
            bloomStrength: 0.34,
            bloomRadius: 0.4,
            bloomThreshold: 0.88,
          });

    const handleResize = () => {
      if (!container) return;
      const nextW = Math.max(320, container.clientWidth || width);
      const nextH = Math.max(240, container.clientHeight || height);
      camera.aspect = nextW / nextH;
      camera.updateProjectionMatrix();
      renderer.setSize(nextW, nextH, false);
      postPipeline?.setSize(nextW, nextH);
    };

    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    const onContextLost = (e: Event) => {
      e.preventDefault();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);

    // --- Bucle de animación en tiempo real ---
    let disposed = false;
    let rafId = 0;
    let timerId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const animateChef = (rig: ChefHeroRig, isReady: boolean, isHost: boolean, t: number, dt: number) => {
      // Respiración heroica
      rig.bodyGroup.position.y = 0.58 + Math.sin(t * 2.1 + (isHost ? 0 : 1.7)) * 0.025;
      rig.headGroup.rotation.y = Math.sin(t * 1.1 + (isHost ? 0 : 2.3)) * 0.14;

      // Física de tela para delantal y pañuelo con ráfagas del horno
      const windAmp = isReady ? 0.14 : 0.06;
      const apronPos = rig.apronCloth.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < apronPos.count; i++) {
        const py = apronPos.getY(i);
        const px = apronPos.getX(i);
        const factor = Math.max(0, -py / 0.72);
        const waveZ = Math.sin(t * 4.4 + px * 5.0 + py * 4.0) * windAmp * factor * factor;
        apronPos.setZ(i, waveZ);
      }
      apronPos.needsUpdate = true;

      rig.scarfTail.rotation.x = 0.34 + Math.sin(t * 5.2 + (isHost ? 0 : 1.2)) * (isReady ? 0.22 : 0.1);
      rig.scarfTail.rotation.z = Math.cos(t * 3.8) * 0.12;

      // Expresión facial: concentración competitiva → sonrisa confiada al pulsar "Listo ✓"
      const targetBrow = isReady ? (isHost ? 0.12 : -0.12) : (isHost ? -0.24 : 0.24);
      rig.leftBrow.rotation.z += (targetBrow - rig.leftBrow.rotation.z) * Math.min(1, dt * 7);
      rig.rightBrow.rotation.z += (-targetBrow - rig.rightBrow.rotation.z) * Math.min(1, dt * 7);
      rig.mouthMesh.scale.y += ((isReady ? 1.35 : 0.75) - rig.mouthMesh.scale.y) * Math.min(1, dt * 6);

      // Postura de brazos: celebración al confirmar "Listo ✓"
      if (isHost) {
        const targetRaise = isReady ? -2.25 + Math.sin(t * 6.0) * 0.12 : -0.65 + Math.sin(t * 2.0) * 0.06;
        rig.rightArm.rotation.x += (targetRaise - rig.rightArm.rotation.x) * Math.min(1, dt * 7);
      } else {
        const targetRaise = isReady ? -2.25 + Math.sin(t * 6.0) * 0.12 : -0.68 + Math.sin(t * 2.0) * 0.06;
        rig.leftArm.rotation.x += (targetRaise - rig.leftArm.rotation.x) * Math.min(1, dt * 7);
      }

      // Gema flotante y luz de contorno
      rig.gemMesh.rotation.y = t * 1.4;
      rig.gemMesh.position.y = 2.38 + Math.sin(t * 2.8 + (isHost ? 0 : 1.5)) * 0.12;
      rig.pedestalRingMat.emissiveIntensity = isReady ? 2.8 + Math.sin(t * 8) * 0.6 : 1.4 + Math.sin(t * 2.4) * 0.25;
      rig.rimLight.intensity = isReady ? 8.5 : 5.0;

      if (rig.plasmaFireMat) {
        rig.plasmaFireMat.uniforms.uTime.value = t;
        rig.plasmaFireMat.uniforms.uIntensity.value = isReady ? 1.55 : 1.05;
      }
      if (rig.vipAuraGroup) {
        rig.vipAuraGroup.rotation.y = t * 1.45;
        rig.vipAuraGroup.position.y = 1.35 + Math.sin(t * 2.8) * 0.08;
      }

      // Onda expansiva de celebración al pulsar Listo
      if (rig.readyBurst > 0) {
        rig.readyBurst = Math.max(0, rig.readyBurst - dt * 1.15);
        const p = 1 - rig.readyBurst;
        const s = 1 + p * 2.4;
        rig.shockRing.scale.set(s, s, 1);
        rig.shockRingMat.opacity = rig.readyBurst * 0.85;
      } else {
        rig.shockRingMat.opacity = 0;
      }
    };

    const scheduleNext = () => {
      if (disposed) return;
      if (isSoftwareGl) {
        timerId = window.setTimeout(() => {
          rafId = window.requestAnimationFrame(tick);
        }, 64);
      } else {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const tick = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      const st = stateRef.current;
      if (st.hostReady && !st.prevHostReady) {
        hostRig.readyBurst = 1;
      }
      if (st.guestReady && !st.prevGuestReady) {
        guestRig.readyBurst = 1;
      }
      st.prevHostReady = st.hostReady;
      st.prevGuestReady = st.guestReady;

      // Cámara cinematográfica con ligero paneo y acercamiento en cuenta regresiva
      const targetZ = st.countdownActive ? 6.55 : 7.65;
      const targetY = st.countdownActive ? 2.68 : 2.95;
      camera.position.z += (targetZ - camera.position.z) * Math.min(1, dt * 3.5);
      camera.position.y += (targetY - camera.position.y) * Math.min(1, dt * 3.5);
      camera.position.x = Math.sin(elapsed * 0.42) * 0.35;
      camera.lookAt(0, 1.52, -0.4);

      // Animar fuego volumétrico y god rays
      for (let i = 0; i < fireMaterials.length; i++) {
        fireMaterials[i].uniforms.uTime.value = elapsed + i * 0.6;
        fireMaterials[i].uniforms.uIntensity.value = st.countdownActive ? 1.55 : 1.05;
      }
      for (let i = 0; i < godRayMaterials.length; i++) {
        godRayMaterials[i].uniforms.uTime.value = elapsed + i * 0.9;
      }
      furnaceGlowLight.intensity = (st.countdownActive ? 16 : 11.5) + Math.sin(elapsed * 7.5) * 1.8;

      // Animar público en gradas vitoreando
      const cheerBoost = st.countdownActive || st.hostReady || st.guestReady ? 1.8 : 1.0;
      for (let i = 0; i < CROWD_COUNT; i++) {
        const cd = crowdData[i];
        const hop = Math.abs(Math.sin(elapsed * cd.speed * cheerBoost + cd.phase)) * 0.14 * cheerBoost;
        dummy.position.set(cd.x, cd.y + hop, cd.z);
        dummy.rotation.set(0, Math.atan2(-cd.x, -cd.z), Math.sin(elapsed * 4 + cd.phase) * 0.08);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        crowdMesh.setMatrixAt(i, dummy.matrix);
      }
      crowdMesh.instanceMatrix.needsUpdate = true;

      // Animar partículas 3D (harina + chispas)
      const speedMult = st.countdownActive ? 2.1 : 1.0;
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const ps = particleState[i];
        ps.y += ps.vy * speedMult * dt;
        if (ps.y > 5.6) ps.y = 0.25;
        dummy.position.set(
          ps.x + Math.sin(elapsed * 1.4 + ps.phase) * 0.22,
          ps.y,
          ps.z + Math.cos(elapsed * 1.2 + ps.phase) * 0.22,
        );
        dummy.rotation.set(elapsed + ps.phase, elapsed * 0.7, 0);
        const s = ps.scale * (0.75 + Math.sin(elapsed * 3.5 + ps.phase) * 0.25);
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        particlesMesh.setMatrixAt(i, dummy.matrix);
      }
      particlesMesh.instanceMatrix.needsUpdate = true;

      // Animar Chefs 3D
      animateChef(hostRig, st.hostReady, true, elapsed, dt);
      animateChef(guestRig, st.guestReady, false, elapsed, dt);

      if (postPipeline) {
        postPipeline.updateUniforms(elapsed, st.countdownActive ? 0.35 : 0.05);
        postPipeline.render();
      } else {
        renderer.render(scene, camera);
      }

      scheduleNext();
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      ro.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      postPipeline?.dispose();
      furnaceFireGeo.dispose();
      fireMaterials.forEach((m) => m.dispose());
      godRayGeo.dispose();
      godRayMaterials.forEach((m) => m.dispose());
      crowdGeo.dispose();
      crowdMat.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((mat) => mat.dispose());
          } else {
            mesh.material?.dispose();
          }
        }
      });
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [hostTier, guestTier, hostOutfitId, guestOutfitId, graphicsQuality]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    />
  );
};
