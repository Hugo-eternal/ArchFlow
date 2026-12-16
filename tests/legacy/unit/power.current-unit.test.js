// module: designs:power — v2-fix AR9 (architecture re-audit 2026-12-16): in the power view the current field reads
// "number, then unit". Typing 500 and then choosing mA showed 500000 mA: the unit select changed only the display unit
// while the stored current (always in A) stayed 500. The number shown now stays and the stored value follows.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('power view current unit (AR9)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('function', { examples: false }); });
  afterAll(async () => { await app?.close(); });

  it('changing the unit keeps the number shown; the stored current stays in A', async () => {
    const r = await app.eval(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      window.afView.switchTo('power'); await wait(100);
      document.getElementById('add').click(); const n = model.nodes.at(-1);
      select({ type: 'node', id: n.id }); await wait(200);
      const field = () => document.querySelector('#inspector [aria-label="電流數值"]'), unit = () => document.querySelector('#pdCurrentUnit');
      const set = (el, v) => { el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })); };
      const read = () => ({ stored: n.current, unit: n.afCurrentUnit || 'A', field: field().value, canvas: document.getElementById(n.id).querySelector('.block-metrics')?.textContent.replace(/\s+/g, '') });
      set(field(), '500'); await wait(100);
      const a = read();
      const p0 = past.length; set(unit(), 'mA'); await wait(100);
      const ma = { ...read(), steps: past.length - p0 };
      set(unit(), 'A'); await wait(100);
      const back = read();
      set(field(), '1.2'); await wait(100); set(unit(), 'mA'); await wait(100);
      const small = read();
      return { a, ma, back, small };
    });
    expect(r.a).toMatchObject({ stored: '500', unit: 'A', field: '500' });
    expect(r.ma).toMatchObject({ stored: '0.5', unit: 'mA', field: '500', steps: 1 });
    expect(r.ma.canvas).toContain('500mA');
    expect(r.back).toMatchObject({ stored: '500', unit: 'A', field: '500' });
    expect(r.small).toMatchObject({ stored: '0.0012', unit: 'mA', field: '1.2' });
    expect(app.errors).toEqual([]);
  });
});
