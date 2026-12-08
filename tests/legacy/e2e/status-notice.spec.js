// module: shell, core — v2-fix CQ5 (critique 2026-12-08): the status bar kept the last message until another replaced
// it (「已切換為電源檢視…」 after a block was deleted) and the first message named a 「新增設計」 control that has another
// label. The next press outside the status bar clears an older message; a new action writes its own.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

test('status bar message clears on the next action', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { start: '入門' });
  const f = engine(page), notice = app.locator('.af2-status .af2-status-notice');
  await expect(notice).toContainText('設計名稱旁的 ▾ 選單');
  await app.getByRole('button', { name: '電源檢視' }).click();
  await expect(notice).toContainText('已切換為電源檢視');
  await page.waitForTimeout(700);
  const id = await f.evaluate(() => model.nodes[0].id);
  await app.locator(`#blocks [id="${id}"]`).click();
  await expect(notice).not.toContainText('已切換為電源檢視');
  const n0 = await f.evaluate(() => model.nodes.length);
  await page.keyboard.press('Delete');
  await expect.poll(() => f.evaluate(() => model.nodes.length)).toBe(n0 - 1);
  await expect(notice).not.toContainText('已切換為電源檢視');
  // typing in a field keeps the message
  await f.evaluate(() => { document.querySelector('.nav-search input').focus(); notify('測試訊息'); });
  await page.waitForTimeout(700);
  await page.keyboard.press('a');
  expect(await f.evaluate(() => document.getElementById('notice').textContent)).toBe('測試訊息');
  expect(errors).toEqual([]);
});
