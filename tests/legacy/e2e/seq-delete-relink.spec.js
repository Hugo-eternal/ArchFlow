// PQ4 (power-sequence audit 2026-12-14; user: B): deleting a row re-linked the rows that waited on it by their source
// only (edge lost, drop conditions not re-linked), so X moved from 13 to 1 ms and P's drop from 18 to 11 ms. They now take
// the deleted row's source, edge and delay (and its rise time when they waited for the end), so the times stay.
import { test, expect } from '@playwright/test';
import { openIndex, createProject, engine } from './helpers.js';

const R = (id, name, kind, v, on, off = { after: null, edge: 'end', delay: 0, ramp: 0 }) => ({ id, name, kind, v, color: '#2B5C8A', note: '', on: { edge: 'end', ramp: 0, ...on }, off });

test('power sequence: deleting a row keeps the times of the rows that waited on it', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { name: 'E2E 時序刪除', type: '上電時序設計', start: '範本' });
  await expect.poll(() => page.frame({ name: 'af2-seq-frame' })?.evaluate(() => !!window.afSeqApi).catch(() => false)).toBe(true);
  const sq = page.frame({ name: 'af2-seq-frame' });
  await sq.evaluate(d => window.afSeqApi.load(window.afSeqApi.designId(), d), { name: 'D', rails: [
    R('a', 'A', 'rail', 5, { after: null, delay: 0, ramp: 10 }),
    R('z', 'Z', 'rail', 3.3, { after: 'a', delay: 2, ramp: 1 }),
    R('x', 'X', 'signal', '', { after: 'z', edge: 'start', delay: 1 }),
    R('p', 'P', 'pulse', '', { after: 'a', delay: 1, fall: { label: '', after: 'z', edge: 'end', delay: 5, maybe: true } }),
    R('y', 'Y', 'signal', '', { after: 'z', delay: 4 })] });
  const times = () => sq.evaluate(() => [...document.querySelectorAll('.tbl-wrap tbody tr')].map(tr => tr.querySelector('td.calc')?.textContent));
  const before = await times();
  expect(before).toEqual(['0', '12', '13', '11', '18', '17']);
  await sq.locator('.tbl-wrap tbody tr:not(.sub)').nth(1).getByRole('button', { name: '刪除' }).click();
  await expect(app.getByText('已刪除「Z」，相關列改接到它的上一個條件，時間不變。')).toBeVisible();
  await expect.poll(times).toEqual(['0', '13', '11', '18', '17']);         // X was 1, P's drop 11, Y 14
  const rails = await engine(page).evaluate(() => model.sequence.rails);
  expect(rails.find(r => r.id === 'x').on).toMatchObject({ after: 'a', edge: 'end', delay: 3 });
  expect(rails.find(r => r.id === 'p').on.fall).toMatchObject({ after: 'a', edge: 'end', delay: 8 });
  expect(rails.find(r => r.id === 'y').on).toMatchObject({ after: 'a', edge: 'end', delay: 7 });
  expect(errors).toEqual([]);
});
