// Roadmap 161 (Nuno, December 2026: "the textures look very similar, there should be more to make each band more
// unique"): what makes each cave look its own place, beyond its ground colours (render/tiles.js CAVE_COLS) and its
// floor pattern (tools/sprites/terrain.py THEME). One entry per look (a band's `look`, a zone's or a map's `theme`).
// Drawn only: nothing here is saved, blocks a step or touches the economy.
//
//   rock    the rocks you mine, drawn for the band (roadmap 165): base, the stone's colour (its outline, shade and light
//           are worked from it); shapes, the outlines a rock of this band may take (render/caveDecor.js ROCK_SHAPES:
//           boulder, wide, twin, slab, heap, angular, shard), picked by the tile; dress adds a touch on the rock's own
//           pixels (moss, rime, glowing cracks, crystal points...). Ore flecks keep the ore's colour. dressRock.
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
export const CAVE_MOOD = {
  // The Hollow
  root: {   // the Rootways: roots through everything, soft soil, pale spores
    rock: { base: '#7e6a52', shapes: ['boulder', 'twin'], dress: 'moss' },
    decor: { rate: 0.16, kinds: ['rootlet', 'rootlet', 'mushroom', 'leaves', 'pebbles'] },
    hang: { rate: 0.55, kinds: ['roots', 'roots', 'vine'] },
    motes: { kind: 'drift', n: 26, colors: ['#d8e8a0', '#b8d878', '#f0f0c8'], speed: [3, -2], life: [5, 9], glow: true },
    dark: '10,7,2', wash: { rgb: '150,170,80', a: 0.035, pulse: 0 }, steps: 'path',
  },
  flooded: {   // the Flooded Galleries: wet stone, drips, green slime
    rock: { base: '#557a74', shapes: ['wide', 'boulder'], dress: 'wetline' },
    decor: { rate: 0.15, kinds: ['puddle', 'puddle', 'algae', 'shells', 'pebbles'] },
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
    decor: { rate: 0.1, kinds: ['sandripple', 'sandripple', 'bleached', 'pebbles'] },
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
  veins: {   // the Umbrite Veins: violet light pulsing through the rock
    rock: { base: '#5a4c78', shapes: ['angular', 'twin'], dress: 'vein' },
    decor: { rate: 0.13, kinds: ['veinline', 'veinline', 'glowcap', 'pebbles'] },
    hang: { rate: 0.45, kinds: ['glowvein', 'glowvein', 'stalactite'] },
    motes: { kind: 'drift', n: 22, colors: ['#b890ff', '#8a5ad8', '#e0c8ff'], speed: [0, -5], life: [3, 6], glow: true },
    dark: '8,3,14', wash: { rgb: '140,80,230', a: 0.05, pulse: 2.5 }, steps: 'stone', ring: { inner: 44, outer: 190, alpha: 0.84 },
  },
  necropolis: {   // the Drowned Necropolis: toppled masonry, moss, cold mist
    rock: { base: '#6a7e72', shapes: ['slab', 'wide'], dress: 'moss' },
    decor: { rate: 0.14, kinds: ['puddle', 'masonry', 'masonry', 'algae', 'skull'] },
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
