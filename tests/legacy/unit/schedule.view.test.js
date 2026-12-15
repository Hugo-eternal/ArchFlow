// module: io — v2-fix GT1: a project schedule remembers its view (timeline / gantt) as design state:
// saved as designs[].view = 'gantt' (no field = timeline), restored on load, kept in the autosave copy,
// never changed by undo, and invalid values open as the timeline.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

async function reload(app, data) {
  const dialogs = [];
  const onDialog = async d => { dialogs.push(d.message()); await d.accept().catch(() => {}); };
  app.page.on('dialog', onDialog);
  await app.page.setInputFiles('#file', { name: 'p.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(data)) });
  await app.page.waitForTimeout(800);
  app.page.off('dialog', onDialog);
  return dialogs;
}

describe('schedule view (GT1)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); });
  afterAll(async () => { await app?.close(); });

  it('a new schedule shows the timeline and saves no view field; other designs have no schedule view', async () => {
    await app.createProject('schedule');
    expect(await app.eval(() => window.afScheduleView())).toBe('timeline');
    const saved = await app.eval(() => projectData());
    expect(saved.designs[0]).not.toHaveProperty('view');
    await app.createProject('function');
    expect(await app.eval(() => window.afScheduleView())).toBe(null);
    expect(await app.eval(() => window.afScheduleView('gantt'))).toBe(null);
    expect((await app.eval(() => projectData())).designs[0]).not.toHaveProperty('view');
    expect(app.errors).toEqual([]);
  });

  it('switching marks the project unsaved, fires af-schedule-view, and survives save → load', async () => {
    await app.createProject('schedule');
    const r = await app.eval(() => {
      projectMeta.dirty = false;
      const seen = [];
      document.addEventListener('af-schedule-view', e => seen.push(e.detail.view));
      const same = window.afScheduleView('timeline');
      const dirtyAfterSame = projectMeta.dirty;
      window.afScheduleView('gantt');
      return { same, dirtyAfterSame, dirty: projectMeta.dirty, seen, past: past.length };
    });
    expect(r).toMatchObject({ same: 'timeline', dirtyAfterSame: false, dirty: true, seen: ['gantt'] });
    let bad = null;
    try { await app.eval(() => window.afScheduleView('kanban')); } catch (e) { bad = String(e); }
    expect(bad).toMatch(/unknown schedule view/);
    // the view is kept when the workspace is stored (every save, design switch and autosave does that)
    const saved = await app.eval(() => { storeWorkspace(); return projectData(); });
    expect(saved.designs[0].view).toBe('gantt');
    // diagram content is unchanged by the view
    expect(saved.designs[0].diagram).not.toHaveProperty('view');
    await app.createProject('schedule');
    expect(await app.eval(() => window.afScheduleView())).toBe('timeline');
    const dialogs = await reload(app, saved);
    expect(dialogs.filter(m => m.includes('失敗'))).toEqual([]);
    expect(await app.eval(() => window.afScheduleView())).toBe('gantt');
    const again = await app.eval(() => projectData());
    expect(again.designs[0].view).toBe('gantt');
    // back to the timeline: the field is gone again
    await app.eval(() => window.afScheduleView('timeline'));
    expect((await app.eval(() => projectData())).designs[0]).not.toHaveProperty('view');
    expect(app.errors).toEqual([]);
  });

  it('undo and redo never change the view', async () => {
    await app.createProject('schedule');
    const r = await app.eval(() => {
      model.nodes[0].title = 'Changed'; render(); commit();
      window.afScheduleView('gantt');
      undo();
      const afterUndo = window.afScheduleView();
      redo();
      return { afterUndo, afterRedo: window.afScheduleView(), title: model.nodes[0].title };
    });
    expect(r).toEqual({ afterUndo: 'gantt', afterRedo: 'gantt', title: 'Changed' });
  });

  it('loading ignores an unknown view and a view on another design type', async () => {
    await app.createProject('schedule');
    const saved = await app.eval(() => projectData());
    saved.designs[0].view = 'kanban';
    await reload(app, saved);
    expect(await app.eval(() => window.afScheduleView())).toBe('timeline');
    await app.createProject('function');
    const fn = await app.eval(() => projectData());
    fn.designs[0].view = 'gantt';
    await reload(app, fn);
    expect((await app.eval(() => projectData())).designs[0]).not.toHaveProperty('view');
    expect(app.errors).toEqual([]);
  });

  it('the autosave copy follows a view switch even when nothing else changed', async () => {
    await app.createProject('schedule');
    // the copy of the unchanged project (written now or already by the 2 s tick, with the same signature)
    await app.eval(() => { projectMeta.dirty = true; window.afAutosave.save(true); });
    expect((await app.eval(() => window.afAutosave.read())).project.designs[0]).not.toHaveProperty('view');
    await app.eval(() => { window.afScheduleView('gantt'); window.afAutosave.save(true); });
    expect((await app.eval(() => window.afAutosave.read())).project.designs[0].view).toBe('gantt');
    await app.eval(() => localStorage.removeItem(window.afAutosave.key));
  });
});
