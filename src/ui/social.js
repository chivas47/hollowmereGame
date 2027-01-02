// The social menu (v48, F or a click on the neighbours panel) and letters from the mailbox.
import { G, me } from '../core/game.js';
import { on, emit } from '../core/events.js';
import { NPCS } from '../data/npcs.js';
import { personalityOf } from '../data/personality.js';
import { ITEMS } from '../data/items.js';
import { TIER_NAMES } from '../data/gifts.js';
import { storyNeeds } from '../systems/stories.js';   // 248
import { hasMet, hearts, heartStr, isBirthday, isCandidate } from '../systems/npcs.js';
import { readLetter } from '../systems/mail.js';
import { stageOf, ageOf } from '../systems/family.js';
import { lookingForward, dateOf, inDays } from '../systems/wedding.js';   // 461
import { CHILD_WORDS } from '../data/family.js';
import { openModal, closeModal } from './modal.js';
import { faceIcon, childIcon, goodsGrid, shopRow } from './picture.js';
import { $, esc } from './dom.js';

function social() {
  const S = me();
  const rows = NPCS.map((d) => {
    const st = S.npcs[d.id], known = Object.entries(st.known || {});
    if (!hasMet(st)) return shopRow({ icon: faceIcon(d.id, false), title: esc(d.name), detail: 'Not met yet.', cls: 'locked' });   // 431: as in the Journal
    const tastes = Object.keys(TIER_NAMES).map((t) => [t, known.filter(([, k]) => k === t).map(([i]) => ITEMS[i]?.name || i)]).filter(([, l]) => l.length)
      .map(([t, l]) => `${TIER_NAMES[t]}: ${l.join(', ')}`).join('. ');
    const needs = storyNeeds(d.id, st)?.needs;   // 248: what they told you their story is missing
    const today = [st.talked === S.day ? 'talked today' : 'not talked to today', st.gifted === S.day ? 'gift given' : 'no gift yet'].join(', ');
    const love = d.id === G.S.spouse && G.S.roommate ? ' <span class="role">roommate</span>' : isCandidate(d.id) ? ` <span class="role">${st.married ? 'married' : G.S.wedding?.id === d.id ? 'engaged' : st.dating ? 'dating' : 'single'}</span>` : '';   // v51, v52
    return `<div class="shoprow pshop"><img class="pic" src="${faceIcon(d.id)}" alt=""><div><b>${d.name}</b>${love} <span class="hearts" aria-label="${hearts(st)} of ${st.married ? 14 : 10} hearts">${heartStr(st)}</span>
      <span>${d.role}. ${personalityOf(d.id).word}. Birthday: ${d.birthday.season} ${d.birthday.d}${isBirthday(d) ? ' (today!)' : ''}. ${today[0].toUpperCase()}${today.slice(1)}.<br>${needs ? `<b>Looking for ${needs}.</b> ` : ''}${tastes ? `${tastes}.` : 'Give gifts to learn what they like.'}</span></div></div>`;
  }).join('');
  const due = lookingForward(S), family = G.S.children.length || due.length   // v53; 461: and what is still to come; 463: by picture
    ? `<h3>Family</h3><div class="cols">${due.map((e) => shopRow({ icon: e.id === 'baby' ? childIcon('baby', G.S.children.length) : faceIcon(S.wedding.id), title: esc(e.name), detail: `${dateOf(e.day)}, ${inDays(e.day - S.day)}.` })).join('')}${G.S.children.map((c, i) => shopRow({ icon: childIcon(stageOf(c), i), title: esc(c.name),
      detail: `${CHILD_WORDS[stageOf(c)]}, ${ageOf(c)} day${ageOf(c) === 1 ? '' : 's'} old. ${c.hug === S.day ? 'Hugged today' : 'Not hugged today'}.` })).join('')}</div>` : '';
  openModal(`<h2>Neighbours</h2><p class="role">A gift a day each: loved, liked and neutral gifts raise friendship; disliked and hated ones lower it. Birthday gifts count eight times. Someone single stops at 8 hearts until you give them a bouquet (the general store).</p><div class="cols">${rows}</div>${family}`, [['Close', closeModal, true]], { size: 'frame' });
}

function letter(l) {
  if (!l) return;
  const more = G.S.mail.length, who = NPCS.find((d) => d.name === l.from);   // 125e: the sender's face, what is enclosed by picture
  const face = who ? `<img class="mailface" src="${faceIcon(who.id)}" alt="">` : '';
  const attach = goodsGrid(l.attach, 'Enclosed (in your bag)');
  openModal(`<h2>${face}A letter from ${esc(l.from)}</h2><p>${esc(l.text).replace(/\{name\}/g, esc(G.S.profile?.name || 'friend'))}</p>${attach}`,
    more ? [[`Next letter (${more})`, () => letter(readLetter()), true], ['Close', closeModal]] : [['Close', closeModal, true]]);
}

on('ui:social', social);
on('ui:mail', letter);
$('#friends').addEventListener('click', () => emit('ui:social'));
