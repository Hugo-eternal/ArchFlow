import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

// VS25: the design switcher opens with Enter, but the focus stayed on the trigger, so the arrow keys and Esc did nothing.
test('design switcher: Enter moves the focus into the menu, arrows move, Esc closes and returns to the trigger', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { name: '選單鍵盤' });
  const active = () => engine(page).evaluate(() => {
    const a = document.activeElement;
    return (a.getAttribute('role') || a.className) + ':' + a.textContent.trim().replace(/\s+/g, ' ').slice(0, 20);
  });
  const trig = app.locator('.af2-design-trigger');
  await trig.focus();
  await expect(trig).toBeFocused();
  await page.keyboard.press('Enter');
  const menu = app.getByRole('menu', { name: '切換設計' });
  await expect(menu).toBeVisible();
  await expect.poll(active).toMatch(/^menuitemradio:/);          // the current design, first item
  await page.keyboard.press('ArrowDown');
  await expect.poll(active).toMatch(/^menuitem:新增設計/);
  await page.keyboard.press('Escape');
  await expect(menu).toHaveCount(0);
  await expect(trig).toBeFocused();
  await expect(trig).toHaveAttribute('aria-expanded', 'false');
  // ArrowDown on the trigger opens it too
  await page.keyboard.press('ArrowDown');
  await expect(menu).toBeVisible();
  await expect.poll(active).toMatch(/^menuitemradio:/);
  await page.keyboard.press('Escape');
  await expect(trig).toBeFocused();
  expect(errors).toEqual([]);
});
