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

function distToSegment(px, py, x1, y1, x2, y2) {
  const vx = x2 - x1;
  const vy = y2 - y1;
  const wx = px - x1;
  const wy = py - y1;
  const len2 = vx * vx + vy * vy;
  const t = len2 === 0 ? 0 : clamp01((wx * vx + wy * vy) / len2);
  return Math.hypot(px - (x1 + t * vx), py - (y1 + t * vy));
}

function arcCSdf(sx, sy) {
  // Bold friendly rounded "C" matching the classic Crebhar mark (opening right [-46deg, +46deg])
  const cx = 48;
  const cy = 50;
  const r = 24.5;
  const halfStroke = 6.7;
  const openHalf = (47 * Math.PI) / 180;
  const dx = sx - cx;
  const dy = sy - cy;
  const dist = Math.hypot(dx, dy);
  const angle = Math.atan2(dy, dx);

  if (Math.abs(angle) >= openHalf) {
    return Math.abs(dist - r) - halfStroke;
  }
  const tx = cx + r * Math.cos(-openHalf);
  const ty = cy + r * Math.sin(-openHalf);
  const bx = cx + r * Math.cos(openHalf);
  const by = cy + r * Math.sin(openHalf);
  return Math.min(Math.hypot(sx - tx, sy - ty), Math.hypot(sx - bx, sy - by)) - halfStroke;
}

function checkmarkSdf(sx, sy) {
  // Warm bold rounded checkmark nestled cleanly inside the "C" with breathing room
  const halfStroke = 4.6;
  const d1 = distToSegment(sx, sy, 41.8, 50.4, 48.6, 57.2);
  const d2 = distToSegment(sx, sy, 48.6, 57.2, 60.8, 44.4);
  return Math.min(d1, d2) - halfStroke;
}

/**
 * Full-bleed vibrant purple-violet aurora mesh (#7B6CFF -> #5B4BFF -> #3E2FD4)
 * with soft luminous refraction blobs for authentic glassmorphism depth.
 */
function renderGlassBackgroundPixel(nx, ny, buf, idx) {
  const diag = clamp01((nx * 0.65 + ny * 0.78) / 140);
  let r = mix(123, 56, diag);
  let g = mix(106, 40, diag);
  let b = mix(255, 212, diag);

  // Top-left luminous lavender glass light source
  const dTopLeft = Math.hypot(nx - 18, ny - 16) / 68;
  const topLeftGlow = Math.pow(clamp01(1 - dTopLeft), 1.9) * 0.58;
  r = mix(r, 178, topLeftGlow);
  g = mix(g, 168, topLeftGlow);
  b = mix(b, 255, topLeftGlow);

  // Warm magenta-violet refracted orb behind bottom-right edge
  const dMagenta = Math.hypot(nx - 88, ny - 86) / 64;
  const magentaGlow = Math.pow(clamp01(1 - dMagenta), 2.1) * 0.42;
  r = mix(r, 148, magentaGlow);
  g = mix(g, 82, magentaGlow);
  b = mix(b, 255, magentaGlow);

  // Subtle warm amber bokeh behind the checkmark region for glass tint feel
  const dAmber = Math.hypot(nx - 58, ny - 54) / 38;
  const amberTint = Math.pow(clamp01(1 - dAmber), 2.3) * 0.22;
  r = mix(r, 255, amberTint);
  g = mix(g, 168, amberTint);
  b = mix(b, 92, amberTint);

  // Crisp subtle icy cyan rim highlight top-right
  const dCyan = Math.hypot(nx - 86, ny - 18) / 52;
  const cyanGlow = Math.pow(clamp01(1 - dCyan), 2.4) * 0.28;
  r = mix(r, 140, cyanGlow);
  g = mix(g, 210, cyanGlow);
  b = mix(b, 255, cyanGlow);

  buf[idx] = Math.round(r);
  buf[idx + 1] = Math.round(g);
  buf[idx + 2] = Math.round(b);
  buf[idx + 3] = 255;
}

function renderGlassOverlayLayer(nx, ny, buf, idx, halfW, halfH, cornerR, aa) {
  // Soft drop shadow beneath the frosted glass inner card
  const dShadow = roundedBoxSdf(nx - 50, ny - 52.8, halfW, halfH, cornerR);
  const shadowA = (1 - smoothstep(-2, 11, dShadow)) * 0.24;
  if (shadowA > 0) {
    blendPixel(buf, idx, 24, 14, 96, shadowA);
  }

  // Translucent frosted glass plate
  const dGlass = roundedBoxSdf(nx - 50, ny - 50, halfW, halfH, cornerR);
  const glassFillA = 1 - smoothstep(-aa * 0.45, aa * 0.45, dGlass);
  if (glassFillA > 0) {
    // Diagonal bright frost gradient across plate
    const frostT = clamp01((nx * 0.7 + ny * 0.9 - 18) / 110);
    const fillAlpha = mix(0.28, 0.08, frostT) * glassFillA;
    blendPixel(buf, idx, 255, 255, 255, fillAlpha);

    // Subtle specular diagonal sheen band in upper-left quadrant
    const sheenCoord = (nx - 14) * 0.65 + (ny - 12) * 1.0;
    const sheenBand = (1 - smoothstep(10, 52, sheenCoord)) * (1 - smoothstep(0, 12, -sheenCoord));
    if (sheenBand > 0) {
      blendPixel(buf, idx, 255, 255, 255, sheenBand * 0.16 * glassFillA);
    }

    // Fine top-left bright rim-light reflection (classic glassification border)
    const borderDist = Math.abs(dGlass + 0.65);
    const borderMask = 1 - smoothstep(0, 1.35, borderDist);
    if (borderMask > 0) {
      const rimDir = clamp01(1 - (nx + ny - 30) / 118);
      const rimAlpha = mix(0.2, 0.74, rimDir) * borderMask * glassFillA;
      blendPixel(buf, idx, 245, 242, 255, rimAlpha);
    }
  }
}

/**
 * Renders the Crebhar glassification brand assets:
 * Purple-violet aurora backdrop + frosted translucent glass plate + crisp white C + saffron check.
 */
function renderCrebharAsset(size, options = {}) {
  const {
    mode = 'fullBleed', // 'fullBleed' | 'roundedCard' | 'foregroundOnly' | 'bgOnly'
    markScale = 1.0,
    monochrome = false,
  } = options;

  const buf = Buffer.alloc(size * size * 4);
  const aa = Math.max(0.22, (1.45 * 100) / size);

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const idx = (y * size + x) * 4;
      const nx = ((x + 0.5) / size) * 100;
      const ny = ((y + 0.5) / size) * 100;

      if (mode === 'fullBleed' || mode === 'bgOnly') {
        renderGlassBackgroundPixel(nx, ny, buf, idx);
        if (mode === 'fullBleed') {
          // Baked frosted glass squircle plate inside full-bleed square (zero white corners!)
          renderGlassOverlayLayer(nx, ny, buf, idx, 41.5, 41.5, 20.5, aa);
        }
        if (mode === 'bgOnly') continue;
      } else if (mode === 'roundedCard') {
        const dBox = roundedBoxSdf(nx - 50, ny - 50, 46, 46, 22);
        const boxAlpha = 1 - smoothstep(-aa * 0.4, aa * 0.4, dBox);
        if (boxAlpha > 0) {
          const tmp = Buffer.alloc(4);
          renderGlassBackgroundPixel(nx, ny, tmp, 0);
          blendPixel(buf, idx, tmp[0], tmp[1], tmp[2], boxAlpha);
          renderGlassOverlayLayer(nx, ny, buf, idx, 41, 41, 19.5, aa);
        }
      }

      const sx = 50 + (nx - 50) / markScale;
      const sy = 50 + (ny - 50) / markScale;

      if (mode === 'foregroundOnly' && !monochrome) {
        // Subtle frosted glass badge behind mark on Android adaptive foreground
        renderGlassOverlayLayer(sx, sy, buf, idx, 39.5, 39.5, 19.5, aa);
      }

      const dArc = arcCSdf(sx, sy);
      const dCheck = checkmarkSdf(sx, sy);

      if (!monochrome) {
        // Soft floating 3D shadow below the white "C"
        const dArcShadow = arcCSdf(sx, sy - 2.3);
        const arcShadowA = (1 - smoothstep(-1.5, 5.2, dArcShadow)) * 0.24;
        if (arcShadowA > 0) {
          blendPixel(buf, idx, 31, 18, 118, arcShadowA);
        }

        // Soft warm shadow below the saffron checkmark
        const dCheckShadow = checkmarkSdf(sx, sy - 2.2);
        const checkShadowA = (1 - smoothstep(-1.2, 4.4, dCheckShadow)) * 0.26;
        if (checkShadowA > 0) {
          blendPixel(buf, idx, 45, 22, 108, checkShadowA);
        }
      }

      // 1) Crisp glossy white "C" arc
      const arcAlpha = 1 - smoothstep(-aa * 0.45, aa * 0.45, dArc);
      if (arcAlpha > 0) {
        if (monochrome) {
          blendPixel(buf, idx, 255, 255, 255, arcAlpha);
        } else {
          // Subtle glass sheen across white arc (pure white top -> soft lavender-ice bottom)
          const t = clamp01((sy - 20) / 60);
          const r = mix(255, 238, t);
          const g = mix(255, 237, t);
          const b = 255;
          blendPixel(buf, idx, r, g, b, arcAlpha);

          // Tiny crisp upper-edge highlight inside the C stroke
          const innerSpec = 1 - smoothstep(-1.0, 2.2, Math.abs(dArc + 1.4));
          const topBias = clamp01(1 - (sy - 22) / 48);
          if (innerSpec * topBias > 0) {
            blendPixel(buf, idx, 255, 255, 255, innerSpec * topBias * 0.35 * arcAlpha);
          }
        }
      }

      // 2) Vibrant warm saffron-amber checkmark (#FFB84D -> #FF8A00)
      const checkAlpha = 1 - smoothstep(-aa * 0.45, aa * 0.45, dCheck);
      if (checkAlpha > 0) {
        if (monochrome) {
          // Punch subtle contrast only when monochrome icon (white check with slight separation)
          blendPixel(buf, idx, 255, 255, 255, checkAlpha);
        } else {
          const ct = clamp01((sy - 38) / 26);
          const r = 255;
          const g = mix(190, 138, ct);
          const b = mix(68, 4, ct);
          blendPixel(buf, idx, r, g, b, checkAlpha);

          // Soft glossy top edge along checkmark
          const cSpec = 1 - smoothstep(-0.8, 1.8, Math.abs(dCheck + 1.1));
          const cTopBias = clamp01(1 - (sy - 39) / 20);
          if (cSpec * cTopBias > 0) {
            blendPixel(buf, idx, 255, 240, 200, cSpec * cTopBias * 0.42 * checkAlpha);
          }
        }
      }
    }
  }

  return encodePng(size, size, buf);
}

fs.mkdirSync(OUT_DIR, { recursive: true });

// Full-bleed 1024x1024 (zero white corners on iOS/Android)
fs.writeFileSync(
  path.join(OUT_DIR, 'icon.png'),
  renderCrebharAsset(1024, { mode: 'fullBleed', markScale: 0.96 })
);

fs.writeFileSync(
  path.join(OUT_DIR, 'splash-icon.png'),
  renderCrebharAsset(512, { mode: 'roundedCard', markScale: 0.92 })
);

// Android adaptive foreground (safe zone = 66% center)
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
  renderCrebharAsset(64, { mode: 'roundedCard', markScale: 0.96 })
);

fs.writeFileSync(
  path.join(OUT_DIR, 'notification-icon.png'),
  renderCrebharAsset(96, { mode: 'foregroundOnly', monochrome: true, markScale: 1.0 })
);

console.log('Generated glassification Crebhar brand assets in', OUT_DIR);
