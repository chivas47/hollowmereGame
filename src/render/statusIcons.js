// v396 (roadmap 126): the status icons on the HUD (ui/statusBar.js), 16x16 letter art in the menu icons' palette.
// A status names its icon in data/statuses.js; one without art here shows its first letter.
import { paintLetters } from './menuIcons.js';

// Rows written short: padded with see-through pixels to 16 x 16.
const pad = (rows) => Array.from({ length: 16 }, (_, y) => (rows[y] || '').padEnd(16, '.').slice(0, 16));

export const STATUS_ICONS = {
  food: [
    '................', '.....w...w......', '......w...w.....', '.....w...w......', '................', '..kkkkkkkkkkkk..',
    '.kYYGGoYYGoYYYk.', '.kyyyyyyyyyyyyk.', '..knnnnnnnnnnk..', '..knnnnnnnnnnk..', '...knnnnnnnnk...', '....knnnnnnk....',
    '.....kkkkkk.....', '................', '................', '................'],
  drink: [
    '................', '......w..w......', '.......w..w.....', '......w..w......', '..kkkkkkkkkk....', '..kllllllllkkk..',
    '..kbbbbbbbbk.k..', '..kbbbbbbbbk.k..', '..kbbbbbbbbkkk..', '..kbbbbbbbbk....', '...kbbbbbbk.....', '....kkkkkk......',
    '..kkkkkkkkkk....', '................', '................', '................'],
  blessing: [
    '.......kk.......', '......kYYk......', '......kYYk......', '.....kYYYYk.....', 'kkkkkkYYYYkkkkkk', '.kYYYYYYYYYYYYk.',
    '..kYYYYyyYYYYk..', '...kYYYyyYYYk...', '....kYYyyYYk....', '...kYYyyyyYYk...', '..kYYyykkyyYYk..', '..kYyyk..kyyYk..',
    '.kyyk......kyyk.', '.kkk........kkk.', '................', '................'],
  ward: [
    '................', '..kkkkkkkkkkkk..', '..kwwwwwwSSSSk..', '..kwwwwwwSSSSk..', '..kwwwwwwSSSSk..', '..kwwwwwwSSSSk..',
    '..kSSSSSSwwwwk..', '..kSSSSSSwwwwk..', '...kSSSSSwwwk...', '...kSSSSSwwwk...', '....kSSSSwwk....', '.....kSSSwk.....',
    '......kSwk......', '.......kk.......', '................', '................'],
  savage: [
    '................', '........kkkk....', '.......kYYk.....', '......kYYk......', '.....kYYk.......', '....kYYkkkkk....',
    '...kYYYYYYYk....', '...kkkkkYYk.....', '.......kYYk.....', '......kYYk......', '.....kYYk.......', '....kYk.........',
    '....kk..........', '................', '................', '................'],
  // v397 (roadmap 127): the debuff families (data/debuffs.js icon)
  slow: pad(['', '', '.........kkk', '........kyyyk', '.......kyokoyk', '.......kyoooyk', '.......kyyoyyk', '..k.k...kyyyk', '..kgk....kkk', '...kgk..kgggk', '...kgggggggggk', '....kgggggggggk', '.....kkkkkkkkk']),
  bleed: pad(['.......kk', '......krrk', '......krrk', '.....krrrrk', '.....krrrrk', '....krrrrrrk', '....krprrrrk', '...krprrrrrrk', '...krprrrrrrk', '...krrrrrrrRk', '...krrrrrrRRk', '....krrrrRRk', '.....kRRRRk', '......kkkk']),
  poison: pad(['.......kk', '......kGGk', '......kGGk', '.....kGGGGk', '.....kGGGGk', '....kGGGGGGk', '....kGwGGGGk', '...kGwGGGGGGk', '...kGwGGGGGGk', '...kGGGGGGGgk', '...kGGGGGGggk', '....kGGGGggk', '.....kggggk', '......kkkk']),
  fire: pad(['.......k', '......kok', '......koyk', '.....koyok..k', '....kooyyok.kk', '..k.koyyyyokok', '.kokoyyYyyyook', '.kooyyYYYyyyok', '.koyyYYYYYyyok', '.koyyYYwYYyyok', '.koyyYwwwYyyok', '..koyYwwwYyok', '...koyYYYyok', '....kkkkkkk']),
  shock: pad(['', '........kkkk', '.......kllk', '......kllk', '.....kllk', '....kllkkkkk', '...kllllllk', '...kkkkkllk', '.......kllk', '......kllk', '.....kllk', '....klk', '....kk']),
  cold: pad(['.......l', '....l..l..l', '.....l.l.l', '..l...lll...l', '...l.l.l.l.l', '....l..l..l', '.lllllllwllllll', '....l..l..l', '...l.l.l.l.l', '..l...lll...l', '.....l.l.l', '....l..l..l', '.......l']),
  blind: pad(['', '..............k', '....kkkkkkk..k', '..kkwwwwwwwkkk', '.kwwwwkkkkwkwk', 'kwwwwkbbbkkwwwk', 'kwwwwkbkkbkwwwk', '.kwwwkbkbbkwwk', '..kkwkkbbkwkk', '....kkkkkkk', '...k', '..k']),
  break: pad(['', '..kkkkkkkkkkkk', '..ksssskssssk', '..ksssskksssk', '..ksssssksssk', '..kssssksssssk', '..ksssskkssssk', '...ksssskssk', '...kssskssssk', '....ksskssk', '.....kskssk', '......kksk', '.......kk']),
  daze: pad(['', '..Y.......Y', '.YYY.....YYY', '..Y.......Y', '......Y', '.....YYY', '......Y', '', '...kkkkkkkk', '..kccccccccck', '..kcckcckccck', '..kcccccccck', '...kckkkkck', '....kkkkkk']),
  drain: pad(['......kkkk', '....kkkkkkkk', '....kssssssk', '....kssssssk', '....kssssssk', '....kGGGGGGk', '....kggggggk', '....kkkkkkkk', '', '.......rr', '.......rr', '.....rrrrrr', '......rrrr', '.......rr']),
  root: pad(['', '...g......g', '...gg....gg', '....gG..Gg', '.....gGGg', '......nn', '......nn', '.....nnnn', '....nn..nn', '...nn....nn', '..nn......nn', '.nn........nn']),
  curse: pad(['', '.....kkkkkk', '....kVVVVVVk', '...kVVVVVVVVk', '...kVkkVVkkVk', '...kVkkVVkkVk', '...kVVVVVVVVk', '....kVVkkVVk', '.....kVVVVk', '.....kvkvkvk', '......kkkkk']),
  mark: pad(['', '.....kkkkkk', '....krrrrrrk', '...krrwwwwrrk', '..krrwrrrrwrrk', '..krwrrkkrrwrk', '..krwrkrrkrwrk', '..krwrkrrkrwrk', '..krwrrkkrrwrk', '..krrwrrrrwrrk', '...krrwwwwrrk', '....krrrrrrk', '.....kkkkkk']),
};

// Paints a status's icon into a 16x16 canvas; false when it has no art (the caller shows a letter).
export function drawStatusIcon(cv, icon) {
  if (!STATUS_ICONS[icon]) return false;
  paintLetters(cv, STATUS_ICONS[icon]);
  return true;
}
