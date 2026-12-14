// FQ1: with one step selected, the flowchart's input-method field (UX18) took the focus back from the shell: after a
// click on the project name, End + Backspace deleted the step, and typing renamed it; the export dialog's Esc left the
// focus on that field instead of 匯出. It now holds the focus only while the editor frame itself has it.
import { test, expect } from '@playwright/test';
import { openIndex, createProject } from './helpers.js';

async function openExample(page) {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '流程圖設計', start: '範本' });
  await expect.poll(() => page.frame({ name: 'af2-flow-frame' })?.evaluate(() => !!window.__flow && !!window.afFlowIme).catch(() => false)).toBe(true);
  return { app, errors, fl: page.frame({ name: 'af2-flow-frame' }) };
}
async function select(page, app, fl, id) {
  const box = await app.locator('#af2-flow-frame').boundingBox();
  const at = await fl.evaluate(id => { const r = document.querySelector(`.fl-node[data-node="${id}"]`).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, id);
  await page.mouse.click(box.x + at.x, box.y + at.y);
  await expect.poll(() => fl.evaluate(() => window.afFlowIme.state().focused)).toBe(true);
}
const text = (fl, id) => fl.evaluate(id => window.__flow.doc().nodes.find(n => n.id === id)?.text ?? null, id);

test('the project name keeps its typing and Backspace while a step is selected', async ({ page }) => {
  const { app, fl, errors } = await openExample(page);
  await select(page, app, fl, 'n5');
  const before = await text(fl, 'n5'), count = await fl.evaluate(() => window.__flow.doc().nodes.length);
  const name = app.locator('.af2-project-name');
  await name.click();
  await expect(name).toBeFocused();
  await page.keyboard.press('End');
  await page.keyboard.press('Backspace');
  await page.keyboard.type('XY');
  await expect(name).toBeFocused();
  await expect(name).toHaveValue('E2E 專XY');
  expect(await fl.evaluate(() => window.__flow.doc().nodes.length)).toBe(count);
  expect(await text(fl, 'n5')).toBe(before);
  await expect(fl.locator('.fl-edit')).toHaveCount(0);
  // back in the canvas, typing still names the selected step (UX18)
  await select(page, app, fl, 'n5');
  await page.keyboard.type('Go');
  await expect(fl.locator('.fl-edit')).toHaveValue('Go');
  await page.keyboard.press('Escape');
  expect(errors).toEqual([]);
});

test('Esc in the export dialog returns the focus to 匯出 while a step is selected', async ({ page }) => {
  const { app, fl, errors } = await openExample(page);
  await select(page, app, fl, 'n5');
  const btn = app.locator('.af2-appbar .af2-actions button').filter({ hasText: /^匯出$/ });
  await btn.click();
  const dlg = fl.locator('dialog[open]');
  await expect(dlg).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dlg).toHaveCount(0);
  await expect(btn).toBeFocused();
  await page.keyboard.press('Enter');                                       // the button, not the step's rename box
  await expect(fl.locator('dialog[open]')).toBeVisible();
  await expect(fl.locator('.fl-edit')).toHaveCount(0);
  expect(errors).toEqual([]);
});
