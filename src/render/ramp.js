// 181b: colour ramps for the 16 x 32 person sheet. A tinted sheet's greys are tones (255 the colour, 205 its shade,
// 160 its deep shade, 105 the outline; 240, above the colour, its lit tone). The 16 x 20 sheet multiplies them by the colour, so a shadow is the same hue
// only darker and every outline a muddy copy of its fill. Here each tone is the colour moved in hue towards blue-violet
// (warm skin shades go red, a blue shirt's go violet), darker, and the outline a near-black of the
// same family: the hue-shifted shading of hand-made pixel art, still one colour picked per part.
const TONES = [240, 255, 205, 160, 105];
const STEP = { 255: [0, 1, 1], 205: [10, 0.82, 1], 160: [20, 0.62, 0.95], 105: [30, 0, 0] };   // hue turn (deg), lightness x, saturation x
const WARM = 55;   // 240, the lit tone, turns the other way, towards yellow, and lighter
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
export function towardWarm(h, by) {
  const gap = ((WARM - h + 540) % 360) - 180;
  return (h + Math.sign(gap) * Math.min(by, Math.abs(gap)) + 360) % 360;
}
const cache = new Map();
// { tone: [r, g, b] } for a '#rrggbb' colour.
export function ramp(hex) {
  if (cache.has(hex)) return cache.get(hex);
  const n = parseInt(hex.slice(1), 16), [h, s, l] = hsl(n >> 16, (n >> 8) & 255, n & 255), out = {};
  for (const t of TONES) {
    if (t === 255) { out[t] = [n >> 16, (n >> 8) & 255, n & 255]; continue; }   // the colour picked, exactly
    if (t === 240) { out[t] = rgb(towardWarm(h, 8), Math.min(0.85, s), l + (1 - l) * 0.32); continue; }
    const [turn, lx, sp] = STEP[t];   // sp: saturation, times
    out[t] = t === 105 ? rgb(towardCool(h, turn), Math.min(1, s * 0.55 + 0.15), Math.min(0.16, l * 0.35))
      : rgb(towardCool(h, turn), Math.min(0.85, s * sp), l * lx);
  }
  cache.set(hex, out);
  return out;
}
// The tone a grey pixel of the sheet stands for.
export const toneOf = (g) => (g >= 250 ? 255 : g >= 230 ? 240 : g >= 183 ? 205 : g >= 128 ? 160 : 105);

// 183b: a gradient map for full-colour sheets (data: PERSON.full; tools/sprites/person_full.py). A band's grey is where
// a pixel's brightness falls in its part's range: 0 the darkest the artist drew, 204 the part's middle, 255 its
// brightest. Mapped through the ramp's tones in order (outline, deep, shade, the colour picked, lit) and blended between
// them, so every shade drawn survives the recolour. A Uint8ClampedArray of 256 x [r, g, b].
const STOPS = [[0, 105], [80, 160], [150, 205], [204, 255], [255, 240]];
const grads = new Map();
export function gradient(hex) {
  if (grads.has(hex)) return grads.get(hex);
  const R = ramp(hex), out = new Uint8ClampedArray(256 * 3);
  for (let g = 0; g < 256; g++) {
    let i = 0;
    while (i < STOPS.length - 2 && g > STOPS[i + 1][0]) i++;
    const [g0, t0] = STOPS[i], [g1, t1] = STOPS[i + 1], k = Math.max(0, Math.min(1, (g - g0) / (g1 - g0)));
    for (let c = 0; c < 3; c++) out[g * 3 + c] = R[t0][c] + (R[t1][c] - R[t0][c]) * k;
  }
  grads.set(hex, out);
  return out;
}
