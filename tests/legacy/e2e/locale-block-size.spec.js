// module: shell:language — AQ5: switching the interface language restores the session while the new document is still
// parsing; the base render then measured the model's own blocks (after the page has loaded render() measures drawing
// copies) and widened them for good — the starter diagram's 感測器 block 130 → 160, the automotive template 11 blocks
// +10–70 px — without an undo step. Sizes must come back unchanged after zh → EN → zh.
import { test, expect } from '@playwright/test';
import { openIndex, engine, settle } from './helpers.js';

test('AQ5: a language switch keeps block sizes', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await app.getByRole('radio', { name: /入門方塊圖/ }).first().click();
  await app.getByRole('button', { name: '建立專案' }).click(); await settle(page);
  const sizes = () => engine(page).evaluate(() => model.nodes.map(n => [n.x, n.y, n.w, n.h, n.ports.map(p => p.t).join(',')].join(' ')));
  const before = await sizes();
  const sw = async (name, button, lang) => {
    await app.getByRole('radio', { name }).first().click();
    await expect(app.getByRole('button', { name: button, exact: true })).toBeVisible({ timeout: 20000 });
    await expect.poll(() => engine(page).evaluate(() => document.documentElement.lang)).toBe(lang);
    await settle(page);
  };
  await sw('EN', 'Export', 'en');
  expect(await sizes()).toEqual(before);
  await sw('中', '匯出', 'zh-Hant');
  expect(await sizes()).toEqual(before);
  expect(errors).toEqual([]);
});
