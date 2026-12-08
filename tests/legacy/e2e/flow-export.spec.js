// UX19 (critique 2026-12-08 F3): the flowchart's 匯出 was a bare four-item menu (PNG 2×, SVG, Mermaid, JSON). It is now
// 匯出與預覽 like the other designs: format on the left, live preview and output size on the right, PNG 1× / 2× / 3×,
// white or transparent background.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { openIndex, engine, createProject } from './helpers.js';

async function openExport(page) {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '流程圖設計', start: '範本' });
  await expect.poll(() => page.frame({ name: 'af2-flow-frame' })?.evaluate(() => !!window.afFlowExport).catch(() => false)).toBe(true);
  const fl = page.frame({ name: 'af2-flow-frame' });
  await app.getByRole('button', { name: '匯出', exact: true }).click();
  await expect(fl.getByRole('dialog', { name: '匯出與預覽' })).toBeVisible();
  return { app, fl, errors };
}
const pngSize = buf => [buf.readUInt32BE(16), buf.readUInt32BE(20)];

test('export dialog: preview and size follow the options; a transparent 3× PNG is downloaded at that size', async ({ page }, info) => {
  const { fl, errors } = await openExport(page);
  const st = () => fl.evaluate(() => window.afFlowExport.state());
  let s = await st();
  expect([s.format, s.scale, s.bg]).toEqual(['png', 2, 'white']);
  expect(s.src).toMatch(/^blob:/);
  const [w2, h2] = s.size.match(/\d+/g).map(Number);
  expect(s.svg).toMatch(/<svg[^>]*>\s*<rect[^>]*fill="#fff"/);            // white background first
  await fl.getByRole('radio', { name: '3×' }).check();
  await fl.getByRole('radio', { name: '透明' }).check();
  await expect.poll(async () => (await st()).size).toBe(`${w2 / 2 * 3} × ${h2 / 2 * 3} px`);
  s = await st();
  expect(s.svg).not.toMatch(/<svg[^>]*>\s*<rect[^>]*fill="#fff"/);
  expect(s.svg).toContain('fl-export-title');                               // the FC4 title band stays
  const [d] = await Promise.all([page.waitForEvent('download'), fl.getByRole('button', { name: '匯出 PNG' }).click()]);
  const file = info.outputPath('flow.png'); await d.saveAs(file);
  const buf = fs.readFileSync(file);
  expect(pngSize(buf)).toEqual([w2 / 2 * 3, h2 / 2 * 3]);
  const corner = await engine(page).evaluate(async b64 => { const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode(); const c = document.createElement('canvas'); c.width = 4; c.height = 4; const g = c.getContext('2d'); g.drawImage(im, 0, 0); return g.getImageData(1, 1, 1, 1).data[3]; }, buf.toString('base64'));
  expect(corner).toBe(0);                                                    // transparent
  await expect(fl.getByRole('dialog', { name: '匯出與預覽' })).toBeHidden();
  expect(errors).toEqual([]);
});

test('export dialog: Mermaid and JSON show their text first; the choices are remembered', async ({ page }) => {
  const { app, fl, errors } = await openExport(page);
  await fl.getByRole('radio', { name: /Mermaid/ }).check();
  await expect(fl.locator('#afFlowExport .afx-stage pre')).toContainText('flowchart TD');
  await expect(fl.getByRole('button', { name: '複製 Mermaid' })).toBeVisible();
  await expect(fl.locator('#afFlowExport .afx-scale')).toBeHidden();
  await fl.getByRole('radio', { name: /JSON/ }).check();
  await expect(fl.locator('#afFlowExport .afx-stage pre')).toContainText('"app": "archflow-flow"');
  await expect(fl.locator('#afFlowExport .afx-note')).toContainText('只含這張流程圖');
  await expect(fl.locator('#afFlowExport .afx-size')).toContainText('個步驟');
  // Escape closes; the next 匯出 opens on JSON again
  await page.keyboard.press('Escape');
  await expect(fl.getByRole('dialog', { name: '匯出與預覽' })).toBeHidden();
  await app.getByRole('button', { name: '匯出', exact: true }).click();
  await expect.poll(() => fl.evaluate(() => window.afFlowExport.state().format)).toBe('json');
  // keys typed in the dialog do not reach the editor (Delete would remove the selected step)
  const n = await fl.evaluate(() => window.__flow.doc().nodes.length);
  await page.keyboard.press('Delete');
  expect(await fl.evaluate(() => window.__flow.doc().nodes.length)).toBe(n);
  expect(errors).toEqual([]);
});
