// module: navigator — v2-fix FB7 (search): typing in the sidebar search hides the blocks that do not match.
// Before: the filter set `hidden`, but `.navigator #nodeList .navitem:not(.schedule-navitem){display:flex!important}`
// outranked `#nodeList [hidden]{display:none!important}`, so every block stayed visible.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('sidebar search filters blocks (FB7)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('function'); });
  afterAll(async () => { await app?.close(); });

  it('non-matching blocks are not displayed; clearing shows them again', async () => {
    const r = await app.eval(async () => {
      const wait = ms => new Promise(res => setTimeout(res, ms));
      const input = document.querySelector('.nav-search input'), items = () => [...document.querySelectorAll('#nodeList .navitem:not(.schedule-navitem)')];
      const shown = () => items().filter(b => getComputedStyle(b).display !== 'none').length;
      const total = shown(), term = model.nodes[0].partNumber || model.nodes[0].title;
      input.value = term; input.dispatchEvent(new Event('input', { bubbles: true })); await wait(100);
      const filtered = shown(), want = model.nodes.filter(n => [n.partNumber, n.title, n.ref].join(' ').toLowerCase().includes(term.toLowerCase())).length;
      input.value = 'zzz-no-match'; input.dispatchEvent(new Event('input', { bubbles: true })); await wait(100);
      const none = shown();
      input.value = ''; input.dispatchEvent(new Event('input', { bubbles: true })); await wait(100);
      return { total, filtered, want, none, back: shown(), nodes: model.nodes.length };
    });
    expect(r.total).toBe(r.nodes);
    expect(r.total).toBeGreaterThan(2);
    expect(r.filtered).toBeLessThan(r.total);
    expect(r.filtered).toBeGreaterThanOrEqual(1);
    expect(r.none).toBe(0);
    expect(r.back).toBe(r.total);
    expect(app.errors).toEqual([]);
  });
});
