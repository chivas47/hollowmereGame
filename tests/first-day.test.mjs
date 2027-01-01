// 433, 434: the first hour of a new farm. A hoe is never stopped for good by whoever stands on the grass, the guide
// points where nobody stands, and the week's story leads the goals.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { T } from '../src/core/constants.js';
import { newState } from '../src/core/state.js';
import { emit, on } from '../src/core/events.js';
import { runInteractions, standing } from '../src/core/registry.js';
import { HOTBAR } from '../src/data/hotbar.js';
import { FIRST_WEEK } from '../src/data/firstweek.js';
import { MAPS } from '../src/data/maps.js';
import { NPCS } from '../src/data/npcs.js';
import { pos } from '../src/systems/pets.js';
import { guideLine } from '../src/systems/guide.js';
import { objectives } from '../src/systems/journal.js';
import { cycleSeed } from '../src/systems/seeds.js';
import '../src/systems/tips.js';
import '../src/systems/farming.js';

function fresh() {
  const S = newState(); S.firstWeek.arrived = true; S.profile = { name: 'Test' };
  Object.assign(S, { map: 'farm', x: 3 * T + 8, y: 4 * T + 12, dir: 'down', slot: HOTBAR.indexOf('hoe'), seedSel: 'turnip' });
  S.pet = { kind: 'cat', name: 'Miso', friend: 0, patDay: 0, bowlDay: 0, hat: null, hats: [] };
  G.S = S; return S;
}
const petOn = (tx, ty) => Object.assign(pos, { x: tx * T + 8, y: ty * T + 12, tx, ty, moving: false });

test('the hoe pats the pet once a day, then tills the grass it sits on', () => {
  const S = fresh(), g = MAPS.farm.grid;
  let t; for (let y = 5; y < g.length && !t; y++) for (let x = 5; x < g[0].length; x++) if (g[y][x] === 'g') { t = { tx: x, ty: y }; break; }
  petOn(t.tx, t.ty);
  const press = () => runInteractions({ ...t, tile: 'g', mapId: 'farm', item: 'hoe' });
  press();
  assert.equal(S.pet.patDay, S.day, 'the first press pats');
  assert.ok(!S.soil[`${t.tx},${t.ty}`]);
  const e = S.energy; press();
  assert.ok(S.energy < e, 'the second swings the hoe at the ground (the soil turns as the blade lands)');
});

test('the guide does not point at the tile the pet sits on', () => {
  const S = fresh(); petOn(0, 0);
  const a = guideLine(S).aim;
  petOn(a.tx, a.ty);
  assert.ok(standing('farm').some((p) => p === pos));
  const b = guideLine(S).aim;
  assert.ok(b && (b.tx !== a.tx || b.ty !== a.ty), 'another tile');
});

test('with the week\'s goal done early, the story comes before a board request; after the first week, behind it', () => {
  const S = fresh(); S.day = 2;
  for (const g of FIRST_WEEK) S.firstWeek.done[g.id] = 1;
  S.quests = [{ id: 1, npc: Object.keys(NPCS)[0], item: 'copper', n: 12, reward: 100, due: 5 }];
  const kinds = () => objectives().map((o) => o.id.split(':')[0]);
  assert.deepEqual(kinds().slice(0, 2), ['story', 'quest']);
  S.firstWeek.over = true;
  assert.deepEqual(kinds().slice(0, 2), ['quest', 'story']);
});

test('a notice about seeds says so, so an older count can give way', () => {
  const S = fresh(); S.seeds = { ...S.seeds, turnip: 3, radish: 2 };
  let about; on('toast', (msg, a) => { if (/^Seeds:/.test(msg)) about = a; });
  cycleSeed();
  assert.equal(about, 'seeds');
});

test('a tip ends with the day', () => {
  fresh(); G.tip = { id: 'late', title: 'Getting late' };
  emit('day:end', {});
  assert.ok(!G.tip);
});
