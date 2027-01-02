// v403 (roadmap 128e): Corvin's bench at the smithy: reforging a piece's affixes and selling carried gear
// (data/affixes.js REFORGE, SELL_*). Every random draw takes a roll function (Math.random unless a test passes one).
import { G } from '../core/game.js';
import { changed, emit } from '../core/events.js';
import { pay } from '../core/purse.js';
import { GEAR_BASES } from '../data/gear.js';
import { RINGS } from '../data/weapons.js';
import { AFFIXES, REFORGE, REFORGE_ALL, SELL_BASE, SELL_RARITY, SALVAGE } from '../data/affixes.js';
import { piece, baseOf, isWorn, removePiece } from './gear.js';
import { rollAffixes, affixFor } from './gearRolls.js';
import { addItem } from './quality.js';

// What reforging costs: { cinder, gold } for one affix (all: REFORGE_ALL times), or null when it has none to reforge.
export function reforgeCost(uid, all = false) {
  const p = piece(uid), c = p && p.affixes.length ? REFORGE[p.rarity] : null;
  return c ? { cinder: c.cinder * (all ? REFORGE_ALL : 1), gold: c.gold * (all ? REFORGE_ALL : 1) } : null;
}
export const canPay = (c) => !!c && (G.S.bag.cinder || 0) >= c.cinder && G.S.gold >= c.gold;
const spend = (c) => { G.S.bag.cinder -= c.cinder; pay(c.gold); };

// One affix (by its place on the piece) drawn anew from the piece's pool: any affix the piece does not already have
// in its other places (it may come back as itself, with a new value). Returns the new affix, or null.
export function reforgeAffix(uid, i, roll = Math.random) {
  const p = piece(uid), b = baseOf(uid), c = reforgeCost(uid);
  if (!p || !p.affixes[i] || !canPay(c)) return null;
  const others = new Set(p.affixes.filter((_, j) => j !== i).map((a) => a.id));
  const pool = Object.keys(AFFIXES).filter((id) => AFFIXES[id].kinds.includes(b.kind) && !others.has(id));
  const id = pool[Math.floor(roll() * pool.length)];
  spend(c);
  p.affixes[i] = affixFor(id, p.level, roll);
  emit('sfx', 'levelup'); changed();
  return p.affixes[i];
}
// Every affix drawn anew at once (as many as the rarity gives).
export function reforgeAll(uid, roll = Math.random) {
  const p = piece(uid), c = reforgeCost(uid, true);
  if (!p || !canPay(c)) return false;
  spend(c);
  p.affixes = rollAffixes(baseOf(uid).kind, p.rarity, p.level, roll);
  emit('sfx', 'levelup'); changed();
  return true;
}

// A carried piece's price at the smithy: its kind's base (a ring, half its Stardew price) and 3g a level, by rarity.
export function sellPrice(uid) {
  const p = piece(uid), b = GEAR_BASES[p?.base];
  if (!b) return 0;
  const base = b.kind === 'ring' ? Math.round(RINGS[b.ring].sell / 2) : SELL_BASE[b.kind] || 50;
  return Math.round(((base + p.level * 3) * (SELL_RARITY[p.rarity] || 1)) / 5) * 5;
}
export function sellPiece(uid) {
  if (!piece(uid) || isWorn(uid)) return 0;
  const n = sellPrice(uid);
  removePiece(uid);
  G.S.gold += n; G.S.earned = (G.S.earned || 0) + n;
  emit('sfx', 'coin'); changed();
  return n;
}

// A carried piece broken down into cinder shards (data/affixes.js SALVAGE, by rarity). Returns how many, or 0.
export function salvage(uid) {
  const p = piece(uid);
  if (!p || isWorn(uid)) return 0;
  const n = SALVAGE[p.rarity] || 1;
  removePiece(uid);
  addItem('cinder', n);
  changed();
  return n;
}
