// 316: writes a PNG from pixels, for the tools that turn code art (render/brush.js) into a sheet to paint on.
import { writeFileSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';

const rgba = (c) => (c[0] === '#' ? [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)).concat(255) : c.match(/[\d.]+/g).map(Number).map((v, i) => (i === 3 ? Math.round(v * 255) : v)));
const chunk = (type, data) => { const t = Buffer.concat([Buffer.from(type), data]), out = Buffer.alloc(t.length + 8); out.writeUInt32BE(data.length, 0); t.copy(out, 4); out.writeUInt32BE(crc32(t), t.length + 4); return out; };
// parts: [[brush, x, y], ...], each laid with its top left at (x, y).
export function writeSheet(file, W, H, parts) {
  const raw = Buffer.alloc((W * 4 + 1) * H);
  for (const [b, fx, fy] of parts) for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) if (b.at(i, j)) raw.set(rgba(b.at(i, j)), (fy + j) * (W * 4 + 1) + 1 + (fx + i) * 4);
  const head = Buffer.alloc(13); head.writeUInt32BE(W, 0); head.writeUInt32BE(H, 4); head[8] = 8; head[9] = 6;
  writeFileSync(file, Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]));
}
