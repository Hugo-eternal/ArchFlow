// GT4 (user 2026-12-09: 最重要的是使用者可以選擇用甘特圖／時間軸來起始時程規劃，自由切換顯示): a new schedule starts in the
// view chosen on the start screen (起始檢視, next to 範本｜空白設計) or in the new-design dialog; each design keeps its own.
import { test, expect } from '@playwright/test';
import { openIndex, engine } from './helpers.js';

test('start screen: 起始檢視 appears for a schedule, 甘特 changes the preview and opens the new schedule in the Gantt chart', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  const choice = app.locator('.af2-start-form .v2f-startview');
  await app.getByRole('radio', { name: /^架構圖設計/ }).click();
  await expect(choice).toBeHidden();
  await app.getByRole('radio', { name: /^專案時程設計/ }).click();
  await expect(choice).toBeVisible();
  await expect(choice.getByRole('radiogroup', { name: '起始檢視' })).toBeVisible();
  await expect(choice.getByRole('radio', { name: '時間軸', exact: true })).toHaveAttribute('aria-checked', 'true');
  // the start screen shows no toolbar view switch of its own
  await expect(app.getByRole('radio', { name: '甘特', exact: true })).toHaveCount(1);
  await expect(app.locator('.af2-board-stage svg.v2f-gpv')).toHaveCount(0);
  await choice.getByRole('radio', { name: '甘特', exact: true }).click();
  await expect(choice.getByRole('radio', { name: '甘特', exact: true })).toHaveAttribute('aria-checked', 'true');
  await expect(app.locator('.af2-board-stage svg.v2f-gpv')).toBeVisible();
  await expect(app.locator('.af2-board-stage > svg:not(.v2f-gpv)').first()).toBeHidden();
  // ← / → choose too
  await choice.getByRole('radio', { name: '甘特', exact: true }).press('ArrowLeft');
  await expect(choice.getByRole('radio', { name: '時間軸', exact: true })).toHaveAttribute('aria-checked', 'true');
  await expect(app.locator('.af2-board-stage svg.v2f-gpv')).toHaveCount(0);
  await choice.getByRole('radio', { name: '時間軸', exact: true }).press('ArrowRight');
  await app.getByRole('button', { name: '建立專案' }).click();
  await expect(app.locator('#view > .v2f-gantt')).toBeVisible();
  expect(await engine(page).evaluate(() => [window.afScheduleView(), window.afGantt.active()])).toEqual(['gantt', true]);
  await expect(app.locator('.af2-cmdbar .v2f-viewseg [data-view="gantt"]')).toHaveAttribute('aria-checked', 'true');
  // and it is still switched freely
  await app.locator('.af2-cmdbar .v2f-viewseg [data-view="timeline"]').click();
  await expect(app.locator('#view > .v2f-gantt')).toBeHidden();
  // the saved project says so
  await app.locator('.af2-cmdbar .v2f-viewseg [data-view="gantt"]').click();
  expect((await engine(page).evaluate(() => projectData())).designs[0].view).toBe('gantt');
  expect(errors).toEqual([]);
});

test('new-design dialog: 起始檢視 for a schedule; each design keeps its own view', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await app.getByRole('radio', { name: /^架構圖設計/ }).click();
  await app.getByRole('button', { name: '建立專案' }).click();
  await page.waitForTimeout(600);
  const addDesign = async (name, view) => {
    await app.locator('.af2-crumbs button').last().click();
    await expect(app.locator('#designManagerDialog')).toBeVisible();
    const row = app.locator('#managedViewRow');
    await app.locator('#managedDesignType').selectOption('function');
    await expect(row).toBeHidden();
    await app.locator('#managedDesignType').selectOption('schedule');
    await expect(row).toBeVisible();
    await expect(app.locator('#managedDesignView')).toHaveValue('timeline');      // every time the dialog opens
    await app.locator('#managedDesignName').fill(name);
    if (view) await app.locator('#managedDesignView').selectOption(view);
    await app.getByRole('button', { name: '儲存設計' }).click();
    await page.waitForTimeout(500);
  };
  await addDesign('時程 G', 'gantt');
  expect(await engine(page).evaluate(() => [currentDesign().name, window.afScheduleView()])).toEqual(['時程 G', 'gantt']);
  await expect(app.locator('#view > .v2f-gantt')).toBeVisible();
  await addDesign('時程 T');
  expect(await engine(page).evaluate(() => [currentDesign().name, window.afScheduleView()])).toEqual(['時程 T', 'timeline']);
  await expect(app.locator('#view > .v2f-gantt')).toBeHidden();
  // back to the first schedule: still the Gantt chart; the architecture design has no view switch
  const views = await engine(page).evaluate(() => designs.map(d => { activateDesign(d.id); return [d.name, window.afScheduleView()]; }));
  expect(views.slice(1)).toEqual([['時程 G', 'gantt'], ['時程 T', 'timeline']]);
  expect(views[0][1]).toBe(null);
  // rename and duplicate do not show the row
  await engine(page).evaluate(() => activateDesign(designs[1].id));
  await engine(page).evaluate(() => openDesignManager('duplicate'));
  await expect(app.locator('#managedViewRow')).toBeHidden();
  await app.getByRole('button', { name: '儲存設計' }).click();
  await page.waitForTimeout(400);
  expect(await engine(page).evaluate(() => [currentDesign().name, window.afScheduleView()])).toEqual(['時程 G 副本', 'gantt']);
  expect(errors).toEqual([]);
});
