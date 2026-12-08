// UX4 (critique 2026-12-08 A1): a blank architecture design gave no clue how to draw a wire. Pins get a ring on
// hover / selection, their tooltip says how to connect, and a hint shows until the first wire is drawn.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject, centre } from './helpers.js';

test('connect hint: shown with two unconnected blocks, gone for good after the first wire', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { name: 'E2E 提示' });
  const hint = app.locator('#v2fWireHint');
  const add = app.getByRole('button', { name: /新增方塊/ }).first();
  await add.click();
  await expect(hint).toBeHidden();                                        // one block: nothing to connect yet
  await add.click();
  await expect(hint).toBeVisible();
  await expect(hint).toContainText('拖曳到另一個方塊的接點');
  const nodes = await engine(page).evaluate(() => model.nodes.map(n => ({ id: n.id, ports: n.ports.map(p => ({ id: p.id, side: p.side })) })));
  const out = nodes[0].ports.find(p => p.side === 'r'), inp = nodes[1].ports.find(p => p.side === 'l');
  await expect(app.locator(`[data-port="${out.id}"]`)).toHaveAttribute('title', 'OUT · 拖曳到另一個接點即可連線；Alt + 拖曳移動');
  // the pins of the hovered block get a ring; at rest they have none
  // (the first block is not selected; the second, just added, is)
  const ring = id => engine(page).evaluate(id => getComputedStyle(document.querySelector(`[data-port="${id}"]`)).boxShadow, id);
  expect(await ring(out.id)).toBe('none');
  expect(await ring(inp.id)).not.toBe('none');
  const a = await centre(page, `[data-port="${out.id}"]`), b = await centre(page, `[data-port="${inp.id}"]`);
  await page.mouse.move(a.x - 40, a.y);                                   // over the first block
  await expect.poll(() => ring(out.id)).not.toBe('none');
  // draw the wire: the hint goes and stays gone
  await page.mouse.move(a.x, a.y); await page.mouse.down();
  await page.mouse.move((a.x + b.x) / 2, a.y + 30, { steps: 8 }); await page.mouse.move(b.x, b.y, { steps: 8 }); await page.mouse.up();
  await expect.poll(() => engine(page).evaluate(() => model.edges.length)).toBe(1);
  await expect(hint).toBeHidden();
  await app.getByRole('button', { name: '復原' }).click();               // no wire again, but the user knows how
  await expect.poll(() => engine(page).evaluate(() => model.edges.length)).toBe(0);
  await page.waitForTimeout(300);
  await expect(hint).toBeHidden();
  expect(errors).toEqual([]);
});

test('connect hint: ✕ closes it; a template (with wires) never shows it', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { start: '範本' });
  await expect(app.locator('#v2fWireHint')).toHaveCount(0);
  await app.getByRole('button', { name: '新建', exact: true }).click();
  await app.getByRole('radio', { name: '空白設計' }).click();
  await app.getByRole('button', { name: '建立專案' }).click();
  await app.getByRole('dialog', { name: '目前的專案還開著' }).locator('[data-act="add"]').click();
  const add = app.getByRole('button', { name: /新增方塊/ }).first();
  await add.click(); await add.click();
  const hint = app.locator('#v2fWireHint');
  await expect(hint).toBeVisible();
  await hint.getByRole('button', { name: '關閉提示' }).click();
  await expect(hint).toBeHidden();
  expect(errors).toEqual([]);
});
