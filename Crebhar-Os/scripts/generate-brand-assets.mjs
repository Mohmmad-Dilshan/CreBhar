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
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * stride;
    raw[rowStart] = 0; // filter type 0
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

function distToSegment(px, py, ax, ay, bx, by) {
  const vx = bx - ax;
  const vy = by - ay;
  const wx = px - ax;
  const wy = py - ay;
  const lenSq = vx * vx + vy * vy;
  const t = lenSq === 0 ? 0 : clamp01((wx * vx + wy * vy) / lenSq);
  const cx = ax + t * vx;
  const cy = ay + t * vy;
  return Math.hypot(px - cx, py - cy);
}

function roundedBoxSdf(px, py, halfW, halfH, radius) {
  const qx = Math.abs(px) - halfW + radius;
  const qy = Math.abs(py) - halfH + radius;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - radius;
}

function renderBrandIcon(size, options) {
  const {
    drawSquircle = true,
    squircleTop = [123, 108, 255], // #7B6CFF
    squircleBottom = [70, 54, 232], // #4636E8
    cColor = [255, 255, 255],
    checkColor = [255, 159, 28], // #FF9F1C
    markScale = 1.0,
    fullBleedBg = false,
  } = options;

  const buf = Buffer.alloc(size * size * 4);
  const aa = Math.max(0.25, (1.6 * 100) / size);

  // Normalized coordinate space: 0..100 matching SVG viewBox="0 0 100 100"
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const idx = (y * size + x) * 4;
      const nx = ((x + 0.5) / size) * 100;
      const ny = ((y + 0.5) / size) * 100;

      if (fullBleedBg) {
        const g = clamp01((nx + ny) / 200);
        buf[idx] = Math.round(squircleTop[0] + (squircleBottom[0] - squircleTop[0]) * g);
        buf[idx + 1] = Math.round(squircleTop[1] + (squircleBottom[1] - squircleTop[1]) * g);
        buf[idx + 2] = Math.round(squircleTop[2] + (squircleBottom[2] - squircleTop[2]) * g);
        buf[idx + 3] = 255;
        continue;
      }

      if (drawSquircle) {
        const dBox = roundedBoxSdf(nx - 50, ny - 50, 44, 44, 23);
        const boxAlpha = 1 - smoothstep(-aa * 0.4, aa * 0.4, dBox);
        if (boxAlpha > 0) {
          const g = clamp01((nx + ny) / 200);
          const r = squircleTop[0] + (squircleBottom[0] - squircleTop[0]) * g;
          const gr = squircleTop[1] + (squircleBottom[1] - squircleTop[1]) * g;
          const b = squircleTop[2] + (squircleBottom[2] - squircleTop[2]) * g;
          blendPixel(buf, idx, r, gr, b, boxAlpha);
        }
      }

      // Scale coordinates around center (50, 50) for foreground adaptive icon safe zone
      const sx = 50 + (nx - 50) / markScale;
      const sy = 50 + (ny - 50) / markScale;

      // "C" arc centered at (50, 50), radius 25, opening on the right [-38deg, +38deg]
      const dx = sx - 50;
      const dy = sy - 50;
      const distCenter = Math.hypot(dx, dy);
      const angle = Math.atan2(dy, dx); // -PI .. PI, 0 is right
      const openHalf = (38 * Math.PI) / 180;
      const arcRadius = 24.5;
      const halfStrokeC = 4.9;

      let dArc;
      if (Math.abs(angle) >= openHalf) {
        dArc = Math.abs(distCenter - arcRadius) - halfStrokeC;
      } else {
        const topEndX = 50 + arcRadius * Math.cos(-openHalf);
        const topEndY = 50 + arcRadius * Math.sin(-openHalf);
        const botEndX = 50 + arcRadius * Math.cos(openHalf);
        const botEndY = 50 + arcRadius * Math.sin(openHalf);
        dArc =
          Math.min(Math.hypot(sx - topEndX, sy - topEndY), Math.hypot(sx - botEndX, sy - botEndY)) -
          halfStrokeC;
      }
      const cAlpha = 1 - smoothstep(-aa * 0.45, aa * 0.45, dArc);
      if (cAlpha > 0) {
        blendPixel(buf, idx, cColor[0], cColor[1], cColor[2], cAlpha);
      }

      // Saffron check mark inside: (41, 51) -> (48, 58) -> (61, 44)
      const dCheck1 = distToSegment(sx, sy, 41, 51, 48.2, 58.2);
      const dCheck2 = distToSegment(sx, sy, 48.2, 58.2, 61.5, 44);
      const dCheck = Math.min(dCheck1, dCheck2) - 4.0;
      const checkAlpha = 1 - smoothstep(-aa * 0.45, aa * 0.45, dCheck);
      if (checkAlpha > 0) {
        blendPixel(buf, idx, checkColor[0], checkColor[1], checkColor[2], checkAlpha);
      }
    }
  }

  return encodePng(size, size, buf);
}

fs.mkdirSync(OUT_DIR, { recursive: true });

fs.writeFileSync(path.join(OUT_DIR, 'icon.png'), renderBrandIcon(1024, { drawSquircle: true }));

fs.writeFileSync(
  path.join(OUT_DIR, 'splash-icon.png'),
  renderBrandIcon(512, {
    drawSquircle: true,
    squircleTop: [255, 255, 255],
    squircleBottom: [228, 224, 255], // #E4E0FF from Crebhar.html
    cColor: [70, 54, 232], // #4636E8
    checkColor: [255, 159, 28],
  })
);

fs.writeFileSync(
  path.join(OUT_DIR, 'android-icon-foreground.png'),
  renderBrandIcon(1024, {
    drawSquircle: false,
    markScale: 0.66,
  })
);

fs.writeFileSync(
  path.join(OUT_DIR, 'android-icon-background.png'),
  renderBrandIcon(1024, {
    fullBleedBg: true,
  })
);

fs.writeFileSync(
  path.join(OUT_DIR, 'android-icon-monochrome.png'),
  renderBrandIcon(1024, {
    drawSquircle: false,
    cColor: [255, 255, 255],
    checkColor: [255, 255, 255],
    markScale: 0.66,
  })
);

fs.writeFileSync(path.join(OUT_DIR, 'favicon.png'), renderBrandIcon(64, { drawSquircle: true }));

fs.writeFileSync(
  path.join(OUT_DIR, 'notification-icon.png'),
  renderBrandIcon(96, {
    drawSquircle: false,
    cColor: [255, 255, 255],
    checkColor: [255, 255, 255],
    markScale: 1.0,
  })
);

console.log('Generated Crebhar PNG assets in', OUT_DIR);
