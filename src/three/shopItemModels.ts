/**
 * @file shopItemModels.ts
 * @description Modelos 3D compuestos (3–10 partes por ítem) para los 45 nuevos artículos
 * de tienda (15 objetos funcionales, 15 adornos y 15 máquinas).
 * Optimizado para celulares Android de bajos recursos:
 * - Reutiliza un pool único de geometrías (BufferGeometry) y materiales PBR compartidos.
 * - Pivotes centrados en el suelo (y = 0) y sombras activas solo en la silueta principal.
 */

import * as THREE from 'three';
import { ShopItemId } from '../types/bakery';
import {
  createBakeryCeramicWallNormalTexture,
  createBakeryCeramicWallTexture,
  createBrickNormalTexture,
  createBrickTexture,
  createRusticBlockNormalTexture,
  createRusticBlockTexture,
  createStuccoNormalTexture,
  createStuccoPlasterTexture,
} from './proceduralTextures';

export type ExtraShopItemId = Exclude<
  ShopItemId,
  | 'machArtisanOven'
  | 'machArtisanDisplay'
  | 'objCafeTable'
  | 'toolPrecisionScale'
  | 'toolThermalPeels'
  | 'toolArtisanMolds'
  | 'toolFlourSieve'
  | 'ornamentBunting'
  | 'ornamentChalkEasel'
  | 'ornamentDeluxePlanters'
  | 'ornamentWallLanterns'
  | 'machineDoughMixer'
  | 'machineConvectionOven'
  | 'machineDoughSheeter'
  | 'machineCoolingRack'
>;

export interface SharedShopMaterialKit {
  oakMat: THREE.MeshStandardMaterial;
  darkWoodMat: THREE.MeshStandardMaterial;
  marbleMat: THREE.MeshStandardMaterial;
  creamMoldingMat: THREE.MeshStandardMaterial;
  brassMat: THREE.MeshStandardMaterial;
  copperMat: THREE.MeshStandardMaterial;
  ironMat: THREE.MeshStandardMaterial;
  steelMat: THREE.MeshStandardMaterial;
  darkSteelMat: THREE.MeshStandardMaterial;
  machineAccentMat: THREE.MeshStandardMaterial;
  doughMat: THREE.MeshStandardMaterial;
  flourMoundMat: THREE.MeshStandardMaterial;
  greenLedMat: THREE.MeshStandardMaterial;
  lampGlowMat: THREE.MeshStandardMaterial;
  glassMat: THREE.MeshStandardMaterial;
}

export function createExtraShopItemModels(
  scene: THREE.Scene,
  mats: SharedShopMaterialKit,
  tagItem: (group: THREE.Group, id: ShopItemId) => void,
): Record<ExtraShopItemId, THREE.Group> {
  // Pool de geometrías compartidas para no duplicar buffers en GPU
  const geoPool = new Map<string, THREE.BufferGeometry>();

  const box = (w: number, h: number, d: number) => {
    const key = `b:${w.toFixed(3)}:${h.toFixed(3)}:${d.toFixed(3)}`;
    let g = geoPool.get(key);
    if (!g) {
      g = new THREE.BoxGeometry(w, h, d);
      geoPool.set(key, g);
    }
    return g;
  };

  const cyl = (rt: number, rb: number, h: number, seg = 10) => {
    const key = `c:${rt.toFixed(3)}:${rb.toFixed(3)}:${h.toFixed(3)}:${seg}`;
    let g = geoPool.get(key);
    if (!g) {
      g = new THREE.CylinderGeometry(rt, rb, h, seg);
      geoPool.set(key, g);
    }
    return g;
  };

  const sph = (r: number, ws = 8, hs = 6) => {
    const key = `s:${r.toFixed(3)}:${ws}:${hs}`;
    let g = geoPool.get(key);
    if (!g) {
      g = new THREE.SphereGeometry(r, ws, hs);
      geoPool.set(key, g);
    }
    return g;
  };

  const cone = (r: number, h: number, seg = 8) => {
    const key = `k:${r.toFixed(3)}:${h.toFixed(3)}:${seg}`;
    let g = geoPool.get(key);
    if (!g) {
      g = new THREE.ConeGeometry(r, h, seg);
      geoPool.set(key, g);
    }
    return g;
  };

  const torus = (r: number, tube: number, rs = 6, ts = 12, arc = Math.PI * 2) => {
    const key = `t:${r.toFixed(3)}:${tube.toFixed(3)}:${rs}:${ts}:${arc.toFixed(2)}`;
    let g = geoPool.get(key);
    if (!g) {
      g = new THREE.TorusGeometry(r, tube, rs, ts, arc);
      geoPool.set(key, g);
    }
    return g;
  };

  // Paleta PBR vibrante estilo tycoon isométrico compartida entre los ítems
  const terracottaMat = new THREE.MeshStandardMaterial({ color: 0xe26846, roughness: 0.62 });
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x4d3221, roughness: 0.9 });
  const oliveLeafMat = new THREE.MeshStandardMaterial({ color: 0x3eb354, roughness: 0.56 });
  const sageLeafMat = new THREE.MeshStandardMaterial({ color: 0x57c96a, roughness: 0.58 });
  const lavenderMat = new THREE.MeshStandardMaterial({ color: 0x9b6bff, roughness: 0.52 });
  const roseMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.46 });
  const fabricTealMat = new THREE.MeshStandardMaterial({ color: 0x16b8a6, roughness: 0.58 });
  const fabricCoralMat = new THREE.MeshStandardMaterial({ color: 0xd9383c, roughness: 0.56 });
  const fabricCreamMat = new THREE.MeshStandardMaterial({ color: 0xfff8eb, roughness: 0.62 });
  const wickerMat = new THREE.MeshStandardMaterial({ color: 0xdca455, roughness: 0.72 });
  const crustGoldMat = new THREE.MeshStandardMaterial({ color: 0xf5a628, roughness: 0.44 });
  const chocoMat = new THREE.MeshStandardMaterial({ color: 0x5a2914, roughness: 0.24, metalness: 0.08 });
  const wheatGoldMat = new THREE.MeshStandardMaterial({ color: 0xfac12e, roughness: 0.54 });
  const ceramicWhiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.22 });
  const ceramicTealMat = new THREE.MeshStandardMaterial({ color: 0x18c4b0, roughness: 0.26 });
  const juiceOrangeMat = new THREE.MeshStandardMaterial({ color: 0xff7b1c, roughness: 0.18, transparent: true, opacity: 0.88 });
  const juiceBerryMat = new THREE.MeshStandardMaterial({ color: 0xec2f7b, roughness: 0.18, transparent: true, opacity: 0.88 });
  const iceBodyMat = new THREE.MeshStandardMaterial({ color: 0xebf8ff, roughness: 0.26, metalness: 0.18 });
  const neonGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffd75e,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.4,
    roughness: 0.22,
  });
  const emberGlowMat = new THREE.MeshStandardMaterial({
    color: 0xff923d,
    emissive: 0xf95b14,
    emissiveIntensity: 1.25,
    roughness: 0.3,
  });
  const canvasArtMat = new THREE.MeshStandardMaterial({ color: 0xfff3dc, roughness: 0.62 });

  const part = (
    g: THREE.BufferGeometry,
    m: THREE.Material,
    x: number,
    y: number,
    z: number,
    castShadow = false,
  ) => {
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    return mesh;
  };

  const makeCabinetBase = (
    group: THREE.Group,
    w: number,
    h: number,
    d: number,
    bodyMat: THREE.Material,
    topMat: THREE.Material,
  ) => {
    group.add(
      part(box(w, h - 0.08, d), bodyMat, 0, (h - 0.08) / 2, 0, true),
      part(box(w + 0.06, 0.08, d + 0.06), topMat, 0, h - 0.04, 0, true),
      part(box(w - 0.04, 0.08, d - 0.04), mats.darkWoodMat, 0, 0.04, 0),
    );
  };

  const makeStandBase = (
    group: THREE.Group,
    w: number,
    h: number,
    d: number,
    topMat: THREE.Material,
    legMat: THREE.Material,
  ) => {
    group.add(part(box(w, 0.07, d), topMat, 0, h - 0.035, 0, true));
    const lx = w / 2 - 0.06;
    const lz = d / 2 - 0.06;
    for (const sx of [-lx, lx]) {
      for (const sz of [-lz, lz]) {
        group.add(part(cyl(0.03, 0.03, h - 0.06, 6), legMat, sx, (h - 0.06) / 2, sz));
      }
    }
  };

  const registerItem = (id: ExtraShopItemId, build: (g: THREE.Group) => void): THREE.Group => {
    const group = new THREE.Group();
    build(group);
    group.visible = false;
    scene.add(group);
    tagItem(group, id);
    return group;
  };

  // =========================================================================
  // 1) 15 OBJETOS FUNCIONALES / MOBILIARIO
  // =========================================================================

  const objPaddedChair = registerItem('objPaddedChair', (g) => {
    for (const sx of [-0.18, 0.18]) {
      for (const sz of [-0.18, 0.18]) {
        g.add(part(cyl(0.026, 0.022, 0.44, 6), mats.oakMat, sx, 0.22, sz));
      }
    }
    g.add(
      part(box(0.44, 0.06, 0.44), mats.darkWoodMat, 0, 0.45, 0, true),
      part(box(0.4, 0.08, 0.4), fabricTealMat, 0, 0.51, 0),
      part(box(0.055, 0.48, 0.055), mats.oakMat, -0.18, 0.72, -0.18),
      part(box(0.055, 0.48, 0.055), mats.oakMat, 0.18, 0.72, -0.18),
      part(box(0.42, 0.24, 0.07), fabricTealMat, 0, 0.82, -0.18, true),
      part(box(0.44, 0.04, 0.08), fabricCreamMat, 0, 0.95, -0.18),
    );
  });

  const objOakBistroTable = registerItem('objOakBistroTable', (g) => {
    // Mesa bistró estilo tycoon con mantel crema + cubremantel rojo vibrante y sillas acolchadas
    g.add(
      part(cyl(0.2, 0.26, 0.06, 10), mats.darkWoodMat, 0, 0.03, 0),
      part(cyl(0.052, 0.065, 0.64, 8), mats.darkWoodMat, 0, 0.36, 0, true),
      part(box(0.7, 0.42, 0.66), fabricCreamMat, 0, 0.51, 0, true),
      part(box(0.74, 0.13, 0.7), fabricCoralMat, 0, 0.68, 0, true),
      part(box(0.68, 0.024, 0.64), fabricCreamMat, 0, 0.745, 0),
      // Vajilla limpia: plato de porcelana + pastelito dorado + taza blanca + jarrita turquesa
      part(cyl(0.11, 0.09, 0.02, 10), ceramicWhiteMat, -0.14, 0.768, 0.08),
      part(sph(0.062, 8, 6), crustGoldMat, -0.14, 0.798, 0.08),
      part(cyl(0.052, 0.042, 0.078, 8), ceramicWhiteMat, 0.15, 0.796, 0.09),
      part(cyl(0.038, 0.046, 0.11, 8), ceramicTealMat, 0.03, 0.81, -0.13),
      part(sph(0.042, 7, 6), roseMat, 0.03, 0.885, -0.13),
    );
    // Dos sillas laterales integradas para sentarse (mantiene exacto x = -0.44 y +0.44)
    for (const side of [-1, 1]) {
      const cx = side * 0.44;
      const bx = side * 0.57;
      g.add(
        part(box(0.32, 0.055, 0.34), mats.darkWoodMat, cx, 0.42, 0, true),
        part(box(0.3, 0.07, 0.32), fabricCoralMat, cx, 0.475, 0),
        part(cyl(0.02, 0.02, 0.41, 6), mats.darkWoodMat, cx - 0.12, 0.205, -0.12),
        part(cyl(0.02, 0.02, 0.41, 6), mats.darkWoodMat, cx + 0.12, 0.205, -0.12),
        part(cyl(0.02, 0.02, 0.41, 6), mats.darkWoodMat, cx - 0.12, 0.205, 0.12),
        part(cyl(0.02, 0.02, 0.41, 6), mats.darkWoodMat, cx + 0.12, 0.205, 0.12),
        part(box(0.06, 0.4, 0.32), fabricCoralMat, bx, 0.67, 0, true),
        part(box(0.068, 0.045, 0.34), fabricCreamMat, bx, 0.88, 0),
      );
    }
  });

  const objCopperBarStool = registerItem('objCopperBarStool', (g) => {
    for (const sx of [-0.15, 0.15]) {
      for (const sz of [-0.15, 0.15]) {
        g.add(part(cyl(0.022, 0.024, 0.66, 6), mats.darkWoodMat, sx, 0.33, sz));
      }
    }
    const ring = part(torus(0.18, 0.018, 6, 14), mats.brassMat, 0, 0.24, 0);
    ring.rotation.x = Math.PI / 2;
    g.add(
      ring,
      part(cyl(0.22, 0.22, 0.05, 12), mats.copperMat, 0, 0.68, 0, true),
      part(cyl(0.2, 0.2, 0.09, 12), fabricCoralMat, 0, 0.745, 0, true),
      part(cyl(0.205, 0.205, 0.022, 12), fabricCreamMat, 0, 0.705, 0),
    );
  });

  const objRoundCafeTable = registerItem('objRoundCafeTable', (g) => {
    g.add(
      part(cyl(0.19, 0.26, 0.07, 10), mats.brassMat, 0, 0.035, 0),
      part(cyl(0.05, 0.065, 0.66, 8), mats.darkWoodMat, 0, 0.37, 0, true),
      part(cyl(0.41, 0.41, 0.055, 14), mats.marbleMat, 0, 0.73, 0, true),
      part(cyl(0.425, 0.425, 0.028, 14), mats.brassMat, 0, 0.708, 0),
      part(cyl(0.1, 0.085, 0.02, 10), ceramicWhiteMat, -0.13, 0.768, 0.06),
      part(sph(0.055, 8, 6), crustGoldMat, -0.13, 0.795, 0.06),
      part(cyl(0.052, 0.044, 0.11, 8), ceramicTealMat, 0.1, 0.812, -0.06),
      part(sph(0.045, 7, 6), roseMat, 0.1, 0.89, -0.06),
    );
    // Dos sillas parisinas laterales (x = -0.44 y +0.44)
    for (const side of [-1, 1]) {
      const cx = side * 0.44;
      const bx = side * 0.56;
      g.add(
        part(cyl(0.17, 0.17, 0.05, 10), mats.brassMat, cx, 0.425, 0, true),
        part(cyl(0.158, 0.158, 0.068, 10), fabricCoralMat, cx, 0.475, 0),
        part(cyl(0.018, 0.018, 0.42, 6), mats.ironMat, cx - 0.1, 0.21, -0.1),
        part(cyl(0.018, 0.018, 0.42, 6), mats.ironMat, cx + 0.1, 0.21, -0.1),
        part(cyl(0.018, 0.018, 0.42, 6), mats.ironMat, cx - 0.1, 0.21, 0.1),
        part(cyl(0.018, 0.018, 0.42, 6), mats.ironMat, cx + 0.1, 0.21, 0.1),
        part(box(0.05, 0.36, 0.3), fabricCoralMat, bx, 0.65, 0, true),
        part(box(0.058, 0.04, 0.32), mats.brassMat, bx, 0.84, 0),
      );
    }
  });

  const objTuftedBench = registerItem('objTuftedBench', (g) => {
    makeStandBase(g, 0.86, 0.46, 0.44, mats.oakMat, mats.darkWoodMat);
    g.add(
      part(box(0.82, 0.11, 0.4), fabricCoralMat, 0, 0.505, 0, true),
      part(box(0.82, 0.28, 0.09), fabricCoralMat, 0, 0.68, -0.17, true),
      part(box(0.84, 0.045, 0.1), fabricCreamMat, 0, 0.83, -0.17),
      part(box(0.065, 0.34, 0.42), mats.oakMat, -0.4, 0.61, 0),
      part(box(0.065, 0.34, 0.42), mats.oakMat, 0.4, 0.61, 0),
    );
  });

  const objTrayOrganizer = registerItem('objTrayOrganizer', (g) => {
    makeStandBase(g, 0.72, 0.72, 0.54, mats.steelMat, mats.darkSteelMat);
    for (const sx of [-0.31, 0.31]) {
      g.add(part(box(0.04, 0.56, 0.46), mats.steelMat, sx, 1.0, 0));
    }
    for (let i = 0; i < 4; i++) {
      g.add(part(box(0.56, 0.03, 0.42), i % 2 === 0 ? mats.oakMat : mats.steelMat, 0, 0.82 + i * 0.12, 0, i === 3));
    }
    g.add(part(box(0.68, 0.05, 0.48), mats.oakMat, 0, 1.3, 0, true));
  });

  const objSpiceCrateRack = registerItem('objSpiceCrateRack', (g) => {
    makeStandBase(g, 0.74, 0.68, 0.52, mats.oakMat, mats.darkWoodMat);
    g.add(
      part(box(0.66, 0.5, 0.06), mats.darkWoodMat, 0, 0.94, -0.2),
      part(box(0.28, 0.18, 0.3), wickerMat, -0.17, 0.78, 0.02, true),
      part(box(0.28, 0.18, 0.3), wickerMat, 0.17, 0.78, 0.02, true),
      part(cyl(0.05, 0.05, 0.14, 8), terracottaMat, -0.18, 0.94, 0.02),
      part(cyl(0.05, 0.05, 0.14, 8), wheatGoldMat, 0, 0.94, 0.02),
      part(cyl(0.05, 0.05, 0.14, 8), chocoMat, 0.18, 0.94, 0.02),
    );
  });

  const objCutleryCondimentBar = registerItem('objCutleryCondimentBar', (g) => {
    makeCabinetBase(g, 0.62, 0.84, 0.42, mats.darkWoodMat, mats.oakMat);
    g.add(
      part(box(0.54, 0.16, 0.32), mats.oakMat, 0, 0.92, 0, true),
      part(box(0.24, 0.22, 0.16), ceramicWhiteMat, -0.15, 1.05, 0),
      part(cyl(0.042, 0.048, 0.22, 8), mats.brassMat, 0.08, 1.05, -0.06),
      part(cyl(0.042, 0.048, 0.22, 8), mats.glassMat, 0.18, 1.05, -0.06),
      part(box(0.56, 0.18, 0.06), mats.darkWoodMat, 0, 1.01, -0.16),
    );
  });

  const objTastingBar = registerItem('objTastingBar', (g) => {
    makeCabinetBase(g, 0.88, 0.96, 0.52, mats.darkWoodMat, mats.marbleMat);
    g.add(
      part(cyl(0.02, 0.02, 0.82, 6), mats.brassMat, 0, 0.16, 0.3).rotateZ(Math.PI / 2),
      part(cyl(0.14, 0.14, 0.03, 10), ceramicWhiteMat, -0.2, 0.98, 0),
      part(sph(0.12, 8, 6), mats.glassMat, -0.2, 1.03, 0),
      part(cyl(0.13, 0.13, 0.03, 10), ceramicWhiteMat, 0.2, 0.98, 0),
      part(sph(0.07, 8, 6), crustGoldMat, 0.2, 1.03, 0),
    );
  });

  const objMenuStandPodium = registerItem('objMenuStandPodium', (g) => {
    g.add(
      part(cyl(0.15, 0.18, 0.05, 10), mats.marbleMat, 0, 0.025, 0, true),
      part(cyl(0.03, 0.036, 0.34, 8), mats.brassMat, 0, 0.21, 0, true),
    );
    const board = part(box(0.46, 0.045, 0.34), mats.oakMat, 0, 0.4, 0.02, true);
    board.rotation.x = 0.42;
    const sheet = part(box(0.38, 0.018, 0.27), fabricCreamMat, 0, 0.42, 0.03);
    sheet.rotation.x = 0.42;
    g.add(board, sheet);
  });

  const objWickerBreadShelf = registerItem('objWickerBreadShelf', (g) => {
    for (const sx of [-0.36, 0.36]) {
      for (const sz of [-0.22, 0.22]) {
        g.add(part(box(0.05, 1.48, 0.05), mats.darkWoodMat, sx, 0.74, sz));
      }
    }
    [0.24, 0.68, 1.12, 1.48].forEach((y, idx) => {
      g.add(part(box(0.78, 0.04, 0.48), mats.oakMat, 0, y, 0, idx === 3));
      if (idx < 3) {
        g.add(
          part(box(0.3, 0.14, 0.34), wickerMat, -0.18, y + 0.09, 0.02),
          part(box(0.3, 0.14, 0.34), wickerMat, 0.18, y + 0.09, 0.02),
          part(sph(0.075, 8, 6), crustGoldMat, -0.18, y + 0.17, 0.02),
          part(sph(0.075, 8, 6), crustGoldMat, 0.18, y + 0.17, 0.02),
        );
      }
    });
  });

  const objFlourBinCart = registerItem('objFlourBinCart', (g) => {
    for (const sx of [-0.24, 0.24]) {
      for (const sz of [-0.22, 0.22]) {
        g.add(part(cyl(0.05, 0.05, 0.04, 8), mats.ironMat, sx, 0.05, sz).rotateZ(Math.PI / 2));
      }
    }
    g.add(
      part(box(0.64, 0.56, 0.58), mats.steelMat, 0, 0.38, 0, true),
      part(box(0.68, 0.08, 0.62), mats.oakMat, 0, 0.7, 0, true),
      part(box(0.56, 0.05, 0.28), mats.flourMoundMat, 0, 0.75, 0.08),
      part(box(0.06, 0.22, 0.52), mats.brassMat, -0.36, 0.64, 0),
    );
  });

  const objGlassPastryCase = registerItem('objGlassPastryCase', (g) => {
    makeCabinetBase(g, 0.82, 0.72, 0.56, mats.oakMat, mats.marbleMat);
    g.add(
      part(box(0.7, 0.42, 0.04), fabricCoralMat, 0, 0.37, 0.285),
      part(box(0.74, 0.05, 0.045), fabricCreamMat, 0, 0.58, 0.285),
      part(box(0.76, 0.54, 0.48), mats.glassMat, 0, 1.0, 0),
      part(box(0.82, 0.06, 0.54), fabricCreamMat, 0, 1.29, 0, true),
      part(box(0.78, 0.03, 0.5), mats.brassMat, 0, 1.255, 0),
      part(box(0.68, 0.035, 0.38), ceramicWhiteMat, 0, 0.98, 0),
      part(sph(0.078, 8, 6), crustGoldMat, -0.18, 0.82, 0),
      part(sph(0.078, 8, 6), roseMat, 0.18, 0.82, 0),
      part(sph(0.072, 8, 6), chocoMat, -0.12, 1.05, 0),
      part(sph(0.072, 8, 6), wheatGoldMat, 0.14, 1.05, 0),
    );
    for (const sx of [-0.38, 0.38]) {
      for (const sz of [-0.24, 0.24]) {
        g.add(part(box(0.042, 0.56, 0.042), mats.brassMat, sx, 1.0, sz));
      }
    }
  });

  const objPackagingStation = registerItem('objPackagingStation', (g) => {
    makeStandBase(g, 0.84, 0.78, 0.58, mats.oakMat, mats.darkWoodMat);
    g.add(
      part(box(0.24, 0.14, 0.22), fabricCreamMat, -0.22, 0.85, 0.04, true),
      part(box(0.22, 0.12, 0.2), fabricCreamMat, -0.22, 0.98, 0.04),
      part(box(0.22, 0.1, 0.22), fabricCoralMat, 0.2, 0.83, -0.06),
      part(cyl(0.07, 0.07, 0.05, 10), roseMat, 0.14, 0.96, 0.12).rotateZ(Math.PI / 2),
      part(box(0.04, 0.24, 0.04), mats.brassMat, 0.24, 0.9, 0.12),
    );
  });

  const objBoutiqueCheckoutDesk = registerItem('objBoutiqueCheckoutDesk', (g) => {
    // Mostrador de recepción boutique en rojo carmesí con molduras crema y pantalla turquesa
    makeCabinetBase(g, 0.88, 0.88, 0.58, fabricCoralMat, mats.marbleMat);
    g.add(
      part(box(0.86, 0.055, 0.04), fabricCreamMat, 0, 0.68, 0.295),
      part(box(0.86, 0.055, 0.04), fabricCreamMat, 0, 0.24, 0.295),
      part(box(0.56, 0.24, 0.03), mats.oakMat, 0, 0.46, 0.295),
      part(box(0.28, 0.14, 0.22), fabricCreamMat, 0.16, 0.95, 0, true),
      part(box(0.26, 0.2, 0.06), fabricCreamMat, 0.16, 1.1, -0.04, true),
      part(box(0.21, 0.14, 0.03), ceramicTealMat, 0.16, 1.1, -0.01),
      part(cyl(0.055, 0.068, 0.042, 10), mats.brassMat, -0.22, 0.905, 0.12),
    );
  });

  // =========================================================================
  // 2) 15 ADORNOS 3D
  // =========================================================================

  const ornTerracottaOlivePot = registerItem('ornTerracottaOlivePot', (g) => {
    g.add(
      part(cyl(0.18, 0.13, 0.26, 10), terracottaMat, 0, 0.13, 0, true),
      part(cyl(0.16, 0.16, 0.035, 10), soilMat, 0, 0.25, 0),
      part(cyl(0.034, 0.05, 0.4, 7), mats.darkWoodMat, 0, 0.43, 0, true),
      part(sph(0.2, 8, 7), oliveLeafMat, 0, 0.68, 0, true),
      part(sph(0.14, 8, 6), sageLeafMat, 0.11, 0.6, 0.07),
      part(sph(0.13, 8, 6), oliveLeafMat, -0.11, 0.62, -0.05),
    );
  });

  const ornWovenBreadBaskets = registerItem('ornWovenBreadBaskets', (g) => {
    g.add(
      part(box(0.56, 0.06, 0.42), mats.oakMat, 0, 0.03, 0, true),
      part(cyl(0.19, 0.14, 0.16, 10), wickerMat, -0.13, 0.14, 0.03, true),
      part(cyl(0.16, 0.12, 0.14, 10), wickerMat, 0.14, 0.13, -0.03),
      part(sph(0.075, 8, 6), crustGoldMat, -0.13, 0.22, 0.03),
      part(cyl(0.04, 0.04, 0.28, 7), crustGoldMat, 0.14, 0.23, -0.03).rotateZ(0.45),
    );
  });

  const ornLavenderPlanterBox = registerItem('ornLavenderPlanterBox', (g) => {
    g.add(
      part(box(0.74, 0.32, 0.42), mats.oakMat, 0, 0.2, 0, true),
      part(box(0.66, 0.06, 0.34), soilMat, 0, 0.35, 0),
    );
    [-0.22, 0, 0.22].forEach((px) => {
      g.add(
        part(sph(0.12, 7, 6), sageLeafMat, px, 0.42, 0),
        part(cone(0.055, 0.24, 6), lavenderMat, px, 0.56, 0.04),
        part(cone(0.05, 0.22, 6), lavenderMat, px + 0.06, 0.54, -0.04),
      );
    });
  });

  const ornBrassTableLamp = registerItem('ornBrassTableLamp', (g) => {
    g.add(
      part(cyl(0.12, 0.15, 0.055, 10), mats.brassMat, 0, 0.028, 0, true),
      part(cyl(0.032, 0.042, 0.3, 8), mats.brassMat, 0, 0.19, 0, true),
      part(cyl(0.13, 0.22, 0.22, 12), fabricCreamMat, 0, 0.41, 0, true),
      part(sph(0.06, 8, 6), mats.lampGlowMat, 0, 0.34, 0),
    );
  });

  const ornArtisanPaintingFrame = registerItem('ornArtisanPaintingFrame', (g) => {
    const legL = part(box(0.05, 1.28, 0.05), mats.oakMat, -0.24, 0.62, 0.06, true);
    legL.rotation.z = -0.12;
    const legR = part(box(0.05, 1.28, 0.05), mats.oakMat, 0.24, 0.62, 0.06, true);
    legR.rotation.z = 0.12;
    const legB = part(box(0.05, 1.24, 0.05), mats.darkWoodMat, 0, 0.58, -0.2);
    legB.rotation.x = 0.28;
    const frame = part(box(0.64, 0.52, 0.05), mats.brassMat, 0, 0.92, 0.05, true);
    frame.rotation.x = -0.14;
    const canvas = part(box(0.54, 0.42, 0.06), canvasArtMat, 0, 0.92, 0.055);
    canvas.rotation.x = -0.14;
    const artBread = part(sph(0.11, 8, 6), crustGoldMat, 0, 0.91, 0.085);
    g.add(legL, legR, legB, frame, canvas, artBread);
  });

  const ornMiniGarlandStand = registerItem('ornMiniGarlandStand', (g) => {
    g.add(
      part(cyl(0.18, 0.22, 0.08, 10), mats.ironMat, 0, 0.04, 0, true),
      part(cyl(0.032, 0.04, 1.56, 8), mats.brassMat, 0, 0.82, 0, true),
    );
    const arch = part(torus(0.24, 0.025, 6, 12, Math.PI), oliveLeafMat, 0, 1.58, 0);
    g.add(arch);
    [-0.22, -0.1, 0.04, 0.18].forEach((bx, i) => {
      g.add(part(sph(0.045, 7, 6), neonGlowMat, bx, 1.62 + (i % 2) * 0.09, 0));
    });
  });

  const ornVintageWallClock = registerItem('ornVintageWallClock', (g) => {
    g.add(
      part(box(0.46, 0.14, 0.36), mats.darkWoodMat, 0, 0.07, 0, true),
      part(box(0.32, 1.24, 0.24), mats.oakMat, 0, 0.74, 0, true),
      part(cyl(0.22, 0.22, 0.08, 14), mats.brassMat, 0, 1.38, 0.04, true).rotateX(Math.PI / 2),
      part(cyl(0.18, 0.18, 0.09, 14), ceramicWhiteMat, 0, 1.38, 0.05).rotateX(Math.PI / 2),
      part(box(0.02, 0.11, 0.02), mats.ironMat, 0, 1.41, 0.11),
      part(box(0.09, 0.02, 0.02), mats.ironMat, 0.04, 1.38, 0.11),
    );
  });

  const ornGoldenWheatSheaf = registerItem('ornGoldenWheatSheaf', (g) => {
    g.add(
      part(cyl(0.13, 0.16, 0.28, 10), terracottaMat, 0, 0.14, 0, true),
      part(cyl(0.14, 0.14, 0.045, 10), fabricCoralMat, 0, 0.24, 0),
    );
    [-0.22, -0.08, 0.08, 0.22].forEach((ang, i) => {
      const stalk = part(cyl(0.013, 0.016, 0.48, 6), wheatGoldMat, Math.sin(ang) * 0.09, 0.48, (i % 2 ? 0.03 : -0.03));
      stalk.rotation.z = -ang;
      const head = part(cone(0.04, 0.14, 6), wheatGoldMat, Math.sin(ang) * 0.18, 0.71, (i % 2 ? 0.03 : -0.03));
      head.rotation.z = -ang;
      g.add(stalk, head);
    });
  });

  const ornRoseVasePedestal = registerItem('ornRoseVasePedestal', (g) => {
    g.add(
      part(box(0.42, 0.08, 0.42), mats.marbleMat, 0, 0.04, 0, true),
      part(cyl(0.14, 0.16, 0.68, 10), mats.marbleMat, 0, 0.42, 0, true),
      part(cyl(0.14, 0.11, 0.26, 10), ceramicTealMat, 0, 0.89, 0, true),
      part(sph(0.15, 8, 6), oliveLeafMat, 0, 1.06, 0),
      part(sph(0.065, 7, 6), roseMat, -0.07, 1.16, 0.06),
      part(sph(0.065, 7, 6), roseMat, 0.08, 1.14, 0.03),
      part(sph(0.065, 7, 6), roseMat, 0, 1.2, -0.06),
    );
  });

  const ornHangingHerbRack = registerItem('ornHangingHerbRack', (g) => {
    for (const sx of [-0.34, 0.34]) {
      g.add(
        part(cyl(0.08, 0.1, 0.06, 8), mats.darkWoodMat, sx, 0.03, 0),
        part(cyl(0.028, 0.032, 1.38, 8), mats.oakMat, sx, 0.72, 0, true),
      );
    }
    g.add(part(cyl(0.022, 0.022, 0.76, 8), mats.brassMat, 0, 1.38, 0).rotateZ(Math.PI / 2));
    [-0.2, 0, 0.2].forEach((hx, i) => {
      g.add(part(cone(0.08, 0.28, 7), i % 2 === 0 ? sageLeafMat : oliveLeafMat, hx, 1.22, 0).rotateX(Math.PI));
    });
  });

  const ornCeramicCookieJars = registerItem('ornCeramicCookieJars', (g) => {
    g.add(part(box(0.56, 0.045, 0.32), mats.oakMat, 0, 0.022, 0, true));
    [-0.18, 0, 0.18].forEach((jx, idx) => {
      g.add(
        part(cyl(0.075, 0.08, 0.22, 10), mats.glassMat, jx, 0.15, 0),
        part(cyl(0.07, 0.07, 0.038, 10), mats.brassMat, jx, 0.28, 0),
        part(sph(0.05, 7, 6), idx === 1 ? chocoMat : crustGoldMat, jx, 0.12, 0),
      );
    });
  });

  const ornNeonCroissantSign = registerItem('ornNeonCroissantSign', (g) => {
    g.add(
      part(cyl(0.2, 0.22, 0.06, 10), mats.darkSteelMat, 0, 0.03, 0, true),
      part(cyl(0.03, 0.03, 0.9, 8), mats.darkSteelMat, 0, 0.48, 0),
      part(box(0.76, 0.52, 0.06), mats.darkSteelMat, 0, 1.15, 0, true),
    );
    const arc = part(torus(0.16, 0.042, 7, 14, Math.PI * 1.25), neonGlowMat, 0, 1.15, 0.045);
    arc.rotation.z = -0.35;
    g.add(arc);
  });

  const ornParisianStreetLamp = registerItem('ornParisianStreetLamp', (g) => {
    g.add(
      part(cyl(0.16, 0.24, 0.14, 10), mats.ironMat, 0, 0.07, 0, true),
      part(cyl(0.04, 0.06, 1.56, 8), mats.ironMat, 0, 0.9, 0, true),
      part(box(0.56, 0.04, 0.04), mats.brassMat, 0, 1.66, 0),
    );
    for (const lx of [-0.24, 0.24]) {
      g.add(
        part(cyl(0.1, 0.07, 0.22, 8), mats.lampGlowMat, lx, 1.52, 0),
        part(cone(0.13, 0.12, 8), mats.ironMat, lx, 1.68, 0),
      );
    }
  });

  const ornChocolateFountain = registerItem('ornChocolateFountain', (g) => {
    g.add(
      part(cyl(0.24, 0.18, 0.09, 12), mats.brassMat, 0, 0.045, 0, true),
      part(cyl(0.21, 0.21, 0.035, 12), chocoMat, 0, 0.09, 0),
      part(cyl(0.055, 0.075, 0.4, 10), chocoMat, 0, 0.29, 0),
      part(cyl(0.15, 0.15, 0.035, 10), chocoMat, 0, 0.25, 0),
      part(cyl(0.1, 0.1, 0.035, 10), chocoMat, 0, 0.4, 0),
    );
  });

  const ornMasterTrophyCase = registerItem('ornMasterTrophyCase', (g) => {
    makeCabinetBase(g, 0.72, 0.74, 0.5, mats.darkWoodMat, mats.oakMat);
    g.add(
      part(box(0.58, 0.62, 0.4), mats.glassMat, 0, 1.05, 0),
      part(box(0.64, 0.06, 0.46), mats.darkWoodMat, 0, 1.38, 0, true),
      part(box(0.6, 0.025, 0.42), mats.brassMat, 0, 1.35, 0),
      part(cyl(0.09, 0.11, 0.06, 10), mats.brassMat, 0, 0.77, 0),
      part(cyl(0.12, 0.06, 0.22, 10), wheatGoldMat, 0, 0.92, 0),
      part(sph(0.06, 8, 6), mats.brassMat, 0, 1.06, 0),
    );
    for (const sx of [-0.29, 0.29]) {
      for (const sz of [-0.2, 0.2]) {
        g.add(part(box(0.04, 0.62, 0.04), mats.darkWoodMat, sx, 1.05, sz));
      }
    }
  });

  // =========================================================================
  // 3) 15 MÁQUINAS DE PANADERÍA
  // =========================================================================

  const machChilledJuiceDispenser = registerItem('machChilledJuiceDispenser', (g) => {
    makeCabinetBase(g, 0.72, 0.72, 0.52, mats.steelMat, mats.darkSteelMat);
    g.add(
      part(box(0.64, 0.12, 0.44), mats.steelMat, 0, 0.78, 0, true),
      part(box(0.24, 0.38, 0.26), juiceOrangeMat, -0.15, 1.03, 0),
      part(box(0.24, 0.38, 0.26), juiceBerryMat, 0.15, 1.03, 0),
      part(box(0.26, 0.04, 0.28), mats.darkSteelMat, -0.15, 1.24, 0),
      part(box(0.26, 0.04, 0.28), mats.darkSteelMat, 0.15, 1.24, 0),
    );
  });

  const machGrainMill = registerItem('machGrainMill', (g) => {
    makeStandBase(g, 0.7, 0.62, 0.58, mats.oakMat, mats.darkWoodMat);
    g.add(
      part(cyl(0.22, 0.22, 0.36, 12), mats.oakMat, 0, 0.82, 0, true),
      part(cyl(0.28, 0.1, 0.36, 12), mats.copperMat, 0, 1.18, 0, true),
      part(cyl(0.24, 0.24, 0.04, 12), wheatGoldMat, 0, 1.35, 0),
      part(box(0.18, 0.08, 0.22), mats.steelMat, 0, 0.68, 0.26),
    );
  });

  const machBreadSlicer = registerItem('machBreadSlicer', (g) => {
    makeCabinetBase(g, 0.72, 0.7, 0.54, mats.steelMat, mats.darkSteelMat);
    g.add(
      part(box(0.56, 0.42, 0.44), mats.steelMat, 0, 0.91, -0.02, true),
      part(box(0.36, 0.22, 0.18), mats.glassMat, 0, 1.0, 0.16),
      part(box(0.28, 0.1, 0.14), crustGoldMat, 0, 0.82, 0.18),
      part(box(0.06, 0.24, 0.04), mats.machineAccentMat, 0.28, 1.0, 0.16),
    );
  });

  const machPlanetaryBeatMixer = registerItem('machPlanetaryBeatMixer', (g) => {
    makeStandBase(g, 0.7, 0.68, 0.58, mats.marbleMat, mats.darkSteelMat);
    g.add(
      part(box(0.26, 0.52, 0.3), mats.machineAccentMat, 0, 0.94, -0.1, true),
      part(box(0.28, 0.16, 0.46), mats.machineAccentMat, 0, 1.24, 0.02, true),
      part(cyl(0.18, 0.14, 0.24, 12), mats.steelMat, 0, 0.8, 0.12),
      part(cyl(0.02, 0.02, 0.24, 6), mats.steelMat, 0, 1.04, 0.12),
    );
  });

  const machEspressoBarista = registerItem('machEspressoBarista', (g) => {
    makeCabinetBase(g, 0.78, 0.76, 0.54, mats.darkWoodMat, mats.marbleMat);
    g.add(
      part(box(0.64, 0.38, 0.36), mats.steelMat, 0, 0.95, -0.04, true),
      part(box(0.6, 0.08, 0.3), mats.brassMat, 0, 1.16, -0.04),
      part(cyl(0.04, 0.04, 0.1, 8), ceramicWhiteMat, -0.15, 0.82, 0.16),
      part(cyl(0.04, 0.04, 0.1, 8), ceramicWhiteMat, 0.15, 0.82, 0.16),
    );
  });

  const machCreamWhipper = registerItem('machCreamWhipper', (g) => {
    makeCabinetBase(g, 0.68, 0.72, 0.52, mats.steelMat, mats.marbleMat);
    g.add(
      part(box(0.46, 0.36, 0.38), iceBodyMat, 0, 0.9, -0.02, true),
      part(cyl(0.15, 0.15, 0.12, 10), mats.steelMat, 0, 1.14, -0.02),
      part(cyl(0.03, 0.04, 0.18, 8), mats.brassMat, 0, 0.94, 0.2),
      part(box(0.12, 0.04, 0.02), mats.greenLedMat, 0.16, 1.0, 0.18),
    );
  });

  const machGlazeWarmer = registerItem('machGlazeWarmer', (g) => {
    makeCabinetBase(g, 0.74, 0.74, 0.54, mats.steelMat, mats.darkSteelMat);
    g.add(
      part(cyl(0.14, 0.14, 0.16, 10), mats.copperMat, -0.16, 0.82, 0, true),
      part(cyl(0.14, 0.14, 0.16, 10), mats.copperMat, 0.16, 0.82, 0, true),
      part(cyl(0.12, 0.12, 0.03, 10), chocoMat, -0.16, 0.89, 0),
      part(cyl(0.12, 0.12, 0.03, 10), fabricCoralMat, 0.16, 0.89, 0),
      part(box(0.1, 0.04, 0.02), emberGlowMat, 0, 0.76, 0.28),
    );
  });

  const machStoneDeckOven = registerItem('machStoneDeckOven', (g) => {
    makeStandBase(g, 0.86, 0.54, 0.72, mats.darkWoodMat, mats.ironMat);
    g.add(
      part(box(0.84, 0.66, 0.68), terracottaMat, 0, 0.87, 0, true),
      part(box(0.62, 0.32, 0.06), mats.ironMat, 0, 0.84, 0.34),
      part(box(0.5, 0.2, 0.04), emberGlowMat, 0, 0.82, 0.36),
      part(box(0.66, 0.05, 0.12), mats.marbleMat, 0, 0.67, 0.37),
      part(box(0.88, 0.08, 0.72), mats.marbleMat, 0, 1.24, 0, true),
      part(box(0.82, 0.05, 0.66), mats.copperMat, 0, 1.3, 0),
      part(cyl(0.1, 0.12, 0.56, 8), mats.ironMat, 0, 1.56, -0.14),
    );
  });

  const machPastryRollerMini = registerItem('machPastryRollerMini', (g) => {
    makeStandBase(g, 0.82, 0.7, 0.54, mats.steelMat, mats.darkSteelMat);
    g.add(
      part(box(0.76, 0.04, 0.38), fabricCreamMat, 0, 0.74, 0),
      part(box(0.44, 0.03, 0.28), mats.doughMat, 0, 0.77, 0),
      part(box(0.16, 0.3, 0.44), mats.machineAccentMat, 0, 0.9, 0, true),
      part(cyl(0.055, 0.055, 0.4, 10), mats.steelMat, 0, 0.84, 0).rotateX(Math.PI / 2),
    );
  });

  const machColdGelatoDisplay = registerItem('machColdGelatoDisplay', (g) => {
    makeCabinetBase(g, 0.86, 0.72, 0.6, iceBodyMat, mats.steelMat);
    g.add(
      part(box(0.8, 0.42, 0.52), mats.glassMat, 0, 0.93, 0),
      part(box(0.84, 0.04, 0.56), mats.darkSteelMat, 0, 1.15, 0),
      part(box(0.28, 0.08, 0.22), fabricCreamMat, -0.2, 0.78, 0.08),
      part(box(0.28, 0.08, 0.22), fabricCoralMat, 0.2, 0.78, 0.08),
      part(box(0.28, 0.08, 0.22), chocoMat, -0.2, 0.78, -0.14),
      part(box(0.28, 0.08, 0.22), oliveLeafMat, 0.2, 0.78, -0.14),
    );
    for (const sx of [-0.4, 0.4]) {
      for (const sz of [-0.26, 0.26]) {
        g.add(part(box(0.036, 0.44, 0.036), mats.darkSteelMat, sx, 0.93, sz));
      }
    }
  });

  const machFermentationProofer = registerItem('machFermentationProofer', (g) => {
    g.add(
      part(box(0.82, 1.66, 0.68), mats.steelMat, 0, 0.83, 0, true),
      part(box(0.68, 0.14, 0.72), mats.darkSteelMat, 0, 1.68, 0, true),
      part(box(0.32, 1.28, 0.03), mats.darkSteelMat, -0.17, 0.84, 0.335),
      part(box(0.32, 1.28, 0.03), mats.darkSteelMat, 0.17, 0.84, 0.335),
      part(box(0.28, 1.24, 0.05), mats.glassMat, -0.17, 0.84, 0.34),
      part(box(0.28, 1.24, 0.05), mats.glassMat, 0.17, 0.84, 0.34),
      part(box(0.03, 0.2, 0.04), mats.brassMat, -0.05, 0.84, 0.37),
      part(box(0.03, 0.2, 0.04), mats.brassMat, 0.05, 0.84, 0.37),
      part(box(0.18, 0.05, 0.03), mats.greenLedMat, 0, 1.66, 0.37),
    );
    [0.45, 0.85, 1.22].forEach((ty) => {
      g.add(part(sph(0.08, 7, 6), mats.doughMat, -0.16, ty, 0.1));
      g.add(part(sph(0.08, 7, 6), mats.doughMat, 0.16, ty, 0.1));
    });
  });

  const machCocoaRoaster = registerItem('machCocoaRoaster', (g) => {
    makeCabinetBase(g, 0.82, 0.52, 0.64, mats.darkSteelMat, mats.steelMat);
    g.add(
      part(cyl(0.22, 0.22, 0.58, 12), mats.copperMat, 0, 0.88, -0.04, true).rotateZ(Math.PI / 2),
      part(cyl(0.18, 0.08, 0.28, 10), mats.brassMat, 0, 1.24, -0.04, true),
      part(cyl(0.22, 0.22, 0.14, 12), mats.steelMat, 0, 0.62, 0.24),
      part(cyl(0.07, 0.07, 0.56, 8), mats.darkSteelMat, -0.24, 1.2, -0.18),
    );
  });

  const machCupcakeDepositor = registerItem('machCupcakeDepositor', (g) => {
    makeStandBase(g, 0.76, 0.72, 0.58, mats.steelMat, mats.darkSteelMat);
    g.add(
      part(box(0.54, 0.04, 0.36), mats.darkSteelMat, 0, 0.74, 0.04),
      part(box(0.08, 0.58, 0.1), mats.steelMat, -0.28, 1.0, -0.14),
      part(box(0.08, 0.58, 0.1), mats.steelMat, 0.28, 1.0, -0.14),
      part(cyl(0.24, 0.1, 0.34, 12), mats.steelMat, 0, 1.24, 0.02, true),
      part(cyl(0.025, 0.02, 0.14, 6), mats.brassMat, -0.1, 0.98, 0.04),
      part(cyl(0.025, 0.02, 0.14, 6), mats.brassMat, 0.1, 0.98, 0.04),
    );
  });

  const machSteamRotaryOven = registerItem('machSteamRotaryOven', (g) => {
    g.add(
      part(box(0.88, 1.82, 0.78), mats.steelMat, 0, 0.91, 0, true),
      part(box(0.92, 0.18, 0.82), mats.darkSteelMat, 0, 1.88, 0, true),
      part(box(0.46, 1.18, 0.06), emberGlowMat, -0.08, 0.98, 0.39),
      part(box(0.18, 0.92, 0.06), mats.darkSteelMat, 0.28, 1.04, 0.39),
      part(box(0.12, 0.06, 0.02), mats.greenLedMat, 0.28, 1.4, 0.43),
      part(cyl(0.11, 0.13, 0.42, 8), mats.steelMat, 0, 2.16, -0.16),
    );
  });

  const machColdBlastChiller = registerItem('machColdBlastChiller', (g) => {
    g.add(
      part(box(0.84, 1.62, 0.72), iceBodyMat, 0, 0.81, 0, true),
      part(box(0.74, 1.22, 0.06), mats.steelMat, 0, 0.76, 0.36),
      part(box(0.05, 0.46, 0.06), mats.darkSteelMat, 0.28, 0.84, 0.41),
      part(box(0.68, 0.24, 0.06), mats.darkSteelMat, 0, 1.48, 0.36),
      part(box(0.16, 0.06, 0.03), ceramicTealMat, 0, 1.48, 0.4),
    );
  });

  const machVendingSnacks = registerItem('machVendingSnacks', (g) => {
    g.add(
      part(box(0.72, 1.74, 0.64), mats.steelMat, 0, 0.87, 0, true),
      part(box(0.64, 1.34, 0.08), mats.glassMat, 0, 0.88, 0.32),
      part(box(0.22, 0.16, 0.06), mats.darkSteelMat, 0.18, 0.28, 0.34),
      part(box(0.04, 0.04, 0.02), neonGlowMat, 0.24, 0.32, 0.37),
      part(box(0.56, 0.12, 0.06), mats.darkSteelMat, 0, 1.58, 0.34),
      part(cyl(0.06, 0.06, 0.14, 8), juiceOrangeMat, -0.16, 0.92, 0.22),
      part(cyl(0.06, 0.06, 0.14, 8), juiceBerryMat, 0.0, 0.92, 0.22),
      part(sph(0.06, 8, 6), crustGoldMat, 0.16, 0.92, 0.22),
      part(cyl(0.06, 0.06, 0.14, 8), juiceOrangeMat, -0.16, 0.52, 0.22),
      part(cyl(0.06, 0.06, 0.14, 8), juiceBerryMat, 0.0, 0.52, 0.22),
      part(sph(0.06, 8, 6), crustGoldMat, 0.16, 0.52, 0.22),
    );
  });

  // =========================================================================
  // 4) NUEVOS MUEBLES FUNCIONALES Y DECORACIONES CON BONIFICACIONES
  // =========================================================================

  const objWroughtIronChair = registerItem('objWroughtIronChair', (g) => {
    for (const sx of [-0.17, 0.17]) {
      for (const sz of [-0.17, 0.17]) {
        g.add(part(cyl(0.02, 0.018, 0.44, 6), mats.ironMat, sx, 0.22, sz));
      }
    }
    const backArch = part(torus(0.19, 0.018, 6, 12, Math.PI), mats.ironMat, 0, 0.78, -0.17);
    g.add(
      part(cyl(0.22, 0.22, 0.045, 10), mats.ironMat, 0, 0.45, 0, true),
      part(cyl(0.2, 0.2, 0.055, 10), fabricCreamMat, 0, 0.49, 0),
      part(cyl(0.018, 0.018, 0.34, 6), mats.ironMat, -0.19, 0.62, -0.17),
      part(cyl(0.018, 0.018, 0.34, 6), mats.ironMat, 0.19, 0.62, -0.17),
      part(cyl(0.014, 0.014, 0.32, 6), mats.brassMat, 0, 0.64, -0.17),
      backArch,
    );
  });

  const objVelvetBarStool = registerItem('objVelvetBarStool', (g) => {
    g.add(
      part(cyl(0.2, 0.24, 0.05, 10), mats.brassMat, 0, 0.025, 0),
      part(cyl(0.035, 0.04, 0.64, 8), mats.brassMat, 0, 0.34, 0, true),
      part(cyl(0.23, 0.22, 0.06, 12), mats.darkWoodMat, 0, 0.67, 0, true),
      part(cyl(0.21, 0.21, 0.09, 12), lavenderMat, 0, 0.74, 0, true),
      part(box(0.32, 0.16, 0.06), lavenderMat, 0, 0.88, -0.16, true),
      part(box(0.34, 0.18, 0.04), mats.brassMat, 0, 0.88, -0.19),
    );
    const footRing = part(torus(0.16, 0.016, 6, 12), mats.brassMat, 0, 0.24, 0);
    footRing.rotation.x = Math.PI / 2;
    g.add(footRing);
  });

  const objRusticWoodenTable = registerItem('objRusticWoodenTable', (g) => {
    makeStandBase(g, 0.78, 0.74, 0.66, mats.oakMat, mats.darkWoodMat);
    g.add(
      part(box(0.76, 0.028, 0.32), fabricCreamMat, 0, 0.755, 0),
      part(box(0.72, 0.032, 0.14), fabricCoralMat, 0, 0.762, 0),
      part(cyl(0.095, 0.075, 0.055, 8), wickerMat, -0.14, 0.795, 0),
      part(sph(0.068, 8, 6), crustGoldMat, -0.14, 0.84, 0),
      part(cyl(0.055, 0.045, 0.09, 8), ceramicWhiteMat, 0.16, 0.805, 0.07),
    );
    // Dos banquetas rústicas laterales con cojines crema/turquesa (x = -0.44 y +0.44)
    for (const side of [-1, 1]) {
      const cx = side * 0.44;
      g.add(
        part(box(0.28, 0.055, 0.46), mats.oakMat, cx, 0.435, 0, true),
        part(box(0.25, 0.055, 0.42), fabricTealMat, cx, 0.485, 0),
        part(box(0.045, 0.42, 0.36), mats.darkWoodMat, cx, 0.21, 0),
      );
    }
  });

  const objCornerBench = registerItem('objCornerBench', (g) => {
    makeStandBase(g, 0.88, 0.44, 0.46, mats.darkWoodMat, mats.oakMat);
    g.add(
      part(box(0.84, 0.1, 0.42), fabricTealMat, 0, 0.495, 0, true),
      part(box(0.86, 0.36, 0.09), mats.oakMat, 0, 0.69, -0.19, true),
      part(box(0.8, 0.28, 0.07), fabricCreamMat, 0, 0.69, -0.15),
      part(box(0.08, 0.32, 0.44), mats.oakMat, -0.41, 0.62, 0, true),
      part(box(0.08, 0.32, 0.44), mats.oakMat, 0.41, 0.62, 0, true),
      part(box(0.16, 0.14, 0.08), fabricCoralMat, -0.22, 0.59, -0.1),
      part(box(0.16, 0.14, 0.08), wheatGoldMat, 0.22, 0.59, -0.1),
    );
  });

  const objCushionedBooth = registerItem('objCushionedBooth', (g) => {
    // Mesa central + dos sillones enfrentados estilo diner boutique en eje X (-0.42 y +0.42)
    g.add(
      part(cyl(0.16, 0.22, 0.05, 8), mats.brassMat, 0, 0.025, 0),
      part(cyl(0.048, 0.052, 0.68, 8), mats.brassMat, 0, 0.36, 0),
      part(box(0.44, 0.06, 0.68), mats.marbleMat, 0, 0.72, 0, true),
      part(box(0.45, 0.025, 0.69), mats.brassMat, 0, 0.70, 0),
      part(cyl(0.055, 0.045, 0.09, 8), ceramicTealMat, 0, 0.79, -0.11),
      part(cyl(0.09, 0.075, 0.018, 10), ceramicWhiteMat, 0, 0.76, 0.12),
      part(sph(0.058, 8, 6), crustGoldMat, 0, 0.795, 0.12),
    );
    for (const side of [-1, 1]) {
      const sx = side * 0.42;
      const bx = side * 0.56;
      g.add(
        part(box(0.32, 0.42, 0.72), mats.oakMat, sx, 0.21, 0, true),
        part(box(0.31, 0.09, 0.68), fabricCoralMat, sx, 0.455, 0),
        part(box(0.09, 0.5, 0.72), mats.oakMat, bx, 0.67, 0, true),
        part(box(0.075, 0.44, 0.66), fabricCoralMat, side * 0.51, 0.68, 0),
        part(box(0.1, 0.045, 0.74), fabricCreamMat, bx, 0.93, 0),
      );
    }
  });

  const objPastryDisplayIsland = registerItem('objPastryDisplayIsland', (g) => {
    makeCabinetBase(g, 0.88, 0.84, 0.74, fabricCreamMat, mats.marbleMat);
    g.add(
      part(box(0.76, 0.48, 0.04), fabricCoralMat, 0, 0.42, 0.375),
      part(box(0.76, 0.48, 0.04), fabricCoralMat, 0, 0.42, -0.375),
      part(box(0.78, 0.04, 0.64), mats.brassMat, 0, 0.86, 0),
      part(cyl(0.042, 0.052, 0.38, 8), mats.brassMat, 0, 1.05, 0),
      part(cyl(0.3, 0.3, 0.032, 12), ceramicWhiteMat, 0, 1.02, 0, true),
      part(cyl(0.22, 0.22, 0.032, 12), ceramicWhiteMat, 0, 1.22, 0, true),
      part(box(0.82, 0.38, 0.68), mats.glassMat, 0, 1.05, 0),
      part(box(0.86, 0.05, 0.72), fabricCreamMat, 0, 1.255, 0),
    );
    for (const sx of [-0.41, 0.41]) {
      for (const sz of [-0.34, 0.34]) {
        g.add(part(box(0.04, 0.4, 0.04), mats.brassMat, sx, 1.05, sz));
      }
    }
    for (const px of [-0.22, 0, 0.22]) {
      for (const pz of [-0.16, 0.16]) {
        g.add(part(sph(0.072, 8, 6), crustGoldMat, px, 0.905, pz));
      }
    }
    g.add(
      part(sph(0.065, 8, 6), roseMat, -0.1, 1.075, 0),
      part(sph(0.065, 8, 6), chocoMat, 0.1, 1.075, 0),
      part(sph(0.07, 8, 6), neonGlowMat, 0, 1.275, 0),
    );
  });

  const ornVintagePendulumClock = registerItem('ornVintagePendulumClock', (g) => {
    g.add(
      part(box(0.46, 0.1, 0.38), mats.darkWoodMat, 0, 0.05, 0, true),
      part(box(0.36, 1.48, 0.26), mats.oakMat, 0, 0.82, 0, true),
      part(box(0.3, 0.76, 0.03), mats.darkWoodMat, 0, 0.72, 0.135),
      part(box(0.26, 0.72, 0.04), mats.glassMat, 0, 0.72, 0.145),
      part(cyl(0.015, 0.015, 0.46, 6), mats.brassMat, 0, 0.8, 0.08),
      part(cyl(0.07, 0.07, 0.03, 10), mats.brassMat, 0, 0.56, 0.09),
      part(cyl(0.22, 0.22, 0.08, 12), mats.brassMat, 0, 1.34, 0.12, true),
      part(cyl(0.18, 0.18, 0.09, 12), ceramicWhiteMat, 0, 1.34, 0.13),
      part(box(0.02, 0.11, 0.02), mats.ironMat, 0, 1.38, 0.18),
      part(box(0.09, 0.02, 0.02), mats.ironMat, 0.04, 1.34, 0.18),
      part(cone(0.26, 0.22, 4), mats.darkWoodMat, 0, 1.67, 0, true),
    );
  });

  const ornFramedPastryArt = registerItem('ornFramedPastryArt', (g) => {
    g.add(
      part(cyl(0.22, 0.26, 0.07, 10), mats.darkWoodMat, 0, 0.035, 0),
      part(cyl(0.04, 0.05, 1.05, 8), mats.darkWoodMat, 0, 0.55, -0.05, true),
      part(box(0.76, 0.62, 0.07), mats.brassMat, 0, 1.18, 0.02, true),
      part(box(0.66, 0.52, 0.08), canvasArtMat, 0, 1.18, 0.03),
      part(torus(0.13, 0.045, 8, 12, Math.PI * 1.35), crustGoldMat, -0.06, 1.18, 0.08),
      part(sph(0.07, 8, 6), roseMat, 0.14, 1.22, 0.08),
      part(box(0.28, 0.04, 0.06), mats.lampGlowMat, 0, 1.54, 0.08),
    );
  });

  const ornWoodenBakerySign = registerItem('ornWoodenBakerySign', (g) => {
    g.add(
      part(box(0.44, 0.1, 0.44), mats.ironMat, 0, 0.05, 0, true),
      part(cyl(0.045, 0.055, 1.72, 8), mats.ironMat, -0.24, 0.9, 0, true),
      part(box(0.62, 0.06, 0.06), mats.ironMat, 0.04, 1.68, 0),
      part(cyl(0.015, 0.015, 0.16, 6), mats.brassMat, -0.08, 1.58, 0),
      part(cyl(0.015, 0.015, 0.16, 6), mats.brassMat, 0.22, 1.58, 0),
      part(box(0.56, 0.38, 0.08), mats.darkWoodMat, 0.07, 1.32, 0, true),
      part(box(0.5, 0.32, 0.09), mats.oakMat, 0.07, 1.32, 0),
      part(torus(0.11, 0.04, 8, 12, Math.PI * 1.4), neonGlowMat, 0.07, 1.32, 0.05),
    );
  });

  const ornAromaticFlowerPlanter = registerItem('ornAromaticFlowerPlanter', (g) => {
    g.add(
      part(box(0.84, 0.46, 0.44), terracottaMat, 0, 0.23, 0, true),
      part(box(0.88, 0.06, 0.48), mats.brassMat, 0, 0.44, 0),
      part(box(0.76, 0.06, 0.36), soilMat, 0, 0.45, 0),
      part(box(0.74, 0.56, 0.04), mats.oakMat, 0, 0.74, -0.18),
    );
    for (const fx of [-0.26, -0.09, 0.09, 0.26]) {
      g.add(
        part(sph(0.12, 8, 6), oliveLeafMat, fx, 0.54, 0.02, true),
        part(sph(0.075, 8, 6), fx % 2 === 0 ? roseMat : lavenderMat, fx, 0.67, 0.05),
        part(sph(0.06, 8, 6), wheatGoldMat, fx * 0.85, 0.86, -0.12),
      );
    }
  });

  const ornWarmPendantLamp = registerItem('ornWarmPendantLamp', (g) => {
    g.add(
      part(cyl(0.24, 0.28, 0.08, 10), mats.brassMat, 0, 0.04, 0, true),
      part(cyl(0.04, 0.05, 1.76, 8), mats.darkSteelMat, -0.18, 0.92, 0, true),
      part(box(0.42, 0.05, 0.05), mats.brassMat, 0, 1.76, 0),
      part(cone(0.22, 0.2, 10), mats.copperMat, 0.14, 1.54, 0, true),
      part(sph(0.11, 10, 8), neonGlowMat, 0.14, 1.4, 0),
      part(cone(0.18, 0.18, 10), mats.copperMat, -0.02, 1.32, 0.14, true),
      part(sph(0.09, 10, 8), emberGlowMat, -0.02, 1.2, 0.14),
    );
  });

  const ornMenuChalkboard = registerItem('ornMenuChalkboard', (g) => {
    g.add(
      part(box(0.76, 0.1, 0.42), mats.oakMat, 0, 0.05, 0, true),
      part(box(0.72, 1.28, 0.1), mats.darkWoodMat, 0, 0.72, 0, true),
      part(box(0.62, 1.14, 0.11), mats.darkSteelMat, 0, 0.72, 0),
      part(box(0.46, 0.08, 0.12), neonGlowMat, 0, 1.14, 0),
      part(box(0.48, 0.04, 0.12), ceramicWhiteMat, 0, 0.94, 0),
      part(box(0.44, 0.04, 0.12), ceramicTealMat, 0, 0.8, 0),
      part(box(0.48, 0.04, 0.12), crustGoldMat, 0, 0.66, 0),
      part(sph(0.08, 8, 6), crustGoldMat, -0.16, 0.44, 0.06),
      part(sph(0.07, 8, 6), roseMat, 0.16, 0.44, 0.06),
    );
  });

  // =========================================================================
  // 5) PAREDES Y MUROS ARQUITECTÓNICOS 3D (CONSTRUCCIÓN Y DIVISIÓN DE ZONAS)
  // =========================================================================

  const rusticBlockWallMat = new THREE.MeshStandardMaterial({
    color: 0xd6cec2,
    map: createRusticBlockTexture(4),
    normalMap: createRusticBlockNormalTexture(4),
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: 0.84,
    metalness: 0.04,
  });

  const artisanBrickWallMat = new THREE.MeshStandardMaterial({
    color: 0xe69a73,
    map: createBrickTexture(4),
    normalMap: createBrickNormalTexture(4),
    normalScale: new THREE.Vector2(0.72, 0.72),
    roughness: 0.68,
    metalness: 0.04,
  });

  const warmStuccoWallMat = new THREE.MeshStandardMaterial({
    color: 0xf5e6cf,
    map: createStuccoPlasterTexture(4),
    normalMap: createStuccoNormalTexture(4),
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.66,
    metalness: 0.02,
  });

  const bakeryTileWallMat = new THREE.MeshStandardMaterial({
    color: 0xfaf3e6,
    map: createBakeryCeramicWallTexture(4),
    normalMap: createBakeryCeramicWallNormalTexture(4),
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.28,
    metalness: 0.08,
  });

  const wallRusticBlock = registerItem('wallRusticBlock', (g) => {
    // Muro 1.0m de ancho para ensamblar tramos continuos celda a celda
    g.add(
      part(box(1.0, 0.12, 0.28), mats.darkSteelMat, 0, 0.06, 0, true),
      part(box(0.98, 1.16, 0.24), rusticBlockWallMat, 0, 0.7, 0, true),
      part(box(1.02, 0.07, 0.29), mats.oakMat, 0, 1.315, 0, true),
      part(box(1.0, 0.03, 0.27), mats.darkWoodMat, 0, 1.265, 0),
      part(box(0.08, 1.22, 0.26), mats.darkWoodMat, -0.46, 0.67, 0),
      part(box(0.08, 1.22, 0.26), mats.darkWoodMat, 0.46, 0.67, 0),
    );
  });

  const wallArtisanBrick = registerItem('wallArtisanBrick', (g) => {
    g.add(
      part(box(1.0, 0.11, 0.28), mats.creamMoldingMat, 0, 0.055, 0, true),
      part(box(0.98, 1.18, 0.24), artisanBrickWallMat, 0, 0.7, 0, true),
      part(box(1.02, 0.08, 0.3), terracottaMat, 0, 1.33, 0, true),
      part(box(1.0, 0.035, 0.27), mats.brassMat, 0, 1.275, 0),
      part(box(0.12, 0.16, 0.06), mats.brassMat, 0, 0.96, 0.14),
      part(sph(0.055, 8, 6), mats.lampGlowMat, 0, 0.96, 0.18),
    );
  });

  const wallWarmStucco = registerItem('wallWarmStucco', (g) => {
    g.add(
      part(box(1.0, 0.1, 0.27), mats.darkWoodMat, 0, 0.05, 0, true),
      part(box(0.99, 0.42, 0.25), mats.oakMat, 0, 0.31, 0, true),
      part(box(1.01, 0.04, 0.27), mats.brassMat, 0, 0.53, 0),
      part(box(0.98, 0.76, 0.23), warmStuccoWallMat, 0, 0.93, 0, true),
      part(box(1.02, 0.07, 0.29), mats.darkWoodMat, 0, 1.345, 0, true),
      part(box(0.38, 0.26, 0.02), mats.creamMoldingMat, -0.23, 0.31, 0.13),
      part(box(0.38, 0.26, 0.02), mats.creamMoldingMat, 0.23, 0.31, 0.13),
    );
  });

  const wallBakeryTile = registerItem('wallBakeryTile', (g) => {
    g.add(
      part(box(1.0, 0.1, 0.27), mats.darkWoodMat, 0, 0.05, 0, true),
      part(box(0.98, 1.18, 0.24), bakeryTileWallMat, 0, 0.69, 0, true),
      part(box(1.0, 0.035, 0.26), mats.brassMat, 0, 0.86, 0),
      part(box(1.02, 0.075, 0.29), mats.oakMat, 0, 1.315, 0, true),
      part(box(1.0, 0.025, 0.27), mats.brassMat, 0, 1.265, 0),
    );
  });

  const wallWindowCounter = registerItem('wallWindowCounter', (g) => {
    // Muro bajo artesanal + barra mostrador pasaplatos de mármol/roble + ventanal de madera y cristal
    g.add(
      part(box(1.0, 0.1, 0.32), mats.darkWoodMat, 0, 0.05, 0, true),
      part(box(0.98, 0.72, 0.24), artisanBrickWallMat, 0, 0.46, 0, true),
      // Mostrador pasaplatos ancho en mármol con borde de roble y latón
      part(box(1.04, 0.065, 0.46), mats.marbleMat, 0, 0.85, 0.04, true),
      part(box(1.06, 0.03, 0.48), mats.oakMat, 0, 0.81, 0.04),
      // Marco de ventanal superior
      part(box(0.09, 0.62, 0.22), mats.darkWoodMat, -0.455, 1.18, 0, true),
      part(box(0.09, 0.62, 0.22), mats.darkWoodMat, 0.455, 1.18, 0, true),
      part(box(1.02, 0.09, 0.26), mats.darkWoodMat, 0, 1.51, 0, true),
      part(box(0.035, 0.56, 0.06), mats.oakMat, 0, 1.18, 0),
      part(box(0.82, 0.54, 0.03), mats.glassMat, 0, 1.18, 0),
      // Bandeja de pan recién horneado y luminaria cálida en el mostrador
      part(cyl(0.11, 0.09, 0.022, 10), ceramicWhiteMat, -0.2, 0.895, 0.08),
      part(sph(0.062, 8, 6), crustGoldMat, -0.2, 0.93, 0.08),
      part(cyl(0.045, 0.038, 0.08, 8), ceramicTealMat, 0.22, 0.92, 0.09),
      part(box(0.24, 0.03, 0.06), mats.lampGlowMat, 0, 1.44, 0.06),
    );
  });

  // --- 4 ARTÍCULOS EXCLUSIVOS DE BOUTIQUE VIP (100% DECORATIVOS) ---
  const createBlackMarbleGoldTexture = (): THREE.CanvasTexture => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const bg = ctx.createLinearGradient(0, 0, 256, 256);
      bg.addColorStop(0, '#141214');
      bg.addColorStop(0.5, '#1d191b');
      bg.addColorStop(1, '#100e10');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 256, 256);

      // Vetas orgánicas doradas con ligero resplandor cálido
      const veins = [
        [
          [8, 220],
          [66, 175],
          [124, 152],
          [190, 92],
          [248, 36],
        ],
        [
          [0, 96],
          [58, 112],
          [128, 168],
          [196, 198],
          [256, 232],
        ],
        [
          [34, 18],
          [94, 62],
          [148, 84],
          [214, 144],
        ],
      ];
      veins.forEach((pts, idx) => {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) {
          ctx.lineTo(pts[i][0], pts[i][1]);
        }
        ctx.strokeStyle = idx === 0 ? 'rgba(250, 204, 21, 0.85)' : 'rgba(217, 155, 42, 0.62)';
        ctx.lineWidth = idx === 0 ? 3.2 : 1.9;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(254, 240, 138, 0.35)';
        ctx.lineWidth = idx === 0 ? 7 : 4;
        ctx.stroke();
        ctx.restore();
      });
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  };

  const createVipNeonSignTexture = (): THREE.CanvasTexture => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#180e16';
      ctx.fillRect(0, 0, 256, 128);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 6;
      ctx.strokeRect(10, 10, 236, 108);
      ctx.fillStyle = '#fef08a';
      ctx.font = '900 54px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = '#f59e0b';
      ctx.shadowBlur = 16;
      ctx.fillText('VIP', 128, 56);
      ctx.shadowBlur = 6;
      ctx.fillStyle = '#fde68a';
      ctx.font = '800 18px sans-serif';
      ctx.fillText('★ BOUTIQUE ★', 128, 98);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  const blackMarbleGoldTex = createBlackMarbleGoldTexture();
  const vipBlackMarbleMat = new THREE.MeshStandardMaterial({
    map: blackMarbleGoldTex,
    roughness: 0.2,
    metalness: 0.25,
  });
  const vipGoldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xf4c430,
    roughness: 0.22,
    metalness: 0.88,
    emissive: 0x422a04,
    emissiveIntensity: 0.25,
  });
  const vipPolishedCopperMat = new THREE.MeshStandardMaterial({
    color: 0xd97742,
    roughness: 0.18,
    metalness: 0.9,
    emissive: 0x3b1706,
    emissiveIntensity: 0.22,
  });
  const vipCrystalGlassMat = new THREE.MeshStandardMaterial({
    color: 0xdcf4ff,
    roughness: 0.08,
    metalness: 0.12,
    transparent: true,
    opacity: 0.42,
  });
  const vipFireGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffa73b,
    emissive: 0xff6b00,
    emissiveIntensity: 1.55,
    roughness: 0.35,
  });
  const vipNeonFaceTex = createVipNeonSignTexture();
  const vipNeonFaceMat = new THREE.MeshStandardMaterial({
    map: vipNeonFaceTex,
    emissiveMap: vipNeonFaceTex,
    emissive: 0xffc857,
    emissiveIntensity: 1.25,
    roughness: 0.25,
  });

  const vipWallBlackMarbleGold = registerItem('vipWallBlackMarbleGold', (g) => {
    g.add(
      // Zócalo dorado-negro de lujo
      part(box(1.0, 0.11, 0.28), vipBlackMarbleMat, 0, 0.055, 0, true),
      part(box(1.01, 0.032, 0.295), vipGoldTrimMat, 0, 0.12, 0),
      // Panel monolítico de mármol negro con vetas de oro
      part(box(0.98, 1.16, 0.24), vipBlackMarbleMat, 0, 0.71, 0, true),
      // Filetes verticales de latón dorado
      part(box(0.035, 1.16, 0.255), vipGoldTrimMat, -0.47, 0.71, 0),
      part(box(0.035, 1.16, 0.255), vipGoldTrimMat, 0.47, 0.71, 0),
      // Cornisa superior de oro pulido
      part(box(1.02, 0.075, 0.295), vipGoldTrimMat, 0, 1.32, 0, true),
    );
  });

  const vipOvenCrystalCopper = registerItem('vipOvenCrystalCopper', (g) => {
    const chimneyRing = part(torus(0.11, 0.02, 8, 16), vipGoldTrimMat, 0, 1.66, -0.06);
    chimneyRing.rotation.x = Math.PI / 2;
    g.add(
      // Base de mármol negro con filo de oro
      part(box(0.92, 0.56, 0.82), vipBlackMarbleMat, 0, 0.28, 0, true),
      part(box(0.96, 0.05, 0.86), vipGoldTrimMat, 0, 0.585, 0),
      // Cúpula escultórica de cobre pulido
      part(cyl(0.38, 0.42, 0.44, 16), vipPolishedCopperMat, 0, 0.83, -0.02, true),
      part(sph(0.38, 14, 10), vipPolishedCopperMat, 0, 1.04, -0.02),
      // Chimenea de cobre y aro dorado
      part(cyl(0.095, 0.11, 0.44, 12), vipPolishedCopperMat, 0, 1.46, -0.06),
      chimneyRing,
      // Arco panorámico de cristal y brass frontal
      part(box(0.56, 0.38, 0.08), vipCrystalGlassMat, 0, 0.8, 0.34),
      part(box(0.62, 0.045, 0.12), vipGoldTrimMat, 0, 1.0, 0.35),
      part(box(0.62, 0.045, 0.12), vipGoldTrimMat, 0, 0.62, 0.35),
      // Resplandor cálido interior y hogaza dorada de exhibición
      part(box(0.46, 0.24, 0.36), vipFireGlowMat, 0, 0.76, 0.08),
      part(sph(0.085, 10, 8), crustGoldMat, 0, 0.71, 0.16),
    );
  });

  const vipGalaDisplayCase = registerItem('vipGalaDisplayCase', (g) => {
    g.add(
      // Pedestal de mármol negro con zócalo de latón
      part(box(0.96, 0.52, 0.62), vipBlackMarbleMat, 0, 0.26, 0, true),
      part(box(0.98, 0.04, 0.64), vipGoldTrimMat, 0, 0.02, 0),
      part(box(0.98, 0.045, 0.64), vipGoldTrimMat, 0, 0.54, 0),
      // Caja acristalada panorámica con columnas doradas
      part(box(0.9, 0.62, 0.54), vipCrystalGlassMat, 0, 0.87, 0),
      part(box(0.04, 0.64, 0.04), vipGoldTrimMat, -0.45, 0.88, 0.27),
      part(box(0.04, 0.64, 0.04), vipGoldTrimMat, 0.45, 0.88, 0.27),
      part(box(0.04, 0.64, 0.04), vipGoldTrimMat, -0.45, 0.88, -0.27),
      part(box(0.04, 0.64, 0.04), vipGoldTrimMat, 0.45, 0.88, -0.27),
      // Techo dorado + tira LED de galería
      part(box(0.96, 0.05, 0.6), vipGoldTrimMat, 0, 1.21, 0, true),
      part(box(0.76, 0.025, 0.08), mats.lampGlowMat, 0, 1.17, 0.12),
      // Entrepaño interior y pasteles de gala dorados
      part(box(0.82, 0.025, 0.44), mats.marbleMat, 0, 0.84, 0),
      part(cyl(0.09, 0.09, 0.08, 12), vipGoldTrimMat, -0.24, 0.9, 0),
      part(cyl(0.11, 0.11, 0.11, 12), crustGoldMat, 0, 0.91, 0),
      part(cyl(0.09, 0.09, 0.08, 12), roseMat, 0.24, 0.9, 0),
    );
  });

  const vipNeonSign = registerItem('vipNeonSign', (g) => {
    const baseGoldRing = part(torus(0.28, 0.022, 8, 18), vipGoldTrimMat, 0, 0.11, 0);
    baseGoldRing.rotation.x = Math.PI / 2;
    g.add(
      // Base pesada de mármol negro y aro dorado
      part(cyl(0.28, 0.32, 0.1, 14), vipBlackMarbleMat, 0, 0.05, 0, true),
      baseGoldRing,
      // Poste elegante de latón cepillado
      part(cyl(0.045, 0.055, 0.92, 12), vipGoldTrimMat, 0, 0.56, 0, true),
      // Caja luminosa de nogal oscuro con borde dorado y frente neón VIP
      part(box(0.84, 0.46, 0.12), mats.darkWoodMat, 0, 1.22, 0, true),
      part(box(0.88, 0.5, 0.09), vipGoldTrimMat, 0, 1.22, -0.01),
      part(box(0.78, 0.4, 0.02), vipNeonFaceMat, 0, 1.22, 0.068),
      part(box(0.78, 0.4, 0.02), vipNeonFaceMat, 0, 1.22, -0.068),
    );
  });

  return {
    objPaddedChair,
    objOakBistroTable,
    objCopperBarStool,
    objRoundCafeTable,
    objTuftedBench,
    objTrayOrganizer,
    objSpiceCrateRack,
    objCutleryCondimentBar,
    objTastingBar,
    objMenuStandPodium,
    objWickerBreadShelf,
    objFlourBinCart,
    objGlassPastryCase,
    objPackagingStation,
    objBoutiqueCheckoutDesk,
    ornTerracottaOlivePot,
    ornWovenBreadBaskets,
    ornLavenderPlanterBox,
    ornBrassTableLamp,
    ornArtisanPaintingFrame,
    ornMiniGarlandStand,
    ornVintageWallClock,
    ornGoldenWheatSheaf,
    ornRoseVasePedestal,
    ornHangingHerbRack,
    ornCeramicCookieJars,
    ornNeonCroissantSign,
    ornParisianStreetLamp,
    ornChocolateFountain,
    ornMasterTrophyCase,
    machChilledJuiceDispenser,
    machGrainMill,
    machBreadSlicer,
    machPlanetaryBeatMixer,
    machEspressoBarista,
    machCreamWhipper,
    machGlazeWarmer,
    machStoneDeckOven,
    machPastryRollerMini,
    machColdGelatoDisplay,
    machFermentationProofer,
    machCocoaRoaster,
    machCupcakeDepositor,
    machSteamRotaryOven,
    machColdBlastChiller,
    machVendingSnacks,
    objWroughtIronChair,
    objVelvetBarStool,
    objRusticWoodenTable,
    objCornerBench,
    objCushionedBooth,
    objPastryDisplayIsland,
    ornVintagePendulumClock,
    ornFramedPastryArt,
    ornWoodenBakerySign,
    ornAromaticFlowerPlanter,
    ornWarmPendantLamp,
    ornMenuChalkboard,
    wallRusticBlock,
    wallArtisanBrick,
    wallWarmStucco,
    wallBakeryTile,
    wallWindowCounter,
    vipWallBlackMarbleGold,
    vipOvenCrystalCopper,
    vipGalaDisplayCase,
    vipNeonSign,
  };
}
