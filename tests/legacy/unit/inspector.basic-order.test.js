// module: designs:function — v2-fix AR13 (architecture re-audit 2026-12-16): the 基本資料 fields read name → subtitle →
// reference in the function view but reference → name → subtitle in the power view (the base panel's order); both read
// name → subtitle → reference now, in both languages.
import { describe, it, expect, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

const order = () => {
  const g = document.querySelector('#inspector [data-fb-group="basic"],#inspector [data-pd-group="basic"]');
  return [...g.querySelectorAll('label')].filter(l => !l.closest('[hidden]') && l.querySelector('input[type=text],input:not([type])')).map(l => [...l.childNodes].find(c => c.nodeType === 3 && c.nodeValue.trim())?.nodeValue.trim());
};

for (const locale of ['zh-Hant', 'en']) describe(`basic fields order (AR13, ${locale})`, () => {
  let app;
  afterAll(async () => { await app?.close(); });
  it('function and power views list name, subtitle, reference', async () => {
    app = await openApp({ locale }); await app.createProject('function');
    const r = await app.eval(async (src) => {
      const order = (0, eval)('(' + src + ')'), wait = ms => new Promise(r => setTimeout(r, ms));
      select({ type: 'node', id: model.nodes[0].id }); await wait(200);
      const fn = order();
      select(null); window.afView.switchTo('power'); await wait(200);
      select({ type: 'node', id: model.nodes[0].id }); await wait(200);
      return { fn, power: order() };
    }, order.toString());
    expect(r.power).toEqual(r.fn);
    expect(r.fn[0]).toMatch(/^(名稱|Name)/);
    expect(r.fn[2]).toMatch(/^(元件代號|Reference)/);
    expect(app.errors).toEqual([]);
  });
});
