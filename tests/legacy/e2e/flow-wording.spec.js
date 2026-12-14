// FQ41 (flowchart audit 2026-12-14): 「16 步驟／2 判斷」 read as 18, English said Links beside connections, the start
// example said 16 步, English messages used curly quotes (full width in Source Han Sans), the English save notice read
// 「Editable project exported JSON Project.」.
import { test, expect } from '@playwright/test';
import { openIndex, createProject, engine } from './helpers.js';

test('flowchart words: steps include decisions, Connections, straight quotes, the English save notice', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '流程圖設計', start: '範本' });
  let fl = page.frame({ name: 'af2-flow-frame' });
  await expect.poll(() => fl.evaluate(() => !!window.__flow).catch(() => false)).toBe(true);
  const stats = () => page.frame({ name: 'af2-flow-frame' }).evaluate(() => [...document.querySelectorAll('.fl-stats span')].map(s => s.textContent));
  expect(await stats()).toEqual(['步驟（含判斷）', '判斷', '連線']);
  await app.getByRole('radio', { name: 'EN' }).first().click();
  await expect(app.getByRole('button', { name: 'Save', exact: true })).toBeVisible({ timeout: 20000 });
  await expect.poll(() => page.frame({ name: 'af2-flow-frame' })?.evaluate(() => !!window.__flow && !!window.afFlowApi).catch(() => false)).toBe(true);
  fl = page.frame({ name: 'af2-flow-frame' });
  expect(await stats()).toEqual(['Steps incl. decisions', 'Decisions', 'Connections']);
  // a step with no next step: the flow check names it with straight quotes
  const id = await engine(page).evaluate(() => activeDesignId);
  await fl.evaluate(id => window.afFlowApi.load(id, { title: 't', lanes: [], edges: [], nodes: [{ id: 'a', type: 'process', text: 'Read ID', x: 0, y: 0, w: 160, h: 60 }] }), id);
  await expect.poll(() => fl.evaluate(() => window.__flow.issues().map(i => i.text).join('|'))).toContain('"Read ID"');
  expect(await fl.evaluate(() => window.__flow.issues().map(i => i.text).join('|'))).not.toMatch(/[“”]/);
  const [d] = await Promise.all([page.waitForEvent('download'), app.getByRole('button', { name: 'Save', exact: true }).click()]);
  expect(d).toBeTruthy();
  // the engine's notice (the shell shows its own toast for Save; the engine's line stays in the page)
  await expect.poll(() => engine(page).evaluate(() => document.body.textContent.includes('Exported the editable JSON project.'))).toBe(true);
  expect(errors).toEqual([]);
});
