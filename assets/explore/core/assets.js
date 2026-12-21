/**
 * 程序化纹理与几何缓存：同一种贴图只生成一次，避免重复上传显存。
 * 全部用 canvas 现场画，不依赖外部图片。
 */
import * as THREE from '../vendor/three.module.min.js';

const texCache = new Map();
const geoCache = new Map();

function makeCanvas(size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return c;
}

/** 圆形柔光点：粒子、光斑、假投影都用它 */
export function radialTexture(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)', size = 128) {
  const key = `radial:${inner}:${outer}:${size}`;
  if (texCache.has(key)) return texCache.get(key);
  const c = makeCanvas(size);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, inner);
  g.addColorStop(0.35, inner.replace(/[\d.]+\)$/, '0.55)'));
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  texCache.set(key, tex);
  return tex;
}

/** 书本封面的文字贴图（书名 + 系列色），供近处特写与阅读卡使用 */
export function labelTexture({ title, sub = '', accent = '#d9a441', w = 512, h = 256 }) {
  const key = `label:${title}:${sub}:${accent}:${w}x${h}`;
  if (texCache.has(key)) return texCache.get(key);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  // 半透明底 + 细边
  ctx.fillStyle = 'rgba(6, 12, 18, 0.72)';
  roundRect(ctx, 6, 6, w - 12, h - 12, 22);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.65;
  ctx.lineWidth = 2;
  roundRect(ctx, 6, 6, w - 12, h - 12, 22);
  ctx.stroke();
  ctx.globalAlpha = 1;

  ctx.fillStyle = '#f4efe4';
  ctx.font = '600 40px "Songti SC", "Noto Serif CJK SC", serif';
  ctx.textAlign = 'center';
  wrapText(ctx, title, w / 2, h / 2 - 6, w - 60, 46, 2);

  if (sub) {
    ctx.fillStyle = accent;
    ctx.font = '500 22px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.globalAlpha = 0.9;
    wrapText(ctx, sub, w / 2, h / 2 + 44, w - 70, 26, 1);
    ctx.globalAlpha = 1;
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  texCache.set(key, tex);
  return tex;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, cx, cy, maxWidth, lineHeight, maxLines) {
  const chars = Array.from(text);
  const lines = [];
  let line = '';
  for (const ch of chars) {
    if (ctx.measureText(line + ch).width > maxWidth && line) {
      lines.push(line);
      line = ch;
      if (lines.length === maxLines) break;
    } else {
      line += ch;
    }
  }
  if (lines.length < maxLines && line) lines.push(line);
  const startY = cy - ((lines.length - 1) * lineHeight) / 2;
  lines.forEach((ln, i) => ctx.fillText(ln, cx, startY + i * lineHeight));
}

/** 几何缓存：同一套参数只建一次 */
export function cachedGeometry(key, build) {
  if (geoCache.has(key)) return geoCache.get(key);
  const g = build();
  geoCache.set(key, g);
  return g;
}

export function disposeAll() {
  texCache.forEach((t) => t.dispose());
  geoCache.forEach((g) => g.dispose());
  texCache.clear();
  geoCache.clear();
}
