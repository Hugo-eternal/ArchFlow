// PQ9 (power-sequence audit 2026-12-14; user: A, ms with up to 3 decimals): 0.004 ms showed as 0, renaming its step
// wrote 0 into the delay, ← → rounded, and 複製時序表 wrote 「-7」 where the screen says 「−7」.
import { test, expect } from '@playwright/test';
import { openIndex, createProject } from './helpers.js';

test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

test('power sequence: microsecond delays are shown and kept; the copied table uses the screen minus', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { name: 'E2E 時序精度', type: '上電時序設計', start: '範本' });
  await expect.poll(() => page.frame({ name: 'af2-seq-frame' })?.evaluate(() => !!window.afSeqApi).catch(() => false)).toBe(true);
  const sq = page.frame({ name: 'af2-seq-frame' });
  const C = '#2B5C8A';
  await sq.evaluate(d => window.afSeqApi.load(window.afSeqApi.designId(), d), { name: 'P', rails: [
    { id: 'a', name: 'A', kind: 'rail', v: -7, color: C, note: '', on: { after: null, edge: 'end', delay: 0, ramp: 1 }, off: { after: null, edge: 'end', delay: 0, ramp: 1 } },
    { id: 'b', name: 'B', kind: 'signal', v: '', color: C, note: '', on: { after: 'a', edge: 'end', delay: 0.004, ramp: 0 }, off: { after: null, edge: 'end', delay: 0, ramp: 0 } }] });
  const label = sq.locator('svg.tl g.dep-label g[transform]').first();
  await expect(label).toContainText('0.004 ms');                           // was 0 ms
  // rename the step in its popover: the delay stays 0.004
  await label.dblclick();
  await expect(sq.locator('.inline-dep input[type=number]')).toHaveValue('0.004');
  await sq.locator('.inline-dep input').first().fill('EN');
  await sq.locator('.inline-dep button.primary').click();
  const on = () => sq.evaluate(() => window.afSeqApi.getDoc().rails[1].on);
  await expect.poll(async () => (await on()).label).toBe('EN');
  expect((await on()).delay).toBe(0.004);                                  // was 0
  // → on the selected row: 0.504, not 0.5
  await sq.locator('.tbl-wrap tbody tr:not(.sub)').nth(1).locator('td').first().click({ position: { x: 2, y: 2 } });
  await page.keyboard.press('ArrowRight');
  await expect.poll(async () => (await on()).delay).toBe(0.504);
  // the copied table: −7 as on screen
  await expect.poll(() => page.frame({ name: 'app' }).evaluate(() => window.afFrameClipboard.allow('af2-seq-frame'))).toBe('clipboard-read *; clipboard-write *');
  await sq.evaluate(() => window.afSeqApi.copyTable());
  await expect.poll(() => sq.evaluate(() => navigator.clipboard.readText()), { timeout: 10000 }).toContain('−7');
  expect(await sq.evaluate(() => navigator.clipboard.readText())).not.toMatch(/\t-7\t/);
  expect(errors).toEqual([]);
});
