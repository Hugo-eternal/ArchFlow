// KD6 (使用者 2026-12-10): the key-date categories default to 客戶、生產、出貨、正式驗證 and can be added to, renamed,
// recoloured and deleted (when unused) in the 「關鍵日期類別」 dialog; each change is one undo step.
import { test, expect } from '@playwright/test';
import { openIndex, engine } from './helpers.js';

async function plan(page) {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await app.getByRole('radio', { name: /^專案時程設計/ }).click();
  await app.getByRole('radio', { name: /產品開發流程/ }).click();
  await app.getByRole('button', { name: '建立專案' }).click();
  const f = engine(page);
  await expect(app.locator('#inspector .af16-overview')).toBeVisible();
  await expect(app.locator('#af2-layer .af2-start')).toHaveCount(0);
  await expect.poll(() => f.evaluate(() => document.activeElement?.getAttribute('aria-label') || document.activeElement?.tagName)).not.toBe('專案名稱');
  return { app, errors, f, insp: app.locator('#inspector') };
}
const cats = f => f.evaluate(() => window.afKeyDates.cats().map(c => [c.name, c.color.toLowerCase()]));

test('KD6: defaults; add a category with a colour from a key date; rename, recolour, delete; undo', async ({ page }) => {
  const { app, errors, f, insp } = await plan(page);
  expect(await cats(f)).toEqual([['客戶', '#2b5c8a'], ['生產', '#2e6e62'], ['出貨', '#c7832f'], ['正式驗證', '#8e3b6e']]);
  const id = await f.evaluate(() => window.afKeyDates.add({ title: 'EVT 開始', date: '2026-12-20', cat: 'prod' }));
  await f.evaluate(id => window.afKeyDateEdit.select(id), id);
  const panel = insp.locator('.v2f-kd-panel');
  await expect(panel.getByRole('radiogroup', { name: '類別' }).getByRole('radio')).toHaveText(['客戶', '生產', '出貨', '正式驗證']);
  // from the panel: the new category goes to this key date, in one step
  await panel.getByRole('button', { name: '＋ 新增／編輯類別' }).click();
  const dlg = app.locator('#v2fKdCats');
  await expect(dlg).toBeVisible();
  expect(await dlg.locator('.v2f-kc-list li input[name="kcName"]').evaluateAll(l => l.map(i => i.value))).toEqual(['客戶', '生產', '出貨', '正式驗證']);
  await expect(dlg.locator('.v2f-kc-list li small')).toHaveText(['未使用', '1 個關鍵日期', '未使用', '未使用']);
  await expect(dlg.locator('li[data-id="prod"] .v2f-kc-del')).toBeDisabled();       // in use
  const name = dlg.getByRole('textbox', { name: '新類別名稱' });
  await expect(name).toBeFocused();
  // the first palette colour not in use is chosen; pick another one
  await expect(dlg.locator('.v2f-kc-pal [aria-checked="true"]')).toHaveAttribute('data-color', '#4F6175');
  await dlg.locator('.v2f-kc-pal [data-color="#23798A"]').click();
  const steps = await f.evaluate(() => past.length);
  await name.fill('EVT');
  await name.press('Enter');
  await expect.poll(() => cats(f)).toEqual([['客戶', '#2b5c8a'], ['生產', '#2e6e62'], ['出貨', '#c7832f'], ['正式驗證', '#8e3b6e'], ['EVT', '#23798a']]);
  expect(await f.evaluate(() => past.length)).toBe(steps + 1);
  const evt = await f.evaluate(() => window.afKeyDates.cats().find(c => c.name === 'EVT').id);
  expect(await f.evaluate(id => model.keyDates.find(k => k.id === id).cat, id)).toBe(evt);
  await expect(name).toHaveValue('');
  await expect(name).toBeFocused();
  // the same name again is refused
  await name.fill('EVT'); await name.press('Enter');
  await expect.poll(() => f.evaluate(() => window.afKeyDates.cats().length)).toBe(5);
  await name.fill('');
  // a custom colour, then add without assigning (only the first add goes to the key date)
  await dlg.locator('input[name="kcNewColor"]').evaluate(i => { i.value = '#aa3355'; i.dispatchEvent(new Event('change', { bubbles: true })); });
  await expect(dlg.locator('.v2f-kc-custom')).toHaveClass(/on/);
  await name.fill('客戶稽核'); await dlg.getByRole('button', { name: '新增', exact: true }).click();
  await expect.poll(() => cats(f)).toContainEqual(['客戶稽核', '#aa3355']);
  expect(await f.evaluate(id => model.keyDates.find(k => k.id === id).cat, id)).toBe(evt);
  // rename and recolour a built-in category
  const ship = dlg.locator('li[data-id="ship"]');
  await ship.locator('input[name="kcName"]').fill('出貨／交樣');
  await ship.locator('input[name="kcName"]').press('Enter');
  // its colour: the swatch opens the palette under the row; Esc closes the palette, not the dialog
  await ship.getByRole('button', { name: '變更「出貨／交樣」的顏色' }).click();
  await expect(ship.locator('.v2f-kc-rowpal [aria-checked="true"]')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(ship.locator('.v2f-kc-rowpal')).toHaveCount(0);
  await expect(dlg).toBeVisible();
  await expect(ship.locator('[data-kc="pick"]')).toBeFocused();
  await ship.locator('[data-kc="pick"]').click();
  await ship.locator('.v2f-kc-rowpal [data-color="#6A5A9A"]').click();
  await expect.poll(() => cats(f)).toContainEqual(['出貨／交樣', '#6a5a9a']);
  await expect(ship.locator('.v2f-kc-rowpal')).toHaveCount(0);
  await ship.locator('[data-kc="pick"]').click();
  await ship.locator('.v2f-kc-rowpal input[type="color"]').evaluate(i => { i.value = '#b06a10'; i.dispatchEvent(new Event('change', { bubbles: true })); });
  await expect.poll(() => cats(f)).toContainEqual(['出貨／交樣', '#b06a10']);
  // delete an unused category
  await dlg.locator('li[data-id="verify"] .v2f-kc-del').click();
  await expect.poll(() => f.evaluate(() => window.afKeyDates.cats().map(c => c.name))).toEqual(['客戶', '生產', '出貨／交樣', 'EVT', '客戶稽核']);
  await dlg.getByRole('button', { name: '完成' }).click();
  await expect(dlg).toBeHidden();
  // the panel and the Gantt marker follow
  await expect(panel.getByRole('radiogroup', { name: '類別' }).getByRole('radio', { name: 'EVT' })).toHaveAttribute('aria-checked', 'true');
  await f.evaluate(() => window.afScheduleView('gantt'));
  await expect(app.locator(`#view > .v2f-gantt .v2f-gt-kd[data-kd="${id}"] > path`).last()).toHaveAttribute('fill', '#23798a');
  // undo goes back one change at a time
  await f.evaluate(() => undo());
  await expect.poll(() => f.evaluate(() => window.afKeyDates.cats().map(c => c.name))).toContain('正式驗證');
  expect(errors).toEqual([]);
});

test('KD6: stored categories survive save and open; older files keep their categories; the overview and the event view open the dialog', async ({ page }) => {
  const { app, errors, f, insp } = await plan(page);
  // a file from V2.18.0: key dates in 法規 and 展覽, no stored list
  await f.evaluate(() => { window.afKeyDates.add({ title: '送件', date: '2026-12-20', cat: 'reg' }); window.afKeyDates.add({ title: '展覽', date: '2027-01-20', cat: 'show' }); });
  expect(await f.evaluate(() => window.afKeyDates.cats().map(c => c.name))).toEqual(['客戶', '生產', '出貨', '正式驗證', '法規', '展覽']);
  // the overview opens the dialog (in the Gantt view: KD9, the timeline view shows no key dates)
  await f.evaluate(() => window.afScheduleView('gantt'));
  await insp.locator('.v2f-kd-ov').getByRole('button', { name: '管理類別' }).click();
  const dlg = app.locator('#v2fKdCats');
  await expect(dlg).toBeVisible();
  await dlg.getByRole('textbox', { name: '新類別名稱' }).fill('EVT');
  await dlg.getByRole('button', { name: '新增', exact: true }).click();
  await expect.poll(() => f.evaluate(() => model.keyDateCats?.map(c => [c.id, c.name]))).toEqual([['customer', ''], ['prod', ''], ['ship', ''], ['verify', ''], ['reg', ''], ['show', ''], [expect.stringMatching(/^c/), 'EVT']]);
  await page.keyboard.press('Escape');
  await expect(dlg).toBeHidden();
  // save and open keep the list
  const saved = await f.evaluate(() => { storeWorkspace(); return JSON.parse(JSON.stringify(currentDesign().state.model.keyDateCats)); });
  expect(saved.length).toBe(7);
  expect(await f.evaluate(() => validateDiagram({ schedule: true, nodes: [], edges: [], keyDateCats: [{ id: 'x', name: 'X', color: '#123456' }, { id: 'bad', name: 'B', color: 'red' }] }).keyDateCats)).toEqual([{ id: 'x', name: 'X', color: '#123456' }]);
  // the event view's overview opens it too
  await app.locator('.af2-cmdbar .v2f-viewseg [data-view="events"]').click();
  await app.locator('#inspector .v2f-ev-ov').getByRole('button', { name: '管理類別（新增、改名、改色）' }).click();
  await expect(dlg).toBeVisible();
  await expect(dlg.locator('.v2f-kc-list li')).toHaveCount(7);
  expect(errors).toEqual([]);
});
