// Every neighbour's house front (src/data/houses.js, src/render/houses.js, roadmap 268): one of its own each, on the
// sheets, with windows that glow and smoke that rises where they are drawn.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAPS } from '../src/data/maps.js';
import { HOUSES, windowsOf } from '../src/data/houses.js';
import { BUILDINGS } from '../src/data/buildings.js';
import { PAL } from '../src/data/seasons.js';
import { HOUSE_ART, cottage } from '../src/render/houses.js';
import { buildingBase, buildingKey } from '../src/render/tiles.js';

const cottages = Object.values(MAPS).flatMap((m) => (m.objects || []).filter((o) => o.art === 'cottage'));

// what a front paints, as a list of strokes, drawn at tile 0,0
function strokes(kind, season) {
  const out = [], g = { fillStyle: '', globalAlpha: 1, save() {}, restore() {}, translate() {}, scale() {}, rotate() {}, fillRect(...a) { out.push([this.fillStyle, ...a].join()); } };
  cottage(g, PAL[season], { art: 'cottage', kind, x: 0, y: 0 });
  return out.join('|');
}

test('every cottage on a map has its owner, a front of its own and a picture on the sheets', () => {
  assert.ok(cottages.length >= 18);
  assert.equal(new Set(cottages.map((o) => o.kind)).size, cottages.length, 'one house each');
  for (const o of cottages) {
    assert.ok(HOUSES[o.kind] && HOUSE_ART[o.kind], `${o.kind} has a front`);
    assert.ok(BUILDINGS[buildingKey(o)], `${o.kind} is on the sheets: node tools/sprites/buildings.mjs`);
  }
  assert.deepEqual(Object.keys(HOUSE_ART).sort(), Object.keys(HOUSES).sort());
  assert.deepEqual(Object.keys(HOUSES).sort(), cottages.map((o) => o.kind).sort(), 'no front without a house');
});

test('no two fronts are drawn alike, and each changes for winter', () => {
  const ids = Object.keys(HOUSES);
  assert.equal(new Set(ids.map((id) => strokes(id, 'Summer'))).size, ids.length);
  for (const id of ids) assert.notEqual(strokes(id, 'Summer'), strokes(id, 'Winter'), id);
});

test('windows and smoke are where the picture is', () => {
  for (const o of cottages) {
    const [, , w, h, dx, dy] = BUILDINGS[buildingKey(o)], { windows, smoke } = HOUSES[o.kind];
    assert.ok(windows.length, `${o.kind} has a window to light`);
    for (const { x, y, w: pw, h: ph } of windowsOf(o).flatMap((win) => win.panes)) assert.ok(x >= dx && y >= dy && x + pw <= dx + w && y + ph <= dy + h, `${o.kind}: a pane at ${x},${y}`);
    assert.ok(smoke[0] >= dx && smoke[0] <= dx + w && smoke[1] >= dy - 4 && smoke[1] <= 16, `${o.kind}: smoke at ${smoke}`);
  }
});

test('what moves on a building is drawn over it: the fountain, the clock on the gable and shutters in a storm', async () => {
  await import('../src/systems/lively.js'); await import('../src/systems/villageWeather.js');
  const { G } = await import('../src/core/game.js'), { newState } = await import('../src/core/state.js'), { collectEntities } = await import('../src/core/registry.js');
  G.S = Object.assign(newState(), { time: 12 * 60, weather: 'storm' });
  const over = (map, o) => { G.S.map = map; const y = buildingBase(o, MAPS[map].grid); return collectEntities().filter((e) => e.y > y && e.y < y + 0.5).length; };
  const at = (art, kind) => { for (const [id, m] of Object.entries(MAPS)) { const o = (m.objects || []).find((q) => q.art === art && (!kind || q.kind === kind)); if (o) return [id, o]; } };
  assert.ok(over(...at('fountain')) >= 1, 'the fountain runs');
  assert.ok(over(...at('cottage', 'hester')) >= 2, 'the clock and the shutters');
});
