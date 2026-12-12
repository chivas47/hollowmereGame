// The lighting engine's numbers (systems/lighting.js, render/lighting.js; docs/ARCHITECTURE.md "Lighting").
// Every place that is dark or lit speaks one language:
//   a dark   { rgb, alpha, rect?, deep? }: a region of shade over the map (rect [x0, y0, x1, y1] in tiles, else the
//            whole view). deep: only lights that pierce lift it (the Bone Crypts: a candle glows, it does not light the way).
//   a light  { x, y (world px, its heart), r (px), cut (0 to 1, how much of the dark it lifts at its heart), shape
//            (its falloff, below), glow { rgb, a, r?, shape? } (colour added over the world), flick and rate and ph
//            (a flame's flicker), wobble (a flame's size waving), shadows (walls stop it), fixed (it never moves,
//            so its shadowed stamp is kept), pierce (it lifts a deep dark), beam (a shaft standing up from it) }.
// Nothing here is saved.
import { CRACK } from './hollow.js';
import { TOMB } from './sunken.js';

// The one light pass, between the layers it lights and the ones that shine on their own. Below: the ground, everyone,
// weather and the world's effects. Above: embers and motes that glow, signs and bars, lantern halos, the HUD's
// arrows. A layer that should be darkened at night goes below; a layer that gives light goes above.
export const LIGHT_Z = 95;

// Falloffs: [at (0 heart to 1 edge), strength] stops, drawn once each into a sprite and stretched to every size.
// ramp(inner) is clear to `inner` (a fraction of the radius) and fades out from there to the edge.
export const SHAPES = {
  linear: [[0, 1], [1, 0]],
  soft: [[0, 1], [0.35, 0.55], [1, 0]],   // roadmap 164: what glows in a cave
  sconce: [[0, 1], [0.6, 0.7], [1, 0]],   // 97c: the ossuary's torches
};
const STEPS = 64;   // ramps are kept to 1/64ths, so a light that changes size reuses its sprite
export const ramp = (inner) => { const k = Math.round(Math.max(0, Math.min(1, inner)) * STEPS) / STEPS; return k <= 0 ? SHAPES.linear : [[0, 1], [k, 1], [1, 0]]; };

// How bright a flame is at time t (seconds): 1 at its brightest, down to 1 - flick, two slow waves so it never ticks.
// A light without flick is steady.
export const flicker = (L, t) => (L.flick ? 1 - L.flick * (0.5 + 0.25 * Math.sin(t * L.rate + (L.ph || 0)) + 0.25 * Math.sin(t * L.rate * 2.3 + (L.ph || 0) * 1.7)) : 1);
// How large a flame is at time t: its size waves by about `wobble` either way, at its own pace (its position).
export const wobble = (L, t) => (L.wobble ? 1 + L.wobble * Math.sin(t * 9 + L.x) + L.wobble * 0.75 * Math.sin(t * 23 + L.y) : 1);

// The night around you in the open (systems/skylight.js): from NIGHT_FROM the dark of the hour lifts by `lift` round
// the farmer a view follows, clear of it to `inner` tiles and fading out by `outer`.
export const SKY = { lift: 0.45, inner: 1.5, outer: 7, around: (T) => ({ r: SKY.outer * T, cut: SKY.lift, shape: ramp(SKY.inner / SKY.outer) }) };

// Shadows: which tiles stop light on each kind of map (by its base), and how far light reaches into a wall it falls
// on (rim: the face it lights and the top above it, in tiles, through those tiles only). A map kind with no entry
// casts no shadows (outdoors: the hour's light is drawn by the sun, below). Water, lava and rocks you mine do not stop light.
export const SHADOWS = {
  cave: { block: ['X', CRACK, TOMB.seal], rim: { depth: 2, tiles: ['X', CRACK, TOMB.seal] } },
  house: { block: ['I', '_', 'ʌ', '.'], rim: { depth: 2, tiles: ['I', '_', 'ʌ'] } },
};
// What glows in a cave (data/caveMood.js LIGHTS, systems/caveLight.js): its lift of the dark reaches `reach` times its
// glow, with the soft falloff; under the sky (the Peak) its glow is `sky` as strong.
export const CAVE_GLOW = { reach: 1.5, shape: SHAPES.soft, sky: 0.35 };
// Your own light in a cave (the ring of dark round you, systems/mine.js) casts shadows: what stands behind a pillar
// or round a corner stays in the dark until you step round it.
export const SIGHT_SHADOWS = true;
// A dark floor's dark (v370, the Bone Crypts; a dark modifier): nearly black, lifted only by you and lit braziers.
export const DEEP_DARK = { rgb: '4,3,8', alpha: 0.96 };
// The brazier's own reach on a dark floor: clear to `inner` px, out to the band's dark.brazier.
export const BRAZIER_INNER = 16;
// Kept shadowed stamps of lights that never move, by pixels (4 bytes each: about 32 MB at most).
export const STAMP_BUDGET = 8e6;

// The sun: from `from` to `to` (minutes) everyone outdoors casts a shadow away from it, long in the morning and
// evening and short at noon. len: [noon, low sun] times the caster's height; lift: how far north a shadow leans (the
// sun stands in the south); fade: minutes it takes to come and go; alpha: its darkness in full sun, by weather.
export const SUN = {
  from: 6 * 60 + 30, to: 19 * 60, fade: 60,
  len: [0.35, 1.6], lift: 0.4, alpha: 0.2,
  weather: { sun: 1, mist: 0.3, snow: 0.5, rain: 0, storm: 0 },
};
// The shadow each kind of caster throws: w (px across) and h (its height, px).
export const CAST = {
  person: { w: 10, h: 24 },
  rider: { w: 14, h: 30 },
  child: { w: 8, h: 14 },
  hen: { w: 8, h: 9 },
  beast: { w: 16, h: 16 },
  pet: { w: 10, h: 10 },
};

// An entity's cast (core/registry.js addEntities: { y, draw, cast }): a kind's shadow, standing at x.
export const castOf = (kind, x) => ({ x, ...CAST[kind] });

// The sun's shadow at a minute of the day in a weather: { dx, dy } (the shadow's reach per pixel of height) and alpha,
// or null when no shadow falls (night, or an overcast sky).
export function sunShadow(minute, weather) {
  const { from, to, fade, len, lift, alpha } = SUN, w = SUN.weather[weather] ?? 1;
  if (minute <= from || minute >= to || w <= 0) return null;
  const k = (minute - from) / (to - from), angle = Math.PI * k, east = -Math.cos(angle);   // morning: falls west; evening: east
  const reach = len[0] + (len[1] - len[0]) * Math.abs(Math.cos(angle));
  const fadeIn = Math.min(1, (minute - from) / fade, (to - minute) / fade);
  return { dx: east * reach, dy: -lift * reach, alpha: alpha * w * fadeIn };
}
