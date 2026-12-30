// Roadmap 278: what the sun is sent by, standing among everyone in the Mirror Court, the Sun Vault and the Sunless Stair:
// mirrors, eyes, the slot the light comes in by, doors, chests, the hoard. Read off the map's tiles (nothing is kept or
// saved here); a mirror the beam is on, and the slot while there is a beam, show their lit cell (data/dunesLand.js MARKS).
import { G, mapNow } from '../core/game.js';
import { T } from '../core/constants.js';
import { addEntities } from '../core/registry.js';
import { TILE } from '../data/tiles.js';
import { VAULT } from '../data/dunes.js';
import { memoGrid } from '../core/tilekey.js';
import { mark } from './dunes.js';
import { beamOn } from './sunstair.js';

// tile -> [the mark, its cell, what it casts]; lit: the cell n further on while the sun is on it.
const PIECES = {
  [TILE.sunMirror]: ['mirror', 0, 'mirror', 2], [TILE.sunMirrorTurned]: ['mirror', 1, 'mirror', 2],
  [TILE.sunWell]: ['well', 0, 'sunStone', 1], [TILE.sunEye]: ['eye', 0, 'sunStone'], [TILE.sunEyeLit]: ['eye', 1, 'sunStone'],
  [TILE.glassEye]: ['glass', 0, 'lens'], [TILE.glassEyeLit]: ['glass', 1, 'lens'],
  [TILE.duneChest]: ['chest', 0, 'duneChest'], [TILE.duneChestOpen]: ['chest', 1, 'duneChest'],
  [TILE.vaultDoor]: ['door', 2], [TILE.sunStair]: ['stair', 0],
};
// The pieces on a grid: [{ k, n, x, y (its foot, world px), at ('x,y' its tile), cast, lit (cells on when lit) }].
export function piecesOf(grid, inside) {
  const out = [];
  grid.forEach((row, y) => row.forEach((t, x) => {
    const P = PIECES[t] || (t === TILE.sister && inside ? ['plaque', 0, 'sunStone'] : null);
    if (!P) return;
    const n = t !== TILE.vaultDoor ? P[1] : row[x + 1] === t ? 0 : row[x - 1] === t ? 1 : 2;   // a wide door is two halves
    out.push({ k: P[0], n, x: x * T + 8, y: (y + 1) * T - 2, at: `${x},${y}`, cast: P[2], lit: P[3] || 0 });
  }));
  return out;
}
addEntities(() => {
  const id = mapNow(), pts = G.S?.dunes ? beamOn(id) : undefined;
  if (pts === undefined) return [];   // no beam is ever laid on this map
  const on = new Set((pts || []).map((p) => p.join())), list = memoGrid(id, 'sunPieces', (g) => piecesOf(g || [], id !== 'desert'));
  const out = list.map((p) => mark(p.k, p.n + (on.has(p.at) ? p.lit : 0), p.x, p.y, p.cast));
  if (id === 'sunvault') { const H = VAULT.heap; out.push(mark('hoard', G.S.dunes.chests.includes('hoard') ? 1 : 0, ((H.from + H.to + 1) * T) / 2, (H.y + 1) * T - 2)); }
  return out;
});
