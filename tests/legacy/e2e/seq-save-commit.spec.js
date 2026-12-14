// PQ1 (power-sequence audit 2026-12-14): a timing-table field typed in and saved with Ctrl+S before Enter was missing from
// the saved file, and the focus fell to the app body. The editor now commits the field before it saves and keeps the focus.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { openIndex, createProject } from './helpers.js';

test('power sequence: Ctrl+S while typing in the timing table saves the typed value and keeps the focus', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { name: 'E2E 時序存檔', type: '上電時序設計', start: '範本' });
  await expect.poll(() => page.frame({ name: 'af2-seq-frame' })?.evaluate(() => !!document.querySelector('.tbl-wrap tbody tr')).catch(() => false)).toBe(true);
  const sq = page.frame({ name: 'af2-seq-frame' });
  const rows = sq.locator('.tbl-wrap tbody tr:not(.sub)');
  const cases = [
    { loc: rows.nth(0).locator('input.cell').first(), value: 'TYPED-NAME', read: r => r[0].name },
    { loc: rows.nth(2).locator('input[type=number]').first(), value: '77', read: r => String(r[2].on?.delay ?? r[2].delay) },
  ];
  for (const { loc, value, read } of cases) {
    await loc.click();
    await loc.fill(value);
    await expect(loc).toBeFocused();
    const [download] = await Promise.all([page.waitForEvent('download'), page.keyboard.press('Control+s')]);
    const json = JSON.parse(fs.readFileSync(await download.path(), 'utf8'));
    const rails = json.designs.find(d => d.type === 'sequence').diagram.sequence.rails;
    expect(read(rails)).toBe(value);                                       // was the value before typing
    await expect(loc).toBeFocused();                                       // was the app <body>
  }
  expect(errors).toEqual([]);
});
