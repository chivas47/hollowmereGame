// Roadmap 137f: the roommate reaches 14 hearts like a spouse, and now has a 14-heart scene there, played on the porch.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { on } from '../src/core/events.js';
import { SCENES, HEART_STAGED, HEART_STAGES } from '../src/data/scenes.js';
import { NPCRT, startTalk, chooseScene, hearts } from '../src/systems/npcs.js';
import { heartScript } from '../src/systems/heartScenes.js';
import { freshFarm } from './setup.mjs';

let got = null;
on('heart:stage', (e) => { got = e; });
on('ui:scene', (e) => { got = e; });
const lamp = () => NPCRT.find((n) => n.id === 'lamp');
const living = (pts) => { const S = freshFarm(); S.spouse = 'lamp'; S.roommate = true; Object.assign(S.npcs.lamp, { pts, married: true, dating: false, scenes: [] }); got = null; return S; };

test('at 14 hearts the roommate plays the scene, staged by the farmhouse door', () => {
  const S = living(1400);
  assert.equal(hearts(S.npcs.lamp), 14);
  startTalk(lamp());
  assert.equal(got?.at, 14);
  assert.ok(HEART_STAGED.includes('lamp'));
  const sc = heartScript(lamp(), 14, SCENES.lamp[14]);
  assert.equal(sc.at.map, HEART_STAGES.lamp[14].map);
  assert.ok(chooseScene(lamp(), 14, 0));
  assert.deepEqual(S.npcs.lamp.scenes, [14]);
  got = null; G.talking = null; S.npcs.lamp.talked = 0;
  startTalk(lamp());
  assert.ok(!got || got.at !== 14, 'once');
});

test('below 14 hearts, or as a friend who has not moved in, nothing plays', () => {
  living(1300); startTalk(lamp());
  assert.ok(!got);
  const S = freshFarm(); Object.assign(S.npcs.lamp, { pts: 1000, scenes: [] }); got = null;
  startTalk(lamp());
  assert.ok(!got, 'a friend at 10 hearts has no scene');
});

test('the scene is plain text with no em dashes, and pays like the spouses\' scenes', () => {
  const sc = SCENES.lamp[14];
  for (const t of [sc.title, ...sc.text, ...sc.choices.flatMap((c) => [c.label, c.reply])]) assert.ok(!t.includes('—'), t);
  assert.deepEqual(sc.choices.map((c) => c.pts), SCENES.tavi[14].choices.map((c) => c.pts));
});
