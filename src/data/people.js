// v222: how a person looks, part by part (tools/sprites/person_full.py draws the parts; src/data/personSheet3.js is its
// layout). A look is a palette (skin, hair, shirt, pants, shoes, hat, band, acc colours) plus one style per part:
//   hairStyle  a HAIR_STYLES key (old looks: long: true is 'long', otherwise 'short')
//   beard      a BEARDS key (old looks: beard: true is 'full')
//   top        249: a TOPS key, the shirt's own cut in the shirt colour, or none (the plain shirt every body has)
//   outfit     an OUTFITS key over the shirt and trousers, or none (aprons and cardigans in the acc colour)
//   jacket     180e1: a JACKETS key worn over the outfit, in the acc colour (a coat's in the shirt colour unless acc names
//              one). An outfit that is a jacket (old looks: outfit: 'apron') is worn as the jacket.
//   footwear   265: a FOOTWEAR key, the pair's own cut in the shoes colour, or none (the plain shoes every body has)
//   scarf      v224: a scarf's colour, or none
//   bag        v224: a satchel's colour, or none (not on a child)
//   hat, hatStyle  the hat's colour and its shape (data/clothing.js style); no hat colour, no hat
//   glasses    true (or 'round') for spectacles; 180e3: or a GLASSES key
//   earrings, necklace, jewelColour  180e3: an EARRINGS and a NECKLACES key or none, in jewelColour (gold if none)
//   sleeves    134c: 'short' for bare forearms (summer)
//   mittens    134c: true for mittens, in the scarf's colour (a knitted set); short sleeves win if both
//   eyes, eyeColour   180b: an EYES key (round by default: the eyes everyone always had) and its colour (#2b211a)
//   brows, browColour 180b: a BROWS key (soft by default), or '' for none, in the hair colour unless browColour names one
//   nose, mouth, face 180b: a NOSES, MOUTHS or FACES key, or none (the face every body had)
//   marks      180b: a list of MARKS keys (freckles, a mole...), drawn in that order
//   hairTone, hairColour2  180c: a HAIR_TONES key or none, and the second colour (the hair's own if none)
//   bodyType   180d: a BODY_TYPES key or none (the build every body had); worn parts (body, outfit, bag, sleeves) follow it
//   shirtPattern, pantsPattern, accPattern  180e2: a PATTERNS key or none, over the shirt, trouser or jacket colour
//   small      a child (v223): a child's body; hair, glasses and hat as anyone's, no beard or outfit
// To add a style: draw it in art/person3/ (art/README.md), run tools/sprites/person_full.py, and label it here.
import { PERSON } from './person.js';   // 181b: the sheet drawn

export const HAIR_STYLES = { short: 'Short', long: 'Long', bun: 'Bun', ponytail: 'Ponytail', curly: 'Curly', crop: 'Cropped', bald: 'Balding',
  wavy: 'Wavy', coily: 'Coily', braids: 'Braids', locs: 'Locs', bob: 'Bob', buzz: 'Buzz cut',   // 180c: the last six
  pigtails: 'Pigtails', swept: 'Swept' };   // 180i: festival style cards (data/salon.js LOCKED_HAIR)
export const BEARDS = { full: 'Full beard', moustache: 'Moustache', goatee: 'Goatee', stubble: 'Stubble', sideburns: 'Sideburns', chinstrap: 'Chinstrap' };   // 180c: the last three
// 180c: a second hair colour (hairColour2), picked out of the style's own pixels by tools/sprites/person_full.py (tone parts).
export const HAIR_TONES = { highlights: 'Highlights', roots: 'Roots', tips: 'Tips', split: 'Two-tone' };
export const OUTFITS = { dress: 'Dress', coat: 'Long coat', overalls: 'Overalls', cardigan: 'Cardigan', apron: 'Apron',
  skirt: 'Skirt', shorts: 'Shorts', vest: 'Waistcoat', downcoat: 'Down coat', frostcoat: 'Frostlight coat',
  trousers: 'Trousers', sundress: 'Sundress', ribbondress: 'Ribbon dress' };   // 180e1, 251, 252
// 249: shirts with a cut of their own (tools/sprites/shirt_draft.py), under the outfits; a dress replaces them. Trims (the
// belt, a sailor collar) are drawn as they are whatever the dye. sleeve: the arms' colour where it is not the shirt's.
export const TOPS = { linen: {}, smock: {}, jumper: {}, greenshirt: {}, sailor: {}, frostknit: {}, blouse: {},
  vest: { sleeve: '#fae8c0' }, wispsilk: {} };
// 265: shoes with a cut of their own (tools/sprites/footwear_draft.py), over trousers and under a dress.
export const FOOTWEAR = ['sandals', 'boots', 'fieldboots', 'ironboots', 'tunnelboots', 'emberboots', 'deepboots', 'icecleats'];
// 180e1: the outfits worn over the others (a jacket over a dress, a skirt or overalls), in the acc colour. The coat is
// drawn in shirt keys (art/person3/outfits/coat.png), tinted to the acc colour when the look names one.
export const JACKETS = ['cardigan', 'coat', 'apron', 'vest', 'downcoat', 'frostcoat'];
export const STARTER_JACKETS = JACKETS.slice(0, 4);   // 251: what the farmer creator offers; the last two are sewn or won
// 251: the colour of a jacket's sleeves, or null when the arms are the shirt's (none, no sleeves, an old coat in the shirt's colour).
export const jacketSleeve = (p, jacket) => (['cardigan', 'downcoat', 'frostcoat'].includes(jacket) ? p.acc || APRON : jacket === 'coat' ? p.acc || null : null);
// 252: the outfits that are one piece with the shirt, in its colour and with bare arms; what the farmer creator offers for the
// legs (its plain trousers are the body's own; the last three are sewn or won).
export const DRESSES = ['dress', 'sundress', 'ribbondress'];
export const STARTER_LEGS = ['dress', 'overalls', 'skirt', 'shorts'];
export const TUCKED_HATS = ['veil'];   // 253: hats with all the hair inside: long or wide hair is drawn as short, so none pokes out
export const OPEN_HATS = ['garland', 'wreath'];   // 181e: hat styles drawn over the whole hair (no @hat trim)
// 180e2: patterns, worked out over a garment's own pixels when it is drawn (render/sheets.js tinted), so every garment,
// body type and future outfit takes them with no new art. at(x, y): whether the pattern marks that pixel of the sheet
// (x within the 16-wide frame, so every frame and the mirrored left agree; y on the sheet's rows). Shorts are bare legs.
export const PATTERNS = {
  stripes: { name: 'Stripes', at: (x, y) => y % 2 === 0 },
  check: { name: 'Check', at: (x, y) => ((x >> 1) + (y >> 1)) % 2 === 0 },
  dots: { name: 'Dots', at: (x, y) => y % 2 === 1 && (x + ((y >> 1) % 2) * 2) % 4 === 1 },
};
const PATTERNED = { shirt: 'shirtPattern', pants: 'pantsPattern', acc: 'accPattern' };   // the cloth layers and their look field
export const EXTRAS = { glasses: 'Glasses', scarf: 'Scarf', 'glasses-square': 'Square glasses', sunglasses: 'Sunglasses', monocle: 'Monocle' };   // 180e3: the last three
// 180e3: glasses styles (a look's glasses: the extra each draws), earrings and necklaces (jewel parts, in jewelColour).
export const GLASSES = { round: ['Round', 'glasses'], square: ['Square', 'glasses-square'], sun: ['Sunglasses', 'sunglasses'], monocle: ['Monocle', 'monocle'] };
export const EARRINGS = { studs: 'Studs', drops: 'Drops', hoops: 'Hoops' };
export const NECKLACES = { chain: 'Chain', pendant: 'Pendant', beads: 'Beads' };
export const JEWEL = '#e9c46a';   // gold, the jewellery colour of a look that names none
export const GEAR = { bag: 'Satchel' };
export const ARMS = { short: 'Short sleeves', mittens: 'Mittens' };   // 134c
export const APRON = '#f4ead2';   // an apron's colour unless the look names one (acc)
export const LOOSE_HAIR = ['long', 'ponytail', 'wavy', 'locs', 'braids', 'bob', 'curly'];   // 330: sways in the wind, from the mouth down; the rest ends higher or is pinned up
// 180b: the face's parts (tools/sprites/person_full.py face, eyes, brows, nose, mouth and mark files). A look without them
// has round eyes and nothing else: the face every person had before.
export const EYES = { round: 'Round', bright: 'Bright', narrow: 'Narrow', wide: 'Wide', lashes: 'Lashes' };
export const BROWS = { soft: 'Soft', straight: 'Straight', arched: 'Arched', thick: 'Thick' };
export const NOSES = { small: 'Small', broad: 'Broad', long: 'Long' };
export const MOUTHS = { smile: 'Smile', grin: 'Grin', small: 'Small' };
export const FACES = { square: 'Square jaw', full: 'Full cheeks' };
export const MARKS = { freckles: 'Freckles', mole: 'Mole', scar: 'Scar', birthmark: 'Birthmark', tattoo: 'Tattoo' };
export const EYE_INK = '#2b211a';   // the eye colour of a look that names none
// 180d: builds and heights, reshaped from the adult's own frames by tools/sprites/person_full.py (outfits follow). Tall and
// petite move the head a pixel (PERSON.bodies dy). A child keeps a child's body.
export const BODY_TYPES = { slim: 'Slim', broad: 'Broad', round: 'Round', tall: 'Tall', petite: 'Petite' };

const known = (part, k) => (PERSON.styles[part].includes(k) ? k : null);

// 307: what a look works out to is asked for several times a person a frame, so it is worked out once a look and shared:
// kept by what the look says (every field of it), not by the object, so a changed look, or a new object that says the
// same, is always right. What is shared is frozen: a caller that wants to change it copies it.
const said = (p) => { let k = ''; for (const f in p) { const v = p[f]; k += `${f}=${v !== null && typeof v === 'object' ? JSON.stringify(v) : v};`; } return k; };
const KEPT = 600;   // looks: everyone in every weather's clothes, with room to try on more
function perLook(fn) {
  const kept = new Map();
  return (p) => {
    const k = said(p);
    let v = kept.get(k);
    if (!v) { if (kept.size >= KEPT) kept.clear(); kept.set(k, (v = fn(p))); }
    return v;
  };
}
const freezeAll = (o) => { Object.values(o).forEach((v) => { if (Array.isArray(v)) { v.forEach(Object.freeze); Object.freeze(v); } }); return Object.freeze(o); };

// The parts a look wears, each a style the sheet has (unknown styles fall back to none, or short hair).
export const lookOf = perLook((p) => {
  const child = !!p.small;
  return freezeAll({
    body: child ? 'child' : known('body', p.bodyType || '') || 'adult',   // 180d
    hair: known('hair', p.hairStyle || (p.long ? 'long' : 'short')) || 'short',
    beard: child ? null : known('beard', p.beard === true ? 'full' : p.beard || ''),
    top: child || DRESSES.includes(p.outfit) || !TOPS[p.top] ? null : known('top', p.top),   // 249
    outfit: child || JACKETS.includes(p.outfit) ? null : known('outfit', p.outfit || ''),
    jacket: child ? null : [p.jacket, p.outfit].map((k) => (JACKETS.includes(k) ? known('outfit', k) : null)).find(Boolean) || null,   // 180e1
    shoes: child || !p.footwear ? null : known('shoes', p.footwear),   // 265
    extras: [p.scarf && 'scarf', p.glasses && GLASSES[p.glasses === true ? 'round' : p.glasses]?.[1]].filter((k) => k && known('extra', k)),   // v224: the scarf under the glasses
    jewels: [NECKLACES[p.necklace] && known('jewel', p.necklace), EARRINGS[p.earrings] && known('jewel', p.earrings)].filter(Boolean),   // 180e3: the necklace under the earrings
    gear: !child && p.bag && known('gear', 'bag') ? 'bag' : null,
    arms: child ? null : known('arms', p.sleeves === 'short' ? 'short' : p.mittens ? 'mittens' : ''),   // 134c
    hat: p.hat ? known('hat', p.hatStyle || 'straw') || 'straw' : null,
    face: known('face', p.face || ''), eyes: known('eyes', p.eyes || 'round') || 'round', brows: p.brows === '' ? null : known('brows', p.brows || 'soft') || 'soft',   // 180b; 245: everyone has brows unless they picked none ('')
    nose: known('nose', p.nose || ''), mouth: known('mouth', p.mouth || ''), tone: known('tone', p.hairTone || ''),   // 180c
    marks: (Array.isArray(p.marks) ? p.marks : []).filter((k, i, a) => known('mark', k) && a.indexOf(k) === i),
  });
});

// The sheet's bands for a look in drawing order, each with the colour it is tinted to (null: drawn as is), in two
// groups: the body (and outfit), and the head's parts (hair, beard, glasses, hat), which a child's body draws dy px
// lower (PERSON.bodies). bob: whether the head's parts keep the sheet's walking bob (a child's body does not bob).
// 183b: the parts the sheet has drawn. A sheet still being drawn (PERSON.fallback, the full-colour chibi sheet) shows a
// part it lacks as the next best: a body type as the plain body, an eye style as the one drawn. Parts with no
// counterpart (a hat) are simply not drawn yet. 183d: its hair and beards are drawn, over a bald head.
export function drawnPart(part, drawnParts, fallback) {
  if (drawnParts.has(part) || !fallback) return part;
  const plain = part.replace(/\^\w+/, '').replace(/^body:\w+$/, 'body');   // a body type, or the child, as the adult body
  if (drawnParts.has(plain)) return plain;
  const [kind, style] = plain.split(':'), sub = fallback[kind];
  if (!sub || style === 'bald') return part;
  return `${kind}:${sub}${style.includes('@hat') ? '@hat' : ''}`;
}
const BANDS = new Map();   // part -> its bands on the sheet: [[band, layer]]
for (const band of PERSON.layers) { const [part, layer] = band.split('|'); if (!BANDS.has(part)) BANDS.set(part, []); BANDS.get(part).push([band, layer]); }
const DRAWN = new Set(BANDS.keys());
const drawn = (part) => drawnPart(part, DRAWN, PERSON.fallback);
// The head's parts, bottom to top. 180b: the face under the hair; 183c: over it on a sheet that says faceOver (the
// full-colour chibi sheet draws brows and lashes where the short hair's fringe is).
export function headParts(L, h = '', faceOver = false) {
  const face = [L.face && `face:${L.face}`, `eyes:${L.eyes}`, L.brows && `brows:${L.brows}`, L.nose && `nose:${L.nose}`, L.mouth && `mouth:${L.mouth}`,
    ...L.marks.map((k) => `mark:${k}`)];
  const hair = [`hair:${L.hair}${h}`, L.tone && `tone:${L.hair}${h}~${L.tone}`];
  return [...(faceOver ? [...hair, ...face] : [...face, ...hair]), L.beard && `beard:${L.beard}`, ...L.jewels.map((k) => `jewel:${k}`),
    ...L.extras.map((k) => `extra:${k}`), L.hat && `hat:${L.hat}`].filter(Boolean);
}
// 249: the sleeve of an arm raised over the head: [colour, pattern] of the outermost cloth on the arm; a dress bares it.
function raisedSleeve(p, L) {
  const pat = (k) => (PATTERNS[k] ? [k] : []);
  const over = jacketSleeve(p, L.jacket);
  if (over) return [over, ...pat(p.accPattern)];
  if (DRESSES.includes(L.outfit)) return [p.skin];
  const own = TOPS[L.top]?.sleeve;
  return own ? [own] : [p.shirt, ...pat(p.shirtPattern)];
}
// Each group, and all: the three together, as a body without dy draws them in one go.
export const personParts = perLook((p) => {
  const L = { ...lookOf(p) }, B = PERSON.bodies[L.body], coat = L.jacket === 'coat' && p.acc;   // 180e1: a coat in its own colour
  if (TUCKED_HATS.includes(L.hat) && !['bald', 'buzz', 'crop'].includes(L.hair)) L.hair = 'short';
  const col = { skin: p.skin, shoes: p.shoes || '#2b211a', pants: p.pants, shirt: p.shirt, hair: p.hair, beard: p.hair,
    hat: p.hat, band: p.band || p.hat, acc: p.acc || APRON, sleeve: TOPS[L.top]?.sleeve || p.shirt, coat: p.acc, scarf: p.scarf, bag: p.bag, ink: null,
    eye: p.eyeColour || EYE_INK, brow: p.browColour || p.hair, hair2: p.hairColour2 || p.hair, jewel: p.jewelColour || JEWEL };   // 180e3: jewel   // 180b; 180c: hair2
  const bands = (parts) => {
    const out = [];
    for (const part of parts.filter(Boolean).map(drawn)) for (const [band, layer] of BANDS.get(part) || []) {
      const coated = coat && part.startsWith('outfit:coat') && layer === 'shirt', pat = p[PATTERNED[coated ? 'acc' : layer]];
      out.push([band, coated ? col.coat : col[layer], ...(PATTERNS[pat] ? [pat] : [])]);   // 180e2: a pattern, when there is one
    }
    return out;
  };
  const t = L.body === 'adult' || L.body === 'child' ? '' : `^${L.body}`;   // 180d: a body type's worn bands
  const h = L.hat && !(PERSON.openHats || OPEN_HATS).includes(L.hat) && DRAWN.has(`hat:${L.hat}`) ? '@hat' : '';   // 183e: a sheet can name its own (the chibi sheet's hood shows the fringe)   // 181e: a wreath sits on the hair, it does not cover it; 183b: no trim under a hat the sheet has not drawn
  const top = L.top && `top:${L.top}${t}`, worn = L.outfit && `outfit:${L.outfit}${t}`, feet = L.shoes && `shoes:${L.shoes}${t}`;   // 252: a shirt hangs over trousers and is tucked into the rest
  const parts = {
    body: bands([L.body === 'child' ? 'body:child' : `body${t}`, ...(L.outfit === 'trousers' ? [worn, feet, top] : DRESSES.includes(L.outfit) ? [feet, worn] : [top, worn, feet]), L.jacket && `outfit:${L.jacket}${t}`, L.gear && `gear:${L.gear}${t}`, L.arms && `arms:${L.arms}${t}`]),
    head: bands(headParts(L, h, PERSON.faceOver)),
    over: L.body === 'child' ? [] : bands([`reach${t}`, L.arms && `reach:${L.arms}${t}`]).map((b) => (b[0].endsWith('|shirt') ? [b[0], ...raisedSleeve(p, L)] : b)),   // 181b2: a raised arm, over the head (16 x 32 sheet only)
    dy: B.dy, bob: B.bob,
  };
  const isHair = ([b]) => /^(hair|tone):/.test(b), a = parts.head.findIndex(isHair), z = a + parts.head.filter(isHair).length;
  const loose = LOOSE_HAIR.includes(L.hair) && a >= 0 ? { under: parts.head.slice(0, a), hair: parts.head.slice(a, z), over: parts.head.slice(z) } : null;   // 330: the head in three, for its hair to sway alone
  return freezeAll({ ...parts, loose, all: [...parts.body, ...parts.head, ...parts.over] });
});
// Every band a look draws, body first (for tests and tools).
export const personLayers = (p) => personParts(p).all;
