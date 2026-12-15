// LB1 (user 2026-12-15: 元件庫的方塊不能編輯大小): the MCU from the parts library has a pin at 80 % of its right side;
// its hit circle lay over the resize corner, so dragging the corner pulled a wire and the block kept its size.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject, settle } from './helpers.js';

test('a parts-library MCU resizes from its corner, at 100 % and zoomed out', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { name: 'E2E 元件庫縮放', start: '空白設計' });
  const f = engine(page);
  await app.getByRole('button', { name: '元件庫' }).click();
  await app.locator('.af2-parts-grid li.af2-tile').filter({ hasText: 'MCU 微控制器' }).first().click();
  await settle(page);
  const id = await f.evaluate(() => model.nodes.at(-1).id);
  const size = () => f.evaluate(id => { const n = model.nodes.find(n => n.id === id); return [n.w, n.h]; }, id);
  const corner = () => f.evaluate(id => { const r = document.getElementById(id).querySelector(':scope > .resize').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, id);
  const drag = async (dx, dy) => { const [x, y] = await corner(); await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + dx, y + dy, { steps: 8 }); await page.mouse.up(); await settle(page); };
  await page.mouse.click(700, 840); // leave the name field the new block opens with
  const [w0, h0] = await size();
  await drag(80, 60);
  const [w1, h1] = await size();
  expect(w1).toBeGreaterThan(w0);
  expect(h1).toBeGreaterThan(h0);
  const edges = await f.evaluate(() => model.edges.length);
  await f.evaluate(() => { camera.z = 0.5; applyCamera(); });
  await drag(40, 30);
  const [w2, h2] = await size();
  expect(w2).toBeGreaterThan(w1);
  expect(h2).toBeGreaterThan(h1);
  expect(await f.evaluate(() => model.edges.length)).toBe(edges); // no wire was started from the GPIO pin
  expect(errors).toEqual([]);
});
