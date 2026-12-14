// PQ18 (power-sequence audit 2026-12-14; user: A): the trigger menu let a row wait on a row that waits on it.
import { test, expect } from '@playwright/test';
import { openIndex, createProject } from './helpers.js';

const R = (id, name, after) => ({ id, name, kind: 'rail', v: 3.3, color: '#2B5C8A', note: '', on: { after, edge: 'end', delay: 1, ramp: 1 }, off: { after: null, edge: 'end', delay: 0, ramp: 1 } });

test('power sequence: rows that would make a loop are disabled in the trigger menu', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { name: 'E2E 時序循環', type: '上電時序設計', start: '範本' });
  await expect.poll(() => page.frame({ name: 'af2-seq-frame' })?.evaluate(() => !!window.afSeqApi).catch(() => false)).toBe(true);
  const sq = page.frame({ name: 'af2-seq-frame' });
  await sq.evaluate(d => window.afSeqApi.load(window.afSeqApi.designId(), d), { name: 'L', rails: [R('a', 'A', null), R('b', 'B', 'a'), R('c', 'C', 'b'), R('d', 'D', null)] });
  const menu = sq.locator('.tbl-wrap tbody tr:not(.sub)').first().getByRole('combobox', { name: '觸發來源' });
  const options = await menu.evaluate(s => [...s.options].filter(o => o.value.includes('|')).map(o => [o.value, o.disabled, o.textContent]));
  // A: B and C wait on A (directly or through B), so they would make a loop; D does not
  expect(options.filter(o => o[1]).map(o => o[0].split('|')[0]).sort()).toEqual(['b', 'b', 'c', 'c']);
  expect(options.find(o => o[0] === 'd|end')[1]).toBe(false);
  expect(options.find(o => o[0] === 'c|end')[2]).toContain('（會造成循環）');
  expect(errors).toEqual([]);
});
