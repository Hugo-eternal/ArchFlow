// module: core — v2-fix N1: the project contents list (left) shows the blocks only; parts-library
// components (symbols, connectors) are summed up in one line and found by searching. Branch junctions
// show (list and status bar) only when the diagram has any.
// V2.10.1 listed every resistor, capacitor and ground symbol as a block and always showed
// "分支接點 0" / "0 個分支接點".
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

const state = async (term) => {
  for (const [k, x] of [['res', 1100], ['cap', 1250], ['gnd', 1400], ['led', 1550]]) afLib.insert(k, { x, y: 120 });
  await new Promise(r => setTimeout(r, 300)); render();
  const vis = () => [...document.querySelectorAll('#nodeList > *')].filter(e => !e.hidden).map(e => e.textContent.trim());
  const js = document.getElementById('junctionList');
  const out = { count: document.getElementById('nodeCount').textContent, visible: vis(), junctions: !js.hidden && !js.previousElementSibling.hidden, stats: document.getElementById('stats').textContent };
  const s = document.querySelector('.nav-search input');
  s.value = term; s.dispatchEvent(new Event('input')); out.search = vis();
  s.value = ''; s.dispatchEvent(new Event('input')); out.cleared = vis();
  // a diagram that has a branch junction (e.g. an older file): the section and the count come back
  const [a, b, c] = model.nodes.filter(n => !n.afSym), j = { id: 'jNav1', x: b.x - 60, y: b.y + 20, name: 'J1' };
  model.junctions.push(j);
  model.edges.push({ id: 'eNavA', a: { node: a.id, port: a.ports[0].id }, b: { junction: j.id }, kind: 'signal', name: '', arrow: false, manual: null },
    { id: 'eNavB', a: { junction: j.id }, b: { node: b.id, port: b.ports[0].id }, kind: 'signal', name: '', arrow: false, manual: null },
    { id: 'eNavC', a: { junction: j.id }, b: { node: c.id, port: c.ports[0].id }, kind: 'signal', name: '', arrow: false, manual: null });
  render(); status();
  out.withJunction = { shown: !js.hidden && !js.previousElementSibling.hidden, items: js.children.length, stats: document.getElementById('stats').textContent };
  return out;
};

describe('project contents list (N1)', () => {
  for (const [locale, term, found, note, stats, junctionStats] of [
    ['zh-Hant', '電阻', ['電阻'], '另有 4 個元件（可用搜尋找到）', '4 個方塊 · 4 個元件 · 13 個接腳 · 3 條線路', /· 1 個分支接點/],
    ['en', 'resis', ['Resistor'], '+ 4 parts (search to find them)', '4 blocks / 4 parts / 3 connections', /\/ 1 junction$/],
  ]) {
    it(`${locale}: blocks only, one line for the parts, search finds parts, junctions only when there are any`, async () => {
      const app = await openApp({ locale });
      try {
        await app.createProject('function');
        const r = await app.eval(state, term);
        expect(r.count).toBe('4');
        expect(r.visible.length).toBe(5);
        expect(r.visible.at(-1)).toBe(note);
        expect(r.junctions).toBe(false);
        expect(r.stats.trim()).toBe(stats);
        expect(r.search).toEqual(found);
        expect(r.cleared).toEqual(r.visible);
        expect(r.withJunction.shown).toBe(true);
        expect(r.withJunction.items).toBe(1);
        expect(r.withJunction.stats.trim()).toMatch(junctionStats);
        expect(app.errors).toEqual([]);
      } finally { await app.close(); }
    });
  }

  // N7: a compact list: one row per block with a colour mark; a task's dates on one line
  it('compact rows: blocks about 30 px with a colour mark, schedule dates on one line', async () => {
    const app = await openApp();
    try {
      await app.createProject('function');
      const b = await app.eval(() => [...document.querySelectorAll('#nodeList .navitem')].filter(e => !e.hidden).map(e => ({ h: e.getBoundingClientRect().height, dot: getComputedStyle(e.querySelector('.nav-dot')).backgroundColor })));
      expect(b.length).toBe(4);
      for (const x of b) { expect(x.h).toBeLessThanOrEqual(32); expect(x.dot).not.toBe('rgba(0, 0, 0, 0)'); }
      await app.createProject('schedule');
      const t = await app.eval(() => [...document.querySelectorAll('#nodeList .schedule-navitem')].map(e => ({ h: e.getBoundingClientRect().height, date: e.querySelector('.schedule-navdate')?.textContent, tip: e.querySelector('.schedule-navdate')?.title })));
      expect(t.length).toBeGreaterThan(0);
      for (const x of t) {
        expect(x.h).toBeLessThanOrEqual(52);
        // SD7: a milestone reads as ◆ and its end date; other tasks show both dates, labelled in the tooltip
        if (x.date.startsWith('◆')) { expect(x.date).toMatch(/^◆ \d{4}\/\d{2}\/\d{2}$/); continue; }
        expect(x.date).toMatch(/^\d{4}\/\d{2}\/\d{2} → \d{4}\/\d{2}\/\d{2}$/); expect(x.tip).toMatch(/^開始 .+ · 結束 /);
      }
      expect(t.some(x => x.date.startsWith('◆'))).toBe(true);
      expect(app.errors).toEqual([]);
    } finally { await app.close(); }
  });
});
