// 181b: colour ramps for the 16 x 32 person sheet. A tinted sheet's greys are tones (255 the colour, 205 its shade,
// 160 its deep shade, 105 the outline). The 16 x 20 sheet multiplies them by the colour, so a shadow is the same hue
// only darker and every outline a muddy copy of its fill. Here each tone is the colour moved in hue towards blue-violet
// (warm skin shades go red, a blue shirt's go violet), darker, and the outline a near-black of the
// same family: the hue-shifted shading of hand-made pixel art, still one colour picked per part.
const TONES = [255, 205, 160, 105];
const STEP = { 255: [0, 1, 1], 205: [10, 0.84, 1], 160: [20, 0.66, 0.95], 105: [30, 0, 0] };   // hue turn (deg), lightness x, saturation x
const COOL = 250;

function hsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return [0, 0, l];
  const s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
function rgb(h, s, l) {
  const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return [f(0), f(8), f(4)].map((v) => Math.round(v * 255));
}
// h turned `by` degrees towards COOL, the short way round, never past it.
export function towardCool(h, by) {
  const gap = ((COOL - h + 540) % 360) - 180;
  return (h + Math.sign(gap) * Math.min(by, Math.abs(gap)) + 360) % 360;
}
const cache = new Map();
// { tone: [r, g, b] } for a '#rrggbb' colour.
export function ramp(hex) {
  if (cache.has(hex)) return cache.get(hex);
  const n = parseInt(hex.slice(1), 16), [h, s, l] = hsl(n >> 16, (n >> 8) & 255, n & 255), out = {};
  for (const t of TONES) {
    const [turn, lx, sp] = STEP[t];   // sp: saturation, times
    out[t] = t === 105 ? rgb(towardCool(h, turn), Math.min(1, s * 0.55 + 0.15), Math.min(0.16, l * 0.35))
      : rgb(towardCool(h, turn), Math.min(0.85, s * sp), l * lx);
  }
  cache.set(hex, out);
  return out;
}
// The tone a grey pixel of the sheet stands for.
export const toneOf = (g) => (g >= 230 ? 255 : g >= 183 ? 205 : g >= 133 ? 160 : 105);
