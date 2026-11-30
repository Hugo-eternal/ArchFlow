// module: shell — v2-fix patch management: every shell patch lists the shell elements it depends on
// (@anchor in legacy/patches/*.js). This test brings the app into each state and checks they all exist,
// so a change to the React shell that breaks a patch is reported here with the patch id.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

const missing = (page, when) => engine(page).evaluate(w => window.afPatches.missing(w), when);

test('every shell patch finds its anchors in each state', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  const f = engine(page);
  const list = await f.evaluate(() => window.afPatches.list());
  expect(list.length).toBeGreaterThan(0);
  const states = new Set(list.flatMap(p => p.anchors.map(a => a.when)));
  const seen = [];

  // start: the start screen with the architecture design chosen (the default)
  if (states.has('start')) {
    await expect(app.locator('.af2-board .af2-board-stage')).toBeVisible();
    expect(await missing(page, 'start')).toEqual([]);
    seen.push('start');
  }

  // tool: a built-in tool window is open (start screen)
  if (states.has('tool')) {
    await app.getByRole('button', { name: /^RSI BOM Converter/ }).first().click();
    await expect(app.locator('.af2-tool-scrim:not([hidden])')).toBeVisible();
    expect(await missing(page, 'tool')).toEqual([]);
    await f.evaluate(() => window.afRsiHost.close());
    seen.push('tool');
  }

  await createProject(page, app, { start: '範本' });
  // tips: the first-run tips card (a fresh profile shows it after a project is created)
  if (states.has('tips')) {
    await expect(app.locator('.af2-tips')).toBeVisible();
    expect(await missing(page, 'tips')).toEqual([]);
    seen.push('tips');
  }
  await f.evaluate(() => { localStorage.setItem('archflow-v2-tips-seen', '1'); });
  expect(await missing(page, 'editor')).toEqual([]);
  seen.push('editor');

  const id = await f.evaluate(() => model.nodes[1].id);
  await app.locator('#' + id + ' .head').click();
  expect(await missing(page, 'selected')).toEqual([]);
  seen.push('selected');

  await app.locator('#' + id + ' .head').click({ button: 'right' });
  await expect(app.locator('[role=menu]')).toBeVisible();
  expect(await missing(page, 'menu')).toEqual([]);
  seen.push('menu');
  await page.keyboard.press('Escape');

  await f.evaluate(() => { select(null); document.activeElement?.blur?.(); });
  await page.keyboard.press('?');
  await expect(app.locator('[role=dialog][aria-label="鍵盤快速鍵"]')).toBeVisible();
  expect(await missing(page, 'keys')).toEqual([]);
  seen.push('keys');

  // every state used by an anchor was visited
  expect([...states].filter(s => !seen.includes(s))).toEqual([]);
  expect(errors).toEqual([]);
});
