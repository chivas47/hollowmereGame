// 182a: the chibi person sheet; since 183f the only person sheet the game draws (data/person.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PERSON as drawn } from '../src/data/person.js';
import { CLOTHES } from '../src/data/clothing.js';
import { PERSON3 } from '../src/data/personSheet3.js';
import { SHEETS_IDLE } from '../src/data/sprites.js';
import { drawnPart, headParts, lookOf, EYES, BROWS, NOSES, MOUTHS, FACES, MARKS, HAIR_STYLES, BEARDS, OUTFITS, EXTRAS, EARRINGS, NECKLACES, BODY_TYPES } from '../src/data/people.js';
import { gradient, ramp } from '../src/render/ramp.js';
import { LOOKS } from '../src/data/profile.js';

test('183f: the game draws person3, the only person sheet, and preloads it', () => {
  assert.equal(drawn, PERSON3);
  assert.equal(drawn.sheet, 'person3');
  assert.deepEqual(SHEETS_IDLE, []);
});

// 183b: the chibi sheet is now built from Nuno's full-colour art (tools/sprites/person_full.py) at 24 x 32.
test('the chibi sheet is 24 x 32 with its feet at the bottom centre and anchors inside the frame', () => {
  assert.equal(PERSON3.w, 24); assert.equal(PERSON3.h, 32); assert.deepEqual(PERSON3.origin, [-12, -32]);
  assert.equal(PERSON3.full, true);
  const A = PERSON3.anchors;
  assert.ok(-32 < A.eye && A.eye < A.mouth && A.mouth < A.hem && A.hem < 0);
  assert.ok(0 < A.shoulders && A.shoulders < A.hips && A.hips < 32);
  assert.ok(A.eyeRows >= 2, 'the eyes are at least two rows tall, so a blink covers them');
  for (const d of ['down', 'left', 'right']) assert.ok(A.eyes[d].length >= 2 && A.eyes[d].every((x) => Math.abs(x) < 12), d);   // the left view is drawn, so its eyes are its own
  assert.ok(A.head[1] - A.head[0] + 1 >= 14, 'a big head');
});

test('it has the body, the drawn head and two hands in every view and step, inside the frame', () => {
  for (const b of ['body|skin', 'body|shirt', 'body|pants', 'body|shoes', 'body|ink', 'eyes:round|eye', 'eyes:round|ink', 'hair:short|hair'])
    assert.ok(PERSON3.layers.includes(b), b);
  for (const d of ['down', 'up', 'left', 'right']) {
    assert.equal(PERSON3.hands.adult[d].length, PERSON3.steps, d);
    for (const step of PERSON3.hands.adult[d]) {
      assert.equal(step.length, 2, d);
      for (const [x, y] of step) assert.ok(Math.abs(x) < 12 && y < 0 && y > PERSON3.anchors.eye, `${d} hand ${x},${y}`);
    }
  }
  for (const cols of [PERSON3.seated, ...Object.values(PERSON3.poses)]) for (const d of ['down', 'up', 'left', 'right']) assert.ok(cols[d] < PERSON3.columns);
  for (const [x, y] of Object.values(PERSON3.poseHands.umbrella)) assert.ok(Math.abs(x) < 12 && y < 0 && y > -32);
});

test('every body and style a look can name resolves, so any look draws', () => {
  const S = PERSON3.styles;
  const labels = { hair: HAIR_STYLES, beard: BEARDS, outfit: OUTFITS, extra: EXTRAS, eyes: EYES, brows: BROWS, nose: NOSES, mouth: MOUTHS, face: FACES, mark: MARKS, body: BODY_TYPES };
  for (const [kind, names] of Object.entries(labels)) for (const k of Object.keys(names)) assert.ok(S[kind]?.includes(k), `${kind}:${k} is on the sheet`);
  for (const k of [...Object.keys(EARRINGS), ...Object.keys(NECKLACES)]) assert.ok(S.jewel.includes(k), `jewel:${k}`);
  for (const k of ['adult', 'child', ...Object.keys(BODY_TYPES)]) for (const d of ['down', 'up', 'left', 'right']) assert.equal(PERSON3.hands[k][d].length, PERSON3.steps, `${k} ${d}`);
});

test('a part the full-colour sheet has not drawn yet falls back to the next best', () => {
  const has = new Set(PERSON3.layers.map((b) => b.split('|')[0])), F = PERSON3.fallback;
  assert.equal(drawnPart('hair:bob', has, F), 'hair:bob');              // 183d: drawn now
  assert.equal(drawnPart('eyes:sleepy', has, F), 'eyes:round');         // an eye style not drawn yet
  assert.equal(drawnPart('body^stout', has, F), 'body');               // a body type not drawn: the plain body
  assert.equal(drawnPart('body^broad', has, F), 'body^broad');          // 183e: drawn now
  assert.equal(drawnPart('hat:fez', has, F), 'hat:fez');                // nothing to stand in: not drawn
  assert.equal(drawnPart('hair:bob', has, undefined), 'hair:bob');      // the other sheets: as they are
});

// 183d: the hair styles and beards from art/person3/hair.png, over a bald head.
test('every hair style and beard a look can pick is drawn on the chibi sheet, over a bald head', () => {
  for (const [kind, styles] of [['hair', HAIR_STYLES], ['beard', BEARDS]]) for (const k of Object.keys(styles)) {
    assert.ok(PERSON3.styles[kind].includes(k), `${kind}:${k} in styles`);
    assert.ok(PERSON3.layers.some((b) => b.startsWith(`${kind}:${k}|`)), `${kind}:${k} drawn`);
  }
  assert.ok(!PERSON3.fallback.hair && !PERSON3.fallback.bald, 'no stand-in hair and no skin-coloured dome any more');
  assert.ok(!PERSON3.layers.some((b) => b.startsWith('body|hair')), 'the body is bald: its hair is a style');
  const L = lookOf({ hair: '#000', skin: '#fff', hairStyle: 'bob', beard: 'goatee' });
  assert.deepEqual([L.hair, L.beard], ['bob', 'goatee']);
  const parts = headParts(L, '', true);
  assert.ok(parts.indexOf('beard:goatee') > parts.indexOf('hair:bob'), 'the beard over the hair');
});

test('the gradient map keeps the colour picked at the middle grey, an outline below and a lit tone above', () => {
  const G = gradient('#c8743c'), at = (g) => [...G.slice(g * 3, g * 3 + 3)];
  assert.deepEqual(at(204), [0xc8, 0x74, 0x3c]);
  const lum = ([r, g, b]) => 0.3 * r + 0.59 * g + 0.11 * b;
  for (let g = 1; g <= 204; g++) assert.ok(lum(at(g)) >= lum(at(g - 1)) - 0.5, `darker below the colour at ${g}`);
  assert.ok(lum(at(0)) < 40 && lum(at(255)) > lum(at(204)));
});

// 183c: Nuno's faces (art/person3/faces.png), and the walking and seated frames drawn in art/person3/body.png.
test('every face style a look can pick is drawn on the chibi sheet, in each view that shows a face', () => {
  const kinds = { eyes: EYES, brows: BROWS, nose: NOSES, mouth: MOUTHS, face: FACES, mark: MARKS };
  for (const [kind, styles] of Object.entries(kinds)) for (const k of Object.keys(styles)) {
    assert.ok(PERSON3.styles[kind].includes(k), `${kind}:${k} in styles`);
    assert.ok(PERSON3.layers.some((b) => b.startsWith(`${kind}:${k}|`)), `${kind}:${k} drawn`);
  }
  assert.equal(drawnPart('eyes:narrow', new Set(PERSON3.layers.map((b) => b.split('|')[0])), PERSON3.fallback), 'eyes:narrow');
});

test('on the chibi sheet the face is drawn over the hair; on the others under it', () => {
  const L = lookOf({ hair: '#000', skin: '#fff', hairStyle: 'short', brows: 'thick', mouth: 'grin', marks: ['mole'], hat: '#a33', hatStyle: 'straw' });
  const over = headParts(L, '', true), under = headParts(L, '', false);
  assert.ok(over.indexOf('brows:thick') > over.indexOf('hair:short') && over.indexOf('mark:mole') < over.indexOf('hat:straw'));
  assert.ok(under.indexOf('brows:thick') < under.indexOf('hair:short'));
  assert.deepEqual([...over].sort(), [...under].sort());   // the same parts, only the order changes
  assert.equal(PERSON3.faceOver, true);
});

test('the walk sinks a pixel on each step and the seated frames are their own, the head two lower', () => {
  assert.deepEqual(PERSON3.bobs, [0, 1, 0, 1, 0]);   // stand, step a, pass, step b, the other pass
  assert.deepEqual(PERSON3.walk, [1, 2, 3, 4]);   // 188: four drawn poses, none used twice
  assert.equal(PERSON3.anchors.seat, 2);
  const stand = new Set(['down', 'up', 'left', 'right'].map((d) => PERSON3.dirs[d] * PERSON3.steps));
  for (const d of ['down', 'up', 'left', 'right']) {
    assert.ok(!stand.has(PERSON3.seated[d]), `${d} seated is drawn`);
    assert.ok(PERSON3.seated[d] >= PERSON3.steps * 4 && PERSON3.seated[d] < PERSON3.columns);
  }
});

// 183e: hats, extras, jewels, the satchel, outfits, the child and the body types, from art/person3.
test('everything a look can wear is drawn on the chibi sheet, on every body', () => {
  const has = (part) => PERSON3.layers.some((b) => b.startsWith(`${part}|`));
  const hats = new Set(['straw', ...Object.values(CLOTHES).filter((c) => c.slot === 'hat').map((c) => c.style)]);
  for (const k of hats) assert.ok(PERSON3.styles.hat.includes(k) && has(`hat:${k}`), `hat:${k}`);   // every hat the game offers
  for (const k of Object.keys(EXTRAS)) assert.ok(has(`extra:${k}`), `extra:${k}`);
  for (const k of [...Object.keys(EARRINGS), ...Object.keys(NECKLACES)]) assert.ok(has(`jewel:${k}`), `jewel:${k}`);
  for (const t of ['', ...Object.keys(BODY_TYPES).map((t) => `^${t}`)]) {
    assert.ok(has(`body${t}`) && has(`gear:bag${t}`), `body${t}`);
    for (const k of Object.keys(OUTFITS)) assert.ok(has(`outfit:${k}${t}`), `outfit:${k}${t}`);
  }
  assert.ok(has('body:child'));
  for (const k of PERSON3.styles.hair) assert.ok(has(`hair:${k}@hat`), `hair:${k}@hat`);   // trimmed under a hat
  const tinted = new Set(PERSON3.layers.map((b) => b.split('|')[1]));
  for (const k of ['hat', 'band', 'scarf', 'jewel', 'bag', 'acc']) assert.ok(tinted.has(k), `a ${k} band`);
});

test('a child and the body types: heads where their bodies put them, hands for every step', () => {
  const B = PERSON3.bodies;
  assert.ok(B.child.dy > 0 && B.child.bob === false, 'a child: the head lower, no walking bob');
  assert.ok(B.tall.dy < 0 && B.petite.dy > 0 && B.slim.dy === 0 && B.broad.dy === 0 && B.round.dy === 0);
  for (const k of ['child', ...Object.keys(BODY_TYPES)]) for (const d of ['down', 'up', 'left', 'right']) {
    assert.equal(PERSON3.hands[k][d].length, PERSON3.steps, `${k} ${d}`);
    for (const step of PERSON3.hands[k][d]) for (const [x, y] of step) assert.ok(Math.abs(x) < 12 && y < 0, `${k} ${d} ${x},${y}`);
  }
  assert.ok(PERSON3.openHats.includes('hood') && PERSON3.openHats.includes('garland'), 'the hood shows the fringe');
});

// 185b: skin shades no more colourful than the skin itself, so pale skin's ears and hands are not red; mid and dark
// skins shade as before.
test('185b: pale skin does not shade to red; darker skins unchanged', () => {
  const C = ([r, g, b]) => (Math.max(r, g, b) - Math.min(r, g, b)) / 255;   // chroma
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  let changed = 0;
  for (const skin of LOOKS.skin) {
    const soft = ramp(skin, true), hard = ramp(skin);
    for (const t of [205, 160]) assert.ok(C(soft[t]) <= C(rgb(skin)) + 0.01, `${skin} tone ${t}`);
    if (JSON.stringify(soft) !== JSON.stringify(hard)) changed++;
  }
  assert.equal(changed, 5);   // skins 1, 2, 6 and 7, the pale ones; skin 3's shade a touch softer
  assert.deepEqual(ramp('#3d6a8f', true), ramp('#3d6a8f'));   // a mid colour keeps its shades
});

// 188: the walk. A small PNG reader, so the sheet's own pixels are checked, not its layout alone.
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
function pixelsOf(path) {   // { alpha, tone }, each (x, y) => of a non-interlaced 8-bit PNG (RGBA, grey + alpha or palette)
  const b = readFileSync(path), idat = []; let w, h, type, trns = null;
  for (let o = 8; o < b.length;) {
    const n = b.readUInt32BE(o), k = b.toString('latin1', o + 4, o + 8), d = b.subarray(o + 8, o + 8 + n);
    if (k === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); assert.equal(d[8], 8); type = d[9]; }
    if (k === 'tRNS') trns = d;
    if (k === 'IDAT') idat.push(d);
    o += n + 12;
  }
  const bpp = { 6: 4, 4: 2, 3: 1 }[type], raw = inflateSync(Buffer.concat(idat)), stride = w * bpp, px = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) for (let i = 0; i < stride; i++) {
    const f = raw[y * (stride + 1)], v = raw[y * (stride + 1) + 1 + i], a = i >= bpp ? px[y * stride + i - bpp] : 0, u = y ? px[(y - 1) * stride + i] : 0, c = y && i >= bpp ? px[(y - 1) * stride + i - bpp] : 0;
    const p = a + u - c, pa = Math.abs(p - a), pb = Math.abs(p - u), pc = Math.abs(p - c);
    px[y * stride + i] = v + [0, a, u, (a + u) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? u : c][f];
  }
  const at = (x, y) => y * stride + x * bpp;
  return { alpha: (x, y) => (type === 3 ? trns?.[px[at(x, y)]] ?? 255 : px[at(x, y) + bpp - 1]), tone: (x, y) => px[at(x, y)] };   // tone: the first channel, or the palette's index
}
const page0 = pixelsOf('assets/sprites/person3-0.png');
function drawnAt(band, dir, step) {   // [x, y, tone] of every pixel a band draws in a frame
  const n = PERSON3.layers.indexOf(band), col = PERSON3.dirs[dir] * PERSON3.steps + step, out = [];
  assert.ok(n >= 0 && n < PERSON3.pageBands, band);
  for (let y = 0; y < 32; y++) for (let x = 0; x < 24; x++) if (page0.alpha(col * 24 + x, n * 32 + y)) out.push([x, y, page0.tone(col * 24 + x, n * 32 + y)]);
  return out;
}

test('188: shoes stay shoes on every walking step, and trousers show in every frame', () => {
  for (const d of ['down', 'up', 'left', 'right']) for (let s = 0; s < PERSON3.steps; s++) {
    assert.ok(drawnAt('body|shoes', d, s).length >= 5, `${d} step ${s}: shoes`);
    assert.ok(drawnAt('body|pants', d, s).length >= 8, `${d} step ${s}: trousers`);   // 205: boots are two rows, so a front step shows one row of trousers
  }
});

test('188: every pose of the walk is its own from the side: no two draw the same legs', () => {   // the two passes share an outline: the near leg is lit, the far one shaded
  for (const d of ['left', 'right']) {
    const legs = PERSON3.walk.map((s) => JSON.stringify([drawnAt('body|pants', d, s), drawnAt('body|shoes', d, s)]));
    assert.equal(new Set(legs).size, PERSON3.walk.length, d);
  }
});

test('188: from the side the legs stride and the near arm swings, the left view the right one mirrored', () => {
  const wide = (d, s) => { const xs = drawnAt('body|shoes', d, s).map(([x]) => x); return Math.max(...xs) - Math.min(...xs); };
  for (const d of ['left', 'right']) {
    for (const s of [1, 3]) assert.ok(wide(d, s) > wide(d, 0) + 2, `${d} step ${s}: feet apart`);
    const f = d === 'right' ? 1 : -1, hand = (s) => PERSON3.hands.adult[d][s][0][0] * f;
    assert.ok(hand(1) < hand(0) && hand(0) < hand(3), `${d}: the arm back, then forward`);
  }
  for (const b of ['body|shirt', 'body|pants', 'body|shoes']) for (let s = 0; s < PERSON3.steps; s++)
    assert.deepEqual(drawnAt(b, 'left', s).map(([x, y]) => `${22 - x},${y}`).sort(), drawnAt(b, 'right', s).map(([x, y]) => `${x},${y}`).sort(), `${b} ${s}`);
});
