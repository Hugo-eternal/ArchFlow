// FQ9 (flowchart audit 2026-12-14; user: A): from the keyboard an existing step could not be selected, and a screen reader
// read the canvas as one run of text. The panel lists the steps as buttons; one selects the step and hands the keyboard
// to the canvas, so Enter renames it and Delete deletes it.
import { test, expect } from '@playwright/test';
import { openIndex, createProject } from './helpers.js';

test('the Steps list selects a step from the keyboard; then Enter renames it and Delete deletes it', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '流程圖設計', start: '範本' });
  await expect.poll(() => page.frame({ name: 'af2-flow-frame' })?.evaluate(() => !!window.__flow && !!window.afFlowIme).catch(() => false)).toBe(true);
  const fl = page.frame({ name: 'af2-flow-frame' });
  await expect(fl.locator('.fl-svg')).toHaveAttribute('role', 'group');
  const list = fl.getByRole('list', { name: '步驟清單' });
  await expect(list.getByRole('button')).toHaveCount(16);
  const item = list.getByRole('button', { name: '釋放 RESET' });
  await item.focus();
  await page.keyboard.press('Enter');
  await expect.poll(() => fl.evaluate(() => window.__flow.sel().nodes.join())).toBe('n5');
  await expect.poll(() => fl.evaluate(() => window.afFlowIme.state().focused)).toBe(true);
  await page.keyboard.press('Enter');                                       // rename the selected step
  const edit = fl.locator('.fl-edit');
  await expect(edit).toBeFocused();
  await edit.fill('RESET 放開');
  await edit.press('Enter');
  await expect.poll(() => fl.evaluate(() => window.__flow.doc().nodes.find(n => n.id === 'n5').text)).toBe('RESET 放開');
  await expect.poll(() => fl.evaluate(() => window.afFlowIme.state().focused)).toBe(true);
  await page.keyboard.press('Delete');
  await expect.poll(() => fl.evaluate(() => window.__flow.doc().nodes.some(n => n.id === 'n5'))).toBe(false);
  expect(errors).toEqual([]);
});
