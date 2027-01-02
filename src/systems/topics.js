// v152: what a neighbour talks about today, if anything besides their own lines (data/topics.js). Most pressing
// first: their own birthday, someone else's, what you did yesterday (v153), the festival tomorrow, the first day of a season, rain (v146) and snow,
// then now and then a word about a friend. Pure: everything it needs comes in `ctx`, so tests need no game.
import { ABOUT, ABOUT_CHANCE, SEASON_START, SNOW, BIRTHDAY, EVE, NEWS } from '../data/topics.js';
import { FESTIVALS } from '../data/festivals.js';
import { SKILLS } from '../data/skills.js';
import { RAIN_LINES } from '../data/npcs.js';
import { areFriends } from '../data/friends.js';
import { ITEMS } from '../data/items.js';
import { SETS } from '../data/furniture.js';
import { VOICES, SEASON_CHANCE, PLACE_CHANCE } from '../data/voices.js';
import { MILESTONES, VALLEY, NEGLECT } from '../data/valley.js';   // 143
import { MONSTERS } from '../data/monsters.js';
import { ANIMAL_TALK, SHOW_NEWS } from '../data/temperament.js';   // 147
import { STORY_CHANCE } from '../data/stories.js';   // 244
import { remarkAbout, yourSeasonLine } from './persona.js';   // 180g

// The same 0 to 1 for a neighbour on a day (which line, whether they mention a friend).
export const pick = (day, seed, salt) => { let h = Math.imul(day * 31 + seed * 977 + salt, 2654435761) >>> 0; h ^= h >>> 15; return (Math.imul(h, 2246822507) >>> 0) / 4294967296; };

// def: the speaker (data/npcs.js). ctx: { day, date: { season, d }, weather, tomorrow (a festival or null),
// npcs (all of data/npcs.js), news (v153: systems/news.js yesterday(), or null), map (v323: where you meet them),
// valley (143: systems/valley.js valleyTalk(), or null), animals (147: your coop and barn animals, { name, kind, temper }),
// you (180g: your profile, for your favourite season and a word about your traits, background or favourites),
// stories (244: systems/stories.js talkOfStories()), lately (244: line => was it said to you lately (systems/said.js); small
// talk does not come round again that soon, news, birthdays and the weather still do) }.
// Returns a line, or null.
const never = () => false, always = () => true;
// v295: their own words where they have them (data/voices.js), the shared ones otherwise.
export function topicFor(def, { day, date, weather, tomorrow, npcs, news = null, map = null, valley = null, animals = [], you = null, stories = [], lately = never }) {
  const born = (n) => n.birthday?.season === date.season && n.birthday.d === date.d, v = VOICES[def.id] || {};
  if (born(def)) return v.birthday || BIRTHDAY.mine[Math.floor(pick(day, def.seed, 1) * BIRTHDAY.mine.length)];
  const fresh = (lines, salt) => { const l = [lines].flat().filter((x) => x && !lately(x)); return l[Math.floor(pick(day, def.seed, salt) * l.length)] || null; };   // 244
  const bday = npcs.find((n) => n.id !== def.id && born(n));
  if (bday) {
    const loved = areFriends(def.id, bday.id) && bday.loves?.[0] && ITEMS[bday.loves[0]];
    return (loved ? said(BIRTHDAY.friend, def).replace(/\ba \{loved\}/, /^[aeiou]/i.test(loved.name) ? 'an {loved}' : 'a {loved}') : v.bday || said(BIRTHDAY.other, def)).replace('{loved}', loved ? loved.name.toLowerCase() : '').replace(/\{name\}/g, bday.name);
  }
  const met = news?.milestones?.length && milestoneLine(def, news.milestones, 'news', valley?.fill);   // 143: first, it is the bigger news
  if (met) return met;
  const heard = news && newsLine(def, news, npcs, pick(day, def.seed, 4) < NEWS.chance);
  if (heard) return heard;
  if (tomorrow) return v.eve ? `${v.eve.replace('{festival}', tomorrow.name)} ${tomorrow.intro}` : EVE.replace('{name}', tomorrow.name).replace('{intro}', tomorrow.intro);
  const season = oneOf(v.season?.[date.season], day, def.seed, 8);   // v323: a line or a list of them
  if (date.d === 1) return yourSeasonLine(you, date.season, def.id) || season || SEASON_START[date.season];   // 180g
  if (weather === 'rain' || weather === 'storm') { const r = fresh(v.rain, 9) || oneOf(v.rain, day, def.seed, 9) || RAIN_LINES[def.id]; if (r) return r; }   // v323: their own rain lines; 246: not one from the last wet day
  if (weather === 'snow') return v.snow || SNOW[Math.floor(pick(day, def.seed, 2) * SNOW.length)];
  if (valley?.neglected && NEGLECT[def.id] && pick(day, def.seed, 12) < VALLEY.neglectChance) return NEGLECT[def.id];   // 143: the old wing
  if (valley?.memories?.length && pick(day, def.seed, 11) < VALLEY.memoryChance) {   // 143: something you did, remembered
    const ids = valley.memories, start = Math.floor(pick(day, def.seed, 13) * ids.length);
    for (let i = 0; i < ids.length; i++) { const l = milestoneLine(def, [ids[(start + i) % ids.length]], 'memory', valley.fill); if (l) return l; }
  }
  const remark = remarkAbout(you, def.id, pick(day, def.seed, 18), pick(day, def.seed, 19));   // 180g: about you
  if (remark && !lately(remark)) return remark;
  if (animals.length && ANIMAL_TALK.who.includes(def.id) && pick(day, def.seed, 14) < ANIMAL_TALK.chance) {   // 147: one of your animals, by name
    const a = animals[Math.floor(pick(day, def.seed, 15) * animals.length)], l = (ANIMAL_TALK[def.id] || ANIMAL_TALK.shared)[a.temper];
    if (l) return fillAnimal(l, a);
  }
  // small talk, the first of these that comes up today and has something you have not just heard
  const talk = (chance, salt, lines, which) => (lines && pick(day, def.seed, salt) < chance ? fresh(lines, which) : null);
  return talk(STORY_CHANCE, 33, stories, 34)   // 244: a story that has been told, their own or a friend's
    || talk(PLACE_CHANCE, 7, v.places?.[map], 10)   // v323: one of their own places
    || talk(ABOUT_CHANCE, 3, ABOUT[def.id] && Object.values(ABOUT[def.id]), 5)   // v295: any of their friends
    || talk(SEASON_CHANCE, 6, v.season?.[date.season], 8);
}

// v323: a single line as it is, or one of a list, the same all day.
const oneOf = (lines, day, seed, salt) => (Array.isArray(lines) ? lines[Math.floor(pick(day, seed, salt) * lines.length)] : lines) || null;

// 143: a neighbour's word on one of these milestones (data/valley.js): their own if they have one, else the shared
// wording that is theirs. kind: 'news' or 'memory'. fill: { spouse, child, skill }. Null when none of them has words
// for this speaker (no news lines, or the milestone is about them).
export function milestoneLine(def, ids, kind, fill = {}) {
  for (const id of ids) {
    const m = MILESTONES.find((x) => x.id === id);
    if (!m || (m.skip === 'spouse' && fill.spouseId === def.id)) continue;
    const line = m.by?.[def.id]?.[kind] || (m[kind] && said(m[kind], def));
    if (!line) continue;
    const boss = m.boss ? MONSTERS[m.boss].name.replace(/^The /, 'the ') : '';   // capitalised again at a line's start
    return line.replace(/\{boss\}/g, boss).replace(/^the /, 'The ').replace(/\{spouse\}/g, fill.spouse || 'your other half')
      .replace(/\{child\}/g, fill.child || 'the little one').replace(/\{skill\}/g, fill.skill || 'your trade');
  }
  return null;
}

// 147: an animal's name and kind in a line, capitalised again where the kind starts it.
const fillAnimal = (line, a) => line.replace(/\{name\}/g, a.name).replace(/\{kind\}/g, a.kind || 'animal');
// 147: a word on yesterday's livestock class: Tamsin's for every rank, the rest for a Best in show, or a Blue ribbon on
// a quieter day (some).
function showLine(def, s, some) {
  const own = SHOW_NEWS[def.id]?.[s.rank];
  if (own) return fillAnimal(own, s);
  if (s.rank === 'best' || (s.rank === 'blue' && some)) return fillAnimal(said(SHOW_NEWS[s.rank], def), s);
  return null;
}

// v295: one of a shared line's wordings: always the same for a neighbour, different for the next one along.
const said = (lines, def) => (Array.isArray(lines) ? lines[def.seed % lines.length] : lines);

// v153: a word about what you did yesterday, most notable first. some: whether this neighbour mentions the quieter
// news (a museum gift, a heavy bin, a skill).
function newsLine(def, n, npcs, some) {
  if (n.wed && n.wed !== def.id) return said(NEWS.wed, def);
  if (n.won) return said(NEWS.won, def).replace('{festival}', FESTIVALS.find((f) => f.key === n.won)?.name || 'festival');
  const shown = n.show && showLine(def, n.show, some);   // 147: the livestock class
  if (shown) return shown;
  if (n.helped?.includes(def.id)) return said(NEWS.helpedMe, def);
  const reno = n.renos?.at(-1)?.toLowerCase(), set = n.sets?.[0] && SETS[n.sets[0]]?.name;   // 137a: the house
  if (reno && def.id === 'bram') return NEWS.renovated.bram.replace('{reno}', reno);   // he did the work
  if (set && def.id === 'juno') return NEWS.set.juno.replace('{set}', set);   // she carried the parcels
  if (!some) return null;
  if (n.donated > 0) return n.donated === 1 ? said(NEWS.donated.one, def) : said(NEWS.donated.many, def).replace('{n}', n.donated);
  const friend = n.helped?.find((id) => areFriends(def.id, id));
  if (friend) return said(NEWS.helpedFriend, def).replace('{name}', npcs.find((x) => x.id === friend)?.name || 'Someone');
  if (reno) return said(NEWS.renovated.others, def).replace('{reno}', reno);
  if (set) return said(NEWS.set.others, def).replace('{set}', set);
  if (n.shipped >= NEWS.bigShip) return said(NEWS.shipped, def);
  if (n.skills?.length) return said(NEWS.skill, def).replace('{skill}', (SKILLS[n.skills[0]]?.name || n.skills[0]).toLowerCase());
  return null;
}

// v295: the line a neighbour says from their own pool (data/npcs.js lines plus data/voices.js more) for a friendship
// tier. Each day has two slots, the first talk and the second; the pool is dealt out in a shuffled order that changes
// every time through, so nothing repeats until everything has been said. nth: 0 the day's first talk, 1 the second.
// 244: a line said lately (another tier's shuffle, or a pool that has just grown) is passed over for the next in the deal.
// 460: fits: line => whether it suits what you are to each other (a spouse leaves out data/partnerTalk.js APART).
export function ownLine(def, tier, day, nth = 0, lately = never, fits = always) {
  const tierPool = (t) => [...(def.lines?.[t] || []), ...(VOICES[def.id]?.more?.[t] || [])];
  // v323: close lines join the 5+ pool. 244: and a friend still hears about the things a neighbour tells anybody
  // (data/voices.js more; not data/npcs.js lines, which speak to a stranger), so a pool grows with every tier.
  const pool = [...(tier === 3 ? [...tierPool(3), ...tierPool(2)] : tierPool(tier)), ...[1, 0].filter((t) => t < Math.min(tier, 2)).flatMap((t) => VOICES[def.id]?.more?.[t] || [])].filter(fits);
  if (!pool.length) return '';
  const at = (k) => {
    const round = Math.floor(k / pool.length), order = pool.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(pick(round, def.seed, 100 + i) * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    return order[k % pool.length];
  };
  const first = at(day * 2), second = nth && at(day * 2 + 1);
  const dealt = !nth ? first : second === first ? (first + 1) % pool.length : second;   // a new shuffle can deal the same line twice in a day
  for (let i = 0; i < pool.length; i++) { const l = pool[(dealt + i) % pool.length]; if (!lately(l)) return l; }
  return pool[dealt];
}

// v323: which pool a neighbour talks from at h hearts: 0 strangers, 1 from 2 hearts, 2 from 5, 3 from 8 for those
// with close lines (data/voices.js more[3]).
export const tierFor = (def, h) => (h >= 8 && VOICES[def.id]?.more?.[3]?.length ? 3 : h >= 5 ? 2 : h >= 2 ? 1 : 0);

// v295: what they say when you talk to them a third time or more the same day: one of their own goodbyes.
export const againLine = (def, day, nth, fits = always) => { const a = VOICES[def.id]?.again?.filter(fits); return a?.length ? a[(day + nth) % a.length] : null; };
