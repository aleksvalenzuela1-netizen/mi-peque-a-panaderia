/**
 * @file DuelMinigame3DStage.tsx
 * @description Escenario 3D WebGL 2 PBR con física en tiempo real para los 10 minijuegos de duelo:
 * masa soft-body deformable con harina voladora, báscula de latón con vertido 3D, laminado de
 * croissant, horno con vidrio óptico y dorado PBR progresivo, batido de merengue en bowl de cobre,
 * glaseado fluido espejo con gotas, decoración de pastel con gravedad/colisión, corte de hogaza
 * con rebanadas separables y migas 3D, caja VIP con piezas 3D y horno express de 3 niveles.
 */

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  createVolumetricFireMaterial,
  detectSoftwareWebGL,
  getNextGenPbrMaps,
} from './nextGenPbrEngine';

export type Minigame3DId =
  | 'knead_rhythm'
  | 'exact_measure'
  | 'shape_croissant'
  | 'oven_temp_bake'
  | 'whip_meringue'
  | 'glaze_pour'
  | 'topping_decor'
  | 'even_slicing'
  | 'box_packing'
  | 'express_bake_rush';

export interface DuelMinigame3DStageProps {
  minigameId: Minigame3DId;
  progress: number; // 0..1
  heatPct?: number; // 0..100
  tempC?: number; // 140..255
  actionPulse?: number; // increments on user hit/tap/cut/drop
  secondaryValue?: number; // e.g., knifeX (0..100), trayIdx, pieceIdx, stepIdx
  isActive?: boolean; // e.g., currently pouring / holding
  inSweetZone?: boolean; // golden zone / stiff peak / perfect rim
  accentColor?: string; // hex color for glaze / topping / liquid
  label?: string;
}

interface BurstParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
  settled: boolean;
}

export const DuelMinigame3DStage: React.FC<DuelMinigame3DStageProps> = ({
  minigameId,
  progress,
  heatPct = 0,
  tempC = 195,
  actionPulse = 0,
  secondaryValue = 0,
  isActive = false,
  inSweetZone = false,
  accentColor = '#6b2d14',
  label,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const liveRef = useRef({
    progress,
    heatPct,
    tempC,
    actionPulse,
    prevPulse: actionPulse,
    secondaryValue,
    isActive,
    inSweetZone,
    accentColor,
  });

  useEffect(() => {
    liveRef.current.progress = progress;
    liveRef.current.heatPct = heatPct;
    liveRef.current.tempC = tempC;
    liveRef.current.actionPulse = actionPulse;
    liveRef.current.secondaryValue = secondaryValue;
    liveRef.current.isActive = isActive;
    liveRef.current.inSweetZone = inSweetZone;
    liveRef.current.accentColor = accentColor;
  }, [progress, heatPct, tempC, actionPulse, secondaryValue, isActive, inSweetZone, accentColor]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = Math.max(260, container.clientWidth || 520);
    const height = Math.max(130, container.clientHeight || 168);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 1 : 2));
    renderer.setSize(width, height, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1b0e08);
    scene.fog = new THREE.FogExp2(0x1b0e08, 0.06);

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 40);
    camera.position.set(0, 2.35, 4.35);
    camera.lookAt(0, 0.52, 0);

    // GI Studio Reflections
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.85;
    pmrem.dispose();

    // Iluminación de estudio culinario
    const hemi = new THREE.HemisphereLight(0xffe9c7, 0x2c1409, 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff0d4, 2.35);
    keyLight.position.set(3.2, 5.8, 3.8);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(512, 512);
    keyLight.shadow.bias = -0.0006;
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0xffa43b, 4.5, 10, 1.5);
    rimLight.position.set(-2.6, 2.4, -2.2);
    scene.add(rimLight);

    const sweetZoneLight = new THREE.PointLight(0x34d399, 0, 8, 1.5);
    sweetZoneLight.position.set(0, 2.1, 1.6);
    scene.add(sweetZoneLight);

    // Mesa de mármol Calacatta + borde de cobre martillado
    const marbleMaps = getNextGenPbrMaps('calacatta_marble', maxAnisotropy, 3, 2);
    const copperMaps = getNextGenPbrMaps('hammered_copper', maxAnisotropy, 2, 1);
    const goldMaps = getNextGenPbrMaps('brushed_gold', maxAnisotropy, 2, 1);
    const steelMaps = getNextGenPbrMaps('brushed_steel', maxAnisotropy, 2, 1);
    const doughMaps = getNextGenPbrMaps('artisan_dough', maxAnisotropy, 2, 2);
    const crustMaps = getNextGenPbrMaps('baked_crust', maxAnisotropy, 2, 2);
    const ironMaps = getNextGenPbrMaps('wrought_iron', maxAnisotropy, 2, 1);

    const tableMesh = new THREE.Mesh(
      new THREE.BoxGeometry(9.2, 0.36, 4.8),
      new THREE.MeshStandardMaterial({
        map: marbleMaps.map,
        normalMap: marbleMaps.normalMap,
        normalScale: new THREE.Vector2(0.28, 0.28),
        roughnessMap: marbleMaps.roughnessMap,
        aoMap: marbleMaps.aoMap,
        roughness: 0.28,
        metalness: 0.06,
      }),
    );
    tableMesh.position.y = -0.18;
    tableMesh.receiveShadow = true;
    scene.add(tableMesh);

    const copperMat = new THREE.MeshStandardMaterial({
      map: copperMaps.map,
      normalMap: copperMaps.normalMap,
      roughnessMap: copperMaps.roughnessMap,
      metalness: 0.86,
      roughness: 0.26,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      map: goldMaps.map,
      roughnessMap: goldMaps.roughnessMap,
      metalness: 0.92,
      roughness: 0.2,
    });
    const steelMat = new THREE.MeshStandardMaterial({
      map: steelMaps.map,
      normalMap: steelMaps.normalMap,
      roughnessMap: steelMaps.roughnessMap,
      metalness: 0.94,
      roughness: 0.16,
    });
    const ironMat = new THREE.MeshStandardMaterial({
      map: ironMaps.map,
      roughnessMap: ironMaps.roughnessMap,
      metalness: 0.72,
      roughness: 0.45,
    });

    const tableTrim = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.08, 0.08), copperMat);
    tableTrim.position.set(0, 0.01, 2.38);
    scene.add(tableTrim);

    // Pool de partículas físicas 3D (harina, migas, chispas, gotas, toppings)
    const PARTICLE_MAX = 44;
    const pGeo = new THREE.IcosahedronGeometry(0.055, 1);
    const pMat = new THREE.MeshStandardMaterial({
      color: 0xfff8ea,
      roughness: 0.45,
      metalness: 0.08,
    });
    const pInstanced = new THREE.InstancedMesh(pGeo, pMat, PARTICLE_MAX);
    const particles: BurstParticle[] = [];
    for (let i = 0; i < PARTICLE_MAX; i++) {
      particles.push({
        x: 0,
        y: -10,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        scale: 0.001,
        settled: false,
      });
    }
    scene.add(pInstanced);

    const dummy = new THREE.Object3D();
    const colorScratch = new THREE.Color();
    const rawDoughColor = new THREE.Color(0xf4e0ba);
    const goldenCrustColor = new THREE.Color(0xc97b28);
    const charredCrustColor = new THREE.Color(0x2a1812);

    const spawnBurst = (
      originX: number,
      originY: number,
      originZ: number,
      count: number,
      hexColor: number,
      speed = 2.2,
      settleY?: number,
    ) => {
      let spawned = 0;
      for (let i = 0; i < PARTICLE_MAX && spawned < count; i++) {
        const pt = particles[i];
        if (pt.life <= 0 || (settleY === undefined && pt.settled)) {
          const angle = Math.random() * Math.PI * 2;
          const rad = 0.15 + Math.random() * 0.45;
          pt.x = originX + Math.cos(angle) * rad * 0.4;
          pt.y = originY;
          pt.z = originZ + Math.sin(angle) * rad * 0.4;
          pt.vx = Math.cos(angle) * speed * (0.35 + Math.random() * 0.75);
          pt.vy = speed * (0.45 + Math.random() * 0.85);
          pt.vz = Math.sin(angle) * speed * (0.35 + Math.random() * 0.75);
          pt.maxLife = settleY !== undefined ? 12 : 0.7 + Math.random() * 0.65;
          pt.life = pt.maxLife;
          pt.scale = 0.65 + Math.random() * 0.85;
          pt.settled = false;
          colorScratch.setHex(hexColor);
          pInstanced.setColorAt(i, colorScratch);
          spawned++;
        }
      }
      if (pInstanced.instanceColor) pInstanced.instanceColor.needsUpdate = true;
    };

    // --- Construcción específica de cada uno de los 10 minijuegos ---
    let updateStage: (t: number, dt: number, pulseTriggered: boolean) => void = () => {};
    let fireMatToDispose: THREE.ShaderMaterial | null = null;

    if (minigameId === 'knead_rhythm') {
      // 1. MASA SOFT-BODY DEFORMABLE CON VÉRTICES EN TIEMPO REAL + HARINA VOLADORA
      const doughGeo = new THREE.SphereGeometry(0.95, 24, 18);
      const basePos = new Float32Array(doughGeo.attributes.position.array);
      const doughMat = new THREE.MeshStandardMaterial({
        map: doughMaps.map,
        normalMap: doughMaps.normalMap,
        normalScale: new THREE.Vector2(0.7, 0.7),
        roughnessMap: doughMaps.roughnessMap,
        aoMap: doughMaps.aoMap,
        roughness: 0.76,
      });
      const doughMesh = new THREE.Mesh(doughGeo, doughMat);
      doughMesh.position.y = 0.56;
      doughMesh.castShadow = true;
      doughMesh.receiveShadow = true;
      scene.add(doughMesh);

      // Anillo de harina sobre el mármol
      const flourRing = new THREE.Mesh(
        new THREE.CircleGeometry(1.45, 28),
        new THREE.MeshStandardMaterial({
          color: 0xfbf4e6,
          roughness: 0.96,
          transparent: true,
          opacity: 0.42,
        }),
      );
      flourRing.rotation.x = -Math.PI / 2;
      flourRing.position.y = 0.008;
      scene.add(flourRing);

      let squishVal = 0;
      let squishVel = 0;

      updateStage = (t, dt, pulsed) => {
        if (pulsed) {
          squishVel = -9.5;
          spawnBurst(0, 0.65, 0, 14, 0xfff8eb, 2.3);
        }
        // Física de resorte viscoelástico de la masa
        const force = -squishVal * 68 - squishVel * 7.8;
        squishVel += force * dt;
        squishVal += squishVel * dt;

        const pos = doughGeo.attributes.position as THREE.BufferAttribute;
        const smoothProgress = liveRef.current.progress;
        for (let i = 0; i < pos.count; i++) {
          const bx = basePos[i * 3];
          const by = basePos[i * 3 + 1];
          const bz = basePos[i * 3 + 2];
          const ripple = Math.sin(bx * 3.8 + t * 4.5) * Math.cos(bz * 3.8 + t * 3.8) * 0.045 * (1 - smoothProgress * 0.5);
          const flatten = Math.max(-0.34, Math.min(0.28, squishVal * 0.45));
          const sx = 1.18 - flatten * 0.65;
          const sy = 0.64 + flatten * 0.75;
          const sz = 1.08 - flatten * 0.65;
          const yClamped = Math.max(-0.56, by * sy + ripple);
          pos.setXYZ(i, bx * sx + ripple * 0.5, yClamped, bz * sz + ripple * 0.5);
        }
        pos.needsUpdate = true;
        doughGeo.computeVertexNormals();
        doughMesh.rotation.y = t * 0.45 + smoothProgress * Math.PI;
      };
    } else if (minigameId === 'exact_measure') {
      // 2. BÁSCULA DE LATÓN + BOWL DE VIDRIO + CHORRO DE HARINA/LECHE 3D
      const scaleBase = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.28, 0.24, 24), copperMat);
      scaleBase.position.y = 0.12;
      scene.add(scaleBase);

      const dialFace = new THREE.Mesh(
        new THREE.CircleGeometry(0.32, 24),
        new THREE.MeshStandardMaterial({ color: 0xfff8ea, roughness: 0.4 }),
      );
      dialFace.position.set(0, 0.22, 1.24);
      scene.add(dialFace);

      const needle = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.26, 0.02), new THREE.MeshStandardMaterial({ color: 0xdc2626 }));
      needle.position.set(0, 0.22, 1.26);
      scene.add(needle);

      const bowlMat = new THREE.MeshPhysicalMaterial({
        color: 0xe6f3ff,
        roughness: 0.08,
        metalness: 0.05,
        transparent: true,
        opacity: 0.42,
        clearcoat: isSoftwareGl ? 0 : 1,
        side: THREE.DoubleSide,
      });
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.66, 0.95, 24, 1, true), bowlMat);
      bowl.position.y = 0.74;
      scene.add(bowl);

      const fillMat = new THREE.MeshStandardMaterial({ color: 0xf5deb3, roughness: 0.8 });
      const fillMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.62, 0.82, 20), fillMat);
      fillMesh.position.y = 0.34;
      scene.add(fillMesh);

      const streamMat = new THREE.MeshStandardMaterial({
        color: 0xfff6e5,
        emissive: new THREE.Color(0x52391c),
        emissiveIntensity: 0.25,
        roughness: 0.35,
      });
      const streamMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.09, 2.2, 12), streamMat);
      streamMesh.position.set(0, 1.95, 0);
      streamMesh.visible = false;
      scene.add(streamMesh);

      updateStage = (t) => {
        const p = Math.max(0.02, Math.min(1, liveRef.current.progress));
        const isMilk = liveRef.current.secondaryValue >= 1;
        fillMat.color.setHex(isMilk ? 0xf0f8ff : 0xf6e3bf);
        fillMat.roughness = isMilk ? 0.18 : 0.88;
        streamMat.color.setHex(isMilk ? 0xf8fcff : 0xfff5e0);

        fillMesh.scale.y = p;
        fillMesh.position.y = 0.28 + p * 0.41;
        needle.rotation.z = 1.2 - p * 2.4;

        const pouringNow = liveRef.current.isActive;
        streamMesh.visible = pouringNow;
        if (pouringNow) {
          streamMesh.scale.x = 0.9 + Math.sin(t * 28) * 0.14;
          streamMesh.scale.z = 0.9 + Math.cos(t * 28) * 0.14;
          if (Math.random() < 0.4) {
            spawnBurst(0, 0.32 + p * 0.75, 0, 2, isMilk ? 0xe0f2fe : 0xfff7e6, 1.2);
          }
        }
      };
    } else if (minigameId === 'shape_croissant') {
      // 3. FORMADO DE CROISSANT LAMINADO 3D SEGMENTO A SEGMENTO
      const croissantGroup = new THREE.Group();
      croissantGroup.position.y = 0.35;
      scene.add(croissantGroup);

      const pastryMat = new THREE.MeshPhysicalMaterial({
        map: doughMaps.map,
        normalMap: doughMaps.normalMap,
        roughnessMap: doughMaps.roughnessMap,
        color: 0xf4c878,
        roughness: 0.42,
        clearcoat: isSoftwareGl ? 0 : 0.45,
        clearcoatRoughness: 0.35,
      });

      const segs: THREE.Mesh[] = [];
      for (let i = 0; i < 7; i++) {
        const u = (i - 3) / 3; // -1..1
        const r = 0.42 * (1 - Math.abs(u) * 0.56);
        const seg = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 14), pastryMat);
        seg.scale.set(1.15, 0.72, 1.0);
        seg.castShadow = true;
        croissantGroup.add(seg);
        segs.push(seg);
      }

      const rollingPin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, 2.2, 14),
        new THREE.MeshStandardMaterial({ color: 0xb67a44, roughness: 0.48 }),
      );
      rollingPin.rotation.z = Math.PI / 2;
      rollingPin.position.set(0, 0.22, -1.05);
      scene.add(rollingPin);

      let rollAnim = 0;

      updateStage = (t, dt, pulsed) => {
        if (pulsed) {
          rollAnim = 1;
          spawnBurst(0, 0.45, 0, 8, 0xffe4a3, 1.6);
        }
        rollAnim = Math.max(0, rollAnim - dt * 2.8);
        const p = Math.max(0, Math.min(1, liveRef.current.progress));
        const curveAmt = p * 1.15;

        for (let i = 0; i < segs.length; i++) {
          const u = (i - 3) / 3;
          const x = u * (1.55 - p * 0.35);
          const z = Math.pow(u, 2) * curveAmt;
          const y = (1 - Math.abs(u)) * 0.22 * p;
          segs[i].position.set(x, y, z);
          segs[i].rotation.y = -u * curveAmt * 0.9;
          segs[i].scale.y = 0.52 + p * 0.38;
        }
        croissantGroup.rotation.y = Math.sin(t * 0.9) * 0.25;
        rollingPin.position.z = -1.05 + Math.sin(rollAnim * Math.PI) * 1.45;
        rollingPin.rotation.x = t * 2 + rollAnim * 8;
      };
    } else if (minigameId === 'oven_temp_bake') {
      // 4. HORNO DE COBRE CON PUERTA DE VIDRIO ÓPTICO + FUEGO GLSL + DORADO PBR EN TIEMPO REAL
      camera.position.set(0, 1.55, 4.15);
      camera.lookAt(0, 0.72, 0);

      const ovenShell = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.1, 2.1), ironMat);
      ovenShell.position.set(0, 1.05, -0.45);
      scene.add(ovenShell);

      const archFrame = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.16, 12, 24, Math.PI), copperMat);
      archFrame.position.set(0, 0.45, 0.62);
      scene.add(archFrame);

      const hearthStone = new THREE.Mesh(
        new THREE.BoxGeometry(2.35, 0.16, 1.65),
        new THREE.MeshStandardMaterial({ color: 0x57483e, roughness: 0.9 }),
      );
      hearthStone.position.set(0, 0.26, 0.1);
      scene.add(hearthStone);

      // Fuego volumétrico GLSL al fondo del horno
      const volFireMat = createVolumetricFireMaterial(false);
      fireMatToDispose = volFireMat;
      const firePlane = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.35, 8, 8), volFireMat);
      firePlane.position.set(0, 0.98, -0.58);
      firePlane.renderOrder = 6;
      scene.add(firePlane);

      // Hogaza PBR con cambio progresivo de color, rugosidad y grietas doradas
      const loafMat = new THREE.MeshPhysicalMaterial({
        map: crustMaps.map,
        normalMap: crustMaps.normalMap,
        normalScale: new THREE.Vector2(0.85, 0.85),
        roughnessMap: crustMaps.roughnessMap,
        aoMap: crustMaps.aoMap,
        color: rawDoughColor.clone(),
        emissive: new THREE.Color(0x552100),
        emissiveIntensity: 0,
        roughness: 0.82,
        clearcoat: isSoftwareGl ? 0 : 0.22,
      });
      const loaf = new THREE.Mesh(new THREE.SphereGeometry(0.78, 22, 18), loafMat);
      loaf.scale.set(1.38, 0.62, 0.88);
      loaf.position.set(0, 0.56, 0.18);
      loaf.castShadow = true;
      scene.add(loaf);

      // Ventana de cristal óptico translúcido
      const glassDoor = new THREE.Mesh(
        new THREE.PlaneGeometry(2.2, 1.45),
        new THREE.MeshPhysicalMaterial({
          color: 0xffe9cc,
          transparent: true,
          opacity: 0.14,
          roughness: 0.06,
          metalness: 0.1,
          clearcoat: isSoftwareGl ? 0 : 1,
        }),
      );
      glassDoor.position.set(0, 0.92, 0.72);
      scene.add(glassDoor);

      const ovenInnerLight = new THREE.PointLight(0xff6b1a, 7, 7, 1.5);
      ovenInnerLight.position.set(0, 1.15, -0.1);
      scene.add(ovenInnerLight);

      updateStage = (t) => {
        const heat = Math.max(0, Math.min(100, liveRef.current.heatPct)) / 100;
        const tempNorm = Math.max(0, Math.min(1, (liveRef.current.tempC - 140) / 115));

        volFireMat.uniforms.uTime.value = t;
        volFireMat.uniforms.uIntensity.value = 0.55 + tempNorm * 1.25;
        ovenInnerLight.intensity = 4 + tempNorm * 9 + Math.sin(t * 11) * 1.2;

        // Interpolación PBR realista: masa cruda pálida → dorado caramelo → carbonizado
        if (heat < 0.82) {
          const u = heat / 0.82;
          loafMat.color.copy(rawDoughColor).lerp(goldenCrustColor, u);
          loafMat.roughness = 0.84 - u * 0.34;
          loafMat.emissiveIntensity = u * 0.38;
        } else {
          const u = (heat - 0.82) / 0.18;
          loafMat.color.copy(goldenCrustColor).lerp(charredCrustColor, u);
          loafMat.roughness = 0.5 + u * 0.45;
          loafMat.emissiveIntensity = Math.max(0.05, 0.38 - u * 0.35);
        }

        // Levado real del pan al hornear (oven spring!)
        const spring = 1 + Math.sin(Math.min(1, heat * 1.35) * Math.PI * 0.5) * 0.24;
        loaf.scale.set(1.38 * (0.94 + heat * 0.08), 0.62 * spring, 0.88 * (0.95 + heat * 0.08));
        loaf.position.y = 0.52 + (spring - 1) * 0.28;

        if (tempNorm > 0.72 && Math.random() < 0.22) {
          spawnBurst((Math.random() - 0.5) * 1.2, 0.65, 0.2, 1, 0xff8a2b, 1.4);
        }
      };
    } else if (minigameId === 'whip_meringue') {
      // 5. BOWL DE COBRE + BATIDOR DE ACERO GIRATORIO + MERENGUE EN PICO FIRME
      const bowl = new THREE.Mesh(
        new THREE.SphereGeometry(1.08, 24, 16, 0, Math.PI * 2, Math.PI * 0.48, Math.PI * 0.52),
        copperMat,
      );
      bowl.position.y = 1.08;
      scene.add(bowl);

      const meringueMat = new THREE.MeshPhysicalMaterial({
        color: 0xfffdf8,
        roughness: 0.16,
        metalness: 0.02,
        clearcoat: isSoftwareGl ? 0 : 0.95,
        clearcoatRoughness: 0.1,
      });
      const meringueBase = new THREE.Mesh(new THREE.SphereGeometry(0.88, 20, 16), meringueMat);
      meringueBase.scale.set(1, 0.45, 1);
      meringueBase.position.y = 0.68;
      scene.add(meringueBase);

      const meringuePeak = new THREE.Mesh(new THREE.ConeGeometry(0.44, 0.9, 18), meringueMat);
      meringuePeak.position.y = 0.85;
      scene.add(meringuePeak);

      const whiskGroup = new THREE.Group();
      whiskGroup.position.set(0, 1.35, 0);
      scene.add(whiskGroup);

      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.9, 12), goldMat);
      handle.position.y = 0.55;
      whiskGroup.add(handle);

      for (let w = 0; w < 4; w++) {
        const wire = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.016, 8, 18), steelMat);
        wire.scale.set(0.7, 1.4, 0.7);
        wire.position.y = -0.18;
        wire.rotation.y = (w / 4) * Math.PI;
        whiskGroup.add(wire);
      }

      let spinVel = 2.0;

      updateStage = (t, dt, pulsed) => {
        if (pulsed) {
          spinVel = Math.min(26, spinVel + 8.5);
          spawnBurst(0, 0.95, 0, 6, 0xffffff, 1.8);
        }
        spinVel = Math.max(1.5, spinVel - dt * 14);
        const p = Math.max(0.05, Math.min(1, liveRef.current.progress));
        whiskGroup.rotation.y += spinVel * dt;
        whiskGroup.position.x = Math.cos(t * 7) * 0.24;
        whiskGroup.position.z = Math.sin(t * 7) * 0.24;

        meringuePeak.scale.set(0.55 + p * 0.55, 0.18 + p * 1.15, 0.55 + p * 0.55);
        meringuePeak.position.y = 0.72 + p * 0.36;
        meringuePeak.rotation.y = t * 2.5;
        meringueBase.scale.y = 0.36 + p * 0.32;
      };
    } else if (minigameId === 'glaze_pour') {
      // 6. PASTEL EN PLATO GIRATORIO + GLASEADO ESPEJO VISCOSO CON GOTAS 3D
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.35, 0.16, 28), goldMat);
      stand.position.y = 0.08;
      scene.add(stand);

      const cakeGroup = new THREE.Group();
      cakeGroup.position.y = 0.16;
      scene.add(cakeGroup);

      const sponge = new THREE.Mesh(
        new THREE.CylinderGeometry(0.95, 0.98, 0.78, 28),
        new THREE.MeshStandardMaterial({
          map: doughMaps.map,
          color: 0xf4cf94,
          roughness: 0.7,
        }),
      );
      sponge.position.y = 0.39;
      sponge.castShadow = true;
      cakeGroup.add(sponge);

      const glazeMat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(liveRef.current.accentColor || '#6b2d14'),
        roughness: 0.06,
        metalness: 0.08,
        clearcoat: isSoftwareGl ? 0 : 1.0,
        clearcoatRoughness: 0.04,
      });

      const glazeCap = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 0.99, 0.14, 28), glazeMat);
      glazeCap.position.y = 0.78;
      cakeGroup.add(glazeCap);

      const drips: THREE.Mesh[] = [];
      for (let d = 0; d < 12; d++) {
        const a = (d / 12) * Math.PI * 2;
        const drip = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.32, 6, 10), glazeMat);
        drip.position.set(Math.cos(a) * 0.96, 0.65, Math.sin(a) * 0.96);
        cakeGroup.add(drip);
        drips.push(drip);
      }

      const pourStream = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 2.0, 14), glazeMat);
      pourStream.position.set(0, 1.82, 0);
      pourStream.visible = false;
      scene.add(pourStream);

      updateStage = (t) => {
        const p = Math.max(0.04, Math.min(1, liveRef.current.progress));
        glazeMat.color.set(liveRef.current.accentColor || '#6b2d14');
        cakeGroup.rotation.y = t * 0.7;

        const rScale = 0.2 + p * 0.84;
        glazeCap.scale.set(rScale, 1, rScale);

        const dripProgress = Math.max(0, (p - 0.55) / 0.45);
        for (let i = 0; i < drips.length; i++) {
          const wave = 0.6 + (i % 3) * 0.28;
          drips[i].visible = dripProgress > 0.02;
          drips[i].scale.y = Math.max(0.1, dripProgress * wave);
          drips[i].position.y = 0.72 - dripProgress * wave * 0.24;
        }

        pourStream.visible = liveRef.current.isActive;
        if (liveRef.current.isActive) {
          pourStream.scale.x = 0.92 + Math.sin(t * 22) * 0.1;
          pourStream.scale.z = 0.92 + Math.cos(t * 22) * 0.1;
        }
      };
    } else if (minigameId === 'topping_decor') {
      // 7. PASTEL DE CELEBRACIÓN + TOPPINGS 3D CAYENDO CON FÍSICA DE GRAVEDAD Y COLISIÓN
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 0.45, 0.22, 24), goldMat);
      stand.position.y = 0.11;
      scene.add(stand);

      const cake = new THREE.Mesh(
        new THREE.CylinderGeometry(1.02, 1.05, 0.82, 28),
        new THREE.MeshPhysicalMaterial({
          color: 0xfff5e6,
          roughness: 0.34,
          clearcoat: isSoftwareGl ? 0 : 0.4,
        }),
      );
      cake.position.y = 0.62;
      cake.castShadow = true;
      scene.add(cake);

      const frostingRim = new THREE.Mesh(
        new THREE.TorusGeometry(0.96, 0.1, 10, 28),
        new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.4 }),
      );
      frostingRim.rotation.x = Math.PI / 2;
      frostingRim.position.y = 1.04;
      scene.add(frostingRim);

      const toppingColors = [0xf59e0b, 0xe11d48, 0x5a2813, 0x16a34a, 0xd97706, 0x94a3b8];

      updateStage = (t, _dt, pulsed) => {
        cake.rotation.y = t * 0.45;
        frostingRim.rotation.z = t * 0.45;
        if (pulsed) {
          const hex = toppingColors[liveRef.current.actionPulse % toppingColors.length] ?? 0xe11d48;
          spawnBurst(0, 2.2, 0, 9, hex, 1.1, 1.06);
        }
      };
    } else if (minigameId === 'even_slicing') {
      // 8. HOGAZA DE MASA MADRE EN 5 SEGMENTOS + CUCHILLO DE ACERO CEPILLADO + MIGAS 3D
      const slices: THREE.Mesh[] = [];
      const crustMat = new THREE.MeshStandardMaterial({
        map: crustMaps.map,
        normalMap: crustMaps.normalMap,
        normalScale: new THREE.Vector2(0.85, 0.85),
        roughnessMap: crustMaps.roughnessMap,
        color: 0xd48a3e,
        roughness: 0.64,
      });

      for (let i = 0; i < 5; i++) {
        const seg = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.72, 1.15), crustMat);
        seg.position.set((i - 2) * 0.58, 0.36, 0);
        seg.castShadow = true;
        scene.add(seg);
        slices.push(seg);
      }

      // Cuchillo de chef de acero cepillado
      const knifeGroup = new THREE.Group();
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.42, 1.65), steelMat);
      blade.position.y = 0.2;
      knifeGroup.add(blade);
      const handle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.055, 0.58, 10),
        new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.5 }),
      );
      handle.rotation.x = Math.PI / 2;
      handle.position.set(0, 0.32, 1.05);
      knifeGroup.add(handle);
      knifeGroup.position.set(-1.3, 1.25, 0);
      scene.add(knifeGroup);

      let chopAnim = 0;

      updateStage = (_t, dt, pulsed) => {
        const knifeNorm = (liveRef.current.secondaryValue - 50) / 50; // -1..1
        const kx = knifeNorm * 1.45;
        if (pulsed) {
          chopAnim = 1;
          spawnBurst(kx, 0.55, 0, 14, 0xf2cfa0, 2.2);
        }
        chopAnim = Math.max(0, chopAnim - dt * 4.2);
        knifeGroup.position.x = kx;
        knifeGroup.position.y = 1.28 - Math.sin(chopAnim * Math.PI) * 0.88;

        // Separar físicamente las rebanadas cortadas según progress
        const cutCount = Math.round(liveRef.current.progress * 4);
        for (let i = 0; i < slices.length; i++) {
          const separation = i < cutCount ? -0.18 * (cutCount - i) : i >= cutCount ? 0.08 * cutCount : 0;
          const targetX = (i - 2) * 0.58 + separation;
          slices[i].position.x += (targetX - slices[i].position.x) * Math.min(1, dt * 8);
        }
      };
    } else if (minigameId === 'box_packing') {
      // 9. CAJA DE REGALO VIP DE TERCIOPELO Y ORO + 5 PIEZAS 3D CAYENDO EN SUS RANURAS
      const boxBase = new THREE.Mesh(
        new THREE.BoxGeometry(2.65, 0.42, 1.75),
        new THREE.MeshStandardMaterial({ color: 0x2a1426, roughness: 0.82 }),
      );
      boxBase.position.y = 0.21;
      scene.add(boxBase);

      const boxRim = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.08, 1.84), goldMat);
      boxRim.position.y = 0.42;
      scene.add(boxRim);

      const lid = new THREE.Mesh(
        new THREE.BoxGeometry(2.7, 0.1, 1.8),
        new THREE.MeshStandardMaterial({ color: 0x3b1a33, roughness: 0.7 }),
      );
      lid.position.set(0, 1.25, -1.05);
      lid.rotation.x = -1.15;
      scene.add(lid);

      const slotOffsets: Array<[number, number]> = [
        [-0.85, -0.35],
        [0, -0.35],
        [0.85, -0.35],
        [-0.44, 0.42],
        [0.44, 0.42],
      ];
      const itemColors = [0xeab044, 0xd9913b, 0xb56b32, 0xd44d4d, 0x6d4428];
      const slotMeshes: THREE.Mesh[] = slotOffsets.map(([sx, sz], idx) => {
        const m = new THREE.Mesh(
          idx === 1
            ? new THREE.CylinderGeometry(0.18, 0.18, 0.65, 12)
            : new THREE.SphereGeometry(0.28, 14, 12),
          new THREE.MeshStandardMaterial({ color: itemColors[idx], roughness: 0.45 }),
        );
        if (idx === 1) m.rotation.z = Math.PI / 2;
        m.position.set(sx, 2.2, sz);
        m.visible = false;
        scene.add(m);
        return m;
      });

      updateStage = (t, dt, pulsed) => {
        const packedCount = Math.round(liveRef.current.progress * 5);
        if (pulsed) {
          spawnBurst(0, 0.75, 0, 10, 0xffd54f, 1.8);
        }
        for (let i = 0; i < slotMeshes.length; i++) {
          const sm = slotMeshes[i];
          if (i < packedCount) {
            sm.visible = true;
            sm.position.y += (0.56 - sm.position.y) * Math.min(1, dt * 10);
            sm.rotation.y = t * 0.6 + i;
          } else {
            sm.visible = false;
            sm.position.y = 2.2;
          }
        }
      };
    } else if (minigameId === 'express_bake_rush') {
      // 10. HORNO EXPRESS DE 3 NIVELES CON 3 CHAROLAS EN VIVO Y FUEGO VOLUMÉTRICO
      camera.position.set(0, 1.8, 4.7);
      camera.lookAt(0, 0.95, 0);

      const frame = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.4, 1.9), ironMat);
      frame.position.set(0, 1.2, -0.55);
      scene.add(frame);

      const volFireMat = createVolumetricFireMaterial(false);
      fireMatToDispose = volFireMat;
      const fireBack = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2.0, 8, 8), volFireMat);
      fireBack.position.set(0, 1.15, -0.42);
      fireBack.renderOrder = 6;
      scene.add(fireBack);

      const trays: Array<{ group: THREE.Group; mat: THREE.MeshStandardMaterial }> = [];
      for (let deck = 0; deck < 3; deck++) {
        const g = new THREE.Group();
        const y = 0.42 + deck * 0.72;
        g.position.set(0, y, 0.15);

        const pan = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.08, 1.15), steelMat);
        g.add(pan);

        const pMat = new THREE.MeshStandardMaterial({
          map: crustMaps.map,
          normalMap: crustMaps.normalMap,
          color: rawDoughColor.clone(),
          roughness: 0.7,
        });
        for (let b = -1; b <= 1; b++) {
          const bun = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), pMat);
          bun.scale.set(1.2, 0.68, 0.95);
          bun.position.set(b * 0.72, 0.18, 0);
          g.add(bun);
        }
        scene.add(g);
        trays.push({ group: g, mat: pMat });
      }

      updateStage = (t, dt, pulsed) => {
        const activeTrayIdx = Math.min(2, Math.max(0, Math.floor(liveRef.current.secondaryValue)));
        const heat = Math.max(0, Math.min(100, liveRef.current.heatPct)) / 100;
        volFireMat.uniforms.uTime.value = t;
        volFireMat.uniforms.uIntensity.value = 1.0 + heat * 0.6;

        if (pulsed) {
          spawnBurst(0, 0.55 + activeTrayIdx * 0.72, 0.65, 14, 0xffc857, 2.2);
        }

        for (let i = 0; i < trays.length; i++) {
          const tr = trays[i];
          const isCurrent = i === activeTrayIdx;
          const isDone = i < activeTrayIdx;
          const targetZ = isCurrent ? 0.52 : isDone ? 0.82 : 0.05;
          tr.group.position.z += (targetZ - tr.group.position.z) * Math.min(1, dt * 7);

          if (isDone) {
            tr.mat.color.copy(goldenCrustColor);
          } else if (isCurrent) {
            if (heat < 0.8) {
              tr.mat.color.copy(rawDoughColor).lerp(goldenCrustColor, heat / 0.8);
            } else {
              tr.mat.color.copy(goldenCrustColor).lerp(charredCrustColor, (heat - 0.8) / 0.2);
            }
          } else {
            tr.mat.color.copy(rawDoughColor);
          }
        }
      };
    }

    const handleResize = () => {
      if (!container) return;
      const nw = Math.max(260, container.clientWidth || width);
      const nh = Math.max(130, container.clientHeight || height);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh, false);
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    let disposed = false;
    let rafId = 0;
    let timerId = 0;
    let lastTs = performance.now();
    let elapsed = 0;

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
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      elapsed += dt;

      const pulsed = liveRef.current.actionPulse !== liveRef.current.prevPulse;
      liveRef.current.prevPulse = liveRef.current.actionPulse;

      sweetZoneLight.intensity += ((liveRef.current.inSweetZone ? 5.5 : 0) - sweetZoneLight.intensity) * Math.min(1, dt * 8);

      updateStage(elapsed, dt, pulsed);

      // Actualizar partículas 3D con gravedad y colisión con la mesa/pastel
      const floorY = minigameId === 'topping_decor' ? 1.06 : 0.04;
      for (let i = 0; i < PARTICLE_MAX; i++) {
        const pt = particles[i];
        if (pt.life > 0) {
          pt.life -= dt;
          if (!pt.settled) {
            pt.vy -= 7.4 * dt;
            pt.x += pt.vx * dt;
            pt.y += pt.vy * dt;
            pt.z += pt.vz * dt;
            if (pt.y <= floorY) {
              pt.y = floorY;
              if (minigameId === 'topping_decor' && Math.hypot(pt.x, pt.z) < 0.92) {
                pt.vx = 0;
                pt.vy = 0;
                pt.vz = 0;
                pt.settled = true;
              } else {
                pt.vy *= -0.34;
                pt.vx *= 0.65;
                pt.vz *= 0.65;
              }
            }
          }
          const alphaScale = pt.settled ? pt.scale : pt.scale * Math.min(1, pt.life / 0.25);
          dummy.position.set(pt.x, pt.y, pt.z);
          dummy.rotation.set(elapsed * 2 + i, elapsed + i, 0);
          dummy.scale.setScalar(Math.max(0.001, alphaScale));
        } else {
          dummy.position.set(0, -10, 0);
          dummy.scale.setScalar(0.001);
        }
        dummy.updateMatrix();
        pInstanced.setMatrixAt(i, dummy.matrix);
      }
      pInstanced.instanceMatrix.needsUpdate = true;

      renderer.render(scene, camera);
      scheduleNext();
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      ro.disconnect();
      fireMatToDispose?.dispose();
      pGeo.dispose();
      pMat.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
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
  }, [minigameId]);

  return (
    <div className="relative h-[150px] w-full overflow-hidden rounded-xl border border-[#d4a353]/60 bg-[#160b06] shadow-[inset_0_0_24px_rgba(0,0,0,0.65)] sm:h-[176px]">
      <div ref={mountRef} className="h-full w-full" />
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between bg-gradient-to-b from-[#120804]/80 to-transparent px-2.5 py-1.5">
        <span className="text-[9.5px] font-black uppercase tracking-[0.14em] text-[#ffd54f]">
          {label ?? '3D PBR PHYSICS'}
        </span>
        {inSweetZone && (
          <span className="rounded bg-[#059669]/90 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-[#ecfdf5] shadow">
            OPTIMAL
          </span>
        )}
      </div>
    </div>
  );
};
