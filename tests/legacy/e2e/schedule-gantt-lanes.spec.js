// GT8 (user 2026-12-09: 分支收折): a branch folds into one summary row; arrows end on it; selecting one of its tasks opens
// it; kept with the design; export shows the same rows.
import { test, expect } from '@playwright/test';
import { openIndex, engine } from './helpers.js';

test('fold a branch into a summary row; arrows, selection, saving and export', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await app.getByRole('radio', { name: /^專案時程設計/ }).click();
  await app.getByRole('radio', { name: /產品開發流程/ }).click();          // three work streams
  await app.getByRole('button', { name: '建立專案' }).click();
  await page.waitForTimeout(800);
  await app.locator('.af2-cmdbar .v2f-viewseg [data-view="gantt"]').click();
  const gantt = app.locator('#view > .v2f-gantt');
  const lanes = await engine(page).evaluate(() => window.afGantt.rows().map(g => [g.lane, g.tasks.length]));
  expect(lanes).toEqual([[0, 8], [1, 1], [2, 3]]);
  // the main line has no fold button; each branch has one
  const btns = gantt.locator('.v2f-gt-lanebtn');
  await expect(btns).toHaveCount(2);
  await expect(btns.nth(1)).toHaveAttribute('aria-expanded', 'true');
  const arrows = () => gantt.locator('.v2f-gt-body path[marker-end]').count();
  const all = await arrows(), inside = await engine(page).evaluate(() => model.edges.filter(e => {
    const a = model.nodes.find(n => n.id === e.a.node), b = model.nodes.find(n => n.id === e.b.node);
    return (a.graphLane || 0) === 2 && (b.graphLane || 0) === 2;
  }).length);
  const steps = await engine(page).evaluate(() => past.length);
  await btns.nth(1).click();
  await expect(gantt.locator('.v2f-gt-lanebtn').nth(1)).toHaveAttribute('aria-expanded', 'false');
  // 8 + 1 + one summary row
  await expect(gantt.locator('.v2f-gt-names .row')).toHaveCount(10);
  await expect(gantt.locator('.v2f-gt-names .row.sum')).toHaveText('3 個任務（已收起）');
  await expect(gantt.locator('.v2f-gt-body g.v2f-gt-sum')).toContainText('3 個任務');
  expect(await arrows()).toBe(all - inside);                             // arrows inside the branch are not drawn
  expect(await engine(page).evaluate(() => [window.afGanttSettings().collapsed, projectData().designs[0].gantt, past.length])).toEqual([[2], { collapsed: [2] }, steps]);
  // export: the same rows
  const svg = await engine(page).evaluate(() => exportSvgDocument(false).source);
  expect(svg).toContain('（已收起）');
  expect(svg).not.toContain('>驅動程式開發</text>');                       // no row of its own (the summary tooltip lists it)
  // clicking the summary row opens it
  await gantt.locator('.v2f-gt-names .row.sum').click();
  await expect(gantt.locator('.v2f-gt-names .row')).toHaveCount(12);
  // selecting a task in a folded branch (task list, ↑ ↓) opens it
  await gantt.locator('.v2f-gt-lanebtn').nth(1).click();
  await expect(gantt.locator('.v2f-gt-names .row.sum')).toHaveCount(1);
  await engine(page).evaluate(() => select({ type: 'node', id: model.nodes.find(n => n.title === '驅動程式開發').id }));
  await expect(gantt.locator('.v2f-gt-names .row.sel')).toHaveText('驅動程式開發');
  expect(await engine(page).evaluate(() => window.afGanttSettings().collapsed)).toEqual([]);
  expect(errors).toEqual([]);
});
