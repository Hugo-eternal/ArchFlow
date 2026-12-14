// PQ3 (power-sequence audit 2026-12-14): importing rows without on／off blanked the editor until the page was reloaded.
// The import now goes through the host's cleaning; a render error that still happens reloads the editor by itself.
import { test, expect } from '@playwright/test';
import { openIndex, createProject, engine } from './helpers.js';

const rows = page => page.frame({ name: 'af2-seq-frame' })?.evaluate(() => document.querySelectorAll('.tbl-wrap tbody tr:not(.sub)').length).catch(() => -1);

test('power sequence: rows without on／off import cleanly; a render error reloads the editor', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { name: 'E2E 時序匯入', type: '上電時序設計', start: '範本' });
  await expect.poll(() => rows(page)).toBeGreaterThan(0);
  const sq = page.frame({ name: 'af2-seq-frame' });
  const file = { doc: { name: 'B', rails: [{ id: 'x', name: 'n', kind: 'rail', v: 3 }, { id: 'y', name: 'm', kind: 'signal' }] } };
  await sq.locator('input[type=file]').setInputFiles({ name: 'seq.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(file)) });
  await expect.poll(() => rows(page)).toBe(2);                              // was a blank editor (0 rows, no table)
  expect(await engine(page).evaluate(() => model.sequence.rails.map(r => [r.id, r.on.delay, r.off.delay]))).toEqual([['x', 0, 0], ['y', 0, 0]]);
  // a document the editor cannot draw (bypassing the cleaning) no longer leaves it blank: it reloads from the host
  await sq.evaluate(() => window.afSeqApi.load(window.afSeqApi.designId(), { name: 'bad', rails: [{ id: 'z', name: 'z', kind: 'rail' }] }));
  await expect(app.getByText('時序編輯器發生錯誤，已用最後一次的內容重新載入。')).toBeVisible();
  await expect.poll(() => rows(page)).toBe(2);
  expect(errors).toEqual([]);
});
