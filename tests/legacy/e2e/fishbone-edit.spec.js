// IS2: the fishbone editor. Causes are added with ＋ or Enter, edited on the right (text, finding, sub-causes), deleted
// with Del; the head and categories are edited too; the editor's own undo / redo; every edit is stored in the project.
import { test, expect } from '@playwright/test';
import { openIndex, engine } from './helpers.js';

async function fishProject(page, start = '範本') {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await app.getByRole('radio', { name: /^魚骨圖設計/ }).click();
  await app.getByRole('radio', { name: start }).click();
  await app.getByRole('button', { name: '建立專案' }).click();
  const fish = page.frameLocator('#app').frameLocator('#af2-fish-frame');
  await expect(fish.locator('#canvas svg')).toBeVisible();
  return { app, errors, fish, fb: () => engine(page).evaluate(() => model.fishbone) };
}

test('add a cause with ＋, write it, mark it, add and remove sub-causes; undo and redo; stored in the project', async ({ page }) => {
  const { app, errors, fish, fb } = await fishProject(page, '空白設計');
  await engine(page).evaluate(() => { projectMeta.dirty = false; });
  await fish.locator('[data-addcat]').first().click();                    // 電源
  await expect(fish.locator('#xText')).toBeFocused();
  await page.keyboard.type('VDD 上電斜率過慢');
  await fish.locator('[data-st="root"]').click();
  await fish.locator('#xAddSub').click();
  await expect(fish.locator('[data-sub]')).toBeFocused();
  await page.keyboard.type('斜率 0.2 V/ms');
  await fish.locator('#xAddSub').click();
  await page.keyboard.type('暫時');
  await fish.locator('[data-delsub]').nth(1).click();
  const cause = (await fb()).cats[0].causes[0];
  expect(cause).toMatchObject({ text: 'VDD 上電斜率過慢', status: 'root', subs: [{ text: '斜率 0.2 V/ms' }] });
  expect(await engine(page).evaluate(() => projectMeta.dirty)).toBe(true);
  await expect(app.locator('.af2-status-stats')).toHaveText('1 個原因 · 1 個確認根因');
  await expect(fish.locator('#canvas')).toContainText('VDD 上電斜率過慢');
  // undo the sub-cause removal, then everything back to an empty 電源; redo brings the cause back
  await fish.locator('#xDone').click();
  await page.keyboard.press('Control+z');
  expect((await fb()).cats[0].causes[0].subs.map(s => s.text)).toEqual(['斜率 0.2 V/ms', '暫時']);
  // one undo step per action: add, text, finding, sub-cause, its text, another sub-cause, its text (the removal is undone)
  for (let i = 0; i < 7; i++) await fish.locator('#undo').click();
  await expect(fish.locator('#undo')).toBeDisabled();
  expect((await fb()).cats[0].causes).toEqual([]);
  await fish.locator('#redo').click();
  expect((await fb()).cats[0].causes).toHaveLength(1);
  expect(errors).toEqual([]);
});

test('keyboard: Enter adds the next cause in the same category, Del deletes, Esc clears the selection', async ({ page }) => {
  const { errors, fish, fb } = await fishProject(page);
  const before = (await fb()).cats[3].causes.length;                      // 韌體: 2
  await fish.locator('[data-cause]').filter({ hasText: 'Gamma 表未依溫度切換' }).first().click();
  await expect(fish.locator('#xText')).toHaveValue('Gamma 表未依溫度切換');
  await fish.locator('#canvas').focus();
  await page.keyboard.press('Enter');
  await expect(fish.locator('#xText')).toBeFocused();
  await page.keyboard.type('MIPI 時脈不穩');
  expect((await fb()).cats[3].causes.map(x => x.text).at(-1)).toBe('MIPI 時脈不穩');
  expect((await fb()).cats[3].causes).toHaveLength(before + 1);
  await page.keyboard.press('Escape');                                    // leaves the field
  await expect(fish.locator('#xText')).not.toBeFocused();
  await fish.locator('#canvas').focus();
  await page.keyboard.press('Delete');
  expect((await fb()).cats[3].causes).toHaveLength(before);
  // the selection moved to the cause before it; Esc clears it and the summary comes back
  await page.keyboard.press('Escape');
  await expect(fish.locator('aside')).toContainText('分析狀態');
  expect(errors).toEqual([]);
});

test('the problem, a category name and the 6M preset; save and reopen keeps the edits', async ({ page }) => {
  const { app, errors, fish, fb } = await fishProject(page);
  await fish.locator('[data-head]').click();
  await fish.locator('#hText').fill('高溫 85 °C 畫面殘影');
  await fish.locator('[data-cat]').nth(4).click();
  await fish.locator('#cName').fill('機構');
  expect((await fb()).problem).toBe('高溫 85 °C 畫面殘影');
  expect((await fb()).cats[4].name).toBe('機構');
  await fish.locator('#preset').selectOption('m6');
  expect((await fb()).cats.map(c => c.name)).toEqual(['人員', '機器', '材料', '方法', '環境', '量測']);
  await fish.locator('#undo').click();
  expect((await fb()).cats.map(c => c.name)[4]).toBe('機構');
  await expect(fish.locator('#preset')).toHaveValue('ad');
  // save → reopen
  const saved = await engine(page).evaluate(() => projectData());
  // one more edit after saving, then open the saved file: the saved content comes back with a new undo history
  await fish.locator('[data-head]').click();
  await fish.locator('#hText').fill('之後的修改');
  page.on('dialog', d => d.accept());
  await app.locator('#file').setInputFiles({ name: 'p.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(saved)) });
  await expect(fish.locator('#canvas')).toContainText('高溫 85 °C 畫面殘影');
  await expect(fish.locator('#canvas')).toContainText('機構');
  await expect(fish.locator('#canvas')).not.toContainText('之後的修改');
  await expect(fish.locator('#undo')).toBeDisabled();
  expect(errors).toEqual([]);
});

test('autosave while typing in the editor keeps the focus and every keystroke (projectData no longer blurs the iframe)', async ({ page }) => {
  const { errors, fish, fb } = await fishProject(page, '空白設計');
  await fish.locator('[data-addcat]').first().click();
  await expect(fish.locator('#xText')).toBeFocused();
  await page.keyboard.type('ABC');
  // the 2 s autosave tick, and a save, while the field has the focus
  await engine(page).evaluate(() => { projectMeta.dirty = true; window.afAutosave.save(); projectData(); });
  await expect(fish.locator('#xText')).toBeFocused();
  await page.keyboard.type('DEF');
  expect((await fb()).cats[0].causes[0].text).toBe('ABCDEF');
  expect((await engine(page).evaluate(() => window.afAutosave.read())).project.designs[0].diagram.fishbone.cats[0].causes[0].text).toMatch(/^ABC/);
  expect(errors).toEqual([]);
});

test('VS16, VS30: the canvas shows a focus ring when reached with the keyboard, and has a name', async ({ page }) => {
  const { errors, fish } = await fishProject(page);
  // Done on a cause's panel gives the canvas focus back (programmatic focus after a click is not :focus-visible);
  // reach it with Tab from the toolbar instead
  const canvas = fish.locator('#canvas');
  await fish.locator('body').evaluate(() => document.activeElement?.blur());
  for (let i = 0; i < 30 && !(await canvas.evaluate(e => e === document.activeElement)); i++) await page.keyboard.press('Tab');
  await expect(canvas).toBeFocused();
  const o = await canvas.evaluate(e => { const cs = getComputedStyle(e); return { style: cs.outlineStyle, width: parseFloat(cs.outlineWidth), fv: e.matches(':focus-visible') }; });
  expect(o.fv).toBe(true);
  expect(o.style).toBe('solid');
  expect(o.width).toBeGreaterThanOrEqual(2);
  // VS30: a focusable element needs a name for screen readers
  await expect(fish.getByRole('group', { name: '魚骨圖畫布' })).toBeFocused();
  expect(errors).toEqual([]);
});

test('LQ1: L, A and block shortcuts do not open the parts library or add hidden nodes in fishbone', async ({ page }) => {
  const { app, errors } = await fishProject(page, '空白設計');
  const f = engine(page);
  await f.evaluate(() => document.body.focus());
  await expect.poll(() => f.evaluate(() => document.activeElement?.tagName)).toBe('BODY');
  await page.keyboard.press('l');
  await expect(app.locator('.af2-parts')).toHaveCount(0);
  await page.keyboard.press('a');
  await page.keyboard.press('t');
  await page.keyboard.press('m');
  const inserted = await f.evaluate(() => window.afLib.insert('res'));
  expect(inserted).toBe(false);
  const state = await f.evaluate(() => ({
    nodes: model.nodes.length,
    texts: (model.texts || []).length,
    savedNodes: projectData().designs[0].diagram.nodes.length,
  }));
  expect(state).toEqual({ nodes: 0, texts: 0, savedNodes: 0 });
  expect(errors).toEqual([]);
});
