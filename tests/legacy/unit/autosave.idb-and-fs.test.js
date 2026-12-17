// OPT2: IndexedDB autosave (no 4.5 MB cap + rolling 5-snapshot recovery) and File System Access API in-place save.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('IndexedDB autosave and File System Access API in-place save', () => {
  let app;
  beforeAll(async () => { app = await openApp(); });
  afterAll(async () => { await app?.close(); });

  it('persists large (>5 MB) projects in IndexedDB with only a tiny localStorage pointer', async () => {
    await app.createProject('function', { name: 'BigIDB' });
    const res = await app.eval(async () => {
      await window.afAutosave.clear();
      // Simulate a >5 MB project (e.g. flowchart with multiple base64 screenshots)
      model.nodes[0].note = 'A'.repeat(5200000);
      projectMeta.dirty = true;
      window.afAutosave.save(true);
      // Wait for async IDB transaction to settle
      await new Promise(r => setTimeout(r, 500));
      const lsRaw = localStorage.getItem(window.afAutosave.key) || '';
      const lsParsed = JSON.parse(lsRaw);
      const fromIdb = await window.afAutosave.readAsync();
      model.nodes[0].note = '';
      await window.afAutosave.clear();
      const afterClear = await window.afAutosave.readAsync();
      return {
        lsLen: lsRaw.length,
        lsIsPointer: !!lsParsed.__afIdb,
        idbBlobLen: fromIdb?.project?.designs?.[0]?.diagram?.nodes?.[0]?.note?.length || 0,
        idbName: fromIdb?.name,
        afterClear
      };
    });
    expect(res.lsIsPointer).toBe(true);
    expect(res.lsLen).toBeLessThan(500);
    expect(res.idbBlobLen).toBe(5200000);
    expect(res.idbName).toBe('BigIDB');
    expect(res.afterClear).toBe(null);
    expect(app.errors).toEqual([]);
  });

  it('keeps rolling snapshots up to maxSnapshots (5) and lets the recovery dialog restore an older snapshot', async () => {
    await app.createProject('function', { name: 'SnapProj' });
    const res = await app.eval(async () => {
      await window.afAutosave.clear();
      for (let k = 1; k <= 6; k++) {
        model.nodes[0].title = 'Snap-' + k;
        render(); commit();
        projectMeta.dirty = true;
        window.afAutosave.save('snapshot');
        await new Promise(r => setTimeout(r, 80));
      }
      await new Promise(r => setTimeout(r, 250));
      const snaps = await window.afAutosave.list();
      const titles = snaps.map(s => s.project.designs[0].diagram.nodes[0].title);
      // Simulate cold start to test the multi-snapshot picker inside #v2fRecover
      projectMeta.started = false;
      const offered = await window.afAutosave.offer();
      const d = document.getElementById('v2fRecover');
      const sel = d?.querySelector('#v2fRecoverSnap');
      const opts = sel ? [...sel.options].map(o => o.textContent) : [];
      const wrapHidden = d?.querySelector('.v2f-recover-snap')?.hidden;
      // Pick the second option (Snap-5, one step before latest Snap-6) and click Restore
      if (sel && sel.options.length >= 2) sel.value = '1';
      d?.querySelector('[data-act=ok]')?.click();
      await new Promise(r => setTimeout(r, 400));
      const restoredTitle = model.nodes[0].title;
      await window.afAutosave.clear();
      return { count: snaps.length, max: window.afAutosave.maxSnapshots, titles, offered, wrapHidden, optCount: opts.length, restoredTitle };
    });
    expect(res.count).toBe(res.max);
    expect(res.titles[0]).toBe('Snap-6');
    expect(res.titles[1]).toBe('Snap-5');
    expect(res.offered).toBe(true);
    expect(res.wrapHidden).toBe(false);
    expect(res.optCount).toBeGreaterThanOrEqual(2);
    expect(res.restoredTitle).toBe('Snap-5');
    expect(app.errors).toEqual([]);
  });

  it('File System Access API writes JSON in-place when a handle is bound and marks project saved', async () => {
    await app.createProject('function', { name: 'FsProject' });
    const res = await app.eval(async () => {
      model.nodes[0].title = 'InPlaceNode';
      render(); commit();
      projectMeta.dirty = true;
      window.afAutosave.save(true);
      await new Promise(r => setTimeout(r, 150));

      let written = '', closed = false;
      const mockHandle = {
        name: 'board-v1.json',
        async createWritable() {
          return {
            async write(chunk) { written += chunk; },
            async close() { closed = true; }
          };
        }
      };
      window.afFileSave.setHandle(mockHandle);
      document.getElementById('saveProject').click();
      await new Promise(r => setTimeout(r, 250));
      const parsed = JSON.parse(written);
      const saveState = document.getElementById('projectSaveState')?.textContent || '';
      const dirtyAfter = projectMeta.dirty;
      const autosaveAfter = await window.afAutosave.readAsync();
      const handleName = window.afFileSave.name();
      window.afFileSave.clearHandle();
      return {
        closed,
        nodeTitle: parsed.designs?.[0]?.diagram?.nodes?.[0]?.title,
        saveState,
        dirtyAfter,
        autosaveAfter,
        handleName,
        handleAfterClear: window.afFileSave.handle()
      };
    });
    expect(res.closed).toBe(true);
    expect(res.nodeTitle).toBe('InPlaceNode');
    expect(res.saveState).toContain('board-v1.json');
    expect(res.dirtyAfter).toBe(false);
    expect(res.autosaveAfter).toBe(null);
    expect(res.handleName).toBe('board-v1.json');
    expect(res.handleAfterClear).toBe(null);
    expect(app.errors).toEqual([]);
  });
  // AS1: the plain 儲存 JSON (a download, no file handle) left the autosave in place until the 2 s autosave tick or
  // pagehide, whose IndexedDB clear an unload can cut off: a page opened right after offered to restore the project
  // just saved (flow-json-open failed under parallel E2E load). markSaved() now drops it at once.
  it('saving JSON as a download drops the autosave at once, IndexedDB included', async () => {
    await app.createProject('function', { name: 'SavedNow' });
    const res = await app.eval(async () => {
      model.nodes[0].title = 'Saved';
      render(); commit();
      projectMeta.dirty = true;
      window.afAutosave.save(true);
      await new Promise(r => setTimeout(r, 150));
      const before = !!(await window.afAutosave.readAsync());
      const dl = window.downloadBlob; window.downloadBlob = () => {};
      try { document.getElementById('saveProject').click(); } finally { window.downloadBlob = dl; }
      const lsAfterClick = localStorage.getItem(window.afAutosave.key);   // synchronously, before any autosave tick
      await new Promise(r => setTimeout(r, 200));   // the IndexedDB clear is queued; still well before the 2 s tick
      return { before, willIntercept: window.afFileSave.willIntercept(), dirty: projectMeta.dirty, lsAfterClick, idbAfter: await window.afAutosave.readAsync() };
    });
    expect(res).toEqual({ before: true, willIntercept: false, dirty: false, lsAfterClick: null, idbAfter: null });
    expect(app.errors).toEqual([]);
  });
});
