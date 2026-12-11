// module: designs:function — v2-fix FB4 (user report 2026-12-05): double-clicking a pin name or a wire renamed
// nothing and dropped a new text box on the canvas (pin names take no pointer events; the first click re-renders the
// wire). Now both rename in place, and F2 / Enter rename what is selected (block name, pin, wire). Double-clicking
// the empty canvas still adds a text box.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

async function open(page) {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { start: '範本' });
  const f = engine(page);
  await f.evaluate(() => localStorage.setItem('archflow-v2-tips-seen', '1'));
  const tip = app.getByRole('button', { name: '知道了' });
  // The card can close by itself once tips-seen is set, between the check and the click.
  if (await tip.isVisible().catch(() => false)) await tip.click({ timeout: 2000 }).catch(() => {});
  const fr = await page.locator('#app').boundingBox();
  return { app, errors, f, fr };
}
const texts = f => f.evaluate(() => (model.texts || []).length);
const overlay = app => app.locator('input.af16-wire-edit');

// a visible pin name, and the middle of the longest wire segment that is not over a block (client coordinates)
const targets = f => f.evaluate(() => {
  const pn = [...document.querySelectorAll('#view .block .port .pinname')].find(t => t.getClientRects().length && t.textContent.trim());
  const b = pn.getBoundingClientRect(), port = pn.closest('.port');
  const m = document.getElementById('edges').getScreenCTM(), tp = p => ({ x: m.a * p.x + m.c * p.y + m.e, y: m.b * p.x + m.d * p.y + m.f });
  let wire = null, best = 0;
  for (const e of model.edges) { const ps = routes.get(e.id)?.ps || []; for (let k = 1; k < ps.length; k++) {
    const a = tp(ps[k - 1]), c = tp(ps[k]), l = Math.hypot(c.x - a.x, c.y - a.y), mid = { x: (a.x + c.x) / 2, y: (a.y + c.y) / 2 };
    if (l > best && !document.elementFromPoint(mid.x, mid.y)?.closest('.block') && !document.elementFromPoint(mid.x, mid.y)?.closest('.netlabel')) { best = l; wire = { id: e.id, ...mid }; } } }
  return { pin: { x: b.left + b.width / 2, y: b.top + b.height / 2, node: port.closest('.block').id, id: port.dataset.port, name: pn.textContent.trim() }, wire };
});

test('double-click a pin name renames the pin in place; no text box is added', async ({ page }) => {
  const { app, errors, f, fr } = await open(page);
  const { pin } = await targets(f), before = await texts(f);
  await page.mouse.dblclick(fr.x + pin.x, fr.y + pin.y);
  await expect(overlay(app)).toBeVisible();
  await expect(overlay(app)).toHaveValue(pin.name);
  await expect(overlay(app)).toBeFocused();
  await page.keyboard.type('VOUT_MAIN');
  await page.keyboard.press('Enter');
  await expect(overlay(app)).toHaveCount(0);
  expect(await f.evaluate(({ node, id }) => model.nodes.find(n => n.id === node).ports.find(p => p.id === id).name, pin)).toBe('VOUT_MAIN');
  expect(await texts(f)).toBe(before);
  // undo brings the old name back (one commit)
  await page.keyboard.press('Control+z');
  await expect.poll(() => f.evaluate(({ node, id }) => model.nodes.find(n => n.id === node).ports.find(p => p.id === id).name, pin)).toBe(pin.name);
  expect(errors).toEqual([]);
});

test('double-click a wire renames it in place; Esc cancels; empty canvas still adds a text box', async ({ page }) => {
  const { app, errors, f, fr } = await open(page);
  const { wire } = await targets(f), before = await texts(f);
  expect(wire).not.toBeNull();
  await page.mouse.dblclick(fr.x + wire.x, fr.y + wire.y);
  await expect(overlay(app)).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(overlay(app)).toHaveCount(0);
  const old = await f.evaluate(id => model.edges.find(e => e.id === id).name || '', wire.id);
  expect(await texts(f)).toBe(before);
  await page.mouse.dblclick(fr.x + wire.x, fr.y + wire.y);
  await expect(overlay(app)).toBeFocused();
  await page.keyboard.press('Control+a');
  await page.keyboard.type('MIPI_DSI');
  await page.keyboard.press('Enter');
  await expect.poll(() => f.evaluate(id => model.edges.find(e => e.id === id).name, wire.id)).toBe('MIPI_DSI');
  expect(old).not.toBe('MIPI_DSI');
  expect(await texts(f)).toBe(before);
  // the empty canvas: a text box as before
  const empty = await f.evaluate(() => { const v = document.getElementById('view').getBoundingClientRect();
    for (let y = v.top + 40; y < v.bottom - 40; y += 20) for (let x = v.left + 40; x < v.right - 40; x += 20) { const h = document.elementFromPoint(x, y); if (h?.id === 'view') return { x, y }; } return null; });
  await page.mouse.dblclick(fr.x + empty.x, fr.y + empty.y);
  await expect.poll(() => texts(f)).toBe(before + 1);
  expect(errors).toEqual([]);
});

test('F2 / Enter rename the selected block, pin and wire; not while focus is in the side list', async ({ page }) => {
  const { app, errors, f } = await open(page);
  const { pin, wire } = await targets(f);
  // block: F2 edits its name in place
  await f.evaluate(id => { document.activeElement?.blur?.(); select({ type: 'node', id }); }, pin.node);
  await page.keyboard.press('F2');
  await expect.poll(() => f.evaluate(() => !!document.querySelector('.block .af16-editing'))).toBe(true);
  await page.keyboard.type('SOC_A');
  await page.keyboard.press('Enter');
  await expect.poll(() => f.evaluate(id => model.nodes.find(n => n.id === id).partNumber, pin.node)).toBe('SOC_A');
  // pin selected: Enter renames the pin
  await f.evaluate(({ node, id }) => { document.activeElement?.blur?.(); select({ type: 'node', id: node, port: id }); }, pin);
  await page.keyboard.press('Enter');
  await expect(overlay(app)).toHaveValue(pin.name);
  await page.keyboard.type('P1');
  await page.keyboard.press('Enter');
  await expect.poll(() => f.evaluate(({ node, id }) => model.nodes.find(n => n.id === node).ports.find(p => p.id === id).name, pin)).toBe('P1');
  // wire selected: F2 renames the wire
  await f.evaluate(id => { document.activeElement?.blur?.(); select({ type: 'edge', id }); }, wire.id);
  await page.keyboard.press('F2');
  await expect(overlay(app)).toBeFocused();
  await page.keyboard.press('Control+a');
  await page.keyboard.type('BUS1');
  await page.keyboard.press('Enter');
  await expect(overlay(app)).toHaveCount(0);
  await expect.poll(() => f.evaluate(id => model.edges.find(e => e.id === id).name, wire.id)).toBe('BUS1');
  // focus in the side list: Enter belongs to the list, nothing is renamed
  const item = app.locator('.navitem').first();
  await item.focus();
  await page.keyboard.press('F2');
  await expect(overlay(app)).toHaveCount(0);
  expect(await f.evaluate(() => !!document.querySelector('.af16-editing'))).toBe(false);
  expect(errors).toEqual([]);
});
