// 268: Tuppence at her post by the jetty, who keeps the count of every nut, and the camp in the jungle (systems/isle.js).
import { G } from '../core/game.js';
import { on } from '../core/events.js';
import { NUT, NUT_SOURCES, NUTS_ONCE, nutsFound } from '../data/nuts.js';
import { CAMP, LOW_TIDE } from '../data/isle.js';
import { fmtTime } from '../core/time.js';
import { buildCamp, routeOf, trailDone, tideLow, allFound, withYou, setShoulder } from '../systems/isle.js';
import { openModal, closeModal } from './modal.js';
import { $ } from './dom.js';

const nuts = (n) => `${n} ${n === 1 ? NUT.name : NUT.plural}`;
function tuppence() {
  const S = G.S, left = NUT_SOURCES.filter((s) => s.got(S) < s.of), done = NUT_SOURCES.length - left.length, all = allFound();
  const today = trailDone() ? '"The red one has been and gone. Tomorrow!"' : `"The red one is waiting ${routeOf().word}. Follow! It drops things."`;
  const tide = tideLow() ? `"Stones are up till ${fmtTime(LOW_TIDE.to)}. Go, go."` : `"Stones to the islet come up at ${fmtTime(LOW_TIDE.from)}."`;
  const rows = left.map((s) => `<div class="shoprow"><div><b>${s.name}: ${s.got(S)} of ${s.of}</b><span>${s.hint}</span></div></div>`).join('');
  openModal(`<h2>Tuppence</h2><p class="role">A green parrot, very sure of herself, who counts. ${today} ${tide}</p>
    <p>Hidden nuts found: <b>${nutsFound(S)} of ${NUTS_ONCE}</b>. You are carrying <b>${nuts(S.nuts.have)}</b>.</p>${rows}
    ${all ? '<p class="gift">"Every one. Every single one! I shall have to come and count something else."</p>' : done ? `<p class="role">Finished with: ${done} of ${NUT_SOURCES.length} hiding places.</p>` : ''}`,
    [...(all ? [[withYou() ? 'Stay here' : 'Come along', () => { setShoulder(!withYou()); closeModal(); }]] : []), ['Leave', closeModal, true]]);
}
function camp() {
  openModal(`<h2>The old camp</h2><p class="role">Four pegs, a rope, a rolled canvas and a crate marked ROOK AND SON. A dozen parrots watch you look at it. ${nuts(CAMP.nuts)}, their faces say, and it is a house.</p>
    <p>A hut with a hammock: sleep here and wake here, with the whole day on the island. You are carrying <b>${nuts(G.S.nuts.have)}</b>.</p>`,
    [['Give the nuts', () => { if (buildCamp()) closeModal(); }], ['Not now', closeModal, true]]);
  if (G.S.nuts.have < CAMP.nuts) $('#mact button').disabled = true;
}
on('ui:tuppence', tuppence);
on('ui:camp', camp);
