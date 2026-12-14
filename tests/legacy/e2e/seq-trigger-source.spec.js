// PQ8 (power-sequence audit 2026-12-14): the trigger menus showed another source than the one used (a rail turned into
// a signal; a duplicated pulse whose drop waits on itself). They now show the source the times come from.
import { test, expect } from '@playwright/test';
import { openIndex, createProject } from './helpers.js';

const R = (id, name, kind, v, on, extra = {}) => ({ id, name, kind, v, color: '#2B5C8A', note: '', on: { edge: 'end', ramp: 0, ...on }, off: { after: null, edge: 'end', delay: 0, ramp: 0 }, ...extra });

test('power sequence: trigger menus show the source in use after a kind change and a duplicate', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { name: 'E2E 觸發來源', type: '上電時序設計', start: '範本' });
  await expect.poll(() => page.frame({ name: 'af2-seq-frame' })?.evaluate(() => !!window.afSeqApi).catch(() => false)).toBe(true);
  const sq = page.frame({ name: 'af2-seq-frame' });
  const load = d => sq.evaluate(d => window.afSeqApi.load(window.afSeqApi.designId(), d), d);
  const row = i => sq.locator('.tbl-wrap tbody tr:not(.sub)').nth(i);
  const picked = loc => loc.evaluate(s => s.options[s.selectedIndex]?.text);
  // X waits on A's start (同時起點); A becomes a control signal: X's menu shows A, not 上電起點
  await load({ name: 'K', rails: [R('a', 'A', 'rail', 5, { after: null, delay: 5, ramp: 10 }), R('x', 'X', 'signal', '', { after: 'a', edge: 'start', delay: 1 })] });
  await expect(row(1).locator('select[aria-label="觸發來源"]')).toBeVisible();
  await row(0).locator('select[aria-label="類型"]').selectOption('signal');
  await expect.poll(() => picked(row(1).locator('select[aria-label="觸發來源"]'))).toBe('A 拉高');   // was 上電起點（t = 0）
  expect(await sq.evaluate(() => window.afSeqApi.getDoc().rails[1].on.edge)).toBe('end');
  await expect(row(1).locator('td.calc').first()).toHaveText('6');
  // a pulse dropping after itself, duplicated: the copy drops after the copy
  await load({ name: 'D', rails: [R('a', 'A', 'rail', 5, { after: null, delay: 0, ramp: 10 }), R('p', 'P', 'pulse', '', { after: 'a', delay: 1, fall: { label: '', after: 'p', edge: 'start', delay: 5, maybe: true } })] });
  await row(1).getByRole('button', { name: '複製一列（同一觸發點）' }).click();
  await page.keyboard.press('Escape');
  const copy = await sq.evaluate(() => window.afSeqApi.getDoc().rails[2]);
  expect(copy.on.fall.after).toBe(copy.id);                              // was 'p', the original
  // a source that is not in the list shows 「（找不到的列）」
  await load({ name: 'M', rails: [R('x', 'X', 'signal', '', { after: 'gone', delay: 1 })] });
  await expect.poll(() => picked(row(0).locator('select[aria-label="觸發來源"]'))).toBe('（找不到的列）');
  expect(errors).toEqual([]);
});
