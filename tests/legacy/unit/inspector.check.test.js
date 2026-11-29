// module: inspector — v2-fix N8: with nothing selected the properties panel ends with a diagram check
// (red wires, unnamed blocks, blocks without wires, overlapping text boxes); each entry selects the item.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

const spoil = async () => {
  model.texts.push({ id: 'tA1', text: 'Alpha box', x: 900, y: -60, w: 200, size: 16, color: '#243e5d', bold: false, italic: false },
    { id: 'tB1', text: 'Beta box', x: 950, y: -55, w: 200, size: 16, color: '#243e5d', bold: false, italic: false });
  const e = model.edges[0], other = model.nodes.find(n => n.id !== e.a.node && n.id !== e.b.node), end = fullPath(e).ps.at(-1);
  other.x = end.x - 40; other.y = end.y - 40;
  const n = clone(model.nodes[0]); n.id = 'xnew1'; n.title = ''; n.partNumber = ''; n.ref = 'U9'; n.x = 1300; n.y = 600; n.ports = n.ports.map((p, i) => ({ ...p, id: 'p' + i }));
  model.nodes.push(n); render(); select(null);
  await new Promise(r => requestAnimationFrame(() => r()));
  const row = document.getElementById('v2fCheck');
  return { heads: [...row.querySelectorAll('.v2f-check-head')].map(h => h.textContent), items: [...row.querySelectorAll('.v2f-check-list button')].map(b => b.textContent), last: document.getElementById('inspector').lastElementChild === row };
};

describe('diagram check in the properties panel (N8)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); });
  afterAll(async () => { await app?.close(); });

  it('the example shows "nothing to fix"; selecting a block hides the check', async () => {
    await app.createProject('function');
    const r = await app.eval(async () => { select(null); await new Promise(r => requestAnimationFrame(() => r())); const a = document.getElementById('v2fCheck')?.textContent; select({ type: 'node', id: model.nodes[0].id }); await new Promise(r => requestAnimationFrame(() => r())); return { a, b: !!document.getElementById('v2fCheck') }; });
    expect(r).toEqual({ a: '圖面檢查✓ 沒有需要處理的項目', b: false });
  });

  it('lists each problem with its items; a click selects the item', async () => {
    await app.createProject('function');
    const r = await app.eval(spoil);
    expect(r.heads).toEqual(['無法避開方塊的線路（紅色） 1', '沒有名稱的方塊 1', '沒有連線的方塊 1', '重疊的文字框 2']);
    expect(r.items).toEqual(['SENSE', 'U9', 'U9', 'Alpha box', 'Beta box']);
    expect(r.last).toBe(true);
    await app.page.locator('#v2fCheck .v2f-check-list button', { hasText: 'Beta box' }).click();
    expect(await app.eval(() => selection)).toEqual({ type: 'text', id: 'tB1' });
    expect(app.errors).toEqual([]);
  });

  it('English and the schedule (no check there)', async () => {
    const en = await openApp({ locale: 'en' });
    try {
      await en.createProject('function');
      expect(await en.eval(async () => { select(null); await new Promise(r => requestAnimationFrame(() => r())); return document.getElementById('v2fCheck')?.textContent; })).toBe('Diagram check✓ Nothing to fix');
      await en.createProject('schedule');
      expect(await en.eval(async () => { select(null); await new Promise(r => requestAnimationFrame(() => r())); return !!document.getElementById('v2fCheck'); })).toBe(false);
    } finally { await en.close(); }
  });
});
