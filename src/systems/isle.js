// 274: the island as a place to explore (data/isle.js): the tide over the stepping stones, the four stone birds and the
// court they open, the old pilot's log, the island's own sights, the daily trail a scarlet parrot flies, the camp you can
// sleep at, and Tuppence, who keeps count. Saved in G.S.isle (data/isle.js freshIsle); the nuts are G.S.nuts.
import { G, mapNow } from '../core/game.js';
import { T } from '../core/constants.js';
import { on, emit, changed, notify, retile } from '../core/events.js';
import { addInteraction, addPrompt, addEntities, addLayer, addUpdater, addLight } from '../core/registry.js';
import { USE } from '../data/useOrder.js';
import { MAPS } from '../data/maps.js';
import { TILE } from '../data/tiles.js';
import { ITEMS } from '../data/items.js';
import { VIGNETTES } from '../data/vignettes.js';
import { ISLET, LOW_TIDE, COURT, COURT_NUTS, COURT_LOOT, CAMP, PERCH, ROOST, SIDES, STATUES, LOG, LOG_NUTS, TRAIL, ROUTES, SIGHT_NUTS } from '../data/isle.js';
import { NUTS_ONCE, nutsFound } from '../data/nuts.js';
import { SEE_THROUGH } from '../data/caveHeight.js';
import { drawCompass, drawStand, STANDS, drawCourtWall, drawCourtGate, drawCache, drawStoneBird, drawFig, FIG, drawCamp } from '../render/isle.js';
import { drawBird } from '../render/wildlife.js';
import { drawPerson } from '../render/sprites.js';
import { visible } from '../render/views.js';
import { BIRD_SPECIES } from '../data/atmosphere.js';
import { casterOf } from './castshadows.js';
import { addItem } from './quality.js';
import { addNuts, giveNuts, basinFull, lanternLit } from './nuts.js';
import { lightAt } from './lighting.js';
import { memoGrid } from '../core/tilekey.js';
import { tileAt } from './world.js';

const ID = 'island', I = () => G.S.isle, grid = () => MAPS[ID].grid;
const farmers = () => [G.S, G.P2].filter((f) => f?.map === ID);
const now = () => performance.now() / 1000;
const setTiles = (list, t) => { const cells = list.filter(([x, y]) => grid()[y][x] !== t); for (const [x, y] of cells) grid()[y][x] = t; retile(ID, cells); };

// ---- the tide ----
// The stones are bare from LOW_TIDE.from to .to; the water waits for anyone still on them or on the islet.
const [cx, cy, a, b] = ISLET.at;
export const outThere = (f) => { const x = Math.floor(f.x / T), y = Math.floor((f.y - 2) / T); return Math.abs(x - cx) <= a + 0.5 && Math.abs(y - cy) <= b + 0.5 || ISLET.stones.some(([p, q]) => p === x && q === y); };
export const tideLow = (time = G.S.time) => time >= LOW_TIDE.from && time < LOW_TIDE.to;
export function setTide() {
  if (!G.S?.isle) return;
  const low = tideLow() || farmers().some(outThere), was = tileAt(...ISLET.stones[0], ID) === TILE.tideStone;
  setTiles(ISLET.stones, low ? TILE.tideStone : TILE.tideStoneWet);
  if (low !== was && mapNow() === ID && !G.cut) notify(low ? 'The tide is out. A row of stones has come up in the harbour, all the way to the islet.' : 'The tide is back in, and the stones to the islet are gone.');
}

// ---- the stone birds and the court ----
export const sideOf = (s) => I().sides[s.id] || s.start;
export const rightBirds = () => STATUES.filter((s) => sideOf(s) === s.side).length;
const turning = {};   // never saved: seconds left of each bird's turn
function setCourt() { setTiles([COURT.gate], I().gate ? TILE.pilotGateOpen : TILE.pilotGate); }
export function turnBird(s) {
  if (I().gate) { notify(`${s.who.replace(/^t/, 'T')} will not turn any more. It looks quite pleased about it.`); return; }
  I().sides[s.id] = SIDES[(SIDES.indexOf(sideOf(s)) + 1) % SIDES.length]; turning[s.id] = 0.5;
  emit('sfx', 'pick');
  if (rightBirds() < STATUES.length) notify(`You lean on ${s.who}, and it grinds round. Now it looks ${sideOf(s)}.`);
  else {
    I().gate = true; setCourt(); emit('sfx', 'levelup');
    notify(`Now ${s.who} looks ${sideOf(s)}. Far off in the jungle, stone slides over stone. The Pilots' Court is open.`);
  }
  changed();
}
export function openCache() {
  if (I().cache) { notify('The pilots\' chest. Empty, but for a ring where a bottle stood.'); return; }
  I().cache = true; emit('sfx', 'levelup');
  for (const [k, n] of Object.entries(COURT_LOOT)) addItem(k, n);
  notify(`The pilots' chest: ${Object.entries(COURT_LOOT).map(([k, n]) => `${n} ${ITEMS[k].name.toLowerCase()}`).join(', ')}, and a note. "For whoever got the birds right. We never could agree." ${addNuts(COURT_NUTS)}`);
}

// ---- the log and the sights ----
export const ISLE_SIGHTS = [ID, 'digsite'].flatMap((m) => VIGNETTES[m] || []).filter((v) => !v.log).map((v) => v.art);
on('sight:read', ({ v, mapId, say }) => {
  if (mapId !== ID && mapId !== 'digsite') return;
  const S = I();
  if (v.log && !S.log.includes(v.log)) {
    S.log.push(v.log); emit('sfx', 'pickup');
    say(`(The pilot's log: ${S.log.length} of ${LOG.length} pages.)`);
    if (S.log.length === LOG.length) say(`Something rattles in the last tin. ${addNuts(LOG_NUTS)} Show the pages to Rook at the beach.`);
  }
  if (!v.log && !S.sights.includes(v.art)) {
    S.sights.push(v.art);
    const n = ISLE_SIGHTS.filter((k) => S.sights.includes(k)).length;
    say(`(Island sights: ${n} of ${ISLE_SIGHTS.length}.)`);
    if (n === ISLE_SIGHTS.length && !S.sightsDone) { S.sightsDone = true; emit('sfx', 'levelup'); say(`You have looked at everything there is to look at. ${addNuts(SIGHT_NUTS)}`); }
  }
  changed();
});

// ---- the camp ----
const setCamp = () => { MAPS[ID].bed = I().camp ? CAMP.wake : null; };   // systems/days.js: you wake where you slept
export function buildCamp() {
  if (I().camp || G.S.nuts.have < CAMP.nuts) return false;
  G.S.nuts.have -= CAMP.nuts; I().camp = true; setCamp(); emit('sfx', 'levelup');
  notify('The whole flock comes down at once, and there is a good deal of shouting. When the leaves settle there is a hut, a roof and a hammock.');
  changed();
  return true;
}

// ---- the trail ----
const flight = { from: null, t: 0, seen: null };   // never saved
export const routeOf = (day = G.S.day) => ROUTES[(day * 5 + 1) % ROUTES.length];
const trail = () => { const t = I().trail; if (t.day !== G.S.day) { I().trail = { day: G.S.day, at: 0 }; flight.from = null; } return I().trail; };
export const trailDone = () => trail().at >= routeOf().perches.length;
// The bird moves on: from its perch to the next, or, at the last, it drops what it had and goes.
export function nextPerch() {
  const { perches } = routeOf(), t = trail();
  if (trailDone()) return;
  flight.from = perches[t.at]; flight.t = 0; t.at++;
  emit('sfx', 'flap');
  if (t.at < perches.length) return;
  let roll = Math.random() * TRAIL.finds.reduce((n, [, w]) => n + w, 0);
  const [find] = TRAIL.finds.find(([, w]) => (roll -= w) < 0) || TRAIL.finds[0];
  addItem(find);
  giveNuts(TRAIL.nuts, `The scarlet parrot lets go of what it was carrying, laughs at you, and is off over the trees. ${ITEMS[find].name}!`);
}
addUpdater((dt) => {
  if (!G.S?.isle || G.cut) return;
  for (const k of Object.keys(turning)) if (turning[k] > 0) turning[k] = Math.max(0, turning[k] - dt);
  if (!farmers().length) return;
  setTide();
  if (flight.from && (flight.t += dt) > TRAIL.fly) flight.from = null;
  if (flight.from || trailDone()) return;
  const [x, y] = routeOf().perches[trail().at];
  if (farmers().some((f) => Math.hypot(f.x / T - x - 0.5, f.y / T - y - 0.7) < TRAIL.near)) nextPerch();
});

// ---- Tuppence ----
export const allFound = () => nutsFound(G.S) >= NUTS_ONCE;
export const withYou = () => I().shoulder && allFound();
export function setShoulder(yes) { I().shoulder = !!yes && allFound(); emit('sfx', 'flap'); changed(); }

// ---- Use ----
const talk = 'Talk to Tuppence';
addInteraction(USE.fixture, ({ tx, ty, tile, mapId }) => {
  if (mapId !== ID) return false;
  if (tile === TILE.parrotPerch) { emit('ui:tuppence'); return true; }
  if (tile === TILE.pilotStone) { turnBird(STATUES.find((s) => s.x === tx && s.y === ty)); return true; }
  if (tile === TILE.pilotGate) { notify(`A stone door with four birds cut in it, and an eye in each. ${rightBirds() ? `${rightBirds()} of the 4 ${rightBirds() === 1 ? 'is' : 'are'} lit.` : 'All four are dark.'} Over it: WHEN EACH KEEPS ITS WATCH.`); return true; }
  if (tile === TILE.pilotCache) { openCache(); return true; }
  if (tile === TILE.isleCamp) { emit(I().camp ? 'ui:sleep' : 'ui:camp'); return true; }
  if (tile === TILE.roostFig) { emit('sfx', 'flap'); notify('A fig as old as the island. Every branch has somebody on it, and everybody has an opinion.'); return true; }
  if (tile === TILE.pilotWall) { notify('Old, close-fitted stone, green with moss. You could not get a knife between two blocks.'); return true; }
  return false;
});
const PROMPTS = { [TILE.parrotPerch]: () => talk, [TILE.pilotStone]: () => (I().gate ? 'Look' : 'Turn the stone bird'), [TILE.pilotGate]: () => 'Look', [TILE.pilotCache]: () => (I().cache ? 'Look' : 'Open'), [TILE.isleCamp]: () => (I().camp ? 'Sleep' : 'Look at the camp'), [TILE.roostFig]: () => 'Look' };
addPrompt(USE.fixture, ({ tile, mapId }) => (mapId === ID && PROMPTS[tile] ? PROMPTS[tile]() : null));

const begin = () => { if (!G.S?.isle) return; setCourt(); setCamp(); setTide(); };
on('game:loaded', begin);
on('game:reset', begin);
on('map:changed', begin);
on('day:start', () => { trail(); begin(); });

// ---- drawn ----
const TRADER = { x: 14, y: 9, pal: { skin: '#a5703f', hair: '#e0d8c8', shirt: '#3a8a8a', pants: '#e3cf9a', hat: '#ceaa6e', band: '#c0443a', long: true } };   // behind the table
const bird = (c, x, y, f, left, kind, lift) => drawBird(c, x, y, f, left, kind, BIRD_SPECIES[kind], lift);
const FLYING = [5, 6, 7, 6];
// A bird at rest: mostly still, now and then a look round, a peck or a preen, each in its own time.
const idle = (seed, t = now()) => { const k = Math.floor(t * 1.6 + seed * 3.7) % 23; return k < 3 ? 1 : k === 9 || k === 10 ? 9 : k === 15 ? 2 : 0; };
// The landing's old stones, the trader's stall and the mouth of the peak: each where its tile is (a stall is two wide).
const HIGH = { [TILE.islandTrader]: { tall: 40, wide: 46 }, [TILE.peakMouth]: { tall: 20 }, [TILE.altar]: { tall: 16 }, [TILE.stoneLantern]: { tall: 22 }, [TILE.basin]: { tall: 8 } };
const stands = () => memoGrid(ID, 'stands', () => grid().flatMap((row, y) => row.flatMap((tile, x) => (STANDS.has(tile) && row[x - 1] !== tile ? [{ x, y, tile, ...HIGH[tile] }] : []))));
addLayer(8, (c) => { if (mapNow() === ID && G.S?.isle) drawCompass(c, COURT.gate[0] * T + 8 - 40, COURT.cache[1] * T + 13); });   // the court's floor
addEntities(() => {
  if (mapNow() !== ID || !G.S?.isle) return [];
  const out = [], v = visible(), g = grid(), t = now(), feet = farmers();
  const near = (x, y, m = 5) => x * T > v.x - m * T && x * T < v.x + v.w + m * T && y * T > v.y - m * T && y * T < v.y + v.h + m * T;
  const hid = (x, w, y, tall) => feet.some((f) => f.x > x && f.x < x + w && f.y > y - tall && f.y < y - 3);
  const see = (c, on, fn) => { if (!on) return fn(); c.save(); c.globalAlpha *= SEE_THROUGH; fn(); c.restore(); };
  if (near(TRADER.x, TRADER.y)) out.push({ y: TRADER.y * T + 3, shadow: casterOf('person', TRADER.x * T + 16, TRADER.y * T + 3), draw: (c) => drawPerson(c, TRADER.x * T + 16, TRADER.y * T + 3, 'down', false, 0, TRADER.pal) });
  if (!withYou()) out.push({ y: PERCH.y * T + 12, draw: (c) => bird(c, PERCH.x * T + 7, PERCH.y * T - 3, idle(1), Math.floor(t / 5) % 2 === 0, 'parrot', 0) });
  for (const s of STATUES) if (near(s.x, s.y)) out.push({ y: s.y * T + 13, shadow: { x: s.x * T + 8, y: s.y * T + 13, w: 14, h: 26, a: 1 }, draw: (c) => see(c, hid(s.x * T - 2, 20, s.y * T + 13, 40), () => drawStoneBird(c, s.x, s.y, s.id, sideOf(s), turning[s.id] || 0)) });
  for (const s of stands()) if (near(s.x, s.y)) out.push({ y: s.y * T + 14, shadow: { x: s.x * T + (s.wide ? 16 : 8), y: s.y * T + 14, w: s.wide || 14, h: s.tall, a: 1 }, draw: (c) => see(c, s.tall > 24 && hid(s.x * T - 12, 56, s.y * T + 2, 40), () => drawStand(c, s.tile, s.x, s.y, s.tile === TILE.basin ? basinFull(s.x, s.y) : s.tile === TILE.stoneLantern && lanternLit())) });
  const [x0, y0, x1, y1] = COURT.box;
  if (near((x0 + x1) / 2, (y0 + y1) / 2, 9)) {
    const wall = (x, y) => { const k = g[y]?.[x]; return k === TILE.pilotWall || k === TILE.pilotGate; };
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (g[y][x] === TILE.pilotWall) out.push({ y: y * T + 14, draw: (c) => see(c, hid(x * T - 3, 22, y * T + 14, 24), () => drawCourtWall(c, x, y, { left: wall(x - 1, y), right: wall(x + 1, y), down: wall(x, y + 1) })) });
    if (!I().gate) out.push({ y: COURT.gate[1] * T + 14, draw: (c) => drawCourtGate(c, ...COURT.gate, rightBirds()) });
    out.push({ y: COURT.cache[1] * T + 12, draw: (c) => drawCache(c, ...COURT.cache, I().cache) });
  }
  if (near(ROOST.x, ROOST.y, 6)) out.push({ y: ROOST.y * T + 14, shadow: { x: ROOST.x * T + 8, y: ROOST.y * T + 14, w: 80, h: 60, a: 1 }, draw: (c) => see(c, hid(ROOST.x * T - 44, 104, ROOST.y * T + 14, 78), () => {
    const { X, Y } = drawFig(c, ROOST.x, ROOST.y);
    FIG.seats.forEach(([a1, b1], i) => bird(c, X + a1, Y + b1, idle(i * 2.3), i % 2 === 0, i % 3 === 1 ? 'lorikeet' : 'parrot', 0));
  }) });
  const [px, py] = CAMP.at;
  if (near(px, py)) out.push({ y: (py + CAMP.h) * T - 3, shadow: I().camp ? { x: px * T + 22, y: (py + CAMP.h) * T - 3, w: 40, h: 34, a: 1 } : undefined, draw: (c) => see(c, I().camp && hid(px * T, 64, (py + CAMP.h) * T - 3, 50), () => drawCamp(c, px, py, I().camp)) });
  return out;
});
// The trail's bird over everything but the trees' own shade: on its perch it calls; in flight it goes in a low arc.
addEntities(() => {
  if (mapNow() !== ID || !G.S?.isle || G.cut) return [];
  const { perches } = routeOf(), at = trail().at, t = now(), to = perches[at];
  if (flight.from) {
    const [x, y] = flight.from, [x2, y2] = to || [x + 9, y - 14], k = Math.min(1, flight.t / TRAIL.fly), X = (x + (x2 - x) * k) * T + 8, Y = (y + (y2 - y) * k) * T + 12;
    return [{ y: Y + 40, draw: (c) => bird(c, X, Y, FLYING[Math.floor(t * 12) % 4], x2 < x, 'scarlet', Math.round(Math.sin(k * Math.PI) * 20)) }];
  }
  if (!to) return [];
  const X = to[0] * T + 8, Y = to[1] * T + 12, beat = t % 2.4;
  return [{ y: Y, shadow: { x: X, y: Y, w: 7, h: 6, a: 0.8 }, draw: (c) => {
    bird(c, X, Y, idle(4), at > 0 && to[0] < perches[at - 1][0], 'scarlet', 0);
    if (beat < 1.1) { const n = Math.round(beat * 8); c.globalAlpha = 1 - beat / 1.1; c.fillStyle = '#fff2c0'; c.fillRect(X + 4, Y - 20 - n, 1, 5); c.fillRect(X + 2, Y - 16 - n, 3, 2); c.fillRect(X + 5, Y - 20 - n, 2, 1); c.globalAlpha = 1; }
  } }];
});
// Once every nut is found she may ride along, wherever you go.
addEntities(() => {
  const S = G.S;
  if (!S?.isle || mapNow() !== S.map || G.cut || G.riding || !withYou()) return [];
  const left = S.dir === 'left', side = S.dir === 'up' ? 5 : S.dir === 'left' ? 3 : S.dir === 'right' ? -3 : 5;
  return [{ y: S.y + (S.dir === 'up' ? -0.1 : 0.2), draw: (c) => bird(c, Math.round(S.x) + side, Math.round(S.y) - 13 - (G.moving && Math.floor(now() * 6) % 2 ? 1 : 0), G.moving ? 0 : idle(1), left || S.dir === 'down', 'parrot', 0) }];
});
// Lit eyes over the shut gate, and the hut's window and lamp after dark.
addLight(({ mapId, minute }) => {
  if (mapId !== ID || !G.S?.isle) return null;
  const { alpha } = lightAt(minute), at = (x, y, r, rgb) => ({ x, y, r, cut: 0.8, flick: 0.15, rate: 5, ph: x % 6.283, glow: { rgb, a: 0.08 + 0.35 * alpha, r: r * 0.8 } });
  return [...(rightBirds() && !I().gate ? [at(COURT.gate[0] * T + 8, COURT.gate[1] * T, 14 + rightBirds() * 7, '255,216,106')] : []),
    ...(I().camp && alpha > 0.05 ? [at(CAMP.at[0] * T + 14, CAMP.at[1] * T + 16, 62, '255,190,110')] : [])];
});
