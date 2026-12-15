// module: designs:schedule — SQ39: the first time a saved schedule was opened again it gained block-diagram fields (each
// link currentUnit / afShowElectrical / afLabelSize, the diagram afGrid and afLinePresets) and spelled-out defaults
// (customStyleActive, scheduleSnapEnabled / scheduleSnapRange), so the second save differed from the first. Opening a
// schedule now adds none of them; settings that were changed are kept.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

const reopen = async (app, data) => {
  const on = async d => { await d.accept().catch(() => {}); };
  app.page.on('dialog', on);
  await app.page.setInputFiles('#file', { name: 'p.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(data)) });
  await app.page.waitForTimeout(900);
  app.page.off('dialog', on);
  return app.eval(() => { storeWorkspace(); return projectData(); });
};

describe('SQ39 a schedule saves the same after opening', () => {
  let app;
  beforeAll(async () => { app = await openApp(); });
  afterAll(async () => { await app?.close(); });

  it('a new schedule, and one with snapping changed', async () => {
    await app.createProject('schedule');
    const first = await app.eval(() => { storeWorkspace(); return projectData(); });
    const again = await reopen(app, first);
    expect(again.designs[0].diagram).toEqual(first.designs[0].diagram);
    await app.eval(() => { model.scheduleSnapEnabled = false; model.scheduleSnapRange = 20; commit(); });
    const changed = await app.eval(() => { storeWorkspace(); return projectData(); });
    const back = await reopen(app, changed);
    expect(back.designs[0].diagram).toEqual(changed.designs[0].diagram);
    expect([back.designs[0].diagram.scheduleSnapEnabled, back.designs[0].diagram.scheduleSnapRange]).toEqual([false, 20]);
  });
});
