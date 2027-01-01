// Roadmap 263: the engine of the guardians' fights (docs/MINES.md, Lairs). It knows no boss by name: each is a module in
// systems/lairs/ registered with systems/lairKit.js, its numbers and words in data/lairs.js. Wherever a boss is spawned
// (systems/monsters.js spawnBoss) its fight starts here: its own attack on its clock, its guard, the pieces of its room
// (their Use, prompts, rest and art), the marks on the ground, the HUD's goal. Nothing is saved: a fight starts over.
import { mapNow } from '../core/game.js';
import { T } from '../core/constants.js';
import { on, emit, changed, notify, retile } from '../core/events.js';
import { addInteraction, addPrompt, addLayer, addEntities, addWorldUpdater } from '../core/registry.js';
import { USE } from '../data/useOrder.js';
import { MAPS } from '../data/maps.js';
import { TILE } from '../data/tiles.js';
import { MONSTERS, CHARGE, noticeOf } from '../data/monsters.js';
import { LAIRS, BACK, ENTER, TURN, atStage } from '../data/lairs.js';
import { slimes, creaturesOn, untouchable } from './monsters.js';
import { occupied } from './world.js';
import { apply, has } from './status/index.js';
import { burst } from './animation.js';
import { casterOf } from './castshadows.js';
import { SEE_THROUGH } from '../data/caveHeight.js';
import { drawPiece, drawMark, drawJet, isChain, drawChainMark, pieceTop } from '../render/lairArt.js';
import { addBossFight } from './bossFights.js';
import { meetBoss } from './bossScenes.js';
import { lairOf, marks, runMarks, runTimers, due, liftAll, hold, nearest, farmersOn, isOpen, ready, spend, dist, mid, setPiece, takePiece, DROP } from './lairKit.js';
import './lairs/index.js';

export const fights = [];
export const fightOn = (map) => fights.find((F) => F.map === map) || null;

// A lair that is part of a map always there keeps its pieces standing, fight or no fight; a mine floor's are set as its
// guardian appears (the floor is built anew every visit).
const placed = {};   // map -> { kind, pieces }
function place(map, kind) {
  const P = LAIRS[kind].piece, pieces = P.at.map(([x, y]) => setPiece(map, P, x, y));
  placed[map] = { kind, pieces };
  return pieces;
}
for (const [kind, L] of Object.entries(LAIRS)) if (L.piece.map) place(L.piece.map, kind);

on('boss:rise', ({ m, map }) => {
  const D = LAIRS[m.kind], home = D?.piece.map || 'mine';
  end((F) => F.map === map);
  if (!D || !lairOf(m.kind)) return;
  const pieces = map !== home ? [] : map === 'mine' ? place(map, m.kind) : placed[map].pieces;   // a boss set anywhere else fights without its room
  for (const p of pieces) p.rest = 0;
  if (map === 'mine' && pieces.length) retile(map, pieces.map((p) => [p.x, p.y]));
  const F = { m, kind: m.kind, map, mood: D.mood, title: D.title, came: false, stage: 1, D: atStage(m.kind, 1), t: 0, next: D.move.first, pieces, homely: map === home, timers: [], own: {}, was: false, opens: 0 };
  fights.push(F); hold(F, ENTER); m.stand = () => {};   // 264: unseen until a farmer is there to see it come in (below)
  changed();
});
// 264: its health passed a mark: the next stage. It gathers itself for a moment, then its attack comes grown.
on('boss:call', ({ m, stage }) => {
  const F = fights.find((o) => o.m === m);
  if (!F) return;
  F.stage = stage; F.D = atStage(F.kind, stage);
  if (!isOpen(F)) {
    if (m.cs && m.cs !== 'dazed') { m.cs = undefined; m.rest = CHARGE.rest; }   // 319: a rush ends there: it stood still and then finished it, with nothing to warn you
    hold(F, TURN); F.next = Math.max(TURN, Math.min(F.next, TURN + 0.6));
  }
  emit('boss:stage', { F, stage }); changed();
});
function end(test) {
  for (const F of fights.filter(test)) { liftAll(F); fights.splice(fights.indexOf(F), 1); for (const p of [...F.pieces]) { if (p.rest > 0 && F.D.piece.loose) takePiece(F.map, F.pieces, p); else p.rest = p.drop = 0; } }
}
// A new floor: heard after monsters.js, so a fight still standing on the mine whose boss is here is this floor's own.
on('mine:floor', () => { end((F) => F.map === 'mine' && !slimes.includes(F.m)); if (!fightOn('mine')) delete placed.mine; });
for (const ev of ['day:start', 'game:reset', 'game:loaded']) on(ev, () => end(() => true));
on('map:changed', () => end((F) => !occupied(F.map)));

const raging = (F) => F.m.hp / F.m.maxHp <= MONSTERS[F.kind].boss.rage;
addWorldUpdater((dt) => {
  for (const F of [...fights]) {
    if (!slimes.includes(F.m)) { end((o) => o === F); changed(); continue; }   // it fell, or the floor was left
    if (!farmersOn(F.map).length) continue;
    if (!F.in) { F.in = true; meetBoss(F); if (!F.came) continue; }   // 264: on the map's first moment, not as it is built: the way in is over. 319: its scene the first time
    const impl = lairOf(F.kind), m = F.m, open = isOpen(F);
    F.t += dt;
    for (const p of [...F.pieces]) {
      if (p.drop > 0) p.drop = Math.max(0, p.drop - dt);
      if (p.rest > 0 && !(p.rest = Math.max(0, p.rest - dt)) && F.D.piece.loose) takePiece(F.map, F.pieces, p);   // 355: one that comes and goes is gone once used
    }
    if (open && (F.left -= dt) > 0 && F.D.piece.binds) for (const o of creaturesOn(F.map)) if (o !== m && !has(o, 'lairopen')) apply(o, 'lairopen', { duration: F.left, source: 'lair' });   // 264: what holds it holds the creatures it called, and any it calls meanwhile
    if (F.was && !open) {   // 264: some reel a moment before they are on their guard for good: time to get clear
      F.was = false; impl.closed?.(F);
      if (F.D.piece.reel) hold(F, F.D.piece.reel);
      F.next = BACK;   // 320: then it answers, always as soon: what was left of the wait when it was thrown open is not waited out again (the clock stands while it is held)
    }
    if (!open && !has(m, 'lairguard')) apply(m, 'lairguard', { source: 'lair' });
    runTimers(F, dt);
    impl.update?.(F, dt);
    if (F.D.piece.flat) for (const f of farmersOn(F.map)) {
      const p = F.pieces.find((q) => ready(q) && q.x === Math.floor(f.x / T) && q.y === Math.floor((f.y - 2) / T));
      if (p && impl.step?.(F, p, f)) spend(F, p);
    }
    const f = nearest(F.map, m.x, m.y);
    if (open || !f || m.cs || m.still > 0 || untouchable(m) || dist(f, m) > noticeOf(F.kind)) continue;
    if (due(F, dt, raging(F))) { m.face = f.x < m.x; impl.attack(F, f); }   // 284: turned to you, whichever way it was walking
  }
  runMarks(dt);
});
on('boss:enter', ({ F }) => { F.came = true; });
on('monster:bump', ({ x, y, map }) => { for (const F of fights) if (F.map === map && Math.hypot(F.m.x - x, F.m.y - y) < 1) lairOf(F.kind).bump?.(F, { x, y }); });
on('monster:slain', (ev) => { for (const F of fights) if (F.map === ev.map && slimes.includes(F.m)) lairOf(F.kind).slain?.(F, ev); });
on('boss:open', ({ x, y }) => { emit('sfx', 'crit'); if (fights.length) burst(x, y - 14, ['#ffe08a', '#fff6d8'], 16, { speed: 70, up: 45, size: 2, life: 0.5, shrink: true }); });

// ---- working a piece ----
const pieceAt = ({ mapId, tx, ty }) => { const F = fightOn(mapId), p = F?.pieces.find((q) => q.x === tx && q.y === ty); return p ? { F, p } : null; };
addInteraction(USE.onTop, (ctx) => {
  if (ctx.tile !== TILE.lairPiece) return false;
  const at = pieceAt(ctx), P = at?.F.D.piece;
  if (!at || !ready(at.p) || (!P.verb && ctx.item === 'sword')) return false;   // spent, or not worked by hand: the press is your weapon's
  if (!P.verb) { notify(P.look); return true; }
  if (lairOf(at.F.kind).use(at.F, at.p)) spend(at.F, at.p);
  return true;
});
addPrompt(USE.onTop, (ctx) => {
  if (ctx.tile !== TILE.lairPiece) return null;
  const at = pieceAt(ctx), P = at?.F.D.piece;
  return at && ready(at.p) && (P.verb || ctx.item !== 'sword') ? `${P.verb || 'Look at'} the ${P.name}` : null;
});
// The HUD's line: what the room is for, and once you have used it, what is new at this stage.
// 295: how you beat it, until you have thrown it open once; then what its stage has new.
addBossFight((map) => { const F = fightOn(map); return F && { m: F.m, unseen: !F.came, stage: F.stage, open: isOpen(F), marks: MONSTERS[F.kind].boss.marks, hint: (F.opens && F.D.hint) || F.D.goal }; });
export const lairStage = (map = mapNow()) => fightOn(map)?.stage || 0;

// ---- drawn ----
// 272: they stand as tall as a room's other furniture, and like it are seen through while they hide a farmer.
const hides = (kind, x, y) => farmersOn(mapNow()).some((f) => Math.abs(f.x - x) < 15 && f.y < y + 5 && f.y > y - pieceTop(kind) + 6);
const readyShare = (P, p) => (P.loose && p.rest > 0 ? 0 : 1 - Math.min(1, p.rest / P.rest));
addEntities(() => {
  const here = placed[mapNow()];
  if (!here) return [];
  const P = LAIRS[here.kind].piece;
  return P.flat ? [] : here.pieces.map((p) => { const { x, y } = mid(p); return { y: y + 5, shadow: casterOf('lairPiece', x, y + 5), draw: (c) => {
    c.save(); if (hides(here.kind, x, y)) c.globalAlpha *= SEE_THROUGH;
    if (p.drop > 0) c.globalAlpha *= 1 - p.drop / DROP;
    drawPiece(c, here.kind, x, y + 6 - 44 * (p.drop || 0) / DROP, readyShare(P, p), performance.now() / 1000, !!fightOn(mapNow())); c.restore();
  } }; });
});
addEntities(() => marks.filter((k) => k.F.map === mapNow() && isChain(k)).map((k) => { const [, y0, , y1] = k.shape.line; return { y: y1 + (y0 > y1 ? 1 : -1), draw: (c) => drawChainMark(c, k) }; }));   // 272: from behind it, or before it
addLayer(8, (c) => {
  const here = placed[mapNow()];
  if (!here) return;
  const P = LAIRS[here.kind].piece, F = fightOn(mapNow());
  if (P.flat) for (const p of here.pieces) { const { x, y } = mid(p); drawPiece(c, here.kind, x, y + 6, readyShare(P, p), 0); }
  if (P.seal) drawMark(c, { shape: { circle: [P.seal.x, P.seal.y, P.seal.r] }, look: 'seal', down: true, t: 1, stay: 1, lit: !!F && here.pieces.some(ready) });
});
addLayer(9, (c) => { for (const k of marks) if (k.F.map === mapNow()) drawMark(c, k); });
addLayer(986, (c) => {   // over the dark: where a blow will land is never hidden by it
  const map = mapNow();
  for (const k of marks) if (k.F.map === map && !k.down) drawMark(c, k, true);
  for (const k of marks) if (k.F.map === map && !isOpen(k.F)) drawJet(c, k);   // 295
});
