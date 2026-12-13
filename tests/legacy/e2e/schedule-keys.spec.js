// module: designs:schedule — SQ26: in a schedule the shortcut sheet listed keys that do nothing there and left out the
// schedule's own; the canvas menu offered 格線與對齊; G, P and Ctrl+C / V / D said nothing (Ctrl+D opened the bookmark
// dialog in Chrome).
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject, settle } from './helpers.js';

test('SQ26: the schedule shortcut sheet, canvas menu and keys that do not apply', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '專案時程設計', start: '範本' });
  await settle(page);
  const f = engine(page);
  await f.evaluate(() => document.activeElement?.blur());
  await page.keyboard.press('?');
  const sheet = app.locator('[role=dialog].af2-keys');
  await expect(sheet).toBeVisible();
  const rows = sec => f.evaluate(sec => [...document.querySelectorAll('[role=dialog].af2-keys section')].filter(s => sec.test(s.querySelector('h3')?.textContent.trim())).flatMap(s => [...s.querySelectorAll('.af2-keys-row')]).filter(r => r.offsetParent).map(r => r.querySelector('dt').textContent.replace(/\s+/g, '')), sec);
  const general = await rows(/^(一般|單鍵操作|畫布)$/), own = await rows(/^專案時程$/);
  for (const k of ['CtrlC', 'CtrlV', 'CtrlD', 'CtrlA', 'G', 'P', 'F2']) expect(general).not.toContain(k);
  expect(own).toEqual(['Enter', 'F2', 'Tab', 'K', 'B', '←→', '↑↓', '←→', 'A']);
  await expect(sheet.getByText('甘特：移動選取的任務一天（Shift：改結束日）')).toBeVisible();
  await expect(sheet.getByRole('heading', { name: '多選與移動' })).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(sheet).toHaveCount(0);
  // keys that do not apply say so; Ctrl+D is kept from the browser
  await f.evaluate(() => { select(null); document.activeElement?.blur(); });
  await page.keyboard.press('Control+d');
  await expect(app.locator('#notice')).toHaveText(/^專案時程的任務不能複製、貼上或全選/);
  await page.keyboard.press('g');
  await expect(app.locator('#notice')).toHaveText(/^專案時程沒有格線與整理預覽/);
  // the canvas menu has no 格線與對齊
  const box = await f.evaluate(() => { const v = document.getElementById('view').getBoundingClientRect(); return { x: v.left + 40, y: v.top + 40 }; });
  const fr = await page.locator('#app').boundingBox();
  await page.mouse.click(fr.x + box.x, fr.y + box.y, { button: 'right' });
  const menu = app.locator('[role=menu].af2-ctx');
  await expect(menu).toBeVisible();
  await expect(menu.getByRole('menuitem', { name: /格線與對齊/ })).toBeHidden();
  expect(errors).toEqual([]);
});
