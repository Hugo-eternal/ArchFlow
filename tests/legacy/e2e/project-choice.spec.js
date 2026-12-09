// UX2 (critique 2026-12-08 S2): 新建 → 建立專案 with a project open used to replace the whole project after a native
// confirm. Now a dialog offers 加入目前專案 (default), 儲存 JSON 並建立新專案 (with unsaved changes) and 建立新專案（取代）.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

const designs = page => engine(page).evaluate(() => designs.map(d => [d.name, d.type]));

test('新建 → 建立專案 with a project open: add the design to it, cancel, or replace', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  const dialogs = []; page.on('dialog', d => { dialogs.push(d.message()); d.dismiss(); });
  await createProject(page, app, { name: 'E2E 保留', start: '範本' });
  expect(await designs(page)).toEqual([['入門方塊圖', 'function']]);
  // 「＋」 next to the design name opens 新增設計
  await expect(app.locator('.af2-design-add')).toHaveAttribute('aria-label', '新增設計');
  await app.getByRole('button', { name: '新建', exact: true }).click();
  await app.getByRole('radio', { name: /^專案時程設計/ }).click();
  await app.getByRole('button', { name: '建立專案' }).click();
  const dlg = app.getByRole('dialog', { name: '目前的專案還開著' });
  await expect(dlg).toBeVisible();
  await expect(dlg.locator('[data-act="add"]')).toBeFocused();
  await expect(dlg.locator('.v2f-pc-lead')).toContainText('專案「E2E 保留」有 1 張設計，而且有未儲存的變更');
  await expect(dlg.locator('[data-act="save"]')).toBeVisible();
  // cancel keeps everything as it was
  await page.keyboard.press('Escape');
  await expect(dlg).toBeHidden();
  expect(await designs(page)).toEqual([['入門方塊圖', 'function']]);
  // add to the current project
  await app.getByRole('button', { name: '建立專案' }).click();
  await dlg.locator('[data-act="add"]').click();
  await expect.poll(() => designs(page)).toEqual([['入門方塊圖', 'function'], ['專案時程設計', 'schedule']]);
  expect(await engine(page).evaluate(() => [projectMeta.name, currentDesign().name, document.getElementById('startScreen').hidden])).toEqual(['E2E 保留', '專案時程設計', true]);
  await expect(app.locator('#notice')).toContainText('已在目前專案加入「專案時程設計」');
  // replace: a new project with only the chosen design
  await app.getByRole('button', { name: '新建', exact: true }).click();
  // the start screen clears the name when it opens (新專案 is the placeholder); typing before that is lost
  await expect(app.getByRole('textbox', { name: '專案名稱' }).last()).toHaveValue('');
  await app.getByRole('textbox', { name: '專案名稱' }).last().fill('E2E 新專案');
  await app.getByRole('radio', { name: /^流程圖設計/ }).click();
  await app.getByRole('button', { name: '建立專案' }).click();
  await dlg.locator('[data-act="replace"]').click();
  await expect.poll(() => engine(page).evaluate(() => [projectMeta.name, designs.length, designs[0].type])).toEqual(['E2E 新專案', 1, 'flowchart']);
  expect(dialogs).toEqual([]);                                           // no native confirm any more
  expect(errors).toEqual([]);
});
