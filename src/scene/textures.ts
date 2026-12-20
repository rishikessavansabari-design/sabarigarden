import * as THREE from 'three';
import type { PlotStatus } from '../types/plot';

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function createGrassTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  ctx.fillStyle = '#b2c1a4';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  const rand = seededRandom(42);
  // Subtle organic lawn mottling
  for (let i = 0; i < 600; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 8 + rand() * 34;
    const light = rand() > 0.5;
    ctx.fillStyle = light ? 'rgba(196, 209, 180, 0.24)' : 'rgba(142, 160, 128, 0.22)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine blade micro-texture
  for (let i = 0; i < 5500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const shade = Math.floor(110 + rand() * 45);
    ctx.fillStyle = `rgba(${shade + 22}, ${shade + 32}, ${shade + 8}, 0.24)`;
    ctx.fillRect(x, y, 2, 3);
    const bv = Math.floor(95 + rand() * 70);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(x, y, 2, 2);
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(16, 16);
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(16, 16);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

export function createAsphaltTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  ctx.fillStyle = '#474c54';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  const rand = seededRandom(1337);
  for (let i = 0; i < 4200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const delta = Math.floor((rand() - 0.5) * 24);
    ctx.fillStyle = `rgb(${71 + delta}, ${76 + delta}, ${84 + delta})`;
    ctx.fillRect(x, y, 2, 2);
    const bv = Math.floor(110 + rand() * 50);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(x, y, 2, 2);
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(10, 10);
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(10, 10);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

export function createStoneTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#e7e2d8';
  ctx.fillRect(0, 0, size, size);

  const rand = seededRandom(77);
  // Subtle paving ashlar joints
  ctx.strokeStyle = 'rgba(120, 114, 102, 0.22)';
  ctx.lineWidth = 2;
  for (let y = 0; y < size; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
    const offset = (y / 64) % 2 === 0 ? 0 : 64;
    for (let x = offset; x < size; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 64);
      ctx.stroke();
    }
  }
  for (let i = 0; i < 1600; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const v = Math.floor(215 + rand() * 28);
    ctx.fillStyle = `rgba(${v}, ${v - 4}, ${v - 11}, 0.28)`;
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createWaterTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#5a818f');
  grad.addColorStop(0.5, '#4b7483');
  grad.addColorStop(1, '#3d6372');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const rand = seededRandom(909);
  for (let i = 0; i < 120; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 18 + rand() * 44;
    ctx.strokeStyle = 'rgba(210, 232, 240, 0.14)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + w * 0.5, y + (rand() - 0.5) * 6, x + w, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createCompassTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, size, size);
  const cx = size / 2;
  const cy = size / 2;

  // Stone medallion disc
  ctx.fillStyle = '#ede9e1';
  ctx.beginPath();
  ctx.arc(cx, cy, 224, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#6c685e';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, 206, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 174, 0, Math.PI * 2);
  ctx.stroke();

  // North arrow (-Z is top of plane when rotated -PI/2 on X)
  ctx.fillStyle = '#1b4332';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 160);
  ctx.lineTo(cx + 30, cy + 12);
  ctx.lineTo(cx, cy - 18);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#4e5952';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 160);
  ctx.lineTo(cx - 30, cy + 12);
  ctx.lineTo(cx, cy - 18);
  ctx.closePath();
  ctx.fill();

  // South tail
  ctx.fillStyle = '#b4aea2';
  ctx.beginPath();
  ctx.moveTo(cx, cy + 135);
  ctx.lineTo(cx + 22, cy + 12);
  ctx.lineTo(cx, cy - 18);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#9a9488';
  ctx.beginPath();
  ctx.moveTo(cx, cy + 135);
  ctx.lineTo(cx - 22, cy + 12);
  ctx.lineTo(cx, cy - 18);
  ctx.closePath();
  ctx.fill();

  // Cardinal letters
  ctx.fillStyle = '#1b4332';
  ctx.font = '700 44px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('N', cx, cy - 188);
  ctx.fillStyle = '#6c685e';
  ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('S', cx, cy + 188);
  ctx.fillText('E', cx + 188, cy + 2);
  ctx.fillText('W', cx - 188, cy + 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createPlotLabelTexture(
  plotId: string,
  sizeLabel: string,
  status: PlotStatus,
  maxAnisotropy: number,
  isSelected: boolean,
): THREE.CanvasTexture {
  const width = 512;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, width, height);

  // Subtle architectural plaque backing
  const pad = 28;
  const statusAccent =
    status === 'available' ? '#1b4332' : status === 'reserved' ? '#9c631c' : '#5e646e';
  ctx.fillStyle = isSelected ? '#181a1f' : 'rgba(255, 255, 255, 0.9)';
  ctx.strokeStyle = isSelected ? '#181a1f' : statusAccent;
  ctx.lineWidth = isSelected ? 8 : 5;

  const rx = pad;
  const ry = pad;
  const rw = width - pad * 2;
  const rh = height - pad * 2;
  const radius = 16;

  ctx.beginPath();
  ctx.moveTo(rx + radius, ry);
  ctx.lineTo(rx + rw - radius, ry);
  ctx.quadraticCurveTo(rx + rw, ry, rx + rw, ry + radius);
  ctx.lineTo(rx + rw, ry + rh - radius);
  ctx.quadraticCurveTo(rx + rw, ry + rh, rx + rw - radius, ry + rh);
  ctx.lineTo(rx + radius, ry + rh);
  ctx.quadraticCurveTo(rx, ry + rh, rx, ry + rh - radius);
  ctx.lineTo(rx, ry + radius);
  ctx.quadraticCurveTo(rx, ry, rx + radius, ry);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Plot ID
  ctx.fillStyle = isSelected ? '#ffffff' : '#181a1f';
  ctx.font = '700 84px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(plotId, width / 2, height * 0.43);

  // Dimension sub-line
  ctx.fillStyle = isSelected ? 'rgba(255,255,255,0.82)' : statusAccent;
  ctx.font = '600 36px "IBM Plex Mono", monospace';
  ctx.fillText(sizeLabel, width / 2, height * 0.72);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createDimensionSpriteTexture(
  text: string,
  emphasized = false,
): THREE.CanvasTexture {
  const width = 256;
  const height = 80;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = emphasized ? '#181a1f' : 'rgba(252, 251, 248, 0.96)';
  ctx.strokeStyle = emphasized ? '#181a1f' : '#2d3a33';
  ctx.lineWidth = 4;

  const r = 12;
  const p = 8;
  ctx.beginPath();
  ctx.moveTo(p + r, p);
  ctx.lineTo(width - p - r, p);
  ctx.quadraticCurveTo(width - p, p, width - p, p + r);
  ctx.lineTo(width - p, height - p - r);
  ctx.quadraticCurveTo(width - p, height - p, width - p - r, height - p);
  ctx.lineTo(p + r, height - p);
  ctx.quadraticCurveTo(p, height - p, p, height - p - r);
  ctx.lineTo(p, p + r);
  ctx.quadraticCurveTo(p, p, p + r, p);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = emphasized ? '#ffffff' : '#181a1f';
  ctx.font = '600 32px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, width / 2, height / 2 + 1);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(22, 26, 20, 0.35)');
  grad.addColorStop(0.6, 'rgba(22, 26, 20, 0.14)');
  grad.addColorStop(1, 'rgba(22, 26, 20, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createRoadLabelSpriteTexture(
  roadName: string,
  sizeLabel: string,
): THREE.CanvasTexture {
  const width = 512;
  const height = 104;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = 'rgba(24, 26, 31, 0.9)';
  ctx.strokeStyle = 'rgba(235, 229, 217, 0.9)';
  ctx.lineWidth = 4;

  const r = 14;
  const p = 6;
  ctx.beginPath();
  ctx.moveTo(p + r, p);
  ctx.lineTo(width - p - r, p);
  ctx.quadraticCurveTo(width - p, p, width - p, p + r);
  ctx.lineTo(width - p, height - p - r);
  ctx.quadraticCurveTo(width - p, height - p, width - p - r, height - p);
  ctx.lineTo(p + r, height - p);
  ctx.quadraticCurveTo(p, height - p, p, height - p - r);
  ctx.lineTo(p, p + r);
  ctx.quadraticCurveTo(p, p, p + r, p);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#faf9f6';
  ctx.font = '700 28px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(roadName, width / 2, height * 0.37);

  ctx.fillStyle = '#d3e2d8';
  ctx.font = '600 24px "IBM Plex Mono", monospace';
  ctx.fillText(sizeLabel, width / 2, height * 0.72);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  return tex;
}
