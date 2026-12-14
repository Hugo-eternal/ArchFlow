// UX6 (critique 2026-12-08 F1): pictures in a flowchart were kept only in memory; after saving and reopening the
// project they were gone. Now they are saved with the project JSON and come back.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { openIndex, engine, createProject } from './helpers.js';

// an 8 × 6 PNG
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAgAAAAGCAIAAABxZ0isAAAAFElEQVR4nGPUjuliwAaYsIrSSQIAoY8BHSwg2+kAAAAASUVORK5CYII=', 'base64');

test('flowchart pictures are saved with the project and come back when it is opened', async ({ page, browser }, info) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { name: 'E2E pictures', type: '流程圖設計', start: '範本' });
  await expect.poll(() => !!page.frame({ name: 'af2-flow-frame' })).toBe(true);
  const fl = page.frame({ name: 'af2-flow-frame' });
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), fl.getByRole('button', { name: /插入圖片/ }).first().click()]);
  await chooser.setFiles({ name: 'scope.png', mimeType: 'image/png', buffer: PNG });
  await expect.poll(() => fl.evaluate(() => window.__flow.images().length)).toBe(1);
  await expect(app.getByText('已插入圖片，會隨專案 JSON 一起儲存。').first()).toBeVisible();   // the shell's toast
  await expect(fl.locator('.fl-imgnote')).toHaveCount(0);
  // save through the shell's 儲存: the JSON carries the picture
  const [d] = await Promise.all([page.waitForEvent('download'), app.getByRole('button', { name: '儲存', exact: true }).click()]);
  const file = info.outputPath('pictures.json'); await d.saveAs(file);
  const saved = JSON.parse(fs.readFileSync(file, 'utf8'));
  const imgs = saved.designs[0].diagram.afFlowImages;
  expect(Object.keys(imgs)).toHaveLength(1);
  expect(Object.values(imgs)[0].url).toMatch(/^data:image\/png;base64,/);
  // FQ22: the shell's old toast said the pictures were not saved (it is closed as it appears, 400 ms after the click)
  await engine(page).evaluate(() => new Promise(r => setTimeout(r, 900)));
  expect(await engine(page).evaluate(() => [...document.querySelectorAll('.af2-toast')].filter(t => t.textContent.includes('沒有存進專案檔') && getComputedStyle(t).visibility !== 'hidden').length)).toBe(0);
  // open it in a fresh browser profile: the picture is drawn again
  const ctx = await browser.newContext({ viewport: { width: 1500, height: 950 } });
  const p2 = await ctx.newPage();
  const again = await openIndex(p2);
  const [ch2] = await Promise.all([p2.waitForEvent('filechooser'), again.app.getByRole('button', { name: '開啟 JSON 專案' }).click()]);
  await ch2.setFiles(file);
  await expect.poll(() => p2.frame({ name: 'af2-flow-frame' })?.evaluate(() => window.__flow?.images().length).catch(() => 0)).toBe(1);
  const f2 = p2.frame({ name: 'af2-flow-frame' });
  await expect(f2.locator('.fl-image image, image[href^="data:image/png"]').first()).toBeAttached();
  expect([...errors, ...again.errors]).toEqual([]);
  await ctx.close();
});
