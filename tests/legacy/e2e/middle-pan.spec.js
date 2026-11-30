// module: shell — v2-fix U12 (UI review): dragging with the middle button did not pan; pressed over a block it
// selected the block instead. The middle button now pans from anywhere on the canvas and selects nothing.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

test('middle-button drag pans the canvas, also over a block', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { start: '範本' });
  const f = engine(page);
  await f.evaluate(() => select(null));
  const cam = () => f.evaluate(() => ({ x: camera.x, y: camera.y }));
  for (const over of ['blank', 'block']) {
    const b = await app.locator('#blocks .block').nth(1).boundingBox();
    const [x, y] = over === 'block' ? [b.x + 30, b.y + 20] : [b.x + b.width / 2, b.y - 80];
    const c0 = await cam();
    await page.mouse.move(x, y); await page.mouse.down({ button: 'middle' }); await page.mouse.move(x - 120, y - 60, { steps: 6 }); await page.mouse.up({ button: 'middle' });
    const c1 = await cam();
    expect(Math.round(c1.x - c0.x), over).toBe(-120);
    expect(Math.round(c1.y - c0.y), over).toBe(-60);
    expect(await f.evaluate(() => selection), over).toBe(null);
  }
  expect(errors).toEqual([]);
});
