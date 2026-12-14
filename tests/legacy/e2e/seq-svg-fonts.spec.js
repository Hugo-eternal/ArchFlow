// PQ22 (power-sequence audit 2026-12-14): the power-sequence SVG did not carry its fonts (the architecture export does,
// AU5) and its font list left out PingFang TC.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { openIndex, createProject } from './helpers.js';

test('power sequence: the downloaded SVG embeds the fonts and has a title', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { name: 'E2E 時序字型', type: '上電時序設計', start: '範本' });
  await expect.poll(() => page.frame({ name: 'af2-seq-frame' })?.evaluate(() => !!window.afSeqApi).catch(() => false)).toBe(true);
  const sq = page.frame({ name: 'af2-seq-frame' });
  await sq.evaluate(() => window.afSeqApi.openExport());
  await sq.getByRole('radio', { name: 'SVG 向量' }).click();
  const [download] = await Promise.all([page.waitForEvent('download'), sq.getByRole('button', { name: '下載 SVG' }).click()]);
  const svg = fs.readFileSync(await download.path(), 'utf8');
  expect(svg).toContain('@font-face');                                     // was only the font names
  expect(svg).toMatch(/^<svg[^>]*><title>E2E 時序字型 - /);
  expect(svg).toContain('&quot;PingFang TC&quot;,&quot;Microsoft JhengHei&quot;');
  expect(errors).toEqual([]);
});
