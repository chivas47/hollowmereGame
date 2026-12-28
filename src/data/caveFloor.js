// Roadmap 166 (Nuno, December 2026: picked third of Claude's mine ambience batches): each band's floor was one 16 px
// tile repeated, so its grid showed and one stretch of floor looked like any other. Now a slow noise lays patches
// several tiles wide over it (moss carpets, wet sheen, frost glaze, dust, scorch, ash...), with ragged 4 px edges, and
// each tile is a shade lighter or darker than its neighbours. Drawn into the floor's background by
// render/caveDecor.js drawFloorPatch; by position, so a tile repainted in place draws the same again. Drawing only.
//   ink    the patch's colour; a, its strength; speck, a second colour dotted through it (a share of its pixels)
//   scale  tiles across one swell of the noise; cover, the share of floor under a patch (0 to 1)
//   warp   352: how far (tiles) its edges are bent out of the lattice's straight lines
//   jitter how far a tile's shade wanders from its neighbours' (alpha of black or white)
import { tileRoll } from './caveMood.js';

export const FLOOR_PATCH = {
  root: { ink: '#3e5a24', a: 0.4, speck: ['#6a8a3a', 0.1], scale: 5, cover: 0.35, jitter: 0.05 },   // moss carpets
  flooded: { ink: '#1e4c54', a: 0.38, speck: ['#5a9aa0', 0.06], scale: 4, cover: 0.4, jitter: 0.04 },   // wet sheen
  frost: { ink: '#d8ecfa', a: 0.26, speck: ['#ffffff', 0.08], scale: 6, cover: 0.35, jitter: 0.04 },   // frost glaze
  crypt: { ink: '#7a7468', a: 0.22, speck: ['#a8a090', 0.06], scale: 4, cover: 0.3, jitter: 0.06 },   // grave dust
  catacomb: { ink: '#2c3428', a: 0.34, speck: ['#6a7a5a', 0.05], scale: 5, cover: 0.35, jitter: 0.07 },   // 204: damp and lichen
  magma: { ink: '#0e0604', a: 0.5, speck: ['#6a2a10', 0.05], scale: 4, cover: 0.3, jitter: 0.05 },   // scorch
  crystal: { ink: '#a48ae8', a: 0.18, speck: ['#e0d4ff', 0.08], scale: 5, cover: 0.3, jitter: 0.04 },   // crystal dust
  sand: { ink: '#8a6a40', a: 0.26, speck: ['#b08a58', 0.06], scale: 6, cover: 0.35, jitter: 0.04 },   // damp sand
  tomb: { ink: '#d4b484', a: 0.34, speck: ['#e8d0a0', 0.08], scale: 5, cover: 0.35, jitter: 0.06 },   // drifted sand
  sun: { ink: '#d9b27c', a: 0.13, speck: ['#a98a62', 0.012], scale: 5, cover: 0.24, jitter: 0.03 },   // 278: a dusting of sand over the paving
  veins: { ink: '#24143c', a: 0.34, speck: ['#7a50c0', 0.05], scale: 4, cover: 0.3, jitter: 0.05 },   // umbrite stain
  necropolis: { ink: '#2e4a34', a: 0.4, speck: ['#5a7a50', 0.08], scale: 4, cover: 0.4, jitter: 0.05 },   // moss
  ember: { ink: '#0e0604', a: 0.48, speck: ['#7a3010', 0.05], scale: 4, cover: 0.3, jitter: 0.05 },   // scorch
  slag: { ink: '#140c08', a: 0.38, speck: ['#8a4018', 0.06], scale: 4, cover: 0.35, jitter: 0.05 },   // slag crust
  bellows: { ink: '#16100c', a: 0.32, speck: ['#6a5040', 0.05], scale: 4, cover: 0.3, jitter: 0.05 },   // oil and soot
  peak: { ink: '#cfcac2', a: 0.24, speck: ['#eae6de', 0.06], scale: 6, cover: 0.3, jitter: 0.04 },   // ash
  ash: { ink: '#dcd8d0', a: 0.3, speck: ['#f4f0e8', 0.06], scale: 6, cover: 0.45, jitter: 0.04 },   // ash drifts
  crown: { ink: '#c8b040', a: 0.13, speck: ['#e8d060', 0.025], scale: 5, cover: 0.3, jitter: 0.05 },   // sulphur
  sewer: { ink: '#2e4a22', a: 0.36, speck: ['#5a7a3a', 0.06], scale: 4, cover: 0.35, jitter: 0.04, warp: 5 },   // slime
};
// A smooth noise over the floor, 0 to 1, the same every time it is asked: random heights on a lattice scale tiles
// apart, blended between. (fx, fy) in tiles, fractions allowed.
export function floorNoise(fx, fy, scale = 5, salt = 41) {
  const gx = fx / scale, gy = fy / scale, x0 = Math.floor(gx), y0 = Math.floor(gy), tx = gx - x0, ty = gy - y0;
  const s = (t) => t * t * (3 - 2 * t), h = (x, y) => tileRoll(x, y, salt);
  const a = h(x0, y0) + (h(x0 + 1, y0) - h(x0, y0)) * s(tx), b = h(x0, y0 + 1) + (h(x0 + 1, y0 + 1) - h(x0, y0 + 1)) * s(tx);
  return a + (b - a) * s(ty);
}
// The noise's height above which a patch lies, so that about cover of the floor is under one (the blend of four
// random heights gathers round the middle, so the cut is nearer 0.5 than 1 - cover).
export const patchCut = (cover) => 0.5 + (0.5 - cover) * 0.6;
// 352: the spot a look with a `warp` (tiles) asks the noise at: pushed about by two finer noises, so no edge runs straight.
const bent = ({ warp }, x, y) => (warp ? [x + (floorNoise(x, y, 2.3, 47) - 0.5) * warp, y + (floorNoise(x, y, 2.3, 53) - 0.5) * warp] : [x, y]);
// Whether the 4 px cell (cx, cy) (0 to 3 across and down) of floor tile (x, y) is under this look's patch: 2 deep in
// it, 1 on its ragged edge (drawn as a dither), 0 not.
export function patchAt(look, x, y, cx, cy) {
  const P = FLOOR_PATCH[look];
  if (!P) return 0;
  const [fx, fy] = bent(P, x + cx / 4 + 0.125, y + cy / 4 + 0.125), n = floorNoise(fx, fy, P.scale), cut = patchCut(P.cover);
  return n > cut + 0.035 ? 2 : n > cut ? 1 : 0;
}
// How much darker (below 0) or lighter (above 0) floor tile (x, y) is drawn than the plain tile.
export const tileShade = (look, x, y) => ((tileRoll(x, y, 43) - 0.5) * 2) * (FLOOR_PATCH[look]?.jitter || 0);
