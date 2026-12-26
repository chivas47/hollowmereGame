// Roadmap 161 (Nuno, December 2026: "the textures look very similar, there should be more to make each band more
// unique"): what makes each cave look its own place, beyond its ground colours (render/tiles.js CAVE_COLS) and its
// floor pattern (tools/sprites/terrain.py THEME). One entry per look (a band's `look`, a zone's or a map's `theme`).
// Drawn only: nothing here is saved, blocks a step or touches the economy.
//
//   rock    the rocks you mine, drawn for the band (roadmap 165): base, the stone's colour (its outline, shade and light
//           are worked from it); shapes, the outlines a rock of this band may take (render/caveDecor.js ROCK_SHAPES:
//           boulder, wide, twin, slab, heap, angular, shard), picked by the tile; dress adds a touch on the rock's own
//           pixels (moss, rime, glowing cracks, crystal points...). Ore flecks keep the ore's colour. drawTallRock.
//   decor   small things lying on plain floor ('f'): rate, the share of floor tiles with one; kinds, picked by
//           position (render/caveDecor.js FLOOR). Never on sand, ice, water or any piece.
//   hang    what hangs from the rock face over the floor tile under a wall (roots, icicles, cobwebs...): rate, kinds
//           (render/caveDecor.js HANG).
//   motes   what floats in the air (systems/caveMood.js): kind (drift, fall, rise, twinkle, gust), n (at most, on
//           screen), colours, speed [vx, vy] px a second, life [min, max] s, glow (drawn over the dark, as light).
//   dark    the colour of the ring of dark round you, 'r,g,b' (systems/mine.js; the Hollow's plain dark is 6,5,10).
//   wash    a light over the whole floor: rgb, a (alpha), pulse (seconds a slow swell takes; 0 still).
//   steps   what your feet sound like here (data/atmosphere.js STEPS), else stone.
//   ring    roadmap 163: the ring of dark round you, { inner, outer, alpha } (px, before the glow ring and a lit room
//           widen it), over RING; open-air looks have none (the Peak is lit by the hour).
// Sound by look: data/ambience.js rules on `look`.
import { TILE } from './tiles.js';
export const CAVE_MOOD = {
  // The Hollow
  root: {   // the Rootways: roots through everything, soft soil, pale spores
    rock: { base: '#7e6a52', shapes: ['boulder', 'twin'], dress: 'moss' },
    decor: { rate: 0.16, kinds: ['rootlet', 'rootlet', 'mushroom', 'leaves', 'pebbles'] },
    hang: { rate: 0.55, kinds: ['roots', 'roots', 'vine', 'glowroot'] },   // roadmap 168: glowroot, its light
    motes: { kind: 'drift', n: 26, colors: ['#d8e8a0', '#b8d878', '#f0f0c8'], speed: [3, -2], life: [5, 9], glow: true },
    dark: '10,7,2', wash: { rgb: '150,170,80', a: 0.035, pulse: 0 }, steps: 'path',
  },
  flooded: {   // the Flooded Galleries: wet stone, drips, green slime
    rock: { base: '#557a74', shapes: ['wide', 'boulder'], dress: 'wetline' },
    decor: { rate: 0.15, kinds: ['puddle', 'puddle', 'algae', 'glowalgae', 'shells', 'pebbles'] },   // roadmap 168: glowalgae
    hang: { rate: 0.5, kinds: ['stalactite', 'stalactite', 'drip'] },
    motes: { kind: 'fall', n: 10, colors: ['#9fd0d8', '#c8eef2'], speed: [0, 150], life: [0.6, 1.2], glow: false },
    dark: '2,8,10', wash: { rgb: '40,130,140', a: 0.05, pulse: 7 }, steps: 'wet', ring: { inner: 48, outer: 200, alpha: 0.8 },
  },
  frost: {   // the Frost Halls: rime, icicles, falling snow
    rock: { base: '#9ab8d4', shapes: ['angular', 'boulder'], dress: 'rime' },
    decor: { rate: 0.14, kinds: ['rimeflower', 'snowdrift', 'iceshard', 'pebbles'] },
    hang: { rate: 0.6, kinds: ['icicles', 'icicles', 'icicle'] },
    motes: { kind: 'drift', n: 34, colors: ['#ffffff', '#e0f0ff', '#c8e0f4'], speed: [-4, 9], life: [6, 10], glow: false },
    dark: '4,8,18', wash: { rgb: '150,190,255', a: 0.06, pulse: 0 }, steps: 'snow', ring: { inner: 64, outer: 240, alpha: 0.66 },
  },
  crypt: {   // the Bone Crypts: bones, cobwebs, cold candles, dust
    rock: { base: '#aaa496', shapes: ['slab', 'heap'], dress: 'cracked' },
    decor: { rate: 0.13, kinds: ['bones', 'bones', 'skull', 'urn', 'candle'] },
    hang: { rate: 0.4, kinds: ['cobweb', 'cobweb', 'chain'] },
    motes: { kind: 'drift', n: 18, colors: ['#9aa8c8', '#c8d0e8'], speed: [2, -3], life: [5, 9], glow: true },
    dark: '6,6,12', wash: { rgb: '110,120,170', a: 0.03, pulse: 9 }, steps: 'stone',
  },
  catacomb: {   // 204: the chapel catacombs and the north tomb: grave dust, webs, wax, cold air
    rock: { base: '#9c9180', shapes: ['slab', 'heap'], dress: 'cracked' },
    decor: { rate: 0.11, kinds: ['bones', 'skull', 'urn', 'dust', 'petals', 'waxpool'] },
    hang: { rate: 0.3, kinds: ['cobweb', 'cobweb', 'chain'] },
    motes: { kind: 'drift', n: 26, colors: ['#c8bfa8', '#8a94b0', '#e0d8c0'], speed: [1, -2], life: [6, 11], glow: false },
    dark: '5,6,12', wash: { rgb: '96,112,150', a: 0.05, pulse: 11 }, steps: 'stone', ring: { inner: 56, outer: 210, alpha: 0.8 },
  },
  magma: {   // the Magma Rifts: glowing cracks, obsidian, rising embers
    rock: { base: '#4e3a36', shapes: ['angular', 'twin'], dress: 'embers' },
    decor: { rate: 0.13, kinds: ['emberCrack', 'emberCrack', 'obsidian', 'cinders'] },
    hang: { rate: 0.35, kinds: ['glowdrip', 'soot'] },
    motes: { kind: 'rise', n: 30, colors: ['#ffb040', '#ff7a20', '#ffe08a'], speed: [4, -22], life: [1.5, 3], glow: true },
    dark: '16,4,2', wash: { rgb: '255,90,20', a: 0.06, pulse: 3 }, steps: 'stone', ring: { inner: 64, outer: 240, alpha: 0.62 },
  },
  crystal: {   // the Crystal Hollows: crystals everywhere, twinkling light
    rock: { base: '#8a76c4', shapes: ['shard', 'boulder', 'shard'], dress: 'shards' },
    decor: { rate: 0.15, kinds: ['crystals', 'crystals', 'geode', 'glitter'] },
    hang: { rate: 0.5, kinds: ['crystalspike', 'crystalspike', 'glowvein'] },
    motes: { kind: 'twinkle', n: 28, colors: ['#e0c8ff', '#a8e8ff', '#ffffff'], speed: [0, -2], life: [1, 2.2], glow: true },
    dark: '10,4,20', wash: { rgb: '160,110,255', a: 0.05, pulse: 5 }, steps: 'stone', ring: { inner: 60, outer: 240, alpha: 0.66 },
  },
  // The Sunken Cavern
  sand: {   // the Drifts: sand blown into ripples, bleached bones
    rock: { base: '#c49a62', shapes: ['wide', 'boulder'], dress: 'sandcap' },
    decor: { rate: 0.1, kinds: ['sandripple', 'sandripple', 'bleached', 'pebbles', 'sunshaft'] },   // roadmap 168: sunshaft
    hang: { rate: 0.4, kinds: ['sandfall', 'stalactite'] },
    motes: { kind: 'gust', n: 30, colors: ['#e8c890', '#d0a868', '#f4dcb0'], speed: [38, 4], life: [1.5, 3], glow: false },
    dark: '14,9,3', wash: { rgb: '240,180,90', a: 0.04, pulse: 0 }, steps: 'sand', ring: { inner: 64, outer: 240, alpha: 0.66 },
  },
  tomb: {   // the Buried Streets: old paving, pottery, sand trickling down
    rock: { base: '#b8955e', shapes: ['slab', 'heap'], dress: 'cracked' },
    decor: { rate: 0.13, kinds: ['shards', 'shards', 'brokenTile', 'bones', 'pebbles'] },
    hang: { rate: 0.45, kinds: ['sandfall', 'lintel'] },
    motes: { kind: 'drift', n: 20, colors: ['#e0c8a0', '#c8b088'], speed: [3, 2], life: [5, 9], glow: false },
    dark: '12,8,3', wash: { rgb: '230,170,90', a: 0.035, pulse: 0 }, steps: 'stone',
  },
  sun: {   // 278: the Sun Vault and the Sunless Stair: carved walls, sand let in at the joints, gold dust in the air
    rock: { base: '#b98852', shapes: ['slab', 'heap'], dress: 'cracked' },
    decor: { rate: 0.04, kinds: ['pebbles', 'shards'] },
    hang: { rate: 0.1, kinds: ['sandfall'] },
    motes: { kind: 'drift', n: 22, colors: ['#ffe2a0', '#d8b070'], speed: [3, 2], life: [5, 9], glow: false },
    dark: '14,8,4', wash: { rgb: '240,180,90', a: 0.04, pulse: 0 }, steps: 'stone',
  },
  veins: {   // the Umbrite Veins: violet light pulsing through the rock
    rock: { base: '#5a4c78', shapes: ['angular', 'twin'], dress: 'vein' },
    decor: { rate: 0.13, kinds: ['veinline', 'veinline', 'glowcap', 'pebbles'] },
    hang: { rate: 0.45, kinds: ['glowvein', 'glowvein', 'stalactite'] },
    motes: { kind: 'drift', n: 22, colors: ['#b890ff', '#8a5ad8', '#e0c8ff'], speed: [0, -5], life: [3, 6], glow: true },
    dark: '8,3,14', wash: { rgb: '140,80,230', a: 0.05, pulse: 2.5 }, steps: 'stone', ring: { inner: 44, outer: 190, alpha: 0.84 },
  },
  necropolis: {   // the Drowned Necropolis: toppled masonry, moss, cold mist
    rock: { base: '#6a7e72', shapes: ['slab', 'wide'], dress: 'moss' },
    decor: { rate: 0.14, kinds: ['puddle', 'masonry', 'masonry', 'algae', 'glowalgae', 'skull'] },   // roadmap 168: glowalgae
    hang: { rate: 0.5, kinds: ['mosscurtain', 'mosscurtain', 'drip'] },
    motes: { kind: 'drift', n: 16, colors: ['#a8c8c0', '#88a8a0'], speed: [5, 0], life: [6, 10], glow: false, size: 3 },
    dark: '3,8,8', wash: { rgb: '90,150,140', a: 0.045, pulse: 8 }, steps: 'wet', ring: { inner: 44, outer: 190, alpha: 0.84 },
  },
  // The Ember Vent
  ember: {
    rock: { base: '#5a4038', shapes: ['angular', 'twin'], dress: 'embers' },
    decor: { rate: 0.1, kinds: ['emberCrack', 'cinders', 'obsidian'] },
    hang: { rate: 0.3, kinds: ['soot', 'glowdrip'] },
    motes: { kind: 'rise', n: 24, colors: ['#ffb040', '#ff7a20'], speed: [3, -18], life: [1.5, 3], glow: true },
    dark: '14,4,2', wash: { rgb: '255,90,20', a: 0.05, pulse: 3 }, steps: 'stone', ring: { inner: 64, outer: 240, alpha: 0.62 },
  },
  slag: {   // the Slag Galleries: black slag, orange seams
    rock: { base: '#4a3a36', shapes: ['twin', 'wide'], dress: 'embers' },
    decor: { rate: 0.12, kinds: ['slaglump', 'slaglump', 'emberCrack', 'cinders'] },
    hang: { rate: 0.35, kinds: ['glowdrip', 'soot', 'soot'] },
    motes: { kind: 'rise', n: 26, colors: ['#ff9030', '#ffd060', '#ff6a18'], speed: [5, -20], life: [1.2, 2.6], glow: true },
    dark: '14,5,2', wash: { rgb: '255,110,30', a: 0.055, pulse: 2.5 }, steps: 'stone', ring: { inner: 64, outer: 240, alpha: 0.62 },
  },
  bellows: {   // the Bellows: brass, chains, bright sparks
    rock: { base: '#7a5a48', shapes: ['angular', 'heap'], dress: 'embers' },
    decor: { rate: 0.12, kinds: ['scrap', 'scrap', 'cinders', 'emberCrack'] },
    hang: { rate: 0.4, kinds: ['chain', 'chain', 'soot'] },
    motes: { kind: 'rise', n: 22, colors: ['#ffe8a0', '#ffc050'], speed: [10, -30], life: [0.6, 1.4], glow: true },
    dark: '16,7,2', wash: { rgb: '255,150,50', a: 0.05, pulse: 1.8 }, steps: 'stone', ring: { inner: 64, outer: 240, alpha: 0.62 },
  },
  // The Smoke Peak (open air: no ring of dark)
  peak: {
    rock: { base: '#857066', shapes: ['boulder', 'wide'], dress: 'ashcap' },
    decor: { rate: 0.1, kinds: ['cinders', 'ashpile', 'pebbles'] },
    hang: { rate: 0.25, kinds: ['soot'] },
    motes: { kind: 'drift', n: 24, colors: ['#c8c4bc', '#a8a49c'], speed: [10, 8], life: [4, 7], glow: false },
    dark: '12,8,6', wash: null, steps: 'stone',
  },
  ash: {   // the Ash Slopes: ash falling, ash drifts
    rock: { base: '#9a968e', shapes: ['wide', 'boulder'], dress: 'ashcap' },
    decor: { rate: 0.14, kinds: ['ashpile', 'ashpile', 'cinders', 'pebbles'] },
    hang: { rate: 0.3, kinds: ['soot'] },
    motes: { kind: 'drift', n: 40, colors: ['#d8d4cc', '#b0aca4', '#8a867e'], speed: [14, 10], life: [4, 7], glow: false },
    dark: '10,10,10', wash: null, steps: 'sand',
  },
  crown: {   // the Smoke Crown: sulphur crust, soot, embers on the wind
    rock: { base: '#58504a', shapes: ['angular', 'boulder'], dress: 'sulphur' },
    decor: { rate: 0.12, kinds: ['sulphur', 'sulphur', 'cinders', 'obsidian'] },
    hang: { rate: 0.3, kinds: ['soot', 'sulphurcrust'] },
    motes: { kind: 'rise', n: 22, colors: ['#ff9030', '#c8c4bc', '#ffd060'], speed: [14, -12], life: [1.5, 3], glow: true },
    dark: '10,6,4', wash: null, steps: 'stone',
  },
  // Maps
  sewer: {
    rock: { base: '#5e6e56', shapes: ['wide', 'boulder'], dress: 'wetline' },
    decor: { rate: 0.12, kinds: ['puddle', 'algae', 'algae', 'pebbles'] },
    hang: { rate: 0.4, kinds: ['drip', 'mosscurtain'] },
    motes: { kind: 'fall', n: 6, colors: ['#a8c8a0'], speed: [0, 140], life: [0.6, 1.1], glow: false },
    dark: '3,8,4', wash: { rgb: '90,140,60', a: 0.04, pulse: 0 }, steps: 'wet',
  },
};
export const moodOf = (look) => CAVE_MOOD[look] || null;
// 315: rocks that stand on open ground, for a map with `rocks: '<look>'` (data/maps.js); a look's `Snow` twin is its winter.
export const OPEN_ROCKS = {
  quarry: { base: '#87837d', shapes: ['slab', 'angular', 'boulder', 'wide'], dress: 'drilled' },
  quarrySnow: { base: '#7f838a', shapes: ['slab', 'angular', 'boulder', 'wide'], dress: 'snowcap' },
};
export const rockOf = (look) => CAVE_MOOD[look]?.rock || OPEN_ROCKS[look] || null;
// The look map m's rocks take: a cave's theme, or an open map's own; null for one whose rocks lie flat in its picture.
export const rockLook = (m, season) => (m?.base === 'cave' ? m.theme : m?.rocks ? (season === 'Winter' && OPEN_ROCKS[`${m.rocks}Snow`] ? `${m.rocks}Snow` : m.rocks) : null);
// Roadmap 163 (Nuno: "do the dark ring next"): the ring of dark round you in a cave. It was 18 px clear to 120 px at
// 88% black, so on a 384 x 256 view everything past seven tiles was all but black and each band's floor, walls and
// litter went unseen. Stardew's mines are dim, not blind: you see the room, and only the dark floors close in. Now it
// is clear to 56 px and fades to 78% at 220 px; bright bands (lava, ice, crystal, sand) see further, oppressive ones
// (the Veins, the Necropolis) less. The glow ring, a lit camp or lair, and sandblind still scale it.
export const RING = { inner: 56, outer: 220, alpha: 0.78 };
export const ringOf = (look) => ({ ...RING, ...(CAVE_MOOD[look]?.ring || {}) });
// How often a tile carries decor, by position and look: a number in [0, 1), the same every time it is asked, so a
// tile repainted in place (a rock broken: render/renderer.js patch) draws what it drew before.
export function tileRoll(x, y, salt = 0) {
  let h = (x * 374761393 + y * 668265263 + salt * 2246822519) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
// What a floor tile (x, y) of this look shows: a kind from decor (or hang, under a wall), or null.
export function decorAt(look, x, y, list = 'decor') {
  const m = CAVE_MOOD[look]?.[list];
  if (!m || tileRoll(x, y, list === 'hang' ? 7 : 3) >= m.rate) return null;
  return m.kinds[Math.floor(tileRoll(x, y, 11) * m.kinds.length)];
}
// Roadmap 164 (Nuno, December 2026: "light"): what glows in a cave lights the floor round it and lifts the ring of
// dark there (systems/caveLight.js). Before, only you (and a lit brazier or camp) gave light: lava, ember cracks,
// crystals and candles were drawn but lit nothing. By tile character (any cave map) or by the floor's litter and
// hangings (decorAt, so a light sits where its piece is drawn). Each: rgb, r (px the glow reaches), a (the glow's
// strength), cut (how much of the dark it lifts at its heart, 0 to 1), flick (how deep it flickers, 0 to 1: data/lighting.js flicker), rate (how
// fast, radians a second), every (lava: one light every other tile, as a field of them would blur into one), share
// (168: the part of these tiles that carry one, picked by the tile), beam (168: drawn standing up, a shaft from above).
// Drawn only, never saved. The Bone Crypts' dark (and a dark floor's) keeps its own rules: there a light glows but
// lifts nothing, so a brazier is still the only way to see a chamber.
const LAVA_LIGHT = { rgb: '255,110,30', r: 46, a: 0.2, cut: 0.85, flick: 0.16, rate: 0.9, every: 2 };
export const LIGHTS = {
  tiles: {
    [TILE.lava]: LAVA_LIGHT,
    [TILE.campfire]: { rgb: '255,160,60', r: 60, a: 0.34, cut: 1, flick: 0.3, rate: 7 },   // a camp's fire
    [TILE.smelter]: { rgb: '255,130,40', r: 36, a: 0.28, cut: 0.7, flick: 0.2, rate: 3 },   // the smelter
    [TILE.geodeAnvil]: { rgb: '255,140,60', r: 28, a: 0.22, cut: 0.5, flick: 0.15, rate: 2 },   // the Geode anvil
    [TILE.crystalPillar]: { rgb: '170,130,255', r: 38, a: 0.24, cut: 0.7, flick: 0.12, rate: 0.6 },   // a crystal pillar
    [TILE.songLow]: { rgb: '140,220,255', r: 26, a: 0.22, cut: 0.5, flick: 0.15, rate: 1.1 },   // the singing crystals
    [TILE.songMiddle]: { rgb: '140,220,255', r: 30, a: 0.22, cut: 0.55, flick: 0.15, rate: 0.9 },
    [TILE.songHigh]: { rgb: '140,220,255', r: 34, a: 0.22, cut: 0.6, flick: 0.15, rate: 0.7 },
    [TILE.crystalSeal]: { rgb: '190,150,255', r: 30, a: 0.2, cut: 0.5, flick: 0.12, rate: 0.5 },   // the vault's crystal seal
    [TILE.brazierLit]: { rgb: '255,170,70', r: 40, a: 0.3, cut: 0, flick: 0.3, rate: 8 },   // a lit brazier (the Crypts' dark lights it)
    // Roadmap 168: the four bands with almost nothing that glowed get a faint light of their own, sparse (share: the part
    // of these tiles that carry one) and short, so they stay cold, damp and dim: still water glowing in the flooded caves,
    // the Frost Halls' ice holding a pale light.
    [TILE.caveWater]: { rgb: '90,220,210', r: 26, a: 0.12, cut: 0.22, flick: 0.25, rate: 0.7, share: 0.14 },   // still cave water
    [TILE.ice]: { rgb: '170,215,255', r: 30, a: 0.12, cut: 0.25, flick: 0.08, rate: 0.4, share: 0.12 },   // ice
  },
  decor: {
    candle: { rgb: '255,190,110', r: 22, a: 0.3, cut: 0.55, flick: 0.4, rate: 9 },
    waxpool: { rgb: '255,180,90', r: 26, a: 0.3, cut: 0.6, flick: 0.4, rate: 8 },   // 204
    mushroom: { rgb: '150,230,200', r: 16, a: 0.16, cut: 0.3, flick: 0.1, rate: 0.8 },
    emberCrack: { rgb: '255,110,30', r: 22, a: 0.22, cut: 0.45, flick: 0.25, rate: 1.6 },
    cinders: { rgb: '255,100,30', r: 12, a: 0.14, cut: 0.2, flick: 0.35, rate: 2.5 },
    crystals: { rgb: '200,160,255', r: 22, a: 0.22, cut: 0.45, flick: 0.12, rate: 0.7 },
    geode: { rgb: '170,200,255', r: 20, a: 0.2, cut: 0.4, flick: 0.12, rate: 0.6 },
    glitter: { rgb: '220,200,255', r: 12, a: 0.12, cut: 0.2, flick: 0.4, rate: 3 },
    veinline: { rgb: '160,100,255', r: 18, a: 0.2, cut: 0.35, flick: 0.3, rate: 1.2 },
    glowcap: { rgb: '170,110,255', r: 22, a: 0.24, cut: 0.45, flick: 0.15, rate: 0.9 },
    slaglump: { rgb: '255,120,40', r: 14, a: 0.14, cut: 0.25, flick: 0.2, rate: 1.4 },
    sulphur: { rgb: '230,210,80', r: 12, a: 0.1, cut: 0.15, flick: 0.1, rate: 1 },
    glowalgae: { rgb: '90,230,210', r: 18, a: 0.18, cut: 0.35, flick: 0.2, rate: 0.8 },   // roadmap 168
    iceshard: { rgb: '190,225,255', r: 12, a: 0.1, cut: 0.15, flick: 0.1, rate: 0.5 },
    sunshaft: { rgb: '255,236,190', r: 26, a: 0.16, cut: 0.5, flick: 0.06, rate: 0.3, beam: true },   // a shaft of daylight, standing up
  },
  hang: {
    glowdrip: { rgb: '255,120,40', r: 24, a: 0.26, cut: 0.5, flick: 0.2, rate: 1.3 },
    crystalspike: { rgb: '200,160,255', r: 20, a: 0.2, cut: 0.4, flick: 0.12, rate: 0.7 },
    glowvein: { rgb: '170,110,255', r: 20, a: 0.22, cut: 0.4, flick: 0.3, rate: 1.1 },
    glowroot: { rgb: '160,240,150', r: 18, a: 0.18, cut: 0.35, flick: 0.18, rate: 0.9 },   // roadmap 168
  },
};
// The lights of a cave floor: [{ x, y (world px, the light's heart), ...its LIGHTS entry, ph (a phase, so lights
// do not flicker together) }]. grid: the map's rows; look: its band's look (a map's theme), for its litter. A floor
// tile's litter follows render/caveDecor.js drawCaveDecor: a hanging (under a wall, 'X') wins over what lies there.
export function lightsIn(grid, look, T = 16) {
  const out = [], hasMood = !!CAVE_MOOD[look];
  const add = (L, x, y, ox, oy) => out.push({ ...L, x: x * T + ox, y: y * T + oy, ph: tileRoll(x, y, 23) * 6.283 });
  grid.forEach((row, y) => { for (let x = 0; x < row.length; x++) {
    const t = row[x], L = LIGHTS.tiles[t];
    if (L) { if ((!L.every || (x + y) % L.every === 0) && (!L.share || tileRoll(x, y, 29) < L.share)) add(L, x, y, 8, 8); continue; }
    if (t !== TILE.caveFloor || !hasMood) continue;
    const hang = grid[y - 1]?.[x] === TILE.caveWall ? decorAt(look, x, y, 'hang') : null;
    if (hang) { if (LIGHTS.hang[hang]) add(LIGHTS.hang[hang], x, y, 8, 3); if (y > 0) continue; }
    const lie = decorAt(look, x, y, 'decor');
    if (lie && LIGHTS.decor[lie]) add(LIGHTS.decor[lie], x, y, 8, 9);
  } });
  return out;
}
