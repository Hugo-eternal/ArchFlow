// FQ36 (flowchart audit 2026-12-14): 包含圖片 in the flowchart export was not remembered and turning it off hid the
// pictures in the editor too; the dialog's mask covered only the editor frame, the shell's bar and status stayed usable.
import { test, expect } from '@playwright/test';
import { openIndex, createProject } from './helpers.js';

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAgAAAAGCAIAAABxZ0isAAAAFElEQVR4nGPUjuliwAaYsIrSSQIAoY8BHSwg2+kAAAAASUVORK5CYII=', 'base64');

test('包含圖片 is the export choice only and is remembered; the shell is inert while the dialog is open', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '流程圖設計', start: '範本' });
  await expect.poll(() => page.frame({ name: 'af2-flow-frame' })?.evaluate(() => !!window.afFlowExport).catch(() => false)).toBe(true);
  const fl = page.frame({ name: 'af2-flow-frame' });
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), fl.getByRole('button', { name: /插入圖片/ }).first().click()]);
  await chooser.setFiles({ name: 'scope.png', mimeType: 'image/png', buffer: PNG });
  await expect.poll(() => fl.evaluate(() => window.__flow.images().length)).toBe(1);
  const pics = () => fl.evaluate(() => window.__flow.pics());
  expect(await pics()).toBe(true);
  const open = async () => { await app.getByRole('button', { name: '匯出', exact: true }).click(); await expect(fl.getByRole('dialog', { name: '匯出與預覽' })).toBeVisible(); };
  await open();
  // the shell around the editor: inert and dimmed
  expect(await app.locator('.af2-appbar').evaluate(el => !!el.closest('[inert]'))).toBe(true);
  expect(await app.locator('.af2-appbar').evaluate(el => !!el.closest('.v2f-flow-dim'))).toBe(true);
  await expect.poll(() => fl.evaluate(() => window.afFlowExport.state().svg.includes('<image'))).toBe(true);
  await fl.locator('[name=afxPics]').uncheck();
  await expect.poll(() => fl.evaluate(() => window.afFlowExport.state().svg.includes('<image'))).toBe(false);
  await page.keyboard.press('Escape');
  await expect(fl.getByRole('dialog', { name: '匯出與預覽' })).toBeHidden();
  await expect.poll(pics).toBe(true);                                      // the editor still shows its pictures
  expect(await app.locator('.af2-appbar').evaluate(el => !!el.closest('[inert]'))).toBe(false);
  await open();
  await expect(fl.locator('[name=afxPics]')).not.toBeChecked();            // remembered
  await expect.poll(() => fl.evaluate(() => window.afFlowExport.state().svg.includes('<image'))).toBe(false);
  await page.keyboard.press('Escape');
  await expect.poll(pics).toBe(true);
  expect(errors).toEqual([]);
});
