// UX12 (critique 2026-12-08 P1): the timing table opened 3 rows tall and did not follow a selection made on the chart.
import { test, expect } from '@playwright/test';
import { openIndex, createProject } from './helpers.js';

test('power sequence: taller table with a grip; a row picked on the chart scrolls into view', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '上電時序設計', start: '範本' });
  await expect.poll(() => page.frame({ name: 'af2-seq-frame' })?.evaluate(() => !!document.querySelector('.tbl-wrap tbody tr')).catch(() => false)).toBe(true);
  const sq = page.frame({ name: 'af2-seq-frame' });
  const h = await sq.evaluate(() => document.querySelector('.table-pane').getBoundingClientRect().height);
  expect(h).toBeGreaterThan(300);                                         // was 200
  expect(await sq.evaluate(() => getComputedStyle(document.querySelector('.splitter'), '::after').content)).toBe('""');
  // pick the last row on the chart: the table scrolls to it
  const last = await sq.evaluate(() => { const rows = [...document.querySelectorAll('.tbl-wrap tbody tr:not(.sub)')]; return rows.length; });
  expect(last).toBeGreaterThan(8);
  await sq.evaluate(() => { document.querySelector('.tbl-wrap').scrollTop = 0; });
  const lbl = sq.locator('svg text', { hasText: 'BL_EN' }).first();
  await lbl.click();
  await expect.poll(() => sq.evaluate(() => { const r = document.querySelector('.tbl-wrap tbody tr.is-sel'), w = document.querySelector('.tbl-wrap'); if (!r) return 'none'; const a = r.getBoundingClientRect(), b = w.getBoundingClientRect(); return a.top >= b.top && a.bottom <= b.bottom + 1 ? 'visible' : 'hidden'; })).toBe('visible');
  expect(await sq.evaluate(() => document.querySelector('.tbl-wrap').scrollTop)).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});
