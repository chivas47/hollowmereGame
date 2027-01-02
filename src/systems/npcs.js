// Neighbours: daily schedules from home and back (v76), talking, gifts, friendship,
// rewards and heart scenes. v48: five gift tiers, birthdays and the tastes you have learned (G.S.npcs[id].known).
import { G, mapNow, me } from '../core/game.js';
import { T, OPPOSITE, START } from '../core/constants.js';
import { on, emit, changed, notify } from '../core/events.js';
import { addUpdater, addInteraction, addEntities, addPrompt, addStanders } from '../core/registry.js';
import { USE } from '../data/useOrder.js';
import { today, dateParts } from '../core/time.js';
import { inSight } from '../render/views.js';
import { ITEMS } from '../data/items.js';
import { MAPS, SOLID } from '../data/maps.js';
import { NPCS } from '../data/npcs.js';
import { dressFor, breathes, holdsHat } from './wardrobe.js';
import { underSky } from '../data/weather.js';
import { festivalOn, hoursOf } from '../data/festivals.js';
import { scheduleFor, spouseDay, spouseNight, festivalDay, rainDay, spouseRainDay, RAIN_WEATHERS, sharedWalks } from '../data/schedules.js';
import { bearing } from '../data/personality.js';
import { stopAt } from '../data/stops.js';   // 244
import { PLACE_TALK, PLACE_TALK_CHANCE } from '../data/placeTalk.js';
import { withMeetings, meetingNow } from './meetings.js';   // 247
import { saidLately, unsaid, markSaid } from './said.js';
import { storyToday, helpStory, talkOfStories } from './stories.js';
import { RAINWEAR } from '../data/wardrobe.js';
import { DINNER, dinnerSeat } from '../data/birthday.js';
import { bedFor } from './beds.js';   // 463
import { weddingDay, dateOf, inDays } from './wedding.js';   // 461
import { pick, topicFor, ownLine, againLine, tierFor } from './topics.js';
import { spouseHomeLine, partnerLine, suits } from './homeTalk.js';
import { yesterday } from './news.js';
import { valleyTalk } from './valley.js';   // 143: what the valley remembers
import { questionFor, laterFor, noticeFor, youNow, askOf, replyOf, remember } from './conversations.js';
import { QUESTIONS, TONE_POINTS } from '../data/conversations.js';
import { moodOf, illToday, houseCall, paceFor, voiceFor, helloFor, saysMood } from './moods.js';
import { MOODS } from '../data/moods.js';
import { wateringFor, cold } from './villageWeather.js';
import { crowdPlan } from './crowd.js';
import { floatOn } from '../data/traditions.js';
import { buff } from './buffs.js';
import { HOMES, homeMap, SPOUSE_HOME } from '../data/homes.js';
import { SCENES, SCENE_HEARTS, HEART_STAGED } from '../data/scenes.js';
import { keep } from './keepsakes.js';
import { GIFT_POINTS, BIRTHDAY_MULT, UNIVERSAL } from '../data/gifts.js';
import { ANSWERS, NOT_FOR_ME, CANDIDATES, HEART_CAP, BOUQUET, JEALOUSY, PENDANT, SPOUSE_CAP } from '../data/romance.js';
import { drawPerson, drawBubble, drawBlink, drawEmote, drawSeatedPerson, headShift, SEATED_HEAD, drawInBed, bedDepth } from '../render/sprites.js';
import { drawDoing, HELD_DOING_KINDS } from '../render/doings.js';
import { drawUmbrella, drawBreath, drawSplash } from '../render/weatherwear.js';
import { doingFor } from '../data/doings.js';
import { rng } from '../core/random.js';
import { emote, emoteOf, gestureOffset } from './emotes.js';
import { GIFT_EMOTE, SIGH } from '../data/emotes.js';
import { MOTION } from '../data/animation.js';
import { lean } from './wind.js';
import { tileOf, playerTile, tendsSoil } from './world.js';
import { tickIdle, idleOf, leanOf, breathOf, faceToward, nearToTurn, nearToWave, shouldWave, benchesOn, benchNear, breakHere, sitFor } from './bodyLanguage.js';
import { STEP_ASIDE, HOT, EMOTE_FACE } from '../data/bodyLanguage.js';
import { paceOf, coverReason, coverOn, coverNear, coverHere, coverFor, sweepBlock } from './weatherMoves.js';
import { KIDS, SPLASH } from '../data/weatherMoves.js';
import { idlePose, drawIdle, waveAct, standing, drawFace, ownMouth } from '../render/bodyLanguage.js';
import { seatsTaken } from './seats.js';
import { tilePath, nextHop, openNear } from './routes.js';
import { recalcStats } from './upgrades.js';
import { talkedOfAnimals } from './show.js';   // 147
import { casterOf } from './castshadows.js';   // roadmap 179: the shadow under it
const pauseRoll = rng(0x9a05);   // walk pauses (follow-up to 134i): their own random numbers, so a pause never shifts the game's

const pauseFor = (id) => { const [lo, hi] = bearing(id).pause; return lo + pauseRoll() * (hi - lo); };   // 241: how long they linger

const FARM_PACE = 1.15;   // 244: the least a caller hurries on your lane, there and back
const STOP_SAYS = 1 / 2;   // 244: how often, met at a stop, they start with what they are doing there
const STOP_LINGER = 1.6;   // 244: a stop with a reason takes a little longer than a pause for breath
const atStop = (n) => (n.stop && !n.moving && !n.sitting && !n.resting && !n.bench ? n.stop : null);
const SPEED = 28, LEAD = 30;   // minutes before a block on another map that they set off for it
const TALK_POINTS = 20, MAX_POINTS = 1000;

export const NPCRT = NPCS.map((def) => ({ id: def.id, def, map: 'farm', x: 0, y: 0, dir: 'down', visible: false, wi: 0, wait: 0, moving: false, walkT: 0, goal: null, inside: false, route: null, routeTo: null, snap: true }));
// 431: whether you have met them: talked, or been given something. What the Journal and Neighbours both go by.
export const hasMet = (st) => !!st && (!!st.talked || st.pts > 0);
export const hearts = (st) => Math.min(st.married ? 14 : 10, Math.floor(st.pts / 100));   // v52: a spouse reaches 14

// v51: a candidate you are not dating stops at 8 hearts (points already above it from before v51 are kept).
export const isCandidate = (id) => CANDIDATES.includes(id);
export const dating = (id) => !!G.S.npcs[id]?.dating;
export const spouse = () => G.S.spouse || null;
const capFor = (id) => (spouse() === id ? SPOUSE_CAP : isCandidate(id) && !dating(id) ? HEART_CAP : MAX_POINTS);
function gain(id, pts) {
  const st = G.S.npcs[id];
  st.pts = pts >= 0 ? Math.max(st.pts, Math.min(capFor(id), st.pts + pts)) : Math.max(0, st.pts + pts);
}
export const heartStr = (st) => '♥'.repeat(hearts(st)) + '♡'.repeat((st.married ? 14 : 10) - hearts(st));

// v48: how a neighbour takes a gift: their own lists first, then the universal tastes.
const OWN = { loved: 'loves', liked: 'likes', disliked: 'dislikes', hated: 'hates' };
// v338: an item that stands for another (data/items.js FILLS: flower honey for honey) is taken as that one by a
// neighbour who names it, before the universal tastes.
export function giftTier(def, item) {
  for (const k of [item, ITEMS[item]?.as].filter(Boolean)) for (const [tier, key] of Object.entries(OWN)) if (def[key]?.includes(k)) return tier;
  for (const tier of ['loved', 'liked', 'disliked', 'hated']) if (UNIVERSAL[tier].includes(item)) return tier;
  return 'neutral';
}
export const isBirthday = (def) => { const d = today(); return def.birthday?.season === d.season && def.birthday.d === d.d; };
on('day:start', () => { const n = NPCS.find((d) => isBirthday(d)); if (n) notify(`It's ${n.name}'s birthday today. A gift counts eight times over.`); });

// On a festival day neighbours skip their rounds and walk to their place in the village square for its hours.
const festival = () => festivalOn(today());
// v110: the Lantern Float (data/traditions.js) is a gathering, not a festival: the day runs as usual, then everyone
// walks to the beach for its hours. Talks there count double, as at a festival.
const gathering = () => { const f = floatOn(today()); return f && mapNow() === f.map && G.S.time >= f.hours.from && G.S.time < f.hours.to ? f : null; };

// v76: each neighbour lives somewhere (data/homes.js) and starts and ends the day there, walking (systems/routes.js)
// between home and the places on their schedule.
const homeOf = (n) => (spouse() === n.id ? SPOUSE_HOME : HOMES[n.id]);
const houseOf = (n) => (spouse() === n.id ? SPOUSE_HOME.house : (HOMES[n.id].cottage || HOMES[n.id].shares) ? homeMap(n.id) : null);
// snap: put them where the hour has them (on a new day or a load); at the start of the day that is always home,
// so they walk out to their first place.
const snapAll = () => NPCRT.forEach((n) => { n.snap = true; });
on('day:start', snapAll);
on('game:reset', snapAll);
on('game:loaded', snapAll);

// v145: a festival day's crowd (systems/crowd.js), planned once a day for everyone who comes.
let crowd = { day: 0, plan: null };
function crowdOf(f) {
  if (crowd.day !== G.S.day) crowd = { day: G.S.day, plan: crowdPlan(f.kind, NPCS.filter((d) => !d.noFestival).map((d) => d.id), G.S.day, hoursOf(f)) };
  return crowd.plan;
}
const rainy = () => RAIN_WEATHERS.includes(G.S.weather);   // v146: rain days (data/schedules.js rainDay)
const UMBRELLA_LIFT = 8;   // bubbles over an umbrella sit this much higher, clear of its canopy
// 134g: light rain's walks with a friend under one umbrella (data/schedules.js sharedWalks), worked out once a day.
let walksMemo = { key: null, list: [] };
function walksToday() {
  if (G.S.weather !== 'rain') return [];
  if (walksMemo.key !== G.S.day) walksMemo = { key: G.S.day, list: sharedWalks(NPCS, G.S.day) };
  return walksMemo.list;
}
// Under a friend's umbrella now: walking with them (a `with` block) in light rain, and they carry one.
export const sharing = (n) => !!n?.block?.with && G.S.weather === 'rain' && !!RAINWEAR[n.block.with]?.umbrella;
// 134i: who is ill today (systems/moods.js), worked out once for the day's weather; and a neighbour's mood now.
let illMemo = { key: null, id: null };
export function illNow() {
  const k = `${G.S.day}:${G.S.weather}:${G.S.lastWeather}:${spouse()}`;
  if (illMemo.key !== k) illMemo = { key: k, id: illToday(G.S.day, G.S.weather, G.S.lastWeather, spouse()) };
  return illMemo.id;
}
// 307: asked for several times a neighbour a frame: worked out once for each, until the clock or the weather moves.
const moods = { key: null, of: new Map() };
export function moodNow(n) {
  const ill = illNow(), k = `${G.S.day}:${G.S.weather}:${G.S.lastWeather}:${G.S.time}:${ill}`;
  if (moods.key !== k) { moods.key = k; moods.of.clear(); }
  let m = moods.of.get(n.def);
  if (!m) moods.of.set(n.def, (m = moodOf(n.def, { day: G.S.day, weather: G.S.weather, last: G.S.lastWeather, hour: G.S.time / 60, ill })));
  return m;
}
// 463: whoever lives with you goes to bed at night, whatever the day was.
function blocksOf(n) {
  const day = blocksFor(n), bed = spouse() === n.id && bedFor('spouse');
  return bed ? [...day, spouseNight(bed)] : day;
}
// In bed: nobody to talk to, bump into or pass the time with till morning.
export const abed = (n) => !!n.abed;
function blocksFor(n) {
  const f = festival();
  if (f) return n.def.noFestival ? [] : crowdOf(f)[n.id] || [];   // v53: the Lamplighter stays below
  const ill = illNow();
  if (ill === n.id) return [];   // 134i: ill at home all day
  const wet = rainy();
  let day = spouse() === n.id ? (wet ? spouseRainDay() : spouseDay()) : wet ? rainDay(n.id, scheduleFor(n.def, G.S.day), walksToday()) : scheduleFor(n.def, G.S.day), fl = floatOn(today());
  if (ill && n.id === 'maren') day = houseCall(day, ill);   // 134i: Maren calls on them
  if (spouse() !== n.id) day = withMeetings(n.id, G.S.day, day, { wet, away: (id) => id === spouse() || id === ill || (!!ill && id === 'maren') });   // 247
  const seat = dinnerSeat(me(), today(), n.id);   // v174: your birthday dinner comes first that evening
  const sweep = !wet && sweepBlock(n.id, G.S.lastWeather);   // 134e: the morning after a storm, sweeping the step
  const out = seat ? [...festivalDay(seat, DINNER, 'house'), ...day] : sweep ? [sweep, ...day] : day;
  return fl && fl.spots[n.id] ? [...festivalDay(fl.spots[n.id], fl.hours, fl.map), ...out] : out;
}
const active = (blocks, t) => blocks.find((b) => t >= b.from && t < b.to) || null;
const keyOf = (b) => (b ? `${b.map}@${b.from}` : 'home');   // blocks are built fresh, so compare by key
// The block they are in, or the next one when it is on another map and starts within LEAD minutes (null: home).
// 134e: lead, more for a slow walker (they set off earlier, LEAD / pace).
function goalOf(blocks, t, lead = LEAD, stood = null) {
  // 241: a call at your farm (data/schedules.js CALLS): set off in good time, stay for all of it, then go. stood: { key,
  // at }, the call they are standing at and since when.
  const call = blocks.find((b) => b.lead && t >= b.from - b.lead && t < b.to);
  if (call && !(stood?.key === keyOf(call) && t >= stood.at + call.stop)) return call;
  if (call) blocks = blocks.filter((b) => b !== call);
  const now = active(blocks, t), soon = active(blocks, t + lead);
  return keyOf(soon) !== keyOf(now) && (soon?.map || 'home') !== (now?.map || 'home') ? soon : now;
}

const place = (n, map, [x, y]) => Object.assign(n, { map, x: x * T + 8, y: y * T + 12, route: null });

function settle(n, b) {
  const h = homeOf(n), house = houseOf(n);
  n.snap = false; n.goal = keyOf(b); n.stop = null; n.stood = b?.stay ? { key: n.goal, at: G.S.time } : null; n.wait = 0; n.inside = false; n.bench = null; n.sitting = false; n.resting = false; n.visible = true; n.dir = b?.face || 'down';
  if (b) { place(n, b.map, b.stay ? b.path[b.path.length - 1] : b.path[0]); n.wi = b.stay ? b.path.length : 1; return; }
  n.wi = 1;   // home and settled
  if (house) place(n, house, h.spot); else { place(n, h.map, h.door); n.inside = true; n.visible = false; }
}

// Steps toward a tile, x first then y. Returns true on arrival.
function walk(n, [gx, gy], step, dt) {
  const tx = gx * T + 8, ty = gy * T + 12, dx = tx - n.x, dy = ty - n.y;
  if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) { n.x = tx; n.y = ty; n.moving = false; return true; }
  if (Math.abs(dx) >= 0.5) { n.x += Math.sign(dx) * Math.min(Math.abs(dx), step); n.dir = dx < 0 ? 'left' : 'right'; }
  else { n.x = tx; n.y += Math.sign(dy) * Math.min(Math.abs(dy), step); n.dir = dy < 0 ? 'up' : 'down'; }
  n.moving = true; n.walkT += dt;
  return false;
}

// v301: what a neighbour keeps off without it being solid: forage in the Wilds and elsewhere, your crops and tilled
// soil. Walked around when there is another way, never stood on. (The Wilds' weeds are solid now, systems/forage.js.)
function softSpots(map) {
  const S = me(), out = new Set(), add = (x, y) => out.add(`${x},${y}`);
  if (map === 'wilds') (S.forage || []).forEach((f) => add(f.x, f.y));
  if (map === 'farm') { Object.keys(S.soil || {}).forEach((k) => out.add(k)); (S.farmForage || []).forEach((f) => add(f.x, f.y)); }
  (S.areaForage?.[map] || []).forEach((f) => add(f.x, f.y));
  return out;
}
const SOFT_COST = 8;   // a weed or a crop row is worth a few tiles' detour, not a long way round
const solidNow = (map, [x, y]) => { const t = MAPS[map].grid[y]?.[x]; return t === undefined || SOLID.has(t); };

// Finds the path (avoid: a tile to go round if there is a way, 134f's stepping aside).
function plan(n, tile, k, here, avoid) {
  const soft = softSpots(n.map), w = MAPS[n.map].grid[0].length, cost = new Uint8Array(w * MAPS[n.map].grid.length);
  for (const s of soft) { const [x, y] = s.split(',').map(Number); if (y * w + x < cost.length) cost[y * w + x] = SOFT_COST; }
  if (avoid && avoid.ty * w + avoid.tx < cost.length) cost[avoid.ty * w + avoid.tx] = STEP_ASIDE.cost;
  const goal = openNear(n.map, tile, (x, y) => soft.has(`${x},${y}`));
  const here2 = [here.tx, here.ty], path = tilePath(n.map, here2, goal, { extra: cost, nearest: true }) || [];
  n.route = [here2, ...path]; n.routeTo = k; n.routeEnd = path.at(-1) || here2; n.routeGoalSolid = solidNow(n.map, goal);
}

// Walks a found path toward a tile on their own map. Returns true on arrival.
// v301: the path goes round what has become solid since it was found (debris, a building, something placed), round
// soft spots where it can, to the nearest reachable tile when the place cannot be reached (never a straight line
// through walls), and to the nearest open tile when an outdoor place is itself blocked.
function walkTo(n, tile, step, dt) {
  const k = `${n.map}:${tile}`, here = tileOf(n.x, n.y), r = n.route;
  let stale = false;
  if (r && r.length) { for (let i = 1; i < r.length && !stale; i++) stale = solidNow(n.map, r[i]) && !(i === r.length - 1 && n.routeGoalSolid); }
  else if (r) { const e = n.routeEnd || tile; stale = here.tx !== e[0] || here.ty !== e[1]; }
  if (n.routeTo !== k || !r || stale) plan(n, tile, k, here, null);
  // 134f: a farmer standing on the next tile: go round them, or with no way round wait a moment, then walk on
  const f = mapNow() === n.map ? playerTile() : null, head = n.route[0], on = (q) => q && f && q[0] === f.tx && q[1] === f.ty;
  if (on(head) && (here.tx !== f.tx || here.ty !== f.ty)) {
    if (n.asideAt !== `${f.tx},${f.ty}`) { n.asideAt = `${f.tx},${f.ty}`; plan(n, tile, k, here, f); }
    if (on(n.route[0]) && !standingOn(n) && (n.blockedT = (n.blockedT || 0) + dt) < STEP_ASIDE.wait) { n.moving = false; return false; }   // never queued on someone
  } else n.blockedT = 0;
  while (n.route.length) {
    if (!walk(n, n.route[0], step, dt)) return false;
    n.route.shift();
  }
  return true;
}

// Walks toward a tile on any map, through doors and over map edges. Returns true on arrival.
function travel(n, map, tile, step, dt) {
  if (n.map === map) return walkTo(n, tile, step, dt);
  const hop = nextHop(n.map, map);
  if (!hop) { place(n, map, tile); return true; }
  if (walkTo(n, hop.at, step, dt)) place(n, hop.to, hop.arrive);
  return false;
}

// v154: another neighbour standing still on this one's tile (so a walker does not stop on top of them).
function standingOn(n) {
  const t = tileOf(n.x, n.y);
  return NPCRT.some((m) => m !== n && m.visible && !m.moving && m.map === n.map && (({ tx, ty }) => tx === t.tx && ty === t.ty)(tileOf(m.x, m.y)));
}

// v151: someone you walked home is in (indoors, or out of sight at their door).
const leftFor = (id) => { const m = NPCRT.find((x) => x.id === id); return !m?.visible || m.map.startsWith('home_'); };
// v151: is a neighbour in their own cottage now (systems/nightlights.js lights its windows only then)?
// 349: one who lives over a shop (HOMES over) has no rooms to be in: they are out of sight at their door.
export const homeNow = (id) => NPCRT.some((n) => n.id === id && (n.map === homeMap(id) || (!!HOMES[id].over && n.inside && n.map === HOMES[id].map)));

// v149: walking with a friend (a `with` block, data/friends.js): keep a tile from them wherever they go, and wait at
// the block's place while they are indoors or at home.
function follow(n, b, step, dt) {
  const lead = NPCRT.find((m) => m.id === b.with);
  if (!lead?.visible || (!lead.block && !b.home)) { travel(n, b.map, b.path[0], step, dt); return; }   // v151: b.home: walking them home
  const here = tileOf(n.x, n.y), there = tileOf(lead.x, lead.y);
  if (sharing(n) && n.map === lead.map) {   // 134g: under their umbrella: beside them, not behind
    const side = [[there.tx + 1, there.ty], [there.tx - 1, there.ty]].filter((s) => !solidNow(lead.map, s)).sort((a, b) => Math.abs(a[0] - here.tx) - Math.abs(b[0] - here.tx))[0];
    if (side && Math.abs(here.ty - there.ty) + Math.abs(here.tx - there.tx) <= 4) {
      if (here.tx === side[0] && here.ty === side[1]) { n.moving = false; n.route = null; return; }
      travel(n, lead.map, side, step, dt); return;
    }
  }
  if (n.map === lead.map && Math.abs(here.tx - there.tx) + Math.abs(here.ty - there.ty) <= 1) { n.moving = false; n.route = null; return; }
  travel(n, lead.map, [there.tx, there.ty], step, dt);
}

addUpdater((dt) => {
  const t = G.S.time, hour = t / 60;
  for (const n of NPCRT) {
    let pace = paceOf(n.id, G.S.weather, hour) * paceFor(moodNow(n));   // 134e: hurrying in rain, strolling of an evening; 134i: their mood
    if (G.talking === n.id) { n.moving = false; continue; }
    const blocks = blocksOf(n);
    let b = goalOf(blocks, t, LEAD / Math.min(1, pace), n.stood);
    if (b && t > b.from && (b.stay ? n.wi <= b.path.length - 1 : n.map !== b.map)) pace = Math.max(pace, 1);   // late for it: no dawdling (a round too, until they reach its map)
    if (n.map === 'farm' && spouse() !== n.id) pace = Math.max(pace, FARM_PACE);   // 244: nobody dawdles across your farm
    const step = SPEED * dt * pace;
    if (b?.home && leftFor(b.with)) b = null;   // v151: seen them to their door: home too
    if (n.abed && !b?.bed) n.abed = null;   // 463: up
    n.block = b;   // v145: for systems/chatter.js (a festival place's mood)
    if (n.snap) settle(n, t <= START ? null : b);
    if (n.goal !== keyOf(b)) { standUp(n); Object.assign(n, { goal: keyOf(b), wi: 0, wait: 0, bench: null, resting: false, stop: null }); }
    if (n.bench && onBench(n, dt, step)) continue;   // 134f: a break on a bench
    if (n.hold > 0) { n.hold -= dt; n.moving = false; if (n.holdDir) n.dir = n.holdDir; continue; }   // 134g: stopped to chat (systems/neighbourTalk.js)
    if (n.wait > 0 && standingOn(n)) n.wait = 0;   // 134e: pausing on a round where someone has come to stand: move on
    if (n.wait > 0) { n.wait -= dt; n.moving = false; continue; }
    const h = homeOf(n), house = houseOf(n);
    if (!b) {   // home: indoors where there is an inside, else in at the door and out of sight
      if (n.wi > 0) { n.moving = false; continue; }
      if (travel(n, house || h.map, house ? h.spot : h.door, step, dt * pace)) {
        n.wi = 1; n.dir = 'down';
        if (!house) Object.assign(n, { inside: true, visible: false });
      }
      continue;
    }
    if (n.inside) Object.assign(n, { inside: false, visible: true });   // stepping out of the shop or lodge
    if (b.with) { follow(n, b, step, dt * pace); continue; }   // v149: out with a friend
    const last = b.path.length - 1;
    if (b.stay && n.wi > last) { n.moving = false; if (b.bed) n.abed = bedFor('spouse'); continue; }   // standing at their place; 463: or in bed
    if (travel(n, b.map, b.path[Math.min(n.wi, last)], step, dt * pace)) {   // the legs keep time with the pace
      if (b.stay) { n.wi++; if (n.wi > last) { n.dir = b.face || 'down'; n.stood = { key: keyOf(b), at: t }; } }
      else {   // v154: someone already stands here: walk on (v262: still moving, passing through, not stopped on them)
        const stop = stopAt(n.id, b.map, b.path[Math.min(n.wi, last)]);   // 244: what they have come here to do
        n.wi = (n.wi + 1) % b.path.length;
        const taken = standingOn(n);
        n.wait = taken ? 0 : pauseFor(n.id) * (stop ? STOP_LINGER : 1);
        n.stop = taken ? null : stop;
        if (taken) n.moving = true;
        else { if (stop) n.dir = stop.face; takeBreak(n, b); if (n.bench) n.stop = null; }   // 134f: or sit a while on a bench nearby
      }
    }
  }
});

// 134f: benches. A stop on a round may be a break on the nearest free bench (seeded, the same after a reload); they
// walk to the tile in front, sit for a while, and stand back on that tile. Not in rain or snow, nor on a bench a
// farmer or another neighbour holds.
const benchesHeld = () => new Set([...NPCRT.filter((m) => m.bench).map((m) => `${m.bench.tx},${m.bench.ty}`), ...seatsTaken().map((s) => `${s.tx},${s.ty}`)]);
function takeBreak(n, b) {
  if (b.with) return;
  n.stops = (n.stops || 0) + 1;
  const stop = `${b.from}:${n.stops}`, t = tileOf(n.x, n.y);
  // 134e: out of the rain, or out of the summer sun, under the nearest tree
  const why = MAPS[n.map]?.base ? null : coverReason(G.S.weather, dateParts(G.S.day).season, G.S.time / 60);
  if (why && coverOn(n.map).length && coverHere(n.id, G.S.day, stop, why)) {
    const c = coverNear(n.map, [t.tx, t.ty], benchesHeld());
    if (c) { n.bench = { cover: true, at: c, tx: c[0], ty: c[1], dir: 'down', sit: coverFor(n.id, G.S.day, stop) }; n.wait = 0; return; }
  }
  if (rainy() || G.S.weather === 'snow' || !benchesOn(n.map).length) return;
  if (!breakHere(n.id, G.S.day, stop)) return;
  const bench = benchNear(n.map, [t.tx, t.ty], benchesHeld());
  if (bench) { n.bench = { ...bench, sit: sitFor(n.id, G.S.day, stop) }; n.wait = 0; }
}
function onBench(n, dt, step) {
  const bn = n.bench;
  if (seatsTaken().some((s) => s.map === n.map && s.tx === bn.tx && s.ty === bn.ty)) { standUp(n); n.bench = null; return false; }   // you sat there first
  if (n.sitting || n.resting) {
    n.moving = false;
    if ((bn.sit -= dt) <= 0) { standUp(n); n.bench = null; n.resting = false; }
    return true;
  }
  if (travel(n, n.map, bn.at, step, dt)) Object.assign(n, bn.cover ? { resting: true, dir: bn.dir, moving: false } : { sitting: true, x: bn.x, y: bn.y, dir: bn.dir, moving: false });   // 134e: under a tree they stand
  return true;
}
function standUp(n) {
  if (!n.sitting) return;
  n.sitting = false;
  place(n, n.map, n.bench.at);
}

addStanders((map) => NPCRT.filter((n) => n.visible && !n.abed && n.map === map));   // 433
export function npcAt(tx, ty) {
  return NPCRT.find((n) => { if (!n.visible || n.abed || n.map !== mapNow()) return false; const t = tileOf(n.x, n.y); return t.tx === tx && t.ty === ty; }) || null;
}

// 183f: who is drawn at a world point (a tap): a person is two tiles tall, so a tap on their head, in the tile over
// their feet, picks them too. Their body's box: PICK.w either side of their x, from their feet up PICK.h; the
// front-most (lowest) of any that overlap.
const PICK = { w: 7, h: 26 };
export function personAt(x, y) {
  let best = null;
  for (const n of NPCRT) {
    if (!n.visible || n.abed || n.map !== mapNow() || Math.abs(x - n.x) > PICK.w || y > n.y || y < n.y - PICK.h) continue;
    if (!best || n.y > best.y) best = n;
  }
  return best;
}

addInteraction(USE.neighbour, (ctx) => { if (tendsSoil(ctx)) return false; const { tx, ty } = ctx;
  const n = npcAt(tx, ty);
  if (!n) return false;
  startTalk(n);
  return true;
});

function applyReward(n) {
  const st = G.S.npcs[n.id], rw = n.def.reward;
  if (!rw || st.reward || hearts(st) < 3) return '';
  st.reward = true;
  if (rw.kind === 'seeds') G.S.seeds[rw.crop] += rw.amount;
  if (rw.kind === 'waterBonus') { G.S.waterBonus += rw.amount; recalcStats(); G.S.water = G.S.maxw; }
  changed();
  return rw.text;
}

// Friendship from outside a conversation (quest deliveries). The 3-heart reward still waits for a talk or gift.
export function addPoints(id, pts) {
  if (!G.S.npcs[id]) return;
  gain(id, pts);
  changed();
}

// 247: the meeting a neighbour is at now, with the other one there too (data/meetings.js).
export const meetingOf = (n) => meetingNow(n.id, { day: G.S.day, time: G.S.time, npcs: NPCRT, tile: (q) => tileOf(q.x, q.y) });

const chats = {};   // v295: id -> { day, n }, talks so far today
export function startTalk(n) {
  const st = G.S.npcs[n.id], d = n.def, fest = festival() || gathering();
  G.talking = n.id;
  const stop = atStop(n), meet = meetingOf(n);   // 244, 247
  if (!n.sitting) n.dir = OPPOSITE[me().dir];   // 134f: on a bench they stay facing its way
  let extra = '';
  const met = st.talked > 0 || st.pts > 0;   // 134h: no questions at a first meeting
  const mood = moodNow(n), voice = voiceFor(mood);   // 134i
  if (st.talked !== G.S.day) {
    emote(n.id, !st.talked && !st.pts ? 'surprise' : helloFor(mood));   // v124: the day's first hello; surprise on first meeting
    st.talked = G.S.day; gain(n.id, TALK_POINTS * (fest || buff('talk') ? 2 : 1));   // festival talks count double (v110: and with the hearth's blessing)
    extra = applyReward(n); changed();
    emit('npc:greeted', { id: n.id, hearts: hearts(st) });   // 138d: the day's first hello (systems/restore.js)
  }
  const h = hearts(st), scene = pendingScene(n);
  if (scene) { emit(HEART_STAGED.includes(n.id) && HOMES[n.id]?.door ? 'heart:stage' : 'ui:scene', { npc: n, ...scene, extra }); return; }   // v245: staged at their door
  // v295: how many times you have talked today before this one (not saved: a new visit starts the count again)
  const c = chats[n.id]?.day === G.S.day ? chats[n.id] : (chats[n.id] = { day: G.S.day, n: 0 }), nth = c.n++;
  const lately = saidLately(st), fits = suits(st);   // 244
  // v51, v52, 460: what they say as your partner or your spouse, in about half your talks (137a: the house you share); in the
  // rest they are still the friend they were, with everything a friend talks about
  const close = nth < 2 && !isBirthday(d) ? (st.married && !nth && spouseHomeLine(d, G.S, G.S.day, yesterday(), lately)) || partnerLine(d, G.S, G.S.day, nth, lately) : null;
  // v146 the weather, v152 what is going on (systems/topics.js), on the day's first talk
  const topic = !close && !nth && topicFor(d, { day: G.S.day, date: today(), weather: G.S.weather, tomorrow: festivalOn(dateParts(G.S.day + 1)), npcs: NPCS, news: yesterday(), map: st.married ? null : n.map, valley: valleyTalk(), animals: talkedOfAnimals(), you: G.S.profile, stories: talkOfStories(d.id, G.S.npcs), lately });   // 143; 147 animals; 180g you
  const own = close || (nth >= 2 && againLine(d, G.S.day, nth, fits)) || ownLine(d, tierFor(d, h), G.S.day, nth, nth >= 2 ? undefined : lately, fits);   // v295: their own pool, dealt so nothing repeats for weeks
  const festLine = !nth && fest?.lines?.[d.id];
  // 134h: on the day's first talk, an answer they remember, or a question, and something they notice about you
  const you = !nth ? youNow(me(), d.id) : null, asked = G.S.talks.asked;
  const later = you && !festLine && laterFor(d, asked, G.S.day, you);
  const first = you && mood.first ? `${mood.line} ` : '';   // 134i follow-up: ill or run off their feet in a cold snap, they say so first
  if (later) { asked[d.id][later.q].told = true; changed(); emit('ui:talk', { npc: n, text: first + later.line, extra, mood: voice }); return; }
  const seen = you && noticeFor(d, G.S.day, you), felt = you && !first && !seen && !festLine && saysMood(d, G.S.day, mood);   // 134i: how they are, when nothing else leads
  // 244: the next part of their own story, 248: or your part in it (systems/stories.js), when nothing else is on their mind, or on a second talk;
  // then what they are doing at this stop of their round (data/stops.js), once a day.
  const story = you || nth === 1 ? !festLine && !topic && !(close && !nth) && storyToday(d.id, st, h, G.S.day, G.S) : null;
  if (story) { story.tell(); markSaid(st, story.line); changed(); emit('ui:talk', { npc: n, text: first + story.line, extra, mood: voice }); return; }
  const here = stop && !c.stop && !topic && !festLine && !close && (nth === 1 || (!nth && pick(G.S.day, d.seed, 31) < STOP_SAYS)) ? unsaid(stop.say, lately, pick(G.S.day, d.seed, 32)) : null;
  if (here) c.stop = true;
  // or, on a second talk, something about where they are (data/placeTalk.js)
  const about = nth === 1 && !here && !close && pick(G.S.day, d.seed, 35) < PLACE_TALK_CHANCE ? unsaid(PLACE_TALK[d.id]?.[n.map], lately, pick(G.S.day, d.seed, 36)) : null;
  const lead = first + (seen ? `${seen.line} ` : felt ? `${mood.line} ` : '');
  if (seen?.kind === 'dressed') G.S.talks.wore.seen.push(d.id);
  const q = you && met && !close && !st.married && !festLine && !topic && !here && !meet && questionFor(d, asked, G.S.day);
  if (q) { emit('ui:talk', { npc: n, text: lead + askOf(QUESTIONS[q], d.id), extra, question: { id: q, replies: QUESTIONS[q].replies.map((r) => r.label) }, mood: voice }); return; }
  // 247: talked to in the middle of a meeting, what they say about it, once a day: before anything else on a second talk
  const aside = meet && !c.meet && !festLine && !close && (nth === 1 || (!nth && !topic)) ? meet.aside[d.id] : null;
  if (aside) c.meet = true;
  const line = festLine || topic || aside || here || about || own;
  if (line) markSaid(st, line);
  emit('ui:talk', { npc: n, text: lead + line, extra, mood: voice });
}

// 134h: your reply to a neighbour's question (data/conversations.js): remembered, a little heart up or down by its
// tone, and their answer back.
export function answerQuestion(n, q, i) {
  const r = QUESTIONS[q]?.replies[i];
  if (!r) return;
  const pts = TONE_POINTS[r.tone] || 0;
  remember(me(), n.id, q, i);
  if (pts) { gain(n.id, pts); emote(n.id, pts > 0 ? 'happy' : 'frown'); }
  changed();
  emit('ui:talk', { npc: n, text: replyOf(r, n.id), mood: pts > 0 ? 'happy' : pts < 0 ? 'glum' : null });
}

// The first heart scene reached and not yet seen, if any.
function pendingScene(n) {
  const st = G.S.npcs[n.id], seen = st.scenes || [];
  const at = SCENE_HEARTS.find((h) => hearts(st) >= h && !seen.includes(h) && SCENES[n.id]?.[h] && (!SCENES[n.id][h].dating || st.dating) && (!SCENES[n.id][h].married || st.married));
  return at ? { at, scene: SCENES[n.id][at] } : null;
}

// Plays out a scene choice: marks it seen, adds its points, returns the reply text.
export function chooseScene(n, at, i) {
  const st = G.S.npcs[n.id], choice = SCENES[n.id][at].choices[i];
  st.scenes = [...(st.scenes || []), at];
  gain(n.id, choice.pts);
  changed();
  return choice.reply;
}

export function giftOptions(n) {
  const st = G.S.npcs[n.id];
  return st.gifted === G.S.day ? [] : Object.keys(G.S.bag).filter((k) => G.S.bag[k] > 0);
}

// 462: one promise at a time. promised: engaged or married (a roommate is neither). alone: everybody else you were seeing is
// your friend again, as close as a friend can be, from the moment somebody says yes to the pendant; their names.
export const promised = (S) => !!(S.wedding && !S.wedding.roommate) || !!(S.spouse && !S.roommate);
export const seeing = (S, but = null) => CANDIDATES.filter((id) => id !== but && id !== S.spouse && S.npcs[id]?.dating);
function alone(S, id) {
  const were = seeing(S, id);
  for (const o of were) { const st = S.npcs[o]; st.dating = false; st.pts = Math.min(st.pts, HEART_CAP); }
  return were.map((o) => NPCS.find((d) => d.id === o).name);
}
export const andList = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0] || '');

// v51: the bouquet. A candidate at 8 hearts or more starts dating you; anyone else hands it back.
function giveBouquet(n) {
  const st = G.S.npcs[n.id], d = n.def;
  let text;
  if (!isCandidate(n.id)) text = NOT_FOR_ME.bouquet[bearing(n.id).manner];
  else if (st.dating) text = ANSWERS[n.id].again;
  else if (promised(G.S)) text = ANSWERS[n.id].taken;   // 462
  else if (hearts(st) < BOUQUET.hearts) text = ANSWERS[n.id].early;
  else {
    G.S.bag.bouquet--; st.dating = true; emote(n.id, 'love');
    text = ANSWERS[n.id].yes;
    changed();
  }
  emit('ui:talk', { npc: n, text, extra: st.dating ? `You are dating ${d.name}.` : '' });
}

// v52: the pendant. A partner at 10 hearts says yes once the farmhouse has its first upgrade; the wedding is in
// three days (systems/marriage.js).
function givePendant(n) {
  const S = me(), st = S.npcs[n.id];
  let text, extra = '';
  if (S.spouse || S.wedding) text = 'A pendant? You are already spoken for. Keep it.';
  else if (!st.dating) text = NOT_FOR_ME.pendant[bearing(n.id).manner];
  else if (hearts(st) < PENDANT.hearts) text = ANSWERS[n.id].notYet;
  else if ((S.upgrades.house || 0) < PENDANT.houseTier) text = ANSWERS[n.id].noRoom;
  else {
    S.bag.pendant--; S.wedding = { id: n.id, day: weddingDay(S.day) }; emote(n.id, 'love');
    text = ANSWERS[n.id].marry;
    extra = `The wedding is on ${dateOf(S.wedding.day)}, ${inDays(S.wedding.day - S.day)}.`;
    const were = alone(S, n.id);
    if (were.length) extra += ` You and ${andList(were)} are friends again.`;
    changed();
  }
  emit('ui:talk', { npc: n, text, extra });
}

// v53: the shadow lantern: the Lamplighter moves in as your roommate in three days.
function giveLantern(n) {
  const S = me(), st = S.npcs[n.id];
  let text, extra = '';
  if (n.id !== 'lamp') text = 'A dark lantern? It is not meant for me.';
  else if (S.spouse || S.wedding) text = 'You already share your home. Thank you, though.';
  else if (hearts(st) < 10) text = 'Not yet. But perhaps, one day.';
  else {
    S.bag.shadowlantern--; S.wedding = { id: n.id, day: weddingDay(S.day), roommate: true };
    text = 'You would share your home? With me? ...Yes. I would like that very much.';
    extra = `The Lamplighter moves in on ${dateOf(S.wedding.day)}, ${inDays(S.wedding.day - S.day)}.`;
    changed();
  }
  emit('ui:talk', { npc: n, text, extra });
}

// v128: a system can answer a gift before the usual taste reaction: fn(npcId, item) returns { text, extra } or null.
// A hook rather than an import, so systems/npcs.js does not load the systems that answer.
const giftHooks = [];
export const addGiftHook = (fn) => giftHooks.push(fn);

export function giveGift(n, item) {
  const st = G.S.npcs[n.id], d = n.def;
  if (item === 'bouquet') { giveBouquet(n); return; }
  if (item === 'pendant') { givePendant(n); return; }
  if (item === 'shadowlantern') { giveLantern(n); return; }
  for (const hook of giftHooks) {   // v128: gifts another system answers first (Bram's starstone, systems/reckoning.js)
    const said = hook(n.id, item);
    if (said) { changed(); emit('ui:talk', { npc: n, text: said.text, extra: said.extra || '' }); return; }
  }
  // v52: a gift to another candidate makes your spouse jealous
  if (spouse() && spouse() !== n.id && isCandidate(n.id)) gain(spouse(), -JEALOUSY);
  G.S.bag[item]--; st.gifted = G.S.day;
  // v51: giving a gift to one partner while dating others upsets the others
  if (st.dating) for (const id of CANDIDATES) if (id !== n.id && dating(id)) gain(id, -JEALOUSY);
  const taste = giftTier(d, item), bday = isBirthday(d), helped = helpStory(d.id, st, item);
  const kind = helped && GIFT_POINTS[taste] < GIFT_POINTS.liked ? 'liked' : taste;   // 248: what their story was missing (data/storyTurns.js) is never a bad gift
  if (GIFT_EMOTE[kind]) emote(n.id, GIFT_EMOTE[kind]);   // v124: delight, a frown or worse
  emit('gift:given', { id: n.id, item, kind });   // 180h: your face falls at a hated one (systems/faces.js)
  gain(n.id, GIFT_POINTS[kind] * (bday ? BIRTHDAY_MULT : 1));
  st.known = { ...(st.known || {}), [item]: taste };   // v48: shown in the social menu
  const extra = [applyReward(n), keep(n.id, item, kind)].filter(Boolean).join(' ');   // 232: a loved one goes on their shelf
  changed();
  const name = ITEMS[item].name.toLowerCase(), an = /^[aeiou]/.test(name);
  const said = helped || d.react[kind].replace(/\b([Aa]) \{item\}/g, (_, a) => `${an ? `${a}n` : a} ${name}`).replace('{item}', name);   // v48: a/an
  const mood = GIFT_POINTS[kind] > 0 ? 'happy' : GIFT_POINTS[kind] < 0 ? 'glum' : null;   // 134b: heard in their voice
  emit('ui:talk', { npc: n, text: bday && GIFT_POINTS[kind] > 0 ? `${d.react.birthday} ${said}` : said, extra, mood });
}

// v50: today's outfit, the season's over the base look. 134c: the wardrobe (systems/wardrobe.js): seasons, days off, festivals.
// 134d: and the weather, while they are out under the sky (n: where they are; found from def when not given).
const outside = (n) => !!n && n.visible && underSky(n.map);
export function lookOf(def, n = NPCRT.find((r) => r.id === def.id), busy = false) {
  return dressFor(def, G.S.day, { weather: G.S.weather, outside: outside(n) && !sharing(n), busy });   // 134g: under a friend's umbrella
}

// 134j: what they do on their block now: the watering can on a dry morning (systems/villageWeather.js), else their own.
// 134k: exported, so the week test checks the prop each neighbour really holds.
export const doingNow = (n) => wateringFor(n.id, n.block, { season: today().season, weather: G.S.weather, last: G.S.lastWeather, time: G.S.time }) || (atStop(n)?.does ? { does: n.stop.does } : doingFor(n.id, n.block));
// v115: neighbours standing still blink, each on their own beat (from their place in the list, so nothing is saved).
const blinks = (n, i) => !n.moving && (performance.now() / 1000 + i * 1.37) % (MOTION.blink[0] + (i % 5) * 0.6) < MOTION.blinkFor;

// 307: gathered only in or near view (their bubbles, umbrellas and shadows reach a few tiles).
const nearView = (n) => inSight(n.x - 4 * T, n.y - 4 * T, n.x + 4 * T, n.y + 5 * T);
addEntities(() => NPCRT.filter((n) => n.visible && n.map === mapNow() && !G.cut?.actors[n.id] && nearView(n)).map((n) => ({   // v240: not while they act in a cutscene
  y: n.abed ? bedDepth(n.abed) : n.y,
  shadow: n.sitting || n.abed ? null : casterOf(n.def.pal?.small ? 'child' : 'person', n.x, n.y),
  draw: (c) => {
    if (n.abed) return drawInBed(c, n.abed, lookOf(n.def, n));   // 463
    const e = emoteOf(n.id), g = gestureOffset(e), x = n.x + g.x, y = n.y + g.y, i = NPCRT.indexOf(n);
    const does = doingNow(n);   // v147: what they are doing here (data/doings.js), while they stop
    const doing = does && (does.carry || !n.moving) ? { moving: n.moving, walkT: n.walkT } : null;
    const busy = !!doing && HELD_DOING_KINDS.includes(does.does), look = lookOf(n.def, n, busy), wind = lean(n.x), t = performance.now() / 1000;
    if (n.sitting) {   // 134f: on a bench
      const face = e && EMOTE_FACE[e.kind];   // 180l: the emote's face on a bench too
      drawSeatedPerson(c, x, y, n.dir, ownMouth(look, face && e), wind, !face && blinks(n, i));
      if (face) drawFace(c, x, y + SEATED_HEAD, n.dir, look, face, e.k);
      if (breathes(G.S.day, outside(n))) drawBreath(c, x, y + 2, n.dir, look, t, i);
    } else {
      // 134f: turned to a farmer close by, or an idle (render/bodyLanguage.js); not while at a doing. A wave turns them
      // to face you or away (the sheet's wave pose has no side view). What the arms do, first that applies: an umbrella,
      // a hand on the hat in the wind, a wave, an idle's pose (render/sprites.js draws the sheet's pose frame).
      const meTile = playerTile(), here = tileOf(n.x, n.y), turn = !doing && !n.moving && G.talking !== n.id && nearToTurn(here, meTile) ? faceToward(here, meTile) : null;
      const idle = !doing && !e ? idleOf(n.id) : null, pose = idle && !(turn && idle.kind === 'look') ? idlePose(idle.kind, idle.k, turn || n.dir) : { dir: turn || n.dir, dx: 0, act: null };
      const held = holdsHat(look, wind, busy), waving = e?.kind === 'wave' && !n.moving && !busy;
      const dir = waving && (pose.dir === 'left' || pose.dir === 'right') ? 'down' : pose.dir, px = x + pose.dx;
      const act = look.umbrella ? 'umbrella' : held ? 'hathold' : waving ? waveAct(e.k) : pose.act;
      // still but alive (follow-up to 134f): breathing, and the weight from foot to foot, the head and shoulders only
      const free = !n.moving && !doing && act === pose.act, body = free ? standing(pose, leanOf(n.id), breathOf(i, t)) : {};
      const head = headShift(look, body), hx = px + head.x, hy = y + head.y;
      if (doing) drawDoing(c, x, y, dir, does.does, undefined, look, { ...doing, layer: 'behind' });   // 134a: held, facing away
      const f = look.umbrella && NPCRT.find((m) => m !== n && m.visible && m.map === n.map && m.block?.with === n.id && sharing(m) && Math.abs(m.x - n.x) <= 20 && Math.abs(m.y - n.y) <= 20);   // 134g: held over a friend walking with them too
      const brolly = look.umbrella && { wind, t, seed: i, toward: f ? [f.x - n.x, f.y - n.y] : null, moving: n.moving, walkT: n.walkT };
      if (brolly) drawUmbrella(c, px, y, dir, look, { ...brolly, part: 'shaft' });   // 183f: behind the head
      const face = e && EMOTE_FACE[e.kind];   // 180h: the face goes with the emote
      drawPerson(c, px, y, dir, n.moving, n.walkT, ownMouth(look, face && e, act === pose.act ? idle : null), wind, { act, ...body });
      if (face) drawFace(c, hx, hy, dir, look, face, e.k);
      else if (blinks(n, i)) drawBlink(c, hx, hy, dir, look);
      if (doing) drawDoing(c, x, y, dir, does.does, undefined, look, doing);
      if (idle && act === pose.act) drawIdle(c, hx, hy, dir, look, idle.kind, idle.k);
      if (breathes(G.S.day, outside(n))) drawBreath(c, hx, hy, dir, look, t, i);   // 134d: the weather on them
      if (n.moving && KIDS.includes(n.id) && rainy() && outside(n)) { const k = (t + i * 0.37) % SPLASH.every; if (k < SPLASH.for) drawSplash(c, px, y, k / SPLASH.for); }   // 134e: puddles
      if (brolly) drawUmbrella(c, px, y, dir, look, { ...brolly, part: 'top' });
    }
    const lift = look.umbrella && !n.sitting ? UMBRELLA_LIFT : 0;   // over the canopy, not inside it
    if (e) drawEmote(c, x, y, e.kind, e.k, look, lift);   // v124
    else if (G.S.npcs[n.id].talked !== G.S.day && G.talking !== n.id) drawBubble(c, n.x, n.y, lift);
  },
})));

// v124: a neighbour standing out in the rain sighs now and then (its own rolls, so the game's are untouched).
// 134i: and anyone on your map shows their mood now and then (data/moods.js MOODS emote, every).
const sighRoll = rng(0x51a4), moodRoll = rng(0x3009);
addUpdater((dt) => {
  const wet = SIGH.weathers.includes(G.S.weather);
  for (const n of NPCRT) {
    if (!n.visible || n.map !== mapNow() || G.talking === n.id || emoteOf(n.id) || G.cut) continue;
    const m = MAPS[n.map], k = MOODS[moodNow(n).kind];
    if (wet && !n.moving && m && !m.base && sighRoll() < dt / SIGH.every) emote(n.id, 'sigh');
    else if (k.emote && !n.moving && moodRoll() < dt / k.every) emote(n.id, k.emote);
  }
});

// What a neighbour standing here feels, for their idles (systems/bodyLanguage.js idlesFor): the cold or snow out of
// doors, a hot summer afternoon, and tired (a yawn at any hour).
function feltBy(n) {
  const out = underSky(n.map), season = today().season, time = G.S.time, kind = moodNow(n).kind;
  return {
    cold: out && cold(season, G.S.weather, time), snow: out && G.S.weather === 'snow',
    hot: out && season === 'Summer' && G.S.weather === 'sun' && time >= HOT.from * 60 && time < HOT.to * 60,
    tired: kind === 'tired' || kind === 'ill',
  };
}

// 134f: idles while standing still, and a wave the first time each day a neighbour you know sees you (systems/bodyLanguage.js).
addUpdater((dt) => {
  const hour = G.S.time / 60, meTile = playerTile();
  for (const n of NPCRT) {
    const here = n.visible && n.map === mapNow() && !G.cut;
    tickIdle(n.id, here && !n.moving && !n.sitting && G.talking !== n.id && !emoteOf(n.id) && !doingNow(n), dt, hour, here ? feltBy(n) : {});
    if (!here || G.talking === n.id || emoteOf(n.id)) continue;
    const st = G.S.npcs[n.id];
    if (shouldWave(n.id, G.S.day, st.pts > 0 || st.talked > 0, nearToWave(tileOf(n.x, n.y), meTile), st.talked === G.S.day)) emote(n.id, 'wave');
  }
});

addPrompt(USE.neighbour, (ctx) => { if (tendsSoil(ctx)) return null; const { tx, ty } = ctx; const n = npcAt(tx, ty); return n ? `Talk to ${n.def.name}` : null; });   // v112: the HUD's prompt
