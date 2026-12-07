// module: shell, core — v2-fix DS4 (distill): no hint pill on the canvas ("拖曳空白平移 · Alt 拖接點 · 格距 10" with grid
// wiring on, "拖曳畫布移動視野 / 滾輪縮放" before), and in a block design the status bar no longer repeats the block,
// pin and wire counts shown in the left list. Other designs keep their own status text; #stats is unchanged.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('quiet canvas and status bar (DS4)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); }, 60000);
  afterAll(async () => { await app?.close(); });

  it('no ::after hint on the canvas; block counts hidden in the status bar of a block design only', async () => {
    await app.createProject('function');
    const r = await app.eval(async () => {
      await new Promise(r => setTimeout(r, 300));
      const after = getComputedStyle(document.getElementById('view'), '::after');
      return { content: after.content, grid: document.body.classList.contains('af-grid-active'), hint: document.getElementById('view').dataset.gridHint ?? null,
        stats: document.getElementById('stats').textContent, shown: window.afStatusQuiet.statsShown() };
    });
    expect(['none', 'normal']).toContain(r.content);
    expect(r.hint).toBe(null);
    expect(r.stats).toMatch(/個方塊/);
    expect(r.shown).toBe(false);
    await app.createProject('schedule');
    expect(await app.eval(async () => { await new Promise(r => setTimeout(r, 300)); return window.afStatusQuiet.statsShown(); })).toBe(true);
    expect(app.errors).toEqual([]);
  });
});
