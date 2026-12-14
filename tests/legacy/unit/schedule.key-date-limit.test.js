// module: designs:schedule — SQ1 (user 2026-12-13: 關鍵日期上限 100): creating key dates had no limit while opening a file
// kept only the first 500 and dropped the rest without a word (autosave restore too). Creating now stops at 100 with a
// notice (each way in: afKeyDates.add, the event view's rows, the automotive sample); opening still keeps 500 and counts
// any past that in the repair notice.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('SQ1 key date limit', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('schedule'); });
  afterAll(async () => { await app?.close(); });

  it('the 101st key date is refused with a notice; nothing else changes', async () => {
    const r = await app.eval(() => {
      model.keyDates = []; render(); commit();
      const base = Date.UTC(2026, 11, 1), iso = i => new Date(base + i * 864e5).toISOString().slice(0, 10);
      const ids = []; for (let i = 0; i < 100; i++) ids.push(window.afKeyDates.add({ title: 'K' + i, date: iso(i) }));
      const extra = window.afKeyDates.add({ title: 'K100', date: iso(100) });
      return { added: ids.filter(Boolean).length, extra, n: model.keyDates.length, notice: document.getElementById('notice').textContent };
    });
    expect(r.added).toBe(100);
    expect(r.extra).toBeNull();
    expect(r.n).toBe(100);
    expect(r.notice).toBe('已達上限：一張時程最多 100 個關鍵日期（目前 100），請刪除不用的項目或分成多張設計。');
  });

  it('the automotive sample is refused when it would go past 100', async () => {
    const r = await app.eval(() => { model.keyDates = model.keyDates.slice(0, 90); render(); commit(); window.afEvents.sample(); return { n: model.keyDates.length, notice: document.getElementById('notice').textContent }; });
    expect(r.n).toBe(90);
    expect(r.notice).toMatch(/^已達上限：一張時程最多 100 個關鍵日期（目前 90）/);
  });

  it('opening a file keeps 500 and counts the rest as repairs', async () => {
    const r = await app.eval(() => {
      const raw = JSON.parse(JSON.stringify(projectData().designs.find(d => d.diagram.schedule).diagram));
      const base = Date.UTC(2026, 11, 1);
      raw.keyDates = Array.from({ length: 520 }, (_, i) => ({ id: 'k' + i, title: 'K' + i, date: new Date(base + i * 864e5).toISOString().slice(0, 10), cat: 'customer', status: 'todo' }));
      afRepairs = 0;
      const c = validateDiagram(raw);
      return { kept: c.keyDates.length, repairs: afRepairs };
    });
    expect(r.kept).toBe(500);
    expect(r.repairs).toBe(20);
  });
});
