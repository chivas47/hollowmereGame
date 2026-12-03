// v411: upgraded tools look their metal. The tool sheet has a row per upgrade tier and the game picks the row you own.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TOOLS_SHEET, toolTier } from '../src/data/sprites.js';
import { UPGRADES } from '../src/data/upgrades.js';

const png = readFileSync(new URL('../assets/sprites/tools.png', import.meta.url));
const width = png.readUInt32BE(16), height = png.readUInt32BE(20);

test('the tool sheet has a column per tool and a row per tier', () => {
  assert.equal(width, TOOLS_SHEET.size * TOOLS_SHEET.order.length);
  assert.equal(height, TOOLS_SHEET.size * TOOLS_SHEET.tiers);
});

test('every upgrade tier of a drawn tool has its own row', () => {
  for (const k of TOOLS_SHEET.order.filter((k) => UPGRADES[k])) assert.ok(UPGRADES[k].tiers.length <= TOOLS_SHEET.tiers, `${k} has more tiers than rows`);
});

test('a tool is drawn at the tier you own; weapons and missing tiers at row 0', () => {
  const S = { upgrades: { axe: 1, pick: 4, can: 0 } };
  assert.equal(toolTier(S, 'axe'), 1);
  assert.equal(toolTier(S, 'pick'), 4);
  assert.equal(toolTier(S, 'can'), 0);
  assert.equal(toolTier(S, 'sword'), 0);
  assert.equal(toolTier(S, 'seeds'), 0);
  assert.equal(toolTier({}, 'hoe'), 0);
});
