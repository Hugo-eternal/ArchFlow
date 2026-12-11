// module: shell — v2-fix VS29 (keyboard audit 2026-12-11): a tool window opened from the 小工具 menu remembered the
// menu item as its opener; the item is gone once the menu closes, so closing the window left the focus on the page.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

test('VS29: closing a tool window opened from the 小工具 menu gives the focus back to 小工具', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { name: '工具焦點', start: '範本' });
  await engine(page).evaluate(() => { localStorage.setItem('archflow-v2-tips-seen', '1'); document.querySelector('.af2-tips button')?.click(); });
  const tools = app.locator('.af2-appbar button', { hasText: '小工具' }).first();
  const anyOpen = () => engine(page).evaluate(() => !!document.querySelector('.af2-tool-scrim:not([hidden]),#v2fToolboxScrim:not([hidden])'));
  for (const name of ['EDID Generator', 'Pattern Generator', 'PCB 線寬計算']) {
    await tools.focus();
    await expect(tools).toBeFocused();
    await page.keyboard.press('Enter');
    const item = app.getByRole('menuitem', { name: new RegExp(name) }).first();
    await expect(item).toBeVisible();
    // move to the item with the arrows, as a keyboard user does, and choose it
    for (let k = 0; k < 12 && !(await item.evaluate(e => e === document.activeElement)); k++) await page.keyboard.press('ArrowDown');
    await expect(item).toBeFocused();
    await page.keyboard.press('Enter');
    await expect.poll(anyOpen, name).toBe(true);
    await page.waitForTimeout(300);                          // the tool page moves its own focus in after it loads
    await page.keyboard.press('Escape');
    await expect.poll(anyOpen, name).toBe(false);
    await expect(tools, name).toBeFocused();
  }
  expect(errors).toEqual([]);
});
