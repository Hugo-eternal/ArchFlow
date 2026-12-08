// UX17 (critique 2026-12-08 SC3): every task was one step apart (7 天 and 21 天 looked the same), a blank schedule's main
// button said 接續任務 and the greyed-out 新增分支 gave no reason.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

test('date scale: gaps follow the dates, saved with the design, undo returns to equal spacing', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '專案時程設計', start: '範本' });
  const xs = () => engine(page).evaluate(() => model.nodes.map(n => n.axisX));
  const eq = await xs(), steps = a => a.slice(1).map((x, i) => x - a[i]);
  expect(new Set(steps(eq)).size).toBe(1);                                 // equal spacing by default
  const btn = app.locator('.af2-cmdbar .v2f-datescale');
  await expect(btn).toBeVisible();
  await expect(btn).toHaveText('依日期比例');
  await expect(btn).toHaveAttribute('aria-pressed', 'false');
  await btn.click();
  await expect(btn).toHaveAttribute('aria-pressed', 'true');
  await expect(app.locator('.af2-status-notice')).toContainText('依日期比例');
  // 規劃 11/30 → 設計 12/07 (7 d) → 開發 12/21 (14 d) → 測試 01/11 (21 d) → 發行 01/25 (14 d)
  const d = steps(await xs());
  expect(d[1] / d[0]).toBeCloseTo(2, 1);
  expect(d[2] / d[0]).toBeCloseTo(3, 1);
  expect(d[3]).toBe(d[1]);
  expect(Math.min(...d)).toBeGreaterThanOrEqual(260);                        // cards never overlap
  // cards follow their points and do not overlap
  const overlap = await engine(page).evaluate(() => { const r = [...document.querySelectorAll('#world .axis-task')].map(c => c.getBoundingClientRect()); return r.some((a, i) => r.some((b, j) => i < j && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom)); });
  expect(overlap).toBe(false);
  // kept by the project file
  expect(await engine(page).evaluate(() => validateDiagram(JSON.parse(JSON.stringify(model))).afDateScale)).toBe(true);
  // undo: equal spacing again
  await app.getByRole('button', { name: '復原' }).click();
  await expect.poll(xs).toEqual(eq);
  await expect(btn).toHaveAttribute('aria-pressed', 'false');
  expect(errors).toEqual([]);
});

test('blank schedule: the main button reads 新增任務 and the disabled 新增分支 says why', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '專案時程設計', start: '空白' });
  const add = app.locator('.af2-cmdbar .af2-tool[data-cmd="add"]'), branch = app.locator('.af2-cmdbar .af2-tool[data-cmd="branch"]');
  await expect(add).toHaveText('新增任務');
  await expect(add).toHaveAttribute('data-tip', '新增任務（A）');
  await expect(branch).toBeDisabled();
  await expect(branch).toHaveAttribute('data-tip', '新增分支（B）：先新增任務');
  await add.click();
  await expect.poll(() => engine(page).evaluate(() => model.nodes.length)).toBe(1);
  await expect(add).toHaveText('接續任務');
  await expect(add).toHaveAttribute('data-tip', '接續任務（A）');
  // with a task selected 新增分支 works and keeps its own tip; with nothing selected it says to select one
  await expect(branch).toBeEnabled();
  await expect(branch).toHaveAttribute('data-tip', '新增分支（B）');
  await app.locator('#view').click({ position: { x: 600, y: 600 } });      // empty canvas: nothing selected
  await expect(branch).toBeDisabled();
  await expect(branch).toHaveAttribute('data-tip', '新增分支（B）：先選取一個任務');
  expect(errors).toEqual([]);
});

test('date scale is only offered in schedules', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { name: 'E2E 架構' });
  await expect(app.locator('.af2-cmdbar .af2-tool').first()).toBeVisible();
  await expect(app.locator('.af2-cmdbar .v2f-datescale')).toBeHidden();
  expect(errors).toEqual([]);
});
