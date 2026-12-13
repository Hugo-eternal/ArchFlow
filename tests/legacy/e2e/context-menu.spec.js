// module: shell — v2-fix S3: the right-click menu offers cut, copy and paste (block, text box, empty
// canvas, several selected blocks), in the shell's own style and reachable with the arrow keys.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject, settle } from './helpers.js';

test('context menu: cut, copy, paste for blocks, text, canvas and a multi-selection', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { start: '範本' });
  const f = engine(page);
  await f.evaluate(() => { localStorage.setItem('archflow-v2-tips-seen', '1'); document.querySelector('.af2-tips button[aria-label]')?.click(); });
  const menu = app.locator('[role=menu].af2-ctx');
  const items = () => menu.locator('[role=menuitem]:visible').allTextContents();
  const st = () => f.evaluate(() => ({ sel: selection?.type || null, multi: window.afMulti.size(), nodes: model.nodes.length, texts: model.texts.length }));
  const ids = await f.evaluate(() => model.nodes.map(n => n.id));

  // block: cut and copy (no paste yet); copy keeps the block selected
  await app.locator('#' + ids[0] + ' .head').click({ button: 'right' });
  await expect(menu).toBeVisible();
  expect(await items()).toEqual(expect.arrayContaining(['剪下Ctrl+X', '複製Ctrl+C']));
  expect((await items()).some(t => t.startsWith('貼上'))).toBe(false);
  await menu.getByRole('menuitem', { name: /^複製/ }).click();
  await expect(menu).toBeHidden();
  await expect.poll(st).toMatchObject({ sel: 'node', multi: 0 });

  // empty canvas: paste
  const v = await f.evaluate(() => { const r = document.getElementById('view').getBoundingClientRect(); return { x: r.left + 80, y: r.bottom - 80 }; });
  await app.locator('#view').click({ button: 'right', position: { x: 80, y: v.y - (await f.evaluate(() => document.getElementById('view').getBoundingClientRect().top)) } });
  await expect(menu).toBeVisible();
  const n0 = (await st()).nodes;
  await menu.getByRole('menuitem', { name: /^貼上/ }).click();
  await expect.poll(st).toMatchObject({ nodes: n0 + 1, sel: 'node' });

  // keyboard: the arrows reach the added items, Enter runs them. The paste above moved the view to the new block; bring
  // the first block back and let the view settle, or the right-click can land on the canvas next to it
  await f.evaluate(() => fit());
  const at = () => f.evaluate(id => { const r = document.querySelector('#' + id + ' .head').getBoundingClientRect(); return Math.round(r.left) + ',' + Math.round(r.top); }, ids[0]);
  await expect.poll(async () => { const a = await at(); await page.waitForTimeout(50); return a === await at(); }).toBe(true);
  await app.locator('#' + ids[0] + ' .head').click({ button: 'right' });
  await expect(menu).toBeVisible();
  // the menu takes the focus on the next frame; keys pressed before that go to the canvas
  await expect.poll(() => f.evaluate(() => !!document.activeElement?.closest('[role=menu]'))).toBe(true);
  // 剪下 / 複製 are added to the shell's menu after it is drawn (33-context-menu): wait for them before the arrows
  await expect.poll(items).toEqual(expect.arrayContaining(['複製Ctrl+C']));
  const list = await items();
  for (let i = 0; i < list.length * 2; i++) { await page.keyboard.press('ArrowDown'); if (/^複製/.test(await f.evaluate(() => document.activeElement?.textContent || ''))) break; }
  expect(await f.evaluate(() => document.activeElement?.textContent)).toMatch(/^複製/);
  await page.keyboard.press('Enter');
  await expect(menu).toBeHidden();
  await expect.poll(() => f.evaluate(() => document.getElementById('notice').textContent)).toContain('已複製 1 個方塊');

  // text box: cut removes it
  await f.evaluate(() => fit()); // pasting moved the view to the new block
  const t0 = (await st()).texts, tid = await f.evaluate(() => model.texts[0].id);
  await app.locator(`.free-text[data-text-id="${tid}"]`).click({ button: 'right' });
  await menu.getByRole('menuitem', { name: /^剪下/ }).click();
  await expect.poll(st).toMatchObject({ texts: t0 - 1 });

  // multi-selection: the menu acts on all selected blocks; the shell's single delete is hidden
  await f.evaluate(ids => { window.afMulti.set([ids[0], ids[1]], { quiet: true }); fit(); }, ids);
  // as above: let the view settle, and wait for the items 33-context-menu adds after the shell draws the menu
  const at1 = () => f.evaluate(id => { const r = document.querySelector('#' + id + ' .head').getBoundingClientRect(); return Math.round(r.left) + ',' + Math.round(r.top); }, ids[1]);
  await expect.poll(async () => { const a = await at1(); await page.waitForTimeout(50); return a === await at1(); }).toBe(true);
  await app.locator('#' + ids[1] + ' .head').click({ button: 'right' });
  await expect(menu).toBeVisible();
  await expect.poll(items).toEqual(expect.arrayContaining(['剪下 2 個方塊Ctrl+X', '複製 2 個方塊Ctrl+C', '刪除 2 個方塊Del']));
  expect(await items()).not.toContain('刪除方塊Del');
  // AQ18 (user 2026-12-13: A): the shell's single-block items are hidden and the title counts the blocks
  expect((await items()).filter(t => /編輯名稱|新增.*接腳|依連線排列接腳/.test(t))).toEqual([]);
  await expect(menu).toHaveAttribute('aria-label', '2 個方塊');
  await expect(menu.locator(':scope > :first-child')).toHaveText('2 個方塊');
  await page.keyboard.press('Escape');
  await expect.poll(st).toMatchObject({ sel: null, multi: 2 });
  const n1 = (await st()).nodes;
  await app.locator('#' + ids[1] + ' .head').click({ button: 'right' });
  await menu.getByRole('menuitem', { name: '刪除 2 個方塊' }).click();
  await expect.poll(st).toMatchObject({ nodes: n1 - 2, multi: 0 });
  expect(errors).toEqual([]);
});

// AQ16: in a 768-high window a right-click on a block in the lower half put the menu's bottom at 843 (複製, 刪除 out of
// reach): the shell places the menu for its own items before the added ones make it taller.
test('AQ16: the context menu stays inside a 1366 × 768 window', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { start: '範本' });
  const f = engine(page);
  await f.evaluate(() => { localStorage.setItem('archflow-v2-tips-seen', '1'); document.querySelector('.af2-tips button[aria-label]')?.click(); });
  const id = await f.evaluate(() => {
    const v = document.getElementById('view').getBoundingClientRect(), n = model.nodes[0];
    n.x = Math.round((v.left + 200 - camera.x) / camera.z / 10) * 10; n.y = Math.round((v.bottom - 110 - camera.y) / camera.z / 10) * 10;
    render(); commit(); return n.id;
  });
  await settle(page);
  const menu = app.locator('[role=menu].af2-ctx');
  for (const many of [false, true]) {
    if (many) await f.evaluate(id => window.afMulti.set([id, model.nodes[1].id]), id);
    await app.locator('#' + id + ' .head').click({ button: 'right' });
    await expect(menu).toBeVisible();
    await expect.poll(() => f.evaluate(() => { const m = document.querySelector('[role=menu].af2-ctx'); return m.offsetTop + m.offsetHeight <= innerHeight && m.offsetTop >= 0; })).toBe(true);
    for (const name of many ? [/^複製 2 個方塊/, /^刪除 2 個方塊/] : [/^複製/, /^刪除/]) await expect(menu.getByRole('menuitem', { name })).toBeInViewport({ ratio: 1 });
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
  }
  expect(errors).toEqual([]);
});
