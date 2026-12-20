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

function capsuleSdf(px, py, x1, y1, x2, y2, radius) {
  const vx = x2 - x1;
  const vy = y2 - y1;
  const wx = px - x1;
  const wy = py - y1;
  const len2 = vx * vx + vy * vy;
  const t = len2 === 0 ? 0 : clamp01((wx * vx + wy * vy) / len2);
  return Math.hypot(px - (x1 + t * vx), py - (y1 + t * vy)) - radius;
}

function fourPointStarSdf(px, py, r) {
  const ax = Math.abs(px) / r;
  const ay = Math.abs(py) / r;
  return (Math.pow(ax, 0.56) + Math.pow(ay, 0.56) - 1.0) * r * 0.45;
}

/**
 * Full-bleed deep aurora backdrop (#141736 -> #2B2468 -> #4A3AFF glow)
 * engineered for a crisp, modern companion-OS home screen icon.
 */
function renderAuroraBackdrop(nx, ny, buf, idx) {
  const diag = clamp01((nx * 0.6 + ny * 0.85) / 145);
  let r = mix(22, 14, diag);
  let g = mix(25, 16, diag);
  let b = mix(62, 38, diag);

  // Indigo-violet primary aura behind mascot
  const dAura = Math.hypot(nx - 50, ny - 48) / 56;
  const aura = Math.pow(clamp01(1 - dAura), 1.8) * 0.72;
  r = mix(r, 99, aura);
  g = mix(g, 92, aura);
  b = mix(b, 255, aura);

  // Cyan luminous top-right breeze
  const dCyan = Math.hypot(nx - 82, ny - 18) / 52;
  const cyan = Math.pow(clamp01(1 - dCyan), 2.1) * 0.36;
  r = mix(r, 76, cyan);
  g = mix(g, 201, cyan);
  b = mix(b, 240, cyan);

  // Soft warm magenta-peach bottom-left glow
  const dWarm = Math.hypot(nx - 22, ny - 84) / 54;
  const warm = Math.pow(clamp01(1 - dWarm), 2.2) * 0.28;
  r = mix(r, 168, warm);
  g = mix(g, 85, warm);
  b = mix(b, 247, warm);

  buf[idx] = Math.round(r);
  buf[idx + 1] = Math.round(g);
  buf[idx + 2] = Math.round(b);
  buf[idx + 3] = 255;
}

/**
 * Friendly Muse-style companion spirit silhouette:
 * Soft rounded squircle-orb head with floating halo ears/glow, dark visor face,
 * expressive luminous pill eyes, subtle smile curve, and floating golden spark.
 */
function mascotBodySdf(sx, sy) {
  // Main friendly rounded pebble body
  const head = roundedBoxSdf(sx - 50, sy - 53.5, 29, 25.5, 21.5);
  // Subtle rounded top nubs giving a charming companion silhouette
  const leftNub = Math.hypot(sx - 35, sy - 33.5) - 7.8;
  const rightNub = Math.hypot(sx - 65, sy - 33.5) - 7.8;
  // Smooth min union
  const k = 5.5;
  const h1 = clamp01(0.5 + (0.5 * (leftNub - head)) / k);
  const body1 = mix(leftNub, head, h1) - k * h1 * (1 - h1);
  const h2 = clamp01(0.5 + (0.5 * (rightNub - body1)) / k);
  return mix(rightNub, body1, h2) - k * h2 * (1 - h2);
}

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
        renderAuroraBackdrop(nx, ny, buf, idx);
        if (mode === 'bgOnly') continue;
      } else if (mode === 'roundedCard') {
        const dBox = roundedBoxSdf(nx - 50, ny - 50, 47, 47, 23);
        const boxA = 1 - smoothstep(-aa * 0.4, aa * 0.4, dBox);
        if (boxA > 0) {
          const tmp = Buffer.alloc(4);
          renderAuroraBackdrop(nx, ny, tmp, 0);
          blendPixel(buf, idx, tmp[0], tmp[1], tmp[2], boxA);
        }
      }

      const sx = 50 + (nx - 50) / markScale;
      const sy = 50 + (ny - 50) / markScale;

      const dBody = mascotBodySdf(sx, sy);

      // Soft ambient glow behind mascot
      if (!monochrome) {
        const dGlow = Math.hypot(sx - 50, sy - 53) / 42;
        const glowA = Math.pow(clamp01(1 - dGlow), 2.1) * 0.34;
        blendPixel(buf, idx, 130, 120, 255, glowA);

        // Soft drop shadow beneath body
        const dShadow = mascotBodySdf(sx, sy - 3.6);
        const shadowA = (1 - smoothstep(-2, 10, dShadow)) * 0.32;
        blendPixel(buf, idx, 8, 9, 28, shadowA);
      }

      // 1) Companion spirit body
      const bodyA = 1 - smoothstep(-aa * 0.45, aa * 0.45, dBody);
      if (bodyA > 0) {
        if (monochrome) {
          blendPixel(buf, idx, 255, 255, 255, bodyA);
        } else {
          // Luminous pearl-violet gradient shell (crisp glass highlight top-left -> soft lavender-indigo bottom-right)
          const t = clamp01((sy - 26) / 56);
          const u = clamp01((sx - 24) / 52);
          let r = mix(248, 178, t * 0.72 + u * 0.28);
          let g = mix(250, 174, t * 0.75 + u * 0.25);
          let b = mix(255, 252, t * 0.35 + u * 0.15);

          // Glossy rim specular on top-left curve
          const dRim = Math.abs(dBody + 1.2);
          const rim = 1 - smoothstep(0, 2.2, dRim);
          const topLeft = clamp01(1 - (sx + sy - 42) / 76);
          r = mix(r, 255, rim * topLeft * 0.85);
          g = mix(g, 255, rim * topLeft * 0.85);
          b = mix(b, 255, rim * topLeft * 0.85);

          // Soft cyan lower bounce light
          const dBounce = Math.hypot(sx - 68, sy - 72) / 28;
          const bounce = Math.pow(clamp01(1 - dBounce), 2.0) * 0.28;
          r = mix(r, 110, bounce);
          g = mix(g, 224, bounce);
          b = mix(b, 255, bounce);

          blendPixel(buf, idx, r, g, b, bodyA);
        }
      }

      // 2) Inner glossy dark visor plate where the eyes live
      const dVisor = roundedBoxSdf(sx - 50, sy - 54.5, 20.5, 13.5, 11);
      const visorA = 1 - smoothstep(-aa * 0.4, aa * 0.4, dVisor);
      if (visorA > 0) {
        if (monochrome) {
          // Punch visor cutout feel in monochrome using slight alpha drop
          buf[idx + 3] = Math.round(buf[idx + 3] * (1 - visorA * 0.82));
        } else {
          const vt = clamp01((sy - 41) / 28);
          let vr = mix(30, 14, vt);
          let vg = mix(34, 16, vt);
          let vb = mix(72, 42, vt);
          // Subtle glass sheen across upper visor edge
          const sheen = Math.pow(clamp01(1 - (sy - 40) / 14), 2.2) * 0.18;
          vr = mix(vr, 255, sheen);
          vg = mix(vg, 255, sheen);
          vb = mix(vb, 255, sheen);
          blendPixel(buf, idx, vr, vg, vb, visorA);
        }
      }

      // 3) Friendly luminous pill eyes
      const dEyeL = capsuleSdf(sx, sy, 41.5, 51.5, 41.5, 56.5, 3.2);
      const dEyeR = capsuleSdf(sx, sy, 58.5, 51.5, 58.5, 56.5, 3.2);
      const eyeA = Math.max(
        1 - smoothstep(-aa * 0.4, aa * 0.4, dEyeL),
        1 - smoothstep(-aa * 0.4, aa * 0.4, dEyeR)
      );
      if (eyeA > 0) {
        if (monochrome) {
          blendPixel(buf, idx, 255, 255, 255, eyeA);
        } else {
          const et = clamp01((sy - 49) / 11);
          blendPixel(buf, idx, mix(190, 96, et), mix(248, 224, et), 255, eyeA);
        }
      }

      // Tiny glossy eye sparkle dots
      if (!monochrome) {
        const dSparkL = Math.hypot(sx - 40.4, sy - 51.4) - 1.25;
        const dSparkR = Math.hypot(sx - 57.4, sy - 51.4) - 1.25;
        const spA = Math.max(
          1 - smoothstep(-aa * 0.3, aa * 0.3, dSparkL),
          1 - smoothstep(-aa * 0.3, aa * 0.3, dSparkR)
        );
        if (spA > 0) blendPixel(buf, idx, 255, 255, 255, spA * 0.95);
      }

      // 4) Soft friendly cheek blush dots (subtle charm)
      if (!monochrome) {
        const dBlushL = Math.hypot(sx - 34.5, sy - 59.2) / 4.2;
        const dBlushR = Math.hypot(sx - 65.5, sy - 59.2) / 4.2;
        const bA =
          Math.max(Math.pow(clamp01(1 - dBlushL), 2.0), Math.pow(clamp01(1 - dBlushR), 2.0)) * 0.42;
        if (bA > 0 && visorA > 0.1) {
          blendPixel(buf, idx, 255, 138, 178, bA);
        }
      }

      // 5) Floating golden 4-point companion spark above head
      const dStar = fourPointStarSdf(sx - 50, sy - 19.5, 8.2);
      const starA = 1 - smoothstep(-aa * 0.4, aa * 0.4, dStar);
      if (starA > 0) {
        if (monochrome) {
          blendPixel(buf, idx, 255, 255, 255, starA);
        } else {
          const st = clamp01((sy - 12) / 16);
          blendPixel(buf, idx, 255, mix(228, 174, st), mix(132, 66, st), starA);
        }
      }
    }
  }

  return encodePng(size, size, buf);
}

fs.mkdirSync(OUT_DIR, { recursive: true });

// Full-bleed 1024x1024 for iOS / Expo (zero white corners!)
fs.writeFileSync(
  path.join(OUT_DIR, 'icon.png'),
  renderCrebharAsset(1024, { mode: 'fullBleed', markScale: 1.0 })
);

fs.writeFileSync(
  path.join(OUT_DIR, 'splash-icon.png'),
  renderCrebharAsset(512, { mode: 'foregroundOnly', markScale: 0.88 })
);

// Android adaptive icon layers
fs.writeFileSync(
  path.join(OUT_DIR, 'android-icon-foreground.png'),
  renderCrebharAsset(1024, { mode: 'foregroundOnly', markScale: 0.68 })
);

fs.writeFileSync(
  path.join(OUT_DIR, 'android-icon-background.png'),
  renderCrebharAsset(1024, { mode: 'bgOnly' })
);

fs.writeFileSync(
  path.join(OUT_DIR, 'android-icon-monochrome.png'),
  renderCrebharAsset(1024, { mode: 'foregroundOnly', monochrome: true, markScale: 0.68 })
);

fs.writeFileSync(
  path.join(OUT_DIR, 'favicon.png'),
  renderCrebharAsset(64, { mode: 'roundedCard', markScale: 1.0 })
);

fs.writeFileSync(
  path.join(OUT_DIR, 'notification-icon.png'),
  renderCrebharAsset(96, { mode: 'foregroundOnly', monochrome: true, markScale: 1.0 })
);

console.log('Generated Muse-style Crebhar companion mascot assets in', OUT_DIR);
