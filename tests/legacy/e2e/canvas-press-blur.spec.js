// module: shell — SQ20: the canvas takes no focus on a press (the engine prevents it), so a field being edited elsewhere
// kept the focus: click the project name, click the canvas, press F, and the project was renamed 「f」 (schedule and
// architecture alike). A press on the canvas now leaves the field; the key reaches the canvas.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject, settle } from './helpers.js';

for (const type of ['專案時程設計', '架構圖設計']) {
  test(`SQ20: ${type}: a press on the canvas leaves the project name field`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const { app, errors } = await openIndex(page);
    await createProject(page, app, { type, name: 'Plan', start: '範本' });
    const f = engine(page), name = app.locator('input.af2-project-name');
    await name.click();
    await expect(name).toBeFocused();
    const view = await f.evaluate(() => { const r = document.getElementById('view').getBoundingClientRect(); return { x: r.left + r.width * 0.5, y: r.top + r.height - 60 }; });
    const frame = await page.locator('#app').boundingBox();
    await page.mouse.click(frame.x + view.x, frame.y + view.y);
    await expect(name).not.toBeFocused();
    await page.keyboard.press('f');
    await settle(page);
    expect(await f.evaluate(() => projectMeta.name)).toBe('Plan');
    expect(errors).toEqual([]);
  });
}
