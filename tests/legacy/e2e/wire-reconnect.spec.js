// module: designs:function — v2-fix AR1 (architecture re-audit 2026-12-16): the selected wire's end handles were drawn
// under the pins (and invisible), so dragging one started a new wire from the pin instead of moving that end.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject, settle } from './helpers.js';

test('AR1: dragging an end handle of the selected wire moves that end (no new wire, one undo step)', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { start: '空白設計' });
  const f = engine(page);
  await f.evaluate(() => localStorage.setItem('archflow-v2-tips-seen', '1'));
  // three blocks in a column; a wire OUT(1) → IN(2)
  const ids = await f.evaluate(() => {
    const out = [];
    for (let i = 0; i < 3; i++) { document.getElementById('add').click(); out.push(model.nodes.at(-1).id); }
    const [a, b, c] = out.map(id => model.nodes.find(n => n.id === id));
    a.x = 100; a.y = 100; b.x = 600; b.y = 100; c.x = 600; c.y = 400;
    const pin = (n, name) => n.ports.find(p => p.name === name).id;
    model.edges.push({ id: 'w1', a: { node: a.id, port: pin(a, 'OUT') }, b: { node: b.id, port: pin(b, 'IN') }, name: '', kind: 'signal', arrow: false, manual: null, color: null, voltage: '', current: '' });
    render(); commit(); select({ type: 'edge', id: 'w1' });
    return { a: a.id, b: b.id, c: c.id, cIn: pin(c, 'IN') };
  });
  await settle(page);
  const fe = await page.locator('#app').boundingBox();
  const scr = (r) => f.evaluate((r) => { const p = anchor(r), v = document.getElementById('view').getBoundingClientRect(); return { x: v.left + camera.x + p.x * camera.z, y: v.top + camera.y + p.y * camera.z }; }, r);
  const from = await scr(await f.evaluate(() => model.edges.find(e => e.id === 'w1').b));
  const to = await scr({ node: ids.c, port: ids.cIn });
  // the handle is visible and is what the press reaches
  expect(await f.evaluate(() => getComputedStyle(document.querySelector('#edges .endpoint')).opacity)).toBe('1');
  const steps = await f.evaluate(() => past.length);
  await page.mouse.move(fe.x + from.x, fe.y + from.y);
  await page.mouse.down();
  await page.mouse.move(fe.x + to.x, fe.y + to.y, { steps: 8 });
  await page.mouse.up();
  await settle(page);
  const after = await f.evaluate(() => ({ n: model.edges.length, b: model.edges.find(e => e.id === 'w1').b, steps: past.length }));
  expect(after.n).toBe(1);
  expect(after.b).toEqual({ node: ids.c, port: ids.cIn });
  expect(after.steps).toBe(steps + 1);
  await f.evaluate(() => undo());
  await settle(page);
  expect(await f.evaluate(() => model.edges.find(e => e.id === 'w1').b.node)).toBe(ids.b);
  // without a selected wire, pressing a pin still draws a new wire from it
  await f.evaluate(() => select(null));
  await settle(page);
  const pinB = await scr(await f.evaluate((b) => { const n = model.nodes.find(x => x.id === b); return { node: b, port: n.ports.find(p => p.name === 'OUT').id }; }, ids.b));
  await page.mouse.move(fe.x + pinB.x, fe.y + pinB.y);
  await page.mouse.down();
  await page.mouse.move(fe.x + to.x, fe.y + to.y, { steps: 8 });
  await page.mouse.up();
  await settle(page);
  expect(await f.evaluate(() => model.edges.length)).toBe(2);
  expect(errors).toEqual([]);
});

test('AR1: an end moved onto pins another wire already joins is refused', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { start: '空白設計' });
  const f = engine(page);
  const r = await f.evaluate(() => {
    const out = [];
    for (let i = 0; i < 3; i++) { document.getElementById('add').click(); out.push(model.nodes.at(-1)); }
    const [a, b, c] = out; a.x = 100; a.y = 100; b.x = 600; b.y = 100; c.x = 600; c.y = 400;
    const pin = (n, name) => n.ports.find(p => p.name === name).id;
    const w = (id, x, y) => ({ id, a: { node: x.id, port: pin(x, 'OUT') }, b: { node: y.id, port: pin(y, 'IN') }, name: '', kind: 'signal', arrow: false, manual: null, color: null, voltage: '', current: '' });
    model.edges.push(w('w1', a, b), w('w2', a, c)); render(); commit();
    return { c: c.id, cIn: pin(c, 'IN') };
  });
  await settle(page);
  await f.evaluate(() => select({ type: 'edge', id: 'w1' }));
  await settle(page);
  const fe = await page.locator('#app').boundingBox();
  const scr = (ref) => f.evaluate((ref) => { const p = anchor(ref), v = document.getElementById('view').getBoundingClientRect(); return { x: v.left + camera.x + p.x * camera.z, y: v.top + camera.y + p.y * camera.z }; }, ref);
  const from = await scr(await f.evaluate(() => model.edges.find(e => e.id === 'w1').b)), to = await scr({ node: r.c, port: r.cIn });
  await page.mouse.move(fe.x + from.x, fe.y + from.y);
  await page.mouse.down();
  await page.mouse.move(fe.x + to.x, fe.y + to.y, { steps: 8 });
  await page.mouse.up();
  await settle(page);
  expect(await f.evaluate(() => model.edges.find(e => e.id === 'w1').b.node)).not.toBe(r.c);
  await expect.poll(() => f.evaluate(() => document.body.innerText.includes('這兩個接腳已經有線相連，沒有改接'))).toBe(true);
  expect(errors).toEqual([]);
});
