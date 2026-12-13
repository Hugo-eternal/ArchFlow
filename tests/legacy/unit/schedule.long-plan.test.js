// module: designs:schedule — SQ15: a long plan exported at a fine Gantt scale was tens of thousands of pixels wide
// (10 years at 週: 33,296 px, and PNG failed with 「圖片太大」); the picture now takes the next coarser scale until it is
// at most 30000 px wide and says so in its subtitle. Moving dates in the Gantt chart and editing key dates stay in the
// range the date fields take (SD10), instead of reaching 2048 or 2099.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('SQ15 long plans and far dates', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('schedule'); });
  afterAll(async () => { await app?.close(); });

  it('a 10-year task: the Gantt picture uses a coarser scale and says so', async () => {
    const r = await app.eval(async () => {
      const y = new Date().getFullYear(), n = model.nodes.at(-1);
      Object.assign(n, { timeType: 'range', startDate: y + '-01-05', endDate: (y + 9) + '-12-20' }); render(); commit();
      window.afScheduleView('gantt'); await new Promise(r => setTimeout(r, 200));
      window.afGanttSettings({ zoom: 'week' });
      const { width, source } = window.afGanttSvg();
      return { width, sub: new DOMParser().parseFromString(source, 'image/svg+xml').querySelectorAll('text')[1].textContent };
    });
    expect(r.width).toBeLessThanOrEqual(30000 + 300);
    expect(r.sub).toMatch(/圖太寬，改用「(月|季)」刻度$/);
  });

  it('moving a task or a key date past the range is refused', async () => {
    const r = await app.eval(() => {
      const n = model.nodes[1], before = n.startDate;
      const moved = window.afGanttEdit.shift(n.id, 8000);
      const id = window.afKeyDates.add({ title: 'G', date: new Date().getFullYear() + '-06-01' });
      const ok = window.afKeyDates.update(id, { date: '2099-01-01' });
      return { moved, same: n.startDate === before, ok, kd: model.keyDates.find(k => k.id === id).date.slice(0, 4), notice: document.getElementById('notice').textContent };
    });
    expect(r.moved).toBe(false);
    expect(r.same).toBe(true);
    expect(r.ok).toBe(false);
    expect(r.kd).toBe(String(new Date().getFullYear()));
    expect(r.notice).toMatch(/^日期需在 \d{4}\/01\/01–\d{4}\/12\/31 之間。$/);
  });
});
