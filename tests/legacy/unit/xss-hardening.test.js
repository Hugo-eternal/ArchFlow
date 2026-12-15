// OPT7: XSS & CSS-injection sanitization across shared afSanitize helpers, Schedule (Gantt / Events / Key Dates),
// Architecture canvas, and RSI BOM clipboard HTML generation.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import fs from 'node:fs';
import { openApp } from '../../helpers/load-app.js';

describe('XSS and CSS-injection hardening (OPT7)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); });
  afterAll(async () => { await app?.close(); });

  it('exposes window.afSanitize with strict HTML, CSS color, and URL guards', async () => {
    const res = await app.eval(() => ({
      html: window.afSanitize.html(`<img src=x onerror="window.__xss=1">'&`),
      okHex: window.afSanitize.color('#2B5C8A'),
      okRgb: window.afSanitize.color('rgb(12, 34, 56)'),
      okVar: window.afSanitize.color('var(--af-ink)'),
      badCss: window.afSanitize.color('red;background:url(javascript:window.__xss=1)'),
      badAttr: window.afSanitize.color('#fff" onmouseover="window.__xss=2'),
      okHref: window.afSanitize.href('https://example.com/docs'),
      badJsHref: window.afSanitize.href('javascript:alert(1)'),
      badDataHref: window.afSanitize.href('data:text/html,<script>alert(1)</script>')
    }));
    expect(res.html).toBe('&lt;img src=x onerror=&quot;window.__xss=1&quot;&gt;&#39;&amp;');
    expect(res.okHex).toBe('#2B5C8A');
    expect(res.okRgb).toBe('rgb(12, 34, 56)');
    expect(res.okVar).toBe('var(--af-ink)');
    expect(res.badCss).toBe('#2B5C8A');
    expect(res.badAttr).toBe('#2B5C8A');
    expect(res.okHref).toBe('https://example.com/docs');
    expect(res.badJsHref).toBe('');
    expect(res.badDataHref).toBe('');
  });

  it('neutralizes malicious HTML and CSS-injection payloads in Schedule (Gantt, Key Dates, Events)', async () => {
    await app.createProject('schedule');
    const result = await app.eval(async () => {
      window.__xss = undefined;
      const payload = `"><img src=x onerror="window.__xss=1"><script>window.__xss=2</script>`;
      const badColor = `red;background:url(javascript:window.__xss=3)" onmouseover="window.__xss=4`;
      model.nodes[0].title = payload;
      model.keyDateCats = [{ id: 'evil-cat', name: payload, color: badColor }];
      model.keyDateProjects = [{ id: 'evil-proj', name: payload, sub: payload }];
      model.keyDates = [{
        id: 'evil-kd',
        title: payload,
        date: '2026-12-20',
        cat: 'evil-cat',
        status: 'moved',
        was: '2026-12-15',
        scope: 'all',
        proj: 'evil-proj'
      }];
      render();
      window.afScheduleView('gantt');
      await new Promise(r => setTimeout(r, 120));
      // Open key date inspector panel
      document.querySelector('#nodeList .v2f-kd-nav')?.click();
      await new Promise(r => setTimeout(r, 100));
      const ganttInjected = document.querySelectorAll('#view img[onerror], #inspector img[onerror], #nodeList img[onerror], #inspector script').length;
      const ganttBadStyle = [...document.querySelectorAll('#view [style], #inspector [style], #nodeList [style]')].some(el => /javascript:/i.test(el.getAttribute('style') || ''));

      // Switch to events view (timeline, months, list)
      window.afScheduleView('events');
      await new Promise(r => setTimeout(r, 120));
      document.querySelector('[data-ev="months"]')?.click();
      await new Promise(r => setTimeout(r, 80));
      document.querySelector('[data-ev="list"]')?.click();
      await new Promise(r => setTimeout(r, 80));
      const evInjected = document.querySelectorAll('#view img[onerror], #inspector img[onerror], #nodeList img[onerror], #view script').length;
      const evBadStyle = [...document.querySelectorAll('#view [style], #inspector [style], #nodeList [style]')].some(el => /javascript:/i.test(el.getAttribute('style') || ''));

      return { xss: window.__xss, ganttInjected, ganttBadStyle, evInjected, evBadStyle };
    });
    expect(result).toEqual({
      xss: undefined,
      ganttInjected: 0,
      ganttBadStyle: false,
      evInjected: 0,
      evBadStyle: false
    });
    expect(app.errors).toEqual([]);
  });

  it('neutralizes HTML payloads in Architecture nodes and hardens RSI BOM copyTable', async () => {
    await app.createProject('function');
    const arch = await app.eval(async () => {
      window.__xss = undefined;
      const payload = `"><img src=x onerror="window.__xss=5">`;
      model.nodes[0].title = payload;
      model.nodes[0].note = payload;
      render();
      await new Promise(r => setTimeout(r, 80));
      return {
        xss: window.__xss,
        rogueImgs: document.querySelectorAll('#blocks img[onerror], #edges img[onerror], #inspector img[onerror]').length
      };
    });
    expect(arch).toEqual({ xss: undefined, rogueImgs: 0 });

    const rsiSrc = fs.readFileSync('legacy/tools/rsi-bom.html', 'utf8');
    expect(rsiSrc).toContain(`&quot;`);
    expect(rsiSrc).toContain(`&#39;`);
    expect(rsiSrc).toMatch(/mpnHex\s*=\s*\/\^\[0-9a-fA-F\]\{6\}\$\//);
  });
});
