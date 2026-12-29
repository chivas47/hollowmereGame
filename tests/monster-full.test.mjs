// 186a, 186b: monsters drawn in full colour (art/monsters3/, tools/sprites/monsters.py) are recoloured by gradient map
// like people. Their body, and their glow when they have one, must be on the sheet as greys the game can recolour: a
// band written wrong draws a part blank (186b: the ember slime's sparks once went missing this way).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { png } from './png.mjs';
import { MONSTER_LAYERS, MONSTER_FULL, MONSTER_PAINTED } from '../src/data/monsterSheet.js';

const sheet = png('assets/sprites/monsters.png'), S = 24;
const band = (name) => {   // the band's opaque pixels over its four frames, as [r, g, b]
  const i = MONSTER_LAYERS.indexOf(name), out = [];
  for (let y = i * S; y < (i + 1) * S; y++) for (let x = 0; x < sheet.w; x++) {
    const o = (y * sheet.w + x) * 4;
    if (sheet.px[o + 3]) out.push([sheet.px[o], sheet.px[o + 1], sheet.px[o + 2]]);
  }
  return out;
};

test('every monster is drawn in full colour (186f: the last of them)', () => {
  const shapes = [...new Set(MONSTER_LAYERS.map((l) => l.split('.')[0]))];
  assert.deepEqual(shapes.filter((s) => ![...MONSTER_FULL, ...MONSTER_PAINTED].includes(s)), []);
});

test('a full-colour shape has its body and glow as greys (its colour at 204) and its outline on the line band', () => {
  for (const s of MONSTER_FULL) {
    for (const part of ['body', 'glow']) {
      if (!MONSTER_LAYERS.includes(`${s}.${part}`)) { assert.notEqual(part, 'body', `${s} has a body`); continue; }
      const px = band(`${s}.${part}`);
      assert.ok(px.length > 0, `${s}.${part} is drawn`);   // a glow can be two eyes (the shade: 8 pixels over four frames)
      assert.ok(px.every(([r, g, b]) => r === g && g === b), `${s}.${part} is grey`);
      const greys = px.map(([r]) => r), mode = [...new Set(greys)].sort((a, b) => greys.filter((g) => g === b).length - greys.filter((g) => g === a).length)[0];
      if (part === 'body') assert.equal(mode, 204, `${s}: its main tone is the colour`);
    }
    // 186c: the darkest tone is the outline, on the line band in white: drawn in the kind's rim or its colour's outline tone
    const line = band(`${s}.line`);
    assert.ok(line.length > 8 && line.every(([r, g, b]) => r === 255 && g === 255 && b === 255), `${s} has its outline on the line band`);
  }
  if (!MONSTER_PAINTED.includes('emberslime')) assert.ok(MONSTER_LAYERS.includes('emberslime.glow'), 'the ember slime keeps its sparks');
});

// 360: a creature fitted from a painting (tools/sprites/monster_fit.py) is one band in its own colours. The game used to
// show a blow and a wind-up by recolouring the body, so those must still be seen on it.
test('a painted shape is one band; the slime, whose colour goes by floor, is never one', () => {
  for (const s of MONSTER_PAINTED) assert.deepEqual(MONSTER_LAYERS.filter((l) => l.startsWith(`${s}.`)), [`${s}.paint`], s);
  assert.ok(!MONSTER_PAINTED.includes('slime'));
});
test('a painted creature keeps its colours, and still turns white when struck and red before it charges', async () => {
  const { monsterLayers } = await import('../src/render/sprites.js'), { MONSTERS } = await import('../src/data/monsters.js');
  const painted = new Set(['boar', 'crabrock']), own = MONSTERS.boar.color;
  assert.deepEqual(monsterLayers('boar', own, false, painted), [['boar.paint', null]]);
  assert.deepEqual(monsterLayers('boar', '#e2584a', false, painted), [['boar.paint', '#e2584a']], 'the wind-up');
  assert.deepEqual(monsterLayers('boar', own, true, painted), [['boar.paint', '#ffffff']], 'a blow');
  assert.deepEqual(monsterLayers('crabrock', '#8a8580', false, painted), [['crabrock.paint', null]], 'a disguise is no creature of its own');
  assert.equal(monsterLayers('boar', own, false, new Set())[0][0], 'boar.body', 'one not painted is coloured as before');
});
