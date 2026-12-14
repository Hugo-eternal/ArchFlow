// module: designs:schedule — SQ12: a task picked with the mouse leaves the focus on the page; ← → then ran the block
// nudge (61), which did not move the card but added an invisible undo step, marked the project unsaved and announced
// 「已移動到 X 355，Y 35」. The arrow keys now go to the card's own nudge (the one its tooltip promises: the card moves a
// pixel, Shift ten), one undo step per press; a multiple selection is not moved.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('SQ12 arrow keys on a schedule task picked with the mouse', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('schedule'); });
  afterAll(async () => { await app?.close(); });
  const snap = id => app.eval(id => { const n = model.nodes.find(x => x.id === id); return { dx: n.cardDx || 0, past: past.length, x: Math.round(document.getElementById(id).getBoundingClientRect().x) }; }, id);

  it('one press moves the card one pixel, one undo step', async () => {
    const id = await app.eval(() => model.nodes[1].id);
    const box = await app.page.locator('#' + id).boundingBox();
    await app.page.mouse.click(box.x + box.width / 2, box.y + 20);
    expect(await app.eval(() => document.activeElement === document.body || !document.activeElement?.closest('#inspector'))).toBe(true);
    const a = await snap(id);
    await app.page.keyboard.press('ArrowRight');
    const b = await snap(id);
    expect(b.dx - a.dx).toBe(1);
    expect(b.past - a.past).toBe(1);
    expect(b.x).not.toBe(a.x);
  });

  it('two tasks selected: nothing moves and no undo step', async () => {
    const ids = await app.eval(() => [model.nodes[0].id, model.nodes[2].id]);
    await app.eval(ids => { document.activeElement?.blur(); window.afMulti.set(ids); }, ids);
    const past = await app.eval(() => past.length);
    await app.page.keyboard.press('Shift+ArrowDown');
    expect(await app.eval(() => past.length)).toBe(past);
  });
});
