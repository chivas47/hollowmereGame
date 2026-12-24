// 241: every neighbour is somebody: a personality of their own (data/personality.js), a round nobody else walks
// (data/schedules.js), words nobody else says; and your farm is yours: a caller stops half an hour on the lane and goes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { dateParts } from '../src/core/time.js';
import { festivalOn } from '../src/data/festivals.js';
import { emit } from '../src/core/events.js';
import { runUpdaters } from '../src/core/registry.js';
import { NPCS, RAIN_LINES } from '../src/data/npcs.js';
import { MAPS, SOLID } from '../src/data/maps.js';
import { TILE } from '../src/data/tiles.js';
import { MOODS } from '../src/data/moods.js';
import { PERSONALITY, MANNERS, NOTED, bearing } from '../src/data/personality.js';
import { VOICES, voiceLines } from '../src/data/voices.js';
import { CALLS, CALL_MINUTES, callOf, scheduleFor } from '../src/data/schedules.js';
import { NPCRT } from '../src/systems/npcs.js';
import { moodOf } from '../src/systems/moods.js';
import { noticeFor } from '../src/systems/conversations.js';
import { sociable } from '../src/systems/neighbourTalk.js';
import { nextHop } from '../src/systems/routes.js';
import { tileOf } from '../src/systems/world.js';
import { freshFarm } from './setup.mjs';

const WEEKS = 4 * 7, days = Array.from({ length: WEEKS }, (_, i) => i + 1);

test('every neighbour has a personality, whole, and no two are described alike', () => {
  assert.deepEqual(Object.keys(PERSONALITY).sort(), NPCS.map((n) => n.id).sort());
  for (const [id, p] of Object.entries(PERSONALITY)) {
    assert.ok(p.word && MANNERS.includes(p.manner), id);
    assert.ok(p.pace >= 0.8 && p.pace <= 1.3 && p.pause[0] > 0 && p.pause[1] > p.pause[0], `${id} moves`);
    assert.ok(p.sit >= 0 && p.sit <= 1 && p.chat >= 0 && p.chat <= 1, `${id} odds`);
    assert.ok(p.bright.length >= 2 && p.low.length >= 2 && p.tired, `${id} has words for a mood`);
    for (const k of Object.keys(p.lean)) assert.ok(MOODS[k], `${id} leans ${k}`);
  }
  assert.equal(new Set(Object.values(PERSONALITY).map((p) => p.word)).size, NPCS.length);
  const bearings = NPCS.map((n) => { const b = bearing(n.id); return `${b.manner} ${b.pace} ${b.pause} ${b.sit} ${b.chat}`; });
  assert.equal(new Set(bearings).size, NPCS.length, 'nor do two carry themselves alike');
});

test('mood lines are their own: no two people share one, with each other or with the lines they already have', () => {
  const said = new Map();
  for (const n of NPCS) {
    const p = PERSONALITY[n.id];
    for (const l of [...n.lines.flat(), ...voiceLines(VOICES[n.id]), RAIN_LINES[n.id], ...p.bright, ...p.low, p.tired, p.wild].filter(Boolean)) {
      assert.ok(!said.has(l) || said.get(l) === n.id, `${n.id} and ${said.get(l)}: ${l}`); said.set(l, n.id);
      assert.ok(!l.includes('\u2014'), l);
    }
  }
  const lines = new Map();
  for (const n of NPCS) for (let day = 2; day < 112; day++) for (const hour of [9, 14]) {
    const m = moodOf(n, { day, weather: 'sun', last: 'sun', hour });
    if (m.line) { assert.ok(!lines.has(m.line) || lines.get(m.line) === n.id, `${n.id} and ${lines.get(m.line)}: ${m.line}`); lines.set(m.line, n.id); }
  }
});

test('how you look is remarked on in their own manner', () => {
  for (const m of MANNERS) for (const k of ['soaked', 'tired', 'early', 'late']) assert.ok(NOTED[m][k].length >= 2, `${m} ${k}`);
  const heard = (id) => new Set(days.map((d) => noticeFor(NPCS.find((n) => n.id === id), d, { tired: true })?.line).filter(Boolean));
  assert.ok([...heard('pip')].every((l) => NOTED.lively.tired.includes(l)) && heard('pip').size, 'Pip');
  assert.ok([...heard('maren')].every((l) => NOTED.proper.tired.includes(l)) && heard('maren').size, 'Maren');
});

test('the shy stop to talk less than the sociable', () => {
  assert.ok(sociable('juno', 'hob') > sociable('juno', 'thorne') && sociable('juno', 'thorne') > sociable('lamp', 'thorne'));
});

test('everyone has a round of their own, and nobody else walks it', () => {
  const owner = new Map();
  for (const n of NPCS) {
    let has = false;
    for (const day of days) for (const b of scheduleFor(n, day)) {
      if (b.stay || b.with) continue;
      has = true;
      for (const [x, y] of b.path) assert.ok(!SOLID.has(MAPS[b.map].grid[y][x]), `${n.id}: ${b.map} ${x},${y} is solid`);
      const key = `${b.map} ${[...new Set(b.path.map(String))].sort().join(' ')}`;
      assert.ok(!owner.has(key) || owner.get(key) === n.id, `${n.id} and ${owner.get(key)} share ${key}`);
      owner.set(key, n.id);
    }
    assert.ok(has, `${n.id} never walks anywhere`);
  }
});

test('each has something to say about a place on their own round or at their work', () => {
  for (const n of NPCS) {
    const places = Object.entries(VOICES[n.id].places || {}), been = new Set(days.flatMap((d) => scheduleFor(n, d).map((b) => b.map)));
    assert.ok(places.some(([map]) => been.has(map)), n.id);
    for (const [map, lines] of places) { assert.ok(MAPS[map], `${n.id} ${map}`); assert.ok(lines.length >= 2, `${n.id} ${map}`); }
  }
  for (const id of Object.keys(CALLS)) assert.ok(VOICES[id].places.farm?.length, `${id} says why they have called`);
});

test('callers: half an hour on the lane, one at a time, never in front of anything you use, none on a Sunday', () => {
  const top = MAPS.farm.grid;
  for (let wd = 0; wd < 7; wd++) {
    const calls = Object.keys(CALLS).map((id) => callOf(id, wd)).filter(Boolean).sort((a, b) => a.from - b.from);
    if (wd === 6) assert.equal(calls.length, 0);
    for (let i = 1; i < calls.length; i++) assert.ok(calls[i].from >= calls[i - 1].to + 60, `day ${wd}`);
  }
  for (const [id, c] of Object.entries(CALLS)) {
    const [x, y] = c.at;
    assert.equal(top[y][x], TILE.path, `${id} stands on the lane`);
    assert.ok(![TILE.houseDoor, TILE.shippingBin, TILE.well, TILE.workbench, TILE.petBowl].includes(top[y - 1][x]) && top[y + 1][x] !== TILE.petBowl, `${id} is in the way`);
  }
  for (const n of NPCS) for (const day of days) {
    const farm = scheduleFor(n, day).filter((b) => b.map === 'farm');
    assert.ok(farm.every((b) => b.to - b.from === CALL_MINUTES && b.stay), `${n.id} day ${day}`);
  }
});

test('the road goes round your farm between the village, the Wilds and the forest', () => {
  for (const [a, b] of [['village', 'wilds'], ['wilds', 'village'], ['village', 'forest'], ['forest', 'village'], ['wilds', 'forest'], ['forest', 'wilds']]) {
    const hop = nextHop(a, b);
    assert.equal(hop.to, b, `${a} to ${b}`);
    const [x, y] = hop.arrive; assert.ok(!SOLID.has(MAPS[b].grid[y][x]), `${a} to ${b} arrives on open ground`);
  }
  assert.notEqual(nextHop('farm', 'forest').to, 'forest', 'a caller does not leave across your field');
});

test('a week on the farm, walked: nobody steps off the lane, and nobody is there more than 45 minutes a day', () => {
  freshFarm(); emit('game:loaded'); Object.assign(G.S, { x: 12 * 16 + 8, y: 9 * 16 + 12 });   // in the field, not on the lane for them to step round
  const off = new Set(), long = []; let came = 0;
  for (let day = 15; day <= 21; day++) {
    if (festivalOn(dateParts(day))) continue;
    Object.assign(G.S, { day, weather: 'sun', lastWeather: 'sun', time: 6 * 60 }); NPCRT.forEach((n) => { n.snap = true; });
    const mins = {};
    while (G.S.time < 26 * 60) {
      G.S.time += 0.25; runUpdaters(0.125);
      for (const n of NPCRT) if (n.visible && n.map === 'farm') {
        mins[n.id] = (mins[n.id] || 0) + 0.25;
        const t = tileOf(n.x, n.y); if (MAPS.farm.grid[t.ty][t.tx] !== TILE.path && MAPS.farm.grid[t.ty][t.tx] !== TILE.exit) off.add(`day ${day} ${n.id} ${t.tx},${t.ty}`);
      }
    }
    for (const [id, m] of Object.entries(mins)) { came++; if (m > 45) long.push(`day ${day} ${id} ${m}`); }
  }
  assert.ok(came >= 9, `callers still come (${came})`);
  assert.deepEqual([...off].slice(0, 5), []); assert.deepEqual(long, []);
});
