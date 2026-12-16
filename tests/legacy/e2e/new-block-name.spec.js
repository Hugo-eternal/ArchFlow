// module: designs:function — v2-fix AD4 + LB2: new blocks are named 方塊 1, 方塊 2, …; after the toolbar button or
// parts library inserts a block, the name field is ready for typing; plain Delete while the auto-focused name is
// untouched deletes the block (one undo step), Escape returns focus to the canvas while keeping the block selected, and
// editing / moving the caret / Backspace / manually refocusing leaves Delete for text editing; adding with A keeps the
// keyboard on the canvas.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject, settle } from './helpers.js';

const inspectorName = (app) =>
  app.locator('#inspector label', { hasText: /^名稱 \/ 型號/ }).locator('input[type=text],input:not([type])');

async function waitAutoNameFocused(f, app, expectedName) {
  const input = inspectorName(app);
  await expect(input).toBeFocused();
  if (expectedName !== undefined) {
    await expect.poll(() => f.evaluate(() => [
      document.activeElement?.tagName,
      document.activeElement?.value,
      document.activeElement?.selectionStart,
      document.activeElement?.selectionEnd,
    ])).toEqual(['INPUT', expectedName, 0, expectedName.length]);
  } else {
    await expect.poll(() => f.evaluate(() => {
      const a = document.activeElement;
      return a?.tagName === 'INPUT' && a.value.length > 0 && a.selectionStart === 0 && a.selectionEnd === a.value.length ? a.value : null;
    })).not.toBeNull();
  }
  return input;
}

test('new block names and typing the name right away', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app);
  const f = engine(page);
  await f.evaluate(() => localStorage.setItem('archflow-v2-tips-seen', '1'));
  await app.getByRole('button', { name: '新增方塊' }).first().click();
  await expect.poll(() => f.evaluate(() => [document.activeElement?.tagName, document.activeElement?.value, document.activeElement?.selectionStart, document.activeElement?.selectionEnd])).toEqual(['INPUT', '方塊 1', 0, 4]);
  await page.keyboard.type('MCU');
  await page.keyboard.press('Enter');
  await expect.poll(() => f.evaluate(() => model.nodes.map(n => n.partNumber))).toEqual(['MCU']);
  // the A shortcut: two more blocks, the focus stays off the name field
  await f.evaluate(() => { document.activeElement?.blur?.(); select(null); });
  await page.keyboard.press('a'); await page.keyboard.press('a');
  await expect.poll(() => f.evaluate(() => model.nodes.map(n => n.partNumber))).toEqual(['MCU', '方塊 1', '方塊 2']);
  expect(await f.evaluate(() => document.activeElement?.tagName)).not.toBe('INPUT');
  expect(errors).toEqual([]);
});

test('LB2: Delete removes a new toolbar block while its auto-focused name is untouched, and undo restores it', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app);
  const f = engine(page);
  await f.evaluate(() => localStorage.setItem('archflow-v2-tips-seen', '1'));
  await app.getByRole('button', { name: '新增方塊' }).first().click();
  await waitAutoNameFocused(f, app, '方塊 1');
  await page.keyboard.press('Delete');
  await expect.poll(() => f.evaluate(() => model.nodes.length)).toBe(0);
  await settle(page);
  expect(await f.evaluate(() => selection)).toBeNull();
  await expect(app.locator('.af2-toasts .af2-toast')).toBeVisible();
  await page.keyboard.press('Control+z');
  await expect.poll(() => f.evaluate(() => model.nodes.length)).toBe(1);
  await settle(page);
  expect(await f.evaluate(() => model.nodes[0].partNumber)).toBe('方塊 1');
  expect(errors).toEqual([]);
});

test('LB2: Delete removes a newly inserted parts-library block while its auto-focused name is untouched', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app);
  const f = engine(page);
  await f.evaluate(() => localStorage.setItem('archflow-v2-tips-seen', '1'));
  await app.getByRole('button', { name: '元件庫' }).click();
  await app.locator('.af2-parts-grid li.af2-tile').filter({ hasText: 'MCU 微控制器' }).first().click();
  await waitAutoNameFocused(f, app, 'MCU 微控制器');
  await page.keyboard.press('Delete');
  await expect.poll(() => f.evaluate(() => model.nodes.some(n => n.afPart === 'blk_mcu'))).toBe(false);
  await settle(page);
  await page.keyboard.press('Control+z');
  await expect.poll(() => f.evaluate(() => model.nodes.some(n => n.afPart === 'blk_mcu'))).toBe(true);
  await settle(page);
  expect(errors).toEqual([]);
});

test('LB2: Escape returns focus to the canvas while keeping the block selected, then Delete removes it', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app);
  const f = engine(page);
  await f.evaluate(() => localStorage.setItem('archflow-v2-tips-seen', '1'));
  await app.getByRole('button', { name: '新增方塊' }).first().click();
  await waitAutoNameFocused(f, app, '方塊 1');
  const id = await f.evaluate(() => model.nodes[0].id);
  await page.keyboard.press('Escape');
  await expect.poll(() => f.evaluate(() => document.activeElement?.tagName)).toBe('BODY');
  await settle(page);
  expect(await f.evaluate(() => selection)).toEqual({ type: 'node', id });
  expect(await f.evaluate(() => model.nodes[0].partNumber)).toBe('方塊 1');
  await page.keyboard.press('Delete');
  await expect.poll(() => f.evaluate(() => model.nodes.length)).toBe(0);
  await settle(page);
  expect(errors).toEqual([]);
});

test('LB2: after Backspace, typing, moving the caret, or manually refocusing, Delete edits text instead of deleting the block', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app);
  const f = engine(page);
  await f.evaluate(() => localStorage.setItem('archflow-v2-tips-seen', '1'));
  const addBtn = app.getByRole('button', { name: '新增方塊' }).first();

  // (a) Backspace clears the selected default text without deleting the block
  await addBtn.click();
  const inputA = await waitAutoNameFocused(f, app, '方塊 1');
  await page.keyboard.press('Backspace');
  await expect(inputA).toHaveValue('');
  await settle(page);
  expect(await f.evaluate(() => model.nodes.length)).toBe(1);

  // (b) Moving the caret disarms LB2 so Delete removes only the next character
  await addBtn.click();
  await expect.poll(() => f.evaluate(() => model.nodes.length)).toBe(2);
  const inputB = await waitAutoNameFocused(f, app);
  const nameB = await inputB.inputValue();
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Delete');
  await expect(inputB).toHaveValue(nameB.slice(1));
  await settle(page);
  expect(await f.evaluate(() => model.nodes.length)).toBe(2);

  // (c) Leaving via Escape and clicking back into the name field disarms LB2
  await addBtn.click();
  await expect.poll(() => f.evaluate(() => model.nodes.length)).toBe(3);
  const inputC = await waitAutoNameFocused(f, app);
  await page.keyboard.press('Escape');
  await expect.poll(() => f.evaluate(() => document.activeElement?.tagName)).toBe('BODY');
  await inputC.click();
  await expect(inputC).toBeFocused();
  await page.keyboard.press('Control+a');
  await page.keyboard.press('Delete');
  await expect(inputC).toHaveValue('');
  await settle(page);
  expect(await f.evaluate(() => model.nodes.length)).toBe(3);

  // (d) Typing then Control+A + Delete clears text instead of deleting the block (last because typing updates AD4's 500ms lastKeyAt guard)
  await addBtn.click();
  await expect.poll(() => f.evaluate(() => model.nodes.length)).toBe(4);
  const inputD = await waitAutoNameFocused(f, app);
  await page.keyboard.type('CPU');
  await expect(inputD).toHaveValue('CPU');
  await page.keyboard.press('Control+a');
  await page.keyboard.press('Delete');
  await expect(inputD).toHaveValue('');
  await settle(page);
  expect(await f.evaluate(() => model.nodes.length)).toBe(4);
  expect(errors).toEqual([]);
});

test('LQ10: symbols, connectors and the LCD module from the parts library also start in their name field', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app);
  const f = engine(page);
  await f.evaluate(() => localStorage.setItem('archflow-v2-tips-seen', '1'));
  const insert = async (id) => {   // click the tile, as a user does (the tile's name, exactly)
    await f.evaluate(() => select(null));
    await settle(page);
    const zh = await f.evaluate((id) => window.afLib.items.find(i => i.id === id).zh, id);
    await app.getByRole('button', { name: '元件庫' }).click();
    await app.locator('.af2-parts-grid li.af2-tile > b').getByText(zh, { exact: true }).click();
    await settle(page);
  };
  const focus = () => f.evaluate(() => {
    const a = document.activeElement, n = model.nodes.find(x => x.id === selection?.id);
    return { inInspector: !!a?.closest('#inspector'), lcd: !!a?.closest('.af50-name'), live: a?.dataset?.afLive || null, value: a?.value ?? null, sel: a ? [a.selectionStart, a.selectionEnd] : null, kind: n?.afSym || n?.afPart || null };
  });
  await insert('res');
  await expect.poll(focus).toMatchObject({ inInspector: true, live: 'partNumber', value: '', kind: 'res' });
  await page.keyboard.type('R1');                            // typing labels it at once
  await page.keyboard.press('Enter');
  await settle(page);
  expect(await f.evaluate(() => model.nodes.find(x => x.afSym === 'res').partNumber)).toBe('R1');

  await insert('vcc');
  await expect.poll(focus).toMatchObject({ inInspector: true, live: 'partNumber', kind: 'vcc' });
  const v = await focus();
  expect(v.sel).toEqual([0, v.value.length]);              // the voltage is selected, ready to retype

  await insert('conn_fpc');
  await expect.poll(focus).toMatchObject({ inInspector: true, live: 'partNumber', value: 'CN1', kind: 'conn' });

  await insert('blk_lcd');
  await expect.poll(focus).toMatchObject({ inInspector: true, lcd: true, kind: 'lcd' });

  // GND has no name field: the canvas keeps the keyboard
  await insert('gnd');
  await expect.poll(() => f.evaluate(() => model.nodes.some(x => x.afSym === 'gnd'))).toBe(true);
  expect((await focus()).inInspector).toBe(false);

  // as for blocks (LB2): an untouched, auto-focused name field lets Delete remove the new part
  await insert('cap');
  await expect.poll(focus).toMatchObject({ inInspector: true, kind: 'cap' });
  await page.keyboard.press('Delete');
  await expect.poll(() => f.evaluate(() => model.nodes.some(x => x.afSym === 'cap'))).toBe(false);
  expect(errors).toEqual([]);
});

test('AR2: R right after inserting a part turns it (untouched name field), the next R turns it again', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app);
  const f = engine(page);
  await f.evaluate(() => localStorage.setItem('archflow-v2-tips-seen', '1'));
  const insert = async (id) => {
    await f.evaluate(() => select(null));
    await settle(page);
    await page.waitForTimeout(600);   // AD4: a part added within 0.5 s of a key press (the A shortcut) keeps the canvas focus
    const zh = await f.evaluate((id) => window.afLib.items.find(i => i.id === id).zh, id);
    await app.getByRole('button', { name: '元件庫' }).click();
    await app.locator('.af2-parts-grid li.af2-tile > b').getByText(zh, { exact: true }).click();
    await expect.poll(() => f.evaluate(() => !!document.activeElement?.closest('#inspector'))).toBe(true);
  };
  const state = (sym) => f.evaluate((sym) => { const n = model.nodes.findLast(x => x.afSym === sym); return { pn: n.partNumber, rot: n.afRot || 0, conn: n.afConn?.rot || 0, lcd: n.afLcd?.orient || null, name: n.afLcd?.name ?? null }; }, sym);
  // resistor: 0 → 90 → 0
  await insert('res');
  await page.keyboard.press('r');
  await expect.poll(() => state('res')).toMatchObject({ pn: '', rot: 90 });
  await page.keyboard.press('r');
  await expect.poll(() => state('res')).toMatchObject({ pn: '', rot: 0 });
  // connector: the name stays CN1, the connector turns
  await insert('conn_fpc');
  const c0 = await state('conn');
  await page.keyboard.press('r');
  await expect.poll(() => state('conn')).toMatchObject({ pn: c0.pn, conn: 90 });
  // LCD module: its notice says 「按 R 旋轉」
  await insert('blk_lcd');
  const l0 = await state('lcd');
  await page.keyboard.press('r');
  await expect.poll(async () => (await state('lcd')).lcd).not.toBe(l0.lcd);
  expect((await state('lcd')).name).toBe(l0.name);
  // once the name is typed, r is a letter again
  await insert('cap');
  await page.keyboard.type('Cr');
  await page.keyboard.press('Enter');
  await settle(page);
  expect(await state('cap')).toMatchObject({ pn: 'Cr', rot: 0 });
  expect(errors).toEqual([]);
});
