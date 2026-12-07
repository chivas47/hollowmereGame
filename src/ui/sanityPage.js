// Roadmap 138e: the Sanity page at the foot of the Journal's Hints tab (ui/hints.js), once the Lamplighter has shown
// the meter. Where you stand, what wears it down, what brings it back, and what comes for you. Plain HTML from the
// data, no DOM, so a test can read it.
import { SANITY, STAGES, RESTORE, SHADOWS } from '../data/sanity.js';
import { DISHES } from '../data/cooking.js';
import { stageOf } from '../systems/sanity.js';

const LINE = {
  steady: 'Steady. Nothing is wrong.',
  uneasy: 'Uneasy. The edges of the world darken and you hear whispers.',
  shaken: 'Shaken. You see things that are not there, and a watcher stares from the dark.',
  breaking: 'Breaking. Shadows come for you. Go home.',
};

export function sanityPage(S) {
  if (!S?.sanity?.shown) return '';
  const s = S.sanity, st = stageOf(s.v), them = S.partner?.sanity;
  const broth = DISHES[RESTORE.broth.dish].name, set = SHADOWS.settings[S.shadows] || SHADOWS.settings[SHADOWS.setting];
  return `<h3>Sanity</h3>
    <p>${Math.round(s.v)} of ${SANITY.max}: ${LINE[st.id]}${s.sleepless ? ' You have not slept: only sleep lifts you past 50.' : ''}</p>
    ${them && S.partner.picked ? `<p class="role">Farmer two: ${Math.round(them.v)} of ${SANITY.max}, ${stageOf(them.v).name.toLowerCase()}.</p>` : ''}
    <ul>
      <li>It wears down after 2 am: ${SANITY.dark} an hour in the dark, ${SANITY.light} in light (at home, in the greenhouse, under street lamps). Badly hurt, ${SANITY.hurt} an hour at any hour.</li>
      <li>Sleep before 2 am gives it all back; after 2 am, at least ${SANITY.lateSleep}. You can go one night without sleep, never two.</li>
      <li>${broth}: ${RESTORE.broth.mind} a bowl, the only dish that helps. A hello to a friend at ${RESTORE.friend.hearts} hearts or more: ${RESTORE.friend.mind}. Patting your pet: ${RESTORE.pet}. A festival: all of it.</li>
      <li>Stages: ${STAGES.map((x, i) => (x.from ? `${x.name} ${x.from}+` : `${x.name} under ${STAGES[i - 1].from}`)).join(', ')}. At zero you collapse and wake at home.</li>
      <li>Shadows (${set.name}, change it on the menu's Farms page): strike one down with your weapon and you get ${SHADOWS.faced} back.</li>
    </ul>`;
}
