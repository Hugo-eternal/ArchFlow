// AU5: an exported SVG carries the font it was drawn with (only the weights it uses), so its text keeps the same
// widths on a computer without Source Han Sans TC. The export dialog option is on by default and remembered.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { openIndex, engine, createProject } from './helpers.js';

async function exportSvg(page, app, info) {
  if (!(await engine(page).evaluate(() => document.getElementById('exportDialog')?.open))) {
    await app.getByRole('button', { name: '匯出', exact: true }).click();
  }
  await app.locator('#exportFormat').selectOption('svg');
  const [d] = await Promise.all([page.waitForEvent('download'), app.locator('#doExport').click()]);
  const file = info.outputPath('x' + Date.now() + '.svg');
  await d.saveAs(file);
  return fs.readFileSync(file, 'utf8');
}

test('AU5: SVG export embeds the used font weights; the option turns it off', async ({ page }, info) => {
  const { app, errors } = await openIndex(page, { realFonts: true });   // checks the embedded data: fonts
  await createProject(page, app, { name: 'E2E 字型', start: '範本' });
  await app.getByRole('button', { name: '匯出', exact: true }).click();
  await app.locator('#exportFormat').selectOption('svg');
  const row = app.locator('#v2fSvgFontRow');
  await expect(row).toBeVisible();
  await expect(row).toContainText('SVG 內嵌字型');
  await expect(row.locator('input')).toBeChecked();

  const svg = await exportSvg(page, app, info);
  expect(svg.startsWith('<svg')).toBe(true);
  const faces = svg.match(/@font-face\{[^}]*\}/g) || [];
  expect(faces.length).toBeGreaterThanOrEqual(1);
  for (const f of faces) { expect(f).toContain('Source Han Sans TC'); expect(f).toContain('data:font/woff2'); expect(f).not.toContain('local('); }
  // the SVG still parses and still has its text
  const ok = await engine(page).evaluate(s => { const d = new DOMParser().parseFromString(s, 'image/svg+xml'); return !d.querySelector('parsererror') && d.querySelectorAll('text').length > 0; }, svg);
  expect(ok).toBe(true);

  // PNG is not affected (no font in the PNG path): the preview source has no @font-face
  expect(await engine(page).evaluate(() => /@font-face/.test(pageExportDocument(false).source))).toBe(false);

  // off: plain SVG, and the choice is remembered when the dialog opens again
  await row.locator('input').uncheck();
  const plain = await exportSvg(page, app, info);
  expect(plain).not.toContain('@font-face');
  expect(plain.length).toBeLessThan(svg.length / 10);
  await page.keyboard.press('Escape');
  await app.getByRole('button', { name: '匯出', exact: true }).click();
  await app.locator('#exportFormat').selectOption('svg');
  await expect(row.locator('input')).not.toBeChecked();
  // the row only shows for SVG
  await app.locator('#exportFormat').selectOption('png');
  await expect(row).toBeHidden();
  expect(errors).toEqual([]);
});
