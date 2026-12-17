// module: designs:function — v2-fix AR8 (architecture re-audit 2026-12-16): after a language switch the status bar said
// 「5 routes cannot avoid blocks (Red)」 for the automotive example (2 for the starter power tree) with no red route on the
// canvas and 圖面檢查 showing nothing to fix: the restored design was drawn before grid routing was ready, and the
// warning stayed because only another message ever replaced it.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject, settle } from './helpers.js';

for (const start of ['入門電源樹', '車用顯示器架構']) test(`AR8: no stale red-route warning after a language switch (${start})`, async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { name: 'AR8', start });
  await app.getByRole('radio', { name: 'EN' }).first().click();
  await expect(app.getByRole('button', { name: 'Export', exact: true })).toBeVisible({ timeout: 20000 });
  await settle(page);
  const en = await engine(page).evaluate(() => ({ notice: document.getElementById('notice').textContent, invalid: model.edges.filter(e => routes.get(e.id)?.valid === false).length }));
  expect(en.invalid).toBe(0);
  expect(en.notice).not.toMatch(/cannot avoid blocks/);
  await app.getByRole('radio', { name: '中' }).first().click();
  await expect(app.getByRole('button', { name: '匯出', exact: true })).toBeVisible({ timeout: 20000 });
  await settle(page);
  expect(await engine(page).evaluate(() => document.getElementById('notice').textContent)).not.toMatch(/無法避開方塊/);
  expect(errors).toEqual([]);
});
