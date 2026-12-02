// module: core — AU11 (impeccable audit 2026-11-30): every dialog has an accessible name. designManagerDialog,
// ggCheckDialog and scheduleSnapDialog had none (a screen reader announced only "dialog").
import { describe, it, expect, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

const apps = [];
afterAll(() => Promise.all(apps.map(a => a.close())));

describe('dialog names (AU11)', () => {
  for (const locale of ['zh-Hant', 'en']) {
    it(`every dialog has a name (${locale})`, async () => {
      const app = await openApp({ locale }); apps.push(app);
      await app.createProject('function');
      const r = await app.eval(() => [...document.querySelectorAll('dialog')].map(d => {
        const by = (d.getAttribute('aria-labelledby') || '').split(/\s+/).filter(Boolean).map(id => document.getElementById(id)?.textContent.trim() || '').join(' ');
        return { id: d.id || d.className, name: (d.getAttribute('aria-label') || by || '').trim() };
      }));
      expect(r.length).toBeGreaterThan(3);
      expect(r.filter(d => !d.name).map(d => d.id)).toEqual([]);
      for (const id of ['designManagerDialog', 'ggCheckDialog', 'scheduleSnapDialog']) expect(r.find(d => d.id === id)?.name, id).toBeTruthy();
    }, 60000);
  }
});
