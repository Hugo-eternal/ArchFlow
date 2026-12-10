// CR4 (新功能評審 P1): the fishbone and flowchart editors look like the rest of the app — the main action first in the
// toolbar, undo and redo as icons after it, no second 匯出 (the top bar has it); one export dialog layout for both, with
// sizes from the type scale; the flowchart selects in blueprint ink instead of bright blue.
import { test, expect } from '@playwright/test';
import { openIndex } from './helpers.js';

async function start(page, type) {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await app.getByRole('radio', { name: new RegExp('^' + type) }).click();
  await app.getByRole('button', { name: '建立專案' }).click();
  return { app, errors };
}
const box = loc => loc.evaluate(e => { const r = e.getBoundingClientRect(); return { x: r.x, w: r.width }; });
const size = (loc, sel) => loc.locator(sel).first().evaluate(e => getComputedStyle(e).fontSize);

test('CR4 fishbone: the toolbar starts with 新增原因, undo and redo are icons, no 匯出 of its own; the export dialog uses the shared layout', async ({ page }) => {
  const { app, errors } = await start(page, '魚骨圖設計');
  const fish = page.frameLocator('#app').frameLocator('#af2-fish-frame'), bar = fish.getByRole('toolbar', { name: '魚骨圖工具列' });
  await expect(bar).toBeVisible();
  const buttons = bar.getByRole('button');
  await expect(buttons.first()).toHaveText('＋ 新增原因');
  await expect(bar.getByRole('button', { name: '復原' })).toHaveText('');
  await expect(bar.getByRole('button', { name: '重做' })).toHaveText('');
  await expect(bar.getByRole('button', { name: '匯出' })).toHaveCount(0);
  const add = await box(buttons.first()), undo = await box(bar.getByRole('button', { name: '復原' })), preset = await box(bar.locator('select'));
  expect(add.x).toBeLessThan(undo.x);
  expect(undo.w).toBeLessThanOrEqual(34);
  expect(preset.x).toBeGreaterThan(1000);                                   // settings on the right
  // the dialog: format cards, segmented scale and background, sizes on the scale
  await app.getByRole('button', { name: '匯出', exact: true }).click();
  const dlg = fish.locator('#exp');
  await expect(dlg).toBeVisible();
  await expect(dlg.locator('.ex-fmt')).toHaveCount(3);
  await expect(dlg.locator('#fsScale .ex-seg label')).toHaveCount(3);
  await expect(dlg.locator('#fsBg .ex-seg label')).toHaveCount(2);
  expect([await size(dlg, '#expTitle'), await size(dlg, 'legend'), await size(dlg, '.ex-note'), await size(dlg, '#expGo')]).toEqual(['15px', '12px', '12px', '13px']);
  await expect(dlg.locator('#expNote')).toHaveText('圖面不含選取框與 ＋；標題是問題敘述，下方是設計名稱、原因數與日期。');
  expect(errors).toEqual([]);
});

test('CR4 flowchart: main actions first, undo and redo as icons after them; the selection is blueprint ink; the export dialog sizes match', async ({ page }) => {
  const { app, errors } = await start(page, '流程圖設計');
  const flow = page.frameLocator('#app').frameLocator('#af2-flow-frame');
  const tidy = flow.locator('.fl-bar > .fl-btn[title="整理版面"]'), undo = flow.locator('.fl-bar > .fl-btn[title="復原"]'), redo = flow.locator('.fl-bar > .fl-btn[title="重做"]');
  await expect(tidy).toBeVisible();
  const t = await box(tidy), u = await box(undo), r = await box(redo), check = await box(flow.locator('.fl-bar > .fl-menu-wrap').first());
  expect(t.x).toBeLessThan(u.x);
  expect(u.x).toBeLessThan(r.x);
  expect(r.x).toBeLessThan(check.x);
  expect(u.w).toBeLessThanOrEqual(34);
  await expect(undo).toHaveAccessibleName('復原');                            // the label is hidden, not removed
  // select a step: the dashed frame and the ＋ handles are ink #1E4A73
  await flow.locator('.fl-node').nth(1).click();
  await expect(flow.locator('[stroke="#2563EB"]').first()).toBeAttached();
  const colours = await flow.locator('body').evaluate(b => [...new Set([...b.querySelectorAll('[stroke="#2563EB"]')].map(e => getComputedStyle(e).stroke).concat([...b.querySelectorAll('[fill="#2563EB"]')].map(e => getComputedStyle(e).fill)))]);
  expect(colours).toEqual(['rgb(30, 74, 115)']);
  // its export dialog: the same sizes as the fishbone one
  await app.getByRole('button', { name: '匯出', exact: true }).click();
  const dlg = flow.locator('#afFlowExport');
  await expect(dlg).toBeVisible();
  expect([await size(dlg, '.afx-head strong'), await size(dlg, 'legend'), await size(dlg, '.afx-note'), await size(dlg, '.afx-go')]).toEqual(['15px', '12px', '12px', '13px']);
  expect(errors).toEqual([]);
});
