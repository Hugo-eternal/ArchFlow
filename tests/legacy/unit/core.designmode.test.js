// module: core — v2-fix M2: designMode() is the single function/power decision.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('designMode()', () => {
  let app;
  beforeAll(async () => { app = await openApp(); });
  afterAll(async () => { await app?.close(); });

  it('falls back to the V1 workspace before a project is open', async () => {
    expect(await app.eval(() => [designMode(), activeWorkspace])).toEqual(['function', 'circuit']);
  });

  for (const type of ['function', 'power', 'schedule', 'sequence', 'flowchart']) {
    // M5: activeWorkspace is only the alias the shell's D.fn() reads (parts library); it is 'circuit' for
    // every non-schedule design, so designMode() is the only way to tell function and power apart
    it(`${type}: follows the open design; the shell alias allows the parts library outside schedules`, async () => {
      await app.createProject(type);
      const r = await app.eval(() => ({ mode: designMode(), alias: activeWorkspace }));
      expect(r.mode).toBe(type);
      expect(r.alias).toBe('circuit');
    });
  }
});
