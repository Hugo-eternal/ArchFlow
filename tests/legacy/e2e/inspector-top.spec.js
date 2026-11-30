// module: shell — v2-fix U11 (UI review): the properties panel drew a second line and about 30 px of empty space
// right under its header (every state), and the wire panel had about 50 px of space under the wire name.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

test('panel starts right under its header; no gap under the wire name', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { start: '範本' });
  const f = engine(page);
  for (const sel of [null, 'edge', 'node']) {
    await f.evaluate(s => { select(s === 'node' ? { type: 'node', id: model.nodes[1].id } : s === 'edge' ? { type: 'edge', id: model.edges[0].id } : null); render(); }, sel);
    await page.waitForTimeout(400);
    const r = await f.evaluate(() => {
      const head = document.querySelector('.af2-insp-head').getBoundingClientRect().bottom;
      const first = [...document.getElementById('inspector').children].find(c => c.getClientRects().length && c.getBoundingClientRect().height > 0);
      const cs = getComputedStyle(first), text = [...first.querySelectorAll('*')].find(e => e.getClientRects().length && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()));
      const sec = document.querySelector('#inspector .p13-section label:last-child input'), next = sec && document.querySelector('#inspector .af15-wire .section-title');
      return { line: cs.borderTopWidth, gap: Math.round(text.getBoundingClientRect().top - head), nameGap: sec && next ? Math.round(next.getBoundingClientRect().top - sec.getBoundingClientRect().bottom) : null };
    });
    expect(r.line, String(sel)).toBe('0px');
    expect(r.gap, String(sel)).toBeLessThan(32);
    if (r.nameGap !== null) expect(r.nameGap).toBeLessThan(48);
  }
  expect(errors).toEqual([]);
});
