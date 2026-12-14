// module: designs:schedule — SQ30: dragging a bar near the right edge of the Gantt chart put the date tip outside the
// visible part, and scrolled to the right the month at the left edge lost the start of its label (「年 10 月」). The tip
// now turns to the left of the pointer near the edge, and the month label stays at the left edge until the next one.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('SQ30 Gantt edges', () => {
  let app;
  beforeAll(async () => {
    app = await openApp(); await app.createProject('schedule');
    await app.eval(async () => { window.afScheduleView('gantt'); await new Promise(r => setTimeout(r, 200)); window.afGanttSettings({ zoom: 'day' }); await new Promise(r => setTimeout(r, 200)); });
  });
  afterAll(async () => { await app?.close(); });

  it('the month the left edge is in keeps its label in view', async () => {
    const r = await app.eval(async () => {
      const box = document.querySelector('#view > .v2f-gantt');
      box.scrollLeft = box.scrollWidth; await new Promise(r => setTimeout(r, 100));
      const L = box.scrollLeft, ts = [...box.querySelectorAll('.v2f-gt-head svg text[y="15"]')].map(t => ({ x: +t.getAttribute('x'), w: t.getComputedTextLength() }));
      return { L, inView: ts.filter(t => t.x >= L && t.x < L + 60).length, cut: ts.filter(t => t.x < L && t.x + t.w > L).length };
    });
    expect(r.L).toBeGreaterThan(100);
    expect(r.inView).toBeGreaterThanOrEqual(1);
    expect(r.cut).toBe(0);
  });

  it('the drag tip stays inside the chart near its right edge', async () => {
    const g = await app.eval(() => {
      const box = document.querySelector('#view > .v2f-gantt'); box.scrollLeft = 0;
      const bar = [...box.querySelectorAll('.v2f-gt-body .v2f-gt-task rect')].find(b => b.getBoundingClientRect().width > 20), r = bar.getBoundingClientRect(), b = box.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, right: b.left + box.clientWidth };
    });
    await app.page.mouse.move(g.x, g.y); await app.page.mouse.down();
    await app.page.mouse.move(g.right - 6, g.y, { steps: 6 });
    const tip = await app.eval(() => { const t = document.querySelector('.v2f-gt-tip'), box = document.querySelector('#view > .v2f-gantt'); const r = t?.getBoundingClientRect(), b = box.getBoundingClientRect(); return t && { right: r.right, left: r.left, boxRight: b.left + box.clientWidth, boxLeft: b.left }; });
    await app.page.keyboard.press('Escape'); await app.page.mouse.up();
    expect(tip).not.toBeNull();
    expect(tip.right).toBeLessThanOrEqual(tip.boxRight);
    expect(tip.left).toBeGreaterThanOrEqual(tip.boxLeft);
  });
});
