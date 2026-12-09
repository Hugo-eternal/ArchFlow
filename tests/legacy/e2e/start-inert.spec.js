// AC1 (critique 2026-12-09, P1): on the start screen Tab went through 25 covered editor controls (app bar and toolbar)
// before the start screen's own top bar. Now the editor's chrome is inert while the start screen shows, and comes back
// when it closes (create project, 返回編輯); the toolbox's own inert handling does not release it early.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

// Tab through the page and report every focused control that sits outside the start screen
async function tabOutsideStart(page, presses) {
  const out = [];
  for (let i = 0; i < presses; i++) {
    await page.keyboard.press('Tab');
    const where = await engine(page).evaluate(() => {
      const a = document.activeElement;
      if (!a || a === document.body) return null;
      return a.closest('#af2-layer .af2-start') ? null : (a.getAttribute('aria-label') || a.textContent.trim().slice(0, 20) || a.tagName);
    });
    if (where) out.push(where);
  }
  return out;
}

test('start screen: Tab stays on the start screen; the editor comes back after create and 返回編輯', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  const f = engine(page);
  await expect.poll(() => f.evaluate(() => document.getElementById('af2-appbar').inert)).toBe(true);
  // one full round of the start screen (about 26 stops) and more: nothing outside it takes focus
  expect(await tabOutsideStart(page, 40)).toEqual([]);
  // the start top bar is reached without passing the editor
  await expect(app.getByRole('button', { name: '開啟 JSON 專案' })).toBeVisible();

  // Tool Box opened and closed from the start screen leaves the editor inert (it releases only its own)
  await app.locator('.af2-start-top .af2-tool-entry.is-toolbox').click();
  await expect(app.getByRole('dialog', { name: 'Tool Box' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(app.locator('#v2fToolboxScrim')).toBeHidden();
  expect(await f.evaluate(() => [document.getElementById('af2-appbar').inert, document.getElementById('af2-layer').inert])).toEqual([true, false]);

  // create a project: the editor is usable again
  await createProject(page, app, { start: '範本' });
  await expect.poll(() => f.evaluate(() => document.querySelectorAll('[inert]').length)).toBe(0);
  await app.getByRole('button', { name: '儲存', exact: true }).focus();
  await expect(app.getByRole('button', { name: '儲存', exact: true })).toBeFocused();

  // 新建 shows the start screen over the open project: inert again; 返回編輯 releases it
  await app.getByRole('button', { name: '新建', exact: true }).click();
  await expect(app.getByRole('button', { name: '返回編輯' })).toBeVisible();
  await expect.poll(() => f.evaluate(() => document.getElementById('af2-cmdbar').inert)).toBe(true);
  expect(await tabOutsideStart(page, 40)).toEqual([]);
  await app.getByRole('button', { name: '返回編輯' }).click();
  await expect.poll(() => f.evaluate(() => document.querySelectorAll('[inert]').length)).toBe(0);
  await expect(app.getByRole('button', { name: '新增方塊' })).toBeVisible();
  expect(errors).toEqual([]);
});
