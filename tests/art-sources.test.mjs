// The editable art (art/README.md): every monster shape and person style the sheets carry has its source PNG, in the
// size its build script reads, and the palettes give each key letter one colour. A missing or misshapen file would
// stop tools/sprites/person_full.py or monsters.py the next time someone rebuilds a sheet.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { MONSTER_LAYERS, MONSTER_FULL, MONSTER_PAINTED, MONSTER_ART } from '../src/data/monsterSheet.js';
import { PERSON3 as PERSON } from '../src/data/personSheet3.js';

const size = (path) => { const b = readFileSync(path); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };   // PNG IHDR
const gpl = (path) => readFileSync(path, 'utf8').split('\n').filter((l) => /^\s*\d+\s+\d+\s+\d+\s+\S/.test(l))
  .map((l) => { const [r, g, b, letter] = l.trim().split(/\s+/); return { rgb: `${r},${g},${b}`, letter }; });

test('every monster shape has its art, a strip of 24 px frames as long as the game thinks (242)', () => {
  const shapes = [...new Set(MONSTER_LAYERS.map((l) => l.split('.')[0]))];
  const names = (dir) => (existsSync(dir) ? readdirSync(dir) : [])   // 186f: every shape is full colour now, so art/monsters/ is gone
    .filter((f) => f.endsWith('.png')).map((f) => f.slice(0, -4));
  const keyed = names('art/monsters'), full = names('art/monsters3');   // 186a: full-colour shapes in art/monsters3/
  assert.deepEqual([...keyed, ...full].sort(), [...shapes].sort(), 'each shape drawn once, in one of the two folders');
  assert.deepEqual(full.sort(), [...MONSTER_FULL, ...MONSTER_PAINTED].sort(), 'the sheet knows which shapes are full colour');
  for (const s of shapes) assert.deepEqual(size(`art/${full.includes(s) ? 'monsters3' : 'monsters'}/${s}.png`), [24 * MONSTER_ART[s].frames, 24], s);
});

// 183f: people are drawn in full colour in art/person3/ (tools/sprites/person_full.py): every sheet there is whole
// 24 x 32 frames, and outfits have their own folder.
test('the person art is whole 24 x 32 frames', () => {
  const files = ['body', 'body-child', ...PERSON.styles.body.map((t) => `body-${t}`), 'hair', 'hats', 'extras', 'faces', 'poses'];
  for (const f of files) {
    const path = `art/person3/${f}.png`;
    assert.ok(existsSync(path), path);
    const [w, h] = size(path);
    assert.ok(w % 24 === 0 && h % 32 === 0 && w && h, `${path} is ${w}x${h}`);
  }
  for (const t of PERSON.styles.top) assert.deepEqual(size(`art/person3/shirts/${t}.png`), size('art/person3/body.png'), t);   // 249
  for (const o of PERSON.styles.outfit) assert.deepEqual(size(`art/person3/outfits/${o}.png`), size('art/person3/body.png'), o);   // 251
  assert.ok(readdirSync('art/person3/outfits').some((f) => f.endsWith('.png')));
});

// 267: a sheet is cut up by place, so one saved at another size shows the wrong pictures. art/sheets.json holds the sizes.
test('every painted sheet is the size the game cuts it up by', () => {
  const known = JSON.parse(readFileSync('art/sheets.json', 'utf8')), built = /^(person3-\d+|monsters|guardians|statues|buildings(-\w+)?|title-\w+-(wide|tall))\.png$/;   // these have their own checks
  const sheets = readdirSync('assets/sprites').filter((f) => f.endsWith('.png') && !built.test(f)).map((f) => `assets/sprites/${f}`);
  for (const p of sheets) assert.deepEqual(size(p), known[p]?.size, `${p}: run python3 tools/sprites/build_art.py`);
  for (const p of Object.keys(known)) assert.ok(existsSync(p), `${p} is gone`);
});

test('the palettes give each letter one colour and each colour one letter', () => {
  for (const p of ['art/monsters.gpl']) {
    const rows = gpl(p);
    assert.ok(rows.length > 0, p);
    assert.equal(new Set(rows.map((r) => r.rgb)).size, rows.length, `${p}: a colour twice`);
    assert.equal(new Set(rows.map((r) => r.letter)).size, rows.length, `${p}: a letter twice`);
  }
  assert.deepEqual(gpl('art/monsters.gpl').map((r) => r.letter).sort(), ['B', 'G', 'L', 'W', 'b', 'c', 'g', 'x']);
});
