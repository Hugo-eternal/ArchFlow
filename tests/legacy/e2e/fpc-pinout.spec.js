// module: tools:fpc-pinout — FP1 (2026-12-17, user Q1–Q18): FPC Pinout Planner is the seventh tool, a window of its own
// like Gamma Tuner. Start board (FP2): one row of seven, names only. The page
// is legacy/tools/fpc-pinout.html; projects are .fpcpin.json files, the autosave is the page's IndexedDB, and the page
// follows the ArchFlow language (every string is a Chinese key translated by its tL(); none may be left untranslated).
// The pad table is synthetic (tests/legacy/fixtures/fpc-pinout/make-pads.py), not vendor data.
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
import { test, expect } from '@playwright/test';
import { openIndex, engine } from './helpers.js';

const PADS = path.join(path.dirname(url.fileURLToPath(import.meta.url)), '../fixtures/fpc-pinout/pads.xlsx');
const FRAME = 'iframe.af2-tool-frame[title="FPC Pinout Planner"]';
const toolFrame = async app => (await app.locator(FRAME).elementHandle()).contentFrame();

// import the synthetic table and run the setup: two ICs, auto pin assignment → 17 FPC pins
async function importAndAssign(tool) {
  await tool.locator('#fileNew').setInputFiles(PADS);
  await expect(tool.locator('#impDlg')).toHaveJSProperty('open', true);
  await tool.locator('#impOk').click();
  await expect(tool.locator('#setupDlg')).toHaveJSProperty('open', true);
  await tool.locator('#suFoot .btn.primary').last().click();             // step 1 → 2
  await tool.locator('#suBody .btn.primary').first().click();            // 自動腳位分配
  await expect(tool.locator('#setupDlg')).toHaveJSProperty('open', true);  // step 3: done
  await tool.locator('#suClose').click();
  await expect(tool.locator('#setupDlg')).toHaveJSProperty('open', false);
}

test('FPC Pinout Planner: listed after Gamma Tuner, start board in one row, works inside, saves and reopens projects', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  const home = app.locator('.af2-tools-home.is-board');
  expect(await home.locator('.af2-tool-tile strong').allTextContents()).toEqual(['RSI BOM Converter', 'EDID Generator', 'Hex/Bin Editor & Compare', 'Pattern Generator', 'Gamma Tuner', 'FPC Pinout Planner', 'Tool Box']);
  // FP2: one row of seven, icon and name only (the description is the tooltip), all the same width
  const boxes = await home.locator('.af2-tool-tile').evaluateAll(ts => ts.map(t => { const r = t.getBoundingClientRect(); return { y: Math.round(r.y), w: r.width, tip: t.title }; }));
  expect(new Set(boxes.map(b => b.y)).size).toBe(1);
  for (const b of boxes) { expect(Math.abs(b.w - boxes[0].w)).toBeLessThan(1); expect(b.tip).toBeTruthy(); }
  await expect(home.locator('.af2-tool-short').first()).toBeHidden();
  const icons = app.locator('.af2-start-top .af2-tool-entry');
  expect(await icons.evaluateAll(bs => bs.map(b => b.getAttribute('aria-label')))).toEqual(await home.locator('.af2-tool-tile strong').allTextContents());

  // open from the tile, ArchFlow mode (close button), import and assign
  await home.locator('.af2-tool-tile.is-fpc').click();
  const tool = app.frameLocator(FRAME);
  await expect(tool.locator('#bClose')).toBeVisible({ timeout: 15000 });
  // FP3: the window takes nearly the whole screen (1440 × 900 → 1416 × 876)
  // FP6: centred, 12 px from every edge (the window was pushed right and down, its right and bottom edges cut off)
  const dlg = await app.locator('.af2-tooldlg.is-fpc').boundingBox();
  const vp = await app.locator('body').evaluate(() => [innerWidth, innerHeight]);
  expect(Math.round(dlg.x)).toBe(12); expect(Math.round(dlg.y)).toBe(12);
  expect(Math.round(vp[0] - dlg.x - dlg.width)).toBe(12); expect(Math.round(vp[1] - dlg.y - dlg.height)).toBe(12);
  await importAndAssign(tool);
  const fr = await toolFrame(app);
  // FP4: the page has the App's embedded font (as every tool page), so it looks the same without the font installed
  expect(await fr.evaluate(async () => { await document.fonts.ready; return [...document.fonts].some(f => f.family.includes('Source Han Sans TC') && f.status === 'loaded'); })).toBe(true);
  expect(await fr.evaluate(() => window.afFpcPinout.S.fpc.total)).toBe(17);

  // FP7: the row's quick NC button opens the reason / note dialog; the row becomes NC only when it is confirmed
  const todo = tool.locator('#gridTable tbody tr:has(.todo-chip)').first();
  const todoKey = await todo.locator('[data-rowact="nc"]').getAttribute('data-k');
  await todo.hover(); await todo.locator('[data-rowact="nc"]').click();
  await expect(tool.locator('#ncDlg')).toHaveJSProperty('open', true);
  await expect(tool.locator('#ncReason')).toBeFocused();
  await tool.locator('#ncCancel').click();
  expect(await fr.evaluate(k => window.afFpcPinout.S.nc.has(k), todoKey)).toBe(false);
  await todo.hover(); await todo.locator('[data-rowact="nc"]').click();
  await tool.locator('#ncReason').fill('玻璃端走線'); await page.keyboard.press('Enter');
  await expect.poll(() => fr.evaluate(k => window.afFpcPinout.S.nc.get(k), todoKey)).toBe('玻璃端走線');
  await page.keyboard.press('Control+z');
  await expect.poll(() => fr.evaluate(k => window.afFpcPinout.S.nc.has(k), todoKey)).toBe(false);

  // Esc closes the page's own dialog first, then the window; reopening keeps the project
  await tool.locator('#bAutoPin').click();
  await expect(tool.locator('#autoDlg')).toHaveJSProperty('open', true);
  await page.keyboard.press('Escape');
  await expect(tool.locator('#autoDlg')).toHaveJSProperty('open', false);
  await expect(app.locator(FRAME)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(app.locator(FRAME)).toBeHidden();
  await app.locator('.af2-start-top .af2-tool-entry.is-fpc').click();
  await expect(app.locator(FRAME)).toBeVisible();
  expect(await fr.evaluate(() => window.afFpcPinout.S.fpc.total)).toBe(17);

  // save project: a .fpcpin.json with the format name; opening it restores the same pinout
  const [dl] = await Promise.all([page.waitForEvent('download'), tool.locator('#bSaveProj').click()]);
  expect(dl.suggestedFilename()).toMatch(/\.fpcpin\.json$/);
  const file = await dl.path(), doc = JSON.parse(fs.readFileSync(file, 'utf8'));
  expect(doc.format).toBe('fpc-pinout-planner');
  await tool.locator('#fileProj').setInputFiles({ name: 'p.fpcpin.json', mimeType: 'application/json', buffer: fs.readFileSync(file) });
  await expect(tool.locator('#confirmDlg')).toHaveJSProperty('open', true);   // replaces the open project: asks first
  await tool.locator('#cfOk').click();
  await expect.poll(() => fr.evaluate(() => window.afFpcPinout.S.fpc.total)).toBe(17);

  // autosave: after a reload of ArchFlow the start page offers the last project
  await expect.poll(() => fr.evaluate(async () => !!(await window.afFpcPinout.autosaved())), { timeout: 5000 }).toBe(true);
  await tool.locator('#bClose').click(); await expect(app.locator(FRAME)).toBeHidden();
  expect(errors).toEqual([]);
});

test('FPC Pinout Planner: the autosave survives a reload and the English page has no untranslated text', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await engine(page).evaluate(() => window.afFpc.open());
  let tool = app.frameLocator(FRAME);
  await expect(tool.locator('#bClose')).toBeVisible({ timeout: 15000 });
  await importAndAssign(tool);
  let fr = await toolFrame(app);
  await expect.poll(() => fr.evaluate(async () => !!(await window.afFpcPinout.autosaved())?.project), { timeout: 5000 }).toBe(true);

  // English: ArchFlow reloads its window; the tool opens in English and offers the autosaved project
  await tool.locator('#bClose').click(); await expect(app.locator(FRAME)).toBeHidden();
  await app.getByRole('radio', { name: 'English' }).click();
  await expect(app.getByRole('heading', { level: 1, name: 'New project' })).toBeVisible({ timeout: 20000 });
  await app.locator('.af2-tools-home.is-board .af2-tool-tile.is-fpc').click();
  tool = app.frameLocator(FRAME);
  await expect(tool.locator('#epResume')).toBeVisible({ timeout: 15000 });
  await expect(tool.locator('#bResume')).toHaveText('Resume');
  await tool.locator('#bResume').click();
  fr = await toolFrame(app);
  await expect.poll(() => fr.evaluate(() => window.afFpcPinout.S.fpc?.total)).toBe(17);
  expect(await fr.evaluate(() => window.afFpcPinout.LANG)).toBe('en');

  // visit the views, menus and dialogs; nothing may be left in Chinese (pad names in the data are ASCII)
  const cjk = () => fr.evaluate(() => { const re = /[\u4e00-\u9fff\u3000-\u303f\uff08\uff09\uff0c\uff1a\uff1b]/, out = [];
    const w = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    for (let n = w.currentNode; n; n = w.nextNode()) {
      if (n.nodeType === 3) { if (!/^(SCRIPT|STYLE)$/.test(n.parentElement?.tagName) && re.test(n.nodeValue)) out.push(n.nodeValue.trim()); }
      else for (const a of ['title', 'aria-label', 'placeholder', 'data-tip', 'alt']) { const v = n.getAttribute(a); if (v && re.test(v)) out.push(a + '=' + v); }
    } return out; });
  await tool.locator('#bAutoPin').click(); await page.keyboard.press('Escape');
  await tool.locator('#bXlsx').click(); await page.keyboard.press('Escape');
  await tool.locator('#bHelp').click(); await page.keyboard.press('Escape');
  for (const tab of await tool.locator('[data-dtab]').all()) await tab.click();
  await tool.locator('#bFpc').click();
  for (const m of ['arr', 'def', 'check', 'real']) { await tool.locator(`[data-fvm="${m}"]`).click(); await expect(tool.locator(`[data-fvm="${m}"]`)).toHaveAttribute('aria-pressed', 'true'); }
  // the NC reason that auto assignment wrote while the project was made in Chinese is project data and stays as written
  expect((await cjk()).filter(t => !t.endsWith('測試腳／DUMMY'))).toEqual([]);
  expect(await fr.evaluate(() => window.afFpcPinout.missing())).toEqual([]);
  // FP6: English labels are wider: nothing in the bars or the status column is squeezed or overlapped (1440 × 900)
  await tool.locator('#tabSheet').click();
  await tool.locator('#gridTable tbody tr:has(.todo-chip)').first().hover();
  const fit = await fr.evaluate(() => {
    const over = e => e.scrollWidth > e.clientWidth + 1;
    const out = [...document.querySelectorAll('.vtabs button, #filterSeg button, .drawer-btns .btn, .st-cell, .st-acts .mini-btn, .todo-chip, table.sheet thead th')].filter(e => e.offsetParent && over(e)).map(e => e.textContent.trim());
    const boxes = [...document.querySelectorAll('.vtabs, #filterSeg, .search-box, .drawer-btns')].map(e => e.getBoundingClientRect());
    for (let i = 1; i < boxes.length; i++) if (boxes[i].top < boxes[i - 1].bottom - 2 && boxes[i].left < boxes[i - 1].right - 1) out.push('overlap ' + i);
    return out; });
  expect(fit).toEqual([]);
  expect(errors).toEqual([]);
});
