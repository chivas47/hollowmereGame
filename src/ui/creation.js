// The new game screen: who you are, how you look, your pet and your farm. It opens whenever a game loads without a
// farmer profile (a new farm); older saves get DEFAULT_PROFILE in merge().
// 180a (Nuno, December 2026): the creator's interface. Tabs (Look, Clothes, You, Pet, Farm) beside a large preview
// you turn (front, sides, back) and zoom, standing or walking; Randomise; wider palettes (data/profile.js LOOKS).
// Every tab stays in the page (only hidden), so what you typed survives a tab change.
import { G, me, lookOwner } from '../core/game.js';
import { on, emit, changed, notify } from '../core/events.js';
import { save } from '../core/state.js';
import { LOOKS, PETS, NAME_MAX, DEFAULT_PROFILE, playerPal, randomLook, finishName } from '../data/profile.js';
import { PARTNER } from '../data/partner.js';   // 180m
import { letterPadHtml, wireLetterPad } from './letterpad.js';
import { LAYOUTS, NEW_FARM_LAYOUT } from '../data/layouts.js';
import { PET_LOOKS, PET_NAMES } from '../data/pets.js';
import { DIFFICULTIES, DEFAULT_DIFFICULTY } from '../data/difficulty.js';
import { HAIR_STYLES, BEARDS, HAIR_TONES, BODY_TYPES, OUTFITS, STARTER_JACKETS, STARTER_LEGS, PATTERNS, GLASSES, EARRINGS, NECKLACES, EYES, BROWS, NOSES, MOUTHS, FACES, MARKS, EYE_INK, JEWEL, lookOf } from '../data/people.js';
import { drawPerson } from '../render/sprites.js';
import { drawPet } from '../render/beasts.js';
import { onSheet } from '../render/sheets.js';
import { PERSON } from '../data/person.js';   // 182a: the preview fits the sheet's frame
import { startLayout } from '../systems/layouts.js';
import { PRONOUNS, TRAITS, TRAIT_MAX, BACKGROUNDS, LIKES, LIKE_LABELS } from '../data/persona.js';   // 180g
import { toggleTrait, giveBackground, giftWords } from '../systems/persona.js';
import { CROPS } from '../data/crops.js';
import { SALON } from '../data/salon.js';   // 180i
import { fmtGold } from '../core/format.js';
import { hairOpen, startingHair, finishSalon } from '../systems/salon.js';
import { openModal, closeModal, onDialogClose, whoseDialog } from './modal.js';
import { $, $$, esc } from './dom.js';

export const CREATOR_TABS = { look: 'Look', face: 'Face', clothes: 'Clothes', you: 'You', pet: 'Pet', farm: 'Farm' };   // 180b: Face
const FACE_PARTS = { eyes: ['Eyes', EYES], brows: ['Brows', BROWS], nose: ['Nose', NOSES], mouth: ['Mouth', MOUTHS], face: ['Face shape', FACES] };
const NONE = { eyes: null, brows: 'None', nose: 'None', mouth: 'None', face: 'Oval' };   // eyes always have a style
const LEGS = STARTER_LEGS;   // 180e1: dress, overalls, skirt, shorts
const FACE_KEYS = { eyes: Object.keys(EYES), brows: Object.keys(BROWS), nose: Object.keys(NOSES), mouth: Object.keys(MOUTHS), face: Object.keys(FACES), marks: Object.keys(MARKS), tones: Object.keys(HAIR_TONES), bodies: Object.keys(BODY_TYPES), jackets: STARTER_JACKETS, legs: LEGS, patterns: Object.keys(PATTERNS), glasses: Object.keys(GLASSES), earrings: Object.keys(EARRINGS), necklaces: Object.keys(NECKLACES) };   // 180c: tones; 180d: bodies; 180e1: clothes
const TURN = ['down', 'right', 'up', 'left'], VIEW = { down: 'Front', right: 'Right side', up: 'Back', left: 'Left side' };
const ZOOM = [4, 6, 8, 10];
let draft = null, farmKind = NEW_FARM_LAYOUT, level = DEFAULT_DIFFICULTY;   // level: the difficulty picked
let tab = 'look', facing = 0, zoom = 1, walking = false, loop = 0, salon = false;   // 180i: salon, at Esme's mirror
let p2 = false, typed = '', cv = null, whose = 'you';   // 180m: farmer two's look (in their half; cv: the preview canvas, theirs or yours; whose: the farmer whose dialog this is)

// The preview: the farmer on a canvas of the sheet's frame with a margin (20 x 24 for the 16 x 20 sheet), scaled up by
// CSS, pixels kept. 182a: sized from PERSON, so a 16 x 32 or 32 x 40 sheet fits whole; at a zoom step the figure keeps
// about the height it had on the small sheet, in whole pixels.
const PW = PERSON.w + 4, PH = Math.max(24, PERSON.h + 4);
const scaleAt = (z) => Math.max(1, Math.ceil((ZOOM[z] * 24) / PH));
function drawFarmer(t = 0) {
  const c = cv?.isConnected ? cv : $('#cPreview'); if (!c) return;
  const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height);
  drawPerson(g, PW / 2, PH - 2, TURN[facing], walking, t, playerPal(draft));
}
function preview() {
  drawFarmer();
  const c = $('#cPreview'); if (c) { c.style.width = `${PW * scaleAt(zoom)}px`; c.style.height = `${PH * scaleAt(zoom)}px`; }
  const v = $('#cView'); if (v) v.textContent = VIEW[TURN[facing]];
  const w = $('[data-cwalk]'); if (w) { w.textContent = walking ? 'Stand still' : 'Walk'; w.setAttribute('aria-pressed', String(walking)); }
  const pc = $('#cPetPreview'); if (!pc) return;
  const pg = pc.getContext('2d'); pg.clearRect(0, 0, pc.width, pc.height);
  drawPet(pg, draft.pet, PET_LOOKS[draft.pet][draft.petLook], pc.width / 2 - 1, pc.height - 1, false);   // its nose reaches further than its tail
  const pn = $('#cPetName'); if (pn) pn.placeholder = PET_NAMES[draft.pet];
}
// While walking, the preview steps along (the sheet's own walk cycle); stops when the screen closes.
function animate(now) {
  if (!draft || !(cv?.isConnected || $('#cPreview'))) { loop = 0; return; }
  if (walking) drawFarmer(now / 1000);
  loop = requestAnimationFrame(animate);
}

onSheet(() => { if (draft) preview(); });   // v77: redraw once the person (v79: or pet) sheet arrives

function pressed() {
  $$('[data-ctab]').forEach((b) => { const on = b.dataset.ctab === tab; b.setAttribute('aria-pressed', String(on)); b.classList.toggle('primary', on); });
  $$('[data-cpanel]').forEach((p) => { p.hidden = p.dataset.cpanel !== tab; });
  $$('[data-look]').forEach((b) => b.setAttribute('aria-pressed', String((draft.look[b.dataset.look] || SHOWN[b.dataset.look] || '') === b.dataset.v)));   // 185d: an unset colour marks the one drawn
  const L = lookOf(draft.look);
  $$('[data-face-part]').forEach((b) => b.setAttribute('aria-pressed', String((L[b.dataset.facePart] || '') === b.dataset.v)));   // 180b
  $$('[data-mark]').forEach((b) => b.setAttribute('aria-pressed', String(L.marks.includes(b.dataset.mark))));
  $$('[data-hair-style]').forEach((b) => b.setAttribute('aria-pressed', String(L.hair === b.dataset.hairStyle)));
  $$('[data-beard]').forEach((b) => b.setAttribute('aria-pressed', String((L.beard || '') === b.dataset.beard)));
  $$('[data-glasses]').forEach((b) => b.setAttribute('aria-pressed', String(glassesOf(draft.look) === b.dataset.glasses)));   // 180e3: a style
  $$('[data-pet]').forEach((b) => b.setAttribute('aria-pressed', String(draft.pet === b.dataset.pet)));
  $$('[data-pronoun]').forEach((b) => b.setAttribute('aria-pressed', String(draft.pronouns === b.dataset.pronoun)));   // 180g
  $$('[data-trait]').forEach((b) => b.setAttribute('aria-pressed', String(draft.traits.includes(b.dataset.trait))));
  $$('[data-background]').forEach((b) => b.setAttribute('aria-pressed', String(draft.background === b.dataset.background)));
  const bd = $('#cBgDesc'), bg = BACKGROUNDS[draft.background];
  if (bd) bd.textContent = bg ? `You bring ${giftWords(draft.background)} from home.` : 'Pick a background and you bring a little something from home.';
  $$('[data-pet-look]').forEach((b, i) => { const [body] = PET_LOOKS[draft.pet][i]; b.style.background = body; b.setAttribute('aria-pressed', String(draft.petLook === i)); });
  $$('[data-layout]').forEach((b) => b.setAttribute('aria-pressed', String(farmKind === b.dataset.layout)));
  const d = $('#cLayoutDesc'); if (d) d.textContent = LAYOUTS[farmKind].desc;
  $$('[data-difficulty]').forEach((b) => b.setAttribute('aria-pressed', String(level === b.dataset.difficulty)));
  const dd = $('#cDifficultyDesc'); if (dd) dd.textContent = `${DIFFICULTIES[level].desc} You can change it later in the menu, under Farms; a change counts from the next mine floor or area.`;
  preview();
}

// 185d: what a look with no colour picked is drawn in (data/people.js personParts), so its swatch shows as picked.
const SHOWN = { eyeColour: EYE_INK, jewelColour: JEWEL };
const swatches = (part, label) => `<div class="pick"><span>${label}</span>${LOOKS[part].map((v, i) =>
  `<button class="swatch" data-look="${part}" data-v="${v}" style="background:${v}" aria-label="${label} ${i + 1}"></button>`).join('')}</div>`;
// 180e3: glasses (true is the round ones everyone had), earrings, a necklace and their colour
export const glassesOf = (look) => (look.glasses === true ? 'round' : look.glasses || '');
const jewellery = () => `<div class="pick"><span>Earrings</span><button data-look="earrings" data-v="">None</button>${Object.entries(EARRINGS).map(([k, n]) => `<button data-look="earrings" data-v="${k}">${n}</button>`).join('')}</div>
  <div class="pick"><span>Necklace</span><button data-look="necklace" data-v="">None</button>${Object.entries(NECKLACES).map(([k, n]) => `<button data-look="necklace" data-v="${k}">${n}</button>`).join('')}</div>
  ${swatches('jewelColour', 'Jewellery colour')}`;
// 180e2: a pattern over the colour above it
const patterns = (part) => `<div class="pick"><span>Pattern</span><button data-look="${part}" data-v="">Plain</button>${Object.entries(PATTERNS).map(([k, p]) => `<button data-look="${part}" data-v="${k}">${p.name}</button>`).join('')}</div>`;

// 180g: a favourite as the list shows it (a flower by its crop's name).
const likeName = (k, v) => (k === 'flower' ? CROPS[v].name : v.charAt(0).toUpperCase() + v.slice(1));

function finish() {
  const val = (id, d) => ($(id)?.value || '').trim().slice(0, id === '#cFav' ? 24 : NAME_MAX) || d;
  G.S.profile = {
    ...draft,
    name: val('#cName', DEFAULT_PROFILE.name),
    farm: val('#cFarm', DEFAULT_PROFILE.farm).replace(/\s+farm$/i, ''),
    favourite: val('#cFav', DEFAULT_PROFILE.favourite),
    petName: val('#cPetName', PET_NAMES[draft.pet]),
    likes: Object.fromEntries(Object.keys(LIKES).map((k) => [k, $(`#cLike-${k}`)?.value || ''])),   // 180g
  };
  draft = null; cv = null;   // 180m: done, so farmer two's look can open
  closeModal();
  // The farm was built as an open field when it loaded; lay out the chosen kind and start over on it.
  G.S.layout = farmKind;
  G.S.difficulty = level;
  startLayout(me());
  G.S.debris = null;
  emit('game:reset'); emit('game:loaded');
  const gift = giveBackground(G.S, G.S.profile.background);   // 180g: what you bring with you
  if (gift) notify(`You brought ${gift} from home.`);
  save({ night: true });   // v118: a new farm's first morning
  changed();
}

// 180i: the styles on offer: a new farm leaves out the festival ones; at the mirror they show, open with their card.
const hairButtons = () => Object.entries(HAIR_STYLES).filter(([k]) => salon || p2 || startingHair().includes(k)).map(([k, n]) => (hairOpen(k, G.S)
  ? `<button data-hair-style="${k}">${n}</button>` : `<button data-hair-style="${k}" disabled title="A style card from a festival stall">${n} (card)</button>`)).join('');
const randomHair = () => (salon || p2 ? Object.keys(HAIR_STYLES).filter((k) => hairOpen(k, G.S)) : startingHair());

// 180i: Esme's mirror: the look and face tabs on your own look; keep it for SALON.cost or leave as you came.
export function openSalon() {
  if (draft) { notify('One look at a time: finish the other first.'); return; }   // 180m: farmer two's is open
  openCreation(true);
}

// 180m: farmer two's name and look (v142: the first time they join on a farm; v334: again from their Bag's Wardrobe
// tab): the creator's Look, Face and Clothes tabs on their own look, opened as them, in their half. Free, as before;
// the festival styles show, open with the farm's card (looks are the farm's, bought once). Their name is typed on a
// letter pad their controller drives (ui/letterpad.js), the default a placeholder, so the pad starts empty.
export function openPartnerLook() {
  if (draft) { notify('One look at a time: finish the other first.'); return; }
  openCreation(false, true);
}

export function openCreation(atMirror = false, partner = false) {
  salon = atMirror; p2 = partner; whose = whoseDialog();
  const P = G.S.partner;
  draft = p2 ? { ...structuredClone(DEFAULT_PROFILE), look: { ...structuredClone(P.look) }, petLook: 0 }
    : salon ? { ...structuredClone(G.S.profile), look: structuredClone(lookOwner().look), petLook: 0 } : { ...structuredClone(DEFAULT_PROFILE), petLook: 0 };
  if (!salon && !p2) { farmKind = NEW_FARM_LAYOUT; level = DEFAULT_DIFFICULTY; }
  tab = 'look'; facing = 0; zoom = 1; walking = false;
  if (p2) typed = P.name === PARTNER.name ? '' : P.name;
  const tabs = Object.entries(CREATOR_TABS).filter(([k]) => (p2 ? ['look', 'face', 'clothes'] : salon ? ['look', 'face'] : [k]).includes(k));
  // 435: the title and the tabs stand still in the dialog's frame (ui/modal.js), the preview beside or above the options,
  // and only the options (.cside) scroll.
  const intro = p2 ? 'A name and a look for the second farmer. They are kept with this farm.'
    : salon ? `"Sit. Tell me what you want." Hair, colours, face and build, all in one visit for ${fmtGold(SALON.cost)}; leave as you came and it costs nothing.`
      : 'The old plot below Hollowmere is yours now. Tell the village who is moving in.';
  openModal(`<h2${p2 ? ' data-p2title' : ''}>${p2 ? esc(P.name) : salon ? "Esme's mirror" : 'A new farm'}</h2>
    <div class="btns bagtabs" role="tablist" aria-label="Creator tabs">${tabs.map(([k, n]) => `<button data-ctab="${k}">${n}</button>`).join('')}</div>
    <div class="creator">
      <div class="cstage">
        <div class="cview"><canvas id="cPreview" width="${PW}" height="${PH}" aria-label="How you look"></canvas></div>
        <p class="role" id="cView" aria-live="polite"></p>
        <div class="btns">
          <button data-cturn="-1" aria-label="Turn left">&#8630;</button><button data-cturn="1" aria-label="Turn right">&#8631;</button>
          <button data-czoom="-1" aria-label="Zoom out">&minus;</button><button data-czoom="1" aria-label="Zoom in">+</button>
        </div>
        <div class="btns"><button data-cwalk aria-pressed="false">Walk</button><button data-crandom>Randomise</button></div>
      </div>
      <div class="cside">
        <p class="role">${intro}</p>${p2 ? letterPadHtml('p2name', typed) : ''}
        <div data-cpanel="look">
          <div class="pick"><span>Body</span><button data-look="bodyType" data-v="">Average</button>${Object.entries(BODY_TYPES).map(([k, n]) => `<button data-look="bodyType" data-v="${k}">${n}</button>`).join('')}</div>
          ${swatches('skin', 'Skin')}${swatches('hair', 'Hair colour')}
          <div class="pick"><span>Hair style</span>${hairButtons()}</div>
          <div class="pick"><span>Second colour</span><button data-face-part="tone" data-v="">None</button>${Object.entries(HAIR_TONES).map(([k, n]) => `<button data-face-part="tone" data-v="${k}">${n}</button>`).join('')}</div>
          ${swatches('hairColour2', 'Second hair colour')}
          <div class="pick"><span>Facial hair</span><button data-beard="">None</button>${Object.entries(BEARDS).map(([k, n]) => `<button data-beard="${k}">${n}</button>`).join('')}</div>
          <div class="pick"><span>Glasses</span><button data-glasses="">None</button>${Object.entries(GLASSES).map(([k, [n]]) => `<button data-glasses="${k}">${n}</button>`).join('')}</div>
          ${jewellery()}
        </div>
        <div data-cpanel="face">
          ${Object.entries(FACE_PARTS).map(([k, [label, opts]]) => `<div class="pick"><span>${label}</span>${NONE[k] ? `<button data-face-part="${k}" data-v="">${NONE[k]}</button>` : ''}${Object.entries(opts).map(([v, n]) => `<button data-face-part="${k}" data-v="${v}">${n}</button>`).join('')}</div>${k === 'eyes' ? swatches('eyeColour', 'Eye colour') : k === 'brows' ? swatches('browColour', 'Brow colour').replace('<span>Brow colour</span>', '<span>Brow colour</span><button data-look="browColour" data-v="">As hair</button>') : ''}`).join('')}
          <div class="pick"><span>Marks (any you like)</span>${Object.entries(MARKS).map(([k, n]) => `<button data-mark="${k}">${n}</button>`).join('')}</div>
          <p class="role">Turn the preview to see each side; zoom in for the small things.</p>
        </div>
        <div data-cpanel="clothes">
          ${swatches('shirt', 'Shirt')}${patterns('shirtPattern')}${swatches('pants', 'Trousers')}${patterns('pantsPattern')}${swatches('shoes', 'Shoes')}
          <div class="pick"><span>On your legs</span><button data-look="outfit" data-v="">Trousers</button>${LEGS.map((k) => `<button data-look="outfit" data-v="${k}">${OUTFITS[k]}</button>`).join('')}</div>
          <div class="pick"><span>Over your shirt</span><button data-look="jacket" data-v="">Nothing</button>${STARTER_JACKETS.map((k) => `<button data-look="jacket" data-v="${k}">${OUTFITS[k]}</button>`).join('')}</div>
          ${swatches('acc', 'Jacket colour')}${patterns('accPattern')}
          <p class="role">A dress takes the shirt's colour; overalls, a skirt or shorts the trousers'.${p2 ? '' : ' You own a straw hat; put it on from the Wardrobe tab of your bag. More clothes are sewn at a sewing machine.'}</p>
        </div>
        <div data-cpanel="you" class="fields">
          <label>Your name <input id="cName" maxlength="${NAME_MAX}" autocomplete="off" placeholder="${DEFAULT_PROFILE.name}"></label>
          <label>Farm name <input id="cFarm" maxlength="${NAME_MAX}" autocomplete="off" placeholder="${DEFAULT_PROFILE.farm}"></label>
          <label>Favourite thing <input id="cFav" maxlength="24" autocomplete="off" placeholder="${esc(DEFAULT_PROFILE.favourite)}"></label>
          <div class="pick"><span>Pronouns</span>${Object.entries(PRONOUNS).map(([k, p]) => `<button data-pronoun="${k}">${p.label}</button>`).join('')}</div>
          <div class="pick"><span>Traits (up to ${TRAIT_MAX})</span>${Object.entries(TRAITS).map(([k, t]) => `<button data-trait="${k}">${t.label}</button>`).join('')}</div>
          <div class="pick"><span>Background</span><button data-background="">None</button>${Object.entries(BACKGROUNDS).map(([k, b]) => `<button data-background="${k}">${b.label}</button>`).join('')}</div>
          <p class="role" id="cBgDesc"></p>
          ${Object.entries(LIKES).map(([k, opts]) => `<label>${LIKE_LABELS[k]} <select id="cLike-${k}"><option value="">Not saying</option>${opts.map((v) => `<option value="${v}">${likeName(k, v)}</option>`).join('')}</select></label>`).join('')}
          <p class="role">Neighbours notice these and talk about you; they change nothing else.</p>
        </div>
        <div data-cpanel="pet">
          <div class="pick"><span>Starting pet</span>${Object.entries(PETS).map(([k, n]) => `<button data-pet="${k}">${n}</button>`).join('')}</div>
          <div class="pick"><span>Pet look</span><canvas id="cPetPreview" width="22" height="16"></canvas>${[0, 1, 2].map((i) => `<button class="swatch" data-pet-look="${i}" aria-label="Look ${i + 1}"></button>`).join('')}
          </div>
          <label>Pet name <input id="cPetName" maxlength="${NAME_MAX}" autocomplete="off"></label>
        </div>
        <div data-cpanel="farm">
          <div class="pick"><span>Farm</span>${Object.entries(LAYOUTS).sort(   // v339 (roadmap 118a): the new farm's layout first
            ([a], [b]) => (b === NEW_FARM_LAYOUT) - (a === NEW_FARM_LAYOUT)).map(([k, l]) => `<button data-layout="${k}">${l.name}</button>`).join('')}</div>
          <p class="role" id="cLayoutDesc"></p>
          <div class="pick"><span>Difficulty</span>${Object.entries(DIFFICULTIES).map(([k, d]) => `<button data-difficulty="${k}">${d.name}</button>`).join('')}</div>
          <p class="role" id="cDifficultyDesc"></p>
        </div>
      </div>
    </div>`,
  p2 ? [['Done', keepPartner, true]]
    : salon ? [[`Keep it (${fmtGold(SALON.cost)})`, keepSalon, true], ['Leave as you came', () => { salon = false; draft = null; closeModal(); }]] : [['Start farming', finish, true]], { size: 'frame', fit: true, stays: !p2 && !salon });
  $$('#modal, #modal *').forEach((el) => { if (el.scrollTop) el.scrollTop = 0; });   // keep the title in view
  cv = $('#cPreview');
  if (p2) { const was = P.name; wireLetterPad(document, 'p2name', () => typed, (v) => { typed = v; $$('[data-p2title]').forEach((h) => { h.textContent = v || was || PARTNER.name; }); }); }
  pressed();
  if (!loop) loop = requestAnimationFrame(animate);
}

// 422: a look nobody finished is dropped when its dialog closes, whatever closed it (Esc, a controller's B, farmer two
// leaving); kept, it answered every later look with "One look at a time".
onDialogClose((who) => { if (draft && who === whose) { salon = p2 = false; draft = null; cv = null; } });
on('game:loaded', () => { if (!G.S.profile) openCreation(); });
on('ui:salon', openSalon);   // 180i
on('ui:partnerLook', openPartnerLook);   // 180m (v142, v334)
function keepPartner() {
  const P = G.S.partner;
  P.picked = true; P.look = draft.look; P.name = finishName(typed, P.name || PARTNER.name);
  p2 = false; draft = null; cv = null; closeModal(); changed();
}
function keepSalon() {
  const { petLook, ...rest } = draft;
  if (finishSalon(rest.look) === 'poor') return;
  salon = false; draft = null; closeModal();
}

$('#mbody').addEventListener('click', (e) => {
  if (!draft || !$('#cPreview')) return;
  const at = (sel) => e.target.closest(sel);
  const look = at('[data-look]'), style = at('[data-hair-style]'), pet = at('[data-pet]'), lay = at('[data-layout]');
  if (at('[data-ctab]')) { tab = at('[data-ctab]').dataset.ctab; $('.cside').scrollTop = 0; if (tab === 'you') setTimeout(() => $('#cName')?.focus({ preventScroll: true })); }
  else if (at('[data-cturn]')) facing = (facing + +at('[data-cturn]').dataset.cturn + TURN.length) % TURN.length;
  else if (at('[data-czoom]')) zoom = Math.max(0, Math.min(ZOOM.length - 1, zoom + +at('[data-czoom]').dataset.czoom));
  else if (at('[data-cwalk]')) walking = !walking;
  else if (at('[data-crandom]')) Object.assign(draft.look, randomLook(Math.random, randomHair(), Object.keys(BEARDS), FACE_KEYS));
  else if (at('[data-face-part]')) { const k = at('[data-face-part]').dataset.facePart; draft.look[k === 'tone' ? 'hairTone' : k] = at('[data-face-part]').dataset.v; }   // 180b; 180c: the hair's second colour
  else if (at('[data-mark]')) { const k = at('[data-mark]').dataset.mark, m = draft.look.marks || []; draft.look.marks = m.includes(k) ? m.filter((x) => x !== k) : [...m, k]; }
  else if (look) draft.look[look.dataset.look] = look.dataset.v;
  else if (style) { draft.look.hairStyle = style.dataset.hairStyle; draft.look.long = style.dataset.hairStyle === 'long'; }   // v222: long kept for older code
  else if (at('[data-beard]')) draft.look.beard = at('[data-beard]').dataset.beard || false;
  else if (at('[data-glasses]')) draft.look.glasses = at('[data-glasses]').dataset.glasses || false;   // 180e3: a style
  else if (pet) draft.pet = pet.dataset.pet;
  else if (at('[data-pronoun]')) draft.pronouns = at('[data-pronoun]').dataset.pronoun;   // 180g
  else if (at('[data-trait]')) draft.traits = toggleTrait(draft.traits, at('[data-trait]').dataset.trait);
  else if (at('[data-background]')) draft.background = at('[data-background]').dataset.background;
  else if (at('[data-pet-look]')) draft.petLook = +at('[data-pet-look]').dataset.petLook;
  else if (lay) farmKind = lay.dataset.layout;
  else if (at('[data-difficulty]')) level = at('[data-difficulty]').dataset.difficulty;
  else return;
  pressed();
});
