// ZM1 (user report 2026-12-07): with the browser zoomed in (150 %: a 1000 px wide window), a project opened from the
// start screen's 「開啟 JSON 專案」 was fitted whole into the narrow canvas, down to 45 %, so its text was tiny.
// It now opens at a readable zoom like a template (at least 75 %, from the left edge; F still fits the whole drawing).
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

test('a project opened from the start screen at 150 % browser zoom opens at a readable zoom', async ({ browser }, info) => {
  let file;
  { const ctx = await browser.newContext({ viewport: { width: 1500, height: 950 } }); const page = await ctx.newPage();
    const { app } = await openIndex(page); await createProject(page, app, { name: 'ZM1', start: '範本' });
    const [d] = await Promise.all([page.waitForEvent('download'), app.getByRole('button', { name: '儲存', exact: true }).click()]);
    file = info.outputPath('zm1.json'); await d.saveAs(file); await ctx.close(); }
  const ctx = await browser.newContext({ viewport: { width: 1000, height: 633 }, deviceScaleFactor: 1.5 }); const page = await ctx.newPage();
  const { app, errors } = await openIndex(page);
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), app.getByRole('button', { name: '開啟 JSON 專案' }).click()]);
  await chooser.setFiles(file);
  await expect.poll(() => engine(page).evaluate(() => projectMeta.name)).toBe('ZM1');
  await expect.poll(() => engine(page).evaluate(() => Math.round(camera.z * 100))).toBeGreaterThanOrEqual(75); // was 45
  // the first block is on screen
  const onScreen = await engine(page).evaluate(() => { const v = document.getElementById('view').getBoundingClientRect(), r = document.getElementById(model.nodes[0].id).getBoundingClientRect(); return r.left >= v.left && r.right <= v.right && r.top >= v.top && r.bottom <= v.bottom; });
  expect(onScreen).toBe(true);
  expect(errors).toEqual([]);
  await ctx.close();
});
