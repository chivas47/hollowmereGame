// The new game screen: name, farm name, favourite thing, look and starting pet. It opens whenever
// a game loads without a farmer profile (a new farm); older saves get DEFAULT_PROFILE in merge().
import { G, me } from '../core/game.js';
import { on, emit, changed } from '../core/events.js';
import { save } from '../core/state.js';
import { LOOKS, PETS, NAME_MAX, DEFAULT_PROFILE, playerPal } from '../data/profile.js';
import { LAYOUTS, NEW_FARM_LAYOUT } from '../data/layouts.js';
import { PET_LOOKS, PET_NAMES } from '../data/pets.js';
import { DIFFICULTIES, DEFAULT_DIFFICULTY } from '../data/difficulty.js';
import { HAIR_STYLES, BEARDS, lookOf } from '../data/people.js';
import { drawPerson, drawPet } from '../render/sprites.js';
import { onSheet } from '../render/sheets.js';
import { startLayout } from '../systems/layouts.js';
import { openModal, closeModal } from './modal.js';
import { $, $$, esc } from './dom.js';

let draft = null, farmKind = NEW_FARM_LAYOUT, level = DEFAULT_DIFFICULTY;   // level: the difficulty picked

function preview() {
  const c = $('#cPreview'); if (!c) return;
  const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height);
  drawPerson(g, 6, 18, 'down', false, 0, playerPal(draft));
  const pc = $('#cPetPreview'); if (!pc) return;
  const pg = pc.getContext('2d'); pg.clearRect(0, 0, pc.width, pc.height);
  drawPet(pg, 8, 14, draft.pet, PET_LOOKS[draft.pet][draft.petLook], 'right', false, null);
  const pn = $('#cPetName'); if (pn) pn.placeholder = PET_NAMES[draft.pet];
}

onSheet(() => { if (draft) preview(); });   // v77: redraw once the person (v79: or pet) sheet arrives

function pressed() {
  $$('[data-look]').forEach((b) => b.setAttribute('aria-pressed', String(draft.look[b.dataset.look] === b.dataset.v)));
  const L = lookOf(draft.look);
  $$('[data-hair-style]').forEach((b) => b.setAttribute('aria-pressed', String(L.hair === b.dataset.hairStyle)));
  $$('[data-beard]').forEach((b) => b.setAttribute('aria-pressed', String((L.beard || '') === b.dataset.beard)));
  $$('[data-glasses]').forEach((b) => b.setAttribute('aria-pressed', String(!!draft.look.glasses === (b.dataset.glasses === 'yes'))));
  $$('[data-pet]').forEach((b) => b.setAttribute('aria-pressed', String(draft.pet === b.dataset.pet)));
  $$('[data-pet-look]').forEach((b, i) => { const [body] = PET_LOOKS[draft.pet][i]; b.style.background = body; b.setAttribute('aria-pressed', String(draft.petLook === i)); });
  $$('[data-layout]').forEach((b) => b.setAttribute('aria-pressed', String(farmKind === b.dataset.layout)));
  const d = $('#cLayoutDesc'); if (d) d.textContent = LAYOUTS[farmKind].desc;
  $$('[data-difficulty]').forEach((b) => b.setAttribute('aria-pressed', String(level === b.dataset.difficulty)));
  const dd = $('#cDifficultyDesc'); if (dd) dd.textContent = `${DIFFICULTIES[level].desc} You can change it later in the menu, under Farms; a change counts from the next mine floor or area.`;
  preview();
}

const swatches = (part, label) => `<div class="pick"><span>${label}</span>${LOOKS[part].map((v) =>
  `<button class="swatch" data-look="${part}" data-v="${v}" style="background:${v}" aria-label="${label} ${v}"></button>`).join('')}</div>`;

function finish() {
  const val = (id, d) => ($(id)?.value || '').trim().slice(0, id === '#cFav' ? 24 : NAME_MAX) || d;
  G.S.profile = {
    ...draft,
    name: val('#cName', DEFAULT_PROFILE.name),
    farm: val('#cFarm', DEFAULT_PROFILE.farm).replace(/\s+farm$/i, ''),
    favourite: val('#cFav', DEFAULT_PROFILE.favourite),
    petName: val('#cPetName', PET_NAMES[draft.pet]),
  };
  closeModal();
  // The farm was built as an open field when it loaded; lay out the chosen kind and start over on it.
  G.S.layout = farmKind;
  G.S.difficulty = level;
  startLayout(me());
  G.S.debris = null;
  emit('game:reset'); emit('game:loaded');
  save({ night: true });   // v118: a new farm's first morning
  changed();
}

export function openCreation() {
  draft = { ...structuredClone(DEFAULT_PROFILE), petLook: 0 }; farmKind = NEW_FARM_LAYOUT; level = DEFAULT_DIFFICULTY;
  openModal(`<h2>A new farm</h2>
    <p class="role">The old plot below Hollowmere is yours now. Tell the village who is moving in.</p>
    <div class="create">
      <canvas id="cPreview" width="12" height="20" aria-label="How you look"></canvas>
      <div class="fields">
        <label>Your name <input id="cName" maxlength="${NAME_MAX}" autocomplete="off" placeholder="${DEFAULT_PROFILE.name}"></label>
        <label>Farm name <input id="cFarm" maxlength="${NAME_MAX}" autocomplete="off" placeholder="${DEFAULT_PROFILE.farm}"></label>
        <label>Favourite thing <input id="cFav" maxlength="24" autocomplete="off" placeholder="${esc(DEFAULT_PROFILE.favourite)}"></label>
      </div>
    </div>
    ${swatches('skin', 'Skin')}${swatches('hair', 'Hair')}
    <div class="pick"><span>Hair style</span>${Object.entries(HAIR_STYLES).map(([k, n]) => `<button data-hair-style="${k}">${n}</button>`).join('')}</div>
    <div class="pick"><span>Beard</span><button data-beard="">None</button>${Object.entries(BEARDS).map(([k, n]) => `<button data-beard="${k}">${n}</button>`).join('')}</div>
    <div class="pick"><span>Glasses</span><button data-glasses="no">No</button><button data-glasses="yes">Yes</button></div>
    ${swatches('shirt', 'Shirt')}${swatches('pants', 'Trousers')}
    <div class="pick"><span>Starting pet</span>${Object.entries(PETS).map(([k, n]) => `<button data-pet="${k}">${n}</button>`).join('')}</div>
    <div class="pick"><span>Pet look</span><canvas id="cPetPreview" width="16" height="16"></canvas>${[0, 1, 2].map((i) => `<button class="swatch" data-pet-look="${i}" aria-label="Look ${i + 1}"></button>`).join('')}
      <label class="petname">Pet name <input id="cPetName" maxlength="${NAME_MAX}" autocomplete="off"></label></div>
    <div class="pick"><span>Farm</span>${Object.entries(LAYOUTS).sort(   // v339 (roadmap 118a): the new farm's layout first
      ([a], [b]) => (b === NEW_FARM_LAYOUT) - (a === NEW_FARM_LAYOUT)).map(([k, l]) => `<button data-layout="${k}">${l.name}</button>`).join('')}</div>
    <p class="role" id="cLayoutDesc"></p>
    <div class="pick"><span>Difficulty</span>${Object.entries(DIFFICULTIES).map(([k, d]) => `<button data-difficulty="${k}">${d.name}</button>`).join('')}</div>
    <p class="role" id="cDifficultyDesc"></p>`,
  [['Start farming', finish, true]]);
  $('#cName')?.focus({ preventScroll: true });
  $$('#modal, #modal *').forEach((el) => { if (el.scrollTop) el.scrollTop = 0; });   // keep the title in view
  pressed();
}

on('game:loaded', () => { if (!G.S.profile) openCreation(); });

$('#mbody').addEventListener('click', (e) => {
  if (!draft || !$('#cPreview')) return;
  const look = e.target.closest('[data-look]'), style = e.target.closest('[data-hair-style]'), pet = e.target.closest('[data-pet]'), lay = e.target.closest('[data-layout]');
  if (look) draft.look[look.dataset.look] = look.dataset.v;
  else if (style) { draft.look.hairStyle = style.dataset.hairStyle; draft.look.long = style.dataset.hairStyle === 'long'; }   // v222: long kept for older code
  else if (e.target.closest('[data-beard]')) draft.look.beard = e.target.closest('[data-beard]').dataset.beard || false;
  else if (e.target.closest('[data-glasses]')) draft.look.glasses = e.target.closest('[data-glasses]').dataset.glasses === 'yes';
  else if (pet) draft.pet = pet.dataset.pet;
  else if (e.target.closest('[data-pet-look]')) draft.petLook = +e.target.closest('[data-pet-look]').dataset.petLook;
  else if (lay) farmKind = lay.dataset.layout;
  else if (e.target.closest('[data-difficulty]')) level = e.target.closest('[data-difficulty]').dataset.difficulty;
  else return;
  pressed();
});
