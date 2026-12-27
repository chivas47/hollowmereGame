// 180h: running costs a little energy, faces come and go on the right events, the new idles move.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RUN } from '../src/data/animation.js';
import { runStep } from '../src/systems/run.js';
import { CONTROLS } from '../src/data/controls.js';
import { FACES, EMOTE_FACE, PLAYER_FACES, IDLE } from '../src/data/bodyLanguage.js';
import { EMOTES } from '../src/data/emotes.js';
import { FISH } from '../src/data/fish.js';
import { showFace, faceOf, tickFaces, clearFaces, faceFor } from '../src/systems/faces.js';
import { idlePose, faceLift, ownMouth } from '../src/render/bodyLanguage.js';
import { emit } from '../src/core/events.js';

test('holding run: faster, 1 energy per RUN.every seconds; never on horseback or with nothing left', () => {
  const st = {};
  let spent = 0;
  for (let i = 0; i < 100; i++) { const r = runStep(st, 0.25, { held: true, energy: 100 }); assert.equal(r.mult, RUN.speed); spent += r.spend; }
  assert.equal(spent, Math.floor(25 / RUN.every), '25 seconds of running');
  assert.deepEqual(runStep({}, 1, { held: false, energy: 100 }), { mult: 1, spend: 0 }, 'walking is free');
  assert.deepEqual(runStep({}, 1, { held: true, riding: true, energy: 100 }), { mult: 1, spend: 0 });
  assert.deepEqual(runStep({}, 1, { held: true, energy: 0 }), { mult: 1, spend: 0 }, 'out of energy: a walk');
  assert.equal(runStep({}, RUN.every * 5, { held: true, energy: 2 }).spend, 2, 'never below zero');
  assert.ok(RUN.speed > 1 && RUN.speed <= 1.5 && RUN.every >= 5, 'a small price: a whole day of it is well under 270');
});

test('run is on Shift and no other action uses Shift', () => {
  const run = CONTROLS.find((c) => c.id === 'run');
  assert.deepEqual(run.keys, ['ShiftLeft', 'ShiftRight']);
  for (const c of CONTROLS) if (c.id !== 'run') assert.ok(!c.keys.some((k) => run.keys.includes(k)), c.id);
});

test('your face on the events that bring one', () => {
  clearFaces();
  const legend = Object.keys(FISH).find((k) => FISH[k].legendary), plain = Object.keys(FISH).find((k) => !FISH[k].legendary);
  assert.equal(faceFor('fish:landed', { fish: legend }), 'surprised');
  assert.equal(faceFor('fish:landed', { fish: plain }), null, 'an ordinary fish: no face');
  assert.equal(faceFor('gift:given', { kind: 'hated' }), 'sad');
  assert.equal(faceFor('gift:given', { kind: 'loved' }), null);
  assert.equal(faceFor('skill:level', {}), 'happy');
  assert.equal(faceFor('monster:wake', {}), 'surprised');
  emit('player:fainted');
  assert.equal(faceOf('player').kind, 'sad');
  tickFaces(FACES.sad.dur / 2); assert.ok(Math.abs(faceOf('player').k - 0.5) < 1e-9);
  tickFaces(FACES.sad.dur); assert.equal(faceOf('player'), null, 'gone when done');
  assert.ok(!showFace('player', 'smug'), 'only known faces');
  for (const f of Object.values(PLAYER_FACES)) assert.ok(FACES[f], f);
});

test('a neighbour\'s face follows their emote', () => {
  for (const [e, f] of Object.entries(EMOTE_FACE)) { assert.ok(EMOTES[e], e); assert.ok(FACES[f], f); }
  assert.equal(EMOTE_FACE.love, 'happy'); assert.equal(EMOTE_FACE.angry, 'sad'); assert.equal(EMOTE_FACE.surprise, 'surprised');
  assert.ok(faceLift('surprised', 0.15) > 0 && faceLift('surprised', 0.6) === 0 && faceLift('happy', 0.15) === 0, 'a surprise hops');
});

test('the new idles: a tapping foot and a whistle', () => {
  assert.ok(IDLE.kinds.tap && IDLE.kinds.whistle);
  const steps = new Set(Array.from({ length: 24 }, (_, i) => idlePose('tap', 0.1 + i * 0.033, 'down').step));
  assert.deepEqual([...steps].sort(), [0, 1], 'one foot up and down');
  const rises = new Set(Array.from({ length: 24 }, (_, i) => idlePose('tap', 0.1 + i * 0.033, 'left').rise));
  assert.deepEqual([...rises].sort(), [0, 1], 'from the side, a bob');
  assert.deepEqual(idlePose('whistle', 0.5, 'down'), { dir: 'down', dx: 0, act: null, rise: 0, step: 0, tilt: 0 }, 'a whistle is all in the face');
});

// 327: a grin's teeth stood beside the mouth a yawn or a happy face draws.
test('the mouth picked steps aside while a face, a yawn or a whistle draws its own', () => {
  const look = { mouth: 'grin', nose: 'long' };
  for (const kind of Object.keys(FACES)) assert.deepEqual(ownMouth(look, { kind, k: 0.5 }), { mouth: '', nose: 'long' }, kind);
  for (const kind of Object.keys(IDLE.kinds)) assert.equal(ownMouth(look, null, { kind, k: 0.5 }).mouth, ['yawn', 'whistle'].includes(kind) ? '' : 'grin', kind);
  for (const k of [0.01, 0.99]) assert.equal(ownMouth(look, { kind: 'happy', k }, { kind: 'yawn', k }), look, `at ${k} nothing is drawn yet, or any more`);
  assert.equal(ownMouth(look, null, null), look); assert.equal(look.mouth, 'grin', 'the look itself is not changed');
});
