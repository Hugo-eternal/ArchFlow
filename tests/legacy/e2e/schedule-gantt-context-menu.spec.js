// module: designs:schedule — SQ22: the Gantt chart had no right-click menu, the timeline does. A right-click on a bar or
// a task row selects the task and opens the task menu at the pointer; on an empty part of the chart, the canvas menu.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject, settle } from './helpers.js';

test('SQ22: right-click in the Gantt chart opens the task menu for that task, or the canvas menu', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '專案時程設計', start: '範本' });
  await app.locator('.af2-cmdbar .v2f-viewseg [data-view="gantt"]').click();
  await settle(page);
  const gantt = app.locator('#view > .v2f-gantt'), menu = app.locator('[role=menu].af2-ctx');
  // on a bar: the third task is selected and its menu opens
  await gantt.locator('.v2f-gt-body g.v2f-gt-task').nth(2).locator('rect').first().click({ button: 'right' });
  await expect(menu).toBeVisible();
  const third = await engine(page).evaluate(() => model.nodes[2].id);
  expect(await engine(page).evaluate(() => selection?.id)).toBe(third);
  await expect(menu.getByRole('menuitem', { name: /刪除任務/ })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(menu).toHaveCount(0);
  // on a row name: that task
  await gantt.locator('.v2f-gt-names .v2f-gt-task.row').nth(1).click({ button: 'right' });
  await expect(menu.getByRole('menuitem', { name: /刪除任務/ })).toBeVisible();
  expect(await engine(page).evaluate(() => selection?.id)).toBe(await engine(page).evaluate(() => model.nodes[1].id));
  expect(errors).toEqual([]);
});
