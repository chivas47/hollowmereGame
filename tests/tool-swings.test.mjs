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

// v426: the pick's crossbar and the axe's blade lie in the plane of the swing, so coming down facing up or down they are
// seen end on, in line with the handle, not as the side view squashed (which read as a sideways swing).
test('the pick and axe come down end on facing up or down; the hoe keeps its blade across', async () => {
  const { artOf } = await import('../src/render/animation.js');
  const { sheet } = await import('../src/render/sheets.js');
  const { TOOLS_SHEET } = await import('../src/data/sprites.js');
  const { readFileSync } = await import('node:fs');
  const png = readFileSync(new URL('../assets/sprites/tools.png', import.meta.url));
  const chop = (kind) => ({ kind, ...SWINGS[kind], chop: true });
  assert.equal(artOf(chop('pick')), 'pick', 'until the tool sheet has loaded, the plain picture (never a blank)');
  const s = sheet(TOOLS_SHEET.sheet), was = s.ok;
  s.ok = true;
  try {
    for (const kind of ['pick', 'axe']) {
      const end = SWINGS[kind].endOn;
      assert.ok(TOOLS_SHEET.order.includes(end), `${kind}: its end-on picture is on the tool sheet`);
      assert.equal(artOf(chop(kind)), end, `${kind} facing up or down: end on`);
      assert.equal(artOf({ kind, ...SWINGS[kind] }), kind, `${kind} side on: as it is`);
    }
    assert.equal(artOf(chop('hoe')), 'hoe', 'the hoe\'s blade is wide from in front too');
  } finally { s.ok = was; }
  assert.equal(png.readUInt32BE(16), TOOLS_SHEET.size * TOOLS_SHEET.order.length, 'a column for each');
});
