// 134a: what neighbours hold is held. Every held prop has a hand on it in every facing: the grip is where the
// sprite's hand really is (PERSON.hands, from the sheet), or a short sleeve reaches it; the hand touches the prop;
// nothing held passes in front of the face; facing away, the prop is drawn behind the body instead of vanishing.
// Juno's satchel is worn, part of her look, not a second bag floating at her hip.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PERSON } from '../src/data/person.js';   // 183f: the sheet the game draws
import { DOINGS } from '../src/data/doings.js';
import { NPCS } from '../src/data/npcs.js';
import { lookOf } from '../src/data/people.js';
import { HELD_DOING_KINDS, WORN_DOINGS, heldParts, drawDoing, reach } from '../src/render/doings.js';
import { handsOf } from '../src/render/holding.js';

const ADULT = { skin: '#f0c8a0', shirt: '#3f5f6e' }, CHILD = { ...ADULT, small: true };
const TIMES = [0, 0.17, 0.35, 0.52, 0.7, 0.9, 1.1, 1.45, 1.8, 2.3, 3.1];
// The head (and a hat) from the feet, facing right: anything opaque here is in front of the face. The chin's row is
// allowed (a fiddle sits under it). A child's head is lower by its body's dy. 183f: from the sheet's anchors (its
// head's columns and its collar row), so the check holds on every sheet.
const A = PERSON.anchors, CHEST = A.shoulders - PERSON.h, CHIN = CHEST - 1;
const HEAD = { front: [A.head[0] - 1, A.head[1] + 1], side: [A.head[0], A.head[1] + 1] };
const inHead = (x, y, view, child) => x >= HEAD[view][0] && x <= HEAD[view][1] && y <= CHIN + (child ? PERSON.bodies.child.dy : 0) && y >= -PERSON.h;
const pixels = (rects) => rects.filter(([, , , , col]) => !String(col).startsWith('rgba')).flatMap(([x, y, w, h]) => {
  const out = [];
  for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) out.push([x + i, y + j]);
  return out;
});
// The kinds a child does (Pip): only those are checked on the child's body.
const childKinds = new Set(NPCS.filter((d) => d.pal.small).flatMap((d) => (DOINGS[d.id] || []).map((x) => x.does)));

test('the hands come from the person sheet: where the sprite draws them, facing each way', () => {
  // 183f: from the sheet's anchors, so it holds on every sheet: the front's hands are a mirrored pair below the
  // chest; side on, the near hand hangs at the hip, under the chest and over the feet, and facing left is the mirror.
  for (const [look, body] of [[ADULT, 'adult'], [CHILD, 'child']]) {
    const [[lx, ly], [rx, ry]] = handsOf(look, 'down'), dy = PERSON.bodies[body]?.dy || 0;
    assert.equal(lx + rx, -1, `${body}: the front's hands are mirrored`);
    assert.ok(ly === ry && ly > CHEST + dy && ly < 0, `${body}: both front hands below the chest (${ly})`);
    const [sx, sy] = handsOf(look, 'right')[0], [tx, ty] = handsOf(look, 'left')[0];
    assert.ok(sy > CHEST + dy && sy < 0 && Math.abs(sx) <= 2, `${body}: side on, the near hand is at the hip, not out in front`);
    assert.deepEqual([tx, ty], [-sx - 1, sy], `${body}: facing left is the mirror`);
  }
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

// Held for real, the umbrella and the broom (redrawn after the 134 review).
test('the umbrella is held in front: from the side the fist is ahead of the hip, below the face, a forearm from the hand', () => {
  // 183f: from the anchors. The shaft is drawn behind the person (render/weatherwear.js part 'shaft'), so a bigger
  // head than the fist's column hides it rather than the shaft crossing the face.
  const [x, y] = PERSON.poseHands.umbrella.right, [lx, ly] = PERSON.poseHands.umbrella.left, [hx, hy] = handsOf(ADULT, 'right')[0];
  assert.ok(x > hx, 'ahead of the hanging hand, not behind the body');
  assert.ok(y > CHIN && y < hy, 'above the hip, below the face');
  assert.deepEqual([lx, ly], [-x - 2, y], 'facing left is the mirror');   // 188: the left view is the right mirrored a column over, and the fist with it
  assert.ok(Math.abs(x - hx) + Math.abs(y - hy) <= Math.abs(hy - CHEST), 'a forearm, not a long reaching arm');
});

test('the broom is as long as a broom, chest high at most, its bristles on the ground, its handle in the hand', async () => {
  const look = { skin: '#f0c8a0', shirt: '#3f5f6e' };
  for (const dir of ['down', 'right', 'left']) for (const t of TIMES) {
    const h = heldParts('broom', dir, look, { t }), px = pixels(h.rects);
    const top = Math.min(...px.map(([, y]) => y)), bottom = Math.max(...px.map(([, y]) => y));
    assert.ok(top >= CHEST, `${dir} ${t}: no higher than the chest (${top})`);
    assert.ok(bottom === 0, `${dir} ${t}: on the ground`);
    assert.ok(bottom - top >= 7, `${dir} ${t}: a broom, not a toy (${bottom - top + 1} px)`);
    for (const [gx, gy] of h.grips) assert.ok(px.some(([qx, qy]) => Math.abs(qx - gx) <= 1 && Math.abs(qy - gy) <= 1), 'the hand is on the handle');
    const rows = new Map(); for (const [qx, qy] of px) if (qy < -1) rows.set(qy, true);
    for (let yy = top; yy < -1; yy++) assert.ok(rows.has(yy), `${dir} ${t}: the handle is unbroken (row ${yy})`);
  }
});

test('walking with an umbrella, the body under it and the umbrella go down with each step together', async () => {
  const { walkSink } = await import('../src/render/sprites.js');
  const look = { skin: '#f0c8a0', shirt: '#3f5f6e' };
  assert.equal(walkSink(false, 0.3, look), 0, 'standing: no step');
  const sinks = [0, 0.09, 0.17, 0.26].map((w) => walkSink(true, w, look));
  assert.deepEqual(sinks, PERSON.walk.map((s) => PERSON.bobs[s]), 'the walking frames\' own bob, step by step');
  assert.equal(walkSink(true, 0.1, { ...look, small: true }), 0, 'a child\'s body does not bob');
});

// 188: worked out from the art (render/doings.js clearance), so new body art or a new prop is covered. What stands on
// the ground (broom, easel) keeps its place, and a tall tool is still too long for a child.
test('188: from the side a held prop is clear of the face on every body, a child too unless the tool is too tall', () => {
  const [x0, x1] = PERSON.anchors.head, base = { skin: '#f0c8a0', shirt: '#3f5f6e' };
  const looks = [['adult', base], ['child', { ...base, small: true }], ...['slim', 'broad', 'round', 'tall', 'petite'].map((b) => [b, { ...base, bodyType: b }])];
  for (const [name, look] of looks) {
    const chin = CHIN + (PERSON.bodies[name]?.dy || 0);
    for (const k of ['sketch', 'saw', 'fiddle', 'book', 'map', 'ledger', 'cloth', 'meal', 'trowel', ...(name === 'child' ? [] : ['hammer', 'wrench', 'rod'])]) {
      for (let t = 0; t < 8; t += 0.1) for (const [x, y, w, , col] of heldParts(k, 'right', look, { t }).rects) {
        if (!String(col).startsWith('rgba')) assert.ok(y > chin || x > x1 + 1 || x + w <= x0, `${name} ${k} ${t.toFixed(1)}: row ${y}, chin ${chin}`);
      }
    }
  }
});
