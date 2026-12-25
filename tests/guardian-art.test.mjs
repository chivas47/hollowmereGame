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
import { slimes, spawnBoss, strikeArea, bodyAt } from '../src/systems/monsters.js';
import { placePlayer } from '../src/systems/world.js';
import { freshFarm } from './setup.mjs';

const BOSSES = Object.keys(MONSTERS).filter((k) => MONSTERS[k].boss), F = GUARDIANS.frames;
const size = (p) => { const b = readFileSync(new URL(`../${p}`, import.meta.url)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };

test('every guardian has a strip of its own, and the sheet is the one its layout was written for', () => {
  assert.deepEqual(Object.keys(GUARDIAN_ART).sort(), [...BOSSES, 'sunlessking'].sort());   // 272: he has no lair of his own to be a boss of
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
    assert.ok(F.strike.includes(frame({ still: GUARDIANS.land / 2 })), `${kind} as it lands`);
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

test('a blow lands on a guardian where it is drawn, and no other creature is wider for it', () => {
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
  assert.equal(bodyAt({ kind: 'beetle', x: 50 }, 10), 50);
  assert.equal(bodyAt({ kind: 'rootgnawer', x: 50 }, 49, 60), 50, 'a stab across its middle');
});

test('a guardian fitted from a painting keeps its painting and recipe, and no older design that would draw over it', () => {
  const at = (p) => new URL(`../${p}`, import.meta.url), dir = 'art/guardians/source/', files = readdirSync(at(dir));
  const kinds = files.filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5));
  assert.ok(kinds.includes('rootgnawer'));
  for (const kind of kinds) {
    const r = JSON.parse(readFileSync(at(`${dir}${kind}.json`), 'utf8'));
    assert.ok(BOSSES.includes(kind) && files.includes(r.picture), `${kind}: its painting`);
    assert.deepEqual(Object.keys(r.cells).sort(), ['gather', 'last', 'open', 'stand', 'strike', 'strike2'], kind);
    assert.ok(!existsSync(at(`tools/sprites/guardians/${kind}.py`)), `${kind}: guardian_draft.py would draw it again`);
  }
});
