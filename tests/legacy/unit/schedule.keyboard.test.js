// module: designs:schedule — SQ21: keyboard use of the schedule. The timeline had two Tab stops per task and per link;
// tabbing scrolled #view itself (the zoom bar went off screen); the Gantt task rows could not be reached with Tab, and
// each redraw (Enter on a scale, ↑ ↓) dropped the focus on the page.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('SQ21 schedule keyboard', () => {
  let app, pg;
  beforeAll(async () => { app = await openApp(); await app.createProject('schedule'); pg = app.page; await pg.setViewportSize({ width: 1024, height: 700 }); });
  afterAll(async () => { await app?.close(); });

  it('timeline: one Tab stop per task and per link', async () => {
    const r = await app.eval(() => { render(); return { stops: document.querySelectorAll('#view [tabindex="0"]').length, tasks: model.nodes.length, links: model.edges.length }; });
    expect(r.stops).toBe(r.tasks + r.links);
  });

  it('timeline: focusing a card far to the side does not scroll #view; the camera brings it in', async () => {
    const r = await app.eval(async () => {
      const v = document.getElementById('view'), last = document.getElementById(model.nodes.at(-1).id);
      camera.x -= 3000; applyCamera();
      last.focus(); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const a = v.getBoundingClientRect(), b = last.getBoundingClientRect();
      return { scroll: v.scrollLeft + v.scrollTop, inside: b.left >= a.left && b.right <= a.right };
    });
    expect(r).toEqual({ scroll: 0, inside: true });
  });

  it('Gantt: the task rows are one Tab stop; Enter selects, ↓ moves on and keeps the focus', async () => {
    await app.eval(async () => { select(null); window.afScheduleView('gantt'); await new Promise(r => setTimeout(r, 200)); });
    const rows = pg.locator('#view > .v2f-gantt .v2f-gt-names .v2f-gt-task.row');
    expect(await rows.evaluateAll(rs => rs.map(r => r.tabIndex))).toEqual([0, -1, -1, -1, -1]);
    await rows.first().focus(); await pg.keyboard.press('Enter');
    const first = await app.eval(() => model.nodes[0].id);
    expect(await app.eval(() => selection?.id)).toBe(first);
    await pg.keyboard.press('ArrowDown');
    const second = await app.eval(() => model.nodes[1].id);
    expect(await app.eval(() => [selection?.id, document.activeElement?.dataset?.id])).toEqual([second, second]);
  });

  it('Gantt scale: one Tab stop, ← → change it and the focus stays on the scale', async () => {
    const z = pg.locator('#view > .v2f-gantt .v2f-gt-zoom [role=radio]');
    expect(await z.evaluateAll(bs => bs.map(b => b.tabIndex))).toEqual([-1, 0, -1, -1]);
    await z.nth(1).focus(); await pg.keyboard.press('ArrowRight');
    expect(await app.eval(() => [window.afGanttSettings().zoom, document.activeElement?.dataset?.zoom])).toEqual(['month', 'month']);
  });

  it('closing the category dialog after a change gives the focus back to the button that opened it', async () => {
    await app.eval(async () => { window.afKeyDates.add({ title: 'G', date: model.nodes[1].endDate }); select(null); window.afKeyDateEdit.select(null); await new Promise(r => setTimeout(r, 200)); });
    const opener = pg.locator('#inspector .v2f-kd-ov [data-act="cats"]').first();
    await opener.focus(); await pg.keyboard.press('Enter');
    await pg.keyboard.type('NewCat'); await pg.keyboard.press('Enter');
    await pg.keyboard.press('Escape');
    await expect.poll(() => app.eval(() => document.activeElement?.dataset?.act)).toBe('cats');
  });
});
