// GT5: in the Gantt view, 匯出與預覽 makes the Gantt chart (PNG / SVG); in the timeline view it is unchanged.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { openIndex, createProject, engine, settle } from './helpers.js';

test('export in the Gantt view: the dialog says so and the downloaded SVG is the Gantt chart; the timeline view is unchanged', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '專案時程設計', start: '範本' });
  const dialog = app.locator('#scheduleExportDialog'), sub = dialog.locator('.se-subtitle');
  // timeline view: as before
  await app.getByRole('button', { name: '匯出' }).first().click();
  await expect(dialog).toBeVisible();
  await expect(sub).toHaveText('完整分支圖，包含手動調整後的位置；不包含編輯介面。');
  await dialog.getByRole('button', { name: '取消' }).click();
  // Gantt view
  await app.locator('.af2-cmdbar .v2f-viewseg [data-view="gantt"]').click();
  await app.getByRole('button', { name: '匯出' }).first().click();
  await expect(sub).toHaveText('甘特圖：每個任務一列，刻度為目前的「週」，可在甘特圖左上角切換；圖下附狀態與分支圖例；不包含編輯介面。');
  await expect(app.locator('#seImage')).toBeVisible();
  await expect(app.locator('#seMeta')).toContainText('px');
  await app.locator('#seFormat').selectOption('svg');
  await expect(app.locator('#seDownload')).toHaveText('下載 SVG');
  await expect(app.locator('#seDownload')).toBeEnabled();
  const [dl] = await Promise.all([page.waitForEvent('download'), app.locator('#seDownload').click()]);
  const svg = fs.readFileSync(await dl.path(), 'utf8');
  expect(svg).toContain('v2f-gx-body');
  for (const t of ['入門時程', '規劃', '設計', '開發', '測試', '發行']) expect(svg).toContain(t);
  expect(svg).not.toContain('axis-task');
  expect(errors).toEqual([]);
});

// CR2 (評審 P1, user chose 狀態色＋分支色邊): a branch is named after its first task and has one colour, on its header,
// its rows in the task list and the left edge of its bars (the bars keep their status colours). The export lists what
// the colours and marks mean, and the export dialog names the current scale, month and quarter included.
test('CR2: branch names and colours on screen and in the export legend; the dialog names the scale', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await app.getByRole('radio', { name: /^專案時程設計/ }).click();
  await app.getByRole('radio', { name: /產品開發流程/ }).click();          // three work streams
  await app.getByRole('button', { name: '建立專案' }).click();
  await app.locator('.af2-cmdbar .v2f-viewseg [data-view="gantt"]').click();
  await settle(page);   // the chart is redrawn while the new project settles; a swatch read during a redraw was detached ("" colour) in a full run
  const rows = await engine(page).evaluate(() => window.afGantt.rows().map(g => [g.lane, g.name, g.color, g.tasks[0].title]));
  expect(rows[0].slice(1, 3)).toEqual(['主線', null]);
  expect(rows.length).toBe(3);
  for (const [lane, name, color, first] of rows.slice(1)) {
    expect(name).toBe('分支 ' + lane + ' · ' + first);
    expect(color).toMatch(/^#[0-9a-f]{6}$/i);
  }
  const gantt = app.locator('#view > .v2f-gantt');
  const heads = gantt.locator('.v2f-gt-names .grp');
  await expect(heads.locator('span')).toHaveText(rows.map(r => r[1]));
  const swatch = await heads.nth(1).locator('b').evaluate(b => getComputedStyle(b).backgroundColor);
  const edge = await gantt.locator('.v2f-gt-names .row').nth(-1).evaluate(r => getComputedStyle(r).boxShadow);
  const rgb = h => 'rgb(' + [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join(', ') + ')';
  expect(swatch).toBe(rgb(rows[1][2]));
  expect(edge).toContain(rgb(rows[2][2]));
  // the export: legend with the statuses in use and both branches
  await engine(page).evaluate(() => { model.nodes[0].afStatus = 'done'; model.nodes[1].afStatus = 'doing'; render(); });
  const svg = await engine(page).evaluate(() => exportSvgDocument(false).source);
  const legend = svg.slice(svg.indexOf('v2f-gx-legend'));
  for (const t of ['已完成', '進行中', '里程碑／期限', rows[1][1], rows[2][1]]) expect(legend).toContain('>' + t + '</text>');
  expect(legend).toContain(`fill="${rows[1][2]}"`);
  // the dialog names the current scale
  await gantt.locator('[data-zoom="month"]').click();
  await app.getByRole('button', { name: '匯出' }).first().click();
  await expect(app.locator('#scheduleExportDialog .se-subtitle')).toHaveText('甘特圖：每個任務一列，刻度為目前的「月」，可在甘特圖左上角切換；圖下附狀態與分支圖例；不包含編輯介面。');
  expect(errors).toEqual([]);
});
