// UX15 (critique 2026-12-08 A3): new blocks used to go to the free slot nearest the view centre, so 方塊 2 often sat
// above 方塊 1, against the pins (inputs left, outputs right). Now a new block goes to the right of the selected block
// (or the one 新增方塊 added last, while it is on screen) with the tops aligned, then down that column.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

test('new block: to the right of the last one, pin rows aligned; with block 1 selected, below in the next column', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { name: 'E2E 方塊位置' });
  const add = app.getByRole('button', { name: /新增方塊/ }).first();
  for (let k = 0; k < 3; k++) await add.click();
  const boxes = () => engine(page).evaluate(() => model.nodes.map(n => ({ id: n.id, x: n.x, y: n.y, w: size(n).w, h: size(n).h })));
  let b = await boxes();
  expect(b).toHaveLength(3);
  for (const k of [1, 2]) {
    expect(b[k].y).toBe(b[k - 1].y);                                    // same row, tops aligned
    expect(b[k].x).toBeGreaterThanOrEqual(b[k - 1].x + b[k - 1].w + 40);  // to the right, with room for a wire
  }
  // select block 1: the slot to its right is taken by block 2, so the new one goes below it (a branch from block 1)
  await engine(page).evaluate(() => { camera.x = 40 - model.nodes[0].x * camera.z; render(); });   // the view followed block 3
  await app.locator(`#world .block[id="${b[0].id}"]`).click({ position: { x: 30, y: 12 } });
  await expect.poll(() => engine(page).evaluate(() => selection?.id)).toBe(b[0].id);
  await add.click();
  b = await boxes();
  expect(b).toHaveLength(4);
  expect(b[3].x).toBe(b[1].x);
  expect(b[3].y).toBeGreaterThanOrEqual(b[1].y + b[1].h + 20);
  const overlap = (p, q) => !(p.x + p.w <= q.x || q.x + q.w <= p.x || p.y + p.h <= q.y || q.y + q.h <= p.y);
  expect(b.some((p, i) => b.some((q, j) => i < j && overlap(p, q)))).toBe(false);
  expect(errors).toEqual([]);
});
