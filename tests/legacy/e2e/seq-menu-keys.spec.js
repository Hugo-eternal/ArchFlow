// module: shell — v2-fix VS26 (keyboard audit 2026-12-10): the power-sequence toolbar menus. 範本 did not close on
// Esc, and Esc with the focus on a menu item closed the menu under it, leaving the focus on the frame's <body>.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

test('VS26: power-sequence toolbar menus close on Esc and give the focus back to their button', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { name: '時序選單', type: '上電時序設計', start: '範本' });
  await engine(page).evaluate(() => { localStorage.setItem('archflow-v2-tips-seen', '1'); document.querySelector('.af2-tips button')?.click(); });
  await expect.poll(() => engine(page).evaluate(() => window.afFrameClipboard.fixes().filter(f => /^VS26/.test(f.id)).map(f => f.state).join())).toBe('applied,applied');
  const fr = () => page.frame({ name: 'af2-seq-frame' });
  const seq = app.frameLocator('#af2-seq-frame');
  const state = name => fr().evaluate(name => {
    const b = [...document.querySelectorAll('button[aria-expanded]')].find(e => e.textContent.trim() === name);
    const wrap = b.closest('.menu-wrap'), a = document.activeElement;
    return { open: !!wrap.querySelector('[role=menu]'), focus: a === b ? 'trigger' : wrap.contains(a) ? 'item' : a.tagName };
  }, name);
  for (const name of ['範本', '新增訊號', '顯示']) {
    const trig = seq.getByRole('button', { name, exact: true });
    await trig.focus();
    await expect(trig).toBeFocused();
    await page.keyboard.press('Enter');
    await expect.poll(() => state(name), name).toEqual({ open: true, focus: 'trigger' });
    await page.keyboard.press('Escape');                                   // from the button
    await expect.poll(() => state(name), name).toEqual({ open: false, focus: 'trigger' });
    await page.keyboard.press('Enter');
    await expect.poll(() => state(name), name).toEqual({ open: true, focus: 'trigger' });
    await page.keyboard.press('Tab');                                      // into the menu
    await expect.poll(() => state(name), name).toEqual({ open: true, focus: 'item' });
    await page.keyboard.press('Escape');                                   // from an item
    await expect.poll(() => state(name), name).toEqual({ open: false, focus: 'trigger' });
  }
  expect(errors).toEqual([]);
});
