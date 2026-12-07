// 134k: a week watched, again. The same days now also check what the 134 plan added: nobody in winter clothes in
// summer, everyone out in the rain dressed for it or with a reason not to be, a hand on every prop held, and after the
// week conversation memory surviving a reload, every voice distinct, and the same moods after a reload.
// v154: a week watched. Every neighbour walked through twelve days (134i: a cold snap with someone ill) at the game's own pace (sun, rain, storm, snow,
// two festivals and a Sunday), with the real updaters: nobody stands on anything solid, nobody stands on top of
// someone else for more than a moment, and everyone gets to every place they mean to spend an hour or more.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { emit } from '../src/core/events.js';
import { runUpdaters } from '../src/core/registry.js';
import { NPCRT, lookOf, doingNow, sharing, moodNow } from '../src/systems/npcs.js';
import { merge } from '../src/core/state.js';
import { NPCS } from '../src/data/npcs.js';
import { RAINWEAR, COAT_ALL_YEAR } from '../src/data/wardrobe.js';
import { RAIN_WEATHERS } from '../src/data/schedules.js';
import { underSky } from '../src/data/weather.js';
import { BABBLE_VOICES } from '../src/data/babble.js';
import { QUESTIONS } from '../src/data/conversations.js';
import { questionFor, remember, laterFor, youNow } from '../src/systems/conversations.js';
import { DOING_KINDS, HELD_DOING_KINDS, heldParts } from '../src/render/doings.js';
import { dateParts } from '../src/core/time.js';
import { tileOf } from '../src/systems/world.js';
import { MAPS, SOLID } from '../src/data/maps.js';
import { freshFarm } from './setup.mjs';

const DT = 0.125, MINUTES = 0.25;   // a real eighth of a second is a quarter of a game minute (TICK: 5 s per 10 min)
// 134k: days 40 and 41, a summer day in sun and one in rain.
const DAYS = [[2, 'sun'], [3, 'sun'], [4, 'rain'], [5, 'sun'], [6, 'storm'], [7, 'sun'], [8, 'sun'], [9, 'sun'], [13, 'sun'], [24, 'sun'], [25, 'snow'], [40, 'sun'], [41, 'rain'], [105, 'snow', 'snow']];   // 134i: day 105, a cold snap: Bram ill at home, Maren calls
const MOMENT = 1;   // game minutes two may share a tile standing (one passing through the other's spot)

// v262 (roadmap 86): Math.random is seeded for the week, so the test checks the same week every run. Seed 14 (of the
// sweep that found it) is a week where Kit and Tamsin, who share a round, kept passing each other's pausing spot.
function seeded(s) {
  let x = s | 0;
  return () => { x = (x + 0x6D2B79F5) | 0; let t = Math.imul(x ^ (x >>> 15), 1 | x); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

let seen = null;   // what the week saw, for the checks below (134k)
test('a week of neighbours: on open ground, never on top of each other, and always where they meant to be', () => {
  const real = Math.random;
  Math.random = seeded(14 * 7919);
  try { seen = week(); } finally { Math.random = real; }
});

// 134k: what they wear. Summer clothes in summer (a coat only for those who wear one all year, or a raincoat in the
// rain); out in the rain, an umbrella or a hood, or one of those who never bother, or under a friend's umbrella.
test('the week, dressed: nobody in winter clothes in summer, and everyone out in the rain dressed for it or with a reason', () => {
  assert.ok(seen, 'the week ran');
  assert.ok(seen.summer > 0 && seen.rain > 0, `the week has summer and rain (${seen.summer} summer looks, ${seen.rain} in rain)`);
  assert.deepEqual(seen.winterInSummer.slice(0, 5), [], 'winter clothes in summer');
  assert.deepEqual(seen.wetThrough.slice(0, 5), [], 'out in the rain with nothing on their head');
});

test('the week, held: every doing has its art, and a hand on every prop held, as they really faced it', () => {
  assert.ok(seen.held.size >= 3, `props held in the week (${[...seen.held.keys()]})`);
  assert.deepEqual(seen.noArt, [], 'a doing with no art');
  const loose = [];
  for (const [k, { kind, dir, look }] of seen.held) if (!heldParts(kind, dir, look).grips.length) loose.push(k);
  assert.deepEqual(loose, [], 'a prop held with no hand on it');
});

// After the week, as a player would: save, load, and the same neighbours remember, sound and feel the same.
test('after the week: what they asked you and what you answered survives a reload', () => {
  assert.ok(seen.asked > 0, 'some questions were asked in the week');
  const before = JSON.stringify(G.S.talks.asked), day = G.S.day;
  const lines = (S) => NPCS.map((d) => laterFor(d, S.talks.asked, day + 3, youNow(S, d.id))?.line || null);
  const was = lines(G.S);
  G.S = merge(JSON.parse(JSON.stringify(G.S))); emit('game:loaded');
  assert.deepEqual(G.S.talks.asked, JSON.parse(before));   // the same record (loading puts it in the neighbours' order)
  assert.deepEqual(lines(G.S), was, 'the same lines for later');
});

test('every neighbour who walked the week has a voice of their own', () => {
  const sig = (v) => `${v.wave} ${v.pitch} ${v.speed}`, ids = [...seen.walked];
  assert.deepEqual(ids.filter((id) => !BABBLE_VOICES[id]), [], 'no voice');
  const by = new Map();
  for (const id of ids) { const k = sig(BABBLE_VOICES[id]); by.set(k, [...(by.get(k) || []), id]); }
  assert.deepEqual([...by.values()].filter((g) => g.length > 1), [], 'two sounding the same');
});

test('moods are the day\'s, not the moment\'s: the same after a reload, whatever the dice say', () => {
  const real = Math.random;
  try {
    for (const [day, weather, last = 'sun'] of DAYS) for (const hour of [8, 13, 19]) {
      Object.assign(G.S, { day, weather, lastWeather: last, time: hour * 60 });
      Math.random = seeded(day * 31 + hour);
      const a = NPCRT.map((n) => `${n.id} ${moodNow(n).kind}`);
      G.S = merge(JSON.parse(JSON.stringify(G.S))); emit('game:loaded');
      Object.assign(G.S, { day, weather, lastWeather: last, time: hour * 60 });
      Math.random = seeded(day * 97 + hour + 5);
      assert.deepEqual(NPCRT.map((n) => `${n.id} ${moodNow(n).kind}`), a, `day ${day} ${hour}h`);
    }
  } finally { Math.random = real; }
});

function week() {
  freshFarm(); emit('game:loaded');
  const solid = [], stacked = new Map(), missed = [], sat = new Set();
  const out = { winterInSummer: [], wetThrough: [], held: new Map(), noArt: [], walked: new Set(), summer: 0, rain: 0, asked: 0 };   // 134k
  for (const [day, weather, lastWeather = 'sun'] of DAYS) {
    Object.assign(G.S, { day, weather, lastWeather, time: 6 * 60 }); NPCRT.forEach((n) => { n.snap = true; });
    const blocks = new Map(), got = new Set(), summer = dateParts(day).season === 'Summer', wet = RAIN_WEATHERS.includes(weather);
    for (const d of NPCS) {   // 134k: a question at their first meeting of the day, answered kindly (the first reply)
      const q = questionFor(d, G.S.talks.asked, day);
      if (q && QUESTIONS[q]) { remember(G.S, d.id, q, 0); out.asked++; }
    }
    while (G.S.time < 26 * 60) {
      G.S.time += MINUTES; runUpdaters(DT);
      const here = new Map();
      for (const n of NPCRT) {
        const b = n.block, t = tileOf(n.x, n.y);
        if (b) {
          const k = `${n.id} ${b.stay ? 'at' : 'round'} ${b.map} from ${b.from / 60}h`, end = b.path[b.path.length - 1];
          blocks.set(k, b.to - b.from);
          if (n.map === b.map && (!b.stay || (t.tx === end[0] && t.ty === end[1]))) got.add(k);
        }
        if (!n.visible) continue;
        out.walked.add(n.id);
        // 134k: what they wear and hold, as drawn (systems/npcs.js): sampled each game half hour
        if (G.S.time % 30 === 0) {
          const does = doingNow(n), holding = !!does && (does.carry || !n.moving) && HELD_DOING_KINDS.includes(does.does);
          const look = lookOf(n.def, n, holding), where = `day ${day} ${Math.floor(G.S.time / 60)}h: ${n.id} at ${n.map}`;
          if (does && !DOING_KINDS.includes(does.does)) out.noArt.push(`${where}: ${does.does}`);
          if (holding && n.dir !== 'up') out.held.set(`${does.does} ${n.dir} ${n.id}`, { kind: does.does, dir: n.dir, look });
          if (summer) {
            out.summer++;
            if ((look.outfit === 'coat' && !COAT_ALL_YEAR.includes(n.id) && !wet) || look.mittens || look.hatStyle === 'beanie') out.winterInSummer.push(`${where}: ${look.outfit} ${look.hatStyle || ''}${look.mittens ? ' mittens' : ''}`);
          }
          if (wet && underSky(n.map) && !n.sitting) {
            out.rain++;
            const never = !RAINWEAR[n.id] || !Object.keys(RAINWEAR[n.id]).length;
            if (!look.umbrella && look.hatStyle !== 'hood' && !never && !sharing(n)) out.wetThrough.push(where);
          }
        }
        const ch = MAPS[n.map]?.grid[t.ty]?.[t.tx], onBench = n.sitting && n.bench?.tx === t.tx && n.bench?.ty === t.ty;   // 134f: sat on a bench
        if (onBench) sat.add(n.id);
        if (SOLID.has(ch) && !onBench) solid.push(`day ${day}: ${n.id} on '${ch}' at ${n.map} ${t.tx},${t.ty}`);
        if (n.moving) continue;
        const k = `${n.map} ${t.tx},${t.ty}`;
        if (!here.has(k)) { here.set(k, n.id); continue; }
        const kk = `day ${day}: ${here.get(k)} and ${n.id} at ${k}`;
        stacked.set(kk, (stacked.get(kk) || 0) + MINUTES);
      }
    }
    for (const [k, len] of blocks) if (len >= 60 && !got.has(k)) missed.push(`day ${day}: ${k}`);
  }
  assert.deepEqual(solid.slice(0, 5), [], 'on something solid');
  assert.deepEqual([...stacked].filter(([, m]) => m > MOMENT).map(([k, m]) => `${k} for ${m} min`), [], 'standing on top of each other');
  assert.deepEqual(missed, [], 'never got there');
  assert.ok(sat.size >= 2, `somebody takes a break on a bench (${[...sat]})`);   // 134f
  return out;
}
