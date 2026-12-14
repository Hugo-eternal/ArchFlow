// module: designs:schedule — SQ28: with a key date selected the panel header still said 「未選取」 and offered the
// 屬性｜外觀 tabs. The header now names the key date, the tabs are hidden, and selecting a task or nothing gives the
// shell header back.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('SQ28 the panel header of a selected key date', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('schedule'); });
  afterAll(async () => { await app?.close(); });

  it('names the key date, hides the tabs, and gives the header back', async () => {
    const r = await app.eval(async () => {
      const wait = () => new Promise(r => setTimeout(r, 250));
      const st = () => { const h = document.querySelector('#af2-insp .af2-insp-head'), vis = el => !!el && el.offsetParent !== null; return { head: [...h.querySelectorAll('.af2-insp-title')].filter(vis).map(t => t.innerText.replace(/\n/g, '|')), tabs: vis(document.querySelector('.inspector-tabs')), panel: vis(document.querySelector('.v2f-kd-panel')) }; };
      select(null); const id = window.afKeyDates.add({ title: 'Gate', date: model.nodes[1].endDate }); await wait();
      const none = st();
      document.getElementById('studio-tab-appearance').click(); window.afKeyDateEdit.select(id); await wait();
      const kd = st();
      select({ type: 'node', id: model.nodes[1].id }); await wait();
      const task = st();
      return { none, kd, task };
    });
    expect(r.kd).toEqual({ head: ['關鍵日期|Gate'], tabs: false, panel: true });
    expect(r.task.head).toEqual(['任務|' + '設計']);
    expect(r.task.tabs).toBe(true);
    expect(r.none.head[0]).toMatch(/^未選取/);
  });
});
