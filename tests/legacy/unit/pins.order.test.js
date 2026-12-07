// module: designs:function — v2-fix FB5 (pin order): a pin trades places with its neighbours on the same side,
// by Alt+↑/↓ (focus in its panel row, or the pin selected on the canvas) or by dragging its panel row. The side's
// slots stay where they were; locked pins and locked blocks keep their order; one undo step.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('pin order (FB5)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); });
  afterAll(async () => { await app?.close(); });

  const setup = async grid => { await app.createProject('function', { examples: false }); return app.eval(async grid => {
    const wait = ms => new Promise(res => setTimeout(res, ms)), id = 'blk' + (grid ? 'g' : 'n');
    model.afGrid = { ...(model.afGrid || {}), enabled: grid };
    model.nodes.push({ id, x: 60, y: grid ? 60 : 420, w: 180, h: 200, title: '', partNumber: 'MCU', ref: '', text: '', color: '#355c82', ports: ['A', 'B', 'C', 'D'].map((x, i) => makePin(x, 'l', (i + 1) / 5, 'in')).concat([makePin('Z', 'r', .5, 'out')]), showMetrics: {} });
    render(); commit(); select({ type: 'node', id }); inspector(); await wait(100);
    return id;
  }, grid); };
  const order = id => app.eval(id => window.afPinOrder.order(id, 'l').map(pid => model.nodes.find(n => n.id === id).ports.find(p => p.id === pid).name), id);
  const slots = id => app.eval(id => { const n = model.nodes.find(n => n.id === id); return n.ports.filter(p => p.side === 'l').map(p => [p.t, p.afGridOffset ?? null]).sort((a, b) => a[0] - b[0]); }, id);

  for (const grid of [true, false]) {
    it(`Alt+↑↓ in the panel row moves the pin; slots unchanged; one undo step (grid ${grid ? 'on' : 'off'})`, async () => {
      const id = await setup(grid), s0 = await slots(id), steps = await app.eval(() => past.length);
      await app.page.locator('#inspector .af15-port').filter({ has: app.page.locator('input[value="B"]') }).locator('.af15-port-name').focus();
      await app.page.keyboard.press('Alt+ArrowDown'); await app.page.waitForTimeout(100);
      expect(await order(id)).toEqual(['A', 'C', 'B', 'D']);
      expect(await app.eval(() => document.activeElement?.value)).toBe('B'); // focus follows the pin into the rebuilt panel
      await app.page.keyboard.press('Alt+ArrowDown'); await app.page.waitForTimeout(100);
      expect(await order(id)).toEqual(['A', 'C', 'D', 'B']);
      await app.page.keyboard.press('Alt+ArrowDown'); await app.page.waitForTimeout(100); // already last: nothing
      expect(await app.eval(() => past.length)).toBe(steps + 2);
      expect(await slots(id)).toEqual(s0);
      expect(await app.eval(() => document.getElementById('notice').textContent)).toMatch(/B 移到左邊第 4 個/);
      await app.eval(() => undo());
      expect(await order(id)).toEqual(['A', 'C', 'B', 'D']);
      expect(app.errors).toEqual([]);
    });
  }

  it('the pin selected on the canvas moves with Alt+↑; locked pins and locked blocks keep the order', async () => {
    const id = await setup(true);
    await app.eval(id => { const n = model.nodes.find(n => n.id === id); selection = { type: 'node', id, port: n.ports[2].id }; inspector(); document.activeElement?.blur?.(); }, id);
    await app.page.keyboard.press('Alt+ArrowUp'); await app.page.waitForTimeout(100);
    expect(await order(id)).toEqual(['A', 'C', 'B', 'D']);
    // B is locked: C cannot pass it
    await app.eval(id => { model.nodes.find(n => n.id === id).ports[1].afLocked = true; }, id);
    const by = (k, step) => app.eval(([id, k, step]) => window.afPinOrder.by(id, model.nodes.find(n => n.id === id).ports[k].id, step), [id, k, step]);
    expect(await by(2, 1)).toBe(false);
    expect(await order(id)).toEqual(['A', 'C', 'B', 'D']);
    expect(await app.eval(() => document.getElementById('notice').textContent)).toMatch(/鎖定的接腳/);
    expect(await by(0, 1)).toBe(true); // A and C trade places: B is not in between
    expect(await order(id)).toEqual(['C', 'A', 'B', 'D']);
    await app.eval(id => { const n = model.nodes.find(n => n.id === id); n.ports[1].afLocked = false; n.afLocked = true; }, id);
    expect(await by(0, 1)).toBe(false);
    expect(await app.eval(() => document.getElementById('notice').textContent)).toMatch(/方塊已鎖定/);
    await app.eval(id => { delete model.nodes.find(n => n.id === id).afLocked; }, id);
    expect(app.errors).toEqual([]);
  });

  it('dragging a row reorders; a click on the IN/OUT tag still toggles; the drag does not', async () => {
    const id = await setup(false), steps = await app.eval(() => past.length);
    const row = name => app.page.locator('#inspector .af15-port').filter({ has: app.page.locator(`input[value="${name}"]`) });
    const a = await row('A').boundingBox(), c = await row('C').boundingBox();
    await app.page.mouse.move(a.x + 3, a.y + 8); await app.page.mouse.down();
    await app.page.mouse.move(a.x + 3, c.y + c.height - 4, { steps: 8 }); await app.page.mouse.up();
    expect(await order(id)).toEqual(['B', 'C', 'A', 'D']);
    expect(await app.eval(() => past.length)).toBe(steps + 1);
    // drag started on the tag: reorder only, no direction change
    const d = await row('D').boundingBox(), tag = await row('D').locator('.af15-tag').boundingBox();
    const b = await row('B').boundingBox();
    await app.page.mouse.move(tag.x + 10, tag.y + 8); await app.page.mouse.down();
    await app.page.mouse.move(tag.x + 10, b.y + 4, { steps: 8 }); await app.page.mouse.up();
    const r = await app.eval(id => { const n = model.nodes.find(n => n.id === id); return n.ports.find(p => p.name === 'D').type; }, id);
    expect(await order(id)).toEqual(['D', 'B', 'C', 'A']);
    expect(r).toBe('in');
    await row('D').locator('.af15-tag').click();
    expect(await app.eval(id => model.nodes.find(n => n.id === id).ports.find(p => p.name === 'D').type, id)).toBe('out');
    expect(d).toBeTruthy();
    expect(app.errors).toEqual([]);
  });
});
