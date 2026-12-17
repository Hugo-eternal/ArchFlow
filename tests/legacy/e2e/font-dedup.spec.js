// Embedded font (Source Han Sans TC, index.html line 3) in the app and its nested editors.
// OPT1 decoded it once in the wrapper into Blob URLs; AV1 (2026-12-17) undid that: decoding base64 with atob into
// object URLs is part of why the company antivirus blocked index.html (Scr.Malscript!gen). The app document and the
// nested editors get the font CSS as written (data: URLs), still with font-display: swap; SVG exports keep the raw CSS
// (font-display: block) through the wrapper's __afRawFontCss, which the shell's Ng() reads (its one direct edit).
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

test('fonts are embedded as data: URLs with font-display: swap, no Blob URLs, in the app and its nested editors', async ({ page }) => {
  const { app, errors } = await openIndex(page, { realFonts: true });
  const f = engine(page);

  // #af2-fonts holds the embedded font as written (data: URLs, 5.67 MB), font-display: swap, no blob: URLs (AV1)
  const appFontCss = await f.evaluate(() => document.getElementById('af2-fonts')?.textContent || '');
  expect(appFontCss.length).toBeGreaterThan(5000000);
  expect(appFontCss).not.toContain('blob:');
  expect(appFontCss).toContain('font-display:swap');
  expect(appFontCss).not.toContain('font-display:block');
  expect(appFontCss).toContain('data:font/woff2');
  expect(await page.evaluate(() => typeof window.__afFontBlobCss)).toBe('undefined');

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

  // The nested flowchart editor gets the same font CSS (the shell copies #af2-fonts into its srcdoc) and loads it
  await createProject(page, app, { name: 'Font Embed Flow', type: '流程圖設計', start: '範本' });
  await expect.poll(() => f.evaluate(() => !!document.getElementById('af2-flow-frame'))).toBe(true);
  const flowFontCheck = await f.evaluate(() => {
    const fr = document.getElementById('af2-flow-frame');
    const src = fr?.getAttribute('srcdoc') || '';
    return { hasBlob: src.includes('blob:'), hasBase64Font: src.includes('data:font/woff2') };
  });
  expect(flowFontCheck).toEqual({ hasBlob: false, hasBase64Font: true });
  await expect.poll(() => f.evaluate(async () => {
    const d = document.getElementById('af2-flow-frame')?.contentDocument;
    if (!d) return false;
    await d.fonts.ready;
    return [...d.fonts].some(font => font.family.includes('Source Han Sans TC') && font.status === 'loaded');
  }), { timeout: 20000 }).toBe(true);

  // Language switch puts in the same font CSS
  await app.getByRole('radio', { name: 'EN' }).first().click();
  await expect(app.getByRole('button', { name: 'Save', exact: true })).toBeVisible({ timeout: 20000 });
  const appFontCssAfterSwitch = await engine(page).evaluate(() => document.getElementById('af2-fonts')?.textContent || '');
  expect(appFontCssAfterSwitch).toBe(appFontCss);

  expect(errors).toEqual([]);
});
