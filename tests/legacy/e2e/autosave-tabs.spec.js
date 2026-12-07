// module: core — v2-fix R1: every tab keeps its own autosave copy. Before, all tabs shared one key: a tab without
// changes removed the copy of a tab with changes every 2 s, and a full storage failed silently, keeping an old copy.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

test('two tabs keep their own copies; a full storage is reported; a closed tab\'s copy is offered in a new tab', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { name: '分頁 A', start: '範本' });
  const a = engine(page);
  await a.evaluate(() => { model.nodes[0].title = 'A 的修改'; render(); commit(); });
  await expect.poll(() => a.evaluate(() => window.afAutosave.read()?.name), { timeout: 6000 }).toBe('分頁 A');
  const keyA = await a.evaluate(() => window.afAutosave.key);

  // tab B: no dialog (A is still open), a clean project; A's copy survives B's ticks
  const pageB = await page.context().newPage();
  const b0 = await openIndex(pageB);
  await pageB.waitForTimeout(1500);
  await expect(pageB.frameLocator('#app').locator('#v2fRecover')).toBeHidden();
  await createProject(pageB, b0.app, { name: '分頁 B' });
  const b = engine(pageB);
  expect(await b.evaluate(() => window.afAutosave.key)).not.toBe(keyA);
  await pageB.waitForTimeout(4500);
  expect(await b.evaluate(k => !!localStorage.getItem(k), keyA)).toBe(true);

  // storage full in tab A: a notice, and A's outdated copy is removed instead of left behind
  await a.evaluate(() => { localStorage.removeItem(window.afAutosave.key); window.__junk = []; let i = 0; for (const size of [256 * 1024, 16 * 1024, 1024, 64]) { const chunk = 'x'.repeat(size); try { for (;;) { localStorage.setItem('junk' + i, chunk); window.__junk.push('junk' + i++); } } catch (e) {} } });
  await a.evaluate(() => { model.nodes[0].title = 'A 再改'; render(); commit(); });
  await expect.poll(() => a.evaluate(() => document.getElementById('notice').textContent), { timeout: 6000 }).toMatch(/儲存空間已滿/);
  expect(await a.evaluate(() => window.afAutosave.read())).toBe(null);
  await a.evaluate(() => { model.nodes[0].title = 'A 再改'; render(); commit(); }); // still full: reported once, not on every tick
  await a.evaluate(() => { for (const k of window.__junk) localStorage.removeItem(k); });
  await expect.poll(() => a.evaluate(() => window.afAutosave.read()?.project.designs[0].diagram.nodes[0].title), { timeout: 6000 }).toBe('A 再改');

  // close A; a new tab offers A's copy and takes it over
  await page.close({ runBeforeUnload: true });
  const pageC = await pageB.context().newPage();
  await openIndex(pageC);
  const dialog = pageC.frameLocator('#app').locator('#v2fRecover');
  await expect(dialog).toBeVisible({ timeout: 20000 });
  await expect(dialog).toContainText('分頁 A');
  await dialog.getByRole('button', { name: '恢復' }).click();
  const c = engine(pageC);
  await expect.poll(() => c.evaluate(() => projectMeta.started)).toBe(true);
  expect(await c.evaluate(() => model.nodes[0].title)).toBe('A 再改');
  expect(await c.evaluate(k => [!!localStorage.getItem(k), window.afAutosave.read()?.name], keyA)).toEqual([false, '分頁 A']);
  expect(errors).toEqual([]);
});
