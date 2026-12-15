// module: designs:function — v2-fix LB3 (user 2026-12-15: 「編輯方塊文字時 都要按下enter 才可以」): typing in the
// inspector's name / subtitle fields shows on the block at once; leaving the field saves one undo step; Esc goes back.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject, settle } from './helpers.js';

test('LB3: block name and subtitle show on the canvas while typing', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app);
  const f = engine(page);
  await f.evaluate(() => localStorage.setItem('archflow-v2-tips-seen', '1'));
  await app.getByRole('button', { name: '新增方塊' }).first().click();
  await expect.poll(() => f.evaluate(() => document.activeElement?.value)).toBe('方塊 1');
  const id = await f.evaluate(() => model.nodes[0].id);
  const blockText = (sel) => f.evaluate(([id, sel]) => document.getElementById(id).querySelector(sel)?.textContent ?? null, [id, sel]);
  const focused = () => f.evaluate(() => document.activeElement?.closest('#inspector') ? document.activeElement.value : null);
  await page.keyboard.type('MCU');                          // replaces the selected 方塊 1, no Enter
  await expect.poll(() => blockText('.head .title')).toBe('MCU');
  expect(await focused()).toBe('MCU');                       // the field keeps the keyboard
  await page.keyboard.type('-A');
  await expect.poll(() => blockText('.head .title')).toBe('MCU-A');
  expect(await focused()).toBe('MCU-A');
  // leaving the field saves once: one undo brings back 方塊 1
  await page.keyboard.press('Tab');
  await settle(page);
  expect(await f.evaluate(() => model.nodes[0].partNumber)).toBe('MCU-A');
  await f.evaluate(() => undo());
  await settle(page);
  expect(await f.evaluate(() => model.nodes[0].partNumber)).toBe('方塊 1');
  expect(await blockText('.head .title')).toBe('方塊 1');
  // subtitle: shows under the name while typing
  await f.evaluate((id) => select({ type: 'node', id }), id);
  await settle(page);
  await f.evaluate(() => [...document.querySelectorAll('#inspector label')].find(l => /^副標題/.test(l.textContent.trim())).querySelector('input').focus());
  await expect.poll(focused).toBe('');
  await page.keyboard.type('主控');
  await expect.poll(() => blockText('.part-number')).toBe('主控');
  // Esc: the block and the field go back
  await page.keyboard.press('Escape');
  await settle(page);
  expect(await f.evaluate(() => model.nodes[0].title)).toBe('');
  expect(await blockText('.part-number')).toBe(null);
  expect(errors).toEqual([]);
});

test('LB3: the LCD module name shows on the canvas while typing', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app);
  const f = engine(page);
  await f.evaluate(() => { const v = document.getElementById('view').getBoundingClientRect(); window.afLib.insert('blk_lcd', { x: v.left + v.width / 2, y: v.top + v.height / 2 }); select({ type: 'node', id: model.nodes.find(x => x.afSym === 'lcd').id }); });
  await settle(page);
  const name = () => f.evaluate(() => document.querySelector('#blocks .lcd-name')?.textContent ?? null);
  const auto = await name();
  await f.evaluate(() => document.querySelector('#inspector .af50-name input').focus());
  await page.keyboard.type('Panel X');
  await expect.poll(name).toBe('Panel X');
  expect(await f.evaluate(() => document.activeElement?.value)).toBe('Panel X');
  await page.keyboard.press('Escape');
  await settle(page);
  expect(await name()).toBe(auto);
  expect(await f.evaluate(() => model.nodes.find(x => x.afSym === 'lcd').afLcd.nameAuto)).toBe(true);
  expect(errors).toEqual([]);
});
