// module: designs:function — AQ8: with a block selected, an arrow key pressed in an open menu (小工具, the design
// switcher) moved the block one cell and added an undo step, and the menu's focus did not move: 61-multi-move.js
// listens in the capture phase and only skipped text fields. Keys in a menu, list, tab row, radio group or dialog now
// belong to that widget (00-core widgetKeys); with the menu closed the arrow keys still move the block.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('AQ8 arrow keys in menus', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('function'); });
  afterAll(async () => { await app?.close(); });

  const select = () => app.eval(() => { const n = model.nodes.find(x => !x.afSym); window.select({ type: 'node', id: n.id }); return { id: n.id, x: n.x, y: n.y, steps: past.length }; });
  const state = b => app.eval(b => { const n = model.nodes.find(x => x.id === b.id); return { moved: n.x !== b.x || n.y !== b.y, steps: past.length - b.steps, focus: (document.activeElement?.textContent || '').trim().slice(0, 20) }; }, b);

  it('ArrowDown in the tools menu moves the menu focus, not the selected block', async () => {
    const b = await select();
    const opened = await app.eval(() => { const btn = [...document.querySelectorAll('button[aria-haspopup]')].find(x => /小工具|Tools/.test(x.textContent + (x.getAttribute('aria-label') || ''))); btn.click(); return !!btn; });
    expect(opened).toBe(true);
    await app.page.waitForTimeout(150);
    if (!(await app.eval(() => !!document.querySelector('[role=menu]')?.contains(document.activeElement)))) await app.eval(() => document.querySelector('[role=menu] [role=menuitem]')?.focus());
    const f0 = await app.eval(() => (document.activeElement?.textContent || '').trim().slice(0, 20));
    await app.page.keyboard.press('ArrowDown'); await app.page.waitForTimeout(100);
    const r = await state(b);
    expect(r.moved).toBe(false);
    expect(r.steps).toBe(0);
    expect(r.focus).not.toBe(f0);
    await app.page.keyboard.press('Escape'); await app.page.waitForTimeout(100);
  });

  it('with the menu closed, ArrowDown still moves the selected block (one undo step)', async () => {
    await app.eval(() => document.activeElement?.blur());
    const b = await select();
    await app.page.keyboard.press('ArrowDown'); await app.page.waitForTimeout(100);
    const r = await state(b);
    expect(r.moved).toBe(true);
    expect(r.steps).toBe(1);
  });
});
