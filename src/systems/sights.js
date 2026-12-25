// 205: looking round the town (data/sights.js, data/scenery.js PROP_WORDS). Every bush, barrel and flower pot in the
// village and the town says something when looked at; in the town one of them hides a small find each day, the sights
// (systems/vignettes.js) are counted as you read them, and Pip's papers lead from one to the next.
import { G, mapNow } from '../core/game.js';
import { T } from '../core/constants.js';
import { on, emit, notify, changed } from '../core/events.js';
import { addInteraction, addPrompt, addLayer } from '../core/registry.js';
import { USE } from '../data/useOrder.js';
import { today } from '../core/time.js';
import { MAPS } from '../data/maps.js';
import { PROPS, PROP_TILES, PROP_WORDS, PROP_NOTES } from '../data/scenery.js';
import { SIGHTS, SIGHTS_DONE, TRAIL, TREASURE, FINDS, HIDES, GLINT_EVERY, BOWLS } from '../data/sights.js';
import { rng } from '../render/pixel.js';
import { play as playCurio } from '../render/curios.js';
import { nightRandom } from './surprises.js';
import { addItem } from './quality.js';
import { facing } from './world.js';

const KIND = Object.fromEntries(Object.entries(PROP_TILES).map(([k, t]) => [t, k]));
const give = (what) => { for (const [k, n] of Object.entries(what)) addItem(k, n); };

// What the prop at a tile says: its own note, else one of its kind's lines for the season, always the same one there.
export function propWords(mapId, x, y, season = today().season) {
  const words = PROP_WORDS[KIND[MAPS[mapId]?.grid[y]?.[x]]];
  if (!words || !(mapId in PROP_NOTES || mapId === 'village')) return null;
  const list = [...(words[season] || []), ...(season === 'Winter' && words.Winter ? [] : words.any)];
  return PROP_NOTES[mapId]?.[`${x},${y}`] || list[(x * 7 + y * 13) % list.length];
}

// Today's hiding place and what is there, from the farm and the day: the same after a reload.
const spots = PROPS[SIGHTS.map].filter(([kind]) => HIDES.includes(kind));
export function findToday(day = G.S.day) {
  const R = rng(Math.floor(nightRandom(day)() * 1e9) + 205);
  const [, x, y] = spots[Math.floor(R() * spots.length)];
  let roll = R() * FINDS.reduce((n, [w]) => n + w, 0);
  const [, what, text] = FINDS.find(([w]) => (roll -= w) < 0) || FINDS[0];
  return { x, y, what, text };
}
const findLeft = () => G.S.sights.find !== G.S.day;
export function takeFind() {
  if (!findLeft()) return null;
  const f = findToday();
  G.S.sights.find = G.S.day;
  if (f.what.gold) { G.S.gold += f.what.gold; emit('sfx', 'coin'); } else { give({ [f.what.item]: 1 }); emit('sfx', 'pickup'); }
  changed();
  return f;
}

// Below everything that opens or talks (ownUse), above tools (mineRock and under). Only the tile right in front answers, so a
// prop never takes a press meant for something beside it (systems/reach.js).
addInteraction(USE.scenery, ({ tx, ty, mapId }) => {
  const text = propWords(mapId, tx, ty);
  if (!text) return false;
  const f = mapId === SIGHTS.map && findLeft() ? findToday() : null;
  notify(f && f.x === tx && f.y === ty ? takeFind().text : text);
  return true;
});
addPrompt(USE.scenery, ({ tx, ty, mapId }) => {
  if (!propWords(mapId, tx, ty)) return null;
  const f = facing();
  return f.tx === tx && f.ty === ty ? 'Look' : null;
});

// A glint on the prop with today's find, a moment every few seconds.
addLayer(60, (c) => {
  if (mapNow() !== SIGHTS.map || !findLeft()) return;
  const t = (performance.now() / 1000) % GLINT_EVERY;
  if (t > 0.5) return;
  const { x, y } = findToday(), X = x * T + 11, Y = y * T + 5, n = t < 0.12 || t > 0.38 ? 1 : 2;
  c.fillStyle = '#fff6c8';
  c.fillRect(X - n, Y, n * 2 + 1, 1); c.fillRect(X, Y - n, 1, n * 2 + 1);
  c.fillStyle = '#ffffff'; c.fillRect(X, Y, 1, 1);
});

on('sight:read', ({ v, mapId, say }) => {
  const S = G.S.sights;
  if (v.does === 'sway') { playCurio(v.art); emit('sfx', 'brush'); }
  if (v.does === 'tune') { playCurio(v.art); emit('sfx', 'chime'); }
  if (v.does === 'bowl') { const n = Math.floor(Math.random() * 10); playCurio(v.art, n); emit('sfx', 'place'); say(BOWLS[n]); }
  if (mapId !== SIGHTS.map) return;   // the island counts its own (systems/isle.js)
  // Pip's papers: the next one is only where the last one said
  const step = TRAIL[S.trail];
  if (step?.at === v.art) {
    S.trail++;
    say(step.clue);
    if (S.trail === TRAIL.length) { give(TREASURE); emit('sfx', 'levelup'); } else emit('sfx', 'pickup');
  } else if (v.art === TRAIL[0].at && S.trail > 0 && S.trail < TRAIL.length) say(`You read Pip's last paper again. ${TRAIL[S.trail - 1].clue}`);
  if (!S.seen.includes(v.art)) {
    S.seen.push(v.art);
    say(`(Town sights: ${S.seen.length} of ${SIGHTS.ids.length}.)`);
    if (S.seen.length === SIGHTS.ids.length) { give(SIGHTS.reward); emit('sfx', 'levelup'); say(SIGHTS_DONE); }
  }
  changed();
});
