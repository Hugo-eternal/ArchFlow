// module: shell — v2-fix AD1b: with a wire selected the floating bar shows its kind and cycles it.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

test('selection bar wire-kind button', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { start: '範本' });
  const f = engine(page);
  const id = await f.evaluate(() => { const e = model.edges.find(e => e.kind === 'power'); select({ type: 'edge', id: e.id }); return e.id; });
  const btn = app.locator('.af2-selbar .v2f-sb-kind');
  await expect(btn).toHaveText('電源');
  await btn.click();
  await expect(btn).toHaveText('匯流排');
  expect(await f.evaluate(id => model.edges.find(e => e.id === id).kind, id)).toBe('bus');
  await btn.click();
  await expect(btn).toHaveText('訊號');
  await f.evaluate(() => select({ type: 'node', id: model.nodes[0].id }));
  await expect(app.locator('.v2f-sb-kind')).toHaveCount(0);
  expect(errors).toEqual([]);
});
