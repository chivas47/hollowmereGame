// Roadmap 209: the valley's hopes (data/hopes.js). A sense of direction that you choose: one morning after the first week
// Tavi shows you what the valley has lost and asks which you would bring back; that one becomes the journal's tracked
// objective, with how far along it is. The morning after one comes true Tavi asks again. Nothing new is saved: the scene is
// in G.S.cutscenes, the choice in G.S.journal.track ('hope:<id>'), progress is read from the save.
import { MAPS } from '../data/maps.js';
import { G, me } from '../core/game.js';
import { on, changed } from '../core/events.js';
import { ITEMS } from '../data/items.js';
import { ROOMS } from '../data/restoration.js';
import { BOAT } from '../data/island.js';
import { GREENHOUSE } from '../data/upgrades.js';
import { HOPES, HOPES_DAY, HOPES_LATER, BOAT_FROM, DOOR_FLOOR, hopesScene } from '../data/hopes.js';
import { BUNDLES } from './restoration.js';
import { playCutscene, seen } from './cutscene.js';
import { fmtGold } from '../core/format.js';

const DONE = {
  wing: (S) => !!S.restore.done,
  boat: (S) => !!S.boatFixed,
  deep: (S) => !!S.cavernOpen,
  greenhouse: (S) => !!S.built.greenhouse,   // ordered counts: there is nothing left to do for it
};
export const hopeDone = (id, S = me()) => DONE[id](S);
export const openHopes = (S = me()) => HOPES.filter((h) => !hopeDone(h.id, S));

const count = (n) => n.toLocaleString('en-GB');
// What a hope is made of: [{ name, have, need, note, gold }]. have never passes need.
const PARTS = {
  wing: (S) => ROOMS.map((r) => {
    const own = S.restore.rooms[r.key], all = S.restore.rival ? 1 : r.bundles.length;
    return { name: r.name, need: all, have: own ? all : S.restore.rival ? 0 : r.bundles.filter((b) => S.restore.bundles[b.key]).length, note: roomOpens(r, S) };
  }),
  boat: (S) => Object.entries(BOAT.repair).map(([k, n]) => ({ name: ITEMS[k].name, need: n, have: Math.min(n, S.bag[k] || 0), note: BOAT_FROM[k] })),
  deep: (S) => [{ name: 'Floors of the Hollow', need: DOOR_FLOOR, have: Math.min(DOOR_FLOOR, S.mineDeepest), note: 'The door is on the last of them.' }],
  greenhouse: (S) => [{ name: 'Gold', need: GREENHOUSE.cost, have: Math.min(GREENHOUSE.cost, S.gold), note: '', gold: true }],
};
export const hopeParts = (id, S = me()) => PARTS[id](S);
export const partText = (p) => (p.gold ? `${fmtGold(p.have)} of ${fmtGold(p.need)}` : `${count(p.have)} of ${count(p.need)}`);

// What restoring a room opens, or '' (Ashgrove's rooms have no planter or bunting).
export const roomOpens = (r, S = me()) => (S.restore.rival && r.looks ? '' : r.opens);

// How far along, in a few words for the HUD: the first part not yet done; for the wing, all its bundles (or rooms).
export function hopeProgress(id, S = me()) {
  if (id === 'wing') return S.restore.rival ? `${Object.keys(S.restore.rooms).length} of ${ROOMS.length} rooms`
    : `${Object.keys(S.restore.bundles).length} of ${Object.keys(BUNDLES).length} bundles`;
  const parts = hopeParts(id, S), p = parts.find((x) => x.have < x.need);
  if (!p) return id === 'deep' ? 'the door is waiting' : 'all you need is in your bag';
  if (id === 'deep') return `floor ${count(p.have)} of ${count(p.need)}`;
  return p.gold ? partText(p) : `${p.name.toLowerCase()} ${partText(p)}`;
}

const idOf = (h) => `hope:${h.id}`;
export const aiming = (id) => G.S.journal.track === `hope:${id}`;
export function aimFor(id) { G.S.journal.track = `hope:${id}`; changed(); }

// The hopes for the journal's objectives: all open ones once Tavi has been, before that only one you aim for.
export function hopeObjectives(S = me()) {
  return openHopes(S).filter((h) => seen('hopes') || aiming(h.id)).sort((a, b) => aiming(b.id) - aiming(a.id)).map((h) => ({
    id: idOf(h), hope: h.id, name: h.name, map: h.map, optional: false, covers: h.covers,
    text: `${h.short}: ${hopeProgress(h.id, S)}`, progress: hopeProgress(h.id, S), how: `${h.gives} ${h.where}` }));
}

// Plays Tavi's scene with the hopes still open. done: the name of the one that came true, for the short visit.
export function askHopes(done = null) {
  const open = openHopes().filter((h) => done || h.id !== 'greenhouse');   // the first visit is about the valley, not the farm
  if (!open.length) return false;
  const choices = [...open, HOPES_LATER];
  return playCutscene(done ? 'hopesNext' : 'hopes', {
    replay: !!done, script: hopesScene(open, choices.map((c) => c.pick), done),
    choose: (i) => { if (open[i]) aimFor(open[i].id); return { who: 'tavi', text: choices[i].answer }; },
  });
}

on('day:start', () => {
  const S = G.S;
  if (!S.firstWeek?.arrived || S.day < HOPES_DAY || MAPS[S.map]?.bed) return;   // 268: not on a morning you wake away from home
  if (!seen('hopes')) { askHopes(); return; }
  // Came true yesterday (the story's log keeps the day): ask what next, unless you are already after something else.
  const h = HOPES.find((x) => S.journal.story[x.id] === S.day - 1);
  if (h && !S.journal.track) askHopes(h.name);
});
