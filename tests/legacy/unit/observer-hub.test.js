// OPT5: Patch MutationObservers are consolidated through 00-core.js's shared observer hub
// (onBodyChange, onBodyFrame, onBodyToggle, onInspectorChange), eliminating ~50 redundant body/inspector observers.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import fs from 'node:fs';
import { openApp } from '../../helpers/load-app.js';

describe('unified MutationObserver hub (OPT5)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); });
  afterAll(async () => { await app?.close(); });

  it('keeps total new MutationObserver count in legacy/patches/ at or below 35 (down from 81)', () => {
    const files = fs.readdirSync('legacy/patches').filter(f => f.endsWith('.js'));
    let count = 0;
    for (const f of files) {
      count += (fs.readFileSync('legacy/patches/' + f, 'utf8').match(/new MutationObserver/g) || []).length;
    }
    expect(count).toBeLessThanOrEqual(35);
  });

  it('registers body, rAF-coalesced, toggle, and inspector watchers cleanly with zero runtime errors', async () => {
    const hub = await app.eval(() => ({
      loaded: window.afPatches.loaded,
      body: window.afObserverHub.body(),
      bodyFrame: window.afObserverHub.bodyFrame(),
      bodyToggle: window.afObserverHub.bodyToggle(),
      inspector: window.afObserverHub.inspector()
    }));
    expect(hub.loaded).toBe(true);
    expect(hub.body).toBeGreaterThanOrEqual(35);
    expect(hub.bodyFrame).toBeGreaterThanOrEqual(4);
    expect(hub.bodyToggle).toBeGreaterThanOrEqual(4);
    expect(hub.inspector).toBeGreaterThanOrEqual(7);
    expect(app.errors).toEqual([]);
  });
});
