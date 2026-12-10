/**
 * @file proceduralTextures.ts
 * @description Generador de texturas procedurales vía HTML5 Canvas 2D.
 * Cero archivos externos / cero errores 404. Todas las texturas de color
 * usan SRGBColorSpace y anisotropía máxima del dispositivo.
 */

import * as THREE from 'three';
import { FloorStyleId } from '../types/bakery';

const STATIC_TEXTURE_CACHE = new Map<string, THREE.CanvasTexture>();

function getOrCreateSharedTexture(
  cacheKey: string,
  build: () => THREE.CanvasTexture,
): THREE.CanvasTexture {
  const cached = STATIC_TEXTURE_CACHE.get(cacheKey);
  if (cached) return cached;
  const tex = build();
  tex.userData = { ...(tex.userData ?? {}), sharedResource: true };
  STATIC_TEXTURE_CACHE.set(cacheKey, tex);
  return tex;
}

function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function finalizeDataTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/** Genera un normal map en espacio tangente (tileable) a partir de un canvas en escala de alturas */
function createNormalTextureFromCanvas(
  sourceCanvas: HTMLCanvasElement,
  strength: number,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const w = sourceCanvas.width;
  const h = sourceCanvas.height;
  const srcCtx = sourceCanvas.getContext('2d')!;
  const srcData = srcCtx.getImageData(0, 0, w, h).data;
  const heights = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const idx = i * 4;
    heights[i] = (srcData[idx] * 0.299 + srcData[idx + 1] * 0.587 + srcData[idx + 2] * 0.114) / 255;
  }

  const outCanvas = document.createElement('canvas');
  outCanvas.width = w;
  outCanvas.height = h;
  const outCtx = outCanvas.getContext('2d')!;
  const outImg = outCtx.createImageData(w, h);
  const dst = outImg.data;

  const sample = (x: number, y: number) => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return heights[wy * w + wx];
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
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

      const idx = (y * w + x) * 4;
      dst[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  outCtx.putImageData(outImg, 0, 0);
  return finalizeDataTexture(outCanvas, repeatX, repeatY, maxAnisotropy);
}

function deterministicHash(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

export function createFloorStyleTexture(
  styleId: FloorStyleId,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  if (styleId === 'classic_checker') {
    return createBakeryTileTexture(maxAnisotropy);
  }

  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  if (styleId === 'warm_wood') {
    ctx.fillStyle = '#c88749';
    ctx.fillRect(0, 0, size, size);
    const plankRows = 4;
    const plankH = size / plankRows;
    const plankTones = ['#d89b5b', '#c68344', '#cf8f4f', '#be7b3d'];
    for (let r = 0; r < plankRows; r++) {
      const y = r * plankH;
      const offsetX = r % 2 === 0 ? 0 : size * 0.5;
      for (let seg = -1; seg <= 1; seg++) {
        const px = offsetX + seg * size * 0.5;
        ctx.fillStyle = plankTones[(r + (seg < 0 ? 2 : seg)) % plankTones.length];
        ctx.fillRect(px, y, size * 0.5, plankH);

        for (let g = 0; g < 10; g++) {
          const gy = y + ((g + 0.5) / 10) * plankH;
          ctx.strokeStyle =
            g % 3 === 0 ? 'rgba(92, 46, 16, 0.20)' : 'rgba(255, 224, 178, 0.18)';
          ctx.lineWidth = 1.5 + (g % 2);
          ctx.beginPath();
          ctx.moveTo(px, gy);
          ctx.bezierCurveTo(
            px + size * 0.16,
            gy + Math.sin(g + r) * 5,
            px + size * 0.34,
            gy - Math.cos(g + r) * 5,
            px + size * 0.5,
            gy,
          );
          ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(72, 34, 12, 0.45)';
        ctx.lineWidth = 4;
        ctx.strokeRect(px, y, size * 0.5, plankH);
      }
    }
    return finalizeColorTexture(canvas, 5, 4, maxAnisotropy);
  }

  if (styleId === 'light_marble') {
    const half = size / 2;
    const marbleTones = ['#f6f3ed', '#ede8de'];
    for (let y = 0; y < 2; y++) {
      for (let x = 0; x < 2; x++) {
        const px = x * half;
        const py = y * half;
        ctx.fillStyle = marbleTones[(x + y) % 2];
        ctx.fillRect(px, py, half, half);

        ctx.strokeStyle = 'rgba(168, 156, 140, 0.28)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(px + 18, py + 42);
        ctx.bezierCurveTo(
          px + half * 0.35,
          py + half * 0.2,
          px + half * 0.65,
          py + half * 0.72,
          px + half - 14,
          py + half - 28,
        );
        ctx.stroke();

        ctx.strokeStyle = 'rgba(186, 175, 160, 0.2)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(px + half * 0.25, py + half - 22);
        ctx.bezierCurveTo(
          px + half * 0.45,
          py + half * 0.55,
          px + half * 0.7,
          py + half * 0.4,
          px + half - 20,
          py + 26,
        );
        ctx.stroke();
      }
    }
    ctx.strokeStyle = 'rgba(160, 150, 138, 0.42)';
    ctx.lineWidth = 5;
    ctx.strokeRect(0, 0, size, size);
    ctx.beginPath();
    ctx.moveTo(half, 0);
    ctx.lineTo(half, size);
    ctx.moveTo(0, half);
    ctx.lineTo(size, half);
    ctx.stroke();
    return finalizeColorTexture(canvas, 5, 4, maxAnisotropy);
  }

  if (styleId === 'talavera_mosaic') {
    const half = size / 2;
    ctx.fillStyle = '#f8f4e8';
    ctx.fillRect(0, 0, size, size);
    for (let y = 0; y < 2; y++) {
      for (let x = 0; x < 2; x++) {
        const cx = x * half + half / 2;
        const cy = y * half + half / 2;
        const isAlt = (x + y) % 2 === 1;

        ctx.strokeStyle = '#1e5f9e';
        ctx.lineWidth = 8;
        ctx.strokeRect(x * half + 10, y * half + 10, half - 20, half - 20);

        ctx.save();
        ctx.translate(cx, cy);
        for (let p = 0; p < 8; p++) {
          ctx.rotate(Math.PI / 4);
          ctx.fillStyle = p % 2 === 0 ? '#1e5f9e' : isAlt ? '#d97724' : '#0f9488';
          ctx.beginPath();
          ctx.ellipse(0, -44, 14, 28, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(0, 0, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fff9eb';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.strokeStyle = 'rgba(30, 95, 158, 0.35)';
    ctx.lineWidth = 5;
    ctx.strokeRect(0, 0, size, size);
    ctx.beginPath();
    ctx.moveTo(half, 0);
    ctx.lineTo(half, size);
    ctx.moveTo(0, half);
    ctx.lineTo(size, half);
    ctx.stroke();
    return finalizeColorTexture(canvas, 5, 4, maxAnisotropy);
  }

  const half = size / 2;
  const slateTones = ['#475569', '#3f4c5f', '#425064', '#384557'];
  for (let y = 0; y < 2; y++) {
    for (let x = 0; x < 2; x++) {
      const px = x * half;
      const py = y * half;
      ctx.fillStyle = slateTones[(x * 2 + y) % slateTones.length];
      ctx.fillRect(px, py, half, half);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
      ctx.fillRect(px + 12, py + 12, half - 24, half - 24);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 14, py + 14, half - 28, half - 28);
    }
  }
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 7;
  ctx.strokeRect(0, 0, size, size);
  ctx.beginPath();
  ctx.moveTo(half, 0);
  ctx.lineTo(half, size);
  ctx.moveTo(0, half);
  ctx.lineTo(size, half);
  ctx.stroke();
  return finalizeColorTexture(canvas, 5, 4, maxAnisotropy);
}

/** Suelo artesanal isométrico limpio: cerámica crema luminosa y arena cálida con acentos turquesa y oro */
export function createBakeryTileTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const half = size / 2;
  const palette = [
    ['#fffdf8', '#f6efe2'],
    ['#efe2cc', '#e5d4b8'],
  ];

  for (let y = 0; y < 2; y++) {
    for (let x = 0; x < 2; x++) {
      const isWarm = (x + y) % 2 === 1;
      const [c0, c1] = palette[isWarm ? 1 : 0];
      const grad = ctx.createLinearGradient(
        x * half,
        y * half,
        (x + 1) * half,
        (y + 1) * half,
      );
      grad.addColorStop(0, c0);
      grad.addColorStop(1, c1);
      ctx.fillStyle = grad;
      ctx.fillRect(x * half, y * half, half, half);

      // Destello suave satinado estilo simulación isométrica limpia
      ctx.fillStyle = isWarm
        ? 'rgba(255, 250, 240, 0.22)'
        : 'rgba(255, 255, 255, 0.36)';
      ctx.fillRect(x * half + 8, y * half + 8, half - 16, half - 16);

      // Bisel interior muy limpio
      ctx.strokeStyle = isWarm
        ? 'rgba(158, 118, 82, 0.16)'
        : 'rgba(208, 178, 142, 0.2)';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(x * half + 10, y * half + 10, half - 20, half - 20);
    }
  }

  // Juntas de mortero limpias y definidas
  ctx.strokeStyle = 'rgba(136, 106, 78, 0.26)';
  ctx.lineWidth = 5;
  ctx.strokeRect(0, 0, size, size);
  ctx.beginPath();
  ctx.moveTo(half, 0);
  ctx.lineTo(half, size);
  ctx.moveTo(0, half);
  ctx.lineTo(size, half);
  ctx.stroke();

  // Rombos decorativos nítidos en intersecciones (turquesa vibrante y dorado suave)
  const diamondPts = [
    [half, half],
    [0, 0],
    [size, 0],
    [0, size],
    [size, size],
    [half, 0],
    [half, size],
    [0, half],
    [size, half],
  ];
  diamondPts.forEach(([dx, dy], idx) => {
    ctx.save();
    ctx.translate(dx, dy);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = idx === 0 ? '#18b8a4' : '#f2b838';
    ctx.fillRect(-10, -10, 20, 20);
    ctx.strokeStyle = '#fffdf7';
    ctx.lineWidth = 2;
    ctx.strokeRect(-10, -10, 20, 20);
    ctx.restore();
  });

  return finalizeColorTexture(canvas, 5, 4, maxAnisotropy);
}

/** Madera de roble miel satinada con vetas cálidas naturales y tablones artesanales */
export function createOakWoodTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return getOrCreateSharedTexture(`oakWood:${maxAnisotropy}`, () => {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;

    const plankH = size / 4;
    const plankBase = ['#c9823f', '#ba7434', '#d18b47', '#b46c2e'];
    for (let p = 0; p < 4; p++) {
      const py = p * plankH;
      const grad = ctx.createLinearGradient(0, py, 0, py + plankH);
      grad.addColorStop(0, plankBase[p]);
      grad.addColorStop(0.5, plankBase[(p + 2) % 4]);
      grad.addColorStop(1, '#a96228');
      ctx.fillStyle = grad;
      ctx.fillRect(0, py, size, plankH);

      // Vetas orgánicas de roble miel
      for (let i = 0; i < 11; i++) {
        const y = py + ((i + 0.5) / 11) * plankH;
        ctx.strokeStyle =
          i % 3 === 0 ? 'rgba(84, 38, 12, 0.24)' : 'rgba(255, 224, 174, 0.22)';
        ctx.lineWidth = 1.1 + (i % 2) * 0.7;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(
          size * 0.32,
          y + Math.sin(i * 0.9 + p) * 3.8,
          size * 0.68,
          y - Math.cos(i * 0.8 + p) * 3.8,
          size,
          y,
        );
        ctx.stroke();
      }

      // Junta de tablón con bisel cálido
      ctx.strokeStyle = 'rgba(66, 28, 10, 0.42)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, py);
      ctx.lineTo(size, py);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 232, 188, 0.28)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, py + 2.2);
      ctx.lineTo(size, py + 2.2);
      ctx.stroke();
    }

    return finalizeColorTexture(canvas, 2, 2, maxAnisotropy);
  });
}

/** Normal map sutil para tablones y vetas de madera natural */
export function createWoodNormalTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return getOrCreateSharedTexture(`woodNormal:${maxAnisotropy}`, () => {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#909090';
    ctx.fillRect(0, 0, size, size);
    const plankH = size / 4;
    for (let p = 0; p < 4; p++) {
      const py = p * plankH;
      for (let i = 0; i < 10; i++) {
        const y = py + ((i + 0.5) / 10) * plankH;
        ctx.strokeStyle = i % 2 === 0 ? '#747474' : '#a8a8a8';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(size * 0.35, y + Math.sin(i + p) * 3, size * 0.7, y - Math.cos(i + p) * 3, size, y);
        ctx.stroke();
      }
      ctx.fillStyle = '#282828';
      ctx.fillRect(0, py, size, 3);
    }
    return createNormalTextureFromCanvas(canvas, 1.5, 2, 2, maxAnisotropy);
  });
}

function paintArtisanBrickHeightAndAlbedo(
  albedoCanvas: HTMLCanvasElement,
  heightCanvas?: HTMLCanvasElement,
): void {
  const width = albedoCanvas.width;
  const height = albedoCanvas.height;
  const ctx = albedoCanvas.getContext('2d')!;
  const hCtx = heightCanvas ? heightCanvas.getContext('2d')! : null;

  // Mortero arena-cal cálido con textura sutil
  ctx.fillStyle = '#e5d4bc';
  ctx.fillRect(0, 0, width, height);
  if (hCtx) {
    hCtx.fillStyle = '#262626';
    hCtx.fillRect(0, 0, width, height);
  }

  const rows = 8;
  const cols = 6;
  const bw = width / cols;
  const bh = height / rows;
  const shades = [
    '#c65239',
    '#b84630',
    '#d26142',
    '#a93e2b',
    '#c95a3d',
    '#bd4c34',
    '#d66a48',
  ];

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (bw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const seed = deterministicHash(c + 13, r + 7);
      const shade = shades[(r * 5 + Math.abs(c) * 3 + Math.floor(seed * 4)) % shades.length];
      const bx = c * bw + offset + 3;
      const by = r * bh + 2.5;
      const rw = bw - 6;
      const rh = bh - 5;

      // Degradado cálido por ladrillo cocido en horno
      const bGrad = ctx.createLinearGradient(bx, by, bx, by + rh);
      bGrad.addColorStop(0, shade);
      bGrad.addColorStop(0.75, shade);
      bGrad.addColorStop(1, '#8c3120');
      ctx.fillStyle = bGrad;
      ctx.beginPath();
      ctx.roundRect(bx, by, rw, rh, 4);
      ctx.fill();

      // Luz rasante superior y sombra inferior artesanal
      ctx.fillStyle = 'rgba(255, 226, 188, 0.24)';
      ctx.fillRect(bx + 3, by + 1.5, rw - 6, 4.5);
      ctx.fillStyle = 'rgba(72, 22, 12, 0.24)';
      ctx.fillRect(bx + 2, by + rh - 4, rw - 4, 3.5);

      // Micro-porosidad de barro cocido
      for (let g = 0; g < 6; g++) {
        const gx = bx + 5 + deterministicHash(c * 7 + g, r * 11) * (rw - 10);
        const gy = by + 4 + deterministicHash(r * 13 + g, c * 5) * (rh - 8);
        ctx.fillStyle = g % 2 === 0 ? 'rgba(68, 22, 12, 0.18)' : 'rgba(255, 214, 170, 0.16)';
        ctx.fillRect(gx, gy, 3 + (g % 3), 2);
      }

      if (hCtx) {
        const tone = Math.round(175 + seed * 55);
        hCtx.fillStyle = `rgb(${tone},${tone},${tone})`;
        hCtx.beginPath();
        hCtx.roundRect(bx + 1, by + 1, rw - 2, rh - 2, 3.5);
        hCtx.fill();
      }
    }
  }
}

/** Textura de ladrillo terracota artesanal cocido al horno para fachada y zócalos */
export function createBrickTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return getOrCreateSharedTexture(`brick:${maxAnisotropy}`, () => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    paintArtisanBrickHeightAndAlbedo(canvas);
    return finalizeColorTexture(canvas, 3, 1.5, maxAnisotropy);
  });
}

/** Normal map sincronizado con el ladrillo terracota artesanal */
export function createBrickNormalTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return getOrCreateSharedTexture(`brickNormal:${maxAnisotropy}`, () => {
    const albedo = document.createElement('canvas');
    albedo.width = 512;
    albedo.height = 256;
    const heightC = document.createElement('canvas');
    heightC.width = 512;
    heightC.height = 256;
    paintArtisanBrickHeightAndAlbedo(albedo, heightC);
    return createNormalTextureFromCanvas(heightC, 2.8, 3, 1.5, maxAnisotropy);
  });
}

/** Textura procedural de tejas de barro artesanal (estilo mediterráneo / pueblo cálido) */
export function createClayRoofTileTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return getOrCreateSharedTexture(`clayRoofTile:${maxAnisotropy}`, () => {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#8b3722';
    ctx.fillRect(0, 0, size, size);

    const rows = 8;
    const cols = 8;
    const tw = size / cols;
    const th = size / rows;
    const clayPalette = ['#d86743', '#c85837', '#df734c', '#bc4d2e', '#d1603c', '#c35434'];

    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (tw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const tx = c * tw + offset;
        const ty = r * th;
        const baseColor = clayPalette[(r * 7 + Math.abs(c) * 3) % clayPalette.length];

        // Gradiente cilíndrico de teja curva de barro
        const g = ctx.createLinearGradient(tx, ty, tx + tw, ty);
        g.addColorStop(0, '#7e2f1c');
        g.addColorStop(0.24, baseColor);
        g.addColorStop(0.55, '#eb865c');
        g.addColorStop(0.84, baseColor);
        g.addColorStop(1, '#6f2716');

        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(tx + 2, ty);
        ctx.lineTo(tx + tw - 2, ty);
        ctx.lineTo(tx + tw - 2, ty + th - 8);
        ctx.quadraticCurveTo(tx + tw * 0.5, ty + th + 6, tx + 2, ty + th - 8);
        ctx.closePath();
        ctx.fill();

        // Sombra marcada debajo del borde solapado de cada teja
        ctx.strokeStyle = 'rgba(54, 18, 9, 0.52)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(tx + 2, ty + th - 7);
        ctx.quadraticCurveTo(tx + tw * 0.5, ty + th + 7, tx + tw - 2, ty + th - 7);
        ctx.stroke();

        // Brillo cálido solar en el lomo de la teja
        ctx.fillStyle = 'rgba(255, 224, 184, 0.2)';
        ctx.fillRect(tx + tw * 0.36, ty + 4, tw * 0.24, th - 14);
      }
    }

    return finalizeColorTexture(canvas, 3, 2, maxAnisotropy);
  });
}

/** Normal map de tejas de barro solapadas para captar luz dorada lateral */
export function createClayRoofTileNormalTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return getOrCreateSharedTexture(`clayRoofTileNormal:${maxAnisotropy}`, () => {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#202020';
    ctx.fillRect(0, 0, size, size);

    const rows = 8;
    const cols = 8;
    const tw = size / cols;
    const th = size / rows;
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (tw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const tx = c * tw + offset;
        const ty = r * th;
        const g = ctx.createLinearGradient(tx, ty, tx + tw, ty);
        g.addColorStop(0, '#383838');
        g.addColorStop(0.5, '#f0f0f0');
        g.addColorStop(1, '#383838');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(tx + 2, ty);
        ctx.lineTo(tx + tw - 2, ty);
        ctx.lineTo(tx + tw - 2, ty + th - 8);
        ctx.quadraticCurveTo(tx + tw * 0.5, ty + th + 5, tx + 2, ty + th - 8);
        ctx.closePath();
        ctx.fill();
      }
    }
    return createNormalTextureFromCanvas(canvas, 3.2, 3, 2, maxAnisotropy);
  });
}

/** Estuco / revoque artesanal suave para fachadas de panadería y edificios vecinos */
export function createStuccoPlasterTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return getOrCreateSharedTexture(`stuccoPlaster:${maxAnisotropy}`, () => {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#f8f2e7';
    ctx.fillRect(0, 0, size, size);

    // Pinceladas sutiles de llana artesanal en tonos crema-arena
    for (let i = 0; i < 420; i++) {
      const x = deterministicHash(i, 1.3) * size;
      const y = deterministicHash(i, 7.9) * size;
      const w = 10 + deterministicHash(i, 3.1) * 26;
      const h = 4 + deterministicHash(i, 5.7) * 10;
      ctx.fillStyle =
        i % 2 === 0 ? 'rgba(255, 252, 244, 0.28)' : 'rgba(186, 152, 118, 0.12)';
      ctx.fillRect(x, y, w, h);
    }

    return finalizeColorTexture(canvas, 2, 2, maxAnisotropy);
  });
}

/** Normal map suave para estuco artesanal */
export function createStuccoNormalTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return getOrCreateSharedTexture(`stuccoNormal:${maxAnisotropy}`, () => {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 420; i++) {
      const x = deterministicHash(i, 2.1) * size;
      const y = deterministicHash(i, 8.7) * size;
      const w = 8 + deterministicHash(i, 4.5) * 22;
      const h = 4 + deterministicHash(i, 6.2) * 10;
      ctx.fillStyle = i % 2 === 0 ? '#989898' : '#6c6c6c';
      ctx.fillRect(x, y, w, h);
    }
    return createNormalTextureFromCanvas(canvas, 1.1, 2, 2, maxAnisotropy);
  });
}

/** Loseta de piedra arenisca cálida para las aceras exteriores */
export function createSidewalkFlagstoneTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return getOrCreateSharedTexture(`sidewalkFlagstone:${maxAnisotropy}`, () => {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#9c8c78';
    ctx.fillRect(0, 0, size, size);

    const rows = 4;
    const cols = 4;
    const w = size / cols;
    const h = size / rows;
    const tones = ['#e4d6c2', '#d9cab4', '#eadfce', '#d4c3ab'];

    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (w * 0.5);
      for (let c = -1; c <= cols; c++) {
        const px = c * w + offset + 3;
        const py = r * h + 3;
        const pw = w - 6;
        const ph = h - 6;
        const base = tones[(r * 3 + Math.abs(c)) % tones.length];

        const grad = ctx.createLinearGradient(px, py, px + pw, py + ph);
        grad.addColorStop(0, base);
        grad.addColorStop(1, '#c5b49b');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(px, py, pw, ph, 5);
        ctx.fill();

        ctx.strokeStyle = 'rgba(255, 248, 236, 0.35)';
        ctx.lineWidth = 2;
        ctx.strokeRect(px + 2, py + 2, pw - 4, ph - 4);
      }
    }

    return finalizeColorTexture(canvas, 14, 1.4, maxAnisotropy);
  });
}

/** Normal map de losetas de acera para reflejos cálidos rasantes */
export function createSidewalkNormalTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return getOrCreateSharedTexture(`sidewalkNormal:${maxAnisotropy}`, () => {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#2c2c2c';
    ctx.fillRect(0, 0, size, size);
    const rows = 4;
    const cols = 4;
    const w = size / cols;
    const h = size / rows;
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (w * 0.5);
      for (let c = -1; c <= cols; c++) {
        ctx.fillStyle = '#d4d4d4';
        ctx.beginPath();
        ctx.roundRect(c * w + offset + 4, r * h + 4, w - 8, h - 8, 5);
        ctx.fill();
      }
    }
    return createNormalTextureFromCanvas(canvas, 2.0, 14, 1.4, maxAnisotropy);
  });
}

/** Adoquín cálido artesanal de calle y plazas */
export function createCobbleTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return getOrCreateSharedTexture(`cobble:${maxAnisotropy}`, () => {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#a58d72';
    ctx.fillRect(0, 0, size, size);

    const rows = 4;
    const cols = 4;
    const w = size / cols;
    const h = size / rows;
    const stones = ['#e6d2b5', '#d7be9b', '#ccb290', '#ecdac0'];

    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (w * 0.5);
      for (let c = -1; c <= cols; c++) {
        const px = c * w + offset + 3;
        const py = r * h + 3;
        const pw = w - 6;
        const ph = h - 6;
        ctx.fillStyle = stones[(r * 3 + Math.abs(c)) % stones.length];
        ctx.beginPath();
        ctx.roundRect(px, py, pw, ph, 8);
        ctx.fill();

        ctx.fillStyle = 'rgba(255, 245, 224, 0.25)';
        ctx.fillRect(px + 5, py + 3, pw - 10, 5);
        ctx.fillStyle = 'rgba(72, 46, 26, 0.18)';
        ctx.fillRect(px + 4, py + ph - 5, pw - 8, 4);
      }
    }

    return finalizeColorTexture(canvas, 10, 10, maxAnisotropy);
  });
}

/** Normal map de adoquines exteriores */
export function createCobbleNormalTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return getOrCreateSharedTexture(`cobbleNormal:${maxAnisotropy}`, () => {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#2a2a2a';
    ctx.fillRect(0, 0, size, size);
    const rows = 4;
    const cols = 4;
    const w = size / cols;
    const h = size / rows;
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (w * 0.5);
      for (let c = -1; c <= cols; c++) {
        ctx.fillStyle = '#d6d6d6';
        ctx.beginPath();
        ctx.roundRect(c * w + offset + 4, r * h + 4, w - 8, h - 8, 8);
        ctx.fill();
      }
    }
    return createNormalTextureFromCanvas(canvas, 2.2, 10, 10, maxAnisotropy);
  });
}

export interface AwningPaletteSpec {
  stripePrimaryHex: string;
  stripeSecondaryHex: string;
  trimHex: string;
  trimShadowHex: string;
}

export interface GlowingSignPaletteSpec {
  signBgTopHex: string;
  signBgBottomHex: string;
  signBorderHex: string;
  signSubtitleHex: string;
  signTextHex?: string;
}

/** Pinta el toldo rayado tejido de lona artesanal sobre un canvas existente según el estilo visual de la sucursal */
export function paintAwningCanvas(
  canvas: HTMLCanvasElement,
  palette?: AwningPaletteSpec,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const primary = palette?.stripePrimaryHex ?? '#d44835';
  const secondary = palette?.stripeSecondaryHex ?? '#fff6e3';
  const trim = palette?.trimHex ?? '#f2b63d';
  const trimShadow = palette?.trimShadowHex ?? '#9c4b14';

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const stripes = 8;
  const sw = canvas.width / stripes;
  for (let i = 0; i < stripes; i++) {
    const sx = i * sw;
    ctx.fillStyle = i % 2 === 0 ? primary : secondary;
    ctx.fillRect(sx, 0, sw, canvas.height);

    // Sombra suave de pliegue de tela de lona para volumen realista
    const foldGrad = ctx.createLinearGradient(sx, 0, sx + sw, 0);
    foldGrad.addColorStop(0, 'rgba(62, 22, 8, 0.16)');
    foldGrad.addColorStop(0.35, 'rgba(255, 245, 225, 0.10)');
    foldGrad.addColorStop(0.75, 'rgba(255, 245, 225, 0.04)');
    foldGrad.addColorStop(1, 'rgba(62, 22, 8, 0.18)');
    ctx.fillStyle = foldGrad;
    ctx.fillRect(sx, 0, sw, canvas.height);
  }

  // Trama textil sutil de lona artesanal
  ctx.fillStyle = 'rgba(84, 42, 16, 0.06)';
  for (let y = 0; y < canvas.height - 16; y += 4) {
    ctx.fillRect(0, y, canvas.width, 1);
  }

  // Ribete decorativo inferior con costura cálida
  ctx.fillStyle = trim;
  ctx.fillRect(0, canvas.height - 15, canvas.width, 15);
  ctx.fillStyle = trimShadow;
  ctx.fillRect(0, canvas.height - 18, canvas.width, 3);
  ctx.fillStyle = 'rgba(255, 248, 226, 0.55)';
  ctx.fillRect(0, canvas.height - 8, canvas.width, 2);
}

/** Toldo rayado vivo personalizable con cenefa decorativa */
export function createAwningTexture(
  maxAnisotropy: number,
  palette?: AwningPaletteSpec,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  paintAwningCanvas(canvas, palette);

  return finalizeColorTexture(canvas, 2, 1, maxAnisotropy);
}

function drawFittedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  centerY: number,
  maxWidth: number,
  baseSizePx: number,
  minSizePx: number,
  fontTemplate: (sizePx: number) => string,
): void {
  let size = baseSizePx;
  ctx.font = fontTemplate(size);
  while (size > minSizePx && ctx.measureText(text).width > maxWidth) {
    size -= 2;
    ctx.font = fontTemplate(size);
  }
  ctx.fillText(text, centerX, centerY, maxWidth);
}

/** Pinta el letrero luminoso principal de fachada sobre un canvas existente */
export function paintGlowingSignCanvas(
  canvas: HTMLCanvasElement,
  title: string,
  subtitle: string,
  palette?: GlowingSignPaletteSpec,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const bgTop = palette?.signBgTopHex ?? '#4f1e0c';
  const bgBottom = palette?.signBgBottomHex ?? '#260b04';
  const borderCol = palette?.signBorderHex ?? '#ffe066';
  const subtitleCol = palette?.signSubtitleHex ?? '#6ef2de';

  const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
  bgGrad.addColorStop(0, bgTop);
  bgGrad.addColorStop(0.55, bgTop);
  bgGrad.addColorStop(1, bgBottom);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  // Marco luminoso doble coordinado con el estilo del toldo
  ctx.strokeStyle = borderCol;
  ctx.lineWidth = 8;
  ctx.strokeRect(7, 7, w - 14, h - 14);
  ctx.strokeStyle = 'rgba(255, 246, 214, 0.58)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(17, 17, w - 34, h - 34);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Resplandor cálido y contorno nítido para máxima legibilidad
  let titleSize = 42;
  ctx.font = `bold ${titleSize}px Georgia, serif`;
  while (titleSize > 22 && ctx.measureText(title).width > w - 56) {
    titleSize -= 2;
    ctx.font = `bold ${titleSize}px Georgia, serif`;
  }
  ctx.shadowColor = borderCol;
  ctx.shadowBlur = 12;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = bgBottom;
  ctx.lineWidth = 6;
  ctx.strokeText(title, w / 2, 56, w - 56);
  ctx.fillStyle = palette?.signTextHex ?? '#fff8dc';
  ctx.fillText(title, w / 2, 56, w - 56);

  ctx.shadowBlur = 5;
  ctx.fillStyle = subtitleCol;
  drawFittedText(
    ctx,
    subtitle,
    w / 2,
    106,
    w - 64,
    21,
    14,
    (sz) => `bold ${sz}px sans-serif`,
  );

  ctx.shadowBlur = 0;
}

/** Letrero luminoso principal de fachada */
export function createGlowingSignTexture(
  title: string,
  subtitle: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 144;
  paintGlowingSignCanvas(canvas, title, subtitle);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/** Pinta el letrero de madera/pizarra interior sobre un canvas existente */
export function paintChalkboardCanvas(
  canvas: HTMLCanvasElement,
  title: string,
  lines: string[],
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#1d3632');
  grad.addColorStop(1, '#142623');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#f8be43';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, w - 14, h - 14);

  ctx.strokeStyle = 'rgba(94, 234, 212, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 20, w - 40, h - 40);

  ctx.fillStyle = '#ffeb99';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  let boardTitleSize = 38;
  ctx.font = `bold ${boardTitleSize}px Georgia, serif`;
  while (boardTitleSize > 20 && ctx.measureText(title).width > w - 64) {
    boardTitleSize -= 2;
    ctx.font = `bold ${boardTitleSize}px Georgia, serif`;
  }
  ctx.strokeStyle = '#0d1a18';
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  ctx.strokeText(title, w / 2, 62, w - 64);
  ctx.fillText(title, w / 2, 62, w - 64);

  ctx.strokeStyle = '#ff8575';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(76, 80);
  ctx.lineTo(436, 80);
  ctx.stroke();

  const lineColors = ['#fffdf7', '#ffe8b8', '#9cf7e9'];
  ctx.font = '600 24px sans-serif';
  lines.forEach((line, idx) => {
    ctx.fillStyle = lineColors[idx % lineColors.length];
    ctx.fillText(line, w / 2, 122 + idx * 38, w - 68);
  });
}

/** Letrero de madera/pizarra para el menú interior con detalles coloridos */
export function createChalkboardTexture(
  title: string,
  lines: string[],
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  paintChalkboardCanvas(canvas, title, lines);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/** Textura radial suave para sombras de contacto en el suelo */
export function createContactShadowTexture(): THREE.CanvasTexture {
  return getOrCreateSharedTexture('contactShadow', () => {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;

    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      size * 0.08,
      size / 2,
      size / 2,
      size * 0.48,
    );
    grad.addColorStop(0, 'rgba(38, 22, 12, 0.46)');
    grad.addColorStop(0.6, 'rgba(38, 22, 12, 0.18)');
    grad.addColorStop(1, 'rgba(38, 22, 12, 0)');

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  });
}

/** Textura para sprites flotantes de eventos (+$, Sin stock, +Pan) */
export function createFloatingBadgeTexture(
  text: string,
  bgHex: string,
  textHex: string,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 256, 96);
  ctx.fillStyle = bgHex;
  ctx.beginPath();
  ctx.roundRect(16, 16, 224, 64, 18);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = textHex;
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 49);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Textura de calle adoquinada con franjas de paso peatonal */
export function createStreetTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return getOrCreateSharedTexture(`street:${maxAnisotropy}`, () => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#262930';
    ctx.fillRect(0, 0, 512, 256);

    for (let i = 0; i < 650; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)';
      ctx.fillRect((i * 73) % 512, (i * 41) % 256, 4, 3);
    }

    ctx.fillStyle = '#fff4dc';
    for (let x = 18; x < 512; x += 96) {
      ctx.fillRect(x, 124, 48, 8);
    }

    ctx.fillStyle = 'rgba(255, 249, 236, 0.92)';
    for (let x = 186; x <= 316; x += 28) {
      ctx.fillRect(x, 20, 16, 216);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    tex.needsUpdate = true;
    return tex;
  });
}

/** Letrero pastel para locales vecinos */
export function createNeighborSignTexture(
  title: string,
  bgHex: string,
  textHex: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 128);

  ctx.strokeStyle = textHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 492, 108);

  ctx.fillStyle = textHex;
  ctx.font = 'bold 46px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 66);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/** Textura frontal en relieve dorado para el título grande 3D de portada */
export function create3DTitleTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#3e2515');
  grad.addColorStop(1, '#23140b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 256);

  ctx.strokeStyle = '#e4ad56';
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, 1000, 232);
  ctx.strokeStyle = 'rgba(245, 212, 146, 0.45)';
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 24, 976, 208);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#140b05';
  ctx.font = 'bold 74px Georgia, serif';
  ctx.fillText('MIGA MÍA', 514, 132);

  const textGrad = ctx.createLinearGradient(0, 50, 0, 150);
  textGrad.addColorStop(0, '#fff4d6');
  textGrad.addColorStop(0.5, '#f2c166');
  textGrad.addColorStop(1, '#c9822b');
  ctx.fillStyle = textGrad;
  ctx.fillText('MIGA MÍA', 512, 128);

  ctx.fillStyle = '#f2dec0';
  ctx.font = '600 28px sans-serif';
  ctx.fillText('PANADERÍA ARTESANAL · TYCOON 3D', 512, 194);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/** Textura radial suave para los charcos de luz de las farolas en acera y asfalto */
export function createRadialLightPoolTexture(): THREE.CanvasTexture {
  return getOrCreateSharedTexture('radialLightPool', () => {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
      grad.addColorStop(0, 'rgba(255, 236, 140, 0.95)');
      grad.addColorStop(0.32, 'rgba(255, 215, 90, 0.65)');
      grad.addColorStop(0.68, 'rgba(255, 180, 50, 0.22)');
      grad.addColorStop(1, 'rgba(255, 160, 30, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 128, 128);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  });
}

/** Textura de haz de luz proyectado hacia adelante para faros de vehículos */
export function createHeadlightBeamTexture(): THREE.CanvasTexture {
  return getOrCreateSharedTexture('headlightBeam', () => {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const grad = ctx.createRadialGradient(64, 8, 4, 64, 68, 58);
      grad.addColorStop(0, 'rgba(255, 252, 200, 0.95)');
      grad.addColorStop(0.35, 'rgba(255, 235, 140, 0.55)');
      grad.addColorStop(0.75, 'rgba(255, 205, 80, 0.16)');
      grad.addColorStop(1, 'rgba(255, 180, 50, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(64, 6);
      ctx.lineTo(124, 122);
      ctx.lineTo(4, 122);
      ctx.closePath();
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  });
}

/** Veta de madera nogal/roble tostado con bisel artesanal para marcos de ventanas y vitrinas */
export function createWindowWoodFrameTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return getOrCreateSharedTexture(`windowWoodFrame:${maxAnisotropy}`, () => {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;

  const baseGrad = ctx.createLinearGradient(0, 0, size, size);
  baseGrad.addColorStop(0, '#6a381b');
  baseGrad.addColorStop(0.5, '#542a12');
  baseGrad.addColorStop(1, '#43200c');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, size, size);

  // Vetas cálidas sutiles y grano fino de ebanistería
  for (let i = 0; i < 42; i++) {
    const y = (i / 42) * size;
    ctx.strokeStyle =
      i % 2 === 0 ? 'rgba(34, 14, 5, 0.34)' : 'rgba(196, 132, 74, 0.22)';
    ctx.lineWidth = 1 + (i % 2);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(
      size * 0.35,
      y + Math.sin(i * 0.75) * 3.5,
      size * 0.7,
      y - Math.cos(i * 0.75) * 3.5,
      size,
      y,
    );
    ctx.stroke();
  }

  // Bisel perimetral cálido sutil para lectura nítida contra paredes y suelo
  ctx.strokeStyle = 'rgba(255, 222, 168, 0.26)';
  ctx.lineWidth = 5;
  ctx.strokeRect(4, 4, size - 8, size - 8);
  ctx.strokeStyle = 'rgba(28, 11, 4, 0.42)';
  ctx.lineWidth = 3;
  ctx.strokeRect(9, 9, size - 18, size - 18);

    return finalizeColorTexture(canvas, 1, 1, maxAnisotropy);
  });
}

/** Textura sutil de reflejo diagonal y brillo de borde para cristales de ventanas y vitrinas */
export function createWindowPaneTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return getOrCreateSharedTexture(`windowPane:${maxAnisotropy}`, () => {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;

    ctx.clearRect(0, 0, size, size);

    // Degradado sutil cielo-crema para sensación de vidrio pulido
    const bg = ctx.createLinearGradient(0, 0, size, size);
    bg.addColorStop(0, 'rgba(224, 246, 255, 0.34)');
    bg.addColorStop(0.5, 'rgba(244, 251, 255, 0.10)');
    bg.addColorStop(1, 'rgba(255, 240, 210, 0.24)');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    // Dos franjas diagonales nítidas de reflejo especular
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(26, 0);
    ctx.lineTo(86, 0);
    ctx.lineTo(0, 146);
    ctx.lineTo(0, 74);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.46)';
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(118, 0);
    ctx.lineTo(148, 0);
    ctx.lineTo(0, 232);
    ctx.lineTo(0, 188);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.26)';
    ctx.fill();
    ctx.restore();

    // Catchlight fino en el borde interior del cristal
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, size - 8, size - 8);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    tex.needsUpdate = true;
    return tex;
  });
}

/** Textura cálida interior para cristales de ventanas con profundidad luminosa al atardecer o lluvia */
export function createWarmInteriorWindowTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return getOrCreateSharedTexture(`warmInteriorWindow:${maxAnisotropy}`, () => {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;

    const grad = ctx.createRadialGradient(
      size * 0.5,
      size * 0.48,
      size * 0.08,
      size * 0.5,
      size * 0.5,
      size * 0.68,
    );
    grad.addColorStop(0, '#fff7d6');
    grad.addColorStop(0.55, '#ffd77a');
    grad.addColorStop(1, '#d98324');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Silueta sutil de cortina / estante interior para dar profundidad arquitectónica
    ctx.fillStyle = 'rgba(130, 62, 18, 0.22)';
    ctx.fillRect(0, 0, size, 34);
    ctx.fillRect(0, size * 0.62, size, 12);

    // Brillo diagonal sutil de vidrio exterior
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(74, 0);
    ctx.lineTo(0, 128);
    ctx.lineTo(0, 64);
    ctx.closePath();
    ctx.fill();

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    tex.needsUpdate = true;
    return tex;
  });
}

/** Mampostería de block rústico de concreto y piedra porosa con juntas de mortero */
export function createRusticBlockTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return getOrCreateSharedTexture(`rusticBlock:${maxAnisotropy}`, () => {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;

    // Mortero cálido de cemento rústico
    ctx.fillStyle = '#6e655b';
    ctx.fillRect(0, 0, size, size);

    const rows = 6;
    const cols = 3;
    const bw = size / cols;
    const bh = size / rows;
    const blockTones = ['#a89f93', '#9d9386', '#b3aa9d', '#948a7e', '#aca295'];

    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (bw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const bx = c * bw + offset + 5;
        const by = r * bh + 5;
        const w = bw - 10;
        const h = bh - 10;
        const baseCol = blockTones[(r * 5 + Math.abs(c * 3)) % blockTones.length];

        const grad = ctx.createLinearGradient(bx, by, bx, by + h);
        grad.addColorStop(0, baseCol);
        grad.addColorStop(1, '#857b6f');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(bx, by, w, h, 4);
        ctx.fill();

        // Bisel superior iluminado y sombra inferior de cada block
        ctx.fillStyle = 'rgba(245, 238, 226, 0.22)';
        ctx.fillRect(bx + 3, by + 2, w - 6, 4);
        ctx.fillStyle = 'rgba(42, 36, 30, 0.28)';
        ctx.fillRect(bx + 3, by + h - 5, w - 6, 4);

        // Porosidad mineral de block rústico
        for (let p = 0; p < 28; p++) {
          const px = bx + 6 + deterministicHash(r * 31 + c * 17 + p, 1.9) * (w - 12);
          const py = by + 6 + deterministicHash(r * 23 + c * 13 + p, 4.3) * (h - 12);
          ctx.fillStyle = p % 3 === 0 ? 'rgba(235, 228, 215, 0.18)' : 'rgba(52, 45, 38, 0.24)';
          ctx.fillRect(px, py, 3, 3);
        }
      }
    }

    return finalizeColorTexture(canvas, 2, 2, maxAnisotropy);
  });
}

/** Mapa de normales Sobel para pared de block rústico */
export function createRusticBlockNormalTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return getOrCreateSharedTexture(`rusticBlockNormal:${maxAnisotropy}`, () => {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#282828';
    ctx.fillRect(0, 0, size, size);

    const rows = 6;
    const cols = 3;
    const bw = size / cols;
    const bh = size / rows;
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (bw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const bx = c * bw + offset + 5;
        const by = r * bh + 5;
        const w = bw - 10;
        const h = bh - 10;
        ctx.fillStyle = '#d8d8d8';
        ctx.beginPath();
        ctx.roundRect(bx, by, w, h, 4);
        ctx.fill();
      }
    }
    return createNormalTextureFromCanvas(canvas, 2.6, 2, 2, maxAnisotropy);
  });
}

/** Azulejo / Cerámica de panadería esmaltada con cenefa terracota-turquesa artesanal */
export function createBakeryCeramicWallTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return getOrCreateSharedTexture(`bakeryCeramicWall:${maxAnisotropy}`, () => {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;

    // Boquilla cálida color arena tostada
    ctx.fillStyle = '#b89f82';
    ctx.fillRect(0, 0, size, size);

    const rows = 8;
    const cols = 4;
    const tw = size / cols;
    const th = size / rows;
    const creamTiles = ['#f4ead8', '#efe2cc', '#f7efe0', '#eadbc2'];

    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (tw * 0.5);
      const isAccentRow = r === 2 || r === 5;
      for (let c = -1; c <= cols; c++) {
        const tx = c * tw + offset + 3;
        const ty = r * th + 3;
        const w = tw - 6;
        const h = th - 6;

        let baseHex = creamTiles[(r * 3 + Math.abs(c)) % creamTiles.length];
        if (isAccentRow) {
          baseHex = (c + r) % 2 === 0 ? '#cf6a42' : '#2d8a7e';
        }

        const grad = ctx.createLinearGradient(tx, ty, tx + w, ty + h);
        grad.addColorStop(0, baseHex);
        grad.addColorStop(1, isAccentRow ? '#8c3f23' : '#dccab0');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(tx, ty, w, h, 5);
        ctx.fill();

        // Bisel esmaltado de cerámica artesanal
        ctx.strokeStyle = isAccentRow
          ? 'rgba(255, 236, 210, 0.34)'
          : 'rgba(255, 252, 244, 0.55)';
        ctx.lineWidth = 2;
        ctx.strokeRect(tx + 3, ty + 3, w - 6, h - 6);
      }
    }

    return finalizeColorTexture(canvas, 2, 2, maxAnisotropy);
  });
}

/** Mapa de normales para azulejo / cerámica de panadería */
export function createBakeryCeramicWallNormalTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return getOrCreateSharedTexture(`bakeryCeramicWallNormal:${maxAnisotropy}`, () => {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#303030';
    ctx.fillRect(0, 0, size, size);

    const rows = 8;
    const cols = 4;
    const tw = size / cols;
    const th = size / rows;
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (tw * 0.5);
      for (let c = -1; c <= cols; c++) {
        ctx.fillStyle = '#e2e2e2';
        ctx.beginPath();
        ctx.roundRect(c * tw + offset + 4, r * th + 4, tw - 8, th - 8, 5);
        ctx.fill();
      }
    }
    return createNormalTextureFromCanvas(canvas, 2.1, 2, 2, maxAnisotropy);
  });
}

let didPrewarmTextures = false;

/** Precalienta en caché las texturas procedurales estáticas durante el arranque */
export function prewarmSharedWorldTextures(maxAnisotropy = 4): void {
  if (didPrewarmTextures || typeof document === 'undefined') return;
  didPrewarmTextures = true;
  createContactShadowTexture();
  createRadialLightPoolTexture();
  createHeadlightBeamTexture();
  createOakWoodTexture(maxAnisotropy);
  createWoodNormalTexture(maxAnisotropy);
  createBrickTexture(maxAnisotropy);
  createBrickNormalTexture(maxAnisotropy);
  createClayRoofTileTexture(maxAnisotropy);
  createClayRoofTileNormalTexture(maxAnisotropy);
  createStuccoPlasterTexture(maxAnisotropy);
  createStuccoNormalTexture(maxAnisotropy);
  createRusticBlockTexture(maxAnisotropy);
  createRusticBlockNormalTexture(maxAnisotropy);
  createBakeryCeramicWallTexture(maxAnisotropy);
  createBakeryCeramicWallNormalTexture(maxAnisotropy);
  createSidewalkFlagstoneTexture(maxAnisotropy);
  createSidewalkNormalTexture(maxAnisotropy);
  createCobbleTexture(maxAnisotropy);
  createCobbleNormalTexture(maxAnisotropy);
  createStreetTexture(maxAnisotropy);
  createWindowWoodFrameTexture(maxAnisotropy);
  createWindowPaneTexture(maxAnisotropy);
  createWarmInteriorWindowTexture(maxAnisotropy);
}

