// Roadmap 85c: the journal's Creatures tab. One card a kind: its picture, where it lives, how it fights, how many
// you have defeated, its slaying goal and its drops (each shown once it has dropped for you). Only kinds met are
// listed (140b, polish 60); the rest count toward the "still to meet" line.
import { G } from '../core/game.js';
import { MONSTERS } from '../data/monsters.js';
import { SLIME } from '../data/minerals.js';
import { ITEMS } from '../data/items.js';
import { GOALS } from '../data/guild.js';
import { LOOT } from '../data/loot.js';
import { howToFight, whereLives, BESTIARY_ORDER, strengthLine } from '../data/bestiary.js';
import { slain, itemName } from '../systems/guild.js';
import { ready } from '../render/sheets.js';
import { drawMonster, drawSlime } from '../render/sprites.js';
import { drawGuardian, hasArt } from '../render/guardianArt.js';
import { GUARDIANS } from '../data/sprites.js';
import { addJournalTab } from './museum.js';
import { pictureCell, pictureGrid, darken } from './picture.js';

const pics = {};   // kind -> data URL, kept once drawn from the loaded sheet (a code-art fallback is redrawn next time)
function picture(kind, dark = false) {   // 125d: dark, a kind not met yet as its silhouette
  const key = dark ? `${kind}|dark` : kind;
  if (pics[key]) return pics[key];
  if (typeof document === 'undefined') return '';
  const own = hasArt(kind) && ready(GUARDIANS.sheet), c = document.createElement('canvas'); c.width = own ? GUARDIANS.w : 24; c.height = own ? GUARDIANS.w : 24;   // 266: a guardian in its own art
  const x = c.getContext('2d'), col = MONSTERS[kind].color || SLIME.colors[0];
  if (own) drawGuardian(x, c.width / 2, c.height - 8, kind); else if (kind === 'slime') drawSlime(x, 12, 22, col, false, 0); else drawMonster(x, 12, 24, kind, col, false, 0);
  if (dark) darken(c);
  const url = c.toDataURL();
  if (own || (ready('monsters') && !hasArt(kind))) pics[key] = url;
  return url;
}

const goalOf = (kind) => Object.keys(GOALS).find((k) => k === kind || GOALS[k].kinds?.includes(kind));

function card(kind) {
  const d = MONSTERS[kind], B = G.S.bestiary, n = G.S.slain[kind] || 0;
  if (!B.seen.includes(kind)) return `<div class="shoprow beast"><div><b>???</b><span>Not met yet.</span></div><div class="beastpic unknown">?</div></div>`;
  const got = B.drops[kind] || [], rows = LOOT[kind] || [];
  const drops = rows.map(([item]) => (got.includes(item) ? ITEMS[item].name : '?')).join(', ');
  const g = goalOf(kind), goal = g && GOALS[g];
  const goalLine = goal ? `<br>Lodge goal: ${Math.min(slain(g), goal.n).toLocaleString('en-US')} of ${goal.n.toLocaleString('en-US')} ${goal.label}${G.S.goalsClaimed.includes(g) ? ' (reward claimed)' : `, for ${ITEMS[goal.reward]?.name || itemName(goal.reward)}`}.` : '';
  return `<div class="shoprow beast"><div><b>${d.name}</b><span>${whereLives(kind)} ${howToFight(kind)}<br>${strengthLine(kind)} Defeated: ${n.toLocaleString('en-US')}.${B.elites?.includes(kind) ? ' You have beaten an elite one.' : ''} Drops: ${drops}.${goalLine}</span></div><img class="beastpic${hasArt(kind) ? ' guardian' : ''}" src="${picture(kind)}" alt=""></div>`;
}

addJournalTab('creatures', 'Creatures', () => {
  const met = BESTIARY_ORDER.filter((k) => G.S.bestiary.seen.includes(k)).length, left = BESTIARY_ORDER.length - met;
  return `<p>Met ${met} of ${BESTIARY_ORDER.length} kinds of creature.${left ? ` <span class="role">${left} still to meet.</span>` : ''}</p>${pictureGrid(BESTIARY_ORDER.map((k) => (G.S.bestiary.seen.includes(k)   // 125d: every kind at a glance; not met: its silhouette
    ? pictureCell({ icon: picture(k), label: MONSTERS[k].name, attrs: 'tabindex="-1"' }) : pictureCell({ icon: picture(k, true), label: 'Not met yet', cls: 'none', attrs: 'tabindex="-1"' }))))}${met ? '' : '<p class="role">Each kind you meet in the mines and the wilds gets a card here.</p>'}${BESTIARY_ORDER.filter((k) => G.S.bestiary.seen.includes(k)).map(card).join('')}`;
});
