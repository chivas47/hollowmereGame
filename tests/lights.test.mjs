// 424: what gives light is painted (lights.png): everything that lights a room, a table, a crypt or the farmhouse is on the
// sheet, stands on its foot, has a flame that moves, and is as wide as the tiles a floor plan gives it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './setup.mjs';
import { LIGHTS_SHEET as L } from '../src/data/sprites.js';
import { LIGHTS } from '../src/data/atmosphere.js';
import { FURNITURE } from '../src/data/furniture.js';
import { INTERIORS, PIECES, piecesOf } from '../src/data/interiors.js';
import { VENUES } from '../src/data/venues.js';
import { LIGHT_PIECES } from '../src/render/setPieces.js';
import { flameFrame } from '../src/render/lights.js';
import { png } from './png.mjs';

const img = png('assets/sprites/lights.png');
const cell = (x0, y0, w, h) => {
  const out = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = ((y0 + y) * img.w + x0 + x) * 4; out.push(img.px[i + 3] ? [...img.px.subarray(i, i + 3)].join() : ''); }
  return out;
};
const bands = (name) => L.layers.map((_, n) => cell(L.at[name][0], n * L.h, L.at[name][1], L.h));

test('the sheet is laid out as its data says: fixtures side by side, then the flames', () => {
  assert.deepEqual([img.w, img.h], [L.w, L.height]);
  let x = 0; for (const [name, [at, w]] of Object.entries(L.at)) { assert.equal(at, x, name); x += w; }
  assert.equal(x, L.w);
  let y = L.h * L.layers.length; for (const [name, [at, w, h]] of Object.entries(L.flames)) { assert.equal(at, y, name); assert.ok(w * L.frames <= L.w); y += h; }
  assert.equal(y, L.height);
});

test('every fixture is painted and stands on the foot of its cell; the tinted bands are in the ramp\'s greys', () => {
  for (const name of Object.keys(L.at)) {
    const B = bands(name), w = L.at[name][1], whole = B[0].map((_, i) => B.some((b) => b[i]));
    assert.ok(whole.filter(Boolean).length > 30, name);
    if (name !== 'pot') assert.ok(whole.slice(-w * 3).some(Boolean), `${name} hangs in the air`);
    for (const b of B.slice(0, 2)) for (const c of b) if (c) assert.ok(['240,240,240', '255,255,255', '205,205,205', '160,160,160', '105,105,105'].includes(c), `${name}: ${c}`);
    if (L.tall[name]) { const top = whole.findIndex(Boolean) / w | 0; assert.ok(L.h - top <= L.tall[name] + 1, `${name} is ${L.h - top} px high: its icon would lose its top`); }
  }
});

test('every flame has frames of its own and burns inside its fixture', () => {
  for (const [name, [y, w, h]] of Object.entries(L.flames)) assert.equal(new Set(Array.from({ length: L.frames }, (_, f) => cell(f * w, y, w, h).join('|'))).size, L.frames, name);
  for (const [name, flames] of Object.entries(L.lit)) for (const [kind, x, y] of flames) {
    const [, w, h] = L.flames[kind];
    assert.ok(x >= 0 && y >= 0 && x + w <= L.at[name][1] && y + h <= L.h, `${name}: ${kind}`);
  }
  for (const [kind] of Object.values(L.tiles)) assert.ok(L.flames[kind], kind);
  const seen = new Set(Array.from({ length: 40 }, (_, i) => flameFrame('log', 0, 0, i / 20)));
  assert.deepEqual([...seen].sort(), [0, 1, 2, 3], 'it moves through all of them');
  assert.ok(new Set([0, 16, 32, 48].map((x) => flameFrame('wick', x, 0, 0))).size > 1, 'a row of candles does not move as one');
});

test('what lights a room has a fixture, as wide as its tiles', () => {
  const wide = { hearth: [2], range: [1, 2], stove: [1], forge: [3], lantern: [1] };
  for (const id of [...Object.keys(INTERIORS), ...Object.keys(VENUES)]) for (const p of piecesOf(id)) if (wide[p.k]) assert.ok(wide[p.k].includes(p.w), `${id}: a ${p.k} ${p.w} tiles wide has no picture (tools/sprites/lights.py)`);
  for (const f of Object.values(FURNITURE)) if (LIGHTS[f.shape] && f.shape !== 'tv') assert.ok(L.at[L.furniture[f.shape]], f.name);
  assert.ok(L.at[L.furniture[PIECES.lamp.furn]]);
  for (const name of [...Object.values(L.things), ...Object.values(LIGHT_PIECES), 'walllantern', 'gravelamp', 'stubs']) assert.ok(L.at[name], name);
});

test('425: every fire in a home or a shop gives light, and every main room has a light of its own', () => {
  for (const id of [...Object.keys(INTERIORS), ...Object.keys(VENUES)]) for (const p of piecesOf(id)) if (['hearth', 'stove', 'range', 'forge'].includes(p.k)) assert.ok(LIGHTS[PIECES[p.k].shape]?.fire, `${id}: ${p.k}`);
  for (const id of ['esme', 'lio']) { const [x0, y0, x1, y1] = INTERIORS[id].rooms[0]; assert.ok(piecesOf(id).some((p) => p.k === 'lamp' && p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1), id); }
});
