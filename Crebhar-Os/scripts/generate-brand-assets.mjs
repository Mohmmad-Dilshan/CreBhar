import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, '../assets/images');

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c ^= buf[i];
    for (let k = 0; k < 8; k += 1) {
      c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  const combined = Buffer.concat([typeBuf, data]);
  crcBuf.writeUInt32BE(crc32(combined), 0);
  return Buffer.concat([len, combined, crcBuf]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * stride;
    raw[rowStart] = 0;
    rgba.copy(raw, rowStart + 1, y * width * 4, (y + 1) * width * 4);
  }
  const compressed = zlib.deflateSync(raw, { level: 6 });

  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function mix(a, b, t) {
  return a + (b - a) * t;
}

function blendPixel(buf, idx, r, g, b, a) {
  const sa = clamp01(a);
  if (sa <= 0) return;
  const da = buf[idx + 3] / 255;
  const outA = sa + da * (1 - sa);
  if (outA <= 0) return;
  buf[idx] = Math.round((r * sa + buf[idx] * da * (1 - sa)) / outA);
  buf[idx + 1] = Math.round((g * sa + buf[idx + 1] * da * (1 - sa)) / outA);
  buf[idx + 2] = Math.round((b * sa + buf[idx + 2] * da * (1 - sa)) / outA);
  buf[idx + 3] = Math.round(outA * 255);
}

function roundedBoxSdf(px, py, halfW, halfH, radius) {
  const qx = Math.abs(px) - halfW + radius;
  const qy = Math.abs(py) - halfH + radius;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - radius;
}

/**
 * Signed distance to a crisp 4-point rounded star (astroid-like diamond spark).
 */
function fourPointStarSdf(px, py, r) {
  const ax = Math.abs(px) / r;
  const ay = Math.abs(py) / r;
  // Blend diamond & concave star curves
  const d = Math.pow(ax, 0.58) + Math.pow(ay, 0.58) - 1.0;
  return d * r * 0.48;
}

function renderBackgroundPixel(nx, ny, buf, idx) {
  // Deep Obsidian-Indigo Apple Pro mesh gradient
  const diag = clamp01((nx * 0.72 + ny * 0.92) / 160);
  let r = mix(17, 10, diag);
  let g = mix(21, 11, diag);
  let b = mix(46, 24, diag);

  // Soft indigo bloom (top-left)
  const dIndigo = Math.hypot(nx - 26, ny - 24) / 72;
  const indigoGlow = Math.pow(clamp01(1 - dIndigo), 1.8) * 0.78;
  r = mix(r, 99, indigoGlow);
  g = mix(g, 102, indigoGlow);
  b = mix(b, 241, indigoGlow);

  // Subtle violet rim bloom (bottom-right)
  const dViolet = Math.hypot(nx - 84, ny - 84) / 68;
  const violetGlow = Math.pow(clamp01(1 - dViolet), 2.1) * 0.42;
  r = mix(r, 129, violetGlow);
  g = mix(g, 140, violetGlow);
  b = mix(b, 248, violetGlow);

  // Very subtle warm top-right highlight
  const dCyan = Math.hypot(nx - 76, ny - 26) / 56;
  const cyanGlow = Math.pow(clamp01(1 - dCyan), 2.2) * 0.24;
  r = mix(r, 56, cyanGlow);
  g = mix(g, 189, cyanGlow);
  b = mix(b, 248, cyanGlow);

  buf[idx] = Math.round(r);
  buf[idx + 1] = Math.round(g);
  buf[idx + 2] = Math.round(b);
  buf[idx + 3] = 255;
}

/**
 * Renders the modern Crebhar Life OS emblem:
 * Precision open orbital "C" arc + luminous inner 4-point compass spark.
 */
function renderCrebharAsset(size, options = {}) {
  const {
    mode = 'fullBleed', // 'fullBleed' | 'roundedCard' | 'foregroundOnly' | 'bgOnly'
    markScale = 1.0,
    monochrome = false,
    darkInk = false,
  } = options;

  const buf = Buffer.alloc(size * size * 4);
  const aa = Math.max(0.22, (1.4 * 100) / size);

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const idx = (y * size + x) * 4;
      const nx = ((x + 0.5) / size) * 100;
      const ny = ((y + 0.5) / size) * 100;

      if (mode === 'fullBleed' || mode === 'bgOnly') {
        renderBackgroundPixel(nx, ny, buf, idx);
        if (mode === 'bgOnly') continue;
      } else if (mode === 'roundedCard') {
        const dBox = roundedBoxSdf(nx - 50, ny - 50, 46, 46, 22);
        const boxAlpha = 1 - smoothstep(-aa * 0.4, aa * 0.4, dBox);
        if (boxAlpha > 0) {
          const tmp = Buffer.alloc(4);
          renderBackgroundPixel(nx, ny, tmp, 0);
          blendPixel(buf, idx, tmp[0], tmp[1], tmp[2], boxAlpha);
        }
      }

      const sx = 50 + (nx - 50) / markScale;
      const sy = 50 + (ny - 50) / markScale;
      const dx = sx - 50;
      const dy = sy - 50;

      // Soft inner halo behind mark on full/card icons
      if (!monochrome && (mode === 'fullBleed' || mode === 'roundedCard')) {
        const dHalo = Math.hypot(dx, dy) / 34;
        const haloA = Math.pow(clamp01(1 - dHalo), 2.5) * 0.22;
        blendPixel(buf, idx, 165, 180, 252, haloA);
      }

      // 1) Precision geometric orbital "C" ring (opening symmetrically on right [-42deg, +42deg])
      const distCenter = Math.hypot(dx, dy);
      const angle = Math.atan2(dy, dx);
      const openHalf = (42 * Math.PI) / 180;
      const arcRadius = 25.5;
      const halfStroke = 4.6;

      let dArc;
      if (Math.abs(angle) >= openHalf) {
        dArc = Math.abs(distCenter - arcRadius) - halfStroke;
      } else {
        const tx = 50 + arcRadius * Math.cos(-openHalf);
        const ty = 50 + arcRadius * Math.sin(-openHalf);
        const bx = 50 + arcRadius * Math.cos(openHalf);
        const by = 50 + arcRadius * Math.sin(openHalf);
        dArc = Math.min(Math.hypot(sx - tx, sy - ty), Math.hypot(sx - bx, sy - by)) - halfStroke;
      }

      const ringAlpha = 1 - smoothstep(-aa * 0.45, aa * 0.45, dArc);
      if (ringAlpha > 0) {
        if (darkInk) {
          blendPixel(buf, idx, 24, 24, 38, ringAlpha);
        } else if (monochrome) {
          blendPixel(buf, idx, 255, 255, 255, ringAlpha);
        } else {
          // Subtle icy top-to-soft-silver sheen
          const sheen = clamp01((sy - 20) / 60);
          blendPixel(buf, idx, mix(255, 224, sheen), mix(255, 231, sheen), 255, ringAlpha);
        }
      }

      // 2) Inner crisp 4-point Life OS star centered at (50.5, 50)
      const dStar = fourPointStarSdf(sx - 50.5, sy - 50, 12.2);
      const starAlpha = 1 - smoothstep(-aa * 0.4, aa * 0.4, dStar);
      if (starAlpha > 0) {
        if (monochrome) {
          blendPixel(buf, idx, 255, 255, 255, starAlpha);
        } else {
          // Crisp cyan-to-white spark
          const st = clamp01((sy - 38) / 24);
          blendPixel(buf, idx, mix(224, 96, st), mix(247, 195, st), 255, starAlpha);
        }
      }

      // 3) Luminous accent node hovering cleanly at the open mouth of the arc (75, 50)
      const dDot = Math.hypot(sx - 75.5, sy - 50) - 4.7;
      const dotAlpha = 1 - smoothstep(-aa * 0.4, aa * 0.4, dDot);
      if (dotAlpha > 0) {
        if (monochrome) {
          blendPixel(buf, idx, 255, 255, 255, dotAlpha);
        } else {
          blendPixel(buf, idx, 255, 179, 71, dotAlpha);
        }
      }
    }
  }

  return encodePng(size, size, buf);
}

fs.mkdirSync(OUT_DIR, { recursive: true });

// Full-bleed 1024x1024 for iOS App Store / Expo (no baked white corners!)
fs.writeFileSync(
  path.join(OUT_DIR, 'icon.png'),
  renderCrebharAsset(1024, { mode: 'fullBleed', markScale: 0.94 })
);

fs.writeFileSync(
  path.join(OUT_DIR, 'splash-icon.png'),
  renderCrebharAsset(512, { mode: 'roundedCard', markScale: 0.9 })
);

fs.writeFileSync(
  path.join(OUT_DIR, 'android-icon-foreground.png'),
  renderCrebharAsset(1024, { mode: 'foregroundOnly', markScale: 0.66 })
);

fs.writeFileSync(
  path.join(OUT_DIR, 'android-icon-background.png'),
  renderCrebharAsset(1024, { mode: 'bgOnly' })
);

fs.writeFileSync(
  path.join(OUT_DIR, 'android-icon-monochrome.png'),
  renderCrebharAsset(1024, { mode: 'foregroundOnly', monochrome: true, markScale: 0.66 })
);

fs.writeFileSync(
  path.join(OUT_DIR, 'favicon.png'),
  renderCrebharAsset(64, { mode: 'roundedCard', markScale: 0.94 })
);

fs.writeFileSync(
  path.join(OUT_DIR, 'notification-icon.png'),
  renderCrebharAsset(96, { mode: 'foregroundOnly', monochrome: true, markScale: 1.0 })
);

console.log('Generated new Crebhar Life OS brand assets in', OUT_DIR);
