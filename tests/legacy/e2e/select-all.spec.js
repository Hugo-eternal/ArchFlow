// module: designs:function — v2-fix FB7: Ctrl+A selects every block (the browser used to highlight the whole page);
// not while typing in a field.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

test('Ctrl+A selects all blocks; typing in a field keeps the normal Ctrl+A', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { start: '範本' });
  await app.getByRole('button', { name: '知道了' }).click().catch(() => {});
  const f = engine(page);
  await page.mouse.click(1000, 800); // empty canvas
  await page.keyboard.press('Control+a');
  const all = await f.evaluate(() => model.nodes.map(n => n.id).sort());
  await expect.poll(() => f.evaluate(() => window.afMulti.ids().sort())).toEqual(all);
  expect(all.length).toBeGreaterThan(1);
  expect(await f.evaluate(() => String(getSelection()).trim())).toBe('');
  await expect(app.locator('#blocks .block.v2f-multi')).toHaveCount(all.length);
  // Delete then removes them all in one undo step
  await page.keyboard.press('Delete');
  await expect.poll(() => f.evaluate(() => model.nodes.length)).toBe(0);
  await page.keyboard.press('Control+z');
  await expect.poll(() => f.evaluate(() => model.nodes.length)).toBe(all.length);
  // in the search field Ctrl+A selects its text, not the blocks
  await page.keyboard.press('Escape');
  const search = app.getByPlaceholder('搜尋任務或元件');
  await search.fill('abc');
  await search.press('Control+a');
  expect(await f.evaluate(() => window.afMulti.size())).toBe(0);
  expect(await f.evaluate(() => { const a = document.activeElement; return a.value.slice(a.selectionStart, a.selectionEnd); })).toBe('abc');
  expect(errors).toEqual([]);
});
