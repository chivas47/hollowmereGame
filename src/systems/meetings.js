// 247: neighbours who meet on purpose (data/meetings.js): who is due where today, whether it is on, and which of their
// conversations it is this time. systems/npcs.js walks them there, systems/neighbourTalk.js has them talk.
import { MEETINGS, MEETING } from '../data/meetings.js';
import { OUTDOORS, visit, staysOut } from '../data/schedules.js';

const H = 60;
export const partnerIn = (m, id) => (m.a === id ? m.b : m.a);
export const meetingsOn = (id, day) => MEETINGS.filter((m) => (m.a === id || m.b === id) && m.days.includes((day - 1) % 7));

// Is it on? away: id => can they not come today (ill, married to you, called out)? wet: rain or a storm, when only those
// who go out in it anyway meet outdoors. If one cannot come the other is not left standing there.
export const isOn = (m, { away = () => false, wet = false } = {}) => !away(m.a) && !away(m.b) && !(wet && OUTDOORS.has(m.map) && !(staysOut(m.a) && staysOut(m.b)));

// Their day with today's meetings in it. stop: they wait for each other to the end of it.
export function withMeetings(id, day, blocks, how) {
  for (const m of meetingsOn(id, day)) {
    if (!m.at[id] || !isOn(m, how)) continue;
    const from = m.from * H, [late, early] = MEETING.lead;
    // nobody shuts a shop to be early, nor skips what they had only just come out to do
    const room = blocks.filter((b) => b.from < from && b.to > from - early).map((b) => (OUTDOORS.has(b.map) ? from - b.from - late : from - b.to + late));
    const lead = Math.max(late, Math.min(early, ...room));
    blocks = visit(blocks, { from, to: m.to * H, map: m.map, path: [m.at[id]], stay: true, face: 'down', lead, stop: Infinity, meet: m.id });
  }
  return blocks;
}

// The meeting these two are at now: both there, standing still, near each other. npcs: the neighbours as they are
// (systems/npcs.js NPCRT); tile: where one of them stands.
export function meetingNow(id, { day, time, npcs, tile }) {
  for (const m of meetingsOn(id, day)) {
    if (time < m.from * H || time >= m.to * H) continue;
    const [a, b] = [m.a, m.b].map((x) => npcs.find((n) => n.id === x));
    if (![a, b].every((n) => n?.visible && n.map === m.map && !n.moving)) continue;
    const p = tile(a), q = tile(b);
    if (Math.max(Math.abs(p.tx - q.tx), Math.abs(p.ty - q.ty)) <= MEETING.reach) return m;
  }
  return null;
}

// Which conversation it is: in turn, meeting after meeting, so none comes back until the rest have been had.
export function talkFor(m, day) {
  const n = Math.floor((day - 1) / 7) * m.days.length + m.days.indexOf((day - 1) % 7);
  return m.talks[n % m.talks.length];
}
export const lineTime = (line) => MEETING.line[0] + MEETING.line[1] * line.length;
