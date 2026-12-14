// FQ8 (flowchart audit 2026-12-14, as PQ12): with a step selected the editor's keys acted on the step wherever the focus
// was: Tab on a toolbar button added a step, Enter opened the step's rename box, the arrows moved it, Delete deleted it.
// A key whose target is a button, radio or dialog now belongs to that element; a radio group moves with the arrows.
import { test, expect } from '@playwright/test';
import { openIndex, createProject } from './helpers.js';

test('with a step selected, Tab, Enter, the arrows and Delete on a toolbar button do not touch the step', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '流程圖設計', start: '範本' });
  await expect.poll(() => page.frame({ name: 'af2-flow-frame' })?.evaluate(() => !!window.__flow && !!window.afFlowIme).catch(() => false)).toBe(true);
  const fl = page.frame({ name: 'af2-flow-frame' });
  const box = await app.locator('#af2-flow-frame').boundingBox();
  const at = await fl.evaluate(() => { const r = document.querySelector('.fl-node[data-node="n5"]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await page.mouse.click(box.x + at.x, box.y + at.y);
  await expect.poll(() => fl.evaluate(() => window.__flow.sel().nodes.join())).toBe('n5');
  const state = () => fl.evaluate(() => { const d = window.__flow.doc(), n = d.nodes.find(x => x.id === 'n5'); return { count: d.nodes.length, n5: n && [n.x, n.y, n.text], edit: !!document.querySelector('.fl-edit') }; });
  const before = await state();
  const zoomIn = fl.getByRole('button', { name: '放大' });
  await zoomIn.focus();
  for (const key of ['ArrowRight', 'ArrowDown', 'Delete', 'Backspace', 'x']) {
    await page.keyboard.press(key);
    expect(await state()).toEqual(before);
  }
  await page.keyboard.press('Tab');                                         // moves on, no new step
  await expect(zoomIn).not.toBeFocused();
  expect(await state()).toEqual(before);
  const help = fl.getByRole('button', { name: '快捷鍵' });
  await help.focus();
  await page.keyboard.press('Enter');                                       // the button, not the rename box
  await expect(fl.locator('.fl-help')).toBeVisible();
  expect(await state()).toEqual(before);
  expect(await fl.evaluate(() => window.__flow.sel().nodes.join())).toBe('n5');
  expect(errors).toEqual([]);
});

test('the arrows move the choice in a radio group (step colour) and the focus with it', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '流程圖設計', start: '範本' });
  await expect.poll(() => page.frame({ name: 'af2-flow-frame' })?.evaluate(() => !!window.__flow && !!window.afFlowIme).catch(() => false)).toBe(true);
  const fl = page.frame({ name: 'af2-flow-frame' });
  const box = await app.locator('#af2-flow-frame').boundingBox();
  const at = await fl.evaluate(() => { const r = document.querySelector('.fl-node[data-node="n5"]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await page.mouse.click(box.x + at.x, box.y + at.y);
  const radios = fl.locator('.fl-swatches [role=radio]');
  await expect(radios.first()).toBeVisible();
  await radios.first().focus();
  const x0 = await fl.evaluate(() => window.__flow.doc().nodes.find(n => n.id === 'n5').x);
  await page.keyboard.press('ArrowRight');
  await expect(radios.nth(1)).toBeFocused();
  await expect(radios.nth(1)).toHaveAttribute('aria-checked', 'true');
  expect(await fl.evaluate(() => window.__flow.doc().nodes.find(n => n.id === 'n5').x)).toBe(x0);   // was moved 10 px
  expect(errors).toEqual([]);
});
