// v380 (roadmap 121d): the registry of floor types. Each type (data/floors.js FLOORS has its numbers and words) is one
// module in systems/floortypes/ that calls defineFloor(key, impl); the engine (systems/floors.js) calls into it.
// impl, every part optional:
//   layout({ g, spots, roll })  place the type's pieces once the floor is built (spots: systems/floorKit.js walkable)
//   onFloor(event)              after the floor's creatures come (mine:floor)
//   update(dt)                  every frame while you are on the floor
//   onSlain(event), onFish(event), onCleared()   a creature fell, a fish was landed, a busy floor was cleared
//   tiles: { [tile]: { use(ctx), prompt(ctx) } }   what Use does on the type's own tiles, and the HUD's prompt for it
//   ready()                     whether its way down is in place (a type with its own way down: data/floors.js own);
//                               when false after the floor is laid out, the engine opens a plain way down instead
//   goal()                      the HUD's goal line while you are on it (data/floors.js goal by default)
//   openGoal                    true: its goal stays up once the ladders show (a race, a cursed chest)
//   icon(c, x, y)               its mark on the sign over a ladder that leads to it
const TYPES = {};
export function defineFloor(key, impl) { TYPES[key] = { key, ...impl }; }
export const floorType = (key) => (key && TYPES[key]) || null;
export const floorTypes = () => TYPES;
