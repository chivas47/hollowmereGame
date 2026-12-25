// Roadmap 266: every guardian has art of its own, a frame for each way it stands, another body for its last stage, and is
// struck where it is drawn. A boss added later fails here until it has its strip (art/README.md, Guardians).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { G } from '../src/core/game.js';
import { MONSTERS } from '../src/data/monsters.js';
import { GUARDIANS } from '../src/data/sprites.js';
import { GUARDIAN_ART, GUARDIAN_SHEET } from '../src/data/guardianSheet.js';
import { guardianPose, headOf, stageOf } from '../src/render/guardianArt.js';
import { slimes, spawnBoss, strikeArea } from '../src/systems/monsters.js';
import { bodyAt } from '../src/systems/bodies.js';
import { placePlayer } from '../src/systems/world.js';
import { runUpdaters } from '../src/core/registry.js';
import { enterMine } from '../src/systems/mine.js';
import { fights } from '../src/systems/lairs.js';
import { freshFarm } from './setup.mjs';

const BOSSES = Object.keys(MONSTERS).filter((k) => MONSTERS[k].boss), F = GUARDIANS.frames;
const size = (p) => { const b = readFileSync(new URL(`../${p}`, import.meta.url)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };

test('every guardian has a strip of its own, and the sheet is the one its layout was written for', () => {
  assert.deepEqual(Object.keys(GUARDIAN_ART).sort(), [...BOSSES, 'sunlessking'].sort());   // 279: he has no lair of his own to be a boss of
  for (const k of Object.keys(GUARDIAN_ART)) assert.deepEqual(size(`art/guardians/${k}.png`), [GUARDIANS.w * GUARDIANS.columns, GUARDIANS.h * GUARDIANS.rows], k);
  assert.deepEqual(size('assets/sprites/guardians.png'), GUARDIAN_SHEET.slice(1));
  assert.equal(new Set(Object.values(GUARDIAN_ART).map((a) => a.row)).size, BOSSES.length + 1);
  for (const f of Object.values(F).flat()) assert.ok(f < GUARDIANS.columns);
});

test('a guardian shows what it is doing: gathering, striking, thrown open', () => {
  for (const kind of BOSSES) {
    const m = { kind, hop: 0, marks: [...MONSTERS[kind].boss.marks] }, frame = (o, s) => guardianPose({ ...m, ...o }, s).frame;
    assert.ok(F.step.includes(frame({})), `${kind} at ease`);
    assert.equal(frame({ still: 1 }), F.gather, `${kind} rooted at its attack`);
    assert.equal(F.strike.includes(frame({ still: GUARDIANS.land / 2 })), MONSTERS[kind].move !== 'hop', `${kind} as it lands (one that leaps shows it by its leap, below, and not as it comes round)`);
    assert.equal(frame({ still: 0.1, stand: () => {} }), F.gather, `${kind} crying out as it comes in`);
    assert.equal(frame({ cs: 'windup' }), F.gather);
    assert.ok(F.strike.includes(frame({ cs: 'charge' })) && F.strike.includes(frame({ lift: 5 })));
    assert.equal(frame({ still: 1 }, { open: true }), F.open, `${kind} thrown open, whatever it was doing`);
    assert.ok(guardianPose(m, { open: true }).light < guardianPose(m).light, 'its light gutters');
    for (const open of [false, true]) assert.ok(headOf(m, open) > 0 && headOf(m, open) <= GUARDIANS.foot, `${kind}: its bar hangs over it`);
  }
});

test('its light grows with the stages', () => {
  const kind = 'emberwyrm', at = (marks) => ({ kind, hop: 0, marks });
  assert.deepEqual([[0.66, 0.33], [0.33], []].map((k) => stageOf(at(k))), [1, 2, 3]);
  const [a, b, c] = [[0.66, 0.33], [0.33], []].map((k) => guardianPose(at(k)).light);
  assert.ok(a < b && b < c);
});

test('a blow lands on a guardian where it is drawn', () => {
  for (const kind of BOSSES) {
    freshFarm(); placePlayer('farm', 12, 9, 'right'); slimes.length = 0;
    const m = spawnBoss('farm', kind, 16, 9), [front, back] = GUARDIAN_ART[kind].body;
    G.S.y = m.y;
    const r = Math.random; Math.random = () => 0.99;
    try {
      for (const face of [true, false]) for (const side of [-1, 1]) {   // 270: facing left or right, struck from the left and the right
        const b = (side < 0) === face ? front : back, hp = m.hp, how = `${kind}, facing ${face ? 'left' : 'right'}, from the ${side < 0 ? 'left' : 'right'}`;
        assert.ok(b > 0 && b <= GUARDIANS.w / 2, `${kind} has a body`);
        m.face = face; m.hurt = 0; G.S.x = m.x + side * (b + 30);
        assert.equal(strikeArea(m.x + side * (b + 20), m.y - 4, 16, 1), 0, `${how}: short of it`); assert.equal(m.hp, hp);
        assert.equal(strikeArea(m.x + side * (b + 12), m.y - 4, 16, 1), 1, `${how}: its flank`); assert.ok(m.hp < hp);
      }
    } finally { Math.random = r; }
  }
  assert.equal(bodyAt({ kind: 'rootgnawer', x: 50 }, 49, 60), 50, 'a stab across its middle');
});

test('a guardian fitted from a painting keeps its painting and recipe, and no older design that would draw over it', () => {
  const at = (p) => new URL(`../${p}`, import.meta.url), dir = 'art/guardians/source/', files = readdirSync(at(dir));
  const kinds = files.filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5));
  assert.ok(['rootgnawer', 'mossmother', 'prismgolem', 'rimehorn', 'boneabbot', 'emberwyrm', 'tombking', 'thornback', 'gravewarden', 'drownedregent'].every((k) => kinds.includes(k)));
  for (const kind of kinds) {
    const r = JSON.parse(readFileSync(at(`${dir}${kind}.json`), 'utf8'));
    assert.ok(BOSSES.includes(kind) && files.includes(r.picture), `${kind}: its painting`);
    assert.deepEqual(Object.keys(r.cells).sort(), ['gather', 'last', 'open', 'stand', 'strike', 'strike2'], kind);
    assert.ok(!existsSync(at(`tools/sprites/guardians/${kind}.py`)), `${kind}: guardian_draft.py would draw it again`);
  }
});

test('a leap is one leap: down, up, flat where she lands, and always toward you (284)', () => {
  const kind = 'mossmother', at = (leap, more = {}) => guardianPose({ kind, hop: 0.13, marks: [], leap, ...more }).frame;
  assert.deepEqual([at(0), at(0.05), at(0.3, { lift: 20 }), at(0.9, { lift: 9 }), at(1, { still: 0.4 }), at(1, { still: 0.1 })], [F.gather, F.gather, F.strike[0], F.strike[0], F.strike[1], F.strike[1]]);
  assert.equal(guardianPose({ kind, hop: 0, marks: [], leap: 0.5 }, { open: true }).frame, F.open, 'thrown open in the air');
  freshFarm(); G.paused = false; G.cut = null; G.P2 = null; G.S.cutscenes = new Proxy({}, { get: () => 1, has: () => true });
  enterMine(40, 'hollow'); G.cut = null; G.S.hp = G.S.maxHp = 1e6;
  const L = fights[0], m = L.m; m.hp = m.maxHp * 0.3; m.marks = [];
  const frames = new Set(); let leaps = 0, was;
  for (let t = 0; t < 40; t += 1 / 60) {
    G.cut = null; runUpdaters(1 / 60);
    if (m.leap === 0) { leaps++; assert.equal(m.face, G.S.x < m.x, 'she faces where she leaps'); }
    if (m.leap !== undefined) frames.add(guardianPose(m).frame);
    if (was === 1 && m.leap === undefined) { assert.ok(!(m.still > 0)); G.S.x = m.x + (leaps % 2 ? 50 : -50); }   // the other side of her each time
    was = m.leap;
  }
  assert.ok(leaps >= 3, `${leaps} leaps`); assert.deepEqual([...frames].sort(), [F.gather, ...F.strike].sort());
});
