// module: designs:schedule — SQ37 (user 2026-12-13: repair on opening): one bad value in a schedule file (2026-02-30, a
// text size of 11, an unknown theme, #abc, link days -1) rejected the whole file, while key dates with a bad date were
// dropped without a word. Values are now repaired and counted in 「已自動修補 N 處」; only a broken structure (ids, links,
// a merge or a loop) still refuses the file.
import { describe, it, expect } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

const N = (id, x, extra = {}) => ({ id, x, y: 40, title: id, timeType: 'range', startDate: '2026-01-05', endDate: '2026-01-09', ...extra });
const E = (id, a, b, extra = {}) => ({ id, a: { node: a }, b: { node: b }, ...extra });
const file = diagram => ({ version: 5, project: { name: 'P' }, activeDesignId: 'd1', designs: [{ id: 'd1', name: 'S', type: 'schedule', diagram }] });
const base = () => ({ schedule: true, nodes: [N('a1', 70), N('b1', 360, { startDate: '2026-01-12', endDate: '2026-01-16' }), N('c1', 650, { startDate: '2026-01-19', endDate: '2026-01-23' })], edges: [E('e1', 'a1', 'b1'), E('e2', 'b1', 'c1')] });

const open = async (app, body) => {
  await app.eval(() => { window.__notes = []; new MutationObserver(() => window.__notes.push(document.querySelector('#notice').textContent.trim())).observe(document.querySelector('#notice'), { childList: true, characterData: true, subtree: true }); });
  const dialogs = [], on = async d => { if (d.type() !== 'confirm') dialogs.push(d.message()); await d.accept().catch(() => {}); };
  app.page.on('dialog', on);
  await app.page.setInputFiles('#file', { name: 'p.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(body)) });
  await app.page.waitForFunction(() => window.__notes.some(t => /已開啟|Opened/.test(t)) || document.querySelector('dialog[open]'), null, { timeout: 3000 }).catch(() => {});
  await app.page.waitForTimeout(300);
  app.page.off('dialog', on);
  return { dialogs, note: await app.eval(() => window.__notes.find(t => /已開啟|Opened/.test(t)) || '') };
};

describe('SQ37 schedule files are repaired on opening', () => {
  it('bad values are repaired and counted; a loop still refuses the file', async () => {
    const app = await openApp();
    try {
      await app.createProject('function');
      const d = base();
      d.nodes[1].endDate = '2026-02-30';                       // 1: no such day, cleared
      d.nodes[2].startDate = '2026-01-19T08:00';               // 2: cut to the date
      d.nodes[1].branchColor = '#abc';                          // 3: #aabbcc
      d.edges[0].timeMode = 'manual'; d.edges[0].manualDays = -1;   // 4: cleared, back to the dates
      d.scheduleAppearance = { theme: 'pink', title: 11, body: 12, time: 12 };   // 5, 6: blue, 12
      d.keyDates = [{ id: 'k1', title: 'bad', date: '2026-13-01' }, { id: 'k2', title: 'ok', date: '2026-01-20' }];   // 7: dropped
      const r = await open(app, file(d));
      expect(r.dialogs).toEqual([]);
      expect(r.note).toMatch(/已自動修補 7 處不正確的資料。/);
      const m = await app.eval(() => ({ type: currentDesign().type, b: model.nodes[1], c: model.nodes[2], e: model.edges[0], look: model.scheduleAppearance, kd: model.keyDates.map(k => k.id) }));
      expect(m.type).toBe('schedule');
      expect([m.b.endDate, m.c.startDate, m.b.branchColor]).toEqual(['', '2026-01-19', '#aabbcc']);
      expect([m.e.timeMode, m.e.manualDays]).toEqual(['auto', '']);
      expect(m.look).toMatchObject({ theme: 'blue', title: 12 });
      expect(m.kd).toEqual(['k2']);

      const loop = base(); loop.edges.push(E('e3', 'c1', 'a1'));
      const bad = await open(app, file(loop));
      expect(bad.dialogs.join(' ')).toMatch(/原專案已保留。/);
    } finally { await app.close(); }
  });
});
