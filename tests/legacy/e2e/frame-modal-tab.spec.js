// module: shell — v2-fix VS27 (focus-trap audit 2026-12-11): a modal dialog inside an editor frame is modal only for
// the frame, so Tab past its last control walked through the shell's app bar behind the open dialog.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject, settle } from './helpers.js';

test('VS27: Tab and Shift+Tab stay in the export dialog of the flowchart, power-sequence and fishbone editors', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  const exportBtn = app.getByRole('button', { name: '匯出', exact: true });
  // where the focus is, looking through the frames: in the frame's dialog, or the name of what has it
  const where = () => page.evaluate(() => {
    let a = document.activeElement;
    while (a?.tagName === 'IFRAME' && a.contentDocument) a = a.contentDocument.activeElement;
    return a?.closest('dialog,[role=dialog]') ? 'dialog' : (a?.tagName + ':' + (a?.getAttribute('aria-label') || a?.textContent || '').trim().slice(0, 16));
  });
  for (const [i, [type, frame]] of [['流程圖設計', 'af2-flow-frame'], ['上電時序設計', 'af2-seq-frame'], ['魚骨圖設計', 'af2-fish-frame']].entries()) {
    if (i) {
      await app.getByRole('button', { name: '新建', exact: true }).click();
      await expect(app.getByRole('textbox', { name: '專案名稱' }).last()).toHaveValue('');
    }
    await createProject(page, app, { name: 'M' + i, type, start: '範本' });
    if (i) { await app.locator('[data-act="replace"]').click(); await settle(page); }
    await engine(page).evaluate(() => { localStorage.setItem('archflow-v2-tips-seen', '1'); document.querySelector('.af2-tips button')?.click(); });
    await exportBtn.focus();
    await page.keyboard.press('Enter');
    await expect.poll(where, type).toBe('dialog');
    const seen = [];
    for (let k = 0; k < 20; k++) { await page.keyboard.press(k < 14 ? 'Tab' : 'Shift+Tab'); seen.push(await where()); }
    expect(seen.filter(s => s !== 'dialog'), type).toEqual([]);
    await page.keyboard.press('Escape');
    await expect(exportBtn, type).toBeFocused();
  }
  expect(errors).toEqual([]);
});
