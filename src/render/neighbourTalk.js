// 134g: an overheard line (systems/neighbourTalk.js): a small speech bubble over the speaker, wrapped to two lines.
import { r } from './pixel.js';

const FONT = '7px Verdana, sans-serif', WIDE = 96;
function wrap(c, text) {
  const words = text.split(' '), lines = [''];
  for (const w of words) {
    const next = lines.at(-1) ? `${lines.at(-1)} ${w}` : w;
    if (c.measureText(next).width > WIDE && lines.at(-1)) lines.push(w); else lines[lines.length - 1] = next;
  }
  return lines.slice(0, 3);
}
// cx: the speaker's x; bottom: where the bubble's tail points (above the head).
export function drawSaying(c, cx, bottom, text) {
  c.save(); c.font = FONT; c.textAlign = 'center'; c.textBaseline = 'top';
  const lines = wrap(c, text), w = Math.ceil(Math.max(...lines.map((l) => c.measureText(l).width))) + 6, h = lines.length * 8 + 3;
  const x = Math.round(cx - w / 2), y = Math.round(bottom - h - 3);
  r(c, x + 1, y, w - 2, h, '#fffbe8'); r(c, x, y + 1, w, h - 2, '#fffbe8');   // a rounded card
  r(c, Math.round(cx) - 1, y + h, 3, 1, '#fffbe8'); r(c, Math.round(cx), y + h + 1, 1, 1, '#fffbe8');   // the tail
  c.fillStyle = '#2b211a';
  lines.forEach((l, i) => c.fillText(l, Math.round(cx), y + 2 + i * 8));
  c.restore();
}
