// v399 (roadmap 128c): the equipment screen's pictures: each slot's empty outline, boots in their own colour, any
// piece's icon (weapons at their tier, rings and trinkets as in the bag), and the farmer drawn large.
import { G } from '../core/game.js';
import { CLOTHES } from '../data/clothing.js';
import { ITEM_KIND } from '../data/bag.js';
import { iconURL } from './itemIcons.js';
import { weaponIconURL } from './icons.js';
import { drawPerson } from './sprites.js';
import { outfitPal } from '../systems/clothing.js';
import { baseOf, tierOf } from '../systems/gear.js';

const pad = (rows) => Array.from({ length: 16 }, (_, y) => (rows[y] || '').padEnd(16, '.').slice(0, 16));
// Outlines: M the shape, k its edge.
const SHAPES = {
  weapon: pad(['', '............kk', '...........kMk', '..........kMk', '.........kMk', '........kMk', '.......kMk', '..k...kMk', '...k.kMk', '....kMk', '...kkkk', '..kMk.k', '.kMk', '.kk']),
  offhand: pad(['', '..kkkkkkkkkkkk', '..kMMMMMMMMMMk', '..kMMMMMMMMMMk', '..kMMMMMMMMMMk', '..kMMMMMMMMMMk', '..kMMMMMMMMMMk', '...kMMMMMMMMk', '...kMMMMMMMMk', '....kMMMMMMk', '.....kMMMMk', '......kMMk', '.......kk']),
  helmet: pad(['', '', '.....kkkkkk', '....kMMMMMMk', '...kMMMMMMMMk', '..kMMMMMMMMMMk', '..kMMMMMMMMMMk', '..kMMkkkkkkMMk', '..kMMk....kMMk', '..kMMk....kMMk', '..kkkk....kkkk']),
  chest: pad(['', '..kkk......kkk', '.kMMMkkkkkkMMMk', '.kMMMMMMMMMMMMk', '.kkMMMMMMMMMMkk', '..kMMMMMMMMMMk', '..kMMMMMMMMMMk', '..kMMMMMMMMMMk', '..kMMMMMMMMMMk', '..kMMMMMMMMMMk', '..kMMMMMMMMMMk', '..kkkkkkkkkkkk']),
  gloves: pad(['', '....k.k.k', '...kMkMkMk', '...kMkMkMk.k', '...kMMMMMMkMk', '...kMMMMMMMMk', '...kMMMMMMMk', '...kMMMMMMk', '....kMMMMMk', '....kkkkkkk', '....kMMMMMk', '....kkkkkkk']),
  boots: pad(['', '', '....kkkkk', '....kMMMk', '....kMMMk', '....kMMMk', '....kMMMk', '....kMMMk', '....kMMMMkkk', '...kMMMMMMMMk', '...kMMMMMMMMMk', '...kkkkkkkkkkk']),
  amulet: pad(['', '..k........k', '...k......k', '....k....k', '.....k..k', '......kk', '.....kMMk', '....kMMMMk', '....kMMMMk', '.....kMMk', '......kk']),
  ring: pad(['', '', '', '.......kk', '......kMMk', '....kkkkkkkk', '...kMk....kMk', '..kMk......kMk', '..kMk......kMk', '..kMk......kMk', '...kMk....kMk', '....kkkkkkkk']),
  trinket: pad(['', '', '.......kk', '......kMMk', '.....kMMMMk', '....kMMMMMMk', '...kMMMMMMMMk', '....kMMMMMMk', '.....kMMMMk', '......kMMk', '.......kk']),
  // v402 (roadmap 128d): the off hands that are not shields
  tome: pad(['', '..kkkkkkkkkkk', '..kMMMMMMMMMMk', '..kMkkkkkkkMMk', '..kMMMMMMMMMMk', '..kMkkkkkkMMMk', '..kMMMMMMMMMMk', '..kMMMMMMMMMMk', '..kMMMMMMMMMMk', '..kkkkkkkkkkkk', '..kWWWWWWWWWWk', '..kkkkkkkkkkkk']),
  orb: pad(['', '', '......kkkk', '.....kMMMMk', '....kMWMMMMk', '....kMMMMMMk', '....kMMMMMMk', '.....kMMMMk', '......kkkk', '.....kkkkkk', '....kkkkkkkk']),
  dagger: pad(['', '.............k', '............kMk', '...........kMk', '..........kMk', '.........kMk', '........kMk', '...k...kMk', '....k.kMk', '.....kkk', '....kk.k', '...kk', '..kk']),
};
// v402: the shape a base kind's icon takes (off hands by what they are).
const SHAPE_OF = (b) => (b.sub === 'tome' ? 'tome' : b.sub === 'catalyst' ? 'orb' : b.sub === 'dagger' ? 'dagger' : b.kind);
function paint(rows, main, edge, light = 'rgba(255,255,255,.75)') {   // W: a glint or a page edge
  const cv = document.createElement('canvas'); cv.width = cv.height = 16;
  const g = cv.getContext('2d');
  rows.forEach((row, y) => [...row].forEach((ch, x) => { const c = ch === 'M' ? main : ch === 'k' ? edge : ch === 'W' ? light : null; if (c) { g.fillStyle = c; g.fillRect(x, y, 1, 1); } }));
  return cv.toDataURL();
}
const cache = {};
// A slot's empty outline (the kind: weapon, offhand, helmet, chest, gloves, boots, amulet, ring, trinket).
export const slotOutline = (kind) => (cache[`o:${kind}`] ||= paint(SHAPES[kind] || SHAPES.trinket, 'rgba(232,220,192,.16)', 'rgba(232,220,192,.38)'));
// A piece's icon: weapons from the weapon sheet at their tier, boots in their colour, rings and trinkets as the bag draws them.
export function pieceIconURL(uid) {
  const b = baseOf(uid);
  if (!b) return null;
  if (b.weapon) {   // v400: drawn once per weapon and tier (not kept until the weapon sheet has loaded)
    const k = `w:${b.weapon}:${tierOf(uid)}`;
    return cache[k] || (cache[k] = weaponIconURL(b.weapon, tierOf(uid))) || slotOutline('weapon');
  }
  if (b.kind === 'boots') return (cache[`b:${b.look}`] ||= paint(SHAPES.boots, CLOTHES[b.look]?.color || '#6b5a48', '#1c1712'));
  const key = b.ring || b.trinket;
  if (key) return iconURL(key, ITEM_KIND[key]);
  const shape = SHAPE_OF(b);   // v402: helmets, chest armor, gloves, amulets and off hands in their own colour
  return (cache[`s:${shape}:${b.color}`] ||= paint(SHAPES[shape] || SHAPES.trinket, b.color || '#8a5a32', '#1c1712'));
}
// The farmer in their outfit, facing you, for the middle of the screen (CSS scales it, pixelated).
// v400: drawn once per look (the farmer's profile and outfit), so the browser keeps one decoded image.
let portrait = { key: null, url: null };
export function portraitURL() {
  const pal = outfitPal(G.S.profile, G.S.outfit), key = JSON.stringify(pal);
  if (portrait.key === key) return portrait.url;
  const cv = document.createElement('canvas'); cv.width = 24; cv.height = 36;   // 188: the whole 24 x 32 person, tall hats included (find 80)
  drawPerson(cv.getContext('2d'), 12, 35, 'down', false, 0, pal);
  portrait = { key, url: cv.toDataURL() };
  return portrait.url;
}
