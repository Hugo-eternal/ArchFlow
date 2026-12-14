// PQ20 (power-sequence audit 2026-12-14): ← → on a row that stays H／L changed its unused delay and added an undo step.
import { test, expect } from '@playwright/test';
import { openIndex, createProject } from './helpers.js';

test('power sequence: arrow keys leave a row that stays H or L alone', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { name: 'E2E 時序維持', type: '上電時序設計', start: '範本' });
  await expect.poll(() => page.frame({ name: 'af2-seq-frame' })?.evaluate(() => !!window.afSeqApi).catch(() => false)).toBe(true);
  const sq = page.frame({ name: 'af2-seq-frame' });
  const R = (id, on) => ({ id, name: id.toUpperCase(), kind: 'signal', v: '', color: '#2B5C8A', note: '', on: { after: null, edge: 'end', delay: 0, ramp: 0, ...on }, off: { after: null, edge: 'end', delay: 0, ramp: 0 } });
  await sq.evaluate(d => window.afSeqApi.load(window.afSeqApi.designId(), d), { name: 'H', rails: [R('a', { delay: 2 }), R('h', { hold: 'H' })] });
  await sq.locator('.tbl-wrap tbody tr:not(.sub)').nth(1).locator('td').first().click({ position: { x: 2, y: 2 } });
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Shift+ArrowRight');
  const s = await sq.evaluate(() => [window.afSeqApi.getDoc().rails[1].on.delay, window.afSeqApi.canUndo()]);
  expect(s).toEqual([0, false]);                                            // was 5.5 and an undo step
  // a timed row still moves
  await sq.locator('.tbl-wrap tbody tr:not(.sub)').first().locator('td').first().click({ position: { x: 2, y: 2 } });
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => sq.evaluate(() => window.afSeqApi.getDoc().rails[0].on.delay)).toBe(2.5);
  expect(errors).toEqual([]);
});
