// PQ21 (power-sequence audit 2026-12-14): past about 312 ms the padding after the last event was drawn as a compressed
// gap labelled 「≈ 30 ms」.
import { test, expect } from '@playwright/test';
import { openIndex, createProject } from './helpers.js';

test('power sequence: the padding after the last event is not a compressed gap', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { name: 'E2E 時序尾端', type: '上電時序設計', start: '範本' });
  await expect.poll(() => page.frame({ name: 'af2-seq-frame' })?.evaluate(() => !!window.afSeqApi).catch(() => false)).toBe(true);
  const sq = page.frame({ name: 'af2-seq-frame' });
  const R = (id, after, delay) => ({ id, name: id.toUpperCase(), kind: 'signal', v: '', color: '#2B5C8A', note: '', on: { after, edge: 'end', delay, ramp: 0 }, off: { after: null, edge: 'end', delay: 0, ramp: 0 } });
  // 0 → 10 → 400 ms: one real long gap (10–400), then the end padding (30 ms)
  await sq.evaluate(d => window.afSeqApi.load(window.afSeqApi.designId(), d), { name: 'T', rails: [R('a', null, 10), R('b', 'a', 390)] });
  const notes = () => sq.evaluate(() => [...document.querySelectorAll('.canvas svg.tl text')].map(t => t.textContent).filter(t => t.startsWith('≈')).map(t => t.match(/^≈ [\d.]+ ms/)[0]));
  await expect.poll(notes).toEqual(['≈ 390 ms']);                        // was also 「≈ 30 ms」 for the padding
  expect(errors).toEqual([]);
});
