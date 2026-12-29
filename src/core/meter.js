// 365: how fast the game really runs on this device, over the last few seconds of play: the numbers behind the speed
// readout (ui/speedReadout.js). main.js notes every frame drawn in play; a dialog or the menu is a rest, no slow frame.
export const SPAN = 5000;   // ms looked back on
const KEEP = 600;   // frames held: more than SPAN at 100 a second (core/pace.js draws no more)

export function meter() {
  const gaps = new Float64Array(KEEP), work = new Float64Array(KEEP);
  let n = 0, last = null;
  return {
    // A frame drawn at t (ms), its script taking ms.
    note(t, ms) {
      if (last !== null) { gaps[n % KEEP] = t - last; work[n % KEEP] = ms; n++; }
      last = t;
    },
    rest() { last = null; },
    // { fps, script (the middle frame's, ms), slowest (the longest time between two frames, ms) }, or null before the first.
    read() {
      const ms = [];
      let sum = 0, slowest = 0;
      for (let i = n - 1; i >= 0 && i >= n - KEEP && sum < SPAN; i--) {
        const gap = gaps[i % KEEP];
        sum += gap; slowest = Math.max(slowest, gap); ms.push(work[i % KEEP]);
      }
      if (!ms.length || !sum) return null;
      return { fps: ms.length * 1000 / sum, script: ms.sort((a, b) => a - b)[ms.length >> 1], slowest };
    },
  };
}
export const speed = meter();   // the game's own (main.js)
