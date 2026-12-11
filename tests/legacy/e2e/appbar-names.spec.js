// module: shell — v2-fix VS10 (English UI audit 2026-12-10): with the longer English labels the app bar did not fit
// from about 1440 px down, and flexbox cut the short project and design names ("New pr…", "Starter block ⋯") while
// the search box kept most of its width. Now the search box shrinks first (to 150 px), and English hides the
// save-state text from 1440 px and the action labels from 1340 px (Chinese: both at 1100 px, the shell's own).
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject, settle } from './helpers.js';

const cut = () => [document.querySelector('.af2-appbar .af2-project-name'), document.querySelector('.af2-appbar .af2-design-name')]
  .filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.className + ' ' + (e.value || e.textContent));

test('the project and design names are not cut in the app bar in both languages', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { name: 'New project', start: '範本' });
  expect(await engine(page).evaluate(cut), 'zh 1440').toEqual([]);
  await app.getByRole('radio', { name: 'EN' }).first().click();
  await expect(app.getByRole('button', { name: 'Export', exact: true })).toBeVisible({ timeout: 20000 });
  for (const w of [1600, 1440, 1340, 1241, 1100]) {
    await page.setViewportSize({ width: w, height: 900 });
    await settle(page);
    const f = engine(page);
    expect(await f.evaluate(cut), `en ${w}`).toEqual([]);
    expect(await f.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `no sideways scroll at ${w}`).toBe(true);
    // the save state keeps its accessible name when its text is hidden
    await expect(app.locator('.af2-save-state'), `save state at ${w}`).toHaveAccessibleName(/\S/);
    for (const name of ['Open', 'Export']) await expect(app.getByRole('button', { name, exact: true }), `${name} at ${w}`).toBeInViewport({ ratio: 1 });
  }
  expect(errors).toEqual([]);
});
