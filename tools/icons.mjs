// Original Life Dial artwork: warm ivory instrument face, matte charcoal bezel, precision dial ticks, and vermilion vernier needle.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function u32(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n >>> 0);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([u32(data.length), input, u32(crc32(input))]);
}

function mix(a, b, t) {
  const k = Math.max(0, Math.min(1, t));
  return [
    Math.round(a[0] + (b[0] - a[0]) * k),
    Math.round(a[1] + (b[1] - a[1]) * k),
    Math.round(a[2] + (b[2] - a[2]) * k)
  ];
}

function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const lenSq = dx * dx + dy * dy || 1e-9;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

const IVORY = [243, 240, 232];
const PAPER = [255, 253, 249];
const BEZEL = [28, 27, 25];
const INK = [23, 22, 20];
const MUTED = [140, 132, 118];
const ACCENT = [185, 56, 30];

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const raw = Buffer.alloc((n * 3 + 1) * n);
  const aa = 1.5 / n;
  for (let y = 0; y < n; y++) {
    raw[y * (n * 3 + 1)] = 0;
    for (let x = 0; x < n; x++) {
      const u = (x + 0.5) / n - 0.5;
      const v = (y + 0.5) / n - 0.5;
      const r = Math.hypot(u, v);
      const ang = Math.atan2(v, u); // -PI..PI

      let col = IVORY;

      // Subtle warm vignette background
      col = mix(col, [230, 224, 210], Math.min(1, Math.hypot(u, v) * 1.15));

      // Outer charcoal bezel ring
      if (r < 0.41) {
        const edge = Math.max(0, Math.min(1, (0.41 - r) / aa));
        col = mix(col, BEZEL, edge);
      }

      // Inner precision ivory dial face
      if (r < 0.365) {
        const edge = Math.max(0, Math.min(1, (0.365 - r) / aa));
        col = mix(col, PAPER, edge);
      }

      // Fine hairline reference circle
      const hair = Math.abs(r - 0.255);
      if (hair < 0.0045) {
        col = mix(col, [212, 206, 192], Math.max(0, 1 - hair / 0.0045));
      }

      // 36 radial precision ticks (major every 3, minor otherwise)
      if (r > 0.265 && r < 0.348) {
        const step = (Math.PI * 2) / 36;
        const idx = Math.round(ang / step);
        const tickAng = idx * step;
        const isMajor = Math.abs(idx % 3) === 0;
        const rIn = isMajor ? 0.274 : 0.302;
        const rOut = 0.342;
        const d = distToSegment(
          u, v,
          Math.cos(tickAng) * rIn, Math.sin(tickAng) * rIn,
          Math.cos(tickAng) * rOut, Math.sin(tickAng) * rOut
        );
        const halfW = isMajor ? 0.0085 : 0.0045;
        if (d < halfW + aa) {
          const alpha = Math.max(0, Math.min(1, (halfW + aa - d) / (aa * 1.2)));
          col = mix(col, isMajor ? INK : MUTED, alpha);
        }
      }

      // Vermilion needle pointing slightly right of top (-62 deg)
      const needleAng = (-62 * Math.PI) / 180;
      const nx = Math.cos(needleAng), ny = Math.sin(needleAng);
      const dNeedle = distToSegment(u, v, -nx * 0.06, -ny * 0.06, nx * 0.305, ny * 0.305);
      if (dNeedle < 0.015 + aa) {
        const alpha = Math.max(0, Math.min(1, (0.015 + aa - dNeedle) / (aa * 1.3)));
        col = mix(col, ACCENT, alpha);
      }

      // Precision top triangle marker (fixed vernier reference at 12 o'clock)
      if (v > -0.362 && v < -0.312 && Math.abs(u) < (-0.312 - v) * 0.55) {
        col = ACCENT;
      }

      // Center brass/charcoal hub rivet
      if (r < 0.056) {
        const edge = Math.max(0, Math.min(1, (0.056 - r) / aa));
        col = mix(col, BEZEL, edge);
      }
      if (r < 0.024) {
        const edge = Math.max(0, Math.min(1, (0.024 - r) / aa));
        col = mix(col, ACCENT, edge);
      }

      const idx = y * (n * 3 + 1) + 1 + x * 3;
      raw[idx] = col[0];
      raw[idx + 1] = col[1];
      raw[idx + 2] = col[2];
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([u32(n), u32(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
console.log('Generated Life Dial icons (180, 192, 512)');
