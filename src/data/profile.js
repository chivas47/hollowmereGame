// The farmer profile, chosen on the new game screen (ui/creation.js). Saves from before v21
// get DEFAULT_PROFILE, which matches the look the player always had.
// 180a: wider palettes (the first entries are the old ones, in their old order, so old looks and DEFAULT_PROFILE stay).
// Any colour works: the person sheet tints its bands (data/people.js personParts).
export const LOOKS = {
  skin:  ['#f0c8a0', '#e0ac7e', '#c68a5e', '#9a6640', '#6e4428', '#f6d8c0', '#e8b896', '#b87a4e', '#84542e', '#4e3020'],
  hair:  ['#5a3a22', '#2b211a', '#d9a441', '#b5452f', '#cfcac2', '#6a8fb5',
          '#8a5a32', '#e8d08a', '#f0eee6', '#7a6a5a', '#c86a8a', '#5a8a5a', '#8a5ab8', '#e8862a'],
  shirt: ['#3d7ab8', '#b5452f', '#5d7a4a', '#e2a33a', '#8a5aa8', '#e8e0d0',
          '#2f4a6a', '#c86a8a', '#6ab0a0', '#3a3a3a', '#a5753f', '#d8d060'],
  pants: ['#4a3b2e', '#2f3f5a', '#5a5048', '#6e4626', '#8a7a5a', '#2b2b2b', '#4f6b3a', '#7a2f2f'],
  shoes: ['#2b211a', '#5a3a22', '#7a5a3a', '#3a3a3a', '#8a3f2a', '#e8e0d0'],
  eyeColour: ['#2b211a', '#5a3a22', '#8a5a2a', '#3d6a8f', '#6a9ac8', '#4a7a4a', '#7a8a6a', '#6a6a7a', '#6a4a8a'],   // 180b: the first is the eyes everyone had
  browColour: ['#5a3a22', '#2b211a', '#d9a441', '#b5452f', '#cfcac2', '#7a6a5a'],   // 180b: or, by default, the hair's
};
LOOKS.hairColour2 = LOOKS.hair;   // 180c: the second hair colour is picked from the hair's palette
LOOKS.jewelColour = ['#e9c46a', '#c8ccd4', '#d99a7a', '#b87333', '#4f9a6a', '#c8352f', '#3d6ab8', '#f4ead2'];   // 180e3: gold, silver, rose gold, copper, jade, ruby, sapphire, pearl
LOOKS.acc = [...LOOKS.shirt, '#f4ead2', '#6e5a46'];   // 180e1: a jacket's colour (the last two: an apron's cream, a coat's brown)
export const PETS = { cat: 'Cat', dog: 'Dog', turtle: 'Turtle' };
export const NAME_MAX = 16;
// v334 (roadmap 116c): a name typed with a controller (ui/letterpad.js): the letters as rows of buttons the pad moves
// between, then the marks and the keys. typeName() is the rule: a letter starts a word in capitals and goes on in small
// letters (Rowan, Mary-Ann), so nobody has to find a shift key; space and the marks never start a name or come twice.
export const NAME_PAD = { rows: ['ABCDEFGHI', 'JKLMNOPQR', 'STUVWXYZ'], marks: [' ', '-', "'"], keys: ['back', 'clear'] };
export function typeName(name, key, max = NAME_MAX) {
  const s = String(name || '');
  if (key === 'back') return s.slice(0, -1);
  if (key === 'clear') return '';
  if (s.length >= max) return s;
  if (NAME_PAD.marks.includes(key)) return !s || NAME_PAD.marks.includes(s.at(-1)) ? s : s + key;
  if (!/^[A-Za-z]$/.test(key)) return s;
  const starts = !s || s.at(-1) === ' ' || s.at(-1) === '-';
  return s + (starts ? key.toUpperCase() : key.toLowerCase());
}
// A name as kept: trimmed, without a trailing mark, never empty (fallback: the name it had before).
export const finishName = (name, fallback) => String(name || '').trim().replace(/[\s'-]+$/, '') || fallback;

export const DEFAULT_PROFILE = {
  name: 'Farmer', farm: 'Hollowmere', favourite: 'a good harvest', pet: 'cat',
  // 180g (data/persona.js): pronouns, up to two traits, a background and four favourites ('' none picked).
  pronouns: 'they', traits: [], background: '', likes: { colour: '', season: '', flower: '', hobby: '' },
  look: { skin: LOOKS.skin[0], hair: LOOKS.hair[0], shirt: LOOKS.shirt[0], pants: LOOKS.pants[0], shoes: LOOKS.shoes[0], long: false },
};

// The palette drawPerson() uses for the player: the look alone, bare-headed (the new game screen shows no hat). A hat
// comes from what you wear (systems/clothing.js outfitPal); a new farmer owns the straw hat but does not start in it.
export const playerPal = (profile) => ({ ...(profile || DEFAULT_PROFILE).look });

// 180a: a random look for the new game screen's Randomise, from the palettes and the styles given. R: () => [0, 1).
// A beard one time in three, glasses one in five; never a hat (a new farmer starts bare-headed). 180b: face, the
// face's parts by kind ({ eyes, brows, nose, mouth, face, marks }: lists of keys): eyes and a colour always, brows
// most of the time (in the hair's colour), a nose or a mouth half the time, a face shape one in three, each mark one
// in eight. 180c: face.tones, the hair's second colours. 180d: face.bodies, body types (one look in two has one). 180e1: face.jackets and face.legs, a jacket one time in four
// (in its own colour) and a garment for the legs one in four. 180e2: face.patterns, a pattern on the shirt one time in
// five, on the trousers or the jacket one in eight. 180e3: face.glasses, earrings, necklaces: glasses take a style; earrings one
// time in four, a necklace one in six, in a jewellery colour.
export function randomLook(R, styles, beards, face = null) {
  const any = (a) => a[Math.floor(R() * a.length)];
  const hairStyle = any(styles);
  const look = { skin: any(LOOKS.skin), hair: any(LOOKS.hair), shirt: any(LOOKS.shirt), pants: any(LOOKS.pants), shoes: any(LOOKS.shoes),
    hairStyle, long: hairStyle === 'long', beard: R() < 1 / 3 ? any(beards) : false, glasses: R() < 0.2 };
  if (face) Object.assign(look, { eyes: any(face.eyes), eyeColour: any(LOOKS.eyeColour), brows: R() < 0.8 ? any(face.brows) : '', browColour: '',
    nose: R() < 0.5 ? any(face.nose) : '', mouth: R() < 0.5 ? any(face.mouth) : '', face: R() < 1 / 3 ? any(face.face) : '',
    marks: face.marks.filter(() => R() < 1 / 8) });
  if (face?.tones) Object.assign(look, { hairTone: R() < 0.2 ? any(face.tones) : '', hairColour2: any(LOOKS.hair) });   // 180c: a second colour one time in five
  if (face?.bodies) look.bodyType = R() < 0.5 ? any(face.bodies) : '';   // 180d
  if (face?.jackets) Object.assign(look, { jacket: R() < 0.25 ? any(face.jackets) : '', acc: any(LOOKS.acc), outfit: R() < 0.25 ? any(face.legs) : '' });   // 180e1
  if (face?.patterns) Object.assign(look, { shirtPattern: R() < 0.2 ? any(face.patterns) : '', pantsPattern: R() < 0.125 ? any(face.patterns) : '', accPattern: R() < 0.125 ? any(face.patterns) : '' });   // 180e2
  if (face?.earrings) Object.assign(look, { glasses: look.glasses ? any(face.glasses) : false, earrings: R() < 0.25 ? any(face.earrings) : '', necklace: R() < 1 / 6 ? any(face.necklaces) : '', jewelColour: any(LOOKS.jewelColour) });   // 180e3
  return look;
}
