// module: designs:schedule — golden (GT5): the schedule golden project (tests/golden/schedule/project.json) in the Gantt
// view: rows, scale and SVG export of the Gantt chart, at a fixed date so the today line does not move.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import path from 'node:path';
import { openApp } from '../../helpers/load-app.js';
import { loadGolden, svgStructure, goldenDir, json } from '../../golden/golden.js';

const snap = name => path.join(goldenDir('schedule'), '__snapshots__', name);

describe('golden: schedule design in the Gantt view', () => {
  let app;
  beforeAll(async () => {
    app = await openApp({ now: new Date('2026-01-21T10:00:00') });
    await loadGolden(app, 'schedule');
    await app.eval(() => { window.afScheduleView('gantt'); window.afGantt.zoom('week'); });
    await app.page.waitForTimeout(300);
  });
  afterAll(async () => { await app?.close(); });

  it('rows and spans match the golden', async () => {
    await expect(json(await app.eval(() => window.afGantt.rows()))).toMatchFileSnapshot(snap('gantt.rows.json'));
    expect(app.errors).toEqual([]);
  });

  it('the export is the Gantt chart, not the timeline; it matches the golden structurally', async () => {
    const svg = await app.eval(() => exportSvgDocument(false));
    expect(svg.source).toContain('v2f-gx-body');
    expect(svg.source).not.toContain('axis-task');
    await expect(json({ width: svg.width, height: svg.height, elements: await svgStructure(app, svg.source) })).toMatchFileSnapshot(snap('gantt.svg.json'));
    await expect(svg.source).toMatchFileSnapshot(snap('gantt.svg'));
  });

  it('back in the timeline view the export is the timeline golden again', async () => {
    await app.eval(() => window.afScheduleView('timeline'));
    const svg = await app.eval(() => exportSvgDocument(false));
    await expect(svg.source).toMatchFileSnapshot(snap('export.svg'));
  });
});
