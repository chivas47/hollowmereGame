// v189 (polish 76h): one way to write gold, with thousands separators ("1,725,356g"), everywhere it shows. Before,
// about half the game wrote it bare ("1725356g"). en-US so the separator is a comma whatever the browser's language.
export const fmtGold = (n) => `${Math.round(n || 0).toLocaleString('en-US')}g`;

// 361: "a carp", "an ice pike", "a pair of work boots": the article a name takes, wherever a sentence names a thing. Names come
// from the data tables, so a new crop, fish or building needs nothing here. An() starts a sentence.
const VOWEL = /^([aeiou]|heirloom\b)/i, SOUNDS_NOT = /^(uni|use|eu|ewe|one\b)/i, PAIR = /\b(trousers|shorts|overalls|sandals|boots|cleats)$/i;
export const an = (name) => `${PAIR.test(name) ? 'a pair of' : VOWEL.test(name) && !SOUNDS_NOT.test(name) ? 'an' : 'a'} ${name}`;
export const An = (name) => { const s = an(name); return s[0].toUpperCase() + s.slice(1); };
