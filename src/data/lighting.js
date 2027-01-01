// The lighting engine's numbers (systems/lighting.js, render/lighting.js; docs/ARCHITECTURE.md "Lighting").
// Every place that is dark or lit speaks one language:
//   a dark   { rgb, alpha, rect?, deep? }: a region of shade over the map (rect [x0, y0, x1, y1] in tiles, else the
//            whole view). deep: only lights that pierce lift it (the Bone Crypts: a candle glows, it does not light the way).
//   a light  { x, y (world px, its heart), r (px), cut (0 to 1, how much of the dark it lifts at its heart), shape
//            (its falloff, below), glow { rgb, a, r?, shape? } (colour added over the world), flick and rate and ph
//            (a flame's flicker), wobble (a flame's size waving), walls (walls stop it: it spreads round them,
//            below), fixed (it never moves, so its masked stamp is kept), pierce (it lifts a deep dark), beam (a shaft
//            standing up from it) }.
//            bed (308: lights that never move and lie close as one, a pool of lava: { id, box [x0, y0, x1, y1] world
//            px round all they reach }. The bed is painted once and drawn as one image, its flicker shared; each of its
//            lights still throws its own shadows).
//            casts (false: it throws no shadows; your sky lift, the glimmer round your own feet).
// Roadmap 179: shadows on the ground are the engine's, never the art's. Whatever stands (a person, a creature, an
// animal, a tree, a rock, a set-piece) is a caster (data/casters.js): a soft pool under it always, and, where a light
// is brighter than the dark round it, a soft shadow stretched away from that light (systems/castshadows.js).
// Nothing here is saved.
import { CRACK } from './hollow.js';
import { TOMB } from './sunken.js';
import { TILE } from './tiles.js';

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

// How strong falloff `shape` is at t (0 at the heart, 1 at the edge).
export const strengthAt = (shape, t) => {
  if (t >= 1) return 0;
  for (let i = 1; i < shape.length; i++) if (t <= shape[i][0]) { const [a, p] = shape[i - 1], [b, q] = shape[i]; return b === a ? q : p + (q - p) * (t - a) / (b - a); }
  return 0;
};
// How bright a flame is at time t (seconds): 1 at its brightest, down to 1 - flick, two slow waves so it never ticks.
// A light without flick is steady.
export const flicker = (L, t) => (L.flick ? 1 - L.flick * (0.5 + 0.25 * Math.sin(t * L.rate + (L.ph || 0)) + 0.25 * Math.sin(t * L.rate * 2.3 + (L.ph || 0) * 1.7)) : 1);
// How large a flame is at time t: its size waves by about `wobble` either way, at its own pace (its position).
export const wobble = (L, t) => (L.wobble ? 1 + L.wobble * Math.sin(t * 9 + L.x) + L.wobble * 0.75 * Math.sin(t * 23 + L.y) : 1);

// The night around you in the open (systems/skylight.js): from NIGHT_FROM the dark of the hour lifts by `lift` round
// the farmer a view follows, clear of it to `inner` tiles and fading out by `outer`.
export const SKY = { lift: 0.45, inner: 1.5, outer: 7, around: (T) => ({ r: SKY.outer * T, cut: SKY.lift, shape: ramp(SKY.inner / SKY.outer) }) };

// Walls: which tiles stop light on each kind of map (by its base), and how far light reaches into a wall it falls on
// (rim: its face and the top above it, in tiles, through those tiles only; shell, 425: and only where a room's shell
// is painted, render/roomShell.js shownAt: behind an outer wall's timber is the night, which no lamp lights). A map kind with no entry has no walls that
// stop light (outdoors: the hour's light falls everywhere). Water, lava and rocks you mine do not stop light.
export const WALLS = {
  cave: { block: [TILE.caveWall, CRACK, TOMB.seal], rim: { depth: 2, tiles: [TILE.caveWall, CRACK, TOMB.seal] } },
  house: { block: [TILE.wall, TILE.phone, TILE.atticLadder, TILE.outside], rim: { depth: 2, tiles: [TILE.wall, TILE.phone, TILE.atticLadder], shell: true } },
};
// How light spreads past walls (systems/lightspread.js): worked out on `cells` cells to a tile, stretched smoothly over
// the world; what the light sees straight on is lit in full, what stands round a corner fades out over `bend` tiles of
// detour, so a pillar leaves a soft patch of dark and light creeps a little round a corner. step: a moving light (yours)
// spreads from the middle of its tile, worked out again only when it crosses into another.
export const SPREAD = { cells: 2, bend: 2, step: 16 };
// What glows in a cave (data/caveMood.js LIGHTS, systems/caveLight.js): its lift of the dark reaches `reach` times its
// glow, with the soft falloff; under the sky (the Peak) its glow is `sky` as strong.
// 308: bed: a field of lava is lit in beds this many tiles a side.
export const CAVE_GLOW = { reach: 1.5, shape: SHAPES.soft, sky: 0.35, bed: 6 };
// Your own light in a cave (the ring of dark round you, systems/mine.js) is held back by walls: what stands round a
// corner stays dim until you step round it.
export const SIGHT_WALLS = true;
// A dark floor's dark (v370, the Bone Crypts; a dark modifier): nearly black, lifted only by you and lit braziers.
export const DEEP_DARK = { rgb: '4,3,8', alpha: 0.96 };
// The brazier's own reach on a dark floor: clear to `inner` px, out to the band's dark.brazier.
export const BRAZIER_INNER = 16;
// Shadows (systems/castshadows.js, render/lighting.js drawShadows), drawn at SHADOW_Z: over the ground, under the tree
// crowns and everyone. pool: the darkness of the pool under a caster, as wide as it (wide) and `flat` as deep. A light
// throws a shadow that leaves the ground behind the caster as dark as if that light were not there, times `cast` (the
// caster hides only part of the light); so it is strongest where a light is bright in a dark place, and there is none
// by day. Its length is the caster's height times how far the light is in `near` px, held between
// `short` and `long`; a caster's `most` strongest lights throw one, each lifting at least `least`; a light within
// `self` px of the feet is the caster's own (yours) and throws none. Falloffs: along and across (a thrown shadow, from
// the feet out and from its middle to its sides), round (the pool), solid (a still caster's body, kept clear of its
// own shadow).
export const SHADOW_Z = 3;
export const SHADOW = {
  pool: 0.42, wide: 1.35, flat: 0.5,
  cast: 1, near: 56, short: 0.45, long: 1.6, most: 2, least: 0.08, self: 6,
  along: [[0, 1], [0.5, 0.6], [1, 0]], across: [[0, 1], [0.5, 0.8], [1, 0]], round: [[0, 1], [0.5, 0.85], [1, 0]], solid: [[0, 1], [0.8, 1], [1, 0]],
};
// Kept masked stamps of lights that never move, by pixels (4 bytes each: about 32 MB at most).
export const STAMP_BUDGET = 8e6;
