// module: designs:schedule — v2-fix TX1 (user report 2026-12-02): a project schedule's export (SVG, and PNG drawn
// from it) left out the text boxes, and the picture's extent only covered the tasks. Text boxes are now drawn
// (text, fill, alignment from the canvas, as in the architecture export) and the extent includes them.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

const exportWithTexts = app => app.eval(async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const right = Math.max(...model.nodes.map(n => n.x + 260));
  model.texts = [
    { id: 'tx1', text: '里程碑說明\n第二行', x: model.nodes[0].x, y: model.nodes[0].y - 120, w: 220, size: 14, color: '#b4362b', bold: true, align: 'center', background: '#fff7d6' },
    { id: 'tx2', text: 'far right note', x: right + 400, y: model.nodes[0].y, w: 200, size: 12, color: '#243e5d' },
  ];
  render(); commit(); await wait(200);
  const r = exportSvgDocument(false), d = new DOMParser().parseFromString(r.source, 'image/svg+xml'), root = d.documentElement;
  const [vx, vy, vw, vh] = root.getAttribute('viewBox').split(/\s+/).map(Number);
  const texts = [...root.querySelectorAll('text')].map(t => t.textContent.trim());
  const fill = [...root.querySelectorAll('rect')].find(x => x.getAttribute('fill') === '#fff7d6');
  const far = [...root.querySelectorAll('text')].find(t => t.textContent.includes('far right'));
  return { vx, vy, vw, vh, texts, fill: !!fill, farX: Number(far?.getAttribute('x')), farColor: far?.getAttribute('fill'), right: Math.max(...[...document.querySelectorAll('.free-text[data-text-id="tx2"] .free-text-content')].map(c => { const g = document.createRange(); g.selectNodeContents(c); const b = g.getBoundingClientRect(), v = view.getBoundingClientRect(); return (b.right - v.left - camera.x) / camera.z; })), top: model.texts[0].y };
});

describe('schedule export includes text boxes (TX1)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); });
  afterAll(async () => { await app?.close(); });

  it('text, fill and colour are drawn; the picture reaches every text box (the far text ends inside it)', async () => {
    await app.createProject('schedule', { examples: true });
    const r = await exportWithTexts(app);
    expect(r.texts).toEqual(expect.arrayContaining(['里程碑說明', '第二行', 'far right note']));
    expect(r.fill).toBe(true);
    expect(r.farColor).toBe('rgb(36, 62, 93)');
    expect(r.farX).toBeGreaterThan(r.vx);
    expect(r.vx + r.vw).toBeGreaterThanOrEqual(r.right);
    expect(r.vy).toBeLessThanOrEqual(r.top);
  });

  it('a schedule with only text boxes can be exported', async () => {
    await app.createProject('schedule', { examples: false });
    const r = await app.eval(async () => {
      model.texts = [{ id: 'only', text: '只有文字', x: 300, y: 200, w: 200, size: 16, color: '#243e5d' }]; render(); commit(); await new Promise(r => setTimeout(r, 200)); // schedules redraw text boxes a moment after render()
      const s = exportSvgDocument(false).source; return { has: s.includes('只有文字'), box: new DOMParser().parseFromString(s, 'image/svg+xml').documentElement.getAttribute('viewBox') };
    });
    expect(r.has).toBe(true);
    const [x, y, w, h] = r.box.split(' ').map(Number); // the text's own extent plus a 30 px margin, not the 800×500 default
    expect(x).toBeGreaterThan(260); expect(x).toBeLessThan(300); expect(y).toBeLessThan(200);
    expect(w).toBeLessThan(400); expect(h).toBeLessThan(200);
  });

  it('English: the same', async () => {
    const en = await openApp({ locale: 'en' });
    try {
      await en.createProject('schedule', { examples: true });
      const r = await exportWithTexts(en);
      expect(r.texts).toEqual(expect.arrayContaining(['far right note']));
      expect(r.vx + r.vw).toBeGreaterThanOrEqual(r.right);
    } finally { await en.close(); }
  });
});
