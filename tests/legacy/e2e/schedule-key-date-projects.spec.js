// KD10 (使用者 2026-12-10: 左側是各案子): a key date belongs to a project (案子); the 案子 dialog adds, renames, orders and
// deletes projects (only those without key dates); the key-date panel picks one; save and open keep them.
import { test, expect } from '@playwright/test';
import { openIndex, engine } from './helpers.js';

test('KD10: projects: add from a key date, rename, order, delete only when unused; the panel picks one; one undo step each', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await app.getByRole('radio', { name: /^專案時程設計/ }).click();
  await app.getByRole('radio', { name: /產品開發流程/ }).click();
  await app.getByRole('button', { name: '建立專案' }).click();
  await expect(app.locator('#af2-layer .af2-start')).toHaveCount(0);
  const f = engine(page), insp = app.locator('#inspector');
  const id = await f.evaluate(() => window.afKeyDates.add({ title: 'SOP', date: '2027-03-15', cat: 'prod' }));
  await f.evaluate(id => window.afKeyDateEdit.select(id), id);
  const panel = insp.locator('.v2f-kd-panel'), sel = panel.getByRole('combobox', { name: '案子' });
  await expect(sel).toHaveValue('');
  await expect(sel.locator('option')).toHaveText(['未分案']);
  // from the panel: the new project is given to this key date
  await panel.getByRole('button', { name: '管理案子' }).click();
  const dlg = app.locator('#v2fKdProjs');
  await expect(dlg).toBeVisible();
  await expect(dlg.locator('.v2f-kp-empty')).toBeVisible();
  const steps = await f.evaluate(() => past.length);
  await dlg.getByRole('textbox', { name: '新案子名稱' }).fill('12.3" 數位儀表');
  await dlg.getByRole('textbox', { name: '新案子的客戶或說明' }).fill('客戶 A · Tier 1');
  await dlg.getByRole('textbox', { name: '新案子名稱' }).press('Enter');
  await expect.poll(() => f.evaluate(() => window.afKeyDates.projs().map(p => [p.name, p.sub]))).toEqual([['12.3" 數位儀表', '客戶 A · Tier 1']]);
  expect(await f.evaluate(() => past.length)).toBe(steps + 1);
  const p1 = await f.evaluate(() => window.afKeyDates.projs()[0].id);
  expect(await f.evaluate(id => model.keyDates.find(k => k.id === id).proj, id)).toBe(p1);
  // two more, then order and rename
  for (const n of ['15.6" 中控大屏', 'HUD 抬頭顯示']) { await dlg.getByRole('textbox', { name: '新案子名稱' }).fill(n); await dlg.getByRole('button', { name: '新增', exact: true }).click(); }
  await expect(dlg.locator('.v2f-kp-list li')).toHaveCount(3);
  await dlg.getByRole('button', { name: '「HUD 抬頭顯示」往上移' }).click();
  await expect.poll(() => f.evaluate(() => window.afKeyDates.projs().map(p => p.name))).toEqual(['12.3" 數位儀表', 'HUD 抬頭顯示', '15.6" 中控大屏']);
  await dlg.locator('li').nth(1).locator('[name="kpName"]').fill('W-HUD');
  await dlg.locator('li').nth(1).locator('[name="kpName"]').press('Enter');
  await expect.poll(() => f.evaluate(() => window.afKeyDates.projs()[1].name)).toBe('W-HUD');
  // delete: not the one in use; the others yes
  await expect(dlg.locator('li').first().getByRole('button', { name: /^刪除/ })).toBeDisabled();
  await dlg.locator('li').nth(2).getByRole('button', { name: /^刪除/ }).click();
  await expect(dlg.locator('.v2f-kp-list li')).toHaveCount(2);
  await dlg.getByRole('button', { name: '完成' }).click();
  // the panel lists them; picking one moves the key date
  await expect(sel.locator('option')).toHaveText(['未分案', '12.3" 數位儀表', 'W-HUD']);
  const p2 = await f.evaluate(() => window.afKeyDates.projs()[1].id);
  await panel.getByRole('combobox', { name: '案子' }).selectOption(p2);
  await expect.poll(() => f.evaluate(id => model.keyDates.find(k => k.id === id).proj, id)).toBe(p2);
  // save and open keep them; a bad entry is dropped
  expect(await f.evaluate(() => validateDiagram({ schedule: true, nodes: [], edges: [], keyDateProjects: [{ id: 'a', name: 'A', sub: 'x' }, { id: 'a', name: 'dup' }, { name: 'no id' }] }).keyDateProjects)).toEqual([{ id: 'a', name: 'A', sub: 'x' }]);
  expect(errors).toEqual([]);
});
