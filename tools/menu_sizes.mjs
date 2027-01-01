// Menu sizes (325): opens the Bag, Crafting, Journal, Neighbours and the menu, every tab of each, at the screen sizes
// people play at, and prints each card's size and how far it scrolls. It fails (exit 1) when:
//   - a menu changes size from one tab to the next (a tab press must not move the tabs or the Close button);
//   - its title, tabs or buttons move when its page scrolls, or from one tab to the next, or leave the card;
//   - something in a menu is cut off at the side, or runs past its box;
//   - two parts of the HUD lie on each other or leave the screen, with every bar showing;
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
  // tinyText: the one screen too small for all the gear at once; there it scrolls
  // where the second sweep found its faults: the narrowest and lowest phones, large text, two farmers with a half each
  tiny: [{ width: 320, height: 568 }, touch], lowside: [{ width: 667, height: 375 }, touch], barside: [{ width: 844, height: 340 }, touch],
  phoneText: [{ width: 390, height: 844 }, touch, { text: 1.5 }], sidewaysText: [{ width: 844, height: 390 }, touch, { text: 1.5 }], tinyText: [{ width: 320, height: 568 }, touch, { text: 1.5, gearScrolls: true }], laptopText: [{ width: 1366, height: 650 }, {}, { text: 1.5 }], two: [{ width: 1366, height: 650 }, {}, { two: true }],
};
const only = arg('only', '').split(',').filter(Boolean), shots = arg('shots', ''), save = arg('save', 'r24'), textAll = +arg('text', 1);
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
  // sideways: the card itself, and anything that runs past a box that hides what is over its edge
  const wide = card.scrollWidth > card.clientWidth + 1 ? [`the card is ${card.scrollWidth - card.clientWidth} px too wide`] : [];
  for (const el of card.querySelectorAll('*')) {
    const b = el.getBoundingClientRect(); if (!b.width || !b.height || el.closest('.toasts')) continue;
    let box = el.parentElement; while (box !== card && getComputedStyle(box).overflowX === 'visible') box = box.parentElement;
    if (box !== card && /auto|scroll/.test(getComputedStyle(box).overflowX)) continue;   // a row of tabs is meant to scroll
    const q = box.getBoundingClientRect();
    if (b.right > q.right + 2 || b.left < q.left - 2 || (el.matches('button, h2') && el.scrollWidth > el.clientWidth + 2)) wide.push(`${el.tagName.toLowerCase()}.${el.classList[0] || ''} "${el.textContent.trim().slice(0, 24)}"`);
  }
  // the letters themselves: a title may fit its box and still lose its ends to the ribbon's notches
  const walk = document.createTreeWalker(card, NodeFilter.SHOW_TEXT), range = document.createRange();
  for (let n; (n = walk.nextNode());) {
    const words = n.data.trim(), title = n.parentElement.closest('h2'); if (!words || n.parentElement.closest('.toasts, select')) continue;
    range.selectNodeContents(n); const t = range.getBoundingClientRect(); if (!t.width) continue;
    for (let p = n.parentElement; p; p = p === card ? null : p.parentElement) {
      const cs = getComputedStyle(p), q = p.getBoundingClientRect(); if (cs.display === 'contents') continue;
      if (/auto|scroll/.test(cs.overflowX) && p.scrollWidth > p.clientWidth + 1) break;
      const notch = cs.clipPath === 'none' ? 0 : 8 * z;
      if ((notch || cs.overflowX !== 'visible') && (t.left < q.left + notch - 1 || t.right > q.right - notch + 1)) { wide.push(`the words "${words.slice(0, 24)}" are cut`); break; }
      if (title && cs.overflowY !== 'visible' && (t.top < q.top - 4 * z || t.bottom > q.bottom + 4 * z)) { wide.push(`the title "${words}" is cut`); break; }
    }
  }
  // 429: only the page scrolls. At its end the title or tabs, and the buttons, are where they were, and inside the card.
  const page = [...card.querySelectorAll('.dpage, .mhub, .mpage')].find((e) => e.getClientRects().length), head = [...card.querySelectorAll('.cardhead, [role="tablist"], h2')].find((e) => e.getClientRects().length), foot = card.querySelector('.actions button, .mfoot button.primary');
  const at = () => [head, foot].map((e) => Math.round(e.getBoundingClientRect().top)).join(), was = at(), sc = page.scrollTop, loose = [];
  page.scrollTop = 1e6; card.scrollTop = 1e6;
  if (at() !== was || card.scrollTop) loose.push('the title, tabs or buttons move as the page scrolls');
  page.scrollTop = sc;
  if (head.getBoundingClientRect().top < r.top || foot.getBoundingClientRect().bottom > r.bottom) loose.push('the title, tabs or buttons are outside the card');
  return { wide: [...new Set(wide)].slice(0, 4), w: Math.round(r.width), h: Math.round(r.height), scroll: Math.round((page.scrollHeight - page.clientHeight) * z), top: Math.round(head.getBoundingClientRect().top), foot: Math.round(foot.getBoundingClientRect().top), loose, out: [...new Set(out)] };
};

// The HUD at its fullest: health and water too, as in the Hollow with the can in hand.
const hud = async () => {
  const style = document.createElement('style'); style.textContent = '.meters .stat:not(:has(.p2,#health2,#sanity2)){display:flex!important}'; document.head.append(style);
  document.querySelectorAll('.meters .stat:not(:has(.p2,#health2,#sanity2))').forEach((e) => { e.hidden = false; });
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const out = [], seen = (e) => e.getClientRects().length > 0, box = (e) => e.getBoundingClientRect();
  const parts = ['.meters>*', '.clock', '.menubar', '.bar', '.dpad', '#use', '#special', '.screen canvas'].flatMap((s) => [...document.querySelectorAll(s)].filter(seen).map((e) => [e.id || e.textContent.trim().slice(0, 12) || s, box(e), s]));
  parts.forEach(([n, a, s], i) => {
    if (a.left < -1 || a.top < -1 || a.right > innerWidth + 1 || a.bottom > innerHeight + 1) out.push(`${n} leaves the screen`);
    for (const [m, b, s2] of parts.slice(i + 1)) if (s !== s2 && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2) out.push(`${n} and ${m} overlap`);
  });
  const m = document.querySelector('.meters'); for (const e of m.querySelectorAll('*')) if (seen(e) && box(e).right > box(m).right + 1) out.push(`${e.id || e.textContent.trim() || e.className} runs out of the bars' panel`);
  style.remove(); return out;
};

const server = await serve(), browser = await chromium.launch(), bad = [];
const queue = Object.entries(SCREENS).filter(([name]) => !only.length || only.includes(name));
async function screen([name, [viewport, device = {}, { text = textAll, two = false, gearScrolls = false } = {}]]) {
    const lines = [`\n${name} ${viewport.width}x${viewport.height}`], say = (t) => lines.push(t);
    const ctx = await browser.newContext({ viewport, ...device });
    await ctx.addInitScript(([s, k, slot]) => { localStorage.clear(); localStorage.setItem(slot, '1'); localStorage.setItem(k, s); }, [saved, SAVE_KEY, SLOT_KEY]);
    const page = await ctx.newPage(); page.on('pageerror', (e) => bad.push(`${name}: ${e.message}`));
    await page.goto(server.base); await intoGame(page);
    await page.evaluate((t) => document.documentElement.style.setProperty('--text', t), text);
    await page.addStyleTag({ content: '.card{animation:none!important}' });   // its size, not its opening bounce
    if (two) await page.evaluate(async () => (await import('/src/systems/partner.js')).join());
    await page.waitForTimeout(300);
    for (const x of await page.evaluate(hud)) bad.push(`${name}: HUD: ${x}`);
    await page.evaluate(fill);
    for (const id of ['bagBtn', 'craftBtn', 'journalBtn', 'friends', 'menuBtn']) {
      await page.evaluate(async (id) => { (await import('/src/ui/modal.js')).closeModal(); (await import('/src/ui/menu.js')).closeMenu(); document.getElementById(id).click(); }, id);
      await page.waitForTimeout(150);
      const tabs = await page.evaluate(() => [...document.querySelectorAll('.modal:not([hidden]) button')].map((b) => [...b.attributes].find((a) => /^data-\w*tab$/.test(a.name))).filter(Boolean).map((a) => [a.name, a.value]));
      const seen = [];
      for (const [attr, tab] of tabs.length ? tabs : [[]]) {
        if (attr) { await page.evaluate(async ([a, t]) => { if (a === 'data-menutab') (await import('/src/ui/menu.js')).showPage(null); document.querySelector(`.modal:not([hidden]) button[${a}="${t}"]`).click(); }, [attr, tab]); await page.waitForTimeout(150); }
        const m = await page.evaluate(measure); if (!m) { say(`  ${id}: did not open`); continue; }
        if (tab === 'gear') {   // and with a carried piece on the card, its button in sight
          await page.evaluate(() => document.querySelector('.gbag [data-gpick]')?.click()); await page.waitForTimeout(150);
          m.out.push(...(await page.evaluate(measure)).out);
        }
        seen.push(m);
        say(`  ${`${id.replace('Btn', '')} ${tab || ''}`.padEnd(20)} ${m.w} x ${m.h}${m.scroll > 1 ? `, scrolls ${m.scroll}` : ''}`);
        if (tab === 'gear' && !gearScrolls && (m.scroll > 1 || m.out.length)) bad.push(`${name}: the Gear tab scrolls ${m.scroll} px${m.out.length ? `, outside the card: ${m.out.join(', ')}` : ''}`);
        for (const x of m.loose) bad.push(`${name}: ${id.replace('Btn', '')} ${tab || ''}: ${x}`);
        for (const x of m.wide) bad.push(`${name}: ${id.replace('Btn', '')} ${tab || ''}: ${x}`);
        if (shots) await page.screenshot({ path: join(shots, `${name}-${id}${tab ? `-${tab}` : ''}.png`) });
      }
      const sizes = new Set(seen.map((m) => `${m.w}x${m.h}`));
      if (new Set(seen.map((m) => m.foot)).size > 1) bad.push(`${name}: ${id.replace('Btn', '')}: its buttons move from tab to tab`);
      if (sizes.size > 1) bad.push(`${name}: ${id.replace('Btn', '')} has ${sizes.size} sizes over ${seen.length} tabs`);
    }
    await ctx.close();
    console.log(lines.join('\n'));
}
try {
  // three screens at a time: a page each, and a core left for the machine
  await Promise.all([0, 1, 2].map(async () => { while (queue.length) await screen(queue.shift()); }));
} finally { await browser.close(); server.close(); }
console.log(bad.length ? `\n${bad.length} problems:\n${bad.join('\n')}` : '\nEvery menu keeps its size, nothing is cut off, the HUD is clear and the Gear tab fits.');
process.exit(bad.length ? 1 : 0);
