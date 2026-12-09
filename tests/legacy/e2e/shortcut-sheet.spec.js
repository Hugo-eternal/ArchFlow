// module: shell — v2-fix S4: the keyboard shortcut sheet lists copy / cut / paste, the multi-selection
// gestures, moving with the arrow keys and Shift+V, once (also when the sheet is opened again).
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

test('shortcut sheet lists the new shortcuts once', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { start: '範本' });
  const f = engine(page);
  const sheet = app.locator('[role=dialog][aria-label="鍵盤快速鍵"]');
  const rows = () => f.evaluate(() => [...document.querySelectorAll('[role=dialog].af2-keys section')].map(s => [s.querySelector('h3').textContent, [...s.querySelectorAll('.af2-keys-row')].map(r => r.querySelector('dt').textContent + '=' + r.querySelector('dd').textContent)]));
  for (let round = 0; round < 2; round++) {
    await f.evaluate(() => { select(null); document.activeElement?.blur?.(); });
    await page.keyboard.press('?');
    await expect(sheet).toBeVisible();
    const r = await rows();
    const general = r.find(([h]) => h === '一般')[1];
    expect(general.slice(3, 7)).toEqual(['CtrlY=重做', 'CtrlC=複製選取的方塊、文字框或區域框', 'CtrlX=剪下', 'CtrlV=貼上（放在旁邊的空位）']);
    const names = r.map(([h]) => h);
    expect(names.indexOf('多選與移動')).toBe(names.indexOf('畫布') + 1);
    expect(r.find(([h]) => h === '多選與移動')[1].map(x => x.split('=')[0])).toEqual(['Shift點選', 'Shift拖曳', '←→↑↓', 'ShiftV']);
    expect(names.filter(n => n === '多選與移動').length).toBe(1);
    await expect.poll(() => f.evaluate(() => !!document.activeElement?.closest('[role=dialog]'))).toBe(true);   // Esc is the sheet's once it has the focus
    await page.keyboard.press('Escape');
    await expect(sheet).toBeHidden();
  }
  expect(errors).toEqual([]);
});
