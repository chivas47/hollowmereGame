// 340: the festivals' own pieces (data/festivalSet.js). On a festival's day the square's table gives way to that festival's
// picture, the rest stand solid on the green, and lanterns hang where its words say so; the maze has lanterns on posts
// along its hedges and carved pumpkins on logs at its blind ends. The tiles are written for the day only; nothing is saved.
import { mapNow } from '../core/game.js';
import { T } from '../core/constants.js';
import { on, emit, notify } from '../core/events.js';
import { addEntities, addLayer, addInteraction } from '../core/registry.js';
import { MAPS, SOLID } from '../data/maps.js';
import { TILE } from '../data/tiles.js';
import { NIGHT_LIGHTS } from '../data/atmosphere.js';
import { USE } from '../data/useOrder.js';
import { FESTIVAL_SETS, SET_TABLE, MAZE_SET, PIECE_WORDS } from '../data/festivalSet.js';
import { pieceOf, drawPiece, drawSteam, drawLantern, drawPost, drawStand, drawRopePole, LAMP, POLE_TOP } from '../render/festivalSet.js';
import { over } from '../render/seeThrough.js';
import { today } from '../core/time.js';
import { festivalOn } from '../data/festivals.js';
import { rewrite } from './world.js';

const set = () => FESTIVAL_SETS[festivalOn(today())?.key] || null;
const tilesOf = ([art, x, y]) => Array.from({ length: pieceOf(art).w }, (_, i) => [x + i, y]);

let laid = [];   // the tiles written today: [x, y, what was there]
function dress() {
  const s = set(), grid = MAPS.village.grid, table = MAPS.village.objects.find((o) => o.art === 'table');
  rewrite('village', () => {
    for (const [x, y, was] of laid) if (grid[y][x] === TILE.festivalPiece) grid[y][x] = was;
    laid = [];
    for (const [x, y] of (s?.pieces || []).flatMap(tilesOf)) if (!SOLID.has(grid[y][x])) { laid.push([x, y, grid[y][x]]); grid[y][x] = TILE.festivalPiece; }
  });
  const look = s ? 'away' : undefined;   // no picture has that name, so the plain table is not drawn (render/buildings.js)
  if (table.look !== look) { if (look) table.look = look; else delete table.look; emit('world:changed', 'village'); }
}
on('game:loaded', dress);
on('day:start', dress);

const standing = () => { const s = set(); return s ? [[s.table, SET_TABLE.x, SET_TABLE.y], ...s.pieces] : []; };
addEntities(() => (mapNow() !== 'village' ? [] : standing().map(([art, x, y]) => {
  const p = pieceOf(art), X = x * T, Y = y * T, wide = p.w * T;
  return {
    y: Y + 14, shadow: { x: X + wide / 2, y: Y + 14, w: p.w * 14, h: p.tall * 0.6, a: 1 },
    draw: (c) => over(c, X - 4, X + wide + 4, Y + T, p.tall, () => {
      drawPiece(c, art, X, Y, today().season === 'Winter');
      if (p.steam) drawSteam(c, X - 4 + p.steam[0], Y + T - p.tall + p.steam[1], performance.now() / 1000);
    }),
  };
})));

// Whether a tile is hidden behind one of today's pieces: the egg hunt lays none there.
export const behindPiece = (x, y) => standing().some(([art, X, Y]) => x >= X && x < X + pieceOf(art).w && y <= Y && (Y + 1 - y) * T <= pieceOf(art).tall + T / 2);

// Looked at, each says something, as the village's own props do (systems/sights.js).
addInteraction(USE.scenery, ({ tx, ty, mapId }) => {
  if (mapId !== 'village' || MAPS.village.grid[ty]?.[tx] !== TILE.festivalPiece) return false;
  const p = (set()?.pieces || []).find((q) => tilesOf(q).some(([x, y]) => x === tx && y === ty));
  if (!p) return false;
  notify(PIECE_WORDS[p[0]]);
  return true;
});

// Lanterns on the two strings of bunting (systems/festivals.js), clear of the lamp posts at their ends.
const STRINGS = [[6 * T - 6, [1.5, 3, 5, 6.5]], [11 * T + 2, [1.5, 3, 4.4]]];   // [y, tiles along it]: the lower one ends behind the table
export const hung = () => (set()?.lanterns ? STRINGS.flatMap(([y, along]) => along.map((a) => ({ x: (8 + a) * T, y: y + 1 + Math.round(Math.sin((a / 8) * Math.PI) * 4) }))) : []);
addLayer(31, (c) => { if (mapNow() === 'village') for (const l of hung()) drawLantern(c, l.x, l.y); });

// Each string is tied to a pole at either end.
addEntities(() => (mapNow() === 'village' && festivalOn(today()) ? STRINGS.flatMap(([y]) => [8 * T, 16 * T].map((x) => ({ y: y + POLE_TOP, shadow: { x, y: y + POLE_TOP, w: 5, h: 24, a: 1 }, draw: (c) => drawRopePole(c, x, y + POLE_TOP) }))) : []));

// ---- The maze ----
// lanterns on posts and pumpkins on logs, each by its foot on the ground in front of a hedge.
let maze = null;
export function mazeSet() {
  if (maze) return maze;
  const g = MAPS.maze.grid, open = (x, y) => !!g[y]?.[x] && (!SOLID.has(g[y][x]) || g[y][x] === TILE.chest), lanterns = [], pumpkins = [];
  g.forEach((row, y) => row.forEach((t, x) => {
    if (open(x, y) || !open(x, y + 1) || g[y + 1][x] === TILE.chest) return;   // the front of a hedge
    const blind = [[1, 1], [-1, 1], [0, 3]].filter(([a, b]) => open(x + a, y + b)).length === 1, at = { x: x * T + 8, y: (y + 1) * T + 3 };   // a way across is two tiles deep
    if (blind) pumpkins.push(at);
    else if ((x * 7 + y * 11) % MAZE_SET.every === 0) lanterns.push(at);
  }));
  const crowded = (l) => pumpkins.some((p) => p.y === l.y && Math.abs(p.x - l.x) <= T);
  return (maze = { lanterns: lanterns.filter((l) => !crowded(l)), pumpkins });
}
addEntities(() => (mapNow() !== 'maze' ? [] : [
  ...mazeSet().lanterns.map(({ x, y }) => ({ y, shadow: { x: x - 3, y, w: 5, h: 28, a: 1 }, draw: (c) => drawPost(c, x, y) })),
  ...mazeSet().pumpkins.map(({ x, y }) => ({ y, shadow: { x, y, w: 12, h: 16, a: 1 }, draw: (c) => drawStand(c, x, y) })),
]));

// What shines after dark, for systems/nightlights.js: { x, y, kind } (kind: a light in data/atmosphere.js NIGHT_LIGHTS).
export function festivalLights() {
  if (mapNow() === 'maze') return [...mazeSet().lanterns.map((l) => ({ x: l.x + LAMP.x, y: l.y + LAMP.y, kind: NIGHT_LIGHTS.lantern })), ...mazeSet().pumpkins.map((l) => ({ x: l.x, y: l.y - 18, kind: NIGHT_LIGHTS.window }))];
  if (mapNow() !== 'village') return [];
  return [
    ...hung().map((l) => ({ x: l.x, y: l.y + 7, kind: NIGHT_LIGHTS.lantern })),
    ...standing().flatMap(([art, x, y]) => pieceOf(art).lights.map(([a, b, k]) => ({ x: x * T - 4 + a, y: (y + 1) * T - pieceOf(art).tall + b, kind: NIGHT_LIGHTS[k] }))),
  ];
}
