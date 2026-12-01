// v396 (roadmap 126): the status icons on the HUD (ui/statusBar.js), 16x16 letter art in the menu icons' palette.
// A status names its icon in data/statuses.js; one without art here shows its first letter.
import { paintLetters } from './menuIcons.js';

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
};

// Paints a status's icon into a 16x16 canvas; false when it has no art (the caller shows a letter).
export function drawStatusIcon(cv, icon) {
  if (!STATUS_ICONS[icon]) return false;
  paintLetters(cv, STATUS_ICONS[icon]);
  return true;
}
