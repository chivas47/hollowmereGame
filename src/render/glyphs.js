// v405 (roadmap 125a): the tabs' little pictures (the Bag's, the Journal's; 216: and the ranch counter's goods), 16x16 letter art in the menu icons'
// palette (render/menuIcons.js), so a tab is found by its shape as well as its word.
import { paintLetters } from './menuIcons.js';

const pad = (rows) => Array.from({ length: 16 }, (_, y) => (rows[y] || '').padEnd(16, '.').slice(0, 16));
export const GLYPHS = {
  items: pad(['', '......kkkk', '.....kn..nk', '....kkkkkkkk', '...knnnnnnnnk', '..knnnnnnnnnnk', '..knnnyynnnnnk', '..knnnyynnnnnk', '..knnnnnnnnnnk', '..knnnnnnnnnnk', '...knnnnnnnnk', '....kkkkkkkk']),
  gear: pad(['', '............kk', '...........kwk', '..........kwk', '.........kwk', '........kwk', '..k....kwk', '...k..kwk', '....kkwk', '....kyk', '...kykk', '..kyk', '..kk']),
  skills: pad(['', '.......kk', '......kYYk', '......kYYk', '.kkkkkYYYYkkkkk', '..kYYYYYYYYYYk', '...kYYYYYYYYk', '....kYYYYYYk', '...kYYYkkYYYk', '..kYYk....kYYk', '..kkk......kkk']),
  wardrobe: pad(['', '...kkk....kkk', '..kbbbkkkkbbbk', '.kbbbbbbbbbbbbk', '.kkkbbbbbbbbkkk', '...kbbbbbbbbk', '...kbbbbbbbbk', '...kbbbbbbbbk', '...kbbbbbbbbk', '...kbbbbbbbbk', '...kkkkkkkkkk']),
  tools: pad(['', '..kkkkk', '..kssssk', '..kkkkssk', '.....kssk', '......knk', '.......knk', '........knk', '.........knk', '..........knk', '...........knk', '............kk']),
  fish: pad(['', '', '', '.....kkkkk', '...kkllllllk..k', '..klllkllllkkkk', '.klllllllllllkk', '..klllllllllkkk', '...kkllllllk..k', '.....kkkkk']),
  quests: pad(['', '..kkkkkkkkkk', '.kcccccccccck', '..kckkkkkkck', '..kcccccccck', '..kckkkkkcck', '..kcccccccck', '..kckkkkkkck', '..kcccccccck', '.kcccccccccck', '..kkkkkkkkkk']),
  story: pad(['', '..kkkkk.kkkkk', '.kcccccckccccck', '.kckkkcckckkkck', '.kcccccckccccck', '.kckkkcckckkkck', '.kcccccckccccck', '.kckkkcckckkkck', '.kcccccckccccck', '.kkkkkkkkkkkkkk']),
  map: pad(['', '.kkkkkkkkkkkkk', '.kGGGGkccckGGk', '.kGGkcccccckGk', '.kGkcclllcckGk', '.kGkcllllllckk', '.kGGkcllllcGGk', '.kGGGkcccckGGk', '.kGGGGkkkkGGGk', '.kkkkkkkkkkkkk']),
  people: pad(['', '.....kkkkk', '....kccccck', '....kckckck', '....kccccck', '.....kcckk', '......kk', '...kkkkkkkk', '..kbbbbbbbbk', '..kbbbbbbbbk', '..kkkkkkkkkk']),
  museum: pad(['', '......kk', '....kkwwkk', '..kkwwwwwwkk', '.kkkkkkkkkkkk', '..ksk.ksk.ksk', '..ksk.ksk.ksk', '..ksk.ksk.ksk', '..ksk.ksk.ksk', '.kkkkkkkkkkkk', 'kkkkkkkkkkkkkk']),
  notes: pad(['', '...kkkkkkkk', '...kcccccckk', '...kckkkckcck', '...kccccckkkk', '...kckkkkkcck', '...kccccccccck', '...kckkkkkkcck', '...kccccccccck', '...kkkkkkkkkk']),
  achievements: pad(['', '....kk...kk', '....krk.krk', '.....krkrk', '......kkk', '.....kYYYk', '....kYYyYYk', '....kYyYyYk', '....kYYyYYk', '.....kYYYk', '......kkk']),
  completion: pad(['', '..kkkkkkkkkkkk', '..kcccccccccck', '..kccccccccggk', '..kcccccccggck', '..kcggccccggck', '..kccggccggcck', '..kcccggggccck', '..kccccggcccck', '..kcccccccccck', '..kkkkkkkkkkkk']),   // 236: on paper, so it shows on a brown tab
  hints: pad(['', '.....kkkkk', '....kYYYYYk', '...kYYwYYYYk', '...kYYYYYYYk', '...kYYYYYYYk', '....kYYYYYk', '.....kYYYk', '.....kkkkk', '.....ksssk', '.....kkkkk']),
  creatures: pad(['', '', '', '......kkkk', '....kkGGGGkk', '...kGGGGGGGGk', '..kGGwkGGwkGGk', '..kGGkkGGkkGGk', '..kGGGGGGGGGGk', '..kgGGGGGGGGgk', '...kkkkkkkkkk']),
  calendar: pad(['', '..k.k...k.k', '.kkkkkkkkkkkk', '.krrrrrrrrrrk', '.kkkkkkkkkkkk', '.kckckckckcck', '.kcccccccccck', '.kckckckckcck', '.kcccccccrcck', '.kckckckckcck', '.kkkkkkkkkkkk']),
  animals: pad(['', '......kk', '.....krrk', '....kwwwwk', '...kwwkwwwk.kk', '...kwwwwwwkkwk', '....kwwwwwwwwk', '....kwwwwwwwk', '.....kwwwwwk', '......koko', '......kk.kk']),
  // 216: the ranch counter's goods, which are no bag items
  feed: pad(['', '.....kk..kk', '.....knkknk', '......kookk', '.....kccnnk', '....kcccccnk', '...kccccccnnk', '...kcckkkccnk', '...kckyYykcnk', '...kckYyYkcnk', '...kcckkkccnk', '...kccccccnnk.y', '...kccccccnnky.y', '....kkkkkkkk.y.y']),
  hay: pad(['', '', '...y..Y....y', '..kkkkkkkkkkkk', '.kYYyYYYyYYYyYk', '.kyRyyyyyyyyRyk', '.kYRYYyYYYyYRYk', '.kyRyoyyyoyyRyk', '.kYRyYYyYYyYRYk', '.kyRyyyoyyyyRok', '.kYRYyYYYyYYRYk', '.kyRoyyyyyoyRyk', '.kooooooooooook', '..kkkkkkkkkkkk', '...y....y..y']),
  pail: pad(['.....kkkkkk', '...kk......kk', '..k..........k', '..k..........k', '.kkkkkkkkkkkkkk', '.kswwwwwwwwwwSk', '.kSswwwwwwwwSSk', '.kkSSSSSSSSSSkk', '.kskkkkkkkkkkSk', '..kswssssssSSk', '..kswssssssSSk', '..kkkkkkkkkkkk', '...kswssssSSk', '...kswssssSSk', '...kssssssSSk', '....kkkkkkkk']),
  shears: pad(['', '..kk........kk', '..kwk......kwk', '..kwsk....kswk', '...kwsk..kswk', '...kwsk..kswk', '....kwskkswk', '.....kwsswk', '......kyyk', '.....krkkrk', '....krk..krk', '...krk....krk', '...krk....krk', '...krk....krk', '....krk..krk', '.....kk..kk']),
  petter: pad(['', '...kkkkkkk', '..kssssssSk', '..kskkkkksk', '..ksk...ksk', '..ksk..kkkkkkk', '.kkSkk.knnnnnnk', '.krrrk.kkkkkkkk', '.krRrk..ycycyc', '.krrrk..ycycyc', '.kkSkk', '..ksk', '..ksk', '.kkkkkkk', 'kSSSSSSSk', 'kkkkkkkkk']),
};
const cache = {};
// A tab's picture as a data URL (null for a name without one).
export function glyphURL(name) {
  if (!GLYPHS[name]) return null;
  if (cache[name]) return cache[name];
  const cv = document.createElement('canvas'); cv.width = cv.height = 16;
  paintLetters(cv, GLYPHS[name]);
  return (cache[name] = cv.toDataURL());
}
