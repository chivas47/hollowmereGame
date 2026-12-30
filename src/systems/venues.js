// v98: buildings you walk into. Their door (any tile of the building) takes you inside when it is open, or says why
// not; inside, the counter (the coop's and barn's hoppers) opens the dialog the door used to. Floor plans are in
// data/venues.js and are drawn like the cottages; this module also draws every floor plan's pieces (cottages too)
// and gives each its line when you look at it.
import { G, mapNow, me } from '../core/game.js';
import { T } from '../core/constants.js';
import { on, emit, changed, notify } from '../core/events.js';
import { addInteraction, addLayer, addEntities, addPrompt } from '../core/registry.js';
import { USE } from '../data/useOrder.js';
import { fmtTime } from '../core/time.js';
import { MAPS } from '../data/maps.js';
import { NPCS } from '../data/npcs.js';
import { VENUES, venueMap, venueFront, venueDoor } from '../data/venues.js';
import { PIECES, piecesOf, planOf, doorOf, inView } from '../data/interiors.js';
import { HALL } from '../data/family.js';
import { THEATRE } from '../data/theatre.js';
import { LODGE } from '../data/guild.js';
import { shelfWords } from './keepsakes.js';
import { drawPiece, drawRug } from '../render/interiors.js';
import { drawPerson } from '../render/sprites.js';
import { closedWhy } from './town.js';
import { festivalToday } from './festivals.js';
import { theatreOpen } from './theatre.js';
import { lodgeOpen } from './guild.js';
import { placePlayer, playerTile } from './world.js';
import { casterOf } from './castshadows.js';   // roadmap 179: the shadow under it
import { An } from '../core/format.js';

// Why a building is shut right now, or null. The same hours and notes its door gave before it had an inside.
const SHOP = (k) => () => closedWhy(k);
const SHUT = {
  store: SHOP('store'), smithy: SHOP('smithy'), carpenter: SHOP('carpenter'), tavern: SHOP('tavern'),
  clinic: SHOP('clinic'), museum: SHOP('museum'), ranch: SHOP('ranch'),
  hall: () => (G.S.time < HALL.open || G.S.time >= HALL.close ? `The ${HALL.name.toLowerCase()} is open ${fmtTime(HALL.open)} to ${fmtTime(HALL.close)}.` : null),
  theatre: () => (festivalToday() ? `${THEATRE.name} is shut for the festival.` : theatreOpen() ? null : `${THEATRE.name} is open ${fmtTime(THEATRE.open)} to ${fmtTime(THEATRE.close)}.`),
  lodge: () => (lodgeOpen() ? null : `The lodge door is barred. A note: "Gone below. Come and see me once you have been down the Hollow. ${LODGE.keeper}"`),
};
export const venueShut = (id) => SHUT[id]?.() || null;

function setExit(id, at) {
  const V = VENUES[id], f = at || venueFront(V, MAPS[V.map].grid);
  if (f) MAPS[venueMap(id)].exits = { [doorOf(id).door.join()]: { to: V.map, x: f[0], y: f[1], dir: V.dir || 'down' } };
}
// Every way out has somewhere to go, even for a game saved (or a faint) inside.
on('game:loaded', () => Object.keys(VENUES).forEach((id) => setExit(id)));
on('world:changed', (ids) => {   // 369: of the maps named only, on either side of the door: a night names a dozen, and each looked through every building's map
  const on = ids == null ? null : new Set([].concat(ids));
  for (const [id, V] of Object.entries(VENUES)) if (!on || on.has(V.map) || on.has(venueMap(id))) setExit(id);
});

// The building whose door this tile is, by id.
// 170: only the door tile itself (data/venues.js venueDoor); the rest of the building is wall, behind it and beside it.
const venueAt = (mapId, tile, tx, ty) => Object.keys(VENUES).find((id) => {
  const V = VENUES[id];
  if (V.map !== mapId || !V.tiles.includes(tile)) return false;
  const d = venueDoor(V, MAPS[mapId].grid);
  return d && d[0] === tx && d[1] === ty;
}) || null;

// USE.ownUse: above the band for things you open, so the door wins over anything else on the building's tiles.
addInteraction(USE.ownUse, ({ tx, ty, tile, mapId }) => {
  const id = venueAt(mapId, tile, tx, ty);
  if (!id) return false;
  const why = venueShut(id);
  if (why) { notify(why); return true; }
  const V = VENUES[id], map = venueMap(id), { entry } = doorOf(id), back = playerTile();
  setExit(id, [back.tx, back.ty]);   // out where you came in
  placePlayer(map, entry[0], entry[1], 'up');
  G.swing = null;
  emit('map:changed', map);
  notify(V.name);
  emit('venue:entered', id);   // v358: through the door on foot (systems/cutscene.js first visits)
  changed();
  return true;
});

// The counter: the dialog, if they are still open.
addInteraction(USE.fixture, ({ tx, ty, mapId }) => {
  const id = MAPS[mapId]?.venue;
  if (!id) return false;
  const p = piecesOf(id).find((q) => q.opens && tx >= q.x && tx < q.x + q.w && ty >= q.y && ty < q.y + q.h);
  if (!p) return false;
  const why = venueShut(id);
  if (why) { notify(why); return true; }
  emit(VENUES[id].ui);
  return true;
});

// Looking at things in any floor plan (cottages and buildings): its own line, or what it is.
const ownerName = (id) => NPCS.find((d) => d.id === id)?.name;
addInteraction(USE.furnishing, ({ tx, ty, mapId }) => {
  const id = MAPS[mapId]?.plan;
  if (!id) return false;
  const [p, ...above] = inView(id, tx, ty, me().dir === 'up');   // 229: and the pictures over it
  if (!p || (p.k === 'attendant' && venueShut(id))) return false;
  const who = ownerName(id), name = PIECES[p.k].name;
  if (p.by) notify(shelfWords(p.by));   // 232
  else if (p.note) notify(p.note);
  else if (p.k === 'bed' && who) notify(`${who}'s bed. Best leave it made.`);
  else notify(who ? `${who}'s ${name}.` : `${An(name)}.`);
  for (const q of above) notify(q.by ? shelfWords(q.by) : q.note);
  return true;
});

// Rugs, things on the floor and things on the walls under everyone; furniture sorted with the people in the room.
// Staff who are not villagers (the curator, the clerk) stand behind their counters while the building is open.
const piecesHere = () => {
  const id = MAPS[mapNow()]?.plan;
  if (!id) return [];
  const shut = MAPS[mapNow()].venue && venueShut(id);
  return piecesOf(id).filter((p) => !(p.k === 'attendant' && shut));
};
addLayer(9, (c) => {
  const id = MAPS[mapNow()]?.plan;
  if (!id) return;
  for (const rug of planOf(id).rugs) drawRug(c, rug);
  for (const p of piecesHere()) if (p.walk || p.wall) drawPiece(c, p);
});
addEntities(() => piecesHere().filter((p) => !p.walk && !p.wall).map((p) => ({
  y: (p.y + p.h) * T - 3,
  shadow: p.k === 'attendant' ? casterOf('person', p.x * T + 8, p.y * T + 12) : null,
  draw: (c) => (p.k === 'attendant' ? drawPerson(c, p.x * T + 8, p.y * T + 12, p.dir || 'down', false, 0, p.pal) : drawPiece(c, p)),
})));

// v112: the HUD's prompts for doors and counters.
addPrompt(USE.ownUse, ({ tx, ty, tile, mapId }) => { const id = venueAt(mapId, tile, tx, ty); return id ? `Enter ${VENUES[id].name}` : null; });
addPrompt(USE.fixture, ({ tx, ty, mapId }) => {
  const id = MAPS[mapId]?.venue;
  return id && piecesOf(id).some((q) => q.opens && tx >= q.x && tx < q.x + q.w && ty >= q.y && ty < q.y + q.h) ? 'Ask at the counter' : null;
});
