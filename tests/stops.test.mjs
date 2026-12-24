// 242: a round is a set of stops with a reason (data/stops.js): somewhere to stand, something to face, something in
// hand and something to say; a day's walk is a few of them, and never the same few two days running.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { emit, on } from '../src/core/events.js';
import { runUpdaters } from '../src/core/registry.js';
import { NPCS } from '../src/data/npcs.js';
import { MAPS, SOLID } from '../src/data/maps.js';
import { SEASONS } from '../src/data/seasons.js';
import { ROUNDS, WALK, roundOf, stopAt, stopsOf } from '../src/data/stops.js';
import { PLACE_TALK } from '../src/data/placeTalk.js';
import { scheduleFor, rainDay } from '../src/data/schedules.js';
import { VOICES, voiceLines } from '../src/data/voices.js';
import { NPCRT, startTalk, doingNow } from '../src/systems/npcs.js';
import { freshFarm } from './setup.mjs';

test('every stop is open ground, nobody else\'s, with its own words', () => {
  const tiles = new Map(), lines = new Set(NPCS.flatMap((n) => [...n.lines.flat(), ...voiceLines(VOICES[n.id])]));
  for (const [key, r] of Object.entries(ROUNDS)) {
    assert.ok(r.stops.length >= WALK, key);
    for (const p of r.stops) {
      const at = `${r.map} ${p.at}`;
      assert.ok(!SOLID.has(MAPS[r.map].grid[p.at[1]][p.at[0]]), `${key}: ${at} is solid`);
      assert.ok(!tiles.has(at), `${key} and ${tiles.get(at)} share ${at}`); tiles.set(at, key);
      assert.ok(['up', 'down', 'left', 'right'].includes(p.face) && p.say.length, `${key} ${at}`);
      for (const l of p.say) { assert.ok(!lines.has(l), l); lines.add(l); assert.ok(!l.includes('\u2014'), l); }
    }
    for (const season of SEASONS) assert.ok(roundOf(key, 1, season).length >= Math.min(WALK, 3), `${key} in ${season}`);
  }
  for (const n of NPCS) assert.ok(stopsOf(n.id).length || ['bryn', 'juno'].includes(n.id), `${n.id} has a round with reasons`);
});

test('what they say at work and of an evening is their own, and for places they really are', () => {
  const lines = new Set([...Object.values(ROUNDS).flatMap((r) => r.stops.flatMap((p) => p.say)), ...NPCS.flatMap((n) => [...n.lines.flat(), ...voiceLines(VOICES[n.id])])]);
  for (const n of NPCS) {
    const been = new Set(Array.from({ length: 28 }, (_, i) => i + 1).flatMap((d) => [...scheduleFor(n, d), ...rainDay(n.id, scheduleFor(n, d))].map((b) => b.map)));
    assert.ok(PLACE_TALK[n.id], n.id);
    for (const [map, say] of Object.entries(PLACE_TALK[n.id])) {
      assert.ok(MAPS[map] && been.has(map), `${n.id} is never at ${map}`);
      for (const l of say) { assert.ok(!lines.has(l), l); lines.add(l); assert.ok(!l.includes('\u2014'), l); }
    }
  }
});

test('two days running are never the same walk, and every stop gets its day', () => {
  for (const [key, r] of Object.entries(ROUNDS)) {
    const seen = new Set(); let last = '';
    for (let day = 1; day <= 112; day++) {
      const w = roundOf(key, day, SEASONS[Math.floor((day - 1) / 28) % 4]);
      w.forEach((t) => seen.add(String(t)));
      if (r.stops.length > WALK) assert.notEqual(String(w), last, `${key} day ${day}`);
      last = String(w);
    }
    assert.equal(seen.size, r.stops.length, `${key} visits every stop in a year`);
  }
  assert.deepEqual(scheduleFor(NPCS[0], 40), scheduleFor(NPCS[0], 40), 'the same after a reload');
});

test('walked: at a stop they face it, hold what it needs, and say what they are doing there', () => {
  freshFarm(); emit('game:loaded');
  Object.assign(G.S, { day: 16, weather: 'sun', lastWeather: 'sun', time: 6 * 60, map: 'farm', x: 12 * 16 + 8, y: 9 * 16 + 12 }); NPCRT.forEach((n) => { n.snap = true; });
  const said = []; const off = on('ui:talk', (e) => said.push(e));
  const met = new Set(); let spoke = 0;
  while (G.S.time < 21 * 60) {
    G.S.time += 0.25; runUpdaters(0.125);
    for (const n of NPCRT) {
      if (met.has(n.id) || !n.stop || n.moving || n.bench || n.sitting || n.hold > 0) continue;
      const p = n.stop; met.add(n.id);
      assert.equal(n.dir, p.face, `${n.id} faces their stop`);
      if (p.does && !doingNow(n)?.does.includes('can')) assert.equal(doingNow(n).does, p.does, n.id);
      G.S.npcs[n.id].pts = 0; said.length = 0;
      startTalk(n); startTalk(n); G.talking = null;
      if (said.some((e) => p.say.some((l) => e.text.includes(l)))) spoke++; else assert.fail(`${n.id} says nothing of it: ${said.map((e) => e.text).join(' / ')}`);
    }
  }
  off?.();
  assert.ok(met.size >= 15 && spoke === met.size, `${met.size} met at a stop`);
  assert.equal(stopAt('ines', 'village', [0, 0]), null);
});
