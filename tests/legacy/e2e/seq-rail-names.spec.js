// UX11 (critique 2026-12-08 P2): new power-sequence rows were all named 「新電源軌」; now they are numbered.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

test('new power-sequence rails get distinct names', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '上電時序設計', start: '空白設計' });
  await expect.poll(() => engine(page).evaluate(() => window.afFrameClipboard.fixes().filter(f => f.frame === 'af2-seq-frame').every(f => f.state === 'applied'))).toBe(true);
  await expect.poll(() => !!page.frame({ name: 'af2-seq-frame' })).toBe(true);
  const sq = page.frame({ name: 'af2-seq-frame' });
  const names = () => engine(page).evaluate(() => (model.sequence?.rails || []).map(r => r.name));
  const addRail = sq.getByRole('button', { name: /電源軌/ }).first();
  await addRail.click(); await addRail.click(); await addRail.click();
  await expect.poll(names).toEqual(expect.arrayContaining(['新電源軌', '新電源軌 2', '新電源軌 3']));
  expect(errors).toEqual([]);
});
