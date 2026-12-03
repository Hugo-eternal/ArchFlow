// AU14 (impeccable audit 2026-11-30, P3): Gamma Tuner's placeholders were 2.1:1 and its empty state was a card inside
// a card (dashed box); the grid check help (.gg-help) was 11 px; an exported SVG had no <title>.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { openIndex, engine, createProject } from './helpers.js';

const FRAME = 'iframe.af2-tool-frame[title="Gamma Tuner"]';

test('AU14: Gamma Tuner placeholders readable, empty state not boxed', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await app.locator('.af2-tools-home:visible .af2-tool-tile.is-gamma').first().click();
  const tool = app.frameLocator(FRAME);
  await expect(tool.locator('body')).toContainText('量測數據', { timeout: 15000 });
  const r = await tool.locator('body').evaluate(() => {
    const rgb = s => s.match(/[\d.]+/g).map(Number);
    const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
    const bg = el => { for (let e = el; e; e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; if (c && !/rgba\(0, 0, 0, 0\)|transparent/.test(c)) return c; } return 'rgb(255, 255, 255)'; };
    const ph = [...document.querySelectorAll('textarea[placeholder]')].filter(e => e.getClientRects().length && !e.value).map(e => {
      const a = lum(rgb(getComputedStyle(e, '::placeholder').color)), b = lum(rgb(bg(e))); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    });
    const empty = [...document.querySelectorAll('.empty')].filter(e => e.getClientRects().length).map(e => getComputedStyle(e).borderTopStyle);
    return { ph, empty };
  });
  expect(r.ph.length).toBeGreaterThan(0);
  for (const c of r.ph) expect(c).toBeGreaterThanOrEqual(4.5);
  expect(r.empty.length).toBeGreaterThan(0);
  for (const s of r.empty) expect(s).toBe('none');
  expect(errors).toEqual([]);
});

test('AU14: the downloaded SVG has a <title> (project - design) as its first child', async ({ page }, info) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { name: 'E2E 標題', start: '範本' });
  await app.getByRole('button', { name: '匯出', exact: true }).click();
  await app.locator('#exportFormat').selectOption('svg');
  await app.locator('#svgFontExport').uncheck();
  const [d] = await Promise.all([page.waitForEvent('download'), app.locator('#doExport').click()]);
  const file = info.outputPath('t.svg'); await d.saveAs(file);
  const svg = fs.readFileSync(file, 'utf8');
  expect(svg).toMatch(/^<svg[^>]*><title>E2E 標題 - 入門方塊圖<\/title>/);
  // the preview / PNG source is unchanged
  expect(await engine(page).evaluate(() => /<title>/.test(pageExportDocument(false).source))).toBe(false);
  expect(errors).toEqual([]);
});
