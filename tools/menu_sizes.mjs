// Menu sizes (319): opens the Bag, Crafting, Journal, Neighbours and the menu, every tab of each, at the screen sizes
// people play at, and prints each card's size and how far it scrolls. It fails (exit 1) when:
//   - a menu changes size from one tab to the next (a tab press must not move the tabs or the Close button);
//   - the Gear tab scrolls, or a slot, a piece in the gear bag, or the shown piece's name or button is out of sight.
// A long piece's own lines may scroll inside its card on a small screen; that is not a problem.
//
//   node tools/menu_sizes.mjs                     every size
//   node tools/menu_sizes.mjs --only laptop,phone --shots polish/menus
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { arg, chromium, intoGame, ROOT, serve } from './browser.mjs';

const touch = { isMobile: true, hasTouch: true };
const SCREENS = {
  desktop: [{ width: 1920, height: 950 }], laptop: [{ width: 1366, height: 650 }], window: [{ width: 1280, height: 800 }],
  tablet: [{ width: 820, height: 1180 }, touch], phone: [{ width: 390, height: 844 }, touch], small: [{ width: 375, height: 667 }, touch], sideways: [{ width: 844, height: 390 }, touch],
};
const only = arg('only', '').split(',').filter(Boolean), shots = arg('shots', ''), save = arg('save', 'r23'), text = +arg('text', 1);
const { SAVE_KEY, SLOT_KEY } = await import(join(ROOT, 'src/core/constants.js'));
const saved = await readFile(join(ROOT, `tests/saves/${save}.json`), 'utf8');
if (shots) await mkdir(shots, { recursive: true });

// Fills the gear bag and rolls a long card, so the screen is judged at its fullest.
const fill = async () => {
  const { GEAR_BAG } = await import('/src/data/gear.js'), gear = await import('/src/systems/gear.js');
  const affixes = ['stout', 'cruel', 'might', 'keen'].map((id, i) => ({ id, attr: ['defense', 'critPower', 'attackMult', 'critChance'][i], op: i ? 'addPct' : 'flat', value: i ? 0.14 : 2 }));
  for (let i = 0; gear.carried().length < GEAR_BAG && i < GEAR_BAG; i++) gear.giveGear(['leathercap', 'workgloves', 'sandals'][i % 3], { rarity: 'epic', level: 20, affixes });
  return gear.carried().length;
};
const measure = () => {
  const card = document.querySelector('.modal:not([hidden]) .card'); if (!card) return null;
  const r = card.getBoundingClientRect(), z = r.width / card.offsetWidth, out = [];
  if (card.querySelector('.armory')) {
    // what changing gear takes: in sight whole, not cut by the card or by anything inside it that scrolls
    for (const el of card.querySelectorAll('.gslot, .gcell, .gcard button, .gcardname')) {
      const b = el.getBoundingClientRect();
      for (let p = el.parentElement; p && p !== card.parentElement; p = p.parentElement) {
        const cs = getComputedStyle(p); if (cs.overflowY === 'visible' || cs.display === 'contents') continue;
        const q = p.getBoundingClientRect();
        if (b.top < q.top - 1 || b.bottom > q.bottom + 1 || b.left < q.left - 1 || b.right > q.right + 1) { out.push(el.className || el.textContent); break; }
      }
    }
  }
  return { w: Math.round(r.width), h: Math.round(r.height), scroll: Math.round((card.scrollHeight - card.clientHeight) * z), out: [...new Set(out)] };
};

const server = await serve(), browser = await chromium.launch(), bad = [];
const queue = Object.entries(SCREENS).filter(([name]) => !only.length || only.includes(name));
async function screen([name, [viewport, device = {}]]) {
    const lines = [`\n${name} ${viewport.width}x${viewport.height}`], say = (t) => lines.push(t);
    const ctx = await browser.newContext({ viewport, ...device });
    await ctx.addInitScript(([s, k, slot]) => { localStorage.clear(); localStorage.setItem(slot, '1'); localStorage.setItem(k, s); }, [saved, SAVE_KEY, SLOT_KEY]);
    const page = await ctx.newPage(); page.on('pageerror', (e) => bad.push(`${name}: ${e.message}`));
    await page.goto(server.base); await intoGame(page);
    await page.evaluate((t) => document.documentElement.style.setProperty('--text', t), text);
    await page.evaluate(fill);
    for (const id of ['bagBtn', 'craftBtn', 'journalBtn', 'friends', 'menuBtn']) {
      await page.evaluate(async (id) => { (await import('/src/ui/modal.js')).closeModal(); (await import('/src/ui/menu.js')).closeMenu(); document.getElementById(id).click(); }, id);
      await page.waitForTimeout(250);
      const tabs = await page.evaluate(() => [...document.querySelectorAll('.modal:not([hidden]) button')].map((b) => [...b.attributes].find((a) => /^data-\w*tab$/.test(a.name))).filter(Boolean).map((a) => [a.name, a.value]));
      const seen = [];
      for (const [attr, tab] of tabs.length ? tabs : [[]]) {
        if (attr) { await page.evaluate(async ([a, t]) => { if (a === 'data-menutab') (await import('/src/ui/menu.js')).showPage(null); document.querySelector(`.modal:not([hidden]) button[${a}="${t}"]`).click(); }, [attr, tab]); await page.waitForTimeout(250); }
        const m = await page.evaluate(measure); if (!m) { say(`  ${id}: did not open`); continue; }
        if (tab === 'gear') {   // and with a carried piece on the card, its button in sight
          await page.evaluate(() => document.querySelector('.gbag [data-gpick]')?.click()); await page.waitForTimeout(150);
          m.out.push(...(await page.evaluate(measure)).out);
        }
        seen.push(m);
        say(`  ${`${id.replace('Btn', '')} ${tab || ''}`.padEnd(20)} ${m.w} x ${m.h}${m.scroll > 1 ? `, scrolls ${m.scroll}` : ''}`);
        if (tab === 'gear' && (m.scroll > 1 || m.out.length)) bad.push(`${name}: the Gear tab scrolls ${m.scroll} px${m.out.length ? `, outside the card: ${m.out.join(', ')}` : ''}`);
        if (shots) await page.screenshot({ path: join(shots, `${name}-${id}${tab ? `-${tab}` : ''}.png`) });
      }
      const sizes = new Set(seen.map((m) => `${m.w}x${m.h}`));
      if (sizes.size > 1) bad.push(`${name}: ${id.replace('Btn', '')} has ${sizes.size} sizes over ${seen.length} tabs`);
    }
    await ctx.close();
    console.log(lines.join('\n'));
}
try {
  // three screens at a time: a page each, and a core left for the machine
  await Promise.all([0, 1, 2].map(async () => { while (queue.length) await screen(queue.shift()); }));
} finally { await browser.close(); server.close(); }
console.log(bad.length ? `\n${bad.length} problems:\n${bad.join('\n')}` : '\nEvery menu keeps its size and the Gear tab fits.');
process.exit(bad.length ? 1 : 0);
