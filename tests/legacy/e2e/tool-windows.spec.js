// VS15 (tool-window audit 2026-12-10): Gamma Tuner's copy button had no text (so no name) until data was loaded, and
// Pattern Generator's group counts were #8193A6 on white, 3.2:1.
import { test, expect } from '@playwright/test';
import { openIndex } from './helpers.js';

test('VS15: Gamma Tuner copy button is named before any data is loaded', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await app.locator('.af2-tools-home:visible .af2-tool-tile.is-gamma').first().click();
  const tool = app.frameLocator('iframe.af2-tool-frame[title="Gamma Tuner"]');
  await expect(tool.locator('body')).toContainText('量測數據', { timeout: 15000 });
  const copy = tool.locator('#bCopy');
  await expect(copy).toBeDisabled();
  expect((await copy.textContent()).trim()).not.toBe('');
  expect(errors).toEqual([]);
});

test('VS15: Pattern Generator group counts are readable (≥ 4.5:1)', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await app.locator('.af2-tools-home:visible .af2-tool-tile.is-pg').first().click();
  const tool = app.frameLocator('iframe.af2-tool-frame[title="Pattern Generator"]');
  await expect(tool.locator('.grp>summary .n').first()).toBeVisible({ timeout: 15000 });
  const ratios = await tool.locator('body').evaluate(() => {
    const lum = c => { const [r, g, b] = c.match(/[\d.]+/g).map(Number).slice(0, 3).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const bg = el => { for (let e = el; e; e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; if (!/rgba\(0, 0, 0, 0\)|transparent/.test(c)) return c; } return 'rgb(255, 255, 255)'; };
    return [...document.querySelectorAll('.grp>summary .n')].filter(e => e.getClientRects().length).map(e => {
      const a = lum(getComputedStyle(e).color), b = lum(bg(e)); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    });
  });
  expect(ratios.length).toBeGreaterThan(0);
  for (const r of ratios) expect(r).toBeGreaterThanOrEqual(4.5);
  // TL2: the colour is in the page's source, legacy/tools/pattern.html
  expect(await page.frame('app').evaluate(() => document.querySelector('iframe.af2-tool-frame[title="Pattern Generator"]').dataset.v2fPage)).toBe('1');
  expect(errors).toEqual([]);
});

// TL1: the EDID Generator's page is legacy/tools/edid.html; its frame now allows the clipboard (the shell's allow without an
// origin never matched a srcdoc frame from file://, so "copy" only worked through the old execCommand fallback)
test.describe('TL1 tool pages', () => {
  test.use({ permissions: ['clipboard-read', 'clipboard-write'] });
  test('TL1: EDID Generator copies with the clipboard API', async ({ page }) => {
    const { app, errors } = await openIndex(page);
    await app.getByRole('button', { name: /^EDID Generator/ }).first().click();
    const tool = app.frameLocator('iframe.af2-tool-frame[title="EDID Generator"]');
    await expect(tool.locator('body')).toContainText('產生 EDID 基本區塊', { timeout: 15000 });
    expect(await tool.locator('body').evaluate(() => navigator.clipboard.writeText('probe').then(() => 'ok', e => e.name))).toBe('ok');
    expect(await tool.locator('body').evaluate(() => navigator.clipboard.readText())).toBe('probe');
    expect(await page.frame('app').evaluate(() => document.querySelector('iframe.af2-tool-frame[title="EDID Generator"]').dataset.v2fPage)).toBe('1');
    expect(errors).toEqual([]);
  });
});
