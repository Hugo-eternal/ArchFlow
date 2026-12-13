// module: designs:schedule — SQ17 (user 2026-12-13: switch the export fonts): the timeline, Gantt and event pictures
// named Arial / Microsoft JhengHei while the screen uses the diagram font (Source Han Sans TC), so text widths in the
// picture did not match the screen and 「SVG 內嵌字型」 embedded fonts no text used. All three now use fontStack(diagramTheme()).
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('SQ17 schedule export fonts', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('schedule'); });
  afterAll(async () => { await app?.close(); });

  it('timeline, Gantt and event pictures use the diagram font', async () => {
    const r = await app.eval(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      const fonts = src => [...new Set([...new DOMParser().parseFromString(src, 'image/svg+xml').querySelectorAll('[font-family]')].map(e => e.getAttribute('font-family')))];
      window.afKeyDates.add({ title: 'Gate', date: model.nodes[1].endDate });
      const timeline = fonts(afScheduleSvg().source ?? afScheduleSvg());
      window.afScheduleView('gantt'); await wait(200);
      const gantt = fonts(window.afGanttSvg().source);
      window.afScheduleView('events'); await wait(200);
      const events = fonts(window.afEventsSvg().source);
      return { stack: fontStack(diagramTheme()), timeline, gantt, events };
    });
    expect(r.stack).toMatch(/^"Source Han Sans TC"/);
    for (const list of [r.timeline, r.gantt, r.events]) {
      expect(list.length).toBeGreaterThan(0);
      expect(list.join('|')).not.toMatch(/Arial/);
      expect(list).toContain(r.stack);
    }
  });
});
