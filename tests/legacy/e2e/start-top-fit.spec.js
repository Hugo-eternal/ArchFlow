// UX1 (critique 2026-12-08 S1): the start screen's top bar cut off its last buttons between about 1367 and 1780 px
// (開啟 JSON 專案 showed 「開」, 返回編輯 after 新建 not at all). Now the tagline and then the tool names give way.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

for (const width of [1440, 1536, 1680, 1920]) {
  test(`start top bar keeps 開啟 JSON 專案 and 返回編輯 whole at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const { app, errors } = await openIndex(page);
    const clipped = () => engine(page).evaluate(() => window.afStartTop.clipped());
    await expect.poll(clipped).toEqual([]);
    await expect(app.getByRole('button', { name: '開啟 JSON 專案' })).toBeInViewport({ ratio: 1 });
    await createProject(page, app, { start: '範本' });
    await app.getByRole('button', { name: '新建', exact: true }).click();
    await expect(app.getByRole('button', { name: '返回編輯' })).toBeInViewport({ ratio: 1 });
    await expect.poll(clipped).toEqual([]);
    // UX20: the seven tools (FP1) stay in the bar as icons only, named in the hint
    const tools = app.locator('.af2-start-top .af2-tool-entry');
    await expect(tools).toHaveCount(7);
    for (const t of await tools.all()) {
      await expect(t).toBeInViewport({ ratio: 1 });
      await expect(t.locator('span')).toBeHidden();
      const [label, title] = await t.evaluate(e => [e.getAttribute('aria-label'), e.dataset.tip || '']);   // VS39: the app's tooltip
      expect(label).toBeTruthy(); expect(title.startsWith(label)).toBe(true);
    }
    expect(errors).toEqual([]);
  });
}
