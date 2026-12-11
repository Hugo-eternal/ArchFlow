// module: shell — v2-fix VS21 (placeholder scan 2026-12-10): in English the content list's search box showed
// "Search tasks or com" (176 px of text in 115–145 px), and a block's voltage field cut its hint in both languages
// (「其他電壓，Enter 加入（如 2.5、-5、VBAT）」 255 px in 193–219 px). Every visible placeholder now fits its field.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject, settle } from './helpers.js';

const cut = () => [...document.querySelectorAll('input[placeholder]')].filter(e => e.getClientRects().length && !e.value).flatMap(e => {
  const cs = getComputedStyle(e), c = document.createElement('canvas').getContext('2d');
  c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  const need = c.measureText(e.placeholder).width, room = e.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  return need > room + 1 ? [e.placeholder] : [];
});

test('VS21: placeholders fit their fields at 1024 px in both languages (content search, block fields)', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 800 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { start: '範本' });
  for (const lang of ['zh', 'en']) {
    if (lang === 'en') {
      await app.getByRole('radio', { name: 'EN' }).first().click();
      await expect(app.getByRole('button', { name: 'Save', exact: true })).toBeVisible({ timeout: 20000 });
      await settle(page);
    }
    await engine(page).evaluate(() => select(null));
    await expect(app.locator('.nav-search input')).toBeVisible();
    expect(await engine(page).evaluate(cut), lang + ' editor').toEqual([]);
    await engine(page).evaluate(() => select({ type: 'node', id: model.nodes[1].id }));
    await expect(app.locator('#inspector .af23-rails-input')).toBeAttached();
    expect(await engine(page).evaluate(cut), lang + ' block').toEqual([]);
  }
  await expect(app.locator('.nav-search input')).toHaveAccessibleName('Search tasks or components');
  expect(errors).toEqual([]);
});
