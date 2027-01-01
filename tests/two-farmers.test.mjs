// Roadmap 447, 448, 450 and 451: what is each farmer's own in two-player, past the first day. What a player would notice
// breaking: farmer two's hat on your head, their catch ending your line, you sitting down when they do, an egg hunt lost
// because they started it, a festival's lift spent by whoever came first, farmer two left in the closed maze or moved to
// your side after a night awake.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { G, lineOf, setLine } from '../src/core/game.js';
import { T } from '../src/core/constants.js';
import { emit, on } from '../src/core/events.js';
import { runUpdaters } from '../src/core/registry.js';
import { newState, merge } from '../src/core/state.js';
import { MAPS } from '../src/data/maps.js';
import { DEFAULT_PROFILE } from '../src/data/profile.js';
import { festivalOn } from '../src/data/festivals.js';
import { dateParts } from '../src/core/time.js';
import { join, leave, asThem, partnerSlot } from '../src/systems/partner.js';
import { placePlayer, bedOf } from '../src/systems/world.js';
import { wear, adorn } from '../src/systems/clothing.js';
import { saveOutfit, setSeasonOutfit } from '../src/systems/outfits.js';
import { seatAt, sit, seated, seatsTaken } from '../src/systems/seats.js';
import { keepLook } from '../src/systems/salon.js';
import { hunt, startHunt, endHunt, festivalToday, entry, enterMaze, festivalOpen } from '../src/systems/festivals.js';
import { festivalCheck } from '../src/systems/restore.js';
import { enterMine } from '../src/systems/mine.js';
import { sleep } from '../src/systems/days.js';
import '../src/systems/fishing.js';
import { freshFarm } from './setup.mjs';

const at = (who, map, x, y, dir = 'down') => Object.assign(who, { map, x: x * T + 8, y: y * T + 12, dir });
const dayOf = (kind) => { for (let d = 1; d < 113; d++) if (festivalOn(dateParts(d))?.kind === kind) return d; throw new Error(kind); };
let said = []; on('ui:message', (m) => said.push([G.partnerActing ? 'p2' : 'you', m.title]));
const start = (fields) => {
  freshFarm(fields); G.S.profile = structuredClone(DEFAULT_PROFILE); G.S.firstWeek.arrived = true; G.S.partner.picked = true;
  emit('game:loaded'); G.keys = {}; G.lock = false; G.cut = null; G.riding = false; placePlayer('farm', 20, 15, 'down'); join(); said = [];
};
beforeEach(() => { leave(); setLine('you', null); start(); });

test('447: what farmer two puts on is theirs, from the clothes you share', () => {
  G.S.wardrobe.cap = true;
  const yours = JSON.stringify(G.S.outfit), look = JSON.stringify(G.S.profile.look);
  asThem(() => { wear('hat', 'cap'); adorn('glasses', 'sun'); });
  assert.equal(G.S.partner.outfit.hat, 'cap'); assert.equal(G.S.partner.look.glasses, 'sun');
  assert.equal(JSON.stringify(G.S.outfit), yours); assert.equal(JSON.stringify(G.S.profile.look), look);
  wear('hat', 'straw');
  assert.equal(G.S.partner.outfit.hat, 'cap');
  const back = merge(JSON.parse(JSON.stringify(G.S)));
  assert.deepEqual([back.outfit.hat, back.partner.outfit.hat], ['straw', 'cap'], 'and both survive a save');
});

test('447: a save from before gives farmer two their look alone, and you keep your clothes', () => {
  const s = newState(); s.outfit.hat = 'straw'; for (const k of ['outfit', 'outfits', 'seasonOutfits']) delete s.partner[k];
  const back = merge(JSON.parse(JSON.stringify(s)));
  assert.equal(back.outfit.hat, 'straw'); assert.ok(Object.values(back.partner.outfit).every((k) => k === null));
});

test('447: each has their own saved outfits and seasons, farmer two also while away', () => {
  G.S.wardrobe.cap = true;
  asThem(() => { wear('hat', 'cap'); saveOutfit(0, 'Theirs'); setSeasonOutfit('Summer', 0); wear('hat', null); });
  assert.equal(G.S.outfits[0], null);
  leave(); const mine = G.S.outfit.hat, looks = JSON.stringify(G.S.profile.look);
  emit('season:changed', { from: 'Spring', to: 'Summer' });
  assert.equal(G.S.partner.outfit.hat, 'cap'); assert.equal(G.S.outfit.hat, mine); assert.equal(JSON.stringify(G.S.profile.look), looks);
});

test('447: Esme\'s mirror changes whoever looks in it', () => {
  G.S.gold = 99999; const look = { ...G.S.partner.look, hair: '#ffffff' }, mine = G.S.profile.look.hair;
  asThem(() => assert.equal(keepLook(G.S, look), 'done'));
  assert.equal(G.S.partner.look.hair, '#ffffff'); assert.equal(G.S.profile.look.hair, mine);
});

test('448: farmer two starts the egg hunt with you elsewhere, and both pick up eggs', () => {
  start({ day: dayOf('hunt'), time: 11 * 60 }); placePlayer('farm', 20, 15, 'down'); at(G.P2, 'village', 13, 13);
  assert.ok(asThemGet(() => startHunt()));
  runUpdaters(0.1); assert.equal(hunt.on, true, 'it goes on without you');
  const take = (who) => { const e = hunt.eggs[0]; at(who, 'village', e.x, e.y); G.keys = {}; runUpdaters(0.01); };
  take(G.P2); assert.equal(hunt.found, 1);
  take(G.S); assert.ok(hunt.found >= 2, 'you join in and the count is one');
  hunt.found = festivalToday().hunt.need; endHunt();
  assert.equal(entry(festivalToday()).won, true); assert.deepEqual(said.map(([w]) => w).sort(), ['p2', 'you'], 'each of you hears it');
});

test('448: the hunt ends when the last of you leaves the village', () => {
  start({ day: dayOf('hunt'), time: 11 * 60 }); placePlayer('village', 13, 13, 'down'); at(G.P2, 'village', 14, 13); startHunt();
  placePlayer('farm', 20, 15, 'down'); runUpdaters(0.01); assert.equal(hunt.on, true);
  at(G.P2, 'farm', 21, 15); runUpdaters(0.01); assert.equal(hunt.on, false);
});

test('448: the maze lets farmer two out when it shuts', () => {
  start({ day: dayOf('maze'), time: 22 * 60 }); at(G.P2, 'village', 13, 13);
  assert.ok(festivalOpen()); asThem(() => enterMaze()); assert.equal(G.P2.map, 'maze');
  G.S.time = 25 * 60 + 50; assert.ok(!festivalOpen()); runUpdaters(0.01);
  assert.equal(G.P2.map, 'village'); assert.equal(G.S.map, 'farm', 'you stay where you are');
});

test('448: each of you gets a festival\'s lift, whoever comes first', () => {
  start({ day: dayOf('contest'), time: 11 * 60 }); G.S.sanity.v = 30; G.S.partner.sanity.v = 30;
  asThem(() => { placePlayer('village', 13, 13, 'down'); emit('map:changed', 'village'); });
  assert.deepEqual([G.S.sanity.v, G.S.partner.sanity.v], [30, 100]);
  placePlayer('village', 12, 13, 'down'); festivalCheck(); assert.equal(G.S.sanity.v, 100);
});

test('450: a new mine floor brings in the lines of both, and your line stays when they go elsewhere', () => {
  const line = () => ({ phase: 'wait', t: 99, tx: 1, ty: 1 });
  setLine('you', line()); G.lock = true; setLine('p2', line());
  asThem(() => emit('map:changed', 'beach'));
  assert.ok(lineOf('you')); assert.equal(lineOf('p2'), null); assert.equal(G.lock, true);
  setLine('p2', line()); enterMine(1); G.P2.map = 'mine'; setLine('you', line()); setLine('p2', line()); G.lock = true; enterMine(2);
  assert.equal(lineOf('you'), null); assert.equal(lineOf('p2'), null); assert.equal(G.lock, false);
});

test('450: farmer two sits alone: you stay on your feet, and your step leaves them seated', () => {
  const g = MAPS.village.grid; let s = null; g.forEach((r, y) => r.forEach((_, x) => { if (!s && seatAt('village', x, y)) s = [x, y]; }));
  placePlayer('village', s[0] + 1, s[1] + 2, 'down'); at(G.P2, 'village', s[0], s[1] + 1, 'up');
  asThem(() => assert.ok(sit(...s)));
  assert.equal(seated('you'), null); assert.ok(seated('p2')); assert.equal(seatsTaken().length, 1);
  G.keys = { right: true }; runUpdaters(0.02); assert.ok(seated('p2'));
  G.keys = {}; G.P2.keys = { left: true }; runUpdaters(0.02); assert.equal(seated('p2'), null);
});

test('451: up all night, farmer two stays where they were; after a sleep they wake beside you', () => {
  placePlayer('village', 13, 13, 'down'); at(G.P2, 'farm', 20, 15);
  sleep(false, { awake: true });
  assert.deepEqual([G.S.map, G.P2.map, Math.floor(G.P2.x / T)], ['village', 'farm', 20]);
  G.P2.map = 'mine'; sleep(false, { awake: true }); assert.equal(G.P2.map, 'house', 'the mine is made anew: home');
  at(G.P2, 'farm', 20, 15); sleep(false); assert.equal(G.P2.map, 'house');
});

test('451: in bed, what farmer two holds does not change, and the bed is the one they face', () => {
  let bed = null; MAPS.house.grid.forEach((r, y) => r.forEach((t, x) => { if (!bed && bedOf({ map: 'house', x: (x + 1) * T + 8, y: y * T + 12, dir: 'left' })) bed = [x, y]; }));
  assert.ok(bed); at(G.P2, 'house', bed[0] + 1, bed[1] + 1, 'left');
  assert.deepEqual(bedOf(G.P2), { x: bed[0], y: bed[1] });
  G.P2.slot = 2; G.bed.p2 = true; partnerSlot(1); assert.equal(G.P2.slot, 2);
  G.bed.p2 = false; partnerSlot(1); assert.equal(G.P2.slot, 3);
});
function asThemGet(fn) { let out; asThem(() => { out = fn(); }); return out; }
