// module: io — v2-fix GT6: the Gantt settings (scale; GT7 / GT8 folds) are design state like the view (GT1): saved as
// designs[].gantt without defaults, cleaned on load, copied by duplicate, never changed by undo, followed by autosave.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

async function reload(app, data) {
  const onDialog = d => d.accept().catch(() => {});
  app.page.on('dialog', onDialog);
  await app.page.setInputFiles('#file', { name: 'p.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(data)) });
  await app.page.waitForTimeout(800);
  app.page.off('dialog', onDialog);
}

describe('Gantt settings (GT6)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); });
  afterAll(async () => { await app?.close(); });

  it('defaults are filled in and not saved; other designs have none', async () => {
    await app.createProject('schedule');
    expect(await app.eval(() => window.afGanttSettings())).toEqual({ zoom: 'week', fold: { on: false, weeks: 4 }, collapsed: [] });
    expect((await app.eval(() => projectData())).designs[0]).not.toHaveProperty('gantt');
    await app.createProject('function');
    expect(await app.eval(() => window.afGanttSettings())).toBe(null);
  });

  it('afGanttClean keeps only known, valid values that differ from the defaults', async () => {
    const r = await app.eval(() => [
      window.afGanttClean({ zoom: 'quarter', fold: { on: true, weeks: 8 }, collapsed: [2, 1, 2, -1, 'x'], extra: 1 }),
      window.afGanttClean({ zoom: 'week', fold: { on: false, weeks: 4 }, collapsed: [] }),
      window.afGanttClean({ zoom: 'decade', fold: { on: 'yes', weeks: 99 } }),
      window.afGanttClean({ fold: { weeks: 6 } }),
      window.afGanttClean('month'),
    ]);
    expect(r).toEqual([{ zoom: 'quarter', fold: { on: true, weeks: 8 }, collapsed: [1, 2] }, null, null, { fold: { on: false, weeks: 6 } }, null]);
  });

  it('a change marks the project unsaved, fires af-gantt-settings, survives save → load and duplicate; undo leaves it', async () => {
    await app.createProject('schedule');
    const r = await app.eval(() => {
      projectMeta.dirty = false;
      const seen = [];
      document.addEventListener('af-gantt-settings', e => seen.push(e.detail.settings.zoom));
      window.afGanttSettings({ zoom: 'week' });                 // unchanged: nothing happens
      const quiet = projectMeta.dirty;
      model.nodes[0].title = 'X'; render(); commit();
      window.afGanttSettings({ zoom: 'month', fold: { weeks: 6 } });
      undo();
      return { quiet, dirty: projectMeta.dirty, seen, after: window.afGanttSettings() };
    });
    expect(r).toEqual({ quiet: false, dirty: true, seen: ['month'], after: { zoom: 'month', fold: { on: false, weeks: 6 }, collapsed: [] } });
    let bad = null;
    try { await app.eval(() => window.afGanttSettings({ zoom: 'decade' })); } catch (e) { bad = String(e); }
    expect(bad).toMatch(/unknown zoom/);
    const saved = await app.eval(() => { storeWorkspace(); return projectData(); });
    expect(saved.designs[0].gantt).toEqual({ zoom: 'month', fold: { on: false, weeks: 6 } });
    expect(saved.designs[0].diagram).not.toHaveProperty('gantt');
    await app.createProject('schedule');
    saved.designs[0].gantt.junk = true;
    await reload(app, saved);
    expect(await app.eval(() => window.afGanttSettings())).toEqual({ zoom: 'month', fold: { on: false, weeks: 6 }, collapsed: [] });
    // duplicate keeps them, as its own copy
    const dup = await app.eval(() => {
      const src = currentDesign();
      openDesignManager('duplicate'); document.getElementById('designManagerForm').requestSubmit();
      window.afGanttSettings({ zoom: 'day' });
      return [currentDesign().id !== src.id, window.afGanttSettings().zoom, src.state.gantt.zoom];
    });
    expect(dup).toEqual([true, 'day', 'month']);
    expect(app.errors).toEqual([]);
  });

  it('the autosave copy follows a settings change', async () => {
    await app.createProject('schedule');
    await app.eval(() => { projectMeta.dirty = true; window.afAutosave.save(true); });
    await app.eval(() => { window.afGanttSettings({ zoom: 'quarter' }); window.afAutosave.save(true); });
    expect((await app.eval(() => window.afAutosave.read())).project.designs[0].gantt).toEqual({ zoom: 'quarter' });
    await app.eval(() => localStorage.removeItem(window.afAutosave.key));
  });
});
