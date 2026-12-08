// UX7 (critique 2026-12-08 E2): the architecture export dialog's 緊湊化全部方塊 / 縮小方塊間距 / 文字放大 buttons change the
// design itself without a word. They are now introduced as such, and after a click the dialog says what changed.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

test('export dialog: the adjust buttons say they change the design, and report what they did', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { start: '範本' });
  await app.getByRole('button', { name: '匯出', exact: true }).click();
  const box = app.locator('#readability .af-slide-info');
  await expect(box.locator('.af-acts-note')).toHaveText('以下按鈕會直接修改設計（可按 Ctrl+Z 復原）：');
  await expect(box.locator('.af-acts-done')).toHaveCount(0);
  const before = await engine(page).evaluate(() => model.nodes.map(n => n.afFont?.title || n.appearance?.titleSize || 0).join());
  await box.getByRole('button', { name: '文字放大 10%' }).click();
  await expect(app.locator('#readability .af-acts-done')).toHaveText('已套用「文字放大 10%」，設計已修改；按 Ctrl+Z 可復原。');
  expect(await engine(page).evaluate(() => model.nodes.map(n => n.afFont?.title || n.appearance?.titleSize || 0).join())).not.toBe(before);
  // closing the dialog clears the message
  await page.keyboard.press('Escape');
  await app.getByRole('button', { name: '匯出', exact: true }).click();
  await expect(app.locator('#readability .af-acts-done')).toHaveCount(0);
  expect(errors).toEqual([]);
});
