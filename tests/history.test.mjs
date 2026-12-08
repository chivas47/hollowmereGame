// Roadmap 144: the history behind the artifacts. Every artifact has a story and belongs to exactly one era; the donation
// that completes an era queues its scene once; an older farm's complete eras play on the next museum visit, one a visit.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { emit } from '../src/core/events.js';
import { ARTIFACTS } from '../src/data/museum.js';
import { ERAS, LORE, SCENES } from '../src/data/history.js';
import { CUTSCENES } from '../src/data/cutscenes.js';
import { NPCS } from '../src/data/npcs.js';
import { EMOTES } from '../src/data/emotes.js';
import { donate } from '../src/systems/museum.js';
import { eraDone, eraDue } from '../src/systems/history.js';
import { queued, dropCutscenes } from '../src/systems/cutscene.js';
import { freshFarm } from './setup.mjs';

test('every artifact has a story and is in exactly one era', () => {
  const all = ERAS.flatMap((e) => e.items);
  assert.deepEqual([...all].sort(), Object.keys(ARTIFACTS).sort());
  for (const k of Object.keys(ARTIFACTS)) { assert.ok(LORE[k], k); assert.doesNotMatch(LORE[k], /—/); }
  assert.equal(ERAS.length, 4);
});

test('every era has a scene, with real neighbours and emotes', () => {
  const ids = new Set(NPCS.map((n) => n.id));
  for (const e of ERAS) {
    const sc = CUTSCENES[e.scene];
    assert.ok(sc && sc === SCENES[e.scene], e.key);
    for (const st of sc.steps) {
      if (st.do === 'actor' || st.do === 'emote') assert.ok(ids.has(st.id), `${e.key}: ${st.id}`);
      if (st.do === 'emote') assert.ok(EMOTES[st.kind], `${e.key}: ${st.kind}`);
      if (st.do === 'say' && st.who) assert.ok(ids.has(st.who) || st.who === 'you', `${e.key}: ${st.who}`);
      if (st.text) assert.doesNotMatch(st.text, /—/);
    }
  }
  assert.ok(SCENES.era_shrine.steps.some((st) => st.who === 'hale'), 'the last era brings Hale and Aldous together');
});

test('the donation that completes an era queues its scene, once', () => {
  const S = freshFarm(); dropCutscenes();
  const [a, b, c, d] = ERAS[0].items;
  S.museum.donated.push(a, b, c);
  S.bag[d] = 1;
  assert.equal(eraDone(ERAS[0], S), false);
  assert.ok(donate(d));
  assert.ok(queued(ERAS[0].scene));
  dropCutscenes();
});

test('an older farm with complete eras sees them on its next museum visits, one a visit', () => {
  const S = freshFarm(); dropCutscenes();
  S.museum.donated.push(...ERAS[0].items, ...ERAS[2].items);
  assert.equal(eraDue(S), ERAS[0]);
  emit('venue:entered', 'museum');
  assert.ok(queued(ERAS[0].scene)); assert.ok(!queued(ERAS[2].scene));
  dropCutscenes(); S.cutscenes[ERAS[0].scene] = S.day;
  assert.equal(eraDue(S), ERAS[2]);
  S.cutscenes[ERAS[2].scene] = S.day;
  assert.equal(eraDue(S), null);
  G.S = freshFarm();
});
