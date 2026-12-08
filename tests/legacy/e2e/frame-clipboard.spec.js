// EX1: the power-sequence and flowchart editors run in srcdoc iframes; their allow="clipboard-…" without an origin
// never matched a srcdoc frame opened from file://, so Chromium blocked the clipboard there ("Permissions policy
// violation"): 複製圖片 / 複製時序表 in the power-sequence export dialog and the flowchart's Mermaid copy failed.
import { test, expect } from '@playwright/test';
import { openIndex, createProject } from './helpers.js';

test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

const policyErrors = page => { const e = []; page.on('console', m => { if (/Permissions policy violation|Clipboard/i.test(m.text())) e.push(m.text()); }); return e; };

test('power sequence: copy image and copy table reach the clipboard', async ({ page }) => {
  const blocked = policyErrors(page);
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '上電時序設計', start: '範本' });
  await expect.poll(() => !!page.frame({ name: 'af2-seq-frame' })).toBe(true);
  const sq = page.frame({ name: 'af2-seq-frame' });
  await expect.poll(() => page.frame({ name: 'app' }).evaluate(() => window.afFrameClipboard.allow('af2-seq-frame'))).toBe('clipboard-read *; clipboard-write *');
  await app.getByRole('button', { name: '匯出', exact: true }).click();
  await sq.getByRole('button', { name: /複製圖片/ }).click();
  await expect.poll(() => sq.evaluate(async () => (await navigator.clipboard.read()).flatMap(i => i.types)), { timeout: 10000 }).toContain('image/png');
  await sq.getByRole('button', { name: /複製時序表/ }).click();
  await expect.poll(() => sq.evaluate(() => navigator.clipboard.readText()), { timeout: 10000 }).toContain('5V0');   // 入門 MCU 系統, preselected since UX13
  expect(blocked).toEqual([]);
  expect(errors).toEqual([]);
});

test('flowchart: the Mermaid copy reaches the clipboard', async ({ page }) => {
  const blocked = policyErrors(page);
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '流程圖設計', start: '範本' });
  await expect.poll(() => !!page.frame({ name: 'af2-flow-frame' })).toBe(true);
  const fl = page.frame({ name: 'af2-flow-frame' });
  await expect.poll(() => page.frame({ name: 'app' }).evaluate(() => window.afFrameClipboard.allow('af2-flow-frame'))).toBe('clipboard-read *; clipboard-write *');
  await app.getByRole('button', { name: '匯出', exact: true }).click();
  await fl.locator('#afFlowExport [name=afxFormat][value=mermaid]').check();         // 匯出與預覽 (UX19)
  await fl.getByRole('button', { name: '複製 Mermaid' }).click();
  await expect.poll(() => fl.evaluate(() => navigator.clipboard.readText()), { timeout: 10000 }).toContain('flowchart');
  expect(blocked).toEqual([]);
  expect(errors).toEqual([]);
});
