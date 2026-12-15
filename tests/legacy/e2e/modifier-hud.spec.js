// OPT7: Contextual Modifier HUD in the bottom status bar shows live modifier key hints on hover
// (block, pin/port, wire, canvas), auto-yields when a status notice is displayed, and hides on narrow screens.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject, settle } from './helpers.js';

test('Contextual Modifier HUD yields to notices, updates on block/port/wire hover, and hides below 1120 px', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 800 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { name: 'HUD Demo', start: '範本' });
  const f = engine(page);
  const hud = app.locator('.af2-status > .v2f-mod-hud');
  const block = app.locator('#blocks .block').first();

  // Right after creating a project, .af2-status-notice shows the welcome message so HUD politely yields
  await block.hover();
  await expect(app.locator('.af2-status .af2-status-notice')).not.toHaveText('');
  await expect(hud).toBeHidden();

  // Wait past CQ5's 600 ms notice grace period and click a block so the welcome notice clears
  await page.waitForTimeout(700);
  await block.click();
  await expect(app.locator('.af2-status .af2-status-notice')).toHaveText('');

  // Hovering a block displays block modifier hints
  await block.hover();
  await expect(hud).toBeVisible();
  await expect(hud).toContainText('Shift+點選');
  await expect(hud).toContainText('Alt+拖曳');

  // Hovering a port updates to pin/port modifier hints
  const port = app.locator('#blocks .port').first();
  await port.hover({ force: true });
  await expect(hud).toBeVisible();
  await expect(hud).toContainText('沿邊滑動');

  // Hovering a wire label updates to wire modifier hints
  await app.locator('#edges .netlabel').first().hover();
  await expect(hud).toBeVisible();
  await expect(hud).toContainText('拖曳線段');

  // Yields cleanly whenever a new status notice is active, then restores when cleared
  await f.evaluate(() => {
    const n = document.querySelector('.af2-status-notice');
    if (n) n.textContent = '模擬狀態提示';
    window.afModHud.sync();
  });
  await expect(hud).toBeHidden();
  await f.evaluate(() => {
    const n = document.querySelector('.af2-status-notice');
    if (n) n.textContent = '';
    window.afModHud.sync();
  });
  await expect(hud).toBeVisible();

  // Hides cleanly below 1120 px viewport width
  await page.setViewportSize({ width: 1080, height: 800 });
  await settle(page);
  await expect(hud).toBeHidden();

  expect(errors).toEqual([]);
});

test('Contextual Modifier HUD displays English hints in the English locale', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 800 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { name: 'HUD EN', start: '範本' });
  await app.getByRole('radio', { name: 'EN' }).first().click();
  await expect(app.getByRole('button', { name: 'Export', exact: true })).toBeVisible({ timeout: 20000 });
  await settle(page);

  const hud = app.locator('.af2-status > .v2f-mod-hud');
  const block = app.locator('#blocks .block').first();
  await page.waitForTimeout(700);
  await block.click();
  await expect(app.locator('.af2-status .af2-status-notice')).toHaveText('');

  await block.hover();
  await expect(hud).toBeVisible();
  await expect(hud).toContainText('Shift+click: multi-select');

  await app.locator('#blocks .port').first().hover({ force: true });
  await expect(hud).toContainText('Shift+drag: slide pin');
  expect(errors).toEqual([]);
});
