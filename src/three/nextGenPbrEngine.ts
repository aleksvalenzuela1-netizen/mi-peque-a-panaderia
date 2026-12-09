/**
 * @file nextGenPbrEngine.ts
 * @description Motor gráfico Next-Gen en WebGL 2 / Three.js:
 *  - Generación procedural de mapas PBR sincronizados en alta resolución (Albedo sRGB,
 *    Normal Map en espacio tangente por filtro Sobel, Roughness, AO y Metalness).
 *  - Shaders GLSL volumétricos: rayos de luz de horno (god rays), fuego vivo FBM con
 *    distorsión térmica refractiva y progresión de horneado PBR con grietas de corteza.
 *  - Pipeline cinematográfico de post-procesamiento: EffectComposer + SSAOPass +
 *    UnrealBloomPass + BokehPass (DOF en duelos) + ShaderPass (Lens Flare de horno,
 *    motion vignette sutil y corrección ACES) + OutputPass.
 *  - Guardia automática de WebGL por software (isSoftwareGl) para mantener el mismo
 *    contenido visual sin congelar navegadores sin GPU dedicada.
 */

import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { SSAOPass } from 'three/addons/postprocessing/SSAOPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export interface PbrMaterialMaps {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  aoMap: THREE.CanvasTexture;
  metalnessMap?: THREE.CanvasTexture;
}

const PBR_MAP_CACHE = new Map<string, PbrMaterialMaps>();

/**
 * Detecta WebGL por software (SwiftShader / llvmpipe / WARP) leyendo el string de GPU.
 */
export function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const probe = document.createElement('canvas').getContext('webgl2');
    if (!probe) return true;
    const ext = probe.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
    const gpu = String(probe.getParameter(param) || '');
    probe.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

/**
 * Ruido determinista 2D rápido para síntesis procedural de vetas de mármol,
 * martillado de cobre/hierro y porosidad orgánica de masa y corteza de pan.
 */
function hash2d(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise2d(x: number, y: number, seed: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash2d(xi, yi, seed);
  const b = hash2d(xi + 1, yi, seed);
  const c = hash2d(xi, yi + 1, seed);
  const d = hash2d(xi + 1, yi + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function fbm2d(x: number, y: number, seed: number, octaves = 4): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    sum += amp * valueNoise2d(x * freq, y * freq, seed + i * 19);
    freq *= 2.02;
    amp *= 0.5;
  }
  return sum;
}

/**
 * Convierte un mapa de alturas en escala de grises (0..1) a un Normal Map en espacio tangente
 * usando operador Sobel 3x3 con envoltura toroidal sin costuras (seamless tileable).
 */
function buildNormalCanvasFromHeight(
  heightField: Float32Array,
  size: number,
  strength: number,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const data = img.data;

  const sample = (x: number, y: number) => {
    const wx = ((x % size) + size) % size;
    const wy = ((y % size) + size) % size;
    return heightField[wy * size + wx];
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;
      const invLen = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);

      const idx = (y * size + x) * 4;
      data[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvas;
}

function finalizePbrTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.max(1, maxAnisotropy);
  tex.needsUpdate = true;
  tex.userData = { sharedResource: true };
  return tex;
}

export type NextGenPbrSurfaceKind =
  | 'calacatta_marble'
  | 'obsidian_marble'
  | 'hammered_copper'
  | 'brushed_gold'
  | 'wrought_iron'
  | 'artisan_dough'
  | 'baked_crust'
  | 'brushed_steel';

/**
 * Genera (y cachea) un set completo de texturas PBR sincronizadas (Albedo, Normal,
 * Roughness, AO y opcionalmente Metalness) en resolución alta para materiales Next-Gen.
 */
export function getNextGenPbrMaps(
  kind: NextGenPbrSurfaceKind,
  maxAnisotropy = 8,
  repeatX = 1,
  repeatY = 1,
): PbrMaterialMaps {
  const key = `${kind}:${repeatX}x${repeatY}`;
  const cached = PBR_MAP_CACHE.get(key);
  if (cached) return cached;

  const size = 512;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d')!;
  const aImg = aCtx.createImageData(size, size);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;
  const rImg = rCtx.createImageData(size, size);

  const aoCanvas = document.createElement('canvas');
  aoCanvas.width = size;
  aoCanvas.height = size;
  const aoCtx = aoCanvas.getContext('2d')!;
  const aoImg = aoCtx.createImageData(size, size);

  const metalCanvas = document.createElement('canvas');
  metalCanvas.width = size;
  metalCanvas.height = size;
  const mCtx = metalCanvas.getContext('2d')!;
  const mImg = mCtx.createImageData(size, size);

  const heightField = new Float32Array(size * size);
  let normalStrength = 2.2;
  let useMetalMap = false;

  for (let y = 0; y < size; y++) {
    const ny = y / size;
    for (let x = 0; x < size; x++) {
      const nx = x / size;
      const pIdx = y * size + x;
      const idx = pIdx * 4;

      let r = 200;
      let g = 200;
      let b = 200;
      let rough = 0.45;
      let ao = 0.96;
      let metal = 0.0;
      let h = 0.5;

      if (kind === 'calacatta_marble' || kind === 'obsidian_marble') {
        normalStrength = 1.1;
        const warp = fbm2d(nx * 5, ny * 5, 11, 4);
        const veinRaw = Math.abs(Math.sin((nx * 3.8 + ny * 2.2 + warp * 2.6) * Math.PI));
        const vein = Math.pow(1 - veinRaw, 6.5);
        const micro = fbm2d(nx * 24, ny * 24, 37, 3);
        const groutX = Math.min(nx * 2 % 1, 1 - (nx * 2 % 1));
        const groutY = Math.min(ny * 2 % 1, 1 - (ny * 2 % 1));
        const grout = groutX < 0.014 || groutY < 0.014 ? 1 : 0;

        if (kind === 'calacatta_marble') {
          r = 244 - vein * 42 - micro * 10 - grout * 68;
          g = 239 - vein * 54 - micro * 10 - grout * 64;
          b = 228 - vein * 76 - micro * 12 - grout * 58;
          // Veta dorada fina en el centro de las venas principales
          if (vein > 0.62) {
            r = 218;
            g = 176;
            b = 98;
          }
          rough = grout ? 0.82 : 0.1 + vein * 0.14 + micro * 0.05;
        } else {
          r = 22 + vein * 175 + micro * 8 - grout * 12;
          g = 20 + vein * 128 + micro * 8 - grout * 10;
          b = 24 + vein * 52 + micro * 10 - grout * 10;
          rough = grout ? 0.78 : 0.09 + (1 - vein) * 0.08 + micro * 0.06;
        }
        ao = grout ? 0.45 : 0.98 - vein * 0.12;
        h = grout ? 0.15 : 0.65 - vein * 0.08 + micro * 0.06;
      } else if (kind === 'hammered_copper' || kind === 'brushed_gold') {
        useMetalMap = true;
        normalStrength = kind === 'hammered_copper' ? 3.2 : 1.5;
        const dimple = fbm2d(nx * 16, ny * 16, kind === 'hammered_copper' ? 51 : 73, 3);
        const brush = fbm2d(nx * 64, ny * 5, 91, 2);
        const patina = fbm2d(nx * 8, ny * 8, 17, 3);
        if (kind === 'hammered_copper') {
          r = 212 + dimple * 28 - patina * 36;
          g = 116 + dimple * 24 - patina * 28;
          b = 64 + dimple * 16 - patina * 18;
          rough = 0.18 + patina * 0.22 + (1 - dimple) * 0.1;
          metal = 0.94 - patina * 0.14;
          h = 0.5 + dimple * 0.45 + brush * 0.06;
        } else {
          r = 245 - brush * 18;
          g = 198 - brush * 22;
          b = 88 - brush * 20;
          rough = 0.14 + brush * 0.14;
          metal = 0.97;
          h = 0.5 + brush * 0.18 + dimple * 0.08;
        }
        ao = 0.84 + dimple * 0.16;
      } else if (kind === 'wrought_iron') {
        useMetalMap = true;
        normalStrength = 3.8;
        const grain = fbm2d(nx * 20, ny * 20, 109, 4);
        const pit = fbm2d(nx * 44, ny * 44, 131, 3);
        const ridge = Math.abs(grain - 0.5) * 2;
        r = 46 + ridge * 32 + pit * 14;
        g = 44 + ridge * 28 + pit * 12;
        b = 48 + ridge * 30 + pit * 14;
        rough = 0.46 + (1 - ridge) * 0.34;
        metal = 0.82 - (1 - ridge) * 0.22;
        ao = 0.65 + ridge * 0.35;
        h = 0.35 + grain * 0.45 + pit * 0.2;
      } else if (kind === 'brushed_steel') {
        useMetalMap = true;
        normalStrength = 1.2;
        const streak = fbm2d(nx * 96, ny * 6, 151, 3);
        const gleam = 198 + streak * 42;
        r = gleam;
        g = gleam + 4;
        b = gleam + 10;
        rough = 0.11 + streak * 0.15;
        metal = 0.96;
        ao = 0.92 + streak * 0.08;
        h = 0.5 + streak * 0.16;
      } else if (kind === 'artisan_dough') {
        normalStrength = 2.8;
        const pores = fbm2d(nx * 18, ny * 18, 211, 4);
        const flourDust = Math.max(0, fbm2d(nx * 9, ny * 9, 223, 3) - 0.46) * 1.9;
        r = 244 + flourDust * 11 - (1 - pores) * 18;
        g = 228 + flourDust * 20 - (1 - pores) * 24;
        b = 194 + flourDust * 42 - (1 - pores) * 28;
        rough = 0.66 + flourDust * 0.28;
        ao = 0.82 + pores * 0.18;
        h = 0.4 + pores * 0.48 + flourDust * 0.12;
      } else {
        // baked_crust: corteza artesanal dorada con micro-ampollas, grietas y harina tostada
        normalStrength = 4.4;
        const blister = fbm2d(nx * 22, ny * 22, 307, 4);
        const crackNoise = Math.abs(fbm2d(nx * 11, ny * 11, 331, 4) - 0.5);
        const crack = crackNoise < 0.036 ? 1 - crackNoise / 0.036 : 0;
        const flourPatch = Math.max(0, fbm2d(nx * 8, ny * 8, 353, 3) - 0.64) * 2.5;
        r = 212 - (1 - blister) * 44 - crack * 62 + flourPatch * 42;
        g = 138 - (1 - blister) * 42 - crack * 54 + flourPatch * 68;
        b = 58 - (1 - blister) * 26 - crack * 26 + flourPatch * 112;
        rough = 0.34 + (1 - blister) * 0.22 + crack * 0.38 + flourPatch * 0.45;
        ao = 0.95 - crack * 0.58 - (1 - blister) * 0.16;
        h = 0.55 + blister * 0.36 - crack * 0.52;
      }

      aImg.data[idx] = THREE.MathUtils.clamp(Math.round(r), 0, 255);
      aImg.data[idx + 1] = THREE.MathUtils.clamp(Math.round(g), 0, 255);
      aImg.data[idx + 2] = THREE.MathUtils.clamp(Math.round(b), 0, 255);
      aImg.data[idx + 3] = 255;

      const rByte = THREE.MathUtils.clamp(Math.round(rough * 255), 0, 255);
      rImg.data[idx] = rByte;
      rImg.data[idx + 1] = rByte;
      rImg.data[idx + 2] = rByte;
      rImg.data[idx + 3] = 255;

      const aoByte = THREE.MathUtils.clamp(Math.round(ao * 255), 0, 255);
      aoImg.data[idx] = aoByte;
      aoImg.data[idx + 1] = aoByte;
      aoImg.data[idx + 2] = aoByte;
      aoImg.data[idx + 3] = 255;

      const mByte = THREE.MathUtils.clamp(Math.round(metal * 255), 0, 255);
      mImg.data[idx] = mByte;
      mImg.data[idx + 1] = mByte;
      mImg.data[idx + 2] = mByte;
      mImg.data[idx + 3] = 255;

      heightField[pIdx] = h;
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  aoCtx.putImageData(aoImg, 0, 0);
  mCtx.putImageData(mImg, 0, 0);

  const normalCanvas = buildNormalCanvasFromHeight(heightField, size, normalStrength);

  const maps: PbrMaterialMaps = {
    map: finalizePbrTexture(albedoCanvas, true, repeatX, repeatY, maxAnisotropy),
    normalMap: finalizePbrTexture(normalCanvas, false, repeatX, repeatY, maxAnisotropy),
    roughnessMap: finalizePbrTexture(roughCanvas, false, repeatX, repeatY, maxAnisotropy),
    aoMap: finalizePbrTexture(aoCanvas, false, repeatX, repeatY, maxAnisotropy),
    metalnessMap: useMetalMap
      ? finalizePbrTexture(metalCanvas, false, repeatX, repeatY, maxAnisotropy)
      : undefined,
  };

  PBR_MAP_CACHE.set(key, maps);
  return maps;
}

/**
 * Shader volumétrico para rayos de luz (God Rays) cálidos con polvo de harina suspendido.
 */
export function createVolumetricGodRayMaterial(
  colorHex = 0xffcf77,
  opacity = 0.22,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: opacity },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        vec3 viewDir = normalize(vViewPos);
        float fresnel = pow(abs(dot(normalize(vNormalView), viewDir)), 1.35);
        float verticalFade = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.08, vUv.y);
        float shimmer = 0.72 + 0.28 * noise(vec2(vUv.x * 7.0 + uTime * 0.14, vUv.y * 4.0 - uTime * 0.22));
        float motes = smoothstep(0.76, 0.95, noise(vec2(vUv.x * 26.0 - uTime * 0.35, vUv.y * 20.0 - uTime * 0.48)));
        float alpha = verticalFade * fresnel * uOpacity * (shimmer + motes * 0.45);
        vec3 col = uColor * (1.05 + motes * 0.5);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

/**
 * Shader volumétrico de fuego vivo de horno con turbulencia FBM, núcleo incandescente
 * y soporte para fuego azul plasma (rango Gran Maestro / Chef de Élite).
 */
export function createVolumetricFireMaterial(bluePlasma = false): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 1.0 },
      uBlueMode: { value: bluePlasma ? 1.0 : 0.0 },
    },
    vertexShader: `
      uniform float uTime;
      uniform float uIntensity;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 pos = position;
        float sway = sin(uTime * 5.8 + pos.y * 4.5 + pos.x * 3.0) * 0.08 * uv.y * uIntensity;
        pos.x += sway;
        pos.z += cos(uTime * 4.9 + pos.y * 5.2) * 0.06 * uv.y * uIntensity;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uIntensity;
      uniform float uBlueMode;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p = p * 2.05 + vec2(0.0, -uTime * 1.15);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 uv = vUv;
        float centerDist = abs(uv.x - 0.5) * 2.0;
        float n = fbm(vec2(uv.x * 4.2, uv.y * 3.2 - uTime * 2.4));
        float shape = (1.0 - uv.y) * 1.15 - centerDist * (0.72 + uv.y * 0.65) + n * 0.65;
        float alpha = smoothstep(0.18, 0.62, shape) * smoothstep(1.0, 0.65, uv.y) * uIntensity;
        if (alpha < 0.02) discard;

        vec3 warmCore = vec3(1.85, 1.62, 0.92);
        vec3 warmMid = vec3(1.55, 0.58, 0.08);
        vec3 warmEdge = vec3(0.72, 0.11, 0.02);

        vec3 blueCore = vec3(1.25, 1.85, 2.2);
        vec3 blueMid = vec3(0.18, 0.72, 1.85);
        vec3 blueEdge = vec3(0.06, 0.16, 0.85);

        vec3 core = mix(warmCore, blueCore, uBlueMode);
        vec3 mid = mix(warmMid, blueMid, uBlueMode);
        vec3 edge = mix(warmEdge, blueEdge, uBlueMode);

        vec3 col = mix(edge, mid, smoothstep(0.2, 0.65, shape));
        col = mix(col, core, smoothstep(0.62, 1.05, shape));
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.95));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

/**
 * Shader de post-procesamiento cinematográfico para horno Next-Gen:
 *  - Lens flare anamórfico cálido suave en focos de alta luminancia (fuego de horno / oro)
 *  - Gradación de color artesanal-cinematográfica + viñeta de profundidad sutil
 */
const CinematicOvenGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uFlareStrength: { value: 0.03 },
    uVignetteDarkness: { value: 0.14 },
    uMotionAmount: { value: 0.0 },
    uContrast: { value: 1.04 },
    uSaturation: { value: 1.08 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uFlareStrength;
    uniform float uVignetteDarkness;
    uniform float uMotionAmount;
    uniform float uContrast;
    uniform float uSaturation;
    varying vec2 vUv;

    void main() {
      vec2 dir = vUv - 0.5;
      float dist = length(dir);

      // Motion blur radial sutil solo cuando la cámara se mueve rápido o en clímax de duelo
      vec4 base = texture2D(tDiffuse, vUv);
      if (uMotionAmount > 0.001) {
        vec2 stepUv = dir * uMotionAmount * 0.008;
        vec4 s1 = texture2D(tDiffuse, vUv - stepUv);
        vec4 s2 = texture2D(tDiffuse, vUv + stepUv);
        base = base * 0.65 + (s1 + s2) * 0.175;
      }

      // Streak anamórfico cálido restringido solo a picos HDR reales (fuego de horno / oro especular)
      vec3 flare = vec3(0.0);
      if (uFlareStrength > 0.001) {
        vec3 left1 = texture2D(tDiffuse, vUv + vec2(-0.016, 0.0)).rgb;
        vec3 right1 = texture2D(tDiffuse, vUv + vec2(0.016, 0.0)).rgb;
        vec3 left2 = texture2D(tDiffuse, vUv + vec2(-0.036, 0.0)).rgb;
        vec3 right2 = texture2D(tDiffuse, vUv + vec2(0.036, 0.0)).rgb;
        float hi1 = max(0.0, dot((left1 + right1) * 0.5, vec3(0.3, 0.59, 0.11)) - 1.42);
        float hi2 = max(0.0, dot((left2 + right2) * 0.5, vec3(0.3, 0.59, 0.11)) - 1.56);
        vec3 warmStreak = vec3(1.0, 0.68, 0.34);
        flare = warmStreak * (hi1 * 0.42 + hi2 * 0.28) * uFlareStrength;
      }

      vec3 col = base.rgb + flare;

      // Compresión suave de altas luces (Filmic Highlight Roll-Off) para evitar blancos quemados en mármol, estuco y vitrinas
      col = col / (1.0 + max(col - 0.74, vec3(0.0)) * 0.64);

      // Gradación artesanal de atardecer/horno: luces doradas cálidas + sombras limpias con contraste equilibrado
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      float hiWeight = smoothstep(0.36, 0.90, luma);
      float shWeight = 1.0 - smoothstep(0.05, 0.45, luma);
      vec3 warmTint = vec3(1.032, 0.996, 0.942);
      vec3 coolShadow = vec3(0.972, 0.982, 1.022);
      col *= mix(vec3(1.0), warmTint, hiWeight * 0.44);
      col *= mix(vec3(1.0), coolShadow, shWeight * 0.35);

      // Contraste y saturación fílmica para terracota, madera natural, ladrillo y pan dorado
      float luma2 = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(luma2), col, uSaturation);
      col = max(vec3(0.0), (col - 0.5) * uContrast + 0.5);

      // Viñeta cinematográfica suave que enmarca el foco de la panadería/coliseo
      float vig = smoothstep(0.99, 0.32, dist);
      col *= mix(1.0 - uVignetteDarkness, 1.0, vig);

      gl_FragColor = vec4(col, base.a);
    }
  `,
};

export interface NextGenPostPipeline {
  composer: EffectComposer;
  renderPass: RenderPass;
  ssaoPass: SSAOPass | null;
  bloomPass: UnrealBloomPass;
  bokehPass: BokehPass | null;
  gradePass: ShaderPass;
  outputPass: OutputPass;
  setActiveCamera: (cam: THREE.Camera) => void;
  setDofActive: (active: boolean, focusDist?: number) => void;
  setQualityLevel: (level: 'low' | 'medium' | 'high') => void;
  setSize: (width: number, height: number) => void;
  updateUniforms: (timeSec: number, motionAmount: number) => void;
  render: () => void;
  dispose: () => void;
}

/**
 * Construye el pipeline completo de post-procesamiento cinematográfico Next-Gen
 * (SSAO + Bloom de horno + Depth of Field opcional en duelos + Lens Flare + ACES Output).
 * Solo se instancia en hardware GPU real (`!isSoftwareGl`).
 */
export function createNextGenPostPipeline(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  width: number,
  height: number,
  options?: {
    enableSsao?: boolean;
    enableDof?: boolean;
    bloomStrength?: number;
    bloomRadius?: number;
    bloomThreshold?: number;
    flareStrength?: number;
    vignetteDarkness?: number;
    contrast?: number;
    saturation?: number;
  },
): NextGenPostPipeline {
  const safeW = Math.max(2, width);
  const safeH = Math.max(2, height);
  const baseBloomStrength = options?.bloomStrength ?? 0.14;
  const baseFlareStrength = options?.flareStrength ?? 0.08;
  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(safeW, safeH);

  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  let ssaoPass: SSAOPass | null = null;
  if (options?.enableSsao) {
    ssaoPass = new SSAOPass(scene, camera, safeW, safeH);
    ssaoPass.kernelRadius = 10;
    ssaoPass.minDistance = 0.004;
    ssaoPass.maxDistance = 0.14;
    ssaoPass.output = SSAOPass.OUTPUT.Default;
    composer.addPass(ssaoPass);
  }

  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(Math.max(2, Math.floor(safeW * 0.5)), Math.max(2, Math.floor(safeH * 0.5))),
    baseBloomStrength,
    options?.bloomRadius ?? 0.3,
    options?.bloomThreshold ?? 1.18,
  );
  composer.addPass(bloomPass);

  let bokehPass: BokehPass | null = null;
  if (options?.enableDof) {
    bokehPass = new BokehPass(scene, camera, {
      focus: 14.0,
      aperture: 0.00018,
      maxblur: 0.0045,
    });
    bokehPass.enabled = false;
    composer.addPass(bokehPass);
  }

  const gradePass = new ShaderPass(CinematicOvenGradeShader);
  gradePass.uniforms.uFlareStrength.value = baseFlareStrength;
  gradePass.uniforms.uVignetteDarkness.value = options?.vignetteDarkness ?? 0.16;
  gradePass.uniforms.uContrast.value = options?.contrast ?? 1.07;
  gradePass.uniforms.uSaturation.value = options?.saturation ?? 1.06;
  composer.addPass(gradePass);

  const outputPass = new OutputPass();
  composer.addPass(outputPass);

  return {
    composer,
    renderPass,
    ssaoPass,
    bloomPass,
    bokehPass,
    gradePass,
    outputPass,
    setActiveCamera(cam: THREE.Camera) {
      renderPass.camera = cam;
      if (ssaoPass) ssaoPass.camera = cam;
      if (bokehPass) bokehPass.camera = cam;
    },
    setDofActive(active: boolean, focusDist = 14.0) {
      if (!bokehPass) return;
      bokehPass.enabled = active;
      const uniforms = bokehPass.uniforms as Record<string, THREE.IUniform> | undefined;
      if (active && uniforms?.focus) {
        uniforms.focus.value = focusDist;
      }
    },
    setQualityLevel(level: 'low' | 'medium' | 'high') {
      if (ssaoPass) ssaoPass.enabled = level === 'high';
      bloomPass.enabled = level !== 'low';
      bloomPass.strength = level === 'high' ? baseBloomStrength : baseBloomStrength * 0.6;
      gradePass.uniforms.uFlareStrength.value =
        level === 'high' ? baseFlareStrength : level === 'medium' ? baseFlareStrength * 0.5 : 0;
    },
    setSize(w: number, h: number) {
      const rw = Math.max(2, w);
      const rh = Math.max(2, h);
      composer.setPixelRatio(renderer.getPixelRatio());
      composer.setSize(rw, rh);
      bloomPass.resolution.set(Math.max(2, Math.floor(rw * 0.5)), Math.max(2, Math.floor(rh * 0.5)));
      if (ssaoPass) ssaoPass.setSize(rw, rh);
    },
    updateUniforms(timeSec: number, motionAmount: number) {
      gradePass.uniforms.uTime.value = timeSec;
      gradePass.uniforms.uMotionAmount.value = THREE.MathUtils.clamp(motionAmount, 0, 1);
    },
    render() {
      composer.render();
    },
    dispose() {
      if (ssaoPass) ssaoPass.dispose();
      bloomPass.dispose();
      if (bokehPass) bokehPass.dispose();
      gradePass.dispose();
      outputPass.dispose();
      composer.dispose();
    },
  };
}
