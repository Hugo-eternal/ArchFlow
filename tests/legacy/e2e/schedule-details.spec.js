// SD6 (時程設計評審 P2): the editing area's details — the canvas title is in view when a template opens, the first-run
// tips card leaves the Gantt chart alone, the 季 scale stops a period past the last task, and today is graphite (red is
// for conflicts).
import { test, expect } from '@playwright/test';
import { openIndex, engine } from './helpers.js';

test('SD6: title in view on opening; tips off the Gantt chart; the quarter grid ends; today is graphite', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await app.getByRole('radio', { name: /^專案時程設計/ }).click();
  await app.getByRole('radio', { name: /產品開發流程/ }).click();
  await app.getByRole('button', { name: '建立專案' }).click();
  const f = engine(page);
  await expect(app.locator('#inspector .af16-overview')).toBeVisible();
  // the title text above the tasks is inside the view (it opened 29 px above it)
  await expect.poll(() => f.evaluate(() => { const v = document.getElementById('view').getBoundingClientRect(), t = document.querySelector('.free-text').getBoundingClientRect(); return Math.round(t.top - v.top); })).toBeGreaterThanOrEqual(16);
  // Gantt: the tips card becomes the 操作提示 pill instead of covering the rows
  await expect(app.locator('.af2-tips')).toBeVisible();
  await app.locator('.af2-cmdbar .v2f-viewseg [data-view="gantt"]').click();
  const gantt = app.locator('#view > .v2f-gantt');
  await expect(gantt).toBeVisible();
  await expect.poll(() => f.evaluate(() => { const c = document.querySelector('.af2-tips'); return !c || c.classList.contains('v2f-tips-mini') || !c.getClientRects().length; })).toBe(true);
  // 季: the grid stops about a quarter after the last task instead of running on for years
  await gantt.locator('[data-zoom="quarter"]').click();
  await expect(gantt.locator('[data-zoom="quarter"]')).toHaveAttribute('aria-checked', 'true');
  const w = await f.evaluate(() => { const b = document.querySelector('#view > .v2f-gantt'); return [b.querySelector('.v2f-gt-body svg').getBoundingClientRect().width, b.clientWidth]; });
  expect(w[0]).toBeLessThan(w[1] / 2);
  const quarters = await gantt.locator('.v2f-gt-head text').allTextContents();
  expect(quarters.filter(t => /^Q\d$/.test(t)).length).toBeLessThanOrEqual(5);
  // today: graphite line and label
  await expect(gantt.locator('.v2f-gt-body line[stroke-dasharray="3 3"]')).toHaveAttribute('stroke', '#33414F');
  expect(await gantt.locator('.v2f-gt-body text.today').evaluate(t => getComputedStyle(t).fill)).toBe('rgb(51, 65, 79)');
  expect(errors).toEqual([]);
});
