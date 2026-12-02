/**
 * @file proceduralTextures.ts
 * @description Generador de texturas procedurales vía HTML5 Canvas 2D.
 * Cero archivos externos / cero errores 404. Todas las texturas de color
 * usan SRGBColorSpace y anisotropía máxima del dispositivo.
 */

import * as THREE from 'three';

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

/** Suelo artesanal de azulejos cálidos crema y terracota miel con incrustaciones geométricas */
export function createBakeryTileTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const half = size / 2;
  const palette = [
    ['#fff7e6', '#fae9c8'],
    ['#f09352', '#e07b3a'],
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

      // Brillo interior sutil de cerámica esmaltada
      ctx.fillStyle = isWarm
        ? 'rgba(255, 240, 210, 0.14)'
        : 'rgba(255, 255, 255, 0.25)';
      ctx.fillRect(x * half + 10, y * half + 10, half - 20, half - 20);

      // Marco fino interior del azulejo
      ctx.strokeStyle = isWarm
        ? 'rgba(130, 56, 20, 0.18)'
        : 'rgba(212, 168, 112, 0.22)';
      ctx.lineWidth = 3;
      ctx.strokeRect(x * half + 12, y * half + 12, half - 24, half - 24);
    }
  }

  // Juntas de mortero cálido
  ctx.strokeStyle = 'rgba(116, 72, 42, 0.34)';
  ctx.lineWidth = 7;
  ctx.strokeRect(0, 0, size, size);
  ctx.beginPath();
  ctx.moveTo(half, 0);
  ctx.lineTo(half, size);
  ctx.moveTo(0, half);
  ctx.lineTo(size, half);
  ctx.stroke();

  // Rombos decorativos en intersecciones (acento turquesa y dorado)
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
    ctx.fillStyle = idx === 0 ? '#18a89a' : '#f4b942';
    ctx.fillRect(-13, -13, 26, 26);
    ctx.strokeStyle = '#fff9eb';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(-13, -13, 26, 26);
    ctx.restore();
  });

  return finalizeColorTexture(canvas, 5, 4, maxAnisotropy);
}

/** Madera de roble miel artesanal con vetas cálidas y tablones */
export function createOakWoodTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const baseGrad = ctx.createLinearGradient(0, 0, 0, size);
  baseGrad.addColorStop(0, '#c98242');
  baseGrad.addColorStop(0.5, '#ba7336');
  baseGrad.addColorStop(1, '#c47d3d');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, size, size);

  // Vetas orgánicas
  for (let i = 0; i < 48; i++) {
    const y = (i / 48) * size;
    ctx.strokeStyle =
      i % 3 === 0 ? 'rgba(92, 44, 14, 0.24)' : 'rgba(255, 206, 142, 0.26)';
    ctx.lineWidth = 1 + (i % 3);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(
      size * 0.33,
      y + Math.sin(i * 0.9) * 4.5,
      size * 0.66,
      y - Math.cos(i * 0.9) * 4.5,
      size,
      y,
    );
    ctx.stroke();
  }

  // Divisiones de tablones con bisel luminoso
  for (let p = 1; p < 4; p++) {
    const py = (p * size) / 4;
    ctx.strokeStyle = 'rgba(72, 34, 10, 0.36)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, py);
    ctx.lineTo(size, py);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 224, 174, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, py + 2.5);
    ctx.lineTo(size, py + 2.5);
    ctx.stroke();
  }

  return finalizeColorTexture(canvas, 2, 2, maxAnisotropy);
}

/** Textura de ladrillo artesanal cálido para el zócalo de fachada y hornos */
export function createBrickTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const width = 512;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Mortero cálido claro
  ctx.fillStyle = '#ead9c3';
  ctx.fillRect(0, 0, width, height);

  const rows = 6;
  const cols = 6;
  const bw = width / cols;
  const bh = height / rows;
  const shades = ['#d66b46', '#c95c3a', '#de7850', '#bf5334', '#d16842'];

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
      ctx.roundRect(bx, by, rw, rh, 4);
      ctx.fill();

      // Sutil luz superior en cada ladrillo
      ctx.fillStyle = 'rgba(255, 232, 200, 0.16)';
      ctx.fillRect(bx + 3, by + 2, rw - 6, 5);
    }
  }

  return finalizeColorTexture(canvas, 3, 1.5, maxAnisotropy);
}

/** Adoquín cálido de acera exterior */
export function createCobbleTexture(maxAnisotropy: number): THREE.CanvasTexture {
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
}

/** Toldo rayado vivo coral-fresa, crema y cenefa dorada */
export function createAwningTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  const stripes = 8;
  const sw = canvas.width / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#ef4d42' : '#fffaf0';
    ctx.fillRect(i * sw, 0, sw, canvas.height);
  }
  // Ribete dorado inferior
  ctx.fillStyle = '#f8bd34';
  ctx.fillRect(0, canvas.height - 14, canvas.width, 14);
  ctx.fillStyle = '#d97706';
  ctx.fillRect(0, canvas.height - 17, canvas.width, 3);

  return finalizeColorTexture(canvas, 2, 1, maxAnisotropy);
}

/** Letrero luminoso principal de fachada ("MI PEQUEÑA PANADERÍA") */
export function createGlowingSignTexture(
  title: string,
  subtitle: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 144;
  const ctx = canvas.getContext('2d')!;

  const bgGrad = ctx.createLinearGradient(0, 0, 0, 144);
  bgGrad.addColorStop(0, '#6a2c14');
  bgGrad.addColorStop(0.5, '#4c1d0c');
  bgGrad.addColorStop(1, '#391408');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 512, 144);

  // Marco luminoso doble en dorado miel
  ctx.strokeStyle = '#ffd55a';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 128);
  ctx.strokeStyle = 'rgba(255, 232, 160, 0.55)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(18, 18, 476, 108);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Resplandor cálido detrás del texto
  ctx.shadowColor = '#ffb72b';
  ctx.shadowBlur = 14;
  ctx.fillStyle = '#fff5d1';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText(title, 256, 58);

  ctx.shadowBlur = 6;
  ctx.fillStyle = '#5eead4';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(subtitle, 256, 104);

  ctx.shadowBlur = 0;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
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
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#1d3632');
  grad.addColorStop(1, '#142623');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = '#f8be43';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, 498, 242);

  ctx.strokeStyle = 'rgba(94, 234, 212, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 20, 472, 216);

  ctx.fillStyle = '#ffe585';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 256, 60);

  ctx.strokeStyle = '#ff7b6b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(82, 78);
  ctx.lineTo(430, 78);
  ctx.stroke();

  const lineColors = ['#fffaf0', '#ffe3a8', '#8bf2e2'];
  ctx.font = '600 24px sans-serif';
  lines.forEach((line, idx) => {
    ctx.fillStyle = lineColors[idx % lineColors.length];
    ctx.fillText(line, 256, 120 + idx * 38);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/** Textura radial suave para sombras de contacto en el suelo */
export function createContactShadowTexture(): THREE.CanvasTexture {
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
}

/** Textura para sprites flotantes de eventos (+€, Sin stock, +Pan) */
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
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#65626a';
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
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('MI PEQUEÑA PANADERÍA', 514, 132);

  const textGrad = ctx.createLinearGradient(0, 50, 0, 150);
  textGrad.addColorStop(0, '#fff4d6');
  textGrad.addColorStop(0.5, '#f2c166');
  textGrad.addColorStop(1, '#c9822b');
  ctx.fillStyle = textGrad;
  ctx.fillText('MI PEQUEÑA PANADERÍA', 512, 128);

  ctx.fillStyle = '#f2dec0';
  ctx.font = '600 28px sans-serif';
  ctx.fillText('PANADERÍA ARTESANAL · TYCOON 3D', 512, 194);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}
