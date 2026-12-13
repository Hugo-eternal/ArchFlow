// module: designs:function — AQ38 (user 2026-12-13: B): a template opens at a readable zoom (AD6, at least 75 %); in a
// 1024-wide window the car template's right-hand blocks start off screen. The zoom stays, and a note at the top of the
// canvas says some of the diagram is outside the view, with 「適合畫面」; it does not show when everything fits.
import { describe, it, expect, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

const car = app => app.eval(async () => {
  [...document.querySelectorAll('#startScreen .af-template-choice')].filter(b => !b.classList.contains('af16-simple'))[1].click();
  createWorkspaceProject('function', 'T', true); await new Promise(r => setTimeout(r, 500));
  const el = document.getElementById('v2fOffscreen');
  return { z: camera.z, shown: window.afOffscreenHint.shown(), text: el?.textContent || '' };
});

describe('AQ38 off-screen note', () => {
  const apps = [];
  afterAll(async () => { for (const a of apps) await a.close(); });

  it('1024 × 768: the car template keeps the readable zoom and says content is outside the view; 適合畫面 fits and hides it', async () => {
    const app = await openApp({ viewport: { width: 1024, height: 768 } }); apps.push(app);
    const r = await car(app);
    expect(r.z).toBeGreaterThanOrEqual(0.75);
    expect(r.shown).toBe(true);
    expect(r.text).toContain('還有內容在畫面外');
    const after = await app.eval(async () => { document.querySelector('#v2fOffscreen .v2f-offscreen-fit').click(); await new Promise(r => setTimeout(r, 200)); return { z: camera.z, shown: window.afOffscreenHint.shown() }; });
    expect(after.shown).toBe(false);
    expect(after.z).toBeLessThan(0.75);
    expect(app.errors).toEqual([]);
  });

  it('a wide window fits the whole template: no note', async () => {
    const app = await openApp({ viewport: { width: 1920, height: 1080 } }); apps.push(app);
    const r = await car(app);
    expect(r.shown).toBe(false);
  });
});
