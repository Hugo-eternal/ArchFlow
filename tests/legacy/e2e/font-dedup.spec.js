// Optimize Phase 1 (#1): Embedded fonts are decoded once in the outer wrapper into Blob URLs
// with font-display: swap, instead of copying 5.67 MB of base64 CSS into iframe#app and every
// nested editor/tool iframe (flowchart, power sequence, fishbone, RSI BOM).
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

test('fonts load once via Blob URLs with font-display: swap and are not duplicated as base64 into child iframes', async ({ page }) => {
  const { app, errors } = await openIndex(page, { realFonts: true });
  const f = engine(page);

  // Outer #af2-fonts uses blob: URLs (< 2 KB instead of 5.67 MB) and font-display: swap
  const appFontCss = await f.evaluate(() => document.getElementById('af2-fonts')?.textContent || '');
  expect(appFontCss.length).toBeGreaterThan(100);
  expect(appFontCss.length).toBeLessThan(2048);
  expect(appFontCss).toContain('blob:');
  expect(appFontCss).toContain('font-display:swap');
  expect(appFontCss).not.toContain('font-display:block');
  expect(appFontCss).not.toContain('data:font/woff2');

  // Source Han Sans TC actually loads inside iframe#app
  const loadedInApp = await f.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].some(font => font.family.includes('Source Han Sans TC') && font.status === 'loaded');
  });
  expect(loadedInApp).toBe(true);

  // An SVG blob made in the App (PNG conversion, copy image) still embeds the font itself: blob: URLs do not load
  // inside an SVG drawn as an image. This is the one direct edit in the shell bundle (Ng reads the outer page's
  // __afRawFontCss), kept because the shell sets its SVG font before any patch runs (checked 2026-12-15).
  const svgBlob = await f.evaluate(async () => {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><text font-family="Source Han Sans TC">字</text></svg>';
    const text = await new Blob([svg], { type: 'image/svg+xml' }).text();
    const style = /<style id="af2-svg-font">([\s\S]*?)<\/style>/.exec(text)?.[1] || '';
    return { hasStyle: !!style, data: style.includes('data:font/woff2'), blob: style.includes('blob:'), block: style.includes('font-display:block') };
  });
  expect(svgBlob).toEqual({ hasStyle: true, data: true, blob: false, block: true });

  // Nested flowchart editor iframe does NOT receive 5.67 MB base64 CSS; it reuses the same blob: URLs
  await createProject(page, app, { name: 'Font Dedup Flow', type: '流程圖設計', start: '範本' });
  await expect.poll(() => f.evaluate(() => !!document.getElementById('af2-flow-frame'))).toBe(true);
  const flowFontCheck = await f.evaluate(() => {
    const fr = document.getElementById('af2-flow-frame');
    const src = fr?.getAttribute('srcdoc') || '';
    return { hasBlob: src.includes('blob:'), hasBase64Font: src.includes('data:font/woff2'), len: src.length };
  });
  expect(flowFontCheck.hasBlob).toBe(true);
  expect(flowFontCheck.hasBase64Font).toBe(false);
  expect(flowFontCheck.len).toBeLessThan(2000000);

  // Language switch reuses the exact same Blob URLs (no re-decode / memory leak)
  await app.getByRole('radio', { name: 'EN' }).first().click();
  await expect(app.getByRole('button', { name: 'Save', exact: true })).toBeVisible({ timeout: 20000 });
  const appFontCssAfterSwitch = await engine(page).evaluate(() => document.getElementById('af2-fonts')?.textContent || '');
  expect(appFontCssAfterSwitch).toBe(appFontCss);

  expect(errors).toEqual([]);
});
