// v399 (roadmap 128c): the equipment screen's pictures: each slot's empty outline and any piece's icon
// (weapons at their tier from weapons.png, everything else from gear.png: 254).
import { weaponIconURL, gearIconURL } from './icons.js';
import { GEAR_BASES } from '../data/gear.js';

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
};
function paint(rows, main, edge) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 16;
  const g = cv.getContext('2d');
  rows.forEach((row, y) => [...row].forEach((ch, x) => { const c = ch === 'M' ? main : ch === 'k' ? edge : null; if (c) { g.fillStyle = c; g.fillRect(x, y, 1, 1); } }));
  return cv.toDataURL();
}
const cache = {};
// A slot's empty outline (the kind: weapon, offhand, helmet, chest, gloves, boots, amulet, ring, trinket).
export const slotOutline = (kind) => (cache[`o:${kind}`] ||= paint(SHAPES[kind] || SHAPES.trinket, 'rgba(232,220,192,.16)', 'rgba(232,220,192,.38)'));
// A piece's icon by its base (data/gear.js GEAR_BASES) and, for a weapon, its tier. Drawn once, and not kept until its
// sheet has loaded (its slot's outline stands in until then). ui/picture.js pieceIconURL() asks for a piece you own.
export function gearPictureURL(base, tier = 0) {
  const b = GEAR_BASES[base], key = b.weapon ? `${b.weapon}:${tier}` : base;
  return cache[key] || (cache[key] = b.weapon ? weaponIconURL(b.weapon, tier) : gearIconURL(base)) || slotOutline(b.kind);
}
