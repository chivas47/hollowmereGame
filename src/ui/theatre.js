// v70: the picture house (systems/theatre.js).
import { G, me } from '../core/game.js';
import { on, notify } from '../core/events.js';
import { THEATRE, FILMS, SNACKS } from '../data/theatre.js';
import { FILM_SHEET } from '../data/sprites.js';
import { drawFilm } from '../render/showArt.js';
import { NPCS } from '../data/npcs.js';
import { filmNow, watchedToday, guests, seenThisWeek, showCost, watch } from '../systems/theatre.js';
import { openModal, closeModal } from './modal.js';
import { $, own } from './dom.js';
import { fmtGold } from '../core/format.js';
import { shopRow, snackIcon, glyph, faceIcon } from './picture.js';

const g = (n) => `${fmtGold(n)}`;
const row = (title, detail, button, icon = '', price = null, tag = '') => shopRow({ icon, title, detail, price, tag, btns: button });   // 125b
const name = (id) => NPCS.find((d) => d.id === id).name;
// 316: a shot of today's film, as the screen shows it.
const still = (shot) => {
  const cv = Object.assign(document.createElement('canvas'), { width: FILM_SHEET.w, height: FILM_SHEET.h });
  drawFilm(cv.getContext('2d'), 0, 0, FILMS.indexOf(filmNow()), shot * FILM_SHEET.frames);
  return `<img class="filmstill" src="${cv.toDataURL()}" alt="" draggable="false">`;
};
const D = own(() => ({ pick: { guest: null, snack: null } }));   // 444

function theatre() {
  const S = me(), f = filmNow();
  let html = `<h2>${THEATRE.name}</h2>${still(0)}<p class="role">Velvet seats and a ticket window. Now showing: <b>${f.name}</b>. ${f.text} You have <b>${g(S.gold)}</b>.</p>`;
  if (watchedToday()) return openModal(`${html}<p>You have seen today's showing. Come back tomorrow.</p>`, [['Leave', closeModal, true]]);
  const list = guests();
  html += `<h3>Bring a neighbour <span class="role">a ticket each; each neighbour once a week</span></h3>`;
  html += row('Go alone', 'One ticket.', `<button data-tguest="" ${D.pick.guest ? '' : 'disabled'}>${D.pick.guest ? 'Choose' : 'Chosen'}</button>`, glyph('people'), THEATRE.ticket);
  html += list.map((d) => row(d.name, seenThisWeek(d.id) ? 'Has been this week.' : 'Two tickets.',
    seenThisWeek(d.id) ? '' : `<button data-tguest="${d.id}" ${D.pick.guest === d.id ? 'disabled' : ''}>${D.pick.guest === d.id ? 'Chosen' : 'Choose'}</button>`, faceIcon(d.id), seenThisWeek(d.id) ? null : THEATRE.ticket * 2)).join('') || '<p class="role">Get to know your neighbours and you can bring one along.</p>';
  if (D.pick.guest) {
    html += `<h3>A snack for ${name(D.pick.guest)} <span class="role">optional</span></h3>${row('No snack', '', `<button data-tsnack="" ${D.pick.snack ? '' : 'disabled'}>${D.pick.snack ? 'Choose' : 'Chosen'}</button>`)}`;
    html += Object.entries(SNACKS).map(([k, s]) => row(s.name, '', `<button data-tsnack="${k}" ${D.pick.snack === k ? 'disabled' : ''}>${D.pick.snack === k ? 'Chosen' : 'Choose'}</button>`, snackIcon(k), s.cost)).join('');
  }
  const cost = showCost(D.pick.guest, D.pick.snack);
  html += `<p>Total: <b>${g(cost)}</b>.${S.gold < cost ? ' You need more gold.' : ''}</p>`;
  openModal(html, S.gold >= cost ? [['Watch the film', show, true], ['Leave', closeModal]] : [['Leave', closeModal, true]]);
}

function show() {
  const out = watch(D.pick.guest, D.pick.snack);
  if (!out) { notify('The showing cannot start right now.'); return; }
  D.pick = { guest: null, snack: null };
  const who = out.guest && name(out.guest);
  const felt = { loved: 'loved every minute', liked: 'enjoyed it', disliked: 'fidgeted the whole way through' };
  const ate = { loved: 'and the snack was just right', liked: 'and liked the snack', disliked: 'and left most of the snack' };
  const text = !who ? `You watch ${out.film.name} alone in the dark, the projector clicking behind you.`
    : `You watch ${out.film.name} with ${who}. ${who} ${felt[out.ft]}${out.st ? `, ${ate[out.st]}` : ''}.${out.pts ? ` (+${out.pts} friendship)` : ''}`;
  openModal(`<h2>${out.film.name}</h2>${[0, 1, 2].map(still).join('')}<p>${text}</p>`, [['Leave', closeModal, true]]);
}

on('ui:theatre', () => { D.pick = { guest: null, snack: null }; theatre(); });
$('#mbody').addEventListener('click', (e) => {
  const gb = e.target.closest('[data-tguest]');
  if (gb && !gb.disabled) { D.pick = { guest: gb.dataset.tguest || null, snack: null }; return theatre(); }
  const sb = e.target.closest('[data-tsnack]');
  if (sb && !sb.disabled) { D.pick.snack = sb.dataset.tsnack || null; theatre(); }
});
