// AU4: the canvas can be used without a mouse: the contents list lists the wires, keeps the focus on the
// chosen item after the list is rebuilt, the arrow keys move a single selected block, Delete removes the
// selected wire, and a live region reads out the selection and moves.
import { test, expect } from '@playwright/test';
import { openIndex, createProject, engine } from './helpers.js';

test('AU4: select, move and delete from the keyboard', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { start: /入門方塊圖/ });
  const nav = app.locator('nav.navigator');
  const wires = nav.locator('#afWireNavList > button');
  await expect(nav.locator('#afWireNavSection')).toContainText('線路');
  await expect(wires).toHaveCount(3);
  await expect(wires.first()).toHaveAttribute('aria-label', /^線路 .+，.+ → .+/);

  // a block: focus its list item, Enter selects it; the focus stays on the item after the list is rebuilt
  const block = nav.locator('#nodeList > button').first();
  await block.focus();
  await page.keyboard.press('Enter');
  await expect(nav.locator('#nodeList > button').first()).toBeFocused();
  const live = app.locator('#afA11yLive');
  await expect(live).toHaveText(/^已選取方塊 /);
  const x0 = await engine(page).evaluate(() => model.nodes.find(n => n.id === selection.id).x);
  await page.keyboard.press('ArrowRight');
  const x1 = await engine(page).evaluate(() => model.nodes.find(n => n.id === selection.id).x);
  expect(x1).toBeGreaterThan(x0);
  await expect(live).toHaveText(/^已移動到 X /);
  await expect(nav.locator('#nodeList > button').first()).toBeFocused();

  // a wire: Tab into the wire list, Enter selects it, Delete removes it (one undo step)
  await wires.first().focus();
  await page.keyboard.press('Enter');
  await expect(live).toHaveText(/^已選取線路 /);
  const sel = await engine(page).evaluate(() => selection);
  expect(sel.type).toBe('edge');
  await expect(wires.first()).toBeFocused();
  await page.keyboard.press('Delete');
  await expect(wires).toHaveCount(2);
  expect(await engine(page).evaluate(id => model.edges.some(e => e.id === id), sel.id)).toBe(false);
  await page.keyboard.press('Control+z');
  await expect(wires).toHaveCount(3);
  expect(errors).toEqual([]);
});
