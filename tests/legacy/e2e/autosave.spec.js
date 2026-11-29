// module: core — v2-fix N3: unsaved work is autosaved in the browser and offered back on the next start.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

test('autosave: an edited project survives a reload; discard and save remove the copy', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { name: 'E2E 暫存', start: '範本' });
  const f = engine(page);
  const title = await f.evaluate(() => { const n = model.nodes[0]; n.title = '暫存測試方塊'; render(); commit(); return n.title; });
  const count = await f.evaluate(() => model.nodes.length);
  await expect.poll(() => f.evaluate(() => window.afAutosave.read()?.name), { timeout: 6000 }).toBe('E2E 暫存');

  // reload: the dialog offers the copy; restore brings the edit back, still marked unsaved
  await page.reload();
  const dialog = page.frameLocator('#app').locator('#v2fRecover');
  await expect(dialog).toBeVisible({ timeout: 20000 });
  await expect(dialog).toContainText('E2E 暫存');
  await dialog.getByRole('button', { name: '恢復' }).click();
  const f2 = engine(page);
  await expect.poll(() => f2.evaluate(() => projectMeta.started)).toBe(true);
  expect(await f2.evaluate(() => [model.nodes.length, model.nodes.some(n => n.title === '暫存測試方塊'), projectMeta.name, projectMeta.dirty])).toEqual([count, true, 'E2E 暫存', true]);
  expect(title).toBe('暫存測試方塊');

  // saving the JSON removes the copy
  await f2.evaluate(() => { projectMeta.dirty = false; });
  await expect.poll(() => f2.evaluate(() => window.afAutosave.read()), { timeout: 6000 }).toBe(null);

  // discard: the copy is removed and the start screen stays
  await f2.evaluate(() => { model.nodes[0].title = '再改一次'; render(); commit(); });
  await expect.poll(() => f2.evaluate(() => !!window.afAutosave.read()), { timeout: 6000 }).toBe(true);
  await page.reload();
  const d2 = page.frameLocator('#app').locator('#v2fRecover');
  await expect(d2).toBeVisible({ timeout: 20000 });
  await d2.getByRole('button', { name: '捨棄' }).click();
  expect(await engine(page).evaluate(() => [window.afAutosave.read(), projectMeta.started])).toEqual([null, false]);
  expect(errors).toEqual([]);
});
