// 134a: what neighbours hold is held. Every held prop has a hand on it in every facing: the grip is where the
// sprite's hand really is (PERSON.hands, from the sheet), or a short sleeve reaches it; the hand touches the prop;
// nothing held passes in front of the face; facing away, the prop is drawn behind the body instead of vanishing.
// Juno's satchel is worn, part of her look, not a second bag floating at her hip.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PERSON } from '../src/data/personSheet.js';
import { DOINGS } from '../src/data/doings.js';
import { NPCS } from '../src/data/npcs.js';
import { lookOf } from '../src/data/people.js';
import { HELD_DOING_KINDS, WORN_DOINGS, heldParts, drawDoing, reach } from '../src/render/doings.js';
import { handsOf } from '../src/render/holding.js';

const ADULT = { skin: '#f0c8a0', shirt: '#3f5f6e' }, CHILD = { ...ADULT, small: true };
const TIMES = [0, 0.17, 0.35, 0.52, 0.7, 0.9, 1.1, 1.45, 1.8, 2.3, 3.1];
// The head (and a hat) from the feet, facing right: anything opaque here is in front of the face. The chin's row is
// allowed (a fiddle sits under it). A child's head is two rows lower.
const HEAD = { front: [-5, 4], side: [-4, 4] };
const inHead = (x, y, view, child) => x >= HEAD[view][0] && x <= HEAD[view][1] && y <= (child ? -7 : -9) && y >= -20;
const pixels = (rects) => rects.filter(([, , , , col]) => !String(col).startsWith('rgba')).flatMap(([x, y, w, h]) => {
  const out = [];
  for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) out.push([x + i, y + j]);
  return out;
});
// The kinds a child does (Pip): only those are checked on the child's body.
const childKinds = new Set(NPCS.filter((d) => d.pal.small).flatMap((d) => (DOINGS[d.id] || []).map((x) => x.does)));

test('the hands come from the person sheet: where the sprite draws them, facing each way', () => {
  assert.deepEqual(handsOf(ADULT, 'down'), [[-5, -5], [4, -5]]);
  assert.deepEqual(handsOf(ADULT, 'right'), [[1, -5]], 'side on, the near hand is at the hip, not out in front');
  assert.deepEqual(handsOf(ADULT, 'left'), [[-2, -5]]);
  assert.deepEqual(handsOf(CHILD, 'down'), [[-4, -4], [3, -4]]);
  for (const body of ['adult', 'child']) for (const dir of ['down', 'up', 'left', 'right']) {
    assert.equal(PERSON.hands[body][dir].length, PERSON.steps, `${body} ${dir}: every walking step`);
  }
});

test('every held prop has a hand on it in every facing, and nothing held crosses the face', () => {
  for (const kind of HELD_DOING_KINDS) for (const [look, child] of [[ADULT, false], [CHILD, true]]) {
    if (child && !childKinds.has(kind)) continue;
    for (const dir of ['down', 'left', 'right']) for (const t of TIMES) {
      const at = `${kind} ${child ? 'child' : 'adult'} ${dir} t=${t}`, p = heldParts(kind, dir, look, { t });
      const view = dir === 'down' ? 'front' : 'side', px = pixels(p.rects);
      assert.ok(p.grips.length, `${at}: a hand on it`);
      assert.ok(!p.behind, `${at}: in front of the body`);
      for (const g of p.grips) {
        const h = Math.min(...p.hands.map((q) => reach(q, g)));
        assert.ok(h <= (kind === 'easel' ? 5 : 4), `${at}: the grip at ${g} is ${h} px from the hand`);
        assert.ok(px.some((q) => reach(q, g) <= 1), `${at}: the hand at ${g} touches the prop`);
        assert.ok(p.arms.some(([x, y, , , col]) => x === g[0] && y === g[1] && col === look.skin), `${at}: a hand is drawn at ${g}`);
      }
      const face = px.find(([x, y]) => inHead(x, y, view, child));
      assert.ok(!face, `${at}: ${face} is in front of the face`);
    }
  }
});

test('a sleeve reaches a grip that is away from the hand, in the sleeve colour', () => {
  const p = heldParts('easel', 'down', ADULT, { t: 0 });
  assert.ok(p.arms.some(([, , , , col]) => col === ADULT.shirt), 'the arm is raised to the canvas');
  const cardigan = heldParts('easel', 'down', { ...ADULT, outfit: 'cardigan', acc: '#aa3355' }, { t: 0 });
  assert.ok(cardigan.arms.some(([, , , , col]) => col === '#aa3355'), 'a cardigan sleeve');
});

test('facing away, a held prop is drawn behind the body, not hidden', () => {
  const rects = (kind, layer, dir = 'up') => {
    const out = [];
    const c = { fillRect(x, y, w, h) { out.push([x, y, w, h, this.fillStyle]); } };
    drawDoing(c, 50, 50, dir, kind, 0.3, ADULT, { layer });
    return out;
  };
  for (const kind of HELD_DOING_KINDS) {
    const back = heldParts(kind, 'up', ADULT, { t: 0.3 }), front = heldParts(kind, 'down', ADULT, { t: 0.3 });
    assert.ok(back.behind, kind);
    assert.equal(rects(kind, 'behind').length, back.rects.length, `${kind}: all of it drawn behind`);
    assert.ok(back.rects.length > 0, `${kind}: not hidden`);
    // in front, facing away: only what stands on the ground (the easel's legs), none of what is held
    const ground = rects(kind, 'front', 'down').length - front.rects.length - front.arms.length;
    assert.equal(rects(kind, 'front').length, ground, `${kind}: nothing held over the back`);
  }
});

test('a held prop follows the hand while walking', () => {
  for (let walkT = 0; walkT < 0.4; walkT += 1 / 12) {
    const p = heldParts('basket', 'down', ADULT, { moving: true, walkT });
    const hand = handsOf(ADULT, 'down', true, walkT)[1];
    assert.ok(p.grips.every((g) => reach(g, hand) === 0), `walkT ${walkT.toFixed(2)}: in the hand at ${hand}`);
  }
});

test("Juno's satchel is worn, part of her look, and draws no second bag", () => {
  assert.equal(WORN_DOINGS.satchel, 'bag');
  for (const [id, list] of Object.entries(DOINGS)) for (const d of list) if (WORN_DOINGS[d.does]) {
    const def = NPCS.find((n) => n.id === id);
    assert.equal(lookOf(def.pal).gear, WORN_DOINGS[d.does], `${id} wears the ${d.does}`);
  }
  const out = [];
  drawDoing({ fillRect() { out.push(1); } }, 50, 50, 'right', 'satchel', 0, NPCS.find((n) => n.id === 'juno').pal);
  assert.equal(out.length, 0);
});
