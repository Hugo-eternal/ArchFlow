// module: shell — v2-fix U4 (UI review): floating parts covered each other and the diagram. 適合畫面 keeps the
// legend (top) and the zoom control (bottom) off the diagram; the floating selection bar avoids the zoom
// control and the tips card; it steps aside while a context menu is open.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

const overlap = (a, b) => Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));

test('fit margins, selection bar placement, context menu', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { start: '範本' });
  const f = engine(page);
  await f.evaluate(() => { const n = model.nodes[3]; n.x = 700; n.y = 760; render(); commit(); });
  await app.getByRole('button', { name: '適合畫面' }).first().click();
  await page.waitForTimeout(300);
  const zoom = await app.locator('.zoomtools').boundingBox(), legend = await app.locator('#v2fLegend').boundingBox();
  for (const b of await app.locator('#blocks .block').all()) { const r = await b.boundingBox(); expect(overlap(r, zoom)).toBe(0); expect(overlap(r, legend)).toBe(0); }
  await f.evaluate(() => { const e = model.edges.find(e => e.kind === 'power'); select({ type: 'edge', id: e.id }); render(); });
  await page.waitForTimeout(500);
  const bar = await app.locator('.af2-selbar').boundingBox(), tips = await app.locator('.af2-tips').boundingBox();
  expect(overlap(bar, zoom)).toBe(0);
  if (tips) expect(overlap(bar, tips)).toBe(0);
  await f.evaluate(() => select({ type: 'node', id: model.nodes[0].id }));
  const b0 = await app.locator('#blocks .block').first().boundingBox();
  await page.mouse.click(b0.x + 40, b0.y + 30, { button: 'right' });
  await expect(app.locator('[role=menu]')).toBeVisible();
  await expect(app.locator('.af2-selbar')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(app.locator('.af2-selbar')).toBeVisible();
  expect(errors).toEqual([]);
});
