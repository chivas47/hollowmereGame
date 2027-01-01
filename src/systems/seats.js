// v305 (roadmap 98): sitting on chairs, stools, benches, sofas and armchairs: in the neighbours' cottages, the shops
// and venues, your own house and on the village green (data/seats.js). Use on a seat, or walk into it for a moment,
// sits you down; a step, Use or a tool stands you up where you were. Nothing is saved: your position stays on the
// tile you sat from, so a save while seated loads standing there. 450: each farmer has their own seat; farmer two's
// walking into one is stepped with the rest of their walk (systems/partner.js), by the same rules (stepSeat).
import { G, mapNow, me, lineOf } from '../core/game.js';
import { T } from '../core/constants.js';
import { on, emit, notify } from '../core/events.js';
import { addInteraction, addPrompt, addUpdater } from '../core/registry.js';
import { USE } from '../data/useOrder.js';
import { MAPS } from '../data/maps.js';
import { PIECES, piecesOf } from '../data/interiors.js';
import { FURNITURE } from '../data/furniture.js';
import { SEATS } from '../data/seats.js';
import { facingOf, tileAt, mover } from './world.js';
import { placeKey } from '../core/tilekey.js';

const PIECE = new Set(SEATS.pieces), SHAPE = new Set(SEATS.shapes);

// The seat on a tile: { dir (null: keep facing your way), name, note } or null.
export function seatAt(mapId, tx, ty, placed = G.S?.placed || {}) {
  const t = tileAt(tx, ty, mapId);
  if (SEATS.tiles[t]) return { dir: SEATS.tiles[t], name: 'bench', ...(SEATS.tiles[t] === 'down' ? {} : { side: true }) };
  const plan = MAPS[mapId]?.plan;
  if (plan) {
    const p = piecesOf(plan).find((q) => PIECE.has(q.k) && tx >= q.x && tx < q.x + q.w && ty >= q.y && ty < q.y + q.h);
    if (p) return { dir: p.k === 'stool' ? null : p.dir || 'down', name: PIECES[p.k].name, note: p.note };
  }
  const f = placed[placeKey(mapId, tx, ty)], def = f && FURNITURE[f.kind];
  if (def && SHAPE.has(def.shape)) return { dir: def.shape === 'stool' ? null : SEATS.rot[(f.rot || 0) % 4], name: def.name.toLowerCase() };
  return null;
}

// Where each farmer sits now (seated(): the acting one's): { map, tx, ty, dir, x, y (feet, in pixels), held (the key that sat you is still down) } or null.
const seats = { you: null, p2: null };
export const seated = (who = mover()) => seats[who];
export const seatsTaken = () => Object.values(seats).filter(Boolean);
// How far down the screen a seated farmer sorts: behind a seat's back when facing away.
export const seatDepth = (s) => s.y + (s.dir === 'up' ? SEATS.rise - 6 : 1);
// What a farmer is doing that a seat cares about: their keys, and whether something else has hold of them.
const body = (who) => (who === 'p2' ? { at: G.P2, keys: G.P2.keys, walks: G.P2.moving, rides: G.P2.riding, held: !!lineOf('p2'), busy: G.P2.anim || lineOf('p2') }
  : { at: G.S, keys: G.keys, walks: G.moving, rides: G.riding, held: G.lock, busy: G.anim || lineOf('you') });

export function sit(tx, ty) {
  const S = me(), s = seatAt(S.map, tx, ty), who = mover(), b = body(who);
  if (!s || seats[who] || b.rides || b.held || G.cut) return false;
  const dir = s.dir || S.dir, side = s.side ? (dir === 'right' ? 1 : -1) * SEATS.side : 0;   // v356: forward of a side-on bench's back
  seats[who] = { map: S.map, tx, ty, dir, x: tx * T + T / 2 + side, y: ty * T + 12 + SEATS.drop - (dir === 'up' ? SEATS.rise : 0), held: moving(b.keys) };
  if (who === 'p2') G.P2.moving = false; else G.moving = false;
  if (s.note) notify(s.note);
  emit('sfx', 'place');
  return true;
}
export function stand(who = mover()) { if (!seats[who]) return false; seats[who] = null; return true; }

const moving = (k) => !!(k.up || k.down || k.left || k.right);

// Any Use while seated stands you up (above everything but riding and a line out).
addInteraction(USE.seated, () => stand());
addPrompt(USE.seated, () => (seated() ? 'Stand up' : null));
// Use on a seat sits you. 72: above looking at a piece (venues.js, 71); your own furniture opens its dialog (placeables, 72) first.
addInteraction(USE.fixture, ({ tx, ty, mapId }) => (mapId === mapNow() && !placedSeat(mapId, tx, ty) ? sit(tx, ty) : false));
addPrompt(USE.fixture, ({ tx, ty, mapId }) => (!placedSeat(mapId, tx, ty) && seatAt(mapId, tx, ty) ? 'Sit down' : null));
const placedSeat = (mapId, tx, ty) => !!G.S.placed[placeKey(mapId, tx, ty)];

// Walking into a seat for a beat sits you; a step (once the key that sat you is let go) or anything that moves
// or busies you stands you up.
// One step of it for a farmer: true once they have walked into the seat they face for long enough.
const walk = { you: { push: 0, last: null }, p2: { push: 0, last: null } };
export function stepSeat(who, dt) {
  const b = body(who), p = b.at, w = walk[who], seat = seats[who];
  if (seat) {
    if (seat.held && !moving(b.keys)) seat.held = false;
    if (p.map !== seat.map || b.rides || G.cut || b.busy || (!seat.held && moving(b.keys))) stand(who);
    w.push = 0; w.last = null;
    return false;
  }
  const f = facingOf(p, true), still = w.last && w.last.x === p.x && w.last.y === p.y;
  w.last = { x: p.x, y: p.y };
  w.push = b.walks && still && !b.held && seatAt(p.map, f.tx, f.ty) ? w.push + dt : 0;
  if (w.push < SEATS.push) return false;
  w.push = 0;
  return true;
}
addUpdater((dt) => { if (stepSeat('you', dt)) { const f = facingOf(G.S, true); sit(f.tx, f.ty); } });
on('map:changed', () => stand());
on('day:end', () => { stand('you'); stand('p2'); });
on('partner:left', () => stand('p2'));
