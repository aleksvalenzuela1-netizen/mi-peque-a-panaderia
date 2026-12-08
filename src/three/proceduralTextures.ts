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

/** Madera de roble miel satinada con vetas suaves y tablones limpios estilo tycoon isométrico */
export function createOakWoodTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return getOrCreateSharedTexture(`oakWood:${maxAnisotropy}`, () => {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;

  const baseGrad = ctx.createLinearGradient(0, 0, 0, size);
  baseGrad.addColorStop(0, '#d9934c');
  baseGrad.addColorStop(0.5, '#cc823d');
  baseGrad.addColorStop(1, '#d48b45');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, size, size);

  // Vetas suaves y limpias sin ruido oscuro excesivo
  for (let i = 0; i < 36; i++) {
    const y = (i / 36) * size;
    ctx.strokeStyle =
      i % 3 === 0 ? 'rgba(112, 54, 18, 0.16)' : 'rgba(255, 224, 174, 0.24)';
    ctx.lineWidth = 1.2 + (i % 2);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(
      size * 0.33,
      y + Math.sin(i * 0.85) * 3.5,
      size * 0.66,
      y - Math.cos(i * 0.85) * 3.5,
      size,
      y,
    );
    ctx.stroke();
  }

  // Divisiones de tablones nítidas con bisel luminoso
  for (let p = 1; p < 4; p++) {
    const py = (p * size) / 4;
    ctx.strokeStyle = 'rgba(92, 44, 16, 0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, py);
    ctx.lineTo(size, py);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 234, 192, 0.3)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, py + 2);
    ctx.lineTo(size, py + 2);
    ctx.stroke();
  }

    return finalizeColorTexture(canvas, 2, 2, maxAnisotropy);
  });
}

/** Textura de ladrillo terracota-coral vibrante y limpio para hornos y zócalo artesanal */
export function createBrickTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return getOrCreateSharedTexture(`brick:${maxAnisotropy}`, () => {
    const width = 512;
    const height = 256;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d')!;

    // Mortero crema limpio de alto contraste
    ctx.fillStyle = '#f5eadb';
    ctx.fillRect(0, 0, width, height);

    const rows = 6;
    const cols = 6;
    const bw = width / cols;
    const bh = height / rows;
    const shades = ['#e05d44', '#d64f39', '#e86f51', '#cc4935', '#de6147'];

    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (bw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const shade = shades[(r * 5 + Math.abs(c) * 3) % shades.length];
        const bx = c * bw + offset + 3;
        const by = r * bh + 3;
        const rw = bw - 6;
        const rh = bh - 6;

        ctx.fillStyle = shade;
        ctx.beginPath();
        ctx.roundRect(bx, by, rw, rh, 5);
        ctx.fill();

        // Bisel luminoso superior estilo isométrico limpio
        ctx.fillStyle = 'rgba(255, 240, 218, 0.24)';
        ctx.fillRect(bx + 3, by + 2, rw - 6, 6);
      }
    }

    return finalizeColorTexture(canvas, 3, 1.5, maxAnisotropy);
  });
}

/** Adoquín cálido de acera exterior */
export function createCobbleTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return getOrCreateSharedTexture(`cobble:${maxAnisotropy}`, () => {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#d4be9f';
    ctx.fillRect(0, 0, size, size);

    const rows = 4;
    const cols = 4;
    const w = size / cols;
    const h = size / rows;
    const stones = ['#f0dfc6', '#e3cea9', '#d6c0a2', '#f5e8d2'];

    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (w * 0.5);
      for (let c = -1; c <= cols; c++) {
        ctx.fillStyle = stones[(r * 3 + Math.abs(c)) % stones.length];
        ctx.beginPath();
        ctx.roundRect(c * w + offset + 3, r * h + 3, w - 6, h - 6, 8);
        ctx.fill();
      }
    }

    return finalizeColorTexture(canvas, 8, 8, maxAnisotropy);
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
}

/** Pinta el toldo rayado sobre un canvas existente según el estilo visual de la sucursal */
export function paintAwningCanvas(
  canvas: HTMLCanvasElement,
  palette?: AwningPaletteSpec,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const primary = palette?.stripePrimaryHex ?? '#ef4d42';
  const secondary = palette?.stripeSecondaryHex ?? '#fffaf0';
  const trim = palette?.trimHex ?? '#f8bd34';
  const trimShadow = palette?.trimShadowHex ?? '#d97706';

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const stripes = 8;
  const sw = canvas.width / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? primary : secondary;
    ctx.fillRect(i * sw, 0, sw, canvas.height);
  }
  // Ribete decorativo inferior
  ctx.fillStyle = trim;
  ctx.fillRect(0, canvas.height - 14, canvas.width, 14);
  ctx.fillStyle = trimShadow;
  ctx.fillRect(0, canvas.height - 17, canvas.width, 3);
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
  ctx.fillStyle = '#fff8dc';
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

let didPrewarmTextures = false;

/** Precalienta en caché las texturas procedurales estáticas durante el arranque */
export function prewarmSharedWorldTextures(maxAnisotropy = 4): void {
  if (didPrewarmTextures || typeof document === 'undefined') return;
  didPrewarmTextures = true;
  createContactShadowTexture();
  createRadialLightPoolTexture();
  createHeadlightBeamTexture();
  createOakWoodTexture(maxAnisotropy);
  createBrickTexture(maxAnisotropy);
  createCobbleTexture(maxAnisotropy);
  createStreetTexture(maxAnisotropy);
  createWindowWoodFrameTexture(maxAnisotropy);
  createWindowPaneTexture(maxAnisotropy);
  createWarmInteriorWindowTexture(maxAnisotropy);
}

