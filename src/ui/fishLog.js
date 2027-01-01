// 431: the fish log, the one the Bag and the Journal both show: every kind as a picture, the ones still to catch as
// dark shapes; picking one says its season or spot (213: hover alone left touch screens out).
import { G, me } from '../core/game.js';
import { FISH } from '../data/fish.js';
import { fishIcon, pictureCell, pictureGrid } from './picture.js';
import { $ } from './dom.js';

const where = (f) => (f.legendary ? `legendary: ${f.seasons[0]}${f.ice ? ', ice hole' : ''}${f.rain ? ', in rain' : ''}, fishing level ${f.level}` : f.spot === 'pot' ? 'a crab pot' : f.spot === 'ice' ? 'winter, ice hole' : f.seasons.length === 4 ? 'all year' : f.seasons.join(', '));

export function fishLog(S = me()) {
  const kinds = Object.entries(FISH), known = kinds.filter(([k]) => S.fishLog[k] > 0).length;
  const cells = kinds.map(([k, f]) => (S.fishLog[k] > 0
    ? pictureCell({ icon: fishIcon(k), label: `${f.name}: ${S.fishLog[k]} caught, ${where(f)}`, count: S.fishLog[k], attrs: 'data-fish' })
    : pictureCell({ icon: fishIcon(k, false), label: `Not caught yet: ${where(f)}`, cls: 'unknown', attrs: 'data-fish' })));
  return `<h3>Fish log <span class="role">${known} of ${kinds.length}${known < kinds.length ? '; dark ones are still to catch' : ''}</span></h3><p class="fishsay" role="status">Pick a fish for its season or spot.</p>${pictureGrid(cells)}`;
}

$('#mbody').addEventListener('click', (e) => {
  const fish = e.target.closest('[data-fish]'); if (fish && G.S) $('#mbody .fishsay').textContent = fish.title;
});
