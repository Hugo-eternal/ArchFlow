// PQ6 (power-sequence audit 2026-12-14): the automatic scale had a 0.5 px/ms floor, so a long sequence without 壓縮長間隔
// was wider than the page and the export clipped its last rows. The chart now fits on screen and in the export.
import { test, expect } from '@playwright/test';
import { openIndex, createProject } from './helpers.js';

const R = (id, name, kind, v, after, delay) => ({ id, name, kind, v, color: '#2B5C8A', note: '', on: { after, edge: 'end', delay, ramp: kind === 'rail' ? 1 : 0 }, off: { after: null, edge: 'end', delay: 0, ramp: 0 } });

test('power sequence: a 10 s sequence without compression fits the width on screen and in the Word export', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { name: 'E2E 時序寬度', type: '上電時序設計', start: '範本' });
  await expect.poll(() => page.frame({ name: 'af2-seq-frame' })?.evaluate(() => !!window.afSeqApi).catch(() => false)).toBe(true);
  const sq = page.frame({ name: 'af2-seq-frame' });
  await sq.evaluate(d => window.afSeqApi.load(window.afSeqApi.designId(), d), { name: 'T', rails: [R('a', 'A', 'rail', 5, null, 0), R('d', 'D', 'signal', '', 'a', 5000), R('e', 'E', 'signal', '', 'd', 5000)] });
  await sq.locator('.cmd button.tool[title="顯示"]').click();
  await sq.getByRole('menuitemcheckbox', { name: /壓縮長間隔/ }).click();
  await page.keyboard.press('Escape');
  // on screen: the chart is no wider than its pane
  await expect.poll(() => sq.evaluate(() => { const s = document.querySelector('.canvas svg.tl'), c = document.querySelector('.canvas'); return s.getBoundingClientRect().width <= c.clientWidth + 1; })).toBe(true);
  // the Word export: the chart is no wider than the 760 px frame, and E's step at 10001 ms is inside it
  await sq.evaluate(() => window.afSeqApi.openExport());
  const chart = sq.locator('.dialog svg.tl');
  await expect(chart).toBeVisible();
  expect(Number(await chart.getAttribute('width'))).toBeLessThanOrEqual(760);           // was 5250
  const x = await chart.locator('text', { hasText: /^10001$/ }).first().getAttribute('x');
  expect(Number(x)).toBeLessThanOrEqual(760);                                          // the axis label of E's step is inside
  expect(errors).toEqual([]);
});
