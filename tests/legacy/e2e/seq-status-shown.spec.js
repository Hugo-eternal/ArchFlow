// PQ19 (power-sequence audit 2026-12-14; user: B): the status bar counted hidden rows (63 ms) while the exported chart
// counted the shown ones (13 ms). It now counts the shown rows and notes the total with the hidden ones.
import { test, expect } from '@playwright/test';
import { openIndex, createProject } from './helpers.js';

const R = (id, after, delay, extra = {}) => ({ id, name: id.toUpperCase(), kind: 'signal', v: '', color: '#2B5C8A', note: '', on: { after, edge: 'end', delay, ramp: 0 }, off: { after: null, edge: 'end', delay: 0, ramp: 0 }, ...extra });

test('power sequence: the status bar counts the shown rows and notes the hidden total', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { name: 'E2E 時序狀態', type: '上電時序設計', start: '範本' });
  await expect.poll(() => page.frame({ name: 'af2-seq-frame' })?.evaluate(() => !!window.afSeqApi).catch(() => false)).toBe(true);
  const sq = page.frame({ name: 'af2-seq-frame' });
  await sq.evaluate(d => window.afSeqApi.load(window.afSeqApi.designId(), d), { name: 'H', rails: [R('a', null, 3), R('b', 'a', 10), R('c', 'b', 50, { hidden: true })] });
  await expect(app.getByText('全部上電完成於 13 ms · 2 項（含隱藏列 63 ms）')).toBeVisible();   // was 63 ms · 3 項
  await sq.evaluate(d => window.afSeqApi.load(window.afSeqApi.designId(), d), { name: 'S', rails: [R('a', null, 3), R('b', 'a', 10)] });
  await expect(app.getByText('全部上電完成於 13 ms · 2 項', { exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});
