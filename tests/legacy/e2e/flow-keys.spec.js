// FQ13 (flowchart audit 2026-12-14; user: A, as PQ14): in a flowchart the shortcut sheet listed every section (blocks,
// mouse, canvas, other designs) and said Shift + arrow moves 10 px (the flowchart moves 1 px); Ctrl+X and F did nothing
// and said nothing.
import { test, expect } from '@playwright/test';
import { openIndex, createProject, engine } from './helpers.js';

test('flowchart: the shortcut sheet lists the flowchart keys; Ctrl+X and F say what to use', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '流程圖設計', start: '範本' });
  await expect.poll(() => page.frame({ name: 'af2-flow-frame' })?.evaluate(() => !!window.__flow && !!window.afFlowIme).catch(() => false)).toBe(true);
  const fl = page.frame({ name: 'af2-flow-frame' });
  await app.getByRole('button', { name: '說明與快速鍵' }).first().click();
  const sheet = app.locator('[role=dialog].af2-keys');
  await expect(sheet).toBeVisible();
  const visible = () => sheet.evaluate(s => [...s.querySelectorAll('section')].filter(x => !x.hidden && x.getClientRects().length).map(x => x.querySelector('h3').textContent.trim()));
  await expect.poll(visible).toEqual(['一般', '流程圖']);
  const own = sheet.locator('section', { hasText: '流程圖' });
  await expect(own.locator('.af2-keys-row', { hasText: '加 Shift 一次 1 px（細調）' })).toBeVisible();
  await expect(own.locator('.af2-keys-row', { hasText: '步驟清單' })).toBeVisible();
  await expect(sheet.locator('section', { hasText: '一般' }).locator('.af2-keys-row', { hasText: '剪下' })).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  // in the editor with nothing selected: F and Ctrl+X say what to use instead
  const notice = () => engine(page).evaluate(() => document.querySelector('#notice').textContent);
  await fl.locator('.fl-canvas').click({ position: { x: 5, y: 5 } });
  await page.keyboard.press('f');
  await expect.poll(notice).toMatch(/流程圖沒有 A、T、B、P、G、F 單鍵/);
  await page.keyboard.press('Control+x');
  await expect.poll(notice).toMatch(/流程圖沒有剪下/);
  // with a step selected a letter still renames it
  const box = await app.locator('#af2-flow-frame').boundingBox();
  const c = await fl.evaluate(() => { const r = document.querySelector('.fl-node[data-node="n5"]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await page.mouse.click(box.x + c.x, box.y + c.y);
  await expect.poll(() => fl.evaluate(() => window.afFlowIme.state().focused)).toBe(true);
  await page.keyboard.press('f');
  await expect(fl.locator('.fl-edit')).toHaveValue('f');
  await page.keyboard.press('Escape');
  expect(errors).toEqual([]);
});
