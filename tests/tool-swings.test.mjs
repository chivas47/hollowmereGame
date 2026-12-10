// v424: tool swings. Overhead tools are drawn foreshortened facing up or down, and their impact lands at contact.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SWINGS, CHOP, TRAILS } from '../src/data/animation.js';
import { swingAngle, contactAt, bladePose } from '../src/render/animation.js';

test('a tool\'s impact lands when its head reaches the ground, not on the way down', () => {
  for (const kind of ['hoe', 'pick', 'axe']) {
    const a = { ...SWINGS[kind], dir: 'right' };
    assert.ok(swingAngle(a, a.strike + 0.12) < -15, `${kind}: the old moment had the head still raised`);
    assert.ok(swingAngle(a, contactAt(a)) > 0, `${kind}: at contact the head is down past level`);
    assert.ok(contactAt(a) < 1, `${kind}: and it lands before the swing ends`);
  }
});

test('the hoe, pick and axe come down from overhead facing up or down, not sweep sideways', async () => {
  const { G } = await import('../src/core/game.js');
  const { playAnim } = await import('../src/systems/animation.js');
  const { freshFarm } = await import('./setup.mjs');
  G.S = freshFarm();
  for (const kind of ['hoe', 'pick', 'axe']) {
    G.S.dir = 'down';
    const a = playAnim(kind);
    assert.ok(a.chop && a.from === CHOP.arc[0] && a.to === CHOP.arc[1], `${kind} facing down: foreshortened`);
    assert.ok(bladePose(a, a.strike).len < 0 && bladePose(a, contactAt(a)).len > 0.8, `${kind}: raised behind, then out in front at contact`);
    G.S.dir = 'right';
    const side = playAnim(kind);
    assert.ok(!side.chop && side.from === SWINGS[kind].from, `${kind} side on: its arc as it is`);
  }
  G.anim = null;
});

test('tools leave a faint trail of their own; the sword used as a sickle sweeps along the ground', () => {
  for (const kind of ['hoe', 'pick', 'axe']) assert.ok(SWINGS[kind].trail && SWINGS[kind].overhead);
  assert.ok(TRAILS.tool.faint > 0 && TRAILS.tool.faint < 1 && TRAILS.tool.width < TRAILS.sword.width);
  assert.ok(SWINGS.sword.sweep);
});
