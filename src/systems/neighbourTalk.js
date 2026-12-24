// 134g: neighbours talk to each other (data/neighbourTalk.js). Friends who meet on their rounds stop and chat with
// picture bubbles for the topic; anyone else says hello in passing; stand close and you overhear a line; Kit and Pip
// play tag. systems/npcs.js holds a neighbour still while `n.hold` runs. Looks only, on the maps a farmer is on,
// nothing saved, and its own rolls, so the game's are untouched.
import { G, mapNow, me } from '../core/game.js';
import { addUpdater, addLayer } from '../core/registry.js';
import { on } from '../core/events.js';
import { today, dateParts } from '../core/time.js';
import { MEET, GREET, OVERHEAR, TOPIC_WEIGHTS, TALK_LINES, SHIPPED_NEWS, TAG } from '../data/neighbourTalk.js';
import { GOSSIP } from '../data/persona.js';
import { aboutFarmer, gossipAbout } from './persona.js';   // 180g
import { bearing } from '../data/personality.js';
import { areFriends } from '../data/friends.js';
import { festivalOn } from '../data/festivals.js';
import { NPCS } from '../data/npcs.js';
import { SKILLS } from '../data/skills.js';
import { rng } from '../render/pixel.js';
import { drawSaying } from '../render/neighbourTalk.js';
import { NPCRT, lookOf, meetingOf } from './npcs.js';
import { MEETING, MEETINGS } from '../data/meetings.js';
import { talkFor, lineTime } from './meetings.js';
import { emote, emoteOf } from './emotes.js';
import { tileOf, farmerMaps, playerTile } from './world.js';
import { yesterday } from './news.js';

const roll = rng(0x7a1c);

// The picture bubble (an emote kind, data/emotes.js) for each topic.
export const BUBBLE = { sun: 'talk_sun', rain: 'talk_rain', storm: 'talk_rain', snow: 'talk_snow', mist: 'talk_mist', food: 'talk_food', you: 'talk_you', news: 'talk_you', fest: 'talk_fest' };

// What there is to talk about now, each with its weight. ctx: { weather, fest (a festival today or tomorrow), news }.
export function topicsFor({ weather = 'sun', fest = null, news = null }) {
  const w = TOPIC_WEIGHTS, out = [[TALK_LINES[weather] ? weather : 'sun', w.weather], ['food', w.food], ['you', w.you]];
  if (newsLine(news)) out.push(['news', w.news]);
  if (fest) out.push(['fest', w.fest]);
  return out;
}
export function pickTopic(list, r) {
  let at = r * list.reduce((s, [, n]) => s + n, 0);
  for (const [k, n] of list) if ((at -= n) < 0) return k;
  return list.at(-1)[0];
}

// The line about what you did yesterday, or null (the first thing there is, most notable first). 180g: profile, for
// your pronouns (systems/persona.js aboutFarmer).
export function newsLine(news, farmer = 'the farmer', npcs = NPCS, profile = null) {
  if (!news) return null;
  const L = TALK_LINES.news, name = (id) => npcs.find((n) => n.id === id)?.name || id;
  const fill = (s, o = {}) => aboutFarmer(s, profile, farmer).replace(/\{spouse\}/g, o.spouse || '').replace('{who}', o.who || '').replace('{skill}', o.skill || '');
  if (news.wed) return fill(L.wed, { spouse: name(news.wed) });
  if (news.won) return fill(L.won);
  if (news.donated > 0) return fill(L.donated);
  if (news.helped?.length) return fill(L.helped, { who: name(news.helped[0]) });
  if (news.shipped >= SHIPPED_NEWS) return fill(L.shipped);
  if (news.skills?.length) return fill(L.skills, { skill: (SKILLS[news.skills[0]]?.name || news.skills[0]).toLowerCase() });
  return null;
}
// A line on a topic (r: 0 to 1, which one).
// 180g: about you, also the lines your pronouns, traits and background give (data/persona.js).
export function lineFor(topic, r, { farmer = 'the farmer', news = null, profile = null } = {}) {
  if (topic === 'news') return newsLine(news, farmer, NPCS, profile) || lineFor('you', r, { farmer, profile });
  const list = topic === 'you' ? [...TALK_LINES.you, ...GOSSIP, ...gossipAbout(profile)] : TALK_LINES[topic] || TALK_LINES.sun;
  return aboutFarmer(list[Math.floor(r * list.length) % list.length], profile, farmer);
}

// Whether two neighbours a tile or so apart, both walking, are close enough to meet (tiles, the larger distance).
export const close = (a, b, reach) => a.map === b.map && Math.max(Math.abs(a.tx - b.tx), Math.abs(a.ty - b.ty)) <= reach && (a.tx !== b.tx || a.ty !== b.ty);
const faceTo = (a, b) => { const dx = b.tx - a.tx, dy = b.ty - a.ty; return Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'); };
export const pairKey = (x, y) => (x < y ? `${x}|${y}` : `${y}|${x}`);

// 241: how likely these two stop, or say hello: what the two of them are like, met half way.
export const sociable = (x, y) => (bearing(x).chat + bearing(y).chat) / 2;

// The chats going on: key -> { a, b (ids), left (seconds), topic, line, speaker, next }.
export const chats = new Map();
const held = new Map();   // 247: meeting id -> { day, next }: the day it was last talked through, and the next picture bubble
const lastMet = new Map(), greeted = new Map();   // key -> seconds since the game started; key -> day
let clock = 0;
export const chatOf = (id) => [...chats.values()].find((c) => c.a === id || c.b === id) || null;
export function clearTalk() { chats.clear(); lastMet.clear(); greeted.clear(); held.clear(); for (const n of NPCRT) n.hold = 0; }
on('game:loaded', clearTalk);

function context() {
  const S = me();
  return { weather: S.weather, fest: festivalOn(today()) || festivalOn(dateParts(S.day + 1)), news: yesterday(S), farmer: S.profile?.name || 'the farmer', profile: S.profile };
}
function say(c, ctx) {
  if (c.script) {   // 247: a meeting's conversation, a line at a time
    const [who, line] = c.script.shift() || [];
    if (!who) { c.left = 0; return; }
    c.speaker = who; c.line = line; c.next = lineTime(line); c.left = c.next + c.script.reduce((s, [, l]) => s + lineTime(l), 0) + 0.1;
    return;
  }
  c.topic = pickTopic(topicsFor(ctx), roll());
  c.line = lineFor(c.topic, roll(), ctx);
  c.speaker = c.speaker === c.a ? c.b : c.a;
  c.next = MEET.talk;
  emote(c.speaker, BUBBLE[c.topic]);
}

// 247: two who have met on purpose (data/meetings.js) face each other. They talk it through once a day, from the top,
// when a farmer comes near enough to hear; until then, and after, a picture bubble now and then.
function meetings(dt, on, ctx) {
  for (const m of MEETINGS) {
    if (!on.has(m.map)) continue;
    const A = NPCRT.find((n) => n.id === m.a), B = NPCRT.find((n) => n.id === m.b), k = pairKey(m.a, m.b);
    if (chats.has(k) || A?.hold || B?.hold || G.talking === m.a || G.talking === m.b || meetingOf(A) !== m) continue;
    const a = tileOf(A.x, A.y), b = tileOf(B.x, B.y), f = mapNow() === m.map ? playerTile() : null;
    if (!A.sitting) A.dir = faceTo(a, b);
    if (!B.sitting) B.dir = faceTo(b, a);
    let h = held.get(m.id);
    if (!h) held.set(m.id, h = { day: 0, next: 1 });
    if (h.day !== S0() && f && [a, b].some((t) => Math.max(Math.abs(t.tx - f.tx), Math.abs(t.ty - f.ty)) <= MEETING.near)) {
      h.day = S0();
      const c = { a: m.a, b: m.b, script: talkFor(m, h.day).slice(), speaker: m.b, next: 0.4, left: 1, near: MEETING.near };
      chats.set(k, c);
      Object.assign(A, { hold: c.left, holdDir: A.dir }); Object.assign(B, { hold: c.left, holdDir: B.dir });
    } else if ((h.next -= dt) <= 0) {
      h.next = MEETING.idle[0] + roll() * (MEETING.idle[1] - MEETING.idle[0]);
      const who = roll() < 0.5 ? m.a : m.b;
      if (!emoteOf(who)) emote(who, BUBBLE[pickTopic(topicsFor(ctx), roll())]);
    }
  }
}
const S0 = () => me().day;

// One frame. Exported for tests.
export function tick(dt) {
  clock += dt;
  if (G.cut) return;
  const on = farmerMaps(), ctx = context();
  for (const [k, c] of chats) {   // chats under way
    const A = NPCRT.find((n) => n.id === c.a), B = NPCRT.find((n) => n.id === c.b);
    if (c.script && (G.talking === c.a || G.talking === c.b)) continue;   // 247: they pick it up where they left it
    if ((c.left -= dt) <= 0 || !A?.visible || !B?.visible || A.map !== B.map || G.talking === c.a || G.talking === c.b) {
      chats.delete(k); lastMet.set(k, clock); if (A) A.hold = 0; if (B) B.hold = 0; continue;
    }
    A.hold = B.hold = c.left;
    if ((c.next -= dt) <= 0) say(c, ctx);
  }
  const walkers = NPCRT.filter((n) => n.visible && n.moving && on.has(n.map) && !n.hold && !n.block?.with && G.talking !== n.id).map((n) => ({ n, map: n.map, ...tileOf(n.x, n.y) }));
  for (const a of walkers) for (const b of walkers) {
    if (a.n.id >= b.n.id || a.n.hold || b.n.hold || !close(a, b, Math.max(MEET.reach, GREET.reach))) continue;
    const k = pairKey(a.n.id, b.n.id);
    if (areFriends(a.n.id, b.n.id) && close(a, b, MEET.reach)) {
      if (clock - (lastMet.get(k) ?? -Infinity) < MEET.again) continue;
      lastMet.set(k, clock);
      if (roll() >= sociable(a.n.id, b.n.id)) continue;
      const c = { a: a.n.id, b: b.n.id, left: MEET.stop[0] + roll() * (MEET.stop[1] - MEET.stop[0]), speaker: b.n.id, next: 0.4 };
      chats.set(k, c);
      Object.assign(a.n, { hold: c.left, holdDir: faceTo(a, b), moving: false });
      Object.assign(b.n, { hold: c.left, holdDir: faceTo(b, a), moving: false });
    } else if (greeted.get(k) !== G.S.day) {
      greeted.set(k, G.S.day);
      if (roll() < sociable(a.n.id, b.n.id) && !emoteOf(a.n.id)) emote(roll() < 0.5 && !emoteOf(b.n.id) ? b.n.id : a.n.id, 'hello');
    }
  }
  meetings(dt, on, ctx);
  // Tag: Kit after Pip on the green (a `with` block); a catch, a laugh from both.
  const kit = NPCRT.find((n) => n.id === 'kit'), pip = NPCRT.find((n) => n.id === 'pip');
  if (kit?.block?.tag && pip && on.has(kit.map) && kit.map === pip.map) {
    const k = tileOf(kit.x, kit.y), p = tileOf(pip.x, pip.y);
    if (Math.abs(k.tx - p.tx) + Math.abs(k.ty - p.ty) <= 1 && clock - (lastMet.get('tag') ?? -Infinity) >= TAG.every) {
      lastMet.set('tag', clock); emote('kit', 'happy'); emote('pip', 'surprise');
    }
  }
}
addUpdater(tick);

// Overheard: a line over whoever is speaking, when you stand close to a chat on your map.
addLayer(1005, (c) => {
  if (G.cut || !chats.size) return;
  const meTile = playerTile();
  for (const ch of chats.values()) {
    const s = NPCRT.find((n) => n.id === ch.speaker);
    if (!s || s.map !== mapNow() || !ch.line) continue;
    const t = tileOf(s.x, s.y);
    if (Math.max(Math.abs(t.tx - meTile.tx), Math.abs(t.ty - meTile.ty)) <= (ch.near || OVERHEAR.near)) drawSaying(c, s.x, s.y - 30 - (lookOf(s.def, s).umbrella ? 8 : 0), ch.line);   // over an umbrella's canopy
  }
});
