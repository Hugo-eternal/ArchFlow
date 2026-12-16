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

test('LQ6: symbol label, power voltage, connector name and pin names show on the canvas while typing', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app);
  const f = engine(page);
  await f.evaluate(() => localStorage.setItem('archflow-v2-tips-seen', '1'));
  const ids = await f.evaluate(() => {
    const out = {};
    for (const k of ['res', 'vcc', 'conn_fpc']) { if (!window.afLib.insert(k)) throw new Error(k); out[k] = model.nodes.at(-1).id; }
    document.getElementById('add').click(); out.block = model.nodes.at(-1).id;
    select(null); return out;
  });
  await settle(page);
  const text = (id) => f.evaluate((id) => document.getElementById(id)?.textContent ?? '', id);
  const node = (id) => f.evaluate((id) => { const n = model.nodes.find(x => x.id === id); return { pn: n.partNumber, pins: n.ports.map(p => p.name) }; }, id);
  const focusIn = async (id, sel) => {
    await f.evaluate((id) => select({ type: 'node', id }), id);
    await settle(page);
    await f.evaluate((sel) => { const i = document.querySelector('#inspector ' + sel); for (let d = i.closest('details'); d; d = d.parentElement.closest('details')) d.open = true; i.focus(); i.select(); }, sel);
    await expect.poll(() => f.evaluate((sel) => document.activeElement === document.querySelector('#inspector ' + sel), sel)).toBe(true);
  };
  const steps = () => f.evaluate(() => past.length);

  // symbol label: on the canvas while typing, one undo step when leaving the field
  await focusIn(ids.res, 'input[data-af-live]');
  let s0 = await steps();
  await page.keyboard.type('R7');
  await expect.poll(() => text(ids.res)).toContain('R7');
  expect(await f.evaluate(() => document.activeElement?.value)).toBe('R7');
  await page.keyboard.press('Tab');
  await settle(page);
  expect((await node(ids.res)).pn).toBe('R7');
  expect(await steps()).toBe(s0 + 1);

  // power symbol voltage
  await focusIn(ids.vcc, 'input[data-af-live]');
  await page.keyboard.type('12V');
  await expect.poll(() => text(ids.vcc)).toContain('12V');
  await page.keyboard.press('Escape');                       // Esc: back to the voltage it had
  await settle(page);
  expect((await node(ids.vcc)).pn).not.toBe('12V');
  expect(await text(ids.vcc)).not.toContain('12V');

  // connector name
  await focusIn(ids.conn_fpc, 'input[data-af-live]');
  await page.keyboard.type('J9');
  await expect.poll(() => f.evaluate((id) => document.getElementById(id).querySelector('.af41-title')?.textContent, ids.conn_fpc)).toBe('J9');
  await page.keyboard.press('Escape');
  await settle(page);
  expect((await node(ids.conn_fpc)).pn).toBe('CN1');

  // a block's pin name
  await focusIn(ids.block, 'input.af15-port-name');
  s0 = await steps();
  await page.keyboard.type('VBUS');
  await expect.poll(() => f.evaluate((id) => [...document.getElementById(id).querySelectorAll('.pinname')].map(e => e.textContent), ids.block)).toContain('VBUS');
  expect(await f.evaluate(() => document.activeElement?.value)).toBe('VBUS');
  await page.keyboard.press('Escape');
  await settle(page);
  expect((await node(ids.block)).pins).toEqual(['IN', 'OUT']);
  await focusIn(ids.block, 'input.af15-port-name');
  await page.keyboard.type('VBUS');
  await page.keyboard.press('Tab');
  await settle(page);
  expect((await node(ids.block)).pins).toEqual(['VBUS', 'OUT']);
  expect(await steps()).toBe(s0 + 1);
  // an empty pin name is refused (afRenamePin): the pin and the canvas keep the saved name
  await focusIn(ids.block, 'input.af15-port-name');
  await page.keyboard.press('Backspace');
  await page.keyboard.press('Tab');
  await settle(page);
  expect((await node(ids.block)).pins).toEqual(['VBUS', 'OUT']);
  expect(await f.evaluate((id) => [...document.getElementById(id).querySelectorAll('.pinname')].map(e => e.textContent), ids.block)).toContain('VBUS');
  expect(errors).toEqual([]);
});

test('LQ6: the LCD module IC and connector names show on the canvas while typing', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app);
  const f = engine(page);
  const id = await f.evaluate(() => { const v = document.getElementById('view').getBoundingClientRect(); window.afLib.insert('blk_lcd', { x: v.left + v.width / 2, y: v.top + v.height / 2 }); const n = model.nodes.find(x => x.afSym === 'lcd'); select({ type: 'node', id: n.id }); return n.id; });
  await settle(page);
  const text = () => f.evaluate((id) => document.getElementById(id)?.textContent ?? '', id);
  const lcd = () => f.evaluate((id) => JSON.parse(JSON.stringify(model.nodes.find(x => x.id === id).afLcd)), id);
  const focus = async (sel) => {
    await f.evaluate((sel) => { const i = document.querySelector('#inspector ' + sel); for (let d = i.closest('details'); d; d = d.parentElement.closest('details')) d.open = true; i.focus(); i.select(); }, sel);
    await expect.poll(() => f.evaluate((sel) => document.activeElement === document.querySelector('#inspector ' + sel), sel)).toBe(true);
  };
  const a0 = await lcd(), edges0 = await f.evaluate(() => model.edges.length);

  await focus('.af50-icname input');
  const s0 = await f.evaluate(() => past.length);
  await page.keyboard.type('NT9');
  await expect.poll(text).toContain('NT9');
  expect(await f.evaluate(() => document.activeElement?.value)).toBe('NT9');
  expect(await f.evaluate(() => past.length)).toBe(s0);         // nothing saved while typing
  await page.keyboard.press('Tab');
  await settle(page);
  expect((await lcd()).icNames[0]).toBe('NT9');
  expect(await f.evaluate(() => past.length)).toBe(s0 + 1);

  await f.evaluate((id) => select({ type: 'node', id }), id);
  await settle(page);
  await focus('.af50-cn-name input');
  await page.keyboard.type('J42');
  await expect.poll(text).toContain('J42');
  await page.keyboard.press('Escape');                          // back to the module as it was
  await settle(page);
  expect(await text()).not.toContain('J42');
  const a1 = await lcd();
  expect(a1.cnNames).toEqual(a0.cnNames);
  expect(await f.evaluate(() => model.edges.length)).toBe(edges0);
  expect(errors).toEqual([]);
});
