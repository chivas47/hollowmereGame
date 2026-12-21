// 186a, 186b: monsters drawn in full colour (art/monsters3/, tools/sprites/monsters.py) are recoloured by gradient map
// like people. Their body, and their glow when they have one, must be on the sheet as greys the game can recolour: a
// band written wrong draws a part blank (186b: the ember slime's sparks once went missing this way).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { png } from './png.mjs';
import { MONSTER_LAYERS, MONSTER_FULL } from '../src/data/monsterSheet.js';

const sheet = png('assets/sprites/monsters.png'), S = 24;
const band = (name) => {   // the band's opaque pixels over its four frames, as [r, g, b]
  const i = MONSTER_LAYERS.indexOf(name), out = [];
  for (let y = i * S; y < (i + 1) * S; y++) for (let x = 0; x < sheet.w; x++) {
    const o = (y * sheet.w + x) * 4;
    if (sheet.px[o + 3]) out.push([sheet.px[o], sheet.px[o + 1], sheet.px[o + 2]]);
  }
  return out;
};

test('the slime family is drawn in full colour', () => {
  for (const s of ['slime', 'mossslime', 'emberslime']) assert.ok(MONSTER_FULL.includes(s), s);
});

test('a full-colour shape has its body, and its glow, as greys from its outline (0) to its colour (204)', () => {
  for (const s of MONSTER_FULL) {
    for (const part of ['body', 'glow']) {
      if (!MONSTER_LAYERS.includes(`${s}.${part}`)) { assert.notEqual(part, 'body', `${s} has a body`); continue; }
      const px = band(`${s}.${part}`);
      assert.ok(px.length > 8, `${s}.${part} is drawn`);
      assert.ok(px.every(([r, g, b]) => r === g && g === b), `${s}.${part} is grey`);
      const greys = px.map(([r]) => r), mode = [...new Set(greys)].sort((a, b) => greys.filter((g) => g === b).length - greys.filter((g) => g === a).length)[0];
      if (part === 'body') { assert.equal(Math.min(...greys), 0, `${s}: its darkest tone is the outline`); assert.equal(mode, 204, `${s}: its main tone is the colour`); }
    }
  }
  assert.ok(MONSTER_LAYERS.includes('emberslime.glow'), 'the ember slime keeps its sparks');
});
