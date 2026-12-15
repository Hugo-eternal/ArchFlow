// module: shell — v2-fix VS28 (focus-trap audit 2026-12-11): the help sheet, the command palette and the tool windows
// are aria-modal divs; Tab walked out of them into the app bar behind, where Esc no longer reached the sheet.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

test('VS28: Tab stays in the help sheet, the command palette and a tool window; Esc still closes them', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { name: '視窗焦點', start: '範本' });
  await engine(page).evaluate(() => { localStorage.setItem('archflow-v2-tips-seen', '1'); document.querySelector('.af2-tips button')?.click(); });
  // where the focus is, looking through the frames: inside a shell modal, or the name of what has it
  const where = () => page.evaluate(() => {
    let a = document.activeElement;
    while (a?.tagName === 'IFRAME' && a.contentDocument) {
      const d = a.contentDocument; if (!d.activeElement || d.activeElement === d.body && a.closest('[role=dialog][aria-modal=true]')) break;
      a = d.activeElement;
    }
    let el = a; while (el && !el.closest?.('[role=dialog][aria-modal=true]')) el = el.ownerDocument.defaultView.frameElement;
    return el ? 'modal' : (a?.tagName + ':' + (a?.getAttribute('aria-label') || a?.textContent || '').trim().slice(0, 16));
  });
  const tabAround = async label => {
    const seen = [];
    for (let k = 0; k < 30; k++) { await page.keyboard.press(k < 22 ? 'Tab' : 'Shift+Tab'); seen.push(await where()); }
    expect(seen.filter(s => s !== 'modal'), label).toEqual([]);
  };
  const help = app.getByRole('button', { name: '說明與快速鍵' });
  await help.focus();
  await page.keyboard.press('Enter');
  await expect.poll(where).toBe('modal');
  await tabAround('help');
  await page.keyboard.press('Escape');
  await expect(app.locator('.af2-keys')).toHaveCount(0);
  await expect(help).toBeFocused();

  const search = app.locator('.af2-search');
  await search.focus();
  await page.keyboard.press('Enter');
  await expect.poll(where).toBe('modal');
  await tabAround('palette');
  await page.keyboard.press('Escape');
  await expect(app.locator('.af2-palette')).toHaveCount(0);

  const tools = app.locator('button', { hasText: '小工具' }).first();
  await tools.focus();
  await page.keyboard.press('Enter');
  await app.getByRole('menuitem', { name: /EDID Generator/ }).first().click();
  await expect.poll(where).toBe('modal');
  await tabAround('EDID tool window');
  expect(errors).toEqual([]);
});

test('VS28b: Tab stays in a tool window while its page is still being put in (empty frame)', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { name: '視窗焦點', start: '範本' });
  await engine(page).evaluate(() => { localStorage.setItem('archflow-v2-tips-seen', '1'); document.querySelector('.af2-tips button')?.click(); });
  const tools = app.locator('button', { hasText: '小工具' }).first();
  await tools.focus();
  await page.keyboard.press('Enter');
  await app.getByRole('menuitem', { name: /EDID Generator/ }).first().click();
  const frame = app.locator('.af2-tooldlg iframe.af2-tool-frame');
  await expect(frame).toHaveCount(1);
  // the state before the decompressed page arrives: an empty document in the frame, with the focus in it
  await frame.evaluate(f => new Promise(done => { f.addEventListener('load', done, { once: true }); f.srcdoc = ''; }));
  await engine(page).evaluate(() => window.afShellModalTab.install());
  await frame.evaluate(f => f.focus());
  const inModal = () => page.evaluate(() => {
    let a = document.activeElement;
    while (a?.tagName === 'IFRAME' && a.contentDocument?.activeElement && a.contentDocument.activeElement !== a.contentDocument.body) a = a.contentDocument.activeElement;
    let el = a; while (el && !el.closest?.('[role=dialog][aria-modal=true]')) el = el.ownerDocument.defaultView.frameElement;
    return !!el;
  });
  for (const key of ['Tab', 'Tab', 'Tab', 'Shift+Tab', 'Shift+Tab', 'Shift+Tab']) { await page.keyboard.press(key); expect(await inModal(), key).toBe(true); }
  expect(errors).toEqual([]);
});

