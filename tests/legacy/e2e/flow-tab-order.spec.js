// FQ38 (flowchart audit 2026-12-14): CR4 showed 復原／重做 after the main toolbar buttons with CSS order, but Tab
// reached them first: the focus jumped back and forth along the toolbar.
import { test, expect } from '@playwright/test';
import { openIndex, createProject } from './helpers.js';

test('Tab walks the flowchart toolbar in the order it is shown', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '流程圖設計', start: '範本' });
  const fl = page.frame({ name: 'af2-flow-frame' });
  await expect.poll(() => fl.evaluate(() => !!window.__flow).catch(() => false)).toBe(true);
  // the buttons in page order, and their places on screen, left to right
  const bar = await fl.evaluate(() => [...document.querySelectorAll('.fl-bar button')].filter(b => b.getClientRects().length).map(b => ({ t: b.title || b.textContent.trim(), x: b.getBoundingClientRect().left })));
  expect(bar.map(b => b.x)).toEqual([...bar.map(b => b.x)].sort((a, b) => a - b));
  expect(bar.slice(0, 5).map(b => b.t)).toEqual(['整理版面', '插入圖片', '依負責單位分欄', '復原', '重做']);
  // an edit gives 復原 something to undo (a disabled button is not in the Tab order)
  await fl.locator('.fl-bar button[title="整理版面"]').click();
  await fl.evaluate(() => { const b = document.querySelector('.fl-bar button[title="依負責單位分欄"]'); b.click(); });
  await expect(fl.locator('.fl-bar button[title="復原"]')).toBeEnabled();
  await fl.locator('.fl-bar button[title="整理版面"]').focus();
  const seen = [];
  for (let i = 0; i < 3; i++) { await page.keyboard.press('Tab'); seen.push(await fl.evaluate(() => document.activeElement.title || document.activeElement.textContent.trim())); }
  expect(seen).toEqual(['插入圖片', '新增一欄', '復原']);
  expect(errors).toEqual([]);
});
