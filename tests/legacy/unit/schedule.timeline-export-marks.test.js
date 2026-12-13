// module: designs:schedule — SQ19 (user 2026-12-13: A): the timeline picture left out what the cards show — the status
// chip, 逾期／日期衝突 and the dashed or red outline — while the Gantt picture had them. The picture now draws the same
// marks: a status bar and chip, a warning chip, and the outline (red for a conflict, dashed amber when overdue).
import { describe, it, expect } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

const marks = async locale => {
  const app = await openApp({ locale, now: new Date('2026-12-13T12:00:00') });
  await app.createProject('schedule');
  const r = await app.eval(async () => {
    const [a, b, c] = model.nodes;
    c.timeType = 'range'; c.startDate = b.startDate; c.endDate = b.endDate;   // starts before 設計 ends: conflict
    a.afStatus = 'doing'; a.endDate = '2026-12-10';                           // past its end and not done: overdue
    b.afStatus = 'done';
    render(); commit(); select(null); await new Promise(r => setTimeout(r, 200));
    const out = exportSvgDocument(false), doc = new DOMParser().parseFromString(typeof out === 'string' ? out : out.source, 'image/svg+xml');
    const texts = [...doc.querySelectorAll('text')].map(t => t.textContent);
    const outlines = [...doc.querySelectorAll('rect[fill="none"]')].map(r => [r.getAttribute('stroke'), r.getAttribute('stroke-dasharray') || '']).filter(([s]) => s === '#C7832F' || s === '#B4362B');
    const bars = [...doc.querySelectorAll('rect[width="3"]')].map(r => r.getAttribute('fill'));
    return { texts, outlines, bars, all: model.nodes.map(n => n.title + ':' + window.afScheduleIssues(n).map(i => i.kind)), issues: [a, c].map(n => window.afScheduleIssues(n).map(i => i.kind)) };
  });
  await app.close();
  return r;
};

describe('SQ19 timeline picture marks', () => {
  it('status, overdue and conflict are in the picture (zh-Hant)', async () => {
    const r = await marks('zh-Hant');
    expect(r.issues).toEqual([['overdue'], ['conflict']]);
    const want = r.all.map(x => x.split(':')[1]).filter(Boolean).map(k => k.includes('conflict') ? ['#B4362B', ''] : ['#C7832F', '6 4']);
    for (const t of ['進行中', '已完成', '未開始', '逾期', '日期衝突']) expect(r.texts).toContain(t);
    expect(r.outlines).toEqual(want);
    expect(r.bars.sort()).toEqual(['#1D5C99', '#23614F']);
  });
  it('English: the same marks', async () => {
    const r = await marks('en');
    for (const t of ['In progress', 'Done', 'Not started', 'Overdue', 'Date conflict']) expect(r.texts).toContain(t);
    expect(r.outlines.map(o => o[0])).toEqual(['#C7832F', '#B4362B', '#B4362B']);
  });
});
