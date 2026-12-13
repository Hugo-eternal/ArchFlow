// UX14 (critique 2026-12-08 A2): the 整理預覽 apply button was below the fold at 1440 × 900.
import { test, expect } from '@playwright/test';
import { openIndex, settle } from './helpers.js';

test('整理預覽: 確認套用 is visible without scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  // the automotive example: the dialog's metrics and notes are tallest there
  await app.getByRole('textbox', { name: '專案名稱' }).last().fill('E2E 整理');
  await app.getByRole('radio', { name: /車用顯示器架構/ }).click();
  await app.getByRole('button', { name: '建立專案' }).click();
  await settle(page);
  await app.getByRole('button', { name: '整理預覽' }).click();
  await expect(app.locator('#v4Dialog')).toBeVisible();
  await expect(app.locator('#v4Apply')).toBeInViewport({ ratio: 1 });
  await expect(app.locator('#v4Cancel')).toBeInViewport({ ratio: 1 });
  expect(errors).toEqual([]);
});

// AQ34: in a 768-high window the metric cards (無效路徑 … 線長) were under the sticky action bar until scrolled.
test('AQ34: 整理預覽 metrics are visible above the action bar at 1366 × 768', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  const { app, errors } = await openIndex(page);
  await app.getByRole('textbox', { name: '專案名稱' }).last().fill('E2E 整理');
  await app.getByRole('radio', { name: /車用顯示器架構/ }).click();
  await app.getByRole('button', { name: '建立專案' }).click();
  await settle(page);
  await app.getByRole('button', { name: '整理預覽' }).click();
  await expect(app.locator('#v4Dialog')).toBeVisible();
  await settle(page);
  const r = await app.locator('#v4Dialog').evaluate(d => { const bar = d.querySelector('.v4-bottom').getBoundingClientRect().top; return [...d.querySelectorAll('.v4-metric')].map(m => m.getBoundingClientRect().bottom <= bar); });
  expect(r.length).toBeGreaterThan(0);
  expect(r.every(Boolean)).toBe(true);
  await expect(app.locator('#v4Apply')).toBeInViewport({ ratio: 1 });
  expect(errors).toEqual([]);
});

// AQ21: the 原圖 pane drew the organizer's own guess of the names: VBAT and 3V3 three times (the canvas shows each net's
// name once), 「VBAT 3V3_AON」 on top of each other, slanted leaders, and 標註衝突 3 while the diagram check said 0. It now
// draws and counts the names as the canvas shows them.
test('AQ21: 整理預覽 原圖 shows the names as the canvas does', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await app.getByRole('textbox', { name: '專案名稱' }).last().fill('E2E 整理');
  await app.getByRole('radio', { name: /車用顯示器架構/ }).click();
  await app.getByRole('button', { name: '建立專案' }).click();
  await settle(page);
  const canvas = await app.locator('#edges').evaluate(g => [...g.querySelectorAll('text.netlabel')].filter(t => t.getAttribute('visibility') !== 'hidden' && t.style.display !== 'none').map(t => t.textContent.trim()).sort());
  await app.getByRole('button', { name: '整理預覽' }).click();
  await expect(app.locator('#v4Dialog')).toBeVisible();
  await expect(app.locator('#v4Apply')).toBeEnabled({ timeout: 30000 });
  const r = await app.locator('#v4Dialog').evaluate(d => ({
    names: [...d.querySelectorAll('#v4Before .ui-label')].map(t => t.textContent.trim()).sort(),
    leaders: d.querySelectorAll('#v4Before .ui-leader').length,
    conflicts: [...d.querySelectorAll('.v4-metric')].find(m => /標註衝突/.test(m.textContent))?.querySelector('strong')?.textContent.replace(/\s+/g, ''),
  }));
  expect(r.names).toEqual(canvas);
  expect(r.leaders).toBe(0);
  expect(r.conflicts).toMatch(/^0→/);
  expect(errors).toEqual([]);
});
