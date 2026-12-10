// module: shell — v2-fix VS24 (keyboard audit 2026-12-10): after Esc closed an export dialog the keyboard focus was
// lost — on the page body in the project schedule (its dialog blurred the opener first) and on the editor frame's body
// in the flowchart, power-sequence and fishbone editors (their dialogs live inside the frame). The architecture export
// already returned to 匯出; now every design type does.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject, settle } from './helpers.js';

test('VS24: closing the export dialog with Esc gives the focus back to 匯出 (schedule, flowchart, power sequence, fishbone)', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  const exportBtn = app.getByRole('button', { name: '匯出', exact: true });
  for (const [i, [type, frame]] of [['專案時程設計', null], ['流程圖設計', 'af2-flow-frame'], ['上電時序設計', 'af2-seq-frame'], ['魚骨圖設計', 'af2-fish-frame']].entries()) {
    if (i) {
      await app.getByRole('button', { name: '新建', exact: true }).click();
      await expect(app.getByRole('textbox', { name: '專案名稱' }).last()).toHaveValue('');   // cleared as the start screen opens
    }
    await createProject(page, app, { name: 'F' + i, type, start: '範本' });
    if (i) { await app.locator('[data-act="replace"]').click(); await settle(page); }
    await engine(page).evaluate(() => { localStorage.setItem('archflow-v2-tips-seen', '1'); document.querySelector('.af2-tips button')?.click(); });
    const fr = () => frame ? page.frame({ name: frame }) : page.frame('app');
    const open = () => fr().evaluate(() => [...document.querySelectorAll('dialog[open],[role=dialog]')].some(d => d.getClientRects().length && /匯出|export/i.test(d.getAttribute('aria-label') || d.textContent.slice(0, 80))));
    await exportBtn.focus();
    await page.keyboard.press('Enter');
    await expect.poll(open, type).toBe(true);
    // the editors move the focus into their dialog a moment after it shows; Esc before that goes elsewhere
    await expect.poll(() => fr().evaluate(() => !!document.activeElement?.closest('dialog,[role=dialog]')), type).toBe(true);
    await page.keyboard.press('Escape');
    await expect.poll(open, type).toBe(false);
    await expect(exportBtn, type).toBeFocused();
  }
  expect(errors).toEqual([]);
});
