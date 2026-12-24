// Shared test setup: a fresh farm in G.S, as a new game starts. Game modules load in Node as they
// do for tools/balance.mjs, so tests run the real code with no browser and no mocks.
import { G } from '../src/core/game.js';
import { newState } from '../src/core/state.js';
import { dropCutscenes } from '../src/systems/cutscene.js';
import { giveGear, equip, unequip, firstOf } from '../src/systems/gear.js';
import { settle, dropLandings } from '../src/core/landing.js';

// v398 (roadmap 128a): tests may still describe a farmer the plain way, { weapons, weapon, rings, trinket }: the
// pieces are made as gear and worn (systems/gear.js), as a player would.
export function freshFarm(fields = {}) {
  dropCutscenes();   // no scene left playing from the last test: one holds the world still (core/registry.js)
  dropLandings();    // nor a tool swing's outcome from it (core/landing.js)
  const { weapons = [], weapon = null, rings = [], trinket = null, ...rest } = fields;
  G.S = Object.assign(newState(), rest);
  for (const k of new Set([...weapons, ...(weapon ? [weapon] : [])])) if (!firstOf(k)) giveGear(k);
  if (weapon) wield(weapon);
  wearRings(...rings.filter(Boolean));
  if (trinket) equip(giveGear(trinket), 'trinket');
  return G.S;
}
// Holds this weapon in the main hand (made if the farmer has none).
export function wield(key) { equip(firstOf(key) || giveGear(key), 'mainHand'); return G.S; }
// Wears these rings (made as needed), and only these.
export function wearRings(...keys) {
  unequip('ring1'); unequip('ring2');
  keys.forEach((k, i) => equip(firstOf(k, true) || giveGear(k), i ? 'ring2' : 'ring1'));
  return G.S;
}

// v425: a tool's outcome waits for the tool to land (core/landing.js). landed(r) lands your swing now, as the
// frames up to contact would, and passes r through: landed(runInteractions(...)).
export function landed(r) { settle('you'); return r; }

// Replaces Math.random with a fixed list of rolls for one call, then restores it.
export function withRolls(rolls, fn) {
  const real = Math.random;
  let i = 0;
  Math.random = () => rolls[i++];
  try { return fn(); } finally { Math.random = real; }
}

// 239: every roll the same for one call: luck(0, ...) is the best of luck where low rolls win, luck(0.999, ...) none.
export function luck(roll, fn) {
  const real = Math.random;
  Math.random = () => roll;
  try { return fn(); } finally { Math.random = real; }
}

// What the game told the player during fn, and what came of it: { said: [...], got }.
import { on } from '../src/core/events.js';
let ears = null;
on('toast', (msg) => ears?.push(msg));
export function hear(fn) { ears = []; try { const got = fn(); return { said: ears, got }; } finally { ears = null; } }
