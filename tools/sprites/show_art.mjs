// 316: writes assets/sprites/films.png and bones.png from the code art in render/showArt.js:
//   node tools/sprites/show_art.mjs   then   python3 tools/sprites/build_art.py --resized
// They are the art the game shows and may be painted over, so one that is there is left alone unless told:
//   --rebuild films   or   --rebuild bones   (drawn anew from code: loses anything painted by hand)
import { existsSync } from 'node:fs';
import { filmBrush, bonesBrush } from '../../src/render/showArt.js';
import { FILM_SHEET as F, BONES_SHEET as B } from '../../src/data/showArt.js';
import { FILMS } from '../../src/data/theatre.js';
import { writeSheet } from './png.mjs';

const args = process.argv.slice(2), again = args[0] === '--rebuild' ? args.slice(1) : [], cols = F.shots * F.frames;
const make = {
  films: (f) => writeSheet(f, F.w * cols, F.h * FILMS.length, FILMS.flatMap((_, r) => Array.from({ length: cols }, (_, c) => [filmBrush(r, c), c * F.w, r * F.h]))),
  bones: (f) => writeSheet(f, B.w, B.h, [[bonesBrush(), 0, 0]]),
};
for (const [k, draw] of Object.entries(make)) {
  const file = new URL(`../../assets/sprites/${k}.png`, import.meta.url);
  if (existsSync(file) && !again.includes(k)) console.log(`${k}.png is there and may be painted by hand: --rebuild ${k} draws it anew from code.`);
  else { draw(file); console.log(`${k}.png drawn`); }
}
